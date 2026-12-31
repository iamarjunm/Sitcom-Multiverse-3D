import * as THREE from 'three';
import {
  SCENE_META,
  SPAWN_LOCATIONS,
  TOTAL_EASTER_EGGS,
  type BuiltSet,
  type HudSnapshot,
  type InspectCardData,
  type InteractableContext,
  type InteractableProp,
  type LightingMood,
  type QualityLevel,
  type SceneId,
  type SitcomTrackId,
  type SpawnLocationId,
  type ToastData,
} from '@/types/sitcom';
import { ModelLibrary } from './core/modelLibrary';
import { EnvironmentStudio } from './core/environment';
import { PostProcessPipeline } from './core/postprocessing';
import { StudioAudio } from './core/audio';
import {
  avatarFingerprint,
  type AvatarConfig,
  type EmoteId,
  type RemotePlayerData,
} from '@/types/multiplayer';
import { animateAvatarRig, buildAvatarRig, type AvatarRig } from './multiplayer/AvatarBuilder';
import {
  GRAVITY,
  JUMP_SPEED,
  PLAYER_EYE_CROUCH,
  PLAYER_EYE_STAND,
  SPRINT_SPEED,
  WALK_SPEED,
  getFloorHeightAt,
  resolveHorizontalCollisions,
} from './core/physics';
import { clearTextureForge } from './core/pbrTextures';
import type { SetBuildContext } from './core/setHelpers';
import { buildHubSet } from './sets/hub';
import { buildOfficeSet } from './sets/office';
import { buildFriendsSet } from './sets/friends';
import { buildNewGirlSet } from './sets/newgirl';
import { buildB99Set } from './sets/b99';
import { buildTbbtSet } from './sets/tbbt';
import { buildHimymSet } from './sets/himym';
import { buildHimymBarSet } from './sets/himymBar';
import { buildHimymTedSet } from './sets/himymTed';
import { buildHimymBarneySet } from './sets/himymBarney';
import { buildPsychSet } from './sets/psych';

const SET_BUILDERS: Record<SceneId, (ctx: SetBuildContext) => BuiltSet> = {
  hub: buildHubSet,
  office: buildOfficeSet,
  friends: buildFriendsSet,
  newgirl: buildNewGirlSet,
  b99: buildB99Set,
  tbbt: buildTbbtSet,
  himym: buildHimymSet,
  himym_bar: buildHimymBarSet,
  himym_ted: buildHimymTedSet,
  himym_barney: buildHimymBarneySet,
  psych: buildPsychSet,
};

const SET_TAGLINES: Record<SceneId, string> = {
  hub: 'Cueing Studio Spotlights & 7 Stage Portals…',
  office: 'Brewing Dunder Mifflin Coffee & Booting DVD Screensaver…',
  friends: 'Straightening the Yellow Peephole Frame & Brewing Central Perk…',
  newgirl: 'Opening the Factory Windows & Dusting the Douchebag Jar…',
  b99: 'Unlocking Precinct Holding Cells & Polishing the Heist Crown…',
  tbbt: 'Stringing Out-of-Order Tape & Checking Sheldon’s Spot…',
  himym: 'Stepping onto West 81st Street — 3 Iconic Doors…',
  himym_bar: 'Lighting MacLaren’s Tiffany Lamps & Tapping the Kegs…',
  himym_ted: 'Polishing the Blue French Horn & Uncrossing the Swords…',
  himym_barney: 'Arming Security Lasers & Warming Up the 300″ Screen…',
  psych: 'Switching On the Green Neon Window Sign & Hiding a Pineapple…',
};

function yieldFrames(ms = 24): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.setTimeout(resolve, ms);
      });
    });
  });
}

