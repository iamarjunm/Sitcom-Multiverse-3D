import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type {
  ColliderBox,
  DoorController,
  FloorPlatform,
  InteractableContext,
  InteractableProp,
  LightingMood,
  MapWallSeg,
  SpawnLocationId,
  StairZone,
  TourKeyframe,
  ZoneBounds,
} from '@/types/sitcom';
import type { ModelLibrary } from './modelLibrary';
import { makeEmissiveMat, makeGlassMat, makeMetalMat, makeWoodMat } from './materials';
import { createSignTexture } from './pbrTextures';

let rectAreaInited = false;
export function ensureRectAreaLightInit(): void {
  if (!rectAreaInited) {
    RectAreaLightUniformsLib.init();
    rectAreaInited = true;
  }
}

export interface SetBuildContext {
  models: ModelLibrary;
  initialMood: LightingMood;
}

export class SetBuilder {
  public readonly group = new THREE.Group();
  public readonly colliders: ColliderBox[] = [];
  public readonly platforms: FloorPlatform[] = [];
  public readonly stairs: StairZone[] = [];
  public readonly zones: ZoneBounds[] = [];
  public readonly interactables: InteractableProp[] = [];
  public readonly doors: DoorController[] = [];
  public readonly tourKeyframes: TourKeyframe[] = [];
  public readonly mapWalls: MapWallSeg[] = [];
  public readonly dustSystems: Array<{ points: THREE.Points; baseY: Float32Array; phase: number; speed: number }> = [];
  public readonly rectLights: THREE.RectAreaLight[] = [];
  public readonly pointLights: THREE.PointLight[] = [];
  public readonly windowShafts: THREE.Mesh[] = [];
  public readonly models: ModelLibrary;

  constructor(ctx: SetBuildContext) {
    ensureRectAreaLightInit();
    this.models = ctx.models;
  }

  public addCollider(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    minY = 0,
    maxY = 3.2,
    id?: string
  ): ColliderBox {
    const box: ColliderBox = {
      id,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      minY,
      maxY,
    };
    this.colliders.push(box);
    return box;
  }

