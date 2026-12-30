import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeCarpetMat,
  makeCeilingTileMat,
  makeEmissiveMat,
  makeFabricMat,
  makeGlassMat,
  makeMetalMat,
  makePlasterMat,
  makeTileMat,
} from '@/engine/core/materials';
import {
  createBouncingDvdTexture,
  createSignTexture,
  getSkylineTexture,
} from '@/engine/core/pbrTextures';

export function buildOfficeSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const W = 22;
  const D = 15;
  const H = 3.25;
  const halfW = W / 2;
  const halfD = D / 2;
  const wallT = 0.24;

  // Helper for true Stage 2 wood laminate textures (blonde oak, honey oak, dark mahogany)
  const makeStageWoodMat = (
    key: string,
    baseHex: string,
    grainDark: string,
    grainLight: string,
    roughness = 0.56,
    clearcoat = 0.08
  ): THREE.MeshPhysicalMaterial => {
    const tex = createSignTexture(key, 256, 256, (c, s) => {
      c.fillStyle = baseHex;
      c.fillRect(0, 0, s, s);
      let seed = key.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 19, 13);
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 84; i++) {
        const y = rand() * s;
        c.strokeStyle = rand() > 0.35 ? grainDark : grainLight;
        c.lineWidth = 0.8 + rand() * 2.1;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(s * 0.32, y + (rand() - 0.5) * 6, s * 0.68, y + (rand() - 0.5) * 6, s, y);
        c.stroke();
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness,
      metalness: 0.02,
      clearcoat,
      clearcoatRoughness: 0.42,
    });
  };

  // ── True Stage 2 Materials & Palette ──
  const carpetMat = makeCarpetMat('#828488', '#77797d', 9, 7);
  const kitchenTileMat = makeTileMat('#dedbd3', '#c2beb6', 4, 8);
  const ceilingMat = makeCeilingTileMat(9, 7);
  const wallMat = makePlasterMat('#dfdace', 4, 2, 0.88);
  const trimWallMat = makePlasterMat('#d4cfc2', 2, 2, 0.86);

  // Blonde/natural oak desks, honey-oak reception, dark mahogany executive desk
  const blondeOakMat = makeStageWoodMat(
    'office_blonde_oak_v2',
    '#cfa672',
    'rgba(96,62,28,0.13)',
    'rgba(255,240,210,0.09)',
    0.55,
    0.08
  );
  const confOakMat = makeStageWoodMat(
    'office_conf_oak_v2',
    '#d6be96',
    'rgba(105,76,42,0.11)',
    'rgba(255,246,225,0.09)',
    0.5,
    0.1
  );
  const honeyOakMat = makeStageWoodMat(
    'office_honey_oak_v2',
    '#b88246',
    'rgba(72,40,14,0.20)',
    'rgba(248,214,160,0.10)',
    0.52,
    0.1
  );
  const mahoganyMat = makeStageWoodMat(
    'office_mahogany_v2',
    '#66331b',
    'rgba(24,8,2,0.26)',
    'rgba(182,108,68,0.10)',
    0.46,
    0.16
  );

  // Iconic Dunder Mifflin slate blue-grey modesty & side panels
  const slateBluePanelMat = new THREE.MeshStandardMaterial({
    color: 0x5e717e,
    roughness: 0.78,
    metalness: 0.04,
  });
  // Muted sage-green reception laminate counter cap
  const sageCounterMat = new THREE.MeshPhysicalMaterial({
    color: 0x737c65,
    roughness: 0.44,
    metalness: 0.03,
    clearcoat: 0.14,
    clearcoatRoughness: 0.45,
  });
  const whiteCabMat = new THREE.MeshStandardMaterial({ color: 0xeceae3, roughness: 0.48, metalness: 0.02 });
  const counterLaminateMat = new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.42, metalness: 0.03 });
  const breakTableMat = new THREE.MeshStandardMaterial({ color: 0xbcbab2, roughness: 0.46, metalness: 0.04 });
  const cubicleFabricMat = makeFabricMat(0x8a8e92, 0xb0b4b8, 0.9);
  const steelMat = makeMetalMat(0x959ca3, 0.34, 0.68);
  const darkAlumMat = makeMetalMat(0x22262b, 0.34, 0.78);
  const seamBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d21,
    roughness: 0.48,
    metalness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const chromeMat = makeMetalMat(0xdce1e8, 0.16, 0.94);
  const brassMat = makeMetalMat(0xd4ad52, 0.25, 0.9);
  const woodBlindMat = new THREE.MeshStandardMaterial({ color: 0xb48b5e, roughness: 0.56, metalness: 0.04 });
  const vinylBlindMat = new THREE.MeshStandardMaterial({ color: 0xe5dfd2, roughness: 0.52, metalness: 0.04 });
  const windowGlassMat = makeGlassMat(0xdceeff, 0.16);
  const baseboardHex = 0x4b453f;
  const trimHex = 0xe8e3d8;

  // Helper to ensure every desk/panel collider matches its rotated AABB
  const addRotatedCollider = (x: number, z: number, w: number, d: number, rotY: number, minY: number, maxY: number, id?: string) => {
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const hx = (w * cos + d * sin) / 2;
    const hz = (w * sin + d * cos) / 2;
    b.addCollider(x - hx, x + hx, z - hz, z + hz, minY, maxY, id);
  };

  // ── Floors & Ceiling ──
  b.addFloor(W, D, 0, 0, 0, carpetMat, false);

  // East Wing Kitchen & Break Room linoleum tile via polygonOffset addFloorInlay (ZERO z-fighting!)
  const tileTopY = 0.02;
  b.addFloorInlay(4.72, 9.32, 8.4, tileTopY, -2.6, kitchenTileMat, 0.02);
  // Subtle rubber transition threshold strips cleanly proud of the inlay seam
  const thresholdMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.68,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  b.addBox(0.08, 0.008, 1.48, 5.95, tileTopY + 0.004, -2.94, thresholdMat, { castShadow: false });
  b.addBox(0.08, 0.008, 1.48, 5.95, tileTopY + 0.004, 0.11, thresholdMat, { castShadow: false });
  b.addBox(1.32, 0.008, 0.08, 7.03, tileTopY + 0.004, 2.15, thresholdMat, { castShadow: false });

  b.addCeiling(W, D, 0, H, 0, ceilingMat);

  // Crisp perimeter ceiling wall-angle trim
  b.addBox(W - 0.3, 0.07, 0.07, 0, H - 0.035, -halfD + 0.16, darkAlumMat, { castShadow: false });
  b.addBox(W - 0.3, 0.07, 0.07, 0, H - 0.035, halfD - 0.16, darkAlumMat, { castShadow: false });
  b.addBox(0.07, 0.07, D - 0.3, -halfW + 0.16, H - 0.035, 0, darkAlumMat, { castShadow: false });
  b.addBox(0.07, 0.07, D - 0.3, halfW - 0.16, H - 0.035, 0, darkAlumMat, { castShadow: false });

  // ── Fluorescent Ceiling Troffers (14 recessed acoustic panels) ──
  const trofferMats: THREE.MeshStandardMaterial[] = [];
  const trofferCoords: Array<[number, number]> = [
    [-8.2, 2.6],
    [-8.0, 5.9],
    [-3.6, 1.8],
    [-0.2, 1.8],
    [3.0, 1.8],
    [-0.2, 5.2],
    [3.2, 5.2],
    [-8.1, -4.3],
    [-2.5, -4.3],
    [0.4, -4.3],
    [4.0, -4.5],
    [8.4, -4.8],
    [8.4, 0.0],
    [8.4, 4.8],
  ];
  const trofferFrameGeo = new THREE.BoxGeometry(1.36, 0.036, 0.72);
  const trofferLensGeo = new THREE.PlaneGeometry(1.24, 0.58);
  for (const [tx, tz] of trofferCoords) {
    const frame = new THREE.Mesh(trofferFrameGeo, steelMat);
    frame.position.set(tx, H - 0.018, tz);
    frame.castShadow = false;
    b.group.add(frame);

    const tMat = makeEmissiveMat(0xf4f8ff, 1.24);
    trofferMats.push(tMat);
    const lens = new THREE.Mesh(trofferLensGeo, tMat);
    lens.position.set(tx, H - 0.04, tz);
    lens.rotation.x = Math.PI / 2;
    b.group.add(lens);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.012, 0.02), steelMat);
    bar.position.set(tx, H - 0.036, tz);
    b.group.add(bar);
  }

  // ── Helper: Exterior Window Wall Bay with Scranton Venetian Blinds ──
  const addExteriorWindowWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    bayCount: number,
    blindColorMat: THREE.Material
  ) => {
    const sillH = 0.84;
    const headY = 2.62;
    const winH = headY - sillH;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const angle = Math.atan2(dz, dx);

    b.addWall(x1, z1, x2, z2, sillH, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
    b.addWall(x1, z1, x2, z2, H - headY, wallT, wallMat, { baseY: headY, collide: false });

    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    grp.rotation.y = -angle;

    const sill = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.055, wallT + 0.08), blondeOakMat);
    sill.position.set(0, sillH + 0.025, 0);
    sill.castShadow = true;
    sill.receiveShadow = true;
    grp.add(sill);

    const headTrim = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.06, wallT + 0.04), darkAlumMat);
    headTrim.position.set(0, headY - 0.02, 0);
    grp.add(headTrim);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(len, winH, 0.025), windowGlassMat);
    glass.position.set(0, sillH + winH / 2, 0);
    grp.add(glass);

    for (let i = 0; i <= bayCount; i++) {
      const mx = -len / 2 + (len * i) / bayCount;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.065, winH, wallT * 0.72), darkAlumMat);
      m.position.set(mx, sillH + winH / 2, 0);
      grp.add(m);
    }

    const slatCount = 12;
    for (let s = 0; s < slatCount; s++) {
      const sy = sillH + 0.36 + (winH - 0.4) * (s / slatCount);
      const slat = new THREE.Mesh(new THREE.BoxGeometry(len - 0.08, 0.012, 0.062), blindColorMat);
      slat.position.set(0, sy, -0.02);
      slat.rotation.x = 0.56;
      grp.add(slat);
    }
    for (let i = 0; i < bayCount; i++) {
      const bayCx = -len / 2 + (len * (i + 0.5)) / bayCount;
      for (const off of [-0.32, 0.32]) {
        const cord = new THREE.Mesh(new THREE.BoxGeometry(0.009, winH - 0.14, 0.009), blindColorMat);
        cord.position.set(bayCx + off, sillH + winH / 2 + 0.06, -0.02);
        grp.add(cord);
      }
    }

    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const hx = (len * cos + wallT * sin) / 2;
    const hz = (len * sin + wallT * cos) / 2;
    b.addCollider(cx - hx, cx + hx, cz - hz, cz + hz, sillH, headY);
    b.group.add(grp);
  };

  // ── Scranton Skyline Backdrop Planes (East & South) ──
  const skyTexDay = getSkylineTexture('scranton', 'day');
  const skyTexGolden = getSkylineTexture('scranton', 'golden');
  const skyTexNight = getSkylineTexture('scranton', 'night');
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTexDay, side: THREE.DoubleSide });

  const eastBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.2), skyMat);
  eastBackdrop.position.set(halfW + 1.35, 1.9, 0);
  eastBackdrop.rotation.y = -Math.PI / 2;
  b.group.add(eastBackdrop);

  const southBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(24, 6.2), skyMat);
  southBackdrop.position.set(0, 1.9, halfD + 1.35);
  southBackdrop.rotation.y = Math.PI;
  b.group.add(southBackdrop);

  // ── Outer Perimeter Walls (exact non-overlapping coordinates) ──
  b.addWall(-halfW, -halfD + wallT / 2, halfW, -halfD + wallT / 2, H, wallT, wallMat, {
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });
  b.addWall(-halfW + wallT / 2, -halfD, -halfW + wallT / 2, halfD, H, wallT, wallMat, {
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });

  // East wall (Break Room windows: -6.4..-2.6, solid around z=-2.1 divider, Annex windows: 2.8..6.4)
  const ex = halfW - wallT / 2;
  b.addWall(ex, -halfD, ex, -6.4, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
  addExteriorWindowWall(ex, -6.4, ex, -2.6, 3, vinylBlindMat);
  b.addWall(ex, -2.6, ex, -1.5, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
  addExteriorWindowWall(ex, -1.5, ex, 1.4, 2, vinylBlindMat);
  b.addWall(ex, 1.4, ex, 2.8, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
  addExteriorWindowWall(ex, 2.8, ex, 6.4, 3, vinylBlindMat);
  b.addWall(ex, 6.4, ex, halfD, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });

  // South wall (Accounting windows: -9.6..-6.0, Bullpen windows: -4.1..0.2 & 1.5..5.1)
  const sz = halfD - wallT / 2;
  b.addWall(-halfW, sz, -9.6, sz, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
  addExteriorWindowWall(-9.6, sz, -6.0, sz, 3, vinylBlindMat);
  b.addWall(-6.0, sz, -4.1, sz, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
  addExteriorWindowWall(-4.1, sz, 0.2, sz, 3, vinylBlindMat);
  b.addWall(0.2, sz, 1.5, sz, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });
  addExteriorWindowWall(1.5, sz, 5.1, sz, 3, vinylBlindMat);
  b.addWall(5.1, sz, halfW, sz, H, wallT, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });

  // Structural corner columns (matching Scranton Stage 2 pilasters)
  const addColumn = (x: number, z: number, size = 0.34) => {
    b.addBox(size, H, size, x, H / 2, z, trimWallMat, { collide: true });
    b.addBox(
      size + 0.03,
      0.14,
      size + 0.03,
      x,
      0.07,
      z,
      new THREE.MeshStandardMaterial({ color: baseboardHex, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
      { castShadow: false }
    );
  };
  addColumn(-5.15, -1.2, 0.34);
  addColumn(2.1, -1.2, 0.34);
  addColumn(1.25, 0.35, 0.32);

  // ── Helper: Horizontal Wood/Tan Venetian Blinds on Interior Glass ──
  const addGlassBlindsBand = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    yStart: number,
    yEnd: number,
    slatCount: number,
    mat: THREE.Material
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    const g = new THREE.Group();
    g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    g.rotation.y = -angle;
    for (let i = 0; i < slatCount; i++) {
      const sy = yStart + ((yEnd - yStart) * i) / Math.max(1, slatCount - 1);
      const slat = new THREE.Mesh(new THREE.BoxGeometry(len - 0.14, 0.012, 0.052), mat);
      slat.position.set(0, sy, 0);
      slat.rotation.x = 0.62;
      g.add(slat);
    }
    b.group.add(g);
  };

  // ── Interior Partition Walls & Glass Offices ──
  // 1) Michael's Office <-> Conference Room SOLID shared wall (NO connecting door!)
  b.addWall(-5.15, -7.26, -5.15, -1.37, H, 0.18, wallMat, {
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });

  // 2) Michael's Office South Glass Wall overlooking Reception & Bullpen (z = -1.2)
  b.addGlassPartition(-10.76, -1.2, -7.05, -1.2, H, {
    frameColor: 0x22262b,
    glassTint: 0xdceeff,
    glassOpacity: 0.2,
    kneeWallHeight: 0.86,
    kneeWallMat: wallMat,
    mullionCount: 3,
  });
  addGlassBlindsBand(-10.7, -1.2, -7.12, -1.2, 1.85, 3.04, 13, woodBlindMat);

  // Header & jambs for Michael's door (-7.05..-5.75)
  b.addBox(1.3, H - 2.24, 0.14, -6.4, 2.24 + (H - 2.24) / 2, -1.2, wallMat, { collide: false });
  b.addBox(0.07, 2.24, 0.14, -7.02, 1.12, -1.2, darkAlumMat, { collide: false });
  b.addBox(0.07, 2.24, 0.14, -5.78, 1.12, -1.2, darkAlumMat, { collide: false });
  b.addSwingingDoor({
    id: 'office_michael_main_door',
    label: "Michael Scott's Office",
    x: -6.4,
    z: -1.2,
    width: 1.2,
    height: 2.24,
    glass: true,
    color: 0x22262b,
    openAngle: -Math.PI * 0.48,
  });
  b.addWall(-5.75, -1.2, -5.32, -1.2, H, 0.18, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });

  // Michael Scott nameplate mounted flush on South face of corner column
  b.addFramedArt({
    key: 'office_michael_plate',
    x: -5.15,
    y: 1.44,
    z: -1.005,
    w: 0.3,
    h: 0.13,
    frameColor: 0x1c1f24,
    resW: 256,
    resH: 128,
    draw: (c, cw, ch) => {
      c.fillStyle = '#18181b';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#d4ad52';
      c.lineWidth = 6;
      c.strokeRect(6, 6, cw - 12, ch - 12);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 28px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('MICHAEL SCOTT', cw / 2, ch * 0.44);
      c.fillStyle = '#d4ad52';
      c.font = '600 18px Arial, sans-serif';
      c.fillText('REGIONAL MANAGER', cw / 2, ch * 0.74);
    },
  });

  // 3) Conference Room South Glass Front Wall (z = -1.2, x: -4.98..1.93)
  b.addGlassPartition(-4.98, -1.2, -3.55, -1.2, H, {
    frameColor: 0x22262b,
    glassTint: 0xdceeff,
    glassOpacity: 0.2,
    kneeWallHeight: 0.86,
    kneeWallMat: wallMat,
    mullionCount: 2,
  });
  addGlassBlindsBand(-4.92, -1.2, -3.62, -1.2, 2.02, 3.04, 10, woodBlindMat);

  b.addBox(1.3, H - 2.24, 0.14, -2.9, 2.24 + (H - 2.24) / 2, -1.2, wallMat, { collide: false });
  b.addBox(0.07, 2.24, 0.14, -3.52, 1.12, -1.2, darkAlumMat, { collide: false });
  b.addBox(0.07, 2.24, 0.14, -2.28, 1.12, -1.2, darkAlumMat, { collide: false });
  b.addSwingingDoor({
    id: 'office_conf_door',
    label: 'Conference Room',
    x: -2.9,
    z: -1.2,
    width: 1.18,
    height: 2.24,
    glass: true,
    color: 0x22262b,
    openAngle: -Math.PI * 0.48,
  });

  b.addGlassPartition(-2.25, -1.2, 1.93, -1.2, H, {
    frameColor: 0x22262b,
    glassTint: 0xdceeff,
    glassOpacity: 0.18,
    kneeWallHeight: 0.86,
    kneeWallMat: wallMat,
    mullionCount: 3,
  });
  addGlassBlindsBand(-2.18, -1.2, 1.86, -1.2, 2.02, 3.04, 10, woodBlindMat);

  // 4) Conference Room East Wall (x = 2.1, z: -7.26..-1.37)
  b.addWall(2.1, -7.26, 2.1, -1.37, H, 0.18, wallMat, { addBaseboard: true, baseboardColor: baseboardHex });

  // 5) East Wing Spine Wall (x = 5.95) split cleanly into 3 rooms:
  //    Break Room (-7.26..-2.10), Kitchen (-2.10..2.15), The Annex (2.15..7.26)
  b.addDoorwayWall(5.95, -7.26, 5.95, -2.1, H, 0.18, wallMat, 0.84, 1.48, 2.38, {
    trimColor: trimHex,
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });
  b.addDoorwayWall(5.95, -2.1, 5.95, 2.15, H, 0.18, wallMat, 0.52, 1.48, 2.38, {
    trimColor: trimHex,
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });
  b.addDoorwayWall(5.95, 2.15, 5.95, 7.26, H, 0.18, wallMat, 0.4, 1.56, 2.38, {
    trimColor: trimHex,
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });

  // 6) Break Room <-> Kitchen Divider Wall (z = -2.10) with doorway at x ≈ 7.0
  b.addDoorwayWall(6.04, -2.1, 10.76, -2.1, H, 0.18, wallMat, 0.21, 1.32, 2.36, {
    trimColor: trimHex,
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });

  // 7) Kitchen <-> Annex Divider Wall (z = 2.15) with doorway at x ≈ 7.0
  b.addDoorwayWall(6.04, 2.15, 10.76, 2.15, H, 0.18, wallMat, 0.21, 1.32, 2.36, {
    trimColor: trimHex,
    addBaseboard: true,
    baseboardColor: baseboardHex,
  });

  // ── Shared Paper Box & Reusable Props ──
  const paperBoxTex = createSignTexture('office_dm_paper_box', 512, 256, (c, cw, ch) => {
    c.fillStyle = '#f8f9fa';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#1d4ed8';
    c.fillRect(0, 0, cw, 56);
    c.fillStyle = '#1e293b';
    c.fillRect(0, 56, cw, 12);
    c.fillStyle = '#ffffff';
    c.font = 'bold 34px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('DUNDER MIFFLIN', cw / 2, 40);
    c.fillStyle = '#1e3a8a';
    c.font = 'bold 26px Arial, sans-serif';
    c.fillText('SCRANTON · PAPER CO.', cw / 2, 114);
    c.fillStyle = '#475569';
    c.font = '600 22px monospace';
    c.fillText('8.5" x 11" · 5000 SHEETS', cw / 2, 158);
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 4;
    c.strokeRect(20, 184, cw - 40, 48);
    c.fillStyle = '#334155';
    c.font = 'bold 22px monospace';
    c.fillText('20 LB · 92 BRIGHT', cw / 2, 216);
  });
  const paperBoxMat = new THREE.MeshStandardMaterial({ map: paperBoxTex, roughness: 0.72, metalness: 0.02 });
  const paperTopMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.78 });

  const addPaperBoxStack = (x: number, y: number, z: number, count: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    for (let i = 0; i < count; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.34), [
        paperTopMat,
        paperTopMat,
        paperTopMat,
        paperTopMat,
        paperBoxMat,
        paperBoxMat,
      ]);
      box.position.set(i % 2 === 0 ? 0.01 : -0.015, 0.14 + i * 0.282, 0);
      box.rotation.y = i % 2 === 0 ? 0.04 : -0.06;
      box.castShadow = true;
      box.receiveShadow = true;
      g.add(box);
    }
    b.group.add(g);
    b.addCollider(x - 0.26, x + 0.26, z - 0.2, z + 0.2, y, y + count * 0.285);
  };

  const addDeskProps = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    dw: number,
    opts?: { mugColor?: number; pinkAccent?: boolean; clutter?: boolean; noMonitor?: boolean }
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const xScale = dw / 1.62;

    if (!opts?.noMonitor) {
      g.add(b.models.spawnModel('monitor_pc', { position: [-0.08 * xScale, 0, -0.14], rotationY: 0, scale: 0.94 }));
    }

    const kb = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.018, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.55 })
    );
    kb.position.set(-0.08 * xScale, 0.009, 0.13);
    kb.castShadow = true;
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.006, 0.21),
      new THREE.MeshStandardMaterial({ color: opts?.pinkAccent ? 0xf472b6 : 0x2a4563, roughness: 0.85 })
    );
    pad.position.set(0.24 * xScale, 0.003, 0.13);
    const mouse = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.024, 0.095),
      new THREE.MeshStandardMaterial({ color: 0xe5e5e0, roughness: 0.4 })
    );
    mouse.position.set(0.24 * xScale, 0.015, 0.13);
    g.add(kb, pad, mouse);

    // Multi-line corporate desk phone
    const phoneBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.058, 0.19),
      new THREE.MeshStandardMaterial({ color: 0x2e3238, roughness: 0.5 })
    );
    phoneBase.position.set(-0.5 * xScale, 0.029, -0.04);
    phoneBase.rotation.y = 0.24;
    phoneBase.castShadow = true;
    const handset = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.042, 0.21),
      new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.42 })
    );
    handset.position.set(-0.55 * xScale, 0.072, -0.04);
    handset.rotation.y = 0.24;
    g.add(phoneBase, handset);

    // Coffee mug
    g.add(
      b.models.spawnModel('coffee_mug', {
        position: [0.47 * xScale, 0, 0.1],
        rotationY: 0.6,
        scale: 0.98,
        tint: opts?.mugColor,
        tintOnlyLight: true,
      })
    );

    // Legal pad
    const legal = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.012, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.85 })
    );
    legal.position.set(0.51 * xScale, 0.006, -0.13);
    legal.rotation.y = -0.14;
    g.add(legal);

    if (opts?.clutter) {
      for (let i = 0; i < 4; i++) {
        const ream = new THREE.Mesh(
          new THREE.BoxGeometry(0.21, 0.032, 0.27),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf8f8f5 : 0xfef08a, roughness: 0.82 })
        );
        ream.position.set(-0.48 * xScale, 0.016 + i * 0.033, 0.2);
        ream.rotation.y = (i - 1.5) * 0.08;
        g.add(ream);
      }
    }

    b.group.add(g);
  };

  /** Authentic Scranton Stage 2 desk: blonde oak desktop + pedestals + slate blue-grey panels */
  const addWorkDesk = (
    x: number,
    z: number,
    rotY: number,
    opts?: {
      width?: number;
      depth?: number;
      chairOffset?: number;
      withChair?: boolean;
      mugColor?: number;
      pinkAccent?: boolean;
      clutter?: boolean;
      sidePanel?: 'left' | 'right' | 'both' | 'none';
    }
  ): THREE.Group => {
    const dw = opts?.width ?? 1.62;
    const dd = opts?.depth ?? 0.74;
    const dh = 0.75;
    const chairDist = opts?.chairOffset ?? 0.64;

    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // Blonde natural oak laminate top
    const top = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.042, dd), blondeOakMat);
    top.position.set(0, dh - 0.021, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);

    // Slate blue-grey front modesty panel (signature Scranton bullpen color!)
    const mod = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.06, 0.56, 0.032), slateBluePanelMat);
    mod.position.set(0, dh - 0.31, -dd / 2 + 0.04);
    g.add(mod);

    // Optional slate blue-grey end panels (matching step_18_shot_1_office_bullpen.png!)
    const sp = opts?.sidePanel ?? 'both';
    if (sp === 'left' || sp === 'both') {
      const lp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.69, dd - 0.04), slateBluePanelMat);
      lp.position.set(-dw / 2 + 0.018, 0.345, 0);
      lp.castShadow = true;
      lp.receiveShadow = true;
      g.add(lp);
    }
    if (sp === 'right' || sp === 'both') {
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.69, dd - 0.04), slateBluePanelMat);
      rp.position.set(dw / 2 - 0.018, 0.345, 0);
      rp.castShadow = true;
      rp.receiveShadow = true;
      g.add(rp);
    }

    // Blonde oak drawer pedestals with black recessed bar pulls
    const pedW = dw < 1.5 ? 0.34 : 0.38;
    for (const sx of [-dw / 2 + pedW / 2 + 0.045, dw / 2 - pedW / 2 - 0.045]) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(pedW, dh - 0.055, dd - 0.1), blondeOakMat);
      ped.position.set(sx, (dh - 0.055) / 2, 0.01);
      ped.castShadow = true;
      ped.receiveShadow = true;
      g.add(ped);
      for (const py of [0.22, 0.43, 0.6]) {
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.018), darkAlumMat);
        pull.position.set(sx, py, dd / 2 - 0.034);
        g.add(pull);
      }
    }

    b.group.add(g);
    addRotatedCollider(x, z, dw, dd, rotY, 0, dh);

    addDeskProps(x, dh, z, rotY, dw, opts);

    if (opts?.withChair !== false) {
      const cx = x + Math.sin(rotY) * chairDist;
      const cz = z + Math.cos(rotY) * chairDist;
      b.group.add(
        b.models.spawnModel('office_chair', {
          position: [cx, 0, cz],
          rotationY: rotY + Math.PI + Math.sin(x * 3.1 + z * 1.9) * 0.14,
          scale: 0.98,
          tint: 0x42444d,
          tintOnlyLight: true,
        })
      );
    }
    return g;
  };

  /** Low gray corporate fabric divider panel */
  const addCubiclePanel = (x: number, z: number, len: number, rotY = 0, h = 1.18) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.06), cubicleFabricMat);
    panel.position.set(0, h / 2, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.038, 0.075), darkAlumMat);
    capTop.position.set(0, h + 0.019, 0);
    const capL = new THREE.Mesh(new THREE.BoxGeometry(0.042, h, 0.075), darkAlumMat);
    capL.position.set(-len / 2, h / 2, 0);
    const capR = capL.clone();
    capR.position.set(len / 2, h / 2, 0);
    g.add(panel, capTop, capL, capR);
    b.group.add(g);
    addRotatedCollider(x, z, len, 0.08, rotY, 0, h + 0.04);
  };

  const addFilingCabinet = (x: number, z: number, rotY = 0, tall = true) => {
    const ch = tall ? 1.32 : 0.76;
    const cw = 0.46;
    const cd = 0.62;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), steelMat);
    body.position.set(0, ch / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const drawers = tall ? 4 : 2;
    for (let i = 0; i < drawers; i++) {
      const dy = 0.16 + ((ch - 0.18) * i) / drawers + (ch - 0.18) / (drawers * 2);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.04, 0.012, 0.02), seamBlackMat);
      seam.position.set(0, dy + 0.11, cd / 2 + 0.004);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.028), chromeMat);
      handle.position.set(0, dy + 0.03, cd / 2 + 0.012);
      const label = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.04, 0.01),
        new THREE.MeshStandardMaterial({ color: 0xf8f6ee, roughness: 0.7 })
      );
      label.position.set(0, dy + 0.08, cd / 2 + 0.01);
      g.add(seam, handle, label);
    }
    b.group.add(g);
    addRotatedCollider(x, z, cw, cd, rotY, 0, ch);
  };

  // ════════════════════════════════════════════════════════════════
  // ZONE 1 — NW ENTRANCE & RECEPTION (x: -10.76..-4.4, z: -1.2..5.15)
  // ════════════════════════════════════════════════════════════════
  // Return Portal Door to Stage 99 Hub on West Wall (spawn at -9.4, 0, 4.2 faces +X East!)
  b.addPortalDoor({
    id: 'office_exit_hub',
    target: 'hub',
    label: 'Exit to Stage 99 Hub',
    x: -10.74,
    z: 4.2,
    rotationY: Math.PI / 2,
    doorColor: 0x6b4f34,
    accentColor: 0x22c55e,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'RETURN TO SOUNDSTAGE HUB',
  });

  // Iconic illuminated green commercial drop-ceiling EXIT sign hanging above entry sightline
  const exitTex = createSignTexture('office_lit_exit', 256, 128, (c, cw, ch) => {
    c.fillStyle = '#0f291c';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#34d399';
    c.lineWidth = 6;
    c.strokeRect(4, 4, cw - 8, ch - 8);
    c.fillStyle = '#4ade80';
    c.font = 'bold 76px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('EXIT', cw / 2, ch * 0.54);
  });
  const exitSignGrp = new THREE.Group();
  exitSignGrp.position.set(-5.2, 2.94, 4.2);
  exitSignGrp.rotation.y = Math.PI / 2;
  const exitBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.055), new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.42 }));
  const exitFaceF = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.19),
    new THREE.MeshStandardMaterial({ map: exitTex, emissive: new THREE.Color(0x4ade80), emissiveMap: exitTex, emissiveIntensity: 1.5, toneMapped: false })
  );
  exitFaceF.position.set(0, 0, 0.029);
  const exitFaceB = exitFaceF.clone();
  exitFaceB.rotation.y = Math.PI;
  exitFaceB.position.set(0, 0, -0.029);
  const exitStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8), steelMat);
  exitStem.position.set(0, 0.26, 0);
  exitSignGrp.add(exitBox, exitFaceF, exitFaceB, exitStem);
  b.group.add(exitSignGrp);

  // Framed Pennsylvania / Scranton Regional Map on West Wall (matched to step_14_shot_1_office_reception.png)
  b.addFramedArt({
    key: 'office_pa_map',
    x: -10.72,
    y: 1.84,
    z: 0.95,
    w: 1.48,
    h: 1.04,
    rotationY: Math.PI / 2,
    frameColor: 0x5c3e26,
    resW: 640,
    resH: 448,
    draw: (c, cw, ch) => {
      c.fillStyle = '#ddd7c5';
      c.fillRect(0, 0, cw, ch);
      const colors = ['#c6d2b8', '#e6cb9e', '#d6b3b3', '#b8cbd6', '#d8cfaf', '#cbd8c4'];
      for (let i = 0; i < 16; i++) {
        c.fillStyle = colors[i % colors.length];
        c.fillRect(40 + (i % 4) * 140, 44 + Math.floor(i / 4) * 90, 134, 84);
        c.strokeStyle = 'rgba(70,62,50,0.45)';
        c.lineWidth = 2;
        c.strokeRect(40 + (i % 4) * 140, 44 + Math.floor(i / 4) * 90, 134, 84);
      }
      c.strokeStyle = '#4f46e5';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(40, 320);
      c.bezierCurveTo(220, 290, 380, 180, 600, 110);
      c.stroke();
      c.strokeStyle = '#b91c1c';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(120, 60);
      c.lineTo(480, 390);
      c.stroke();
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.arc(430, 165, 11, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1e293b';
      c.font = 'bold 26px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('SCRANTON · NE PENNSYLVANIA', cw / 2, 34);
      c.font = 'bold 18px Arial, sans-serif';
      c.fillText('SCRANTON', 430, 144);
    },
  });

  // Pam's Watercolor Painting of the Dunder Mifflin Building (West wall between map and exit door!)
  b.addFramedArt({
    key: 'office_pam_watercolor',
    x: -10.72,
    y: 1.72,
    z: 2.75,
    w: 0.72,
    h: 0.54,
    rotationY: Math.PI / 2,
    frameColor: 0x3b2f24,
    resW: 512,
    resH: 384,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f8f6ef';
      c.fillRect(0, 0, cw, ch);
      const sky = c.createLinearGradient(0, 26, 0, 220);
      sky.addColorStop(0, '#c8dff0');
      sky.addColorStop(1, '#eef3e8');
      c.fillStyle = sky;
      c.fillRect(28, 28, cw - 56, ch - 56);
      // Warm beige Scranton Business Park building
      c.fillStyle = '#d4c3a3';
      c.fillRect(92, 130, 328, 152);
      c.strokeStyle = '#7e705c';
      c.lineWidth = 3;
      c.strokeRect(92, 130, 328, 152);
      // Horizontal ribbon windows
      c.fillStyle = '#6c879c';
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 7; col++) {
          c.fillRect(108 + col * 43, 152 + r * 48, 34, 24);
        }
      }
      // Parking lot & shrubs
      c.fillStyle = '#b9bcc2';
      c.fillRect(28, 282, cw - 56, 74);
      c.fillStyle = '#7a9968';
      c.beginPath();
      c.arc(82, 268, 28, 0, Math.PI * 2);
      c.arc(432, 262, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#3f5241';
      c.font = 'italic 18px Georgia, serif';
      c.textAlign = 'right';
      c.fillText('— Pam Beesly', cw - 42, ch - 40);
    },
  });

  // Framed Green/Gold Corporate Award ("LIVE AWARD") on Michael's South column/wall face
  b.addFramedArt({
    key: 'office_live_award',
    x: -6.4,
    y: 2.66,
    z: -1.11,
    w: 0.62,
    h: 0.44,
    frameColor: 0x3b2a1d,
    resW: 384,
    resH: 256,
    draw: (c, cw, ch) => {
      c.fillStyle = '#2d5a3b';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#d4ad52';
      c.lineWidth = 10;
      c.strokeRect(14, 14, cw - 28, ch - 28);
      c.fillStyle = '#f5f1e4';
      c.fillRect(42, 42, cw - 84, ch - 84);
      c.fillStyle = '#1f3d28';
      c.font = 'bold 26px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('DUNDER MIFFLIN', cw / 2, 92);
      c.font = 'bold 34px Arial, sans-serif';
      c.fillText('LIVE AWARD', cw / 2, 138);
      c.fillStyle = '#8b6e32';
      c.font = 'italic 20px Georgia, serif';
      c.fillText('Scranton Branch Excellence', cw / 2, 182);
    },
  });

  // Reception Waiting Area — Tufted Charcoal Sofa + Oak Coffee Table + Magazines
  b.group.add(
    b.models.spawnModel('tufted_sofa', {
      position: [-10.05, 0, 1.35],
      rotationY: Math.PI / 2,
      tint: 0x4b4e54,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-10.62, -9.48, 0.25, 2.45, 0, 0.88);

  const cTable = new THREE.Group();
  cTable.position.set(-8.92, 0, 1.35);
  const ctTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.048, 1.08), blondeOakMat);
  ctTop.position.set(0, 0.44, 0);
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  cTable.add(ctTop);
  for (const lx of [-0.2, 0.2]) {
    for (const lz of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.42, 0.048), darkAlumMat);
      leg.position.set(lx, 0.21, lz);
      cTable.add(leg);
    }
  }
  for (let m = 0; m < 3; m++) {
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.015, 0.2),
      new THREE.MeshStandardMaterial({ color: [0x2563eb, 0xe11d48, 0xf8fafc][m], roughness: 0.55 })
    );
    mag.position.set(0, 0.472 + m * 0.008, -0.18 + m * 0.16);
    mag.rotation.y = (m - 1) * 0.22;
    cTable.add(mag);
  }
  b.group.add(cTable);
  b.addCollider(-9.2, -8.64, 0.8, 1.9, 0, 0.48);

  // ── PAM'S ICONIC CURVED RECEPTION DESK (1-to-1 with step_14_shot_1_office_reception.png!) ──
  // Clean single-piece extruded honey-oak fascia with crisp thin black panel seams
  // and ONE unified muted sage-green (#737c65) curved laminate transaction counter cap!
  const recDesk = new THREE.Group();
  recDesk.position.set(-6.85, 0, 2.35);
  recDesk.rotation.y = -Math.PI * 0.42; // Curved corner faces WSW toward Lobby & Waiting Sofa, keeping Michael's door wide open!

  const makeUnifiedRecShape = (rOut: number, rIn: number, xEnd: number, zFront: number, zWingEnd: number): THREE.Shape => {
    // Shape (sx, sy) maps to local 3D (x, -z) after rotateX(-PI/2)
    const cx = -0.75;
    const cy = 0.15; // local z = -0.15
    const s = new THREE.Shape();
    s.absarc(cx, cy, rOut, -Math.PI / 2, -Math.PI, true); // curve outer -> (-0.75-rOut, 0.15)
    s.lineTo(cx - rOut, -zWingEnd);
    s.lineTo(cx - rIn, -zWingEnd);
    s.lineTo(cx - rIn, cy);
    s.absarc(cx, cy, rIn, -Math.PI, -Math.PI / 2, false);
    s.lineTo(xEnd, -(zFront - (rOut - rIn)));
    s.lineTo(xEnd, -zFront);
    s.closePath();
    return s;
  };

  const makeExtrudedRec = (shape: THREE.Shape, h: number, bevel = false): THREE.BufferGeometry => {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      curveSegments: 28,
      bevelEnabled: bevel,
      bevelThickness: bevel ? 0.008 : 0,
      bevelSize: bevel ? 0.006 : 0,
      bevelSegments: bevel ? 2 : 0,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  };

  // Recessed black toe-kick plinth (single clean curved extrusion, ZERO seams!)
  const kickGeo = makeExtrudedRec(makeUnifiedRecShape(0.61, 0.49, 1.02, 0.46, -0.84), 0.085);
  const kickMesh = new THREE.Mesh(kickGeo, seamBlackMat);
  kickMesh.position.set(0, 0, 0);
  recDesk.add(kickMesh);

  // Main unified honey-oak curved front fascia wall (y = 0.085..1.045)
  const fasciaGeo = makeExtrudedRec(makeUnifiedRecShape(0.65, 0.49, 1.05, 0.5, -0.86), 0.96);
  const fasciaMesh = new THREE.Mesh(fasciaGeo, honeyOakMat);
  fasciaMesh.position.set(0, 0.085, 0);
  fasciaMesh.castShadow = true;
  fasciaMesh.receiveShadow = true;
  recDesk.add(fasciaMesh);

  // Crisp thin black aluminum vertical & horizontal panel divider seams (proud by 0.004m w/ polygonOffset)
  const frontSeamXs = [-0.75, -0.15, 0.45, 1.045];
  for (const fx of frontSeamXs) {
    const vSeam = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.96, 0.014), seamBlackMat);
    vSeam.position.set(fx, 0.565, 0.504);
    recDesk.add(vSeam);
  }
  const wingSeamZs = [-0.15, -0.5, -0.855];
  for (const wz of wingSeamZs) {
    const vSeam = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.96, 0.022), seamBlackMat);
    vSeam.position.set(-1.404, 0.565, wz);
    recDesk.add(vSeam);
  }
  for (const frac of [0.33, 0.66]) {
    const theta = frac * (Math.PI / 2);
    const sx = -0.75 - Math.sin(theta) * 0.654;
    const sz = -0.15 + Math.cos(theta) * 0.654;
    const cSeam = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.96, 0.014), seamBlackMat);
    cSeam.position.set(sx, 0.565, sz);
    cSeam.rotation.y = -theta;
    recDesk.add(cSeam);
  }
  // Thin black reveal band right beneath the sage-green transaction counter cap
  const topBandGeo = makeExtrudedRec(makeUnifiedRecShape(0.656, 0.635, 1.056, 0.506, -0.866), 0.028);
  const topBandMesh = new THREE.Mesh(topBandGeo, seamBlackMat);
  topBandMesh.position.set(0, 1.018, 0);
  recDesk.add(topBandMesh);

  // Single unified muted sage-green (#737c65) curved laminate transaction counter cap (y = 1.045..1.095)
  const capGeo = makeExtrudedRec(makeUnifiedRecShape(0.71, 0.36, 1.08, 0.56, -0.88), 0.048, true);
  const capMesh = new THREE.Mesh(capGeo, sageCounterMat);
  capMesh.position.set(0, 1.045, 0);
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;
  recDesk.add(capMesh);

  // Lower interior honey-oak work desk surface (y = 0.74..0.78) strictly INSIDE the curved fascia wall!
  const workShape = new THREE.Shape();
  workShape.moveTo(-0.75, -0.34);
  workShape.lineTo(1.02, -0.34);
  workShape.lineTo(1.02, 0.34);
  workShape.lineTo(-0.75, 0.34);
  workShape.absarc(-0.75, 0.15, 0.49, -Math.PI / 2, -Math.PI, true);
  workShape.lineTo(-1.24, 0.84);
  workShape.lineTo(-0.68, 0.84);
  workShape.lineTo(-0.68, 0.15);
  workShape.closePath();
  const workMesh = new THREE.Mesh(makeExtrudedRec(workShape, 0.042), honeyOakMat);
  workMesh.position.set(0, 0.738, 0);
  workMesh.castShadow = true;
  workMesh.receiveShadow = true;
  recDesk.add(workMesh);

  const pedMain = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.62), honeyOakMat);
  pedMain.position.set(0.78, 0.36, 0.04);
  const pedWing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.38), honeyOakMat);
  pedWing.position.set(-0.98, 0.36, -0.62);
  recDesk.add(pedMain, pedWing);

  // Angled white "RECEPTION" tent sign right on the curved sage-green counter!
  const recTentTex = createSignTexture('office_rec_tent_sign', 384, 96, (c, cw, ch) => {
    c.fillStyle = '#f2f1ec';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 4;
    c.strokeRect(4, 4, cw - 8, ch - 8);
    c.fillStyle = '#26292e';
    c.font = 'bold 48px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('RECEPTION', cw / 2, ch * 0.54);
  });
  const tentGrp = new THREE.Group();
  tentGrp.position.set(-0.18, 1.14, 0.39);
  tentGrp.rotation.y = -0.18;
  const tentBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.06), new THREE.MeshStandardMaterial({ color: 0xe5e4de, roughness: 0.45 }));
  tentBack.position.set(0, 0, -0.01);
  tentBack.rotation.x = -0.35;
  const tentFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.31, 0.078),
    new THREE.MeshStandardMaterial({ map: recTentTex, roughness: 0.4 })
  );
  tentFace.position.set(0, 0.008, 0.023);
  tentFace.rotation.x = -0.35;
  tentGrp.add(tentBack, tentFace);
  recDesk.add(tentGrp);

  // Clear faceted jellybean candy dish packed with colorful jellybeans
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.08, 8), makeGlassMat(0xffffff, 0.52));
  dish.position.set(-0.56, 1.14, 0.38);
  recDesk.add(dish);
  const candyColors = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf97316, 0xec4899, 0xa855f7];
  for (let i = 0; i < 18; i++) {
    const a = i * 1.75;
    const r = 0.015 + (i % 4) * 0.014;
    const cBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 6),
      new THREE.MeshStandardMaterial({ color: candyColors[i % candyColors.length], roughness: 0.25 })
    );
    cBall.position.set(-0.56 + Math.cos(a) * r, 1.118 + Math.floor(i / 6) * 0.019, 0.38 + Math.sin(a) * r);
    recDesk.add(cBall);
  }

  // Brushed steel pen cup filled with pens/pencils beside tent sign
  const penCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.095, 14), steelMat);
  penCup.position.set(0.16, 1.148, 0.39);
  recDesk.add(penCup);
  const penColors = [0x111827, 0x2563eb, 0xfacc15, 0xdc2626, 0x16a34a];
  for (let p = 0; p < 5; p++) {
    const pen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6),
      new THREE.MeshStandardMaterial({ color: penColors[p], roughness: 0.45 })
    );
    pen.position.set(0.16 + Math.cos(p * 1.25) * 0.016, 1.195, 0.39 + Math.sin(p * 1.25) * 0.016);
    pen.rotation.z = (p - 2) * 0.09;
    recDesk.add(pen);
  }

  // Pam's monitor, multi-line phone, small white desk fan, and pink mug on lower work surface
  recDesk.add(b.models.spawnModel('monitor_pc', { position: [-0.25, 0.78, -0.02], rotationY: Math.PI, scale: 0.94 }));
  recDesk.add(b.models.spawnModel('coffee_mug', { position: [0.58, 0.78, -0.08], scale: 0.98, tint: 0xf4a8c0, tintOnlyLight: true }));
  const pamPhone = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.068, 0.22), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.48 }));
  pamPhone.position.set(0.28, 0.814, -0.04);
  recDesk.add(pamPhone);
  const deskFanCage = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.055, 14), whiteCabMat);
  deskFanCage.position.set(0.8, 0.96, 0.14);
  deskFanCage.rotation.x = Math.PI / 2;
  const deskFanStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.045, 0.14, 10), whiteCabMat);
  deskFanStem.position.set(0.8, 0.85, 0.14);
  recDesk.add(deskFanCage, deskFanStem);

  // Pam's swivel chair behind desk
  recDesk.add(b.models.spawnModel('office_chair', { position: [-0.15, 0, -0.78], rotationY: 0.15, scale: 0.98, tint: 0x42444d, tintOnlyLight: true }));
  b.group.add(recDesk);
  // Tight non-blocking colliders matching only the curved L-desk footprint (zero invisible wall blocking Michael's door!)
  addRotatedCollider(-7.0, 2.48, 2.15, 0.72, -Math.PI * 0.42, 0, 1.12);
  addRotatedCollider(-6.62, 1.05, 0.72, 1.15, -Math.PI * 0.42, 0, 1.12);

  // Iconic Black Torchiere Floor Lamp tucked snugly behind Reception (clear of Michael's doorway!)
  const lampGrp = new THREE.Group();
  lampGrp.position.set(-5.78, 0, 1.15);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16), darkAlumMat);
  lBase.position.set(0, 0.02, 0);
  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.82, 12), darkAlumMat);
  lPole.position.set(0, 0.93, 0);
  const lNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 0.14, 12), steelMat);
  lNeck.position.set(0, 1.78, 0);
  const lBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.05, 0.16, 18), darkAlumMat);
  lBowl.position.set(0, 1.9, 0);
  const lGlow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), makeEmissiveMat(0xfff3d4, 1.4));
  lGlow.rotation.x = -Math.PI / 2;
  lGlow.position.set(0, 1.981, 0);
  lampGrp.add(lBase, lPole, lNeck, lBowl, lGlow);
  b.group.add(lampGrp);
  b.addCollider(-5.97, -5.59, 0.96, 1.34, 0, 2.0);

  // Peace-lily / lush potted plants framing Reception & Bullpen
  b.group.add(
    b.models.spawnModel('potted_plant', { position: [-10.0, 0, -0.35], scale: 1.12 }),
    b.models.spawnModel('potted_plant', { position: [-4.82, 0, -0.62], scale: 0.94 }),
    b.models.spawnModel('potted_plant', { position: [4.22, 0, 1.85], scale: 1.16 })
  );

  // ════════════════════════════════════════════════════════════════
  // ZONE 2 — TRUE SW CORNER ACCOUNTING NOOK (x: -10.76..-4.6, z: 5.15..7.26)
  // ════════════════════════════════════════════════════════════════
  // Low grey divider wall separating Accounting from Reception (leaves x: -7.5..-4.6 WIDE OPEN!)
  addCubiclePanel(-9.12, 5.15, 3.24, 0, 1.18);
  // Angela & Oscar facing South windows (compact 1.44m desks, chairs tucked at z=6.18 for clean walkway)
  addWorkDesk(-9.65, 6.72, Math.PI, { width: 1.44, depth: 0.7, chairOffset: 0.56, mugColor: 0xfde047 }); // Angela
  addWorkDesk(-7.88, 6.72, Math.PI, { width: 1.44, depth: 0.7, chairOffset: 0.56, mugColor: 0x38bdf8 }); // Oscar
  // Kevin facing West toward Oscar & Angela
  addWorkDesk(-5.18, 6.26, Math.PI / 2, { width: 1.44, depth: 0.7, chairOffset: 0.58, clutter: true, mugColor: 0x16a34a }); // Kevin

  // Angela's Cat Calendar Poster on SW West wall right beside her desk
  b.addFramedArt({
    key: 'office_cat_calendar',
    x: -10.72,
    y: 1.72,
    z: 6.18,
    w: 0.68,
    h: 0.88,
    rotationY: Math.PI / 2,
    frameColor: 0x7c2d12,
    draw: (c, cw, ch) => {
      c.fillStyle = '#fef3c7';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#b45309';
      c.fillRect(24, 24, cw - 48, ch * 0.56);
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.arc(cw / 2, ch * 0.34, 86, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(cw / 2 - 74, ch * 0.28);
      c.lineTo(cw / 2 - 84, ch * 0.14);
      c.lineTo(cw / 2 - 22, ch * 0.22);
      c.fill();
      c.beginPath();
      c.moveTo(cw / 2 + 74, ch * 0.28);
      c.lineTo(cw / 2 + 84, ch * 0.14);
      c.lineTo(cw / 2 + 22, ch * 0.22);
      c.fill();
      c.fillStyle = '#1e293b';
      c.beginPath();
      c.arc(cw / 2 - 28, ch * 0.32, 10, 0, Math.PI * 2);
      c.arc(cw / 2 + 28, ch * 0.32, 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f472b6';
      c.beginPath();
      c.moveTo(cw / 2 - 12, ch * 0.38);
      c.lineTo(cw / 2 + 12, ch * 0.38);
      c.lineTo(cw / 2, ch * 0.42);
      c.fill();
      c.fillStyle = '#7c2d12';
      c.font = 'bold 34px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('CATS OF SCRANTON', cw / 2, ch * 0.72);
      c.font = 'bold 24px monospace';
      c.fillText('OCTOBER · SPRINKLES', cw / 2, ch * 0.84);
    },
  });

  // ★ EASTER EGG #3: Kevin's Giant Stainless-Steel Famous Chili Pot (at open Accounting Nook entrance!)
  const chiliX = -6.32;
  const chiliZ = 5.9;
  const chiliGrp = new THREE.Group();
  chiliGrp.position.set(chiliX, 0, chiliZ);
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x5c1a0e,
    roughness: 0.26,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0.14, 0.008, 0.12);
  chiliGrp.add(puddle);

  const chiliPot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.36, 22), chromeMat);
  chiliPot.position.set(0, 0.18, 0);
  chiliPot.castShadow = true;
  chiliPot.receiveShadow = true;
  chiliGrp.add(chiliPot);
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 12), chromeMat);
    h.position.set(s * 0.275, 0.28, 0);
    h.rotation.y = Math.PI / 2;
    chiliGrp.add(h);
  }
  const chiliTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 20),
    new THREE.MeshStandardMaterial({ color: 0x7a1c0d, roughness: 0.24, emissive: new THREE.Color(0x3b0c04), emissiveIntensity: 0.22 })
  );
  chiliTop.rotation.x = -Math.PI / 2;
  chiliTop.position.set(0, 0.335, 0);
  chiliGrp.add(chiliTop);
  const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.42, 8), honeyOakMat);
  ladle.position.set(0.08, 0.42, 0.05);
  ladle.rotation.z = -0.45;
  chiliGrp.add(ladle);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 20), chromeMat);
  lid.position.set(-0.44, 0.0125, -0.18);
  const lidHandle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 12, Math.PI), chromeMat);
  lidHandle.position.set(-0.44, 0.025, -0.18);
  chiliGrp.add(lid, lidHandle);
  b.group.add(chiliGrp);
  b.addCollider(chiliX - 0.28, chiliX + 0.28, chiliZ - 0.28, chiliZ + 0.28, 0, 0.5);
  const beaconChili = b.addEggBeacon(chiliX, 0.78, chiliZ, 0xef4444);

  const steamWisps: THREE.Mesh[] = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xfff5eb, transparent: true, opacity: 0.24, depthWrite: false });
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), steamMat);
    wisp.position.set(chiliX + (i - 1.5) * 0.05, 0.42 + i * 0.14, chiliZ);
    b.group.add(wisp);
    steamWisps.push(wisp);
  }

  b.addInteractable({
    id: 'office_chili_int',
    label: "Kevin's Famous Chili",
    actionHint: 'Inspect Chili Pot',
    object: chiliGrp,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('office_chili', "Kevin's Famous Chili Pot", 'The Office');
      ic.openInspect({
        id: 'office_chili',
        showTitle: 'THE OFFICE · CASUAL FRIDAY',
        title: "Kevin's Famous Chili",
        quote: '“The trick is to undercook the onions. Everybody is going to get to know each other in the pot.”',
        description:
          'Simmered all night with home-pressed garlic and toasted ancho chilies—and miraculously still mostly inside its gleaming stainless stockpot.',
        accent: '#ef4444',
      });
    },
  });

  // ════════════════════════════════════════════════════════════════
  // ZONE 3 — MAIN BULLPEN (x: -4.4..5.95, z: -1.2..7.26)
  // ════════════════════════════════════════════════════════════════
  // Centerpiece Cluster 1: JIM & DWIGHT pushed directly FACE-TO-FACE (NO blocking divider wall!)
  addWorkDesk(-0.55, 1.46, Math.PI, { mugColor: 0x3b82f6, clutter: false, sidePanel: 'both' }); // Dwight (faces -Z chair at 0.82)
  addWorkDesk(-0.55, 2.22, 0, { mugColor: 0xdbeafe, sidePanel: 'both' }); // Jim (faces +Z chair at 2.86)
  // Low sleek brushed-aluminum cable seam strip between facing desktops (0.04m tall)
  b.addBox(1.58, 0.04, 0.03, -0.55, 0.77, 1.84, steelMat, { castShadow: false });

  // Dwight's Spring Bobblehead on Dwight's desk
  const bobbleGrp = new THREE.Group();
  bobbleGrp.position.set(-1.18, 0.75, 1.28);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.025, 12), darkAlumMat);
  bBase.position.set(0, 0.012, 0);
  const bSuit = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.6 }));
  bSuit.position.set(0, 0.07, 0);
  const bobbleHead = new THREE.Group();
  bobbleHead.position.set(0, 0.13, 0);
  const bSphere = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.55 }));
  const bHair = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.066), new THREE.MeshStandardMaterial({ color: 0x452c1e, roughness: 0.7 }));
  bHair.position.set(0, 0.026, 0);
  const bGlasses = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.018), darkAlumMat);
  bGlasses.position.set(0, 0.005, -0.032);
  bobbleHead.add(bSphere, bHair, bGlasses);
  bobbleGrp.add(bBase, bSuit, bobbleHead);
  b.group.add(bobbleGrp);

  // ★ EASTER EGG #1: Stapler in Glowing Translucent Amber Jell-O (Dwight's Desk!)
  const jelloX = 0.06;
  const jelloZ = 1.28;
  const jelloGrp = new THREE.Group();
  jelloGrp.position.set(jelloX, 0.75, jelloZ);
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.11, 0.016, 18),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
  );
  plate.position.set(0, 0.008, 0);
  const jelloMat = new THREE.MeshPhysicalMaterial({
    color: 0xffa726,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.64,
    roughness: 0.07,
    metalness: 0.02,
    ior: 1.38,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });
  const jelloDome = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), jelloMat);
  jelloDome.scale.set(1.18, 0.92, 0.95);
  jelloDome.position.set(0, 0.016, 0);
  const staplerMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.42 });
  const stBase = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.02, 0.04), staplerMat);
  stBase.position.set(0, 0.044, 0);
  const stTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.036), staplerMat);
  stTop.position.set(0, 0.068, 0);
  stTop.rotation.z = 0.12;
  jelloGrp.add(plate, stBase, stTop, jelloDome);
  b.group.add(jelloGrp);
  const beaconStapler = b.addEggBeacon(jelloX, 1.04, jelloZ, 0xf59e0b);

  b.addInteractable({
    id: 'office_stapler_int',
    label: 'Stapler in Jell-O',
    actionHint: 'Inspect Prank',
    object: jelloGrp,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('office_stapler', 'Stapler in Jell-O', 'The Office');
      ic.openInspect({
        id: 'office_stapler',
        showTitle: 'THE OFFICE · PILOT PRANK',
        title: "Dwight's Stapler in Jell-O",
        quote: '“MICHAEL! He put my stuff in Jell-O again!”',
        description:
          "Jim Halpert's very first on-camera masterpiece: Dwight Schrute's beloved Swingline stapler suspended cleanly inside translucent lemon-amber gelatin right on his desk.",
        accent: '#f59e0b',
      });
    },
  });

  // Cluster 2: STANLEY & PHYLLIS pushed face-to-face East of Jim & Dwight!
  addWorkDesk(2.65, 1.46, Math.PI, { mugColor: 0xc084fc, sidePanel: 'both' }); // Phyllis
  addWorkDesk(2.65, 2.22, 0, { mugColor: 0x22c55e, clutter: true, sidePanel: 'both' }); // Stanley
  b.addBox(1.58, 0.04, 0.03, 2.65, 0.77, 1.84, steelMat, { castShadow: false });

  // Cluster 3: MEREDITH & CREED along South windows
  addCubiclePanel(1.6, 5.82, 0.92, Math.PI / 2, 0.92);
  addWorkDesk(0.55, 5.82, Math.PI, { clutter: true, mugColor: 0xef4444, sidePanel: 'right' }); // Meredith
  addWorkDesk(2.65, 5.82, Math.PI, { clutter: true, mugColor: 0x64748b, sidePanel: 'left' }); // Creed

  // Low bullpen credenza tucked cleanly against Conference Room south glass knee-wall
  b.addBox(2.2, 0.78, 0.34, -0.35, 0.39, -0.94, blondeOakMat, { collide: true });
  b.addBox(2.22, 0.035, 0.38, -0.35, 0.79, -0.94, counterLaminateMat, { castShadow: false });
  b.group.add(b.models.spawnModel('potted_plant', { position: [-1.15, 0.808, -0.94], scale: 0.42 }));

  // ── North-Center Utility Hall (x: 2.19..5.95, z: -7.26..-1.2) ──
  // Decorative Restroom Doors on North Wall (authentic floorplan position!)
  for (const [rx, label, col] of [
    [3.2, 'MEN', 0x2563eb],
    [4.65, 'WOMEN', 0xdb2777],
  ] as Array<[number, string, number]>) {
    const rd = new THREE.Group();
    rd.position.set(rx, 0, -7.21);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.22, 0.08), trimWallMat);
    frame.position.set(0, 1.11, 0);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.16, 0.1), honeyOakMat);
    leaf.position.set(0, 1.08, 0.01);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), brassMat);
    knob.position.set(0.3, 0.98, 0.075);
    rd.add(frame, leaf, knob);
    b.group.add(rd);
    b.addFramedArt({
      key: `office_restroom_${label}`,
      x: rx,
      y: 1.56,
      z: -7.13,
      w: 0.28,
      h: 0.16,
      frameColor: 0x1e293b,
      resW: 192,
      resH: 112,
      draw: (c, cw, ch) => {
        c.fillStyle = `#${col.toString(16).padStart(6, '0')}`;
        c.fillRect(0, 0, cw, ch);
        c.fillStyle = '#ffffff';
        c.font = 'bold 34px Arial, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, cw / 2, ch / 2);
      },
    });
  }

  // Water Cooler Jug right beside Break Room hallway
  const wcGrp = new THREE.Group();
  wcGrp.position.set(5.4, 0, -5.65);
  const wcBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.96, 0.36), new THREE.MeshStandardMaterial({ color: 0xf1f0eb, roughness: 0.4 }));
  wcBody.position.set(0, 0.48, 0);
  wcBody.castShadow = true;
  const wcJug = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.44, 16), makeGlassMat(0x60a5fa, 0.62));
  wcJug.position.set(0, 1.18, 0);
  const wcCone = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.135, 0.1, 16), makeGlassMat(0x60a5fa, 0.62));
  wcCone.position.set(0, 1.44, 0);
  wcGrp.add(wcBody, wcJug, wcCone);
  b.group.add(wcGrp);
  b.addCollider(5.18, 5.62, -5.88, -5.42, 0, 1.48);
  b.addInteractable({
    id: 'office_water_cooler',
    label: 'Office Water Cooler',
    actionHint: 'Get Water',
    object: wcGrp,
    onInteract: (ic) => {
      ic.playSfx('pour');
      ic.showToast('Scranton Gossip', 'Creed says the copier is haunted. Stanley just wants Pretzel Day.', 3.2);
    },
  });

  // Corporate Copy Machine nestled between Break Room & Kitchen doorways
  const copier = new THREE.Group();
  copier.position.set(5.32, 0, -1.42);
  copier.rotation.y = -Math.PI / 2;
  const cpBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.94, 0.68), counterLaminateMat);
  cpBase.position.set(0, 0.47, 0);
  cpBase.castShadow = true;
  cpBase.receiveShadow = true;
  const cpScan = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.68), darkAlumMat);
  cpScan.position.set(0, 0.985, 0);
  const cpLid = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.56), new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.4 }));
  cpLid.position.set(-0.04, 1.07, 0);
  const cpScreen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.12), makeEmissiveMat(0x38bdf8, 0.72));
  cpScreen.position.set(0.32, 1.05, 0.25);
  cpScreen.rotation.x = 0.5;
  copier.add(cpBase, cpScan, cpLid, cpScreen);
  b.group.add(copier);
  b.addCollider(4.95, 5.7, -1.94, -0.9, 0, 1.15);

  // Steel Filing Cabinets & Stacked Dunder Mifflin Paper Boxes
  addFilingCabinet(2.54, -4.45, Math.PI / 2, true);
  addFilingCabinet(2.54, -3.72, Math.PI / 2, true);
  addFilingCabinet(2.54, -2.99, Math.PI / 2, true);
  addFilingCabinet(5.52, 5.38, -Math.PI / 2, true);
  addFilingCabinet(5.52, 6.08, -Math.PI / 2, true);
  addPaperBoxStack(2.68, 0, -2.18, 3, 0.12);
  addPaperBoxStack(5.32, 0, 6.72, 3, -0.18);
  addPaperBoxStack(-4.52, 0, -0.45, 2, 0.28);

  // Bullpen Fire Safety Poster
  b.addFramedArt({
    key: 'office_fire_safety',
    x: 5.83,
    y: 1.72,
    z: 6.26,
    w: 0.66,
    h: 0.88,
    rotationY: -Math.PI / 2,
    draw: (c, cw, ch) => {
      c.fillStyle = '#fffbeb';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#dc2626';
      c.fillRect(0, 0, cw, 110);
      c.fillStyle = '#ffffff';
      c.font = 'bold 50px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('FIRE SAFETY', cw / 2, 72);
      c.fillStyle = '#1e293b';
      c.font = 'bold 28px Arial, sans-serif';
      c.fillText('1. Check doorknob heat', cw / 2, 200);
      c.fillText('2. DO NOT PANIC', cw / 2, 260);
      c.fillText('3. Save Bandit', cw / 2, 320);
      c.fillStyle = '#dc2626';
      c.font = 'bold 34px Arial, sans-serif';
      c.fillText('TODAY SMOKING', cw / 2, 420);
      c.fillText('IS GONNA SAVE LIVES', cw / 2, 466);
    },
  });

  // ════════════════════════════════════════════════════════════════
  // ZONE 4 — MICHAEL SCOTT'S CORNER GLASS OFFICE (x: -10.76..-5.15, z: -7.26..-1.2)
  // ════════════════════════════════════════════════════════════════
  // Rich Dark Mahogany Executive Desk (matched to step_22_shot_1_office_michael.png!)
  const mDesk = new THREE.Group();
  mDesk.position.set(-8.35, 0, -4.5);
  const mdTop = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.06, 0.98), mahoganyMat);
  mdTop.position.set(0, 0.74, 0);
  mdTop.castShadow = true;
  mdTop.receiveShadow = true;
  const mdMod = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.62, 0.05), mahoganyMat);
  mdMod.position.set(0, 0.4, 0.39);
  mDesk.add(mdTop, mdMod);
  for (const sx of [-0.78, 0.78]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.71, 0.86), mahoganyMat);
    ped.position.set(sx, 0.355, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    mDesk.add(ped);
    for (const py of [0.22, 0.44, 0.61]) {
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.024), brassMat);
      pull.position.set(sx, py, -0.44);
      mDesk.add(pull);
    }
  }
  // White/cream desk blotter pad + curved keyboard + multi-line phone
  const blotter = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.008, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.76 })
  );
  blotter.position.set(0, 0.774, -0.04);
  const mKb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.16), darkAlumMat);
  mKb.position.set(0, 0.788, -0.08);
  const mPhone = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.068, 0.22), darkAlumMat);
  mPhone.position.set(0.56, 0.804, -0.06);
  mDesk.add(blotter, mKb, mPhone);

  // Newton's cradle on Michael's mahogany desk!
  const cradleGrp = new THREE.Group();
  cradleGrp.position.set(0.32, 0.77, 0.24);
  const crBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.11), darkAlumMat);
  crBase.position.set(0, 0.01, 0);
  cradleGrp.add(crBase);
  for (const fx of [-0.075, 0.075]) {
    for (const fz of [-0.04, 0.04]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6), chromeMat);
      post.position.set(fx, 0.085, fz);
      cradleGrp.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.085, 6), chromeMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(fx, 0.155, 0);
    cradleGrp.add(bar);
  }
  const crBallNodes: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), chromeMat);
    ball.position.set(-0.056 + i * 0.028, 0.068, 0);
    cradleGrp.add(ball);
    crBallNodes.push(ball);
  }
  mDesk.add(cradleGrp);

  mDesk.add(b.models.spawnModel('monitor_pc', { position: [-0.62, 0.77, 0.08], rotationY: Math.PI + 0.25, scale: 1.0 }));
  mDesk.add(b.models.spawnModel('desk_lamp', { position: [0.78, 0.77, -0.22], rotationY: -0.8, scale: 1.05 }));
  b.group.add(mDesk);
  b.addCollider(-9.44, -7.26, -5.02, -3.98, 0, 0.78);

  // Michael's Executive Leather Chair
  b.group.add(
    b.models.spawnModel('exec_chair', {
      position: [-8.35, 0, -5.36],
      rotationY: 0.14,
      scale: 1.04,
    })
  );
  b.addCollider(-8.7, -8.0, -5.7, -5.0, 0, 1.24);

  // Two guest chairs in front of Michael's desk overlooking glass blinds
  b.group.add(
    b.models.spawnModel('armchair', { position: [-9.08, 0, -3.08], rotationY: Math.PI - 0.16, tint: 0x3a3c42, tintOnlyLight: true }),
    b.models.spawnModel('armchair', { position: [-7.62, 0, -3.08], rotationY: Math.PI + 0.16, tint: 0x3a3c42, tintOnlyLight: true })
  );
  b.addCollider(-9.5, -8.65, -3.48, -2.68, 0, 0.9);
  b.addCollider(-8.05, -7.2, -3.48, -2.68, 0, 0.9);

  // Interactive "WORLD'S BEST BOSS" Mug
  const bossMug = b.models.spawnModel('coffee_mug', {
    position: [-8.12, 0.77, -4.42],
    rotationY: 0.25,
    scale: 1.18,
  });
  b.group.add(bossMug);
  b.addInteractable({
    id: 'office_boss_mug',
    label: "World's Best Boss Mug",
    actionHint: 'Inspect Mug',
    object: bossMug,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('clink');
      ic.openInspect({
        id: 'office_boss_mug',
        showTitle: "MICHAEL'S OFFICE",
        title: "World's Best Boss Mug",
        quote: '“Found it at Spencer Gifts. Pretty cool, right?”',
        description:
          'Michael Scott’s pride and joy—purchased entirely by himself and placed dead-center on his mahogany desk for every documentary zoom-in.',
        accent: '#3b82f6',
      });
    },
  });

  // ★ EASTER EGG #2: Gleaming Dundie Trophy on Michael's Desk!
  const dundie = b.models.spawnModel('dundie_trophy', {
    position: [-7.62, 0.77, -4.38],
    rotationY: 0.12,
    scale: 1.55,
  });
  b.group.add(dundie);
  const beaconDundie = b.addEggBeacon(-7.62, 1.32, -4.38, 0xfacc15);
  b.addInteractable({
    id: 'office_dundie_int',
    label: 'The Dundie Award',
    actionHint: 'Collect Dundie',
    object: dundie,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('office_dundie', 'The Dundie Award', 'The Office');
      ic.openInspect({
        id: 'office_dundie',
        showTitle: "THE OFFICE · CHILI'S NIGHT",
        title: 'The Dundie Trophy',
        quote: '“Bushiest Beaver… Whitest Sneakers… and Best Dad!”',
        description:
          'A genuine golden bowling-style trophy honoring Scranton’s finest paper sales associates. Wait—someone definitely engraved your name on the brass plate.',
        accent: '#facc15',
      });
    },
  });

  // Back Credenza & Bookshelf in Michael's office
  b.addBox(2.2, 0.76, 0.48, -8.35, 0.38, -6.96, mahoganyMat, { collide: true });
  b.addBookshelf(-10.18, 0, -6.98, 0, 1.15, 2.08, 0.34, 0x3b2416);
  b.addCollider(-10.76, -9.6, -7.18, -6.78, 0, 2.1);

  // Framed Seyko Timepiece Certificate on Michael's north wall
  b.addFramedArt({
    key: 'office_seyko_cert',
    x: -6.9,
    y: 1.48,
    z: -7.18,
    w: 0.56,
    h: 0.72,
    frameColor: 0x3b281c,
    resW: 320,
    resH: 416,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f6f1e4';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#9b7b3e';
      c.lineWidth = 10;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.fillStyle = '#1f2937';
      c.font = 'bold 24px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('CERTIFICATE OF', cw / 2, 92);
      c.fillText('AUTHENTICITY', cw / 2, 124);
      c.fillStyle = '#b45309';
      c.font = 'bold 34px Georgia, serif';
      c.fillText('SEYKO', cw / 2, 198);
      c.fillStyle = '#334155';
      c.font = 'italic 20px Georgia, serif';
      c.fillText('Fine Quality Timepiece', cw / 2, 238);
      c.fillText('Michael Gary Scott', cw / 2, 318);
      c.fillStyle = '#d4ad52';
      c.beginPath();
      c.arc(cw / 2, 366, 20, 0, Math.PI * 2);
      c.fill();
    },
  });

  // Glowing Neon St. Pauli Girl / Beer Accent Sign on Michael's north wall
  const neonTex = createSignTexture('office_neon_beer', 512, 320, (c, cw, ch) => {
    c.fillStyle = '#090d16';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#ff3b8d';
    c.lineWidth = 14;
    c.strokeRect(18, 18, cw - 36, ch - 36);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 8;
    c.strokeRect(36, 36, cw - 72, ch - 72);
    c.fillStyle = '#fde047';
    c.font = 'bold 54px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('ST. PAULI', cw / 2, ch * 0.42);
    c.fillStyle = '#ff4fa3';
    c.font = 'italic bold 48px Georgia, serif';
    c.fillText('SCRANTON BEER', cw / 2, ch * 0.68);
  });
  const neonMat = new THREE.MeshStandardMaterial({
    map: neonTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: neonTex,
    emissiveIntensity: 1.8,
    toneMapped: false,
    roughness: 0.25,
  });
  const neonSign = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.08), neonMat);
  neonSign.position.set(-8.65, 2.02, -7.22);
  b.group.add(neonSign);

  // Michael's tiny wall-mounted plasma TV!
  const miniTv = new THREE.Group();
  miniTv.position.set(-6.9, 2.26, -7.19);
  const tvBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.05), darkAlumMat);
  const tvGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: new THREE.Color(0x2563eb), emissiveIntensity: 0.45, roughness: 0.18 })
  );
  tvGlow.position.set(0, 0, 0.028);
  miniTv.add(tvBody, tvGlow);
  b.group.add(miniTv);

  // Framed "SUCCESS" poster (west wall) & Wayne Gretzky quote (east wall)
  b.addFramedArt({
    key: 'office_serenity_poster',
    x: -10.72,
    y: 1.88,
    z: -4.45,
    w: 0.88,
    h: 1.18,
    rotationY: Math.PI / 2,
    frameColor: 0x1a1a1a,
    draw: (c, cw, ch) => {
      c.fillStyle = '#111827';
      c.fillRect(0, 0, cw, ch);
      const pg = c.createLinearGradient(0, 40, 0, ch * 0.7);
      pg.addColorStop(0, '#0ea5e9');
      pg.addColorStop(0.55, '#bae6fd');
      pg.addColorStop(1, '#1e3a8a');
      c.fillStyle = pg;
      c.fillRect(42, 42, cw - 84, ch * 0.62);
      c.fillStyle = '#064e3b';
      c.beginPath();
      c.moveTo(42, ch * 0.66);
      c.lineTo(140, ch * 0.4);
      c.lineTo(240, ch * 0.56);
      c.lineTo(350, ch * 0.34);
      c.lineTo(cw - 42, ch * 0.66);
      c.closePath();
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.strokeRect(42, 42, cw - 84, ch * 0.62);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 54px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('SUCCESS', cw / 2, ch * 0.8);
      c.fillStyle = '#cbd5e1';
      c.font = 'italic 22px Georgia, serif';
      c.fillText('Don’t ever, for any reason...', cw / 2, ch * 0.89);
    },
  });

  b.addFramedArt({
    key: 'office_gretzky_quote',
    x: -5.28,
    y: 1.86,
    z: -5.65,
    w: 1.05,
    h: 0.76,
    rotationY: -Math.PI / 2,
    frameColor: 0x26201a,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f7f4ec';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#3b281c';
      c.lineWidth = 10;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.fillStyle = '#1e293b';
      c.font = 'italic bold 30px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('“You miss 100% of the', cw / 2, ch * 0.32);
      c.fillText('shots you don’t take.”', cw / 2, ch * 0.48);
      c.font = '600 22px Arial, sans-serif';
      c.fillText('— Wayne Gretzky', cw / 2, ch * 0.68);
      c.fillStyle = '#1d4ed8';
      c.font = 'bold 26px Arial, sans-serif';
      c.fillText('— MICHAEL SCOTT', cw / 2, ch * 0.82);
    },
  });

  // ★ INTERACTIVE MINI-GAME: Basketball Hoop & Wastebasket in Michael's Office!
  const hoop = b.models.spawnModel('basketball_hoop', {
    position: [-10.58, 1.56, -2.55],
    rotationY: Math.PI / 2,
    scale: 1.25,
  });
  b.group.add(hoop);

  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.145, 0.36, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x272a30, roughness: 0.65, metalness: 0.55, side: THREE.DoubleSide })
  );
  basket.position.set(-10.52, 0.18, -2.55);
  basket.castShadow = true;
  b.group.add(basket);
  const paperBallMat = new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.92 });
  for (let i = 0; i < 4; i++) {
    const pBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), paperBallMat);
    pBall.position.set(-10.52 + ((i % 2) - 0.5) * 0.11, 0.08 + i * 0.03, -2.55 + (i - 1.5) * 0.05);
    b.group.add(pBall);
  }
  const flyingBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.068, 0), paperBallMat);
  flyingBall.visible = false;
  flyingBall.castShadow = true;
  b.group.add(flyingBall);
  let shotProgress = -1;

  b.addInteractable({
    id: 'office_hoop_game',
    label: 'Office Hoops',
    actionHint: 'Shoot Paper Ball',
    object: hoop,
    maxDistance: 4.5,
    onInteract: (ic) => {
      shotProgress = 0;
      flyingBall.visible = true;
      ic.playSfx('swish');
      const total = ic.incrementMiniScore('Office Hoops', 2);
      ic.showToast('SWISH! +2 PTS', `Catch you on the flippity flip! Total Score: ${total}`, 2.6);
    },
  });

  // ════════════════════════════════════════════════════════════════
  // ZONE 5 — CONFERENCE ROOM (x: -5.15..2.1, z: -7.26..-1.2)
  // ════════════════════════════════════════════════════════════════
  // Authentic Long Oval / Stadium-Rounded Blonde Oak Conference Table (matched to step_30_shot_1_office_conference.png!)
  const confTable = new THREE.Group();
  confTable.position.set(-1.32, 0, -4.4);
  const tblLen = 3.55;
  const tblWid = 1.24;
  const tblR = tblWid / 2;
  const ovalShape = new THREE.Shape();
  ovalShape.absarc(-(tblLen - tblWid) / 2, 0, tblR, Math.PI / 2, Math.PI * 1.5, false);
  ovalShape.lineTo((tblLen - tblWid) / 2, -tblR);
  ovalShape.absarc((tblLen - tblWid) / 2, 0, tblR, -Math.PI / 2, Math.PI / 2, false);
  ovalShape.closePath();
  const ovalGeo = new THREE.ExtrudeGeometry(ovalShape, {
    depth: 0.056,
    curveSegments: 24,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  ovalGeo.rotateX(-Math.PI / 2);
  const ovalSlab = new THREE.Mesh(ovalGeo, confOakMat);
  ovalSlab.position.set(0, 0.71, 0);
  ovalSlab.castShadow = true;
  ovalSlab.receiveShadow = true;
  confTable.add(ovalSlab);

  for (const lx of [-1.05, 1.05]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.68, 12), darkAlumMat);
    col.position.set(lx, 0.34, 0);
    col.castShadow = true;
    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.78), darkAlumMat);
    baseBar.position.set(lx, 0.025, 0);
    confTable.add(col, baseBar);
  }
  // Conference notebooks & coffee mug props
  for (const nx of [-1.0, -0.15, 0.85]) {
    const nb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.016, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    nb.position.set(nx, 0.782, nx === -0.15 ? 0.25 : -0.25);
    confTable.add(nb);
  }
  confTable.add(b.models.spawnModel('coffee_mug', { position: [0.35, 0.774, -0.18], scale: 1.0 }));
  b.group.add(confTable);
  b.addCollider(-3.12, 0.48, -5.04, -3.76, 0, 0.79);

  // 6 rolling charcoal conference chairs around oval table
  for (const cx of [-2.4, -1.32, -0.24]) {
    b.group.add(
      b.models.spawnModel('office_chair', { position: [cx, 0, -5.38], rotationY: Math.sin(cx * 2) * 0.14, scale: 1.0, tint: 0x42444d, tintOnlyLight: true }),
      b.models.spawnModel('office_chair', { position: [cx, 0, -3.42], rotationY: Math.PI + Math.cos(cx * 2) * 0.14, scale: 1.0, tint: 0x42444d, tintOnlyLight: true })
    );
    b.addCollider(cx - 0.3, cx + 0.3, -5.68, -5.08, 0, 1.0);
    b.addCollider(cx - 0.3, cx + 0.3, -3.72, -3.12, 0, 1.0);
  }

  // Whiteboard: "THREAT LEVEL MIDNIGHT" on solid West wall (Michael's side, facing East!)
  b.addFramedArt({
    key: 'office_conf_whiteboard',
    x: -5.02,
    y: 1.66,
    z: -4.95,
    w: 2.7,
    h: 1.24,
    rotationY: Math.PI / 2,
    frameColor: 0x94a3b8,
    resW: 1024,
    resH: 480,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f8fafc';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 4;
      c.strokeRect(10, 10, cw - 20, ch - 20);
      c.fillStyle = '#1e293b';
      c.font = 'bold 48px "Comic Sans MS", Arial, sans-serif';
      c.textAlign = 'left';
      c.fillText('THREAT LEVEL MIDNIGHT', 44, 72);
      c.fillStyle = '#dc2626';
      c.fillRect(44, 84, 520, 6);
      c.fillStyle = '#0f172a';
      c.font = '28px Arial, sans-serif';
      c.fillText('• Michael Scarn vs. Goldenface', 54, 148);
      c.fillText('• NHL All-Star Game bomb!!', 54, 198);
      c.fillText('• Clean up on Aisle 5', 54, 248);
      c.fillStyle = '#2563eb';
      c.font = 'italic bold 26px Arial, sans-serif';
      c.fillText('NOTE: Pretzel Day -> Thursday', 54, 340);
      c.strokeStyle = '#334155';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(680, 390);
      c.lineTo(680, 120);
      c.moveTo(680, 390);
      c.lineTo(970, 390);
      c.stroke();
      const bars = [
        { label: 'Q1', h: 120, col: '#3b82f6' },
        { label: 'Q2', h: 168, col: '#2563eb' },
        { label: 'Q3', h: 150, col: '#60a5fa' },
        { label: 'Q4', h: 235, col: '#16a34a' },
      ];
      bars.forEach((bar, i) => {
        const bx = 708 + i * 62;
        c.fillStyle = bar.col;
        c.fillRect(bx, 390 - bar.h, 42, bar.h);
        c.fillStyle = '#0f172a';
        c.font = 'bold 20px Arial, sans-serif';
        c.textAlign = 'center';
        c.fillText(bar.label, bx + 21, 424);
      });
      c.fillStyle = '#16a34a';
      c.font = 'bold 22px Arial, sans-serif';
      c.fillText('SCRANTON #1!', 825, 118);
    },
  });
  b.addBox(0.1, 0.04, 2.4, -4.98, 1.01, -4.95, steelMat, { castShadow: false });

  // ★ EASTER EGG #4: Rolling Flat-Screen TV with LIVE Animated Bouncing DVD Logo
  // FIXED BUG: Collider, Egg Beacon, and Corner Flash Light all sit directly on tvCart (-4.35, y, -2.55)!
  const tvCartX = -4.35;
  const tvCartZ = -2.55;
  const dvdCtrl = createBouncingDvdTexture();
  const tvCart = new THREE.Group();
  tvCart.position.set(tvCartX, 0, tvCartZ);
  tvCart.rotation.y = Math.PI / 2 + 0.18;

  const cartBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.62), darkAlumMat);
  cartBase.position.set(0, 0.12, 0);
  const cartShelf = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.52), darkAlumMat);
  cartShelf.position.set(0, 0.72, 0);
  for (const wx of [-0.46, 0.46]) {
    for (const wz of [-0.24, 0.24]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), darkAlumMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.045, wz);
      tvCart.add(wheel);
    }
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.06), steelMat);
    post.position.set(wx * 0.72, 0.82, -0.06);
    tvCart.add(post);
  }
  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.96, 0.08), darkAlumMat);
  tvBezel.position.set(0, 1.66, 0);
  tvBezel.castShadow = true;
  const dvdScreenMat = new THREE.MeshStandardMaterial({
    map: dvdCtrl.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: dvdCtrl.texture,
    emissiveIntensity: 0.92,
    roughness: 0.16,
  });
  const dvdScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.86), dvdScreenMat);
  dvdScreen.position.set(0, 1.66, 0.043);
  tvCart.add(cartBase, cartShelf, tvBezel, dvdScreen);
  b.group.add(tvCart);

  // Tight collider directly wrapped on tvCart (ZERO ghost collider!)
  b.addObjectCollider(tvCart, { id: 'office_dvd_tv_cart' });
  const beaconDvd = b.addEggBeacon(tvCartX, 2.34, tvCartZ, 0x38bdf8);

  b.addInteractable({
    id: 'office_dvd_int',
    label: 'Bouncing DVD Logo TV',
    actionHint: 'Watch for Corner Hit',
    object: dvdScreen,
    maxDistance: 5.5,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('office_dvd', 'Bouncing DVD Corner Hit!', 'The Office');
      ic.openInspect({
        id: 'office_dvd',
        showTitle: 'THE OFFICE · LAUNCH PARTY',
        title: 'Bouncing DVD Corner Hit!',
        quote: '“Did Jim say I didn’t see it? I SAW IT! Who said I didn’t see it?!”',
        description:
          'When it finally hits the exact corner of the Conference Room TV, nobody cares about quarterly paper sales—everyone leaps to their feet and cheers.',
        accent: '#38bdf8',
      });
    },
  });

  // ════════════════════════════════════════════════════════════════
  // ZONE 6 — BREAK ROOM (NE: x: 5.95..10.76, z: -7.26..-2.1)
  // ════════════════════════════════════════════════════════════════
  // Matched to step_34_shot_1_office_kitchen_break.png: round grey pedestal tables + vending machines + NO SMOKING!
  const addRoundCafeTable = (tx: number, tz: number, r = 0.52, chairAngles: number[] = []) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, tileTopY, tz);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.042, 24), breakTableMat);
    top.position.set(0, 0.74, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.036, 24, 1, true), seamBlackMat);
    edge.position.set(0, 0.74, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.71, 12), darkAlumMat);
    col.position.set(0, 0.355, 0);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.03, 18), darkAlumMat);
    foot.position.set(0, 0.015, 0);
    tGrp.add(top, edge, col, foot);
    // Subtle napkin dispenser + soda can
    const nap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.08), chromeMat);
    nap.position.set(0.06, 0.83, -0.04);
    tGrp.add(nap);
    b.group.add(tGrp);
    b.addCollider(tx - r, tx + r, tz - r, tz + r, tileTopY, tileTopY + 0.78);

    for (const ang of chairAngles) {
      const cx = tx + Math.sin(ang) * (r + 0.28);
      const cz = tz + Math.cos(ang) * (r + 0.28);
      b.group.add(
        b.models.spawnModel('dining_chair', {
          position: [cx, tileTopY, cz],
          rotationY: ang + Math.PI,
          scale: 0.96,
          tint: 0x5c6068,
          tintOnlyLight: true,
        })
      );
      b.addCollider(cx - 0.22, cx + 0.22, cz - 0.22, cz + 0.22, tileTopY, tileTopY + 0.86);
    }
  };

  addRoundCafeTable(8.75, -6.15, 0.52, [Math.PI * 0.55, -Math.PI * 0.45]);
  addRoundCafeTable(8.95, -4.3, 0.52, [Math.PI * 0.5, -Math.PI * 0.5, Math.PI * 0.08]);

  // Snack Vending Machine ("SNACKS") + Soda Vending Machine side-by-side along West Break Room wall
  const vmTex = createSignTexture('office_vending_snacks', 384, 640, (c, cw, ch) => {
    c.fillStyle = '#111827';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#dc2626';
    c.fillRect(0, 0, cw, 78);
    c.fillStyle = '#fef08a';
    c.font = 'bold 52px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('SNACKS', cw / 2, 56);
    c.fillStyle = '#1f2937';
    c.fillRect(24, 96, cw - 48, 360);
    const cols = ['#f97316', '#facc15', '#3b82f6', '#22c55e', '#ef4444', '#a855f7'];
    for (let row = 0; row < 4; row++) {
      const sy = 114 + row * 86;
      c.fillStyle = '#475569';
      c.fillRect(28, sy + 64, cw - 56, 8);
      for (let col = 0; col < 5; col++) {
        c.fillStyle = cols[(row * 3 + col) % cols.length];
        c.fillRect(38 + col * 62, sy + 12, 48, 52);
        c.fillStyle = 'rgba(255,255,255,0.4)';
        c.fillRect(42 + col * 62, sy + 16, 40, 12);
      }
    }
    c.fillStyle = '#0f172a';
    c.fillRect(24, 488, cw - 48, 112);
    c.strokeStyle = '#64748b';
    c.lineWidth = 4;
    c.strokeRect(24, 488, cw - 48, 112);
    c.fillStyle = '#94a3b8';
    c.font = 'bold 24px monospace';
    c.fillText('PUSH', cw / 2, 552);
  });
  const vending = new THREE.Group();
  vending.position.set(6.48, tileTopY, -5.8);
  vending.rotation.y = Math.PI / 2;
  const vmCab = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 1.94, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.42, metalness: 0.45 })
  );
  vmCab.position.set(0, 0.97, 0);
  vmCab.castShadow = true;
  const vmFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 1.82),
    new THREE.MeshStandardMaterial({
      map: vmTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: vmTex,
      emissiveIntensity: 0.34,
      roughness: 0.25,
    })
  );
  vmFace.position.set(0, 0.97, 0.394);
  vending.add(vmCab, vmFace);
  b.group.add(vending);
  b.addCollider(6.08, 6.88, -6.34, -5.26, tileTopY, tileTopY + 1.96);
  b.addInteractable({
    id: 'office_vending_int',
    label: 'Break Room Vending Machine',
    actionHint: 'Insert Quarter',
    object: vending,
    onInteract: (ic) => {
      ic.playSfx('coin');
      ic.showToast('CLUNK!', 'You got Professor Copperfield’s Miracle Legumes... wait, no, just pretzel sticks.', 3.0);
    },
  });

  // Companion Cold Soda Vending Machine
  const sodaTex = createSignTexture('office_vending_soda', 384, 640, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(0.55, '#0369a1');
    g.addColorStop(1, '#1e3a8a');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#ffffff';
    c.font = 'bold 54px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('COLD', cw / 2, 132);
    c.fillText('DRINKS', cw / 2, 198);
    c.fillStyle = '#e0f2fe';
    c.font = 'italic bold 32px Georgia, serif';
    c.fillText('SCRANTON FIZZ', cw / 2, 268);
    c.fillStyle = '#0f172a';
    c.fillRect(38, 456, cw - 76, 128);
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 4;
    c.strokeRect(38, 456, cw - 76, 128);
    c.fillStyle = '#bae6fd';
    c.font = 'bold 26px monospace';
    c.fillText('$1.25 · ICE COLD', cw / 2, 528);
  });
  const sodaMachine = new THREE.Group();
  sodaMachine.position.set(6.48, tileTopY, -4.64);
  sodaMachine.rotation.y = Math.PI / 2;
  const smCab = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 1.94, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x0f2540, roughness: 0.4, metalness: 0.4 })
  );
  smCab.position.set(0, 0.97, 0);
  smCab.castShadow = true;
  const smFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.82),
    new THREE.MeshStandardMaterial({ map: sodaTex, emissive: new THREE.Color(0x93c5fd), emissiveMap: sodaTex, emissiveIntensity: 0.28, roughness: 0.24 })
  );
  smFace.position.set(0, 0.97, 0.394);
  sodaMachine.add(smCab, smFace);
  b.group.add(sodaMachine);
  b.addCollider(6.08, 6.88, -5.15, -4.13, tileTopY, tileTopY + 1.96);

  // Red "NO SMOKING" sign on North Break Room wall (from step_34_shot_1_office_kitchen_break.png!)
  b.addFramedArt({
    key: 'office_no_smoking',
    x: 8.4,
    y: 1.85,
    z: -7.21,
    w: 0.42,
    h: 0.48,
    frameColor: 0x18181b,
    resW: 256,
    resH: 288,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f8fafc';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#dc2626';
      c.fillRect(14, 14, cw - 28, 72);
      c.fillStyle = '#ffffff';
      c.font = 'bold 30px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('NO SMOKING', cw / 2, 60);
      c.strokeStyle = '#dc2626';
      c.lineWidth = 14;
      c.beginPath();
      c.arc(cw / 2, 180, 62, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#1f2937';
      c.fillRect(cw / 2 - 42, 174, 68, 12);
      c.fillStyle = '#f97316';
      c.fillRect(cw / 2 + 26, 174, 12, 12);
      c.strokeStyle = '#dc2626';
      c.beginPath();
      c.moveTo(cw / 2 - 44, 136);
      c.lineTo(cw / 2 + 44, 224);
      c.stroke();
    },
  });

  // ════════════════════════════════════════════════════════════════
  // ZONE 7 — NARROW KITCHEN (x: 5.95..10.76, z: -2.1..2.15)
  // ════════════════════════════════════════════════════════════════
  // White upper & lower cabinets + retro white fridge + sink + microwave + coffee maker!
  b.group.add(
    b.models.spawnModel('retro_fridge', {
      position: [10.22, tileTopY, -1.6],
      rotationY: 0,
      tint: 0xf4f2ed,
      tintOnlyLight: true,
      scale: 0.96,
    })
  );
  b.addCollider(9.84, 10.6, -2.0, -1.2, tileTopY, tileTopY + 1.82);

  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.86, 0.64), whiteCabMat);
  counterBase.position.set(8.83, tileTopY + 0.43, -1.66);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.05, 0.68), counterLaminateMat);
  counterTop.position.set(8.83, tileTopY + 0.885, -1.65);
  counterTop.receiveShadow = true;
  b.group.add(counterBase, counterTop);
  b.addCollider(7.86, 9.8, -2.0, -1.3, tileTopY, tileTopY + 0.92);

  // Subtle dark cabinet door seam bars on white lower cabinets
  for (let i = 0; i < 4; i++) {
    const cx = 8.1 + i * 0.47;
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.1, 0.02), darkAlumMat);
    pull.position.set(cx + 0.14, tileTopY + 0.66, -1.33);
    b.group.add(pull);
  }

  // White upper cabinets mounted cleanly on North Kitchen wall
  const upperCab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.74, 0.34), whiteCabMat);
  upperCab.position.set(8.83, 2.08, -1.82);
  upperCab.castShadow = true;
  b.group.add(upperCab);

  // Sink basin + gooseneck faucet
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.42), steelMat);
  sinkBasin.position.set(8.18, tileTopY + 0.916, -1.66);
  const faucetPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10), chromeMat);
  faucetPipe.position.set(8.18, tileTopY + 1.04, -1.84);
  const faucetSpout = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 8, 12, Math.PI), chromeMat);
  faucetSpout.position.set(8.18, tileTopY + 1.16, -1.76);
  faucetSpout.rotation.y = Math.PI / 2;
  b.group.add(sinkBasin, faucetPipe, faucetSpout);

  // White countertop Microwave
  const mwBody = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.36), whiteCabMat);
  mwBody.position.set(8.88, tileTopY + 1.06, -1.66);
  mwBody.castShadow = true;
  const mwWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.12 }));
  mwWindow.position.set(8.81, tileTopY + 1.065, -1.478);
  const mwClock = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.042), makeEmissiveMat(0x22c55e, 1.1));
  mwClock.position.set(9.05, tileTopY + 1.13, -1.478);
  b.group.add(mwBody, mwWindow, mwClock);

  // Coffee maker + glass carafe
  const cmBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.24), darkAlumMat);
  cmBody.position.set(9.5, tileTopY + 1.07, -1.68);
  const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.15, 12), makeGlassMat(0x2e1a10, 0.8));
  carafe.position.set(9.5, tileTopY + 0.99, -1.53);
  b.group.add(cmBody, carafe);

  // Kitchen cork bulletin board covered in flyers on South Kitchen wall
  b.addFramedArt({
    key: 'office_kitchen_bulletin',
    x: 9.2,
    y: 1.66,
    z: 2.02,
    w: 1.18,
    h: 0.72,
    rotationY: Math.PI,
    frameColor: 0x6b4f34,
    draw: (c, cw, ch) => {
      c.fillStyle = '#b98b56';
      c.fillRect(0, 0, cw, ch);
      const flyers = [
        { x: 26, y: 24, w: 120, h: 148, col: '#fef08a', txt: 'MICROWAVE\nRULES' },
        { x: 170, y: 34, w: 132, h: 136, col: '#f8fafc', txt: 'PRETZEL\nDAY!' },
        { x: 332, y: 22, w: 146, h: 152, col: '#bfdbfe', txt: 'BIRTHDAYS\nOF MONTH' },
        { x: 48, y: 196, w: 170, h: 142, col: '#fecaca', txt: 'CLEAN OUT\nFRIDGE FRI' },
        { x: 260, y: 196, w: 198, h: 140, col: '#dcfce7', txt: 'PARTY PLAN.\nCOMMITTEE' },
      ];
      for (const fl of flyers) {
        c.fillStyle = fl.col;
        c.fillRect(fl.x, fl.y, fl.w, fl.h);
        c.fillStyle = '#1e293b';
        c.font = 'bold 18px Arial, sans-serif';
        c.textAlign = 'center';
        fl.txt.split('\n').forEach((ln, li) => c.fillText(ln, fl.x + fl.w / 2, fl.y + 62 + li * 28));
      }
    },
  });

  // Small round Kitchen table + 2 chairs
  addRoundCafeTable(8.95, 0.52, 0.44, [Math.PI * 0.5, -Math.PI * 0.5]);

  // ════════════════════════════════════════════════════════════════
  // ZONE 8 — THE ANNEX (SE: x: 5.95..10.76, z: 2.15..7.26)
  // ════════════════════════════════════════════════════════════════
  // Ryan's Closet Door + "RYAN'S OFFICE" Plaque on North Annex wall
  const ryanDoor = new THREE.Group();
  ryanDoor.position.set(9.35, 0, 2.28);
  const rdFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.22, 0.1), trimWallMat);
  rdFrame.position.set(0, 1.11, 0);
  const rdLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.16, 0.12), honeyOakMat);
  rdLeaf.position.set(0, 1.08, 0);
  const rdKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  rdKnob.position.set(0.32, 0.98, 0.08);
  ryanDoor.add(rdFrame, rdLeaf, rdKnob);
  b.group.add(ryanDoor);

  b.addFramedArt({
    key: 'office_ryan_plaque',
    x: 9.35,
    y: 1.56,
    z: 2.36,
    w: 0.56,
    h: 0.2,
    frameColor: 0x111827,
    resW: 384,
    resH: 128,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#94a3b8';
      c.lineWidth = 6;
      c.strokeRect(8, 8, cw - 16, ch - 16);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 34px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText("RYAN'S OFFICE", cw / 2, ch * 0.54);
      c.fillStyle = '#60a5fa';
      c.font = '600 18px monospace';
      c.fillText('WUPHF.COM HQ', cw / 2, ch * 0.82);
    },
  });
  b.addInteractable({
    id: 'office_ryan_closet',
    label: "Ryan's Closet Office",
    actionHint: 'Knock',
    object: rdLeaf,
    onInteract: (ic) => {
      ic.playSfx('knock');
      ic.openInspect({
        id: 'office_ryan_card',
        showTitle: 'THE ANNEX · BROOM CLOSET',
        title: "Ryan Howard's Office",
        quote: '“Welcome to WUPHF.com! Yes, the mop is load-bearing.”',
        description:
          'When Jim needed to put Ryan somewhere quiet, he moved a desk straight into the supply closet beside the Annex. It definitely has great ambiance.',
        accent: '#60a5fa',
      });
    },
  });

  // Toby's Desk (east window side) & Kelly's Pink Pop-Culture Desk (south wall)
  addWorkDesk(9.92, 4.65, -Math.PI / 2, { mugColor: 0x9ca3af, sidePanel: 'both' }); // Toby
  addWorkDesk(8.15, 6.45, Math.PI, { pinkAccent: true, mugColor: 0xf472b6, clutter: true, sidePanel: 'both' }); // Kelly
  b.addFramedArt({
    key: 'office_kelly_board',
    x: 8.15,
    y: 1.72,
    z: 7.22,
    w: 1.25,
    h: 0.72,
    rotationY: Math.PI,
    frameColor: 0xec4899,
    draw: (c, cw, ch) => {
      c.fillStyle = '#fdf2f8';
      c.fillRect(0, 0, cw, ch);
      const colors = ['#f472b6', '#c084fc', '#fb923c', '#38bdf8', '#fde047'];
      for (let i = 0; i < 6; i++) {
        c.fillStyle = colors[i % colors.length];
        c.fillRect(28 + (i % 3) * 158, 28 + Math.floor(i / 3) * 156, 134, 130);
        c.fillStyle = '#ffffff';
        c.font = 'bold 20px Arial, sans-serif';
        c.textAlign = 'center';
        c.fillText(['FASHION', 'GOSSIP', 'RYAN <3', 'MOVIES', 'SHOES', 'OMG!!'][i], 95 + (i % 3) * 158, 98 + Math.floor(i / 3) * 156);
      }
    },
  });

  b.group.add(b.models.spawnModel('potted_plant', { position: [10.2, 0, 6.66], scale: 0.96 }));
  addPaperBoxStack(6.62, 0, 6.66, 2, 0.14);

  // ════════════════════════════════════════════════════════════════
  // LIGHTING RIG — Crisp Documentary Office Photography + Mood Presets
  // ════════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xf3f7ff, 0x736b64, 1.18);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xfff5e4, 1.85);
  key.position.set(14, 11, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -13;
  key.shadow.camera.right = 13;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 42;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key);

  const rReception = b.addRectLight(-7.4, H - 0.12, 2.5, 4.0, 2.4, 0xf8fbff, 3.8, [-7.4, 0, 2.0]);
  const rBullpen = b.addRectLight(1.1, H - 0.12, 2.6, 5.4, 2.6, 0xf8fbff, 3.9, [1.1, 0, 2.6]);
  const rConf = b.addRectLight(-1.3, H - 0.12, -4.4, 4.2, 1.8, 0xf4f8ff, 3.5, [-1.3, 0, -4.4]);
  const rMichael = b.addRectLight(-8.2, H - 0.12, -4.4, 3.2, 1.8, 0xfff3de, 3.5, [-8.2, 0, -4.4]);
  const rKitchen = b.addRectLight(8.4, H - 0.12, -2.5, 3.2, 4.2, 0xf8fbff, 3.6, [8.4, 0, -2.5]);
  const rSouthWin = b.addRectLight(-1.4, 1.8, halfD - 0.35, 8.2, 1.4, 0xeef6ff, 2.7, [-1.4, 1.2, 0]);
  const rEastWin = b.addRectLight(halfW - 0.35, 1.8, 0.2, 8.0, 1.4, 0xeef6ff, 2.4, [0, 1.2, 0.2]);

  b.addPointLight(-7.8, 2.55, 2.2, 0xfff2dc, 4.8, 10);
  b.addPointLight(-8.0, 2.45, 5.9, 0xfff5e6, 4.2, 9);
  b.addPointLight(-0.2, 2.65, 1.8, 0xf5f9ff, 5.2, 12);
  b.addPointLight(1.6, 2.6, 5.2, 0xfff5e6, 4.2, 10);
  b.addPointLight(-8.2, 2.35, -4.3, 0xffe4b8, 4.8, 10);
  const neonLight = b.addPointLight(-8.65, 2.0, -6.5, 0xff4fa3, 3.2, 5.5);
  b.addPointLight(-1.3, 2.65, -4.4, 0xeef6ff, 4.8, 11);
  b.addPointLight(4.0, 2.55, -4.6, 0xf7fbff, 4.2, 9);
  b.addPointLight(8.4, 2.6, -4.6, 0xf7fbff, 4.8, 10);
  b.addPointLight(8.4, 2.6, 0.1, 0xf7fbff, 4.5, 9);
  b.addPointLight(8.4, 2.55, 4.9, 0xfff3de, 4.2, 9);

  // Subtle volumetric sunlight shafts from South & East windows
  b.addVolumetricShaft(-1.9, 1.45, 5.65, 3.2, 3.6, -0.82, 0, 0, 0xffe9c2, 0.055);
  b.addVolumetricShaft(3.2, 1.45, 5.65, 3.0, 3.6, -0.82, 0, 0, 0xffe9c2, 0.05);
  b.addVolumetricShaft(-7.8, 1.45, 5.65, 2.8, 3.4, -0.82, 0, 0, 0xffe9c2, 0.048);
  b.addVolumetricShaft(9.1, 1.45, -4.4, 3.2, 3.2, 0, 0, 0.85, 0xffe9c2, 0.05);

  b.addDustMotes(0.5, 1.8, 2.4, 10.5, 2.4, 6.2, 100, 0xffe9c2);
  b.addDustMotes(-8.2, 1.8, -4.2, 4.2, 2.2, 4.2, 50, 0xffdfb0);

  // ── Named Zones (accurate floorplan positions!) ──
  b.addZone('Reception', -10.9, -4.6, -1.2, 5.15);
  b.addZone('Accounting Nook', -10.9, -4.6, 5.15, 7.4);
  b.addZone('Main Bullpen', -4.6, 5.95, -1.2, 7.4);
  b.addZone('Utility Hall', 2.1, 5.95, -7.4, -1.2);
  b.addZone("Michael's Office", -10.9, -5.15, -7.4, -1.2);
  b.addZone('Conference Room', -5.15, 2.1, -7.4, -1.2);
  b.addZone('Break Room', 5.95, 10.9, -7.4, -2.1);
  b.addZone('Kitchen', 5.95, 10.9, -2.1, 2.15);
  b.addZone('The Annex', 5.95, 10.9, 2.15, 7.4);

  // ── Cinematic Tour Keyframes (all 7 iconic Stage 2 angles!) ──
  b.tourKeyframes.push(
    { position: { x: -9.15, y: 1.68, z: 3.95 }, lookAt: { x: -5.4, y: 1.25, z: 1.2 }, duration: 4.8, label: "Pam's Reception & Lobby" },
    { position: { x: -3.25, y: 1.62, z: 3.65 }, lookAt: { x: 0.4, y: 1.05, z: 1.6 }, duration: 4.6, label: 'Jim & Dwight · Stapler in Jell-O' },
    { position: { x: -6.85, y: 1.66, z: -2.2 }, lookAt: { x: -8.5, y: 1.22, z: -5.2 }, duration: 5.0, label: "Michael Scott's Corner Office" },
    { position: { x: -1.65, y: 1.66, z: -2.1 }, lookAt: { x: -4.25, y: 1.56, z: -2.65 }, duration: 4.8, label: 'Conference Room · Bouncing DVD TV' },
    { position: { x: -4.45, y: 1.65, z: 4.9 }, lookAt: { x: -7.1, y: 0.72, z: 6.15 }, duration: 4.5, label: "Accounting Nook · Kevin's Chili" },
    { position: { x: 7.45, y: 1.68, z: -3.05 }, lookAt: { x: 8.6, y: 1.15, z: -5.8 }, duration: 4.4, label: 'Break Room & Vending Machines' },
    { position: { x: 6.75, y: 1.68, z: 0.15 }, lookAt: { x: 9.2, y: 1.28, z: -1.55 }, duration: 4.2, label: 'Dunder Mifflin Kitchen' },
    { position: { x: 7.05, y: 1.66, z: 4.35 }, lookAt: { x: 9.65, y: 1.35, z: 4.45 }, duration: 4.2, label: "The Annex & Ryan's Closet" }
  );

  // ── Mood Adjuster ──
  const applyMood = (mood: LightingMood) => {
    const tex = mood === 'day' ? skyTexDay : mood === 'golden' ? skyTexGolden : skyTexNight;
    skyMat.map = tex;
    skyMat.needsUpdate = true;

    if (mood === 'day') {
      hemi.color.setHex(0xf3f7ff);
      hemi.groundColor.setHex(0x736b64);
      hemi.intensity = 1.22;
      key.color.setHex(0xfff5e4);
      key.intensity = 1.9;
      rReception.intensity = 3.9;
      rBullpen.intensity = 4.0;
      rConf.intensity = 3.6;
      rMichael.intensity = 3.6;
      rKitchen.intensity = 3.7;
      rSouthWin.color.setHex(0xeef6ff);
      rSouthWin.intensity = 2.8;
      rEastWin.color.setHex(0xeef6ff);
      rEastWin.intensity = 2.5;
      for (const m of trofferMats) m.emissiveIntensity = 1.24;
      for (const s of b.windowShafts) {
        const sm = s.material as THREE.MeshBasicMaterial;
        sm.color.setHex(0xffe9c2);
        sm.opacity = 0.055;
      }
      neonMat.emissiveIntensity = 1.55;
      neonLight.intensity = 2.6;
    } else if (mood === 'golden') {
      hemi.color.setHex(0xffe0b2);
      hemi.groundColor.setHex(0x5d4c40);
      hemi.intensity = 1.02;
      key.color.setHex(0xffb45c);
      key.intensity = 2.15;
      rReception.intensity = 3.2;
      rBullpen.intensity = 3.2;
      rConf.intensity = 3.0;
      rMichael.intensity = 3.4;
      rKitchen.intensity = 3.1;
      rSouthWin.color.setHex(0xffcb80);
      rSouthWin.intensity = 3.4;
      rEastWin.color.setHex(0xffcb80);
      rEastWin.intensity = 3.0;
      for (const m of trofferMats) m.emissiveIntensity = 1.06;
      for (const s of b.windowShafts) {
        const sm = s.material as THREE.MeshBasicMaterial;
        sm.color.setHex(0xffbb66);
        sm.opacity = 0.09;
      }
      neonMat.emissiveIntensity = 1.9;
      neonLight.intensity = 3.8;
    } else {
      hemi.color.setHex(0x8aa8d8);
      hemi.groundColor.setHex(0x3a3530);
      hemi.intensity = 0.72;
      key.color.setHex(0x8bb4f8);
      key.intensity = 0.65;
      rReception.intensity = 3.4;
      rBullpen.intensity = 3.6;
      rConf.intensity = 3.2;
      rMichael.intensity = 3.2;
      rKitchen.intensity = 3.2;
      rSouthWin.color.setHex(0x4f74b8);
      rSouthWin.intensity = 0.85;
      rEastWin.color.setHex(0x4f74b8);
      rEastWin.intensity = 0.75;
      for (const m of trofferMats) m.emissiveIntensity = 1.32;
      for (const s of b.windowShafts) {
        const sm = s.material as THREE.MeshBasicMaterial;
        sm.color.setHex(0x8bb4f8);
        sm.opacity = 0.016;
      }
      neonMat.emissiveIntensity = 2.4;
      neonLight.intensity = 5.0;
    }
  };
  applyMood(ctx.initialMood);

  // Corner-hit accent pulse placed cleanly in front of tvCart (-4.35, 1.66, -2.55)!
  const dvdFlashLight = b.addPointLight(tvCartX + 0.65, 1.68, tvCartZ - 0.12, 0x38bdf8, 0.0, 5);
  let cornerFlashTimer = 0;

  return {
    id: 'office',
    title: 'Dunder Mifflin Scranton',
    showBadge: 'THE OFFICE · SUITE 200',
    accent: '#3b82f6',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 0.95,
      saturation: 1.03,
      contrast: 1.04,
      tint: [1.0, 1.01, 1.02],
      vignette: 0.16,
      bloomStrength: 0.13,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0xd9dee3, golden: 0xc9b49c, night: 0x161c28 },
    fogDensity: 0.008,
    backgroundColor: { day: 0xb7d2ec, golden: 0xc27b52, night: 0x0b101b },
    envIntensity: { day: 0.88, golden: 0.82, night: 0.68 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);

      // Live bouncing DVD logo animation on Conference Room TV
      const hitCorner = dvdCtrl.update(dt);
      if (hitCorner) cornerFlashTimer = 1.2;
      if (cornerFlashTimer > 0) {
        cornerFlashTimer = Math.max(0, cornerFlashTimer - dt);
        dvdFlashLight.intensity = cornerFlashTimer * 3.5;
      } else {
        dvdFlashLight.intensity = 0;
      }

      // Gentle Newton's cradle end-ball clack on Michael's desk
      const swing = Math.sin(elapsed * 4.2);
      crBallNodes[0].position.x = -0.056 - Math.max(0, swing) * 0.042;
      crBallNodes[0].position.y = 0.068 + Math.max(0, swing) * 0.018;
      crBallNodes[4].position.x = 0.056 + Math.max(0, -swing) * 0.042;
      crBallNodes[4].position.y = 0.068 + Math.max(0, -swing) * 0.018;

      // Bobbing & spinning beacons over all 4 Easter eggs
      beaconStapler.position.y = 1.04 + Math.sin(elapsed * 2.5) * 0.045;
      beaconStapler.rotation.y = elapsed * 1.4;
      beaconDundie.position.y = 1.32 + Math.sin(elapsed * 2.3 + 1.0) * 0.045;
      beaconDundie.rotation.y = elapsed * 1.4 + 1.0;
      beaconChili.position.y = 0.78 + Math.sin(elapsed * 2.4 + 2.0) * 0.045;
      beaconChili.rotation.y = elapsed * 1.4 + 2.0;
      beaconDvd.position.y = 2.34 + Math.sin(elapsed * 2.6 + 3.0) * 0.045;
      beaconDvd.rotation.y = elapsed * 1.4 + 3.0;

      // Subtle Dwight bobblehead nod
      bobbleHead.rotation.x = Math.sin(elapsed * 3.6) * 0.09;
      bobbleHead.rotation.z = Math.cos(elapsed * 2.4) * 0.05;

      // Rising warm steam above Kevin's Famous Chili pot
      steamWisps.forEach((wisp, idx) => {
        const cycle = (elapsed * 0.55 + idx * 0.25) % 1;
        wisp.position.y = 0.38 + cycle * 0.58;
        wisp.position.x = chiliX + Math.sin(elapsed * 1.6 + idx * 1.4) * 0.06;
        const sc = 0.65 + cycle * 1.1;
        wisp.scale.setScalar(sc);
      });

      // Paper-ball throw arc into Michael's Office basketball hoop rim (-10.524, 1.76, -2.55)
      if (shotProgress >= 0) {
        shotProgress += dt * 1.45;
        if (shotProgress <= 1) {
          const t = shotProgress;
          const px = t < 0.78 ? -8.45 + (-10.524 - -8.45) * (t / 0.78) : -10.524;
          const arcY =
            t < 0.78
              ? 1.35 + Math.sin((t / 0.78) * Math.PI) * 1.12 + 0.41 * (t / 0.78)
              : 1.76 - ((t - 0.78) / 0.22) * 1.54;
          flyingBall.position.set(px, arcY, -2.55);
          flyingBall.rotation.x = elapsed * 11;
          flyingBall.rotation.z = elapsed * 8;
        } else {
          shotProgress = -1;
          flyingBall.visible = false;
        }
      }
    },
    dispose() {
      dvdCtrl.texture.dispose();
    },
  };
}