export class SitcomEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly onHudUpdate: (snap: HudSnapshot) => void;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly envStudio: EnvironmentStudio;
  private readonly post: PostProcessPipeline;
  private readonly models: ModelLibrary;
  private readonly audio: StudioAudio;

  private readonly setCache = new Map<SceneId, BuiltSet>();
  private activeSet: BuiltSet | null = null;
  private activeSceneId: SceneId = 'hub';
  private mood: LightingMood = 'day';
  private quality: QualityLevel = 'high';
  private shadowBakeTimer = 0;
  private shadowBakeAccum = 0;

  private ready = false;
  private started = false;
  private disposed = false;
  private loadProgress = 0;
  private loadStage = 'Initializing WebGL2 Studio Renderer…';

  private transitioning = false;
  private transitionScene: SceneId = 'hub';
  private transitionTitle = '';
  private transitionTag = '';

  // Player state
  private playerPos = { x: 0, y: 0, z: 6.2 };
  private yaw = 0;
  private pitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private velY = 0;
  private onGround = true;
  private eyeHeight = PLAYER_EYE_STAND;
  private crouching = false;
  private bobPhase = 0;
  private pointerLocked = false;
  private dragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private dragDist = 0;
  private keys = new Set<string>();

  // Interaction & UI state
  private readonly raycaster = new THREE.Raycaster();
  private readonly screenCenter = new THREE.Vector2(0, 0);
  private readonly tmpVec3 = new THREE.Vector3();
  private readonly lightPool: THREE.PointLight[] = [];
  private lightPoolAccum = 0;
  private raycastAccum = 0;
  private activeInteractable: InteractableProp | null = null;
  private inspectCard: InspectCardData | null = null;
  private drawerOpen = false;
  private photoMode = false;
  private tourActive = false;
  private tourIndex = 0;
  private tourTime = 0;
  private musicAutoCorner = true;
  private manualTrackOverride: SitcomTrackId | null = null;
  private onMemorabiliaFloor = false;
  private modalPaused = false;
  private thirdPerson = true;
  private localSpeed = 0;
  private localEmote: EmoteId = 'none';
  private localEmoteTimer = 0;
  private localAvatarConfig: AvatarConfig | null = null;
  private localAvatarRig: AvatarRig | null = null;
  private localAvatarGen = 0;
  private readonly remoteGroup = new THREE.Group();
  private latestPeers: RemotePlayerData[] = [];
  private readonly remoteEntries = new Map<
    string,
    {
      data: RemotePlayerData;
      fp: string;
      rig: AvatarRig | null;
      loading: boolean;
      curX: number;
      curY: number;
      curZ: number;
      curYaw: number;
      lastChatSeq: number;
    }
  >();
  private eggsFound = new Set<string>();
  private miniScores = new Map<string, number>();
  private miniScoreBanner: { label: string; value: number } | null = null;
  private miniScoreTimer = 0;
  private toast: ToastData | null = null;
  private toastTimer = 0;
  private toastSeq = 1;

  // Timing
  private rafId: number | null = null;
  private elapsed = 0;
  private lastTime = 0;
  private hudAccum = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    this.onHudUpdate = onHudUpdate;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    const width = Math.max(1, canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, canvas.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    this.renderer.setSize(width, height, false);

    this.scene = new THREE.Scene();
    this.scene.add(this.remoteGroup);
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.18, 85);
    this.camera.rotation.order = 'YXZ';
    this.raycaster.far = 5.5;

    // Permanent 4-light dynamic pool eliminates costly 14-light + RectAreaLight per-pixel shaders!
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xfff0d4, 0, 14, 2);
      this.scene.add(pl);
      this.lightPool.push(pl);
    }

    // Choose safe initial quality (keep Ultra on real hardware GPUs, High default for snappy FPS)
    this.quality = 'high';
    this.envStudio = new EnvironmentStudio(this.renderer);
    this.post = new PostProcessPipeline(this.renderer, this.scene, this.camera, width, height, this.quality);
    this.models = new ModelLibrary();
    this.audio = new StudioAudio();

    this.bindEvents();
    this.emitHud();
    void this.boot();
  }

  private async boot(): Promise<void> {
    this.loadStage = 'Loading 43 Blender 5.3 Hero Models (.glb)…';
    this.loadProgress = 8;
    this.emitHud();

    await this.models.preloadAll((done, total, name) => {
      if (this.disposed) return;
      this.loadProgress = 8 + Math.round((done / total) * 62);
      this.loadStage = `Loading asset ${done}/${total} — ${name.replace(/_/g, ' ')}`;
      if (done === total || done % 3 === 0) this.emitHud();
    });

    if (this.disposed) return;
    this.loadStage = 'Building Stage 99 Soundstage Lobby…';
    this.loadProgress = 78;
    this.emitHud();
    await yieldFrames(20);

    await this.mountSet('hub', 'hub', false);
    if (this.disposed) return;

    this.loadStage = 'Baking HDR Reflections & Warming Shaders…';
    this.loadProgress = 94;
    this.emitHud();
    const bootPre = () => this.renderer.compile(this.scene, this.camera);
    if (typeof this.renderer.compileAsync === 'function') {
      try {
        await this.renderer.compileAsync(this.scene, this.camera);
      } catch {
        bootPre();
      }
    } else {
      bootPre();
    }
    this.post.render();
    await yieldFrames(50);

    this.ready = true;
    this.loadProgress = 100;
    this.loadStage = 'Ready — Cue the Studio Lights!';
    this.emitHud();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private async mountSet(sceneId: SceneId, spawnId: SpawnLocationId, withLoader: boolean): Promise<void> {
    const meta = SCENE_META[sceneId];
    if (withLoader) {
      this.transitioning = true;
      this.transitionScene = sceneId;
      this.transitionTitle = meta.title;
      this.transitionTag = SET_TAGLINES[sceneId];
      this.emitHud();
      await yieldFrames(420);
    }

    if (this.activeSet) {
      this.scene.remove(this.activeSet.group);
      this.activeSet = null;
    }

    this.activeSceneId = sceneId;
    let built = this.setCache.get(sceneId);
    if (!built) {
      built = SET_BUILDERS[sceneId]({
        models: this.models,
        initialMood: this.mood,
      });
      this.setCache.set(sceneId, built);
    }
    this.activeSet = built;
    this.scene.add(built.group);

    this.applySceneAtmosphere(built);

    const spawn = SPAWN_LOCATIONS[spawnId];
    this.playerPos = { x: spawn.position.x, y: spawn.position.y, z: spawn.position.z };
    this.yaw = spawn.yaw;
    this.targetYaw = spawn.yaw;
    this.pitch = spawn.pitch ?? -0.02;
    this.targetPitch = this.pitch;
    this.velY = 0;
    this.onGround = true;
    this.tourActive = false;
    this.tourIndex = 0;
    this.tourTime = 0;
    this.activeInteractable = null;
    this.inspectCard = null;
    if (sceneId !== 'hub' && !this.manualTrackOverride) {
      this.audio.stopTheme();
    }
    this.onMemorabiliaFloor = sceneId === 'hub' && this.playerPos.y >= 3.2;
    this.reconcileRemotePlayers();
    this.syncCamera();
    this.updateLightPool();

    // Bake static shadows + pre-compile shaders & warm GPU buffers BEHIND the loading curtain (zero room-entry hitch!)
    this.renderer.shadowMap.needsUpdate = true;
    this.shadowBakeTimer = 0;
    if (typeof this.renderer.compileAsync === 'function') {
      try {
        await this.renderer.compileAsync(this.scene, this.camera);
      } catch {
        this.renderer.compile(this.scene, this.camera);
      }
    } else {
      this.renderer.compile(this.scene, this.camera);
    }
    this.post.render();
    await yieldFrames(48);

    if (withLoader) {
      this.transitioning = false;
      this.showToast(meta.badge, `Welcome to ${spawn.label}`, 2.8);
    }
    this.emitHud();
  }

  private applySceneAtmosphere(set: BuiltSet): void {
    this.scene.background = new THREE.Color(set.backgroundColor[this.mood]);
    this.scene.fog = new THREE.FogExp2(set.fogColor[this.mood], set.fogDensity);
    this.scene.environment = this.envStudio.getEnvironment(set.id, this.mood);
    (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
      Math.min(1.18, set.envIntensity[this.mood] * 1.15);
    this.renderer.toneMappingExposure =
      set.colorGrade.exposure * (this.mood === 'day' ? 0.88 : this.mood === 'golden' ? 0.92 : 0.96);
    this.post.setColorGrade(set.colorGrade);
    set.applyMood(this.mood);
    this.updateLightPool();
    this.renderer.shadowMap.needsUpdate = true;
  }

  public startExperience(spawnId: SpawnLocationId = 'hub'): void {
    this.audio.unlock();
    this.started = true;
    this.drawerOpen = false;
    this.audio.playSfx('chime');
    if (this.thirdPerson && !this.localAvatarRig && this.localAvatarConfig) {
      void this.rebuildLocalAvatar(this.localAvatarConfig);
    }
    if (spawnId !== 'hub') {
      void this.portalTo(spawnId);
    } else {
      this.showToast('STAGE 99 OPEN', 'Walk to any of the 7 glowing doors, or press V for 1P/3P and M for Sets.', 4.0);
    }
    this.emitHud();
  }

  public async portalTo(target: SpawnLocationId): Promise<void> {
    if (this.transitioning) return;
    const spawn = SPAWN_LOCATIONS[target];
    this.drawerOpen = false;
    this.inspectCard = null;
    this.started = true;
    if (spawn.sceneId === this.activeSceneId && this.activeSet) {
      // Smooth local teleport inside multi-zone sets (e.g. HIMYM or B99 Floor 2 / Jail)
      this.transitioning = true;
      this.transitionScene = spawn.sceneId;
      this.transitionTitle = spawn.label;
      this.transitionTag = spawn.subtitle;
      this.emitHud();
      await yieldFrames(320);
      this.playerPos = { ...spawn.position };
      this.yaw = spawn.yaw;
      this.targetYaw = spawn.yaw;
      this.pitch = spawn.pitch ?? -0.02;
      this.targetPitch = this.pitch;
      this.velY = 0;
      this.tourActive = false;
      if (spawn.sceneId !== 'hub' && !this.manualTrackOverride) {
        this.audio.stopTheme();
      }
      this.onMemorabiliaFloor = spawn.sceneId === 'hub' && this.playerPos.y >= 3.2;
      this.syncCamera();
      await yieldFrames(140);
      this.transitioning = false;
      this.showToast(spawn.badge, spawn.label, 2.4);
      this.emitHud();
      return;
    }
    await this.mountSet(spawn.sceneId, target, true);
  }

  public setMood(mood: LightingMood): void {
    this.mood = mood;
    if (this.activeSet) {
      this.applySceneAtmosphere(this.activeSet);
    }
    this.audio.playSfx('click');
    this.showToast('Lighting Updated', mood === 'day' ? 'Crisp Studio Day' : mood === 'golden' ? 'Golden Hour Sunlight' : 'Late-Night Neon Mood', 1.8);
    this.emitHud();
  }

  public cycleMood(): void {
    const next: LightingMood = this.mood === 'day' ? 'golden' : this.mood === 'golden' ? 'night' : 'day';
    this.setMood(next);
  }

  public setQuality(q: QualityLevel): void {
    this.quality = q;
    this.renderer.shadowMap.type = q === 'ultra' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.post.setQuality(q);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'ultra' ? 1.25 : q === 'high' ? 1.0 : 0.8));
    this.resize();
    this.renderer.shadowMap.needsUpdate = true;
    this.audio.playSfx('click');
    this.showToast('Graphics Preset', q.toUpperCase(), 1.6);
    this.emitHud();
  }

  public toggleTour(): void {
    if (!this.activeSet || this.activeSet.tourKeyframes.length === 0) return;
    this.tourActive = !this.tourActive;
    this.tourIndex = 0;
    this.tourTime = 0;
    if (this.tourActive) {
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
      this.updateTour(0);
    }
    this.audio.playSfx('click');
    this.emitHud();
  }

  public stepTour(delta: number): void {
    if (!this.activeSet || this.activeSet.tourKeyframes.length === 0) return;
    const len = this.activeSet.tourKeyframes.length;
    if (!this.tourActive) {
      this.tourActive = true;
      this.tourIndex = ((delta % len) + len) % len;
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    } else {
      this.tourIndex = (((this.tourIndex + delta) % len) + len) % len;
    }
    this.tourTime = 0;
    this.updateTour(0);
    this.audio.playSfx('click');
    this.emitHud();
  }

  public togglePhotoMode(): void {
    this.photoMode = !this.photoMode;
    if (this.photoMode && document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
    this.audio.playSfx('click');
    this.emitHud();
  }

  public takePhoto(): string {
    this.post.render();
    const url = this.canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `stage99-${this.activeSceneId}-${Date.now()}.png`;
    a.click();
    this.audio.playSfx('chime');
    this.showToast('Snapshot Saved', 'PNG downloaded to your browser.', 2.2);
    return url;
  }

  public toggleMute(): void {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.emitHud();
  }

  public selectMusicTrack(id: SitcomTrackId | null): void {
    this.audio.unlock();
    if (id === null) {
      this.stopMusic();
      return;
    }
    this.manualTrackOverride = id;
    this.audio.playTheme(id);
    this.emitHud();
  }

  public stopMusic(): void {
    this.manualTrackOverride = null;
    this.musicAutoCorner = false;
    this.audio.stopTheme();
    this.emitHud();
  }

  public toggleAutoCornerMusic(): void {
    this.audio.unlock();
    this.musicAutoCorner = !this.musicAutoCorner;
    if (this.musicAutoCorner) {
      this.manualTrackOverride = null;
      this.updateCornerMusic();
    } else if (!this.manualTrackOverride) {
      this.audio.stopTheme();
    }
    this.emitHud();
  }

  public setModalPaused(paused: boolean): void {
    this.modalPaused = paused;
    if (paused) {
      this.keys.clear();
      this.dragging = false;
      this.localSpeed = 0;
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    }
  }

  public setLocalAvatar(config: AvatarConfig): void {
    this.localAvatarConfig = config;
    if (this.thirdPerson || this.localAvatarRig) {
      void this.rebuildLocalAvatar(config);
    }
  }

  private async rebuildLocalAvatar(config: AvatarConfig): Promise<void> {
    const gen = ++this.localAvatarGen;
    try {
      const rig = await buildAvatarRig(config, { showNameplate: false });
      if (this.disposed || gen !== this.localAvatarGen) {
        rig.dispose();
        return;
      }
      if (this.localAvatarRig) {
        this.scene.remove(this.localAvatarRig.root);
        this.localAvatarRig.dispose();
      }
      this.localAvatarRig = rig;
      rig.root.visible = this.thirdPerson && !this.tourActive;
      this.scene.add(rig.root);
      this.syncCamera();
    } catch (err) {
      console.warn('[Stage99] Failed to load local Blender avatar:', err);
    }
  }

  public toggleThirdPerson(): void {
    this.thirdPerson = !this.thirdPerson;
    if (this.thirdPerson && !this.localAvatarRig && this.localAvatarConfig) {
      void this.rebuildLocalAvatar(this.localAvatarConfig);
    }
    if (this.localAvatarRig) {
      this.localAvatarRig.root.visible = this.thirdPerson && !this.tourActive;
    }
    this.syncCamera();
    this.audio.playSfx('click');
    this.showToast(
      this.thirdPerson ? '3rd-Person Avatar View' : '1st-Person View',
      this.thirdPerson ? 'Press V anytime to return to 1st-person.' : 'Back inside the character lens.',
      1.8
    );
    this.emitHud();
  }

  public triggerLocalEmote(emote: EmoteId): void {
    this.localEmote = emote;
    this.localEmoteTimer = emote === 'none' ? 0 : 3.4;
  }

  public sendLocalChatBubble(text: string): void {
    this.localAvatarRig?.setChat(text);
  }

  public getLocalPose(): { sceneId: SceneId; x: number; y: number; z: number; yaw: number; speed: number } {
    return {
      sceneId: this.activeSceneId,
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      yaw: this.yaw + Math.PI,
      speed: this.localSpeed,
    };
  }

  public setRemotePlayers(peers: RemotePlayerData[]): void {
    this.latestPeers = peers;
    this.reconcileRemotePlayers();
  }

  private reconcileRemotePlayers(): void {
    const visibleIds = new Set<string>();
    for (const p of this.latestPeers) {
      if (p.sceneId !== this.activeSceneId) continue;
      visibleIds.add(p.uid);
      const fp = avatarFingerprint(p.avatar);
      const existing = this.remoteEntries.get(p.uid);
      if (existing) {
        existing.data = p;
        if (existing.rig && p.chatSeq && p.chatSeq !== existing.lastChatSeq) {
          existing.lastChatSeq = p.chatSeq;
          existing.rig.setChat(p.chat ?? '');
        }
        if (existing.fp !== fp && !existing.loading) {
          existing.fp = fp;
          existing.loading = true;
          const uid = p.uid;
          void buildAvatarRig(
            { ...p.avatar, displayName: p.name },
            { showNameplate: true, accent: SCENE_META[p.sceneId]?.accent ?? '#f6b73c' }
          )
            .then((rig) => {
              const cur = this.remoteEntries.get(uid);
              if (!cur || this.disposed || cur.fp !== fp) {
                rig.dispose();
                return;
              }
              if (cur.rig) {
                this.remoteGroup.remove(cur.rig.root);
                cur.rig.dispose();
              }
              cur.rig = rig;
              cur.loading = false;
              rig.root.position.set(cur.curX, cur.curY, cur.curZ);
              rig.root.rotation.y = cur.curYaw;
              this.remoteGroup.add(rig.root);
            })
            .catch(() => {
              const cur = this.remoteEntries.get(uid);
              if (cur) cur.loading = false;
            });
        }
      } else {
        const entry = {
          data: p,
          fp,
          rig: null as AvatarRig | null,
          loading: true,
          curX: p.x,
          curY: p.y,
          curZ: p.z,
          curYaw: p.yaw,
          lastChatSeq: p.chatSeq ?? 0,
        };
        this.remoteEntries.set(p.uid, entry);
        const uid = p.uid;
        void buildAvatarRig(
          { ...p.avatar, displayName: p.name },
          { showNameplate: true, accent: SCENE_META[p.sceneId]?.accent ?? '#f6b73c' }
        )
          .then((rig) => {
            const cur = this.remoteEntries.get(uid);
            if (!cur || this.disposed || cur.fp !== fp) {
              rig.dispose();
              return;
            }
            cur.rig = rig;
            cur.loading = false;
            rig.root.position.set(cur.curX, cur.curY, cur.curZ);
            rig.root.rotation.y = cur.curYaw;
            this.remoteGroup.add(rig.root);
          })
          .catch(() => {
            const cur = this.remoteEntries.get(uid);
            if (cur) cur.loading = false;
          });
      }
    }

    for (const [uid, entry] of this.remoteEntries.entries()) {
      if (!visibleIds.has(uid)) {
        if (entry.rig) {
          this.remoteGroup.remove(entry.rig.root);
          entry.rig.dispose();
        }
        this.remoteEntries.delete(uid);
      }
    }
  }

  private updateAvatars(dt: number): void {
    if (this.localEmoteTimer > 0) {
      this.localEmoteTimer -= dt;
      if (this.localEmoteTimer <= 0) this.localEmote = 'none';
    }
    if (this.localAvatarRig && this.localAvatarRig.root.visible) {
      animateAvatarRig(this.localAvatarRig, dt, this.elapsed, this.localSpeed, this.localEmote);
    }

    const alpha = 1 - Math.exp(-12 * Math.max(0.001, dt));
    for (const entry of this.remoteEntries.values()) {
      entry.curX += (entry.data.x - entry.curX) * alpha;
      entry.curY += (entry.data.y - entry.curY) * alpha;
      entry.curZ += (entry.data.z - entry.curZ) * alpha;
      let dYaw = entry.data.yaw - entry.curYaw;
      dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
      entry.curYaw += dYaw * alpha;
      if (entry.rig) {
        entry.rig.root.position.set(entry.curX, entry.curY, entry.curZ);
        entry.rig.root.rotation.y = entry.curYaw;
        animateAvatarRig(entry.rig, dt, this.elapsed, entry.data.speed, entry.data.emote);
      }
    }
  }

  private getTrackForZone(zoneName: string): SitcomTrackId | null {
    if (!zoneName.startsWith('Memorabilia')) return null;
    if (zoneName.includes('Office')) return 'office';
    if (zoneName.includes('Friends')) return 'friends';
    if (zoneName.includes('New Girl')) return 'newgirl';
    if (zoneName.includes('Brooklyn')) return 'b99';
    if (zoneName.includes('Big Bang')) return 'tbbt';
    if (zoneName.includes('HIMYM')) return 'himym';
    if (zoneName.includes('Psych')) return 'psych';
    return null;
  }

  private updateCornerMusic(): void {
    const onF2 = this.activeSceneId === 'hub' && this.playerPos.y >= 3.2;
    this.onMemorabiliaFloor = onF2;
    if (!this.musicAutoCorner || this.manualTrackOverride) return;
    if (!onF2) {
      if (this.audio.getCurrentTheme() !== null) this.audio.stopTheme();
      return;
    }
    const track = this.getTrackForZone(this.getCurrentZoneName());
    if (track) {
      this.audio.playTheme(track);
    }
  }

  public toggleDrawer(): void {
    this.drawerOpen = !this.drawerOpen;
    if (this.drawerOpen && document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
    this.audio.playSfx('click');
    this.emitHud();
  }

  public closeInspect(): void {
    this.inspectCard = null;
    this.emitHud();
  }

  public showToast(title: string, body: string, duration = 3.2): void {
    this.toast = { id: this.toastSeq++, title, body };
    this.toastTimer = duration;
    this.emitHud();
  }

  public interactCurrent(): void {
    if (!this.activeInteractable || !this.activeSet) return;
    const ctx: InteractableContext = {
      sceneId: this.activeSceneId,
      playSfx: (name) => this.audio.playSfx(name),
      showToast: (t, b, d) => this.showToast(t, b, d),
      openInspect: (card) => {
        this.inspectCard = card;
        if (document.pointerLockElement === this.canvas) document.exitPointerLock();
        this.emitHud();
      },
      collectEasterEgg: (eggId, label, showTitle) => {
        if (!this.eggsFound.has(eggId)) {
          this.eggsFound.add(eggId);
          this.audio.playSfx('chime');
          this.showToast(
            `Easter Egg Found (${this.eggsFound.size}/${TOTAL_EASTER_EGGS})`,
            `${showTitle} — ${label}`,
            3.8
          );
          this.emitHud();
        }
      },
      portalTo: (target) => {
        void this.portalTo(target);
      },
      incrementMiniScore: (key, amount = 1) => {
        const next = (this.miniScores.get(key) ?? 0) + amount;
        this.miniScores.set(key, next);
        this.miniScoreBanner = { label: key, value: next };
        this.miniScoreTimer = 3.6;
        this.emitHud();
        return next;
      },
      getMiniScore: (key) => this.miniScores.get(key) ?? 0,
    };
    this.activeInteractable.onInteract(ctx);
    // Doors no longer cast dynamic shadows, so NEVER rebake shadow map on door toggle -> ZERO flickering!
  }

  private updatePlayer(dt: number): void {
    if (!this.activeSet || !this.started || this.drawerOpen || this.inspectCard || this.tourActive || this.transitioning || this.modalPaused) {
      this.localSpeed = 0;
      return;
    }

    const forwardInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const rightInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Keyboard look fallback (Q/E or Z/X excluded since E interacts)
    const speed = sprinting ? SPRINT_SPEED : WALK_SPEED;

    const sinY = Math.sin(this.targetYaw);
    const cosY = Math.cos(this.targetYaw);
    const fx = -sinY;
    const fz = -cosY;
    const rx = cosY;
    const rz = -sinY;

    let mx = fx * forwardInput + rx * rightInput;
    let mz = fz * forwardInput + rz * rightInput;
    const mag = Math.hypot(mx, mz);
    if (mag > 0.001) {
      mx = (mx / mag) * speed;
      mz = (mz / mag) * speed;
      this.localSpeed = speed;
    } else {
      this.localSpeed = 0;
    }

    // Sub-step horizontal collision for zero wall/door tunneling
    const subSteps = 4;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      this.playerPos.x += mx * subDt;
      this.playerPos.z += mz * subDt;
      resolveHorizontalCollisions(this.playerPos, this.activeSet.colliders);
    }

    // Vertical gravity & multi-floor stair/mezzanine resolution
    const groundY = getFloorHeightAt(
      this.playerPos.x,
      this.playerPos.z,
      this.playerPos.y,
      this.activeSet.platforms,
      this.activeSet.stairs
    );

    if (this.onGround && this.keys.has('Space')) {
      this.velY = JUMP_SPEED;
      this.onGround = false;
    }

    this.velY -= GRAVITY * dt;
    this.playerPos.y += this.velY * dt;
    if (this.playerPos.y <= groundY + 0.06 && this.velY <= 0) {
      this.playerPos.y = groundY;
      this.velY = 0;
      this.onGround = true;
    } else if (this.onGround && Math.abs(this.playerPos.y - groundY) < 0.72) {
      this.playerPos.y += (groundY - this.playerPos.y) * Math.min(1, dt * 16);
    } else if (this.playerPos.y > groundY + 0.12) {
      this.onGround = false;
    }

    // Smooth camera damping & subtle walk bob
    const damp = 1 - Math.exp(-18 * dt);
    this.yaw += (this.targetYaw - this.yaw) * damp;
    this.pitch += (this.targetPitch - this.pitch) * damp;

    const targetEye = this.crouching ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
    this.eyeHeight += (targetEye - this.eyeHeight) * (1 - Math.exp(-12 * dt));

    if (mag > 0.1 && this.onGround) {
      this.bobPhase += dt * (sprinting ? 12.5 : 8.5);
      this.audio.playSfx('step');
    }

    this.syncCamera(mag > 0.1 && this.onGround ? Math.sin(this.bobPhase) * 0.032 : 0);
  }

  private updateTour(dt: number): void {
    if (!this.activeSet || !this.tourActive) return;
    const frames = this.activeSet.tourKeyframes;
    if (frames.length === 0) return;
    let curr = frames[this.tourIndex % frames.length];
    this.tourTime += Math.max(0, dt);
    let t = curr.duration > 0 ? this.tourTime / curr.duration : 0;
    if (t >= 1) {
      this.tourIndex = (this.tourIndex + 1) % frames.length;
      this.tourTime = 0;
      t = 0;
      curr = frames[this.tourIndex % frames.length];
      this.emitHud();
    }
    t = Math.max(0, Math.min(1, t));
    const next = frames[(this.tourIndex + 1) % frames.length];
    // Hold steadily on each labeled shot (72%) before smoothly gliding to the next
    const p = Math.max(0, (t - 0.72) / 0.28);
    const s = p * p * (3 - 2 * p);
    this.camera.position.set(
      curr.position.x + (next.position.x - curr.position.x) * s,
      curr.position.y + (next.position.y - curr.position.y) * s,
      curr.position.z + (next.position.z - curr.position.z) * s
    );
    this.camera.lookAt(
      curr.lookAt.x + (next.lookAt.x - curr.lookAt.x) * s,
      curr.lookAt.y + (next.lookAt.y - curr.lookAt.y) * s,
      curr.lookAt.z + (next.lookAt.z - curr.lookAt.z) * s
    );
  }

  private syncCamera(bobY = 0): void {
    if (this.thirdPerson && !this.tourActive && this.localAvatarRig) {
      this.localAvatarRig.root.visible = true;
      this.localAvatarRig.root.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      this.localAvatarRig.root.rotation.y = this.yaw + Math.PI;
      const dist = 2.35;
      const sx = Math.sin(this.yaw);
      const cz = Math.cos(this.yaw);
      let cx = this.playerPos.x + sx * dist;
      let czPos = this.playerPos.z + cz * dist;
      const cy = Math.max(this.playerPos.y + 0.55, this.playerPos.y + 1.72 - Math.sin(this.pitch) * 1.15);
      const bounds = this.activeSet?.mapBounds;
      if (bounds) {
        cx = Math.max(bounds.minX + 0.4, Math.min(bounds.maxX - 0.4, cx));
        czPos = Math.max(bounds.minZ + 0.4, Math.min(bounds.maxZ - 0.4, czPos));
      }
      this.camera.position.set(cx, cy, czPos);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.38, this.playerPos.z);
      return;
    }
    if (this.localAvatarRig) {
      this.localAvatarRig.root.visible = false;
    }
    this.camera.position.set(this.playerPos.x, this.playerPos.y + this.eyeHeight + bobY, this.playerPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  private updateLightPool(): void {
    const src = (this.activeSet?.group.userData.pooledLights as THREE.PointLight[] | undefined) ?? [];
    const camPos = this.camera.position;
    const picked: Array<{ l: THREE.PointLight; score: number }> = [];
    for (let i = 0; i < src.length; i++) {
      const l = src[i];
      if (l.intensity <= 0.01) continue;
      const distSq = l.position.distanceToSquared(camPos);
      const range = Math.max(5, l.distance || 12);
      const score = distSq / (range * range);
      if (picked.length < 4) {
        picked.push({ l, score });
        picked.sort((a, b) => a.score - b.score);
      } else if (score < picked[3].score) {
        picked[3] = { l, score };
        picked.sort((a, b) => a.score - b.score);
      }
    }
    for (let i = 0; i < this.lightPool.length; i++) {
      const dst = this.lightPool[i];
      const entry = picked[i];
      if (entry) {
        dst.position.copy(entry.l.position);
        dst.color.copy(entry.l.color);
        dst.intensity = entry.l.intensity;
        dst.distance = entry.l.distance;
        dst.decay = entry.l.decay;
      } else {
        dst.intensity = 0;
      }
    }
  }

  private updateInteractionRaycast(): void {
    if (!this.activeSet || !this.started || this.drawerOpen || this.inspectCard || this.tourActive) {
      this.activeInteractable = null;
      return;
    }
    const camPos = this.camera.position;
    const objects: THREE.Object3D[] = [];
    for (const item of this.activeSet.interactables) {
      item.object.getWorldPosition(this.tmpVec3);
      const reach = (item.maxDistance ?? 3.6) + 2.5;
      if (this.tmpVec3.distanceToSquared(camPos) <= reach * reach) {
        objects.push(item.object);
      }
    }
    if (objects.length === 0) {
      this.activeInteractable = null;
      return;
    }

    this.raycaster.setFromCamera(this.screenCenter, this.camera);
    const hits = this.raycaster.intersectObjects(objects, true);
    let found: InteractableProp | null = null;
    for (const hit of hits) {
      let node: THREE.Object3D | null = hit.object;
      while (node) {
        const match = this.activeSet.interactables.find((it) => it.object === node);
        if (match) {
          const maxD = match.maxDistance ?? 3.8;
          if (hit.distance <= maxD) found = match;
          break;
        }
        node = node.parent;
      }
      if (found) break;
    }
    this.activeInteractable = found;
  }

  private getCurrentZoneName(): string {
    if (!this.activeSet) return '';
    for (const z of this.activeSet.zones) {
      const minY = z.minY ?? -1;
      const maxY = z.maxY ?? 20;
      if (
        this.playerPos.x >= z.minX &&
        this.playerPos.x <= z.maxX &&
        this.playerPos.z >= z.minZ &&
        this.playerPos.z <= z.maxZ &&
        this.playerPos.y >= minY &&
        this.playerPos.y <= maxY
      ) {
        return z.name;
      }
    }
    return this.activeSet.title;
  }

  private readonly loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = Math.min(0.25, Math.max(0.001, (now - this.lastTime) / 1000));
    const physDt = Math.min(0.05, rawDt);
    this.lastTime = now;
    this.elapsed += physDt;

    if (this.tourActive) {
      this.updateTour(rawDt);
    } else {
      this.updatePlayer(physDt);
    }

    this.raycastAccum += rawDt;
    if (this.raycastAccum >= 0.1) {
      this.raycastAccum = 0;
      this.updateInteractionRaycast();
    }

    this.lightPoolAccum += rawDt;
    if (this.lightPoolAccum >= 0.1) {
      this.lightPoolAccum = 0;
      this.updateLightPool();
    }

    this.activeSet?.update(physDt, this.elapsed, this.mood);
    this.updateAvatars(physDt);
    this.updateCornerMusic();

    if (this.shadowBakeTimer > 0) {
      this.shadowBakeTimer -= rawDt;
      this.shadowBakeAccum += rawDt;
      // Throttle shadow map rebuilds to ~8 Hz while doors animate (silky smooth FPS!)
      if (this.shadowBakeAccum >= 0.125 || this.shadowBakeTimer <= 0) {
        this.shadowBakeAccum = 0;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= rawDt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.miniScoreTimer > 0) {
      this.miniScoreTimer -= rawDt;
      if (this.miniScoreTimer <= 0) this.miniScoreBanner = null;
    }

    this.post.render();

    this.fpsAccum += rawDt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.hudAccum += rawDt;
    if (this.hudAccum >= 1 / 6) {
      this.hudAccum = 0;
      this.emitHud();
    }
  };

  private emitHud(): void {
    const meta = SCENE_META[this.activeSceneId];
    const tourLabel =
      this.tourActive && this.activeSet && this.activeSet.tourKeyframes.length > 0
        ? this.activeSet.tourKeyframes[this.tourIndex % this.activeSet.tourKeyframes.length].label
        : '';

    this.onHudUpdate({
      ready: this.ready,
      started: this.started,
      loadProgress: this.loadProgress,
      loadStage: this.loadStage,
      activeScene: this.activeSceneId,
      setTitle: this.activeSet?.title ?? meta.title,
      showBadge: this.activeSet?.showBadge ?? meta.badge,
      accent: this.activeSet?.accent ?? meta.accent,
      zoneName: this.getCurrentZoneName(),
      floorLabel: (this.tourActive ? this.camera.position.y : this.playerPos.y) > 2.2 ? 'FLOOR 2' : 'FLOOR 1',
      mood: this.mood,
      quality: this.quality,
      pointerLocked: this.pointerLocked,
      tourActive: this.tourActive,
      tourLabel,
      photoMode: this.photoMode,
      muted: this.audio.isMuted(),
      drawerOpen: this.drawerOpen,
      fps: this.currentFps,
      playerPos: { ...this.playerPos },
      playerYaw: this.yaw,
      mapBounds: this.activeSet?.mapBounds ?? { minX: -12, maxX: 12, minZ: -8, maxZ: 8 },
      mapWalls: this.activeSet?.mapWalls ?? [],
      activePrompt: this.activeInteractable
        ? {
            label: this.activeInteractable.label,
            actionHint: this.activeInteractable.actionHint ?? 'Interact',
          }
        : null,
      inspectCard: this.inspectCard,
      eggsFound: this.eggsFound.size,
      eggsTotal: TOTAL_EASTER_EGGS,
      eggIdsFound: Array.from(this.eggsFound),
      transitioning: this.transitioning,
      transitionScene: this.transitionScene,
      transitionTitle: this.transitionTitle,
      transitionTag: this.transitionTag,
      toast: this.toast,
      miniScoreBanner: this.miniScoreBanner,
      musicTrack: this.audio.getCurrentTheme(),
      musicAutoCorner: this.musicAutoCorner,
      onMemorabiliaFloor: this.onMemorabiliaFloor,
      thirdPerson: this.thirdPerson,
    });
  }

  private readonly onResize = (): void => this.resize();
  private resize(): void {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.post.resize(w, h);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const tag = (document.activeElement?.tagName ?? '').toUpperCase();
    if (this.modalPaused || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = e.code;
    if (code === 'Tab') {
      e.preventDefault();
      if (this.started) this.toggleDrawer();
      return;
    }
    if (!this.started) return;

    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
      e.preventDefault();
    }
    this.keys.add(code);

    if (code === 'KeyE') {
      this.interactCurrent();
    } else if (code === 'KeyM') {
      this.toggleDrawer();
    } else if (code === 'KeyL') {
      this.cycleMood();
    } else if (code === 'KeyC') {
      this.toggleTour();
    } else if (code === 'BracketLeft' && this.tourActive) {
      this.stepTour(-1);
    } else if (code === 'BracketRight' && this.tourActive) {
      this.stepTour(1);
    } else if (code === 'KeyP') {
      this.togglePhotoMode();
    } else if (code === 'KeyX') {
      this.crouching = !this.crouching;
    } else if (code === 'KeyH') {
      void this.portalTo('hub');
    } else if (code === 'KeyV') {
      this.toggleThirdPerson();
    } else if (code === 'Escape') {
      if (this.inspectCard) this.closeInspect();
      else if (this.drawerOpen) this.toggleDrawer();
      else if (this.photoMode) this.togglePhotoMode();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (!this.started || this.drawerOpen || this.inspectCard) return;
    this.audio.unlock();
    this.dragging = true;
    this.dragDist = 0;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (!this.started || this.drawerOpen || this.inspectCard || this.tourActive) return;
    const sens = 0.0024;
    if (this.pointerLocked) {
      this.targetYaw -= e.movementX * sens;
      this.targetPitch = Math.max(-1.25, Math.min(1.25, this.targetPitch - e.movementY * sens));
    } else if (this.dragging) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.dragDist += Math.hypot(dx, dy);
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.targetYaw -= dx * sens * 1.4;
      this.targetPitch = Math.max(-1.25, Math.min(1.25, this.targetPitch - dy * sens * 1.4));
    }
  };

  private readonly onPointerUp = (): void => {
    if (this.dragging && this.dragDist < 6) {
      if (this.activeInteractable) {
        this.interactCurrent();
      } else if (!this.pointerLocked && !this.photoMode && !this.drawerOpen) {
        this.canvas.requestPointerLock?.();
      }
    }
    this.dragging = false;
  };

  private readonly onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    this.emitHud();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    for (const cached of this.setCache.values()) {
      cached.dispose?.();
    }
    this.setCache.clear();
    this.activeSet = null;
    if (this.localAvatarRig) {
      this.scene.remove(this.localAvatarRig.root);
      this.localAvatarRig.dispose();
      this.localAvatarRig = null;
    }
    for (const entry of this.remoteEntries.values()) {
      if (entry.rig) {
        this.remoteGroup.remove(entry.rig.root);
        entry.rig.dispose();
      }
    }
    this.remoteEntries.clear();
    this.envStudio.dispose();
    this.post.dispose();
    this.models.dispose();
    this.audio.dispose();
    clearTextureForge();
    this.renderer.dispose();
  }
}