  public addPlatform(minX: number, maxX: number, minZ: number, maxZ: number, y: number): void {
    this.platforms.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      y,
    });
  }

  public addZone(name: string, minX: number, maxX: number, minZ: number, maxZ: number, minY = -0.5, maxY = 12): void {
    this.zones.push({ name, minX, maxX, minZ, maxZ, minY, maxY });
  }

  public addBox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    opts?: { collide?: boolean; castShadow?: boolean; receiveShadow?: boolean; name?: string }
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = opts?.castShadow ?? true;
    mesh.receiveShadow = opts?.receiveShadow ?? true;
    if (opts?.name) mesh.name = opts.name;
    this.group.add(mesh);
    if (opts?.collide) {
      this.addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2);
    }
    return mesh;
  }

  /** Solid wall segment from (x1,z1) to (x2,z2) standing on baseY */
  public addWall(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height: number,
    thickness: number,
    mat: THREE.Material,
    opts?: {
      baseY?: number;
      collide?: boolean;
      mapFloor?: number;
      mapColor?: string;
      addBaseboard?: boolean;
      baseboardColor?: number;
      crownColor?: number;
    }
  ): THREE.Mesh {
    const baseY = opts?.baseY ?? 0;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.max(0.05, Math.hypot(dx, dz));
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const angle = Math.atan2(dz, dx);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, thickness), mat);
    mesh.position.set(cx, baseY + height / 2, cz);
    mesh.rotation.y = -angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (opts?.addBaseboard) {
      const bbMat = new THREE.MeshStandardMaterial({
        color: opts.baseboardColor ?? 0xf0ece3,
        roughness: 0.45,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });
      const bb = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.04, len - 0.008), 0.14, thickness + 0.03), bbMat);
      bb.position.set(cx, baseY + 0.07, cz);
      bb.rotation.y = -angle;
      bb.receiveShadow = true;
      this.group.add(bb);
    }

    if (opts?.crownColor !== undefined) {
      const crMat = new THREE.MeshStandardMaterial({
        color: opts.crownColor,
        roughness: 0.5,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });
      const cr = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.04, len - 0.008), 0.12, thickness + 0.04), crMat);
      cr.position.set(cx, baseY + height - 0.06, cz);
      cr.rotation.y = -angle;
      this.group.add(cr);
    }

    if (opts?.collide !== false) {
      const cos = Math.abs(Math.cos(angle));
      const sin = Math.abs(Math.sin(angle));
      if (cos > 0.05 && sin > 0.05) {
        // Stepped diagonal bead colliders so players walk smoothly alongside 45° walls!
        const steps = Math.max(2, Math.ceil(len / 0.34));
        const r = Math.max(thickness * 0.55, 0.16);
        for (let i = 0; i < steps; i++) {
          const f = (i + 0.5) / steps;
          const sx = x1 + dx * f;
          const sz = z1 + dz * f;
          this.addCollider(sx - r, sx + r, sz - r, sz + r, baseY, baseY + height);
        }
      } else {
        const halfX = (len * cos + thickness * sin) / 2;
        const halfZ = (len * sin + thickness * cos) / 2;
        this.addCollider(cx - halfX, cx + halfX, cz - halfZ, cz + halfZ, baseY, baseY + height);
      }
    }

    this.mapWalls.push({
      x1,
      z1,
      x2,
      z2,
      color: opts?.mapColor,
      floor: opts?.mapFloor ?? Math.round(baseY / 3.2),
    });
    return mesh;
  }

  /** Wall with framed opening for doorway */
  public addDoorwayWall(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height: number,
    thickness: number,
    mat: THREE.Material,
    doorCenterFrac: number,
    doorWidth: number,
    doorHeight: number,
    opts?: {
      baseY?: number;
      trimColor?: number;
      addBaseboard?: boolean;
      baseboardColor?: number;
      mapFloor?: number;
    }
  ): { doorCenter: THREE.Vector3; angle: number } {
    const baseY = opts?.baseY ?? 0;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const angle = Math.atan2(dz, dx);

    const dCenter = Math.max(doorWidth / 2 + 0.1, Math.min(len - doorWidth / 2 - 0.1, len * doorCenterFrac));
    const leftLen = dCenter - doorWidth / 2;
    const rightStart = dCenter + doorWidth / 2;
    const rightLen = len - rightStart;

    if (leftLen > 0.06) {
      this.addWall(x1, z1, x1 + ux * leftLen, z1 + uz * leftLen, height, thickness, mat, {
        baseY,
        addBaseboard: opts?.addBaseboard,
        baseboardColor: opts?.baseboardColor,
        mapFloor: opts?.mapFloor,
      });
    }
    if (rightLen > 0.06) {
      this.addWall(x1 + ux * rightStart, z1 + uz * rightStart, x2, z2, height, thickness, mat, {
        baseY,
        addBaseboard: opts?.addBaseboard,
        baseboardColor: opts?.baseboardColor,
        mapFloor: opts?.mapFloor,
      });
    }

    const headerH = height - doorHeight;
    if (headerH > 0.05) {
      const hcx = x1 + ux * dCenter;
      const hcz = z1 + uz * dCenter;
      const header = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05, doorWidth - 0.006), headerH, Math.max(0.04, thickness - 0.004)), mat);
      header.position.set(hcx, baseY + doorHeight + headerH / 2, hcz);
      header.rotation.y = -angle;
      header.castShadow = true;
      header.receiveShadow = true;
      this.group.add(header);
    }

    // Crisp doorframe molding
    const dcx = x1 + ux * dCenter;
    const dcz = z1 + uz * dCenter;
    const trimMat = new THREE.MeshStandardMaterial({
      color: opts?.trimColor ?? 0xf3eee6,
      roughness: 0.42,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const frameGroup = new THREE.Group();
    frameGroup.position.set(dcx, baseY, dcz);
    frameGroup.rotation.y = -angle;
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorHeight, thickness + 0.06), trimMat);
    jambL.position.set(-doorWidth / 2 - 0.048, doorHeight / 2, 0);
    const jambR = jambL.clone();
    jambR.position.set(doorWidth / 2 + 0.048, doorHeight / 2, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 0.22, 0.09, thickness + 0.07), trimMat);
    lintel.position.set(0, doorHeight + 0.015, 0);
    frameGroup.add(jambL, jambR, lintel);
    this.group.add(frameGroup);

    return { doorCenter: new THREE.Vector3(dcx, baseY, dcz), angle };
  }

  /** Glass office/interrogation partition wall with sleek aluminum mullions */
  public addGlassPartition(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height: number,
    opts?: {
      baseY?: number;
      frameColor?: number;
      glassTint?: number;
      glassOpacity?: number;
      kneeWallHeight?: number;
      kneeWallMat?: THREE.Material;
      mullionCount?: number;
      collide?: boolean;
    }
  ): THREE.Group {
    const baseY = opts?.baseY ?? 0;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    const angle = Math.atan2(dz, dx);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const grp = new THREE.Group();
    grp.position.set(cx, baseY, cz);
    grp.rotation.y = -angle;

    const frameMat = makeMetalMat(opts?.frameColor ?? 0x2a2f36, 0.35, 0.8);
    const glassMat = makeGlassMat(opts?.glassTint ?? 0xd8ecff, opts?.glassOpacity ?? 0.25);

    const kneeH = opts?.kneeWallHeight ?? 0;
    if (kneeH > 0) {
      const kMat = opts?.kneeWallMat ?? frameMat;
      const knee = new THREE.Mesh(new THREE.BoxGeometry(len, kneeH, 0.12), kMat);
      knee.position.y = kneeH / 2;
      knee.castShadow = true;
      knee.receiveShadow = true;
      grp.add(knee);
    }

    const glassH = height - kneeH;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(len, glassH, 0.03), glassMat);
    glass.position.y = kneeH + glassH / 2;
    grp.add(glass);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.09), frameMat);
    topRail.position.y = height - 0.03;
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.09), frameMat);
    botRail.position.y = kneeH + 0.03;
    grp.add(topRail, botRail);

    const mullions = opts?.mullionCount ?? Math.max(2, Math.round(len / 1.4));
    for (let i = 0; i <= mullions; i++) {
      const mx = -len / 2 + (len * i) / mullions;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.055, glassH, 0.08), frameMat);
      m.position.set(mx, kneeH + glassH / 2, 0);
      grp.add(m);
    }

    this.group.add(grp);

    if (opts?.collide !== false) {
      const cos = Math.abs(Math.cos(angle));
      const sin = Math.abs(Math.sin(angle));
      const halfX = (len * cos + 0.14 * sin) / 2;
      const halfZ = (len * sin + 0.14 * cos) / 2;
      this.addCollider(cx - halfX, cx + halfX, cz - halfZ, cz + halfZ, baseY, baseY + height);
    }
    this.mapWalls.push({ x1, z1, x2, z2, color: '#60a5fa', floor: Math.round(baseY / 3.2) });
    return grp;
  }

  /** Horizontal floor slab */
  public addFloor(
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    registerPlatform = false
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), mat);
    mesh.position.set(x, y - 0.06, z);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (registerPlatform) {
      this.addPlatform(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y);
    }
    return mesh;
  }

  /** Anti-flickering floor inlay / rug using elevation + polygonOffset */
  public addFloorInlay(
    w: number,
    d: number,
    x: number,
    topY: number,
    z: number,
    mat: THREE.Material,
    thickness = 0.022,
    rotationY = 0
  ): THREE.Mesh {
    const cloned = mat as THREE.Material & {
      polygonOffset?: boolean;
      polygonOffsetFactor?: number;
      polygonOffsetUnits?: number;
    };
    cloned.polygonOffset = true;
    if (cloned.polygonOffsetFactor === undefined || cloned.polygonOffsetFactor === 0) {
      cloned.polygonOffsetFactor = -2;
      cloned.polygonOffsetUnits = -4;
    }
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
    mesh.position.set(x, topY - thickness / 2, z);
    mesh.rotation.y = rotationY;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  /** Computes a tight solid ColliderBox around any placed Three.js object / GLB model */
  public addObjectCollider(
    obj: THREE.Object3D,
    opts?: { pad?: number; maxHeight?: number; minY?: number; id?: string }
  ): ColliderBox | null {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return null;
    const pad = opts?.pad ?? 0.02;
    const minY = opts?.minY ?? Math.max(0, box.min.y);
    const maxY = opts?.maxHeight ?? box.max.y;
    return this.addCollider(
      box.min.x - pad,
      box.max.x + pad,
      box.min.z - pad,
      box.max.z + pad,
      minY,
      Math.max(minY + 0.35, maxY),
      opts?.id
    );
  }

  /** Spawns a Blender GLB model, adds it to the set, and registers its tight Box3 solid collider */
  public spawnSolidModel(
    name: Parameters<ModelLibrary['spawnModel']>[0],
    opts: Parameters<ModelLibrary['spawnModel']>[1] = {},
    collideOpts?: { pad?: number; maxHeight?: number; id?: string }
  ): THREE.Group {
    const obj = this.models.spawnModel(name, opts);
    this.group.add(obj);
    this.addObjectCollider(obj, collideOpts);
    return obj;
  }

  public addCeiling(w: number, d: number, x: number, y: number, z: number, mat: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), mat);
    mesh.position.set(x, y + 0.07, z);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  /** Interactive swinging or sliding door that opens its collider cleanly */
  public addSwingingDoor(opts: {
    id: string;
    label: string;
    x: number;
    y?: number;
    z: number;
    rotationY?: number;
    width?: number;
    height?: number;
    thickness?: number;
    color?: number;
    glass?: boolean;
    openAngle?: number;
    sliding?: boolean;
    slideOffset?: number;
    slideRailOffset?: number;
    bars?: boolean;
    metalSfx?: boolean;
    startOpen?: boolean;
  }): DoorController {
    const y = opts.y ?? 0;
    const width = opts.width ?? 1.05;
    const height = opts.height ?? 2.24;
    const thickness = opts.thickness ?? 0.07;
    const rotY = opts.rotationY ?? 0;
    const leafW = opts.sliding ? width : Math.max(0.4, width - 0.03);

    const anchor = new THREE.Group();
    anchor.position.set(opts.x, y, opts.z);
    anchor.rotation.y = rotY;
    this.group.add(anchor);

    const pivot = new THREE.Group();
    if (!opts.sliding) {
      pivot.position.set(-width / 2, 0, 0);
    } else {
      // Glide cleanly outside wall face so sliding doors NEVER z-fight/flicker!
      pivot.position.set(0, 0, opts.slideRailOffset ?? 0.18);
    }
    anchor.add(pivot);

    if (opts.bars) {
      const barMat = makeMetalMat(opts.color ?? 0x2a313a, 0.35, 0.88);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.06), barMat);
      railTop.position.set(opts.sliding ? 0 : width / 2, height - 0.04, 0);
      const railMid = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.06), barMat);
      railMid.position.set(opts.sliding ? 0 : width / 2, height * 0.45, 0);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.06), barMat);
      railBot.position.set(opts.sliding ? 0 : width / 2, 0.05, 0);
      pivot.add(railTop, railMid, railBot);
      const count = Math.max(5, Math.floor(width / 0.14));
      for (let i = 0; i <= count; i++) {
        const bx = (opts.sliding ? -width / 2 : 0) + (width * i) / count;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, height, 8), barMat);
        bar.position.set(bx, height / 2, 0);
        bar.castShadow = false;
        pivot.add(bar);
      }
      // Lock box
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.1), barMat);
      lock.position.set(opts.sliding ? width / 2 - 0.12 : width - 0.12, 1.08, 0);
      pivot.add(lock);
    } else if (opts.glass) {
      const fMat = makeMetalMat(opts.color ?? 0x262c34, 0.35, 0.82);
      const gMat = makeGlassMat(0xdcf0ff, 0.3);
      const cx = opts.sliding ? 0 : width / 2;
      const gPane = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, height - 0.14, 0.025), gMat);
      gPane.position.set(cx, height / 2, 0);
      const stL = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, thickness), fMat);
      stL.position.set(cx - width / 2 + 0.03, height / 2, 0);
      const stR = stL.clone();
      stR.position.set(cx + width / 2 - 0.03, height / 2, 0);
      const topR = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, thickness), fMat);
      topR.position.set(cx, height - 0.04, 0);
      const botR = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, thickness), fMat);
      botR.position.set(cx, 0.05, 0);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 10), makeMetalMat(0xd4d8de, 0.2, 0.95));
      handle.position.set(cx + width / 2 - 0.14, 1.05, thickness * 0.9);
      const handleB = handle.clone();
      handleB.position.z = -thickness * 0.9;
      pivot.add(gPane, stL, stR, topR, botR, handle, handleB);
    } else {
      const dMat = new THREE.MeshStandardMaterial({
        color: opts.color ?? 0x7b5233,
        roughness: 0.52,
        metalness: 0.06,
      });
      const cx = opts.sliding ? 0 : width / 2;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, height, thickness), dMat);
      leaf.position.set(cx, height / 2, 0);
      leaf.castShadow = false;
      leaf.receiveShadow = true;
      pivot.add(leaf);

      // Raised recessed panel details (offset cleanly with polygonOffset to eliminate z-fighting)
      const panelMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(opts.color ?? 0x7b5233).multiplyScalar(0.84),
        roughness: 0.58,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });
      for (const py of [height * 0.28, height * 0.68]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.64, height * 0.28, thickness + 0.024), panelMat);
        panel.position.set(cx, py, 0);
        panel.castShadow = false;
        pivot.add(panel);
      }

      const knobMat = makeMetalMat(0xd8b45c, 0.22, 0.92);
      const knobF = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), knobMat);
      knobF.position.set(cx + width / 2 - 0.13, 1.0, thickness * 0.85);
      const knobB = knobF.clone();
      knobB.position.z = -thickness * 0.85;
      pivot.add(knobF, knobB);
    }

    // Solid non-passable closed-state collider(s) (min 0.26m thick prevents sprint tunneling!)
    const colThick = Math.max(thickness, 0.26);
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const closedCols: ColliderBox[] = [];
    if (cos > 0.05 && sin > 0.05) {
      // Diagonal door leaf: 3 stepped bead colliders so closed collider matches the angled door
      const ux = Math.cos(-rotY);
      const uz = Math.sin(-rotY);
      const r = Math.max(colThick * 0.52, 0.16);
      for (const f of [-0.32, 0, 0.32]) {
        const bx = opts.x + ux * width * f;
        const bz = opts.z + uz * width * f;
        closedCols.push(this.addCollider(bx - r, bx + r, bz - r, bz + r, y, y + height, `door_${opts.id}`));
      }
    } else {
      const hx = (width * cos + colThick * sin) / 2;
      const hz = (width * sin + colThick * cos) / 2;
      closedCols.push(this.addCollider(opts.x - hx, opts.x + hx, opts.z - hz, opts.z + hz, y, y + height, `door_${opts.id}`));
    }

    let isOpen = Boolean(opts.startOpen);
    let current = isOpen ? 1 : 0;
    const targetOpenAngle = opts.openAngle ?? -Math.PI * 0.48;
    const slideDist = opts.slideOffset ?? width * 0.92;

    // Solid non-passable OPEN-state leaf collider(s) so players can NEVER walk through open door panels!
    const openCols: ColliderBox[] = [];
    if (opts.sliding) {
      const railOff = opts.slideRailOffset ?? 0.18;
      const ocx = opts.x + Math.cos(rotY) * slideDist + Math.sin(rotY) * railOff;
      const ocz = opts.z - Math.sin(rotY) * slideDist + Math.cos(rotY) * railOff;
      const ohx = (width * cos + 0.16 * sin) / 2;
      const ohz = (width * sin + 0.16 * cos) / 2;
      openCols.push(this.addCollider(ocx - ohx, ocx + ohx, ocz - ohz, ocz + ohz, y, y + height, `door_open_${opts.id}`));
    } else {
      const hingeX = opts.x - Math.cos(rotY) * (width / 2);
      const hingeZ = opts.z + Math.sin(rotY) * (width / 2);
      const openYaw = rotY + targetOpenAngle;
      const dirX = Math.cos(openYaw);
      const dirZ = -Math.sin(openYaw);
      const r = Math.max(thickness * 0.65, 0.075);
      for (const f of [0.28, 0.56, 0.84]) {
        const bx = hingeX + dirX * leafW * f;
        const bz = hingeZ + dirZ * leafW * f;
        openCols.push(this.addCollider(bx - r, bx + r, bz - r, bz + r, y, y + height, `door_open_${opts.id}`));
      }
    }

    for (const c of closedCols) c.disabled = isOpen;
    for (const c of openCols) c.disabled = !isOpen;

    const applyTransform = () => {
      if (opts.sliding) {
        pivot.position.x = current * slideDist;
      } else {
        pivot.rotation.y = current * targetOpenAngle;
      }
    };
    applyTransform();

    const controller: DoorController = {
      id: opts.id,
      object: pivot,
      get isOpen() {
        return isOpen;
      },
      toggle: () => {
        isOpen = !isOpen;
        for (const c of closedCols) c.disabled = isOpen;
        for (const c of openCols) c.disabled = !isOpen;
        return isOpen;
      },
      update: (dt: number) => {
        const tgt = isOpen ? 1 : 0;
        if (Math.abs(current - tgt) > 0.002) {
          current += (tgt - current) * Math.min(1, dt * 6.5);
          applyTransform();
        }
      },
    };
    this.doors.push(controller);

    this.addInteractable({
      id: `door_int_${opts.id}`,
      label: opts.label,
      actionHint: 'Open / Close',
      object: pivot,
      maxDistance: 3.4,
      onInteract: (ctx: InteractableContext) => {
        const nowOpen = controller.toggle();
        ctx.playSfx(opts.metalSfx || opts.bars ? 'metal_door' : 'door');
        ctx.showToast(opts.label, nowOpen ? 'Door opened — walk right in.' : 'Door closed.', 1.9);
      },
    });

    return controller;
  }

  /** Interactive portal door that smoothly transitions to another set/spawn */
  public addPortalDoor(opts: {
    id: string;
    target: SpawnLocationId;
    label: string;
    x: number;
    y?: number;
    z: number;
    rotationY?: number;
    width?: number;
    height?: number;
    doorColor?: number;
    accentColor?: number;
    plaqueText: string;
    plaqueSub?: string;
    framePeephole?: boolean;
  }): THREE.Group {
    const y = opts.y ?? 0;
    const w = opts.width ?? 1.25;
    const h = opts.height ?? 2.38;
    const g = new THREE.Group();
    g.position.set(opts.x, y, opts.z);
    g.rotation.y = opts.rotationY ?? 0;

    // Frame molding
    const frameMat = makeMetalMat(0x2a2622, 0.42, 0.35);
    const leftJ = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.14, 0.22), frameMat);
    leftJ.position.set(-w / 2 - 0.06, (h + 0.14) / 2, 0);
    const rightJ = leftJ.clone();
    rightJ.position.x = w / 2 + 0.06;
    const topJ = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.14, 0.24), frameMat);
    topJ.position.set(0, h + 0.07, 0);
    g.add(leftJ, rightJ, topJ);

    // Door leaf
    const doorMat = new THREE.MeshStandardMaterial({
      color: opts.doorColor ?? 0x4b5563,
      roughness: 0.48,
      metalness: 0.08,
    });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), doorMat);
    leaf.position.set(0, h / 2, 0.02);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    g.add(leaf);

    // Accent strip light above frame
    const accent = opts.accentColor ?? 0xf6b73c;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.045, 0.06), makeEmissiveMat(accent, 1.9));
    strip.position.set(0, h + 0.18, 0.12);
    g.add(strip);

    // Door recessed panels
    const panelColor = new THREE.Color(opts.doorColor ?? 0x4b5563).multiplyScalar(0.78);
    const pMat = new THREE.MeshStandardMaterial({ color: panelColor, roughness: 0.55 });
    for (const py of [0.68, 1.62]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.68, 0.03), pMat);
      p.position.set(0, py, 0.068);
      g.add(p);
    }

    // Brass handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12), makeMetalMat(0xdfb960, 0.22, 0.92));
    handle.position.set(w * 0.36, 1.05, 0.11);
    g.add(handle);

    if (opts.framePeephole) {
      const pf = this.models.spawnModel('peephole_frame', {
        position: [0, 1.54, 0.085],
        scale: 1.05,
        castShadow: false,
      });
      g.add(pf);
    }

    // Plaque above door
    const plaqueTex = createSignTexture(`plaque_${opts.id}_${opts.plaqueText}`, 512, 160, (ctx, pw, ph) => {
      ctx.fillStyle = '#0e1118';
      ctx.fillRect(0, 0, pw, ph);
      ctx.strokeStyle = `#${accent.toString(16).padStart(6, '0')}`;
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, pw - 16, ph - 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.plaqueText, pw / 2, opts.plaqueSub ? ph * 0.42 : ph * 0.52);
      if (opts.plaqueSub) {
        ctx.fillStyle = `#${accent.toString(16).padStart(6, '0')}`;
        ctx.font = '600 24px monospace';
        ctx.fillText(opts.plaqueSub, pw / 2, ph * 0.74);
      }
    });
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(1.4, w + 0.36), 0.46),
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: plaqueTex,
        emissiveIntensity: 0.32,
        roughness: 0.3,
      })
    );
    plaque.position.set(0, h + 0.54, 0.14);
    g.add(plaque);

    this.group.add(g);

    // Solid non-passable collider covering the closed portal doorway
    const rotY = opts.rotationY ?? 0;
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const colThick = 0.28;
    const hx = (w * cos + colThick * sin) / 2;
    const hz = (w * sin + colThick * cos) / 2;
    this.addCollider(opts.x - hx, opts.x + hx, opts.z - hz, opts.z + hz, y, y + h, `portal_col_${opts.id}`);

    this.addInteractable({
      id: `portal_${opts.id}`,
      label: opts.label,
      actionHint: 'Enter Set',
      object: leaf,
      maxDistance: 4.5,
      onInteract: (ctx: InteractableContext) => {
        ctx.playSfx('door');
        ctx.portalTo(opts.target);
      },
    });
    return g;
  }

  /** Walkable staircase generating steps, handrails, and a smooth StairZone ramp */
  public addStaircase(opts: {
    startX: number;
    startZ: number;
    axis: 'x' | 'z';
    direction: 1 | -1;
    width: number;
    runLength: number;
    startY: number;
    endY: number;
    steps?: number;
    treadColor?: number;
    railColor?: number;
    sideWalls?: boolean;
  }): THREE.Group {
    const steps = opts.steps ?? Math.max(8, Math.round(Math.abs(opts.endY - opts.startY) / 0.22));
    const grp = new THREE.Group();
    const treadMat = new THREE.MeshStandardMaterial({
      color: opts.treadColor ?? 0x5c4632,
      roughness: 0.62,
      metalness: 0.08,
    });
    const stringerMat = makeMetalMat(opts.railColor ?? 0x262d38, 0.38, 0.78);

    const stepRise = (opts.endY - opts.startY) / steps;
    const stepRun = opts.runLength / steps;

    for (let i = 0; i < steps; i++) {
      const topY = opts.startY + (i + 1) * stepRise;
      const dist = (i + 0.5) * stepRun * opts.direction;
      const sx = opts.axis === 'x' ? opts.startX + dist : opts.startX;
      const sz = opts.axis === 'z' ? opts.startZ + dist : opts.startZ;
      const sw = opts.axis === 'x' ? stepRun + 0.04 : opts.width;
      const sd = opts.axis === 'z' ? stepRun + 0.04 : opts.width;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.09, sd), treadMat);
      tread.position.set(sx, topY - 0.045, sz);
      tread.castShadow = true;
      tread.receiveShadow = true;
      grp.add(tread);

      // Riser skirt
      const riser = new THREE.Mesh(
        new THREE.BoxGeometry(
          opts.axis === 'x' ? 0.05 : opts.width,
          Math.abs(stepRise) + 0.04,
          opts.axis === 'z' ? 0.05 : opts.width
        ),
        stringerMat
      );
      riser.position.set(
        opts.axis === 'x' ? opts.startX + i * stepRun * opts.direction : opts.startX,
        topY - stepRise * 0.5,
        opts.axis === 'z' ? opts.startZ + i * stepRun * opts.direction : opts.startZ
      );
      grp.add(riser);
    }

    // Sloped handrails on both sides
    const endX = opts.axis === 'x' ? opts.startX + opts.runLength * opts.direction : opts.startX;
    const endZ = opts.axis === 'z' ? opts.startZ + opts.runLength * opts.direction : opts.startZ;
    const slopeLen = Math.hypot(opts.runLength, opts.endY - opts.startY);
    const slopeAngle = Math.atan2(opts.endY - opts.startY, opts.runLength);

    for (const side of [-1, 1]) {
      const off = side * (opts.width / 2 + 0.02);
      const rx = opts.axis === 'z' ? opts.startX + off : (opts.startX + endX) / 2;
      const rz = opts.axis === 'x' ? opts.startZ + off : (opts.startZ + endZ) / 2;
      const ry = (opts.startY + opts.endY) / 2 + 0.92;
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(opts.axis === 'x' ? slopeLen : 0.055, 0.055, opts.axis === 'z' ? slopeLen : 0.055),
        stringerMat
      );
      rail.position.set(rx, ry, rz);
      if (opts.axis === 'x') rail.rotation.z = slopeAngle * opts.direction;
      else rail.rotation.x = -slopeAngle * opts.direction;
      grp.add(rail);

      for (const p of [0, 0.33, 0.66, 1]) {
        const px = opts.axis === 'x' ? opts.startX + opts.runLength * p * opts.direction : opts.startX + off;
        const pz = opts.axis === 'z' ? opts.startZ + opts.runLength * p * opts.direction : opts.startZ + off;
        const py = opts.startY + (opts.endY - opts.startY) * p;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.05), stringerMat);
        post.position.set(px, py + 0.475, pz);
        grp.add(post);
      }

      if (opts.sideWalls) {
        const cOff = side * (opts.width / 2 + 0.14);
        if (opts.axis === 'x') {
          this.addCollider(
            Math.min(opts.startX, endX),
            Math.max(opts.startX, endX),
            opts.startZ + cOff - 0.08,
            opts.startZ + cOff + 0.08,
            opts.startY,
            opts.endY + 1.1
          );
        } else {
          this.addCollider(
            opts.startX + cOff - 0.08,
            opts.startX + cOff + 0.08,
            Math.min(opts.startZ, endZ),
            Math.max(opts.startZ, endZ),
            opts.startY,
            opts.endY + 1.1
          );
        }
      }
    }

    this.group.add(grp);

    // Register smooth StairZone ramp with tiny overlap margins
    const pad = 0.18;
    const minX = opts.axis === 'x' ? Math.min(opts.startX, endX) - pad : opts.startX - opts.width / 2;
    const maxX = opts.axis === 'x' ? Math.max(opts.startX, endX) + pad : opts.startX + opts.width / 2;
    const minZ = opts.axis === 'z' ? Math.min(opts.startZ, endZ) - pad : opts.startZ - opts.width / 2;
    const maxZ = opts.axis === 'z' ? Math.max(opts.startZ, endZ) + pad : opts.startZ + opts.width / 2;
    this.stairs.push({
      minX,
      maxX,
      minZ,
      maxZ,
      axis: opts.axis,
      startCoord: opts.axis === 'x' ? opts.startX : opts.startZ,
      endCoord: opts.axis === 'x' ? endX : endZ,
      startY: opts.startY,
      endY: opts.endY,
    });
    return grp;
  }

  /** Framed poster / canvas art mounted on a wall */
  public addFramedArt(opts: {
    key: string;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    rotationY?: number;
    frameColor?: number;
    emissive?: number;
    draw: (ctx: CanvasRenderingContext2D, cw: number, ch: number) => void;
    resW?: number;
    resH?: number;
  }): THREE.Group {
    const tex = createSignTexture(opts.key, opts.resW ?? 512, opts.resH ?? 384, opts.draw);
    const grp = new THREE.Group();
    grp.position.set(opts.x, opts.y, opts.z);
    grp.rotation.y = opts.rotationY ?? 0;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w + 0.08, opts.h + 0.08, 0.045),
      new THREE.MeshStandardMaterial({ color: opts.frameColor ?? 0x1e1b18, roughness: 0.45, metalness: 0.25 })
    );
    frame.castShadow = true;
    grp.add(frame);

    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(opts.w, opts.h),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tex,
        emissiveIntensity: opts.emissive ?? 0.06,
        roughness: 0.42,
      })
    );
    art.position.z = 0.025;
    grp.add(art);

    this.group.add(grp);
    return grp;
  }

  /** Instanced bookshelf filled with colorful hardcover books */
  public addBookshelf(x: number, y: number, z: number, rotationY: number, w = 1.6, h = 2.1, d = 0.36, woodColor = 0x5c3d28, collide = true): THREE.Group {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotationY;

    const wood = makeWoodMat(woodColor < 0x333333 ? 'dark' : 'walnut', 1, 1, 0.58, 0.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, d), wood);
    sideL.position.set(-w / 2 + 0.022, h / 2, 0);
    sideL.castShadow = true;
    const sideR = sideL.clone();
    sideR.position.x = w / 2 - 0.022;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), wood);
    back.position.set(0, h / 2, -d / 2 + 0.015);
    grp.add(sideL, sideR, back);

    const shelves = 5;
    const bookGeo = new THREE.BoxGeometry(0.045, 0.24, 0.22);
    const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0.04 });
    const maxBooks = shelves * 16;
    const books = new THREE.InstancedMesh(bookGeo, bookMat, maxBooks);
    books.frustumCulled = false;
    books.castShadow = false;
    books.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const palette = [0x8f2d2d, 0x264653, 0x2a9d8f, 0xe9c46a, 0x457b9d, 0x6d597a, 0xbc6c25, 0x3d405b, 0xd8d3c8];
    const color = new THREE.Color();
    let idx = 0;
    let slot = 0;

    for (let s = 0; s <= shelves; s++) {
      const sy = 0.08 + ((h - 0.14) * s) / shelves;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), wood);
      shelf.position.set(0, sy, 0);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      grp.add(shelf);

      if (s < shelves) {
        let bx = -w / 2 + 0.1;
        while (bx < w / 2 - 0.12 && idx < maxBooks) {
          slot += 1;
          if (Math.sin(slot * 17.3 + x * 3.1) > -0.72) {
            const bScaleH = 0.78 + ((slot * 37) % 10) * 0.045;
            const tilt = ((slot * 19) % 11 === 0) ? 0.18 : 0;
            dummy.position.set(bx, sy + 0.02 + 0.12 * bScaleH, 0.02);
            dummy.rotation.set(0, 0, tilt);
            dummy.scale.set(0.75 + ((slot * 13) % 5) * 0.18, bScaleH, 0.85 + ((slot * 7) % 4) * 0.08);
            dummy.updateMatrix();
            books.setMatrixAt(idx, dummy.matrix);
            color.setHex(palette[(slot * 5 + s * 3) % palette.length]);
            books.setColorAt(idx, color);
            idx += 1;
          }
          bx += 0.068 + ((slot * 11) % 3) * 0.025;
        }
      }
    }
    books.count = idx;
    books.instanceMatrix.needsUpdate = true;
    if (books.instanceColor) books.instanceColor.needsUpdate = true;
    grp.add(books);

    this.group.add(grp);
    if (collide) {
      this.addObjectCollider(grp, { id: `bookshelf_${Math.round(x * 10)}_${Math.round(z * 10)}` });
    }
    return grp;
  }

  /** Real physically-based RectAreaLight panel (ceiling troffer, window, TV glow) */
  public addRectLight(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: number,
    intensity: number,
    lookAt: [number, number, number]
  ): THREE.RectAreaLight {
    const light = new THREE.RectAreaLight(color, intensity * 0.44, w, h);
    light.position.set(x, y, z);
    light.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    this.group.add(light);
    this.rectLights.push(light);
    return light;
  }

  public addPointLight(
    x: number,
    y: number,
    z: number,
    color: number,
    intensity: number,
    distance = 12,
    decay = 2
  ): THREE.PointLight {
    const light = new THREE.PointLight(color, intensity, distance, decay);
    light.position.set(x, y, z);
    this.group.add(light);
    this.pointLights.push(light);
    return light;
  }

  /** Soft glowing volumetric sunlight beam streaming through windows */
  public addVolumetricShaft(
    x: number,
    y: number,
    z: number,
    w: number,
    length: number,
    rotX: number,
    rotY: number,
    rotZ: number,
    color = 0xffe4b3,
    opacity = 0.085
  ): THREE.Mesh {
    const tex = createSignTexture(`shaft_${color}`, 128, 256, (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
    });
    const mat = new THREE.MeshBasicMaterial({
      color,
      map: tex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const geo = new THREE.PlaneGeometry(w, length);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, rotY, rotZ);
    this.group.add(mesh);
    this.windowShafts.push(mesh);
    return mesh;
  }

  /** Gently floating dust motes visible inside warm window shafts */
  public addDustMotes(centerX: number, centerY: number, centerZ: number, spreadX: number, spreadY: number, spreadZ: number, count = 110, color = 0xffe9c2): void {
    const positions = new Float32Array(count * 3);
    const baseY = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = centerX + (Math.random() - 0.5) * spreadX;
      const py = centerY + (Math.random() - 0.5) * spreadY;
      positions[i * 3 + 1] = py;
      baseY[i] = py;
      positions[i * 3 + 2] = centerZ + (Math.random() - 0.5) * spreadZ;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const moteTex = createSignTexture('dust_mote_bokeh', 64, 64, (ctx, mw, mh) => {
      const rg = ctx.createRadialGradient(mw / 2, mh / 2, 1, mw / 2, mh / 2, mw / 2);
      rg.addColorStop(0, 'rgba(255,255,255,0.95)');
      rg.addColorStop(0.4, 'rgba(255,255,255,0.35)');
      rg.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, mw, mh);
    });
    const mat = new THREE.PointsMaterial({
      color,
      map: moteTex,
      size: 0.055,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    this.group.add(pts);
    this.dustSystems.push({ points: pts, baseY, phase: Math.random() * 10, speed: 0.35 + Math.random() * 0.25 });
  }

  /** Adds a subtle glowing collectible orb / beacon next to an Easter egg */
  public addEggBeacon(x: number, y: number, z: number, color = 0xf6b73c): THREE.Mesh {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.048, 0),
      makeEmissiveMat(color, 1.8)
    );
    orb.position.set(x, y, z);
    this.group.add(orb);
    return orb;
  }

  public addInteractable(prop: InteractableProp): void {
    this.interactables.push(prop);
  }

  public updateCommon(dt: number, elapsed: number): void {
    for (const d of this.doors) d.update(dt);
    for (const sys of this.dustSystems) {
      const attr = sys.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sys.baseY.length; i++) {
        attr.setY(i, sys.baseY[i] + Math.sin(elapsed * sys.speed + sys.phase + i * 0.7) * 0.14);
      }
      attr.needsUpdate = true;
    }
  }
}
