'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Music, Square, Trophy, X } from 'lucide-react';
import { SitcomEngine } from '@/engine/SitcomEngine';
import {
  SCENE_META,
  SITCOM_TRACKS,
  TOTAL_EASTER_EGGS,
  type HudSnapshot,
  type QualityLevel,
} from '@/types/sitcom';
import { WelcomeOverlay } from './WelcomeOverlay';
import { StageMapDrawer } from './StageMapDrawer';
import { Minimap } from './Minimap';
import { ControlBar } from './ControlBar';
import { UniverseLoader } from './UniverseLoader';
import { AvatarCustomizerModal } from './AvatarCustomizerModal';
import { OnlineConnectModal, OnlineHud } from './OnlineOverlay';
import {
  DEFAULT_AVATAR_MALE,
  loadSavedAvatar,
  saveLocalAvatar,
  type AvatarConfig,
  type EmoteId,
  type OnlineModeState,
  type RemotePlayerData,
} from '@/types/multiplayer';
import {
  isFirebaseConfigured,
  loadUserAvatarFromFirestore,
  saveUserAvatarToFirestore,
  signInGoogle,
  signInGuest,
  signOutOnline,
} from '@/lib/firebase';
import { MultiplayerClient } from '@/engine/multiplayer/MultiplayerClient';

const INITIAL_HUD: HudSnapshot = {
  ready: false,
  started: false,
  loadProgress: 0,
  loadStage: 'Booting Stage 99 Engine…',
  activeScene: 'hub',
  setTitle: SCENE_META.hub.title,
  showBadge: SCENE_META.hub.badge,
  accent: SCENE_META.hub.accent,
  zoneName: 'Stage 99 Main Concourse',
  floorLabel: 'FLOOR 1',
  mood: 'day',
  quality: 'high',
  pointerLocked: false,
  tourActive: false,
  tourLabel: '',
  photoMode: false,
  muted: false,
  drawerOpen: false,
  fps: 60,
  playerPos: { x: 0, y: 0, z: 6.2 },
  playerYaw: 0,
  mapBounds: { minX: -13, maxX: 13, minZ: -8, maxZ: 8 },
  mapWalls: [],
  activePrompt: null,
  inspectCard: null,
  eggsFound: 0,
  eggsTotal: TOTAL_EASTER_EGGS,
  eggIdsFound: [],
  transitioning: false,
  transitionScene: 'hub',
  transitionTitle: '',
  transitionTag: '',
  toast: null,
  miniScoreBanner: null,
  musicTrack: null,
  musicAutoCorner: true,
  onMemorabiliaFloor: false,
  thirdPerson: true,
};

