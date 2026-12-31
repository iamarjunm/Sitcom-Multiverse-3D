import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AvatarConfig, EmoteId } from '@/types/multiplayer';

const loader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group>>();

function loadPartTemplate(filename: string): Promise<THREE.Group> {
  const existing = templateCache.get(filename);
  if (existing) return existing;
  const p = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      `/models/avatars/${filename}`,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => {
        templateCache.delete(filename);
        reject(err);
      }
    );
  });
  templateCache.set(filename, p);
  return p;
}

function darkenHex(hex: string, factor = 0.65): THREE.Color {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return c;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function makeNameplateSprite(name: string, accent: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const label = (name.trim() || 'Guest').slice(0, 22);
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  const tw = Math.min(440, ctx.measureText(label).width);
  const bw = tw + 68;
  const bx = (canvas.width - bw) / 2;

  ctx.fillStyle = 'rgba(11, 13, 20, 0.80)';
  drawRoundedRect(ctx, bx, 18, bw, 60, 30);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(bx + 26, 48, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, bx + 46, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    sizeAttenuation: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.235, 1);
  return sprite;
}

function makeChatSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const msg = text.trim().slice(0, 52);
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  const tw = Math.min(450, ctx.measureText(msg).width);
  const bw = Math.max(120, tw + 46);
  const bx = (canvas.width - bw) / 2;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  drawRoundedRect(ctx, bx, 16, bw, 66, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Speech tail
  ctx.beginPath();
  ctx.moveTo(244, 80);
  ctx.lineTo(268, 80);
  ctx.lineTo(256, 102);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(msg, 256, 50, bw - 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    sizeAttenuation: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.39, 1);
  return sprite;
}

export interface AvatarRig {
  root: THREE.Group;
  body: THREE.Object3D;
  head: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  legL: THREE.Object3D | null;
  legR: THREE.Object3D | null;
  baseBodyY: number;
  walkPhase: number;
  nameplate?: THREE.Sprite;
  chatSprite?: THREE.Sprite;
  chatTimer: number;
  setChat: (text: string) => void;
  dispose: () => void;
}

function applyMaterialTint(root: THREE.Object3D, config: AvatarConfig, ownedMats: THREE.Material[]): void {
  const matCache = new Map<string, THREE.Material>();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = false;
    obj.receiveShadow = true;

    const orig = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!orig) return;
    const key = orig.name || 'default';
    let cloned = matCache.get(key);
    if (!cloned) {
      let built: THREE.Material;
      if (orig instanceof THREE.MeshStandardMaterial) {
        const m = orig.clone();
        if (key === 'mat_skin') {
          m.color.set(config.skinColor);
          m.roughness = 0.48;
          m.metalness = 0.0;
        } else if (key === 'mat_shirt') {
          m.color.set(config.shirtColor);
          m.roughness = 0.72;
        } else if (key === 'mat_jacket') {
          m.color.set(config.jacketColor);
          m.roughness = 0.62;
        } else if (key === 'mat_pants') {
          m.color.set(config.pantsColor);
          m.roughness = 0.74;
        } else if (key === 'mat_shoes') {
          m.color.set(config.shoeColor);
          m.roughness = 0.46;
        } else if (key === 'mat_hair') {
          m.color.set(config.hairColor);
          m.roughness = 0.42;
        } else if (key === 'mat_brow') {
          m.color.copy(darkenHex(config.hairColor, 0.72));
          m.roughness = 0.6;
        } else if (key === 'mat_eye_iris') {
          m.color.set(config.eyeColor);
          m.roughness = 0.14;
        } else if (key === 'mat_accent') {
          m.color.set(config.jacketColor);
          m.roughness = 0.36;
          m.metalness = 0.28;
        } else if (key === 'mat_lens') {
          m.transparent = true;
          m.opacity = 0.32;
          m.depthWrite = false;
        }
        built = m;
      } else {
        built = orig.clone();
      }
      cloned = built;
      matCache.set(key, built);
      ownedMats.push(built);
    }
    obj.material = cloned;
  });
}

export async function buildAvatarRig(
  config: AvatarConfig,
  options?: { showNameplate?: boolean; accent?: string }
): Promise<AvatarRig> {
  const baseFile = config.gender === 'female' ? 'avatar_female.glb' : 'avatar_male.glb';
  const baseTemplate = await loadPartTemplate(baseFile);
  const root = new THREE.Group();
  const body = baseTemplate.clone(true);
  root.add(body);

  const ownedMats: THREE.Material[] = [];
  const ownedSprites: THREE.Sprite[] = [];

  // Load modular parts in parallel (cached after first download!)
  const jobs: Array<Promise<void>> = [];

  const hairSocket = body.getObjectByName('HairSocket');
  if (hairSocket) {
    jobs.push(
      loadPartTemplate(`hair_${config.hairStyle}.glb`)
        .then((tpl) => {
          hairSocket.add(tpl.clone(true));
        })
        .catch(() => {})
    );
  }

  const accSocket = body.getObjectByName('AccSocket');
  if (accSocket && config.accessory !== 'none') {
    jobs.push(
      loadPartTemplate(`acc_${config.accessory}.glb`)
        .then((tpl) => {
          accSocket.add(tpl.clone(true));
        })
        .catch(() => {})
    );
  }

  const handSocket = body.getObjectByName('HandPropSocket');
  if (handSocket && config.handProp !== 'none') {
    jobs.push(
      loadPartTemplate(`prop_${config.handProp}.glb`)
        .then((tpl) => {
          handSocket.add(tpl.clone(true));
        })
        .catch(() => {})
    );
  }

  await Promise.all(jobs);
  applyMaterialTint(body, config, ownedMats);

  const head = body.getObjectByName('HeadPivot') ?? null;
  const armL = body.getObjectByName('ArmL') ?? null;
  const armR = body.getObjectByName('ArmR') ?? null;
  const legL = body.getObjectByName('LegL') ?? null;
  const legR = body.getObjectByName('LegR') ?? null;

  const plateY = config.gender === 'female' ? 1.90 : 1.98;
  let nameplate: THREE.Sprite | undefined;
  if (options?.showNameplate) {
    nameplate = makeNameplateSprite(config.displayName, options.accent ?? '#f6b73c');
    nameplate.position.set(0, plateY, 0);
    root.add(nameplate);
    ownedSprites.push(nameplate);
  }

  const rig: AvatarRig = {
    root,
    body,
    head,
    armL,
    armR,
    legL,
    legR,
    baseBodyY: body.position.y,
    walkPhase: 0,
    nameplate,
    chatSprite: undefined,
    chatTimer: 0,
    setChat: (text: string) => {
      if (rig.chatSprite) {
        root.remove(rig.chatSprite);
        rig.chatSprite.material.map?.dispose();
        rig.chatSprite.material.dispose();
        rig.chatSprite = undefined;
      }
      if (!text.trim()) return;
      const bubble = makeChatSprite(text);
      bubble.position.set(0, plateY + 0.34, 0);
      root.add(bubble);
      rig.chatSprite = bubble;
      rig.chatTimer = 6.0;
    },
    dispose: () => {
      for (const m of ownedMats) m.dispose();
      for (const s of ownedSprites) {
        s.material.map?.dispose();
        s.material.dispose();
      }
      if (rig.chatSprite) {
        rig.chatSprite.material.map?.dispose();
        rig.chatSprite.material.dispose();
      }
    },
  };

  return rig;
}