export function SitcomExperience() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SitcomEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const uidRef = useRef<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [jukeboxOpen, setJukeboxOpen] = useState(false);

  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR_MALE);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [onlineModalOpen, setOnlineModalOpen] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState<OnlineModeState>('solo');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState('PUBLIC');
  const [peers, setPeers] = useState<RemotePlayerData[]>([]);
  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    const saved = loadSavedAvatar();
    setAvatar(saved);
    engineRef.current?.setLocalAvatar(saved);
  }, []);

  useEffect(() => {
    engineRef.current?.setModalPaused(customizerOpen || onlineModalOpen);
  }, [customizerOpen, onlineModalOpen]);

  useEffect(() => {
    if (onlineStatus !== 'online' || !mpClientRef.current) return;
    const timer = window.setInterval(() => {
      const engine = engineRef.current;
      const client = mpClientRef.current;
      if (engine && client && client.isConnected()) {
        client.pushLocalPose(engine.getLocalPose());
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [onlineStatus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SitcomEngine(canvas, (snap) => setHud(snap));
    engineRef.current = engine;
    engine.setLocalAvatar(loadSavedAvatar());
    return () => {
      void mpClientRef.current?.disconnect();
      mpClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSaveAvatar = (next: AvatarConfig) => {
    setAvatar(next);
    saveLocalAvatar(next);
    engineRef.current?.setLocalAvatar(next);
    setCustomizerOpen(false);
    const uid = uidRef.current;
    if (uid && onlineStatus === 'online') {
      void saveUserAvatarToFirestore(uid, next, hud.eggsFound);
      const engine = engineRef.current;
      if (engine && mpClientRef.current) {
        mpClientRef.current.updateAvatar(next, engine.getLocalPose());
      }
    }
    engineRef.current?.showToast('Avatar Saved', `${next.displayName} (${next.gender}) updated.`, 2.4);
  };

  const connectMultiplayer = async (uid: string, displayName: string, targetRoom: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    uidRef.current = uid;
    const cloudAvatar = await loadUserAvatarFromFirestore(uid);
    const activeAvatar = cloudAvatar
      ? { ...cloudAvatar, displayName: displayName || cloudAvatar.displayName }
      : { ...avatar, displayName: displayName || avatar.displayName };
    setAvatar(activeAvatar);
    saveLocalAvatar(activeAvatar);
    engine.setLocalAvatar(activeAvatar);
    void saveUserAvatarToFirestore(uid, activeAvatar, hud.eggsFound);

    if (!mpClientRef.current) {
      mpClientRef.current = new MultiplayerClient(activeAvatar, (list) => {
        setPeers(list);
        engineRef.current?.setRemotePlayers(list);
      });
    } else {
      mpClientRef.current.updateAvatar(activeAvatar, engine.getLocalPose());
    }
    await mpClientRef.current.connect(uid, targetRoom, engine.getLocalPose());
    const normalized = mpClientRef.current.getRoomCode();
    setRoomCode(normalized);
    setOnlineStatus('online');
    setOnlineModalOpen(false);
    if (!hud.started) {
      engine.startExperience('hub');
    }
    if (!hud.thirdPerson) {
      engine.toggleThirdPerson();
    }
    engine.showToast('ONLINE LIVE', `Joined room ${normalized}. Friends in this room appear live!`, 3.6);
  };

  const handleJoinGuest = async (name: string, targetRoom: string) => {
    setOnlineError(null);
    setOnlineStatus('connecting');
    try {
      const user = await signInGuest(name);
      await connectMultiplayer(user.uid, name, targetRoom);
    } catch (err) {
      setOnlineStatus('error');
      setOnlineError(err instanceof Error ? err.message : 'Could not sign in as guest.');
    }
  };

  const handleJoinGoogle = async (targetRoom: string) => {
    setOnlineError(null);
    setOnlineStatus('connecting');
    try {
      const user = await signInGoogle();
      await connectMultiplayer(user.uid, user.displayName || avatar.displayName || 'Player', targetRoom);
    } catch (err) {
      setOnlineStatus('error');
      setOnlineError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleSwitchRoom = async (nextRoom: string) => {
    const client = mpClientRef.current;
    const engine = engineRef.current;
    const uid = uidRef.current;
    if (!client || !engine || !uid) return;
    await client.connect(uid, nextRoom, engine.getLocalPose());
    setRoomCode(client.getRoomCode());
    engine.showToast('Room Switched', `Now in room ${client.getRoomCode()}.`, 2.2);
  };

  const handleDisconnectOnline = async () => {
    await mpClientRef.current?.disconnect();
    await signOutOnline().catch(() => {});
    uidRef.current = null;
    setPeers([]);
    engineRef.current?.setRemotePlayers([]);
    setOnlineStatus('solo');
    engineRef.current?.showToast('Solo Mode', 'Disconnected from online room.', 2.0);
  };

  const handleEmote = (emote: EmoteId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.triggerLocalEmote(emote);
    if (onlineStatus === 'online' && mpClientRef.current) {
      mpClientRef.current.sendEmote(emote, engine.getLocalPose());
    }
  };

  const handleSendChat = (text: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.sendLocalChatBubble(text);
    if (onlineStatus === 'online' && mpClientRef.current) {
      mpClientRef.current.sendChat(text, engine.getLocalPose());
    }
  };

  const cycleQuality = () => {
    const next: QualityLevel =
      hud.quality === 'high' ? 'ultra' : hud.quality === 'ultra' ? 'performance' : 'high';
    engineRef.current?.setQuality(next);
  };

  return (
    <div className="studio-root">
      <canvas
        ref={canvasRef}
        className={`studio-canvas ${hud.pointerLocked ? 'locked' : ''}`}
      />

      {/* Bespoke Per-Show Universe Loader Curtain */}
      <UniverseLoader
        active={hud.transitioning}
        sceneId={hud.transitionScene}
        title={hud.transitionTitle || hud.setTitle}
        tagline={hud.transitionTag}
      />

      {/* Opening Website Boot Loader & Start Menu */}
      {!hud.started && (
        <WelcomeOverlay
          ready={hud.ready}
          loadProgress={hud.loadProgress}
          loadStage={hud.loadStage}
          onLaunch={(target) => engineRef.current?.startExperience(target)}
          onOpenOnline={() => setOnlineModalOpen(true)}
          onOpenCustomizer={() => setCustomizerOpen(true)}
        />
      )}

      {/* Active Studio HUD */}
      {hud.started && !hud.photoMode && (
        <>
          <div className="glass-panel hud-top-left">
            <div className="hud-set-badge" style={{ color: hud.accent }}>
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: hud.accent,
                  boxShadow: `0 0 8px ${hud.accent}`,
                }}
              />
              <span>{hud.showBadge}</span>
            </div>
            <div className="hud-set-title">{hud.setTitle}</div>
            <div className="hud-zone-row">
              <span>{hud.tourActive ? `TOUR · ${hud.tourLabel}` : hud.zoneName}</span>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: 10 }}>{hud.floorLabel}</span>
            </div>
            <div className="hud-pill-row">
              <div className="hud-stat-chip">
                <Trophy size={12} color="#f6b73c" />
                <span>{hud.eggsFound}/{hud.eggsTotal}</span>
              </div>
              <div className="hud-stat-chip">
                <span>{hud.fps} FPS</span>
              </div>
              {hud.miniScoreBanner && (
                <div className="hud-stat-chip" style={{ borderColor: 'rgba(246,183,60,0.65)', color: '#fde68a' }}>
                  <span>{hud.miniScoreBanner.label}: {hud.miniScoreBanner.value}</span>
                </div>
              )}
            </div>
          </div>

          <Minimap
            bounds={hud.mapBounds}
            walls={hud.mapWalls}
            playerPos={hud.playerPos}
            playerYaw={hud.playerYaw}
            floorLabel={hud.floorLabel}
            accent={hud.accent}
          />

          {/* Compact Jukebox Toggle / Automatic Floor 2 Theme Playlist */}
          {(hud.onMemorabiliaFloor || jukeboxOpen) && (
            <div className="glass-panel jukebox-panel">
              <div className="jukebox-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Music size={12} color="#f6b73c" />
                  <span>THEME JUKEBOX</span>
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <button
                    className={`jukebox-chip ${hud.musicAutoCorner ? 'on' : ''}`}
                    onClick={() => engineRef.current?.toggleAutoCornerMusic()}
                    title="Auto-play each sitcom theme when stepping into its Floor 2 corner"
                  >
                    AUTO {hud.musicAutoCorner ? 'ON' : 'OFF'}
                  </button>
                  <button
                    className="jukebox-chip"
                    onClick={() => engineRef.current?.stopMusic()}
                    title="Stop theme music"
                  >
                    <Square size={9} fill="currentColor" />
                  </button>
                  {!hud.onMemorabiliaFloor && (
                    <button className="jukebox-chip" onClick={() => setJukeboxOpen(false)} title="Collapse">
                      <X size={10} />
                    </button>
                  )}
                </div>
              </div>
              <div className="jukebox-list">
                {SITCOM_TRACKS.map((tr) => {
                  const active = hud.musicTrack === tr.id;
                  return (
                    <button
                      key={tr.id}
                      className={`jukebox-track ${active ? 'playing' : ''}`}
                      style={{ '--track-accent': tr.accent } as React.CSSProperties}
                      onClick={() =>
                        active
                          ? engineRef.current?.stopMusic()
                          : engineRef.current?.selectMusicTrack(tr.id)
                      }
                    >
                      <span className="jukebox-dot" style={{ background: tr.accent }} />
                      <span className="jukebox-copy">
                        <span className="jukebox-show">{tr.show}</span>
                        <span className="jukebox-sub">{tr.title}</span>
                      </span>
                      <span className="jukebox-state">{active ? 'PLAY' : ''}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!hud.onMemorabiliaFloor && !jukeboxOpen && hud.activeScene === 'hub' && (
            <button
              className="glass-panel jukebox-fab"
              onClick={() => setJukeboxOpen(true)}
            >
              <Music size={12} color="#f6b73c" />
              <span>Theme Playlist</span>
            </button>
          )}

          <div className={`reticle ${hud.activePrompt ? 'active' : ''}`} />

          {hud.activePrompt && !hud.drawerOpen && !hud.inspectCard && (
            <button
              className="glass-panel interact-prompt"
              onClick={() => engineRef.current?.interactCurrent()}
            >
              <span className="key-cap">E</span>
              <span>{hud.activePrompt.label}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)' }}>
                · {hud.activePrompt.actionHint}
              </span>
            </button>
          )}

          <div className="glass-panel controls-hint">
            <span><kbd>WASD</kbd> Walk</span>
            <span><kbd>Shift</kbd> Sprint</span>
            <span><kbd>V</kbd> 3P Avatar</span>
            <span><kbd>E</kbd> Interact</span>
            <span><kbd>M</kbd> Sets</span>
            <span><kbd>X</kbd> Crouch</span>
          </div>

          {onlineStatus === 'online' && (
            <OnlineHud
              roomCode={roomCode}
              activeScene={hud.activeScene}
              peers={peers}
              onSwitchRoom={(code) => void handleSwitchRoom(code)}
              onJoinPeerSet={(target) => void engineRef.current?.portalTo(target)}
              onEmote={handleEmote}
              onSendChat={handleSendChat}
              onDisconnect={() => void handleDisconnectOnline()}
              onOpenCustomizer={() => setCustomizerOpen(true)}
            />
          )}

          <ControlBar
            mood={hud.mood}
            quality={hud.quality}
            tourActive={hud.tourActive}
            muted={hud.muted}
            thirdPerson={hud.thirdPerson}
            isOnline={onlineStatus === 'online'}
            onCycleMood={() => engineRef.current?.cycleMood()}
            onCycleQuality={cycleQuality}
            onToggleTour={() => engineRef.current?.toggleTour()}
            onPrevTour={() => engineRef.current?.stepTour(-1)}
            onNextTour={() => engineRef.current?.stepTour(1)}
            onTogglePhoto={() => engineRef.current?.togglePhotoMode()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onToggleThirdPerson={() => engineRef.current?.toggleThirdPerson()}
            onOpenCustomizer={() => setCustomizerOpen(true)}
            onOpenOnline={() => setOnlineModalOpen(true)}
            onOpenMap={() => engineRef.current?.toggleDrawer()}
            onGoHub={() => void engineRef.current?.portalTo('hub')}
          />
        </>
      )}

      {/* Photo Mode Frame */}
      {hud.started && hud.photoMode && (
        <>
          <div className="photo-frame" />
          <div className="glass-panel photo-bar">
            <button className="ctrl-btn active" onClick={() => engineRef.current?.takePhoto()}>
              <Camera size={15} />
              <span>Save PNG Snapshot</span>
            </button>
            <button className="ctrl-btn" onClick={() => engineRef.current?.cycleMood()}>
              <span>Lighting: {hud.mood}</span>
            </button>
            <button className="ctrl-btn" onClick={() => engineRef.current?.togglePhotoMode()}>
              <X size={15} />
              <span>Exit Photo</span>
            </button>
          </div>
        </>
      )}

      {/* Toast Notification */}
      {hud.toast && (
        <div key={hud.toast.id} className="glass-panel hud-toast">
          <div className="hud-toast-title">{hud.toast.title}</div>
          <div className="hud-toast-body">{hud.toast.body}</div>
        </div>
      )}

      {/* Inspect Easter Egg Card */}
      {hud.inspectCard && (
        <div className="inspect-backdrop" onClick={() => engineRef.current?.closeInspect()}>
          <div className="glass-panel inspect-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontFamily: 'var(--font-code)',
                  fontSize: 10.5,
                  letterSpacing: '0.2em',
                  color: hud.inspectCard.accent,
                  textTransform: 'uppercase',
                }}
              >
                {hud.inspectCard.showTitle}
              </span>
              <button className="ctrl-btn" onClick={() => engineRef.current?.closeInspect()}>
                <X size={14} />
              </button>
            </div>
            <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 32, letterSpacing: '0.04em', lineHeight: 1.05 }}>
              {hud.inspectCard.title}
            </h3>
            {hud.inspectCard.quote && (
              <p
                style={{
                  fontStyle: 'italic',
                  color: '#fde68a',
                  borderLeft: `3px solid ${hud.inspectCard.accent}`,
                  paddingLeft: 12,
                  fontSize: 14,
                }}
              >
                {hud.inspectCard.quote}
              </p>
            )}
            <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'rgba(241,245,249,0.85)' }}>
              {hud.inspectCard.description}
            </p>
          </div>
        </div>
      )}

      {/* Stage Map Drawer */}
      {hud.drawerOpen && (
        <StageMapDrawer
          activeScene={hud.activeScene}
          eggsFound={hud.eggsFound}
          eggsTotal={hud.eggsTotal}
          onSelect={(target) => void engineRef.current?.portalTo(target)}
          onClose={() => engineRef.current?.toggleDrawer()}
        />
      )}

      {/* Blender 5.3 Avatar Customizer */}
      {customizerOpen && (
        <AvatarCustomizerModal
          initial={avatar}
          onSave={handleSaveAvatar}
          onClose={() => setCustomizerOpen(false)}
        />
      )}

      {/* Firebase Online Connect / Setup Modal */}
      {onlineModalOpen && (
        <OnlineConnectModal
          configured={firebaseReady}
          status={onlineStatus}
          errorMsg={onlineError}
          defaultName={avatar.displayName}
          defaultRoom={roomCode}
          onJoinGuest={(name, room) => void handleJoinGuest(name, room)}
          onJoinGoogle={(room) => void handleJoinGoogle(room)}
          onOpenCustomizer={() => {
            setOnlineModalOpen(false);
            setCustomizerOpen(true);
          }}
          onTryLocal3P={() => {
            setOnlineModalOpen(false);
            if (!hud.started) engineRef.current?.startExperience('hub');
            if (!hud.thirdPerson) engineRef.current?.toggleThirdPerson();
          }}
          onClose={() => setOnlineModalOpen(false)}
        />
      )}
    </div>
  );
}