export function animateAvatarRig(
  rig: AvatarRig,
  dt: number,
  elapsed: number,
  speed: number,
  emote: EmoteId
): void {
  if (rig.chatTimer > 0) {
    rig.chatTimer -= dt;
    if (rig.chatTimer <= 0 && rig.chatSprite) {
      rig.root.remove(rig.chatSprite);
      rig.chatSprite.material.map?.dispose();
      rig.chatSprite.material.dispose();
      rig.chatSprite = undefined;
    }
  }

  const moving = Math.min(1, speed / 3.2);
  if (moving > 0.05) {
    rig.walkPhase += dt * (6.2 + moving * 4.5);
  }
  const s = Math.sin(rig.walkPhase) * moving;

  let bodyY = rig.baseBodyY + Math.sin(elapsed * 2.1) * 0.008;
  let bodyRotZ = 0;
  let bodyRotY = 0;
  let legLX = s * 0.56;
  let legRX = -s * 0.56;
  let armLX = -s * 0.44;
  let armRX = s * 0.44;
  let armLZ = 0.06;
  let armRZ = -0.06;
  let headX = Math.sin(elapsed * 1.4) * 0.025;
  let headY = Math.sin(elapsed * 0.8) * 0.04;

  if (moving > 0.1) {
    bodyY = rig.baseBodyY + Math.abs(Math.sin(rig.walkPhase)) * 0.032 * moving;
  }

  if (emote === 'wave') {
    // Character RIGHT arm (at -X) lifts out (-Z rotation) and waves gracefully
    armRX = -0.18;
    armRZ = -2.35 + Math.sin(elapsed * 8.5) * 0.34;
    headY = -0.12;
    headX = -0.04;
  } else if (emote === 'dance') {
    const beat = elapsed * 7.2;
    bodyY = rig.baseBodyY + Math.abs(Math.sin(beat)) * 0.085;
    bodyRotZ = Math.sin(beat * 0.5) * 0.09;
    bodyRotY = Math.sin(beat * 0.5) * 0.18;
    armLZ = 0.72 + Math.sin(beat) * 0.55;
    armRZ = -0.72 - Math.cos(beat) * 0.55;
    armLX = Math.cos(beat) * 0.52;
    armRX = -Math.sin(beat) * 0.52;
    legLX = Math.sin(beat * 0.5) * 0.28;
    legRX = -Math.sin(beat * 0.5) * 0.28;
    headX = Math.sin(beat) * 0.09;
  } else if (emote === 'cheer') {
    const bounce = elapsed * 8.5;
    bodyY = rig.baseBodyY + Math.max(0, Math.sin(bounce)) * 0.11;
    armLZ = 2.62 + Math.sin(bounce) * 0.12;
    armRZ = -2.62 - Math.sin(bounce) * 0.12;
    armLX = -0.22;
    armRX = -0.22;
    headX = -0.12;
  }

  const damp = 1 - Math.exp(-14 * Math.max(0.001, dt));
  rig.body.position.y += (bodyY - rig.body.position.y) * damp;
  rig.body.rotation.z += (bodyRotZ - rig.body.rotation.z) * damp;
  rig.body.rotation.y += (bodyRotY - rig.body.rotation.y) * damp;

  if (rig.legL) rig.legL.rotation.x += (legLX - rig.legL.rotation.x) * damp;
  if (rig.legR) rig.legR.rotation.x += (legRX - rig.legR.rotation.x) * damp;
  if (rig.armL) {
    rig.armL.rotation.x += (armLX - rig.armL.rotation.x) * damp;
    rig.armL.rotation.z += (armLZ - rig.armL.rotation.z) * damp;
  }
  if (rig.armR) {
    rig.armR.rotation.x += (armRX - rig.armR.rotation.x) * damp;
    rig.armR.rotation.z += (armRZ - rig.armR.rotation.z) * damp;
  }
  if (rig.head) {
    rig.head.rotation.x += (headX - rig.head.rotation.x) * damp;
    rig.head.rotation.y += (headY - rig.head.rotation.y) * damp;
  }
}
