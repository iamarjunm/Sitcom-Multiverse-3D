import * as THREE from 'three';
import type { BuiltSet, InteractableContext, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeBrickMat,
  makeConcreteMat,
  makeEmissiveMat,
  makeFabricMat,
  makeGlassMat,
  makeMetalMat,
  makePlasterMat,
  makeTileMat,
  makeWoodMat,
} from '@/engine/core/materials';
import { createSignTexture, getRugTexture, getSkylineTexture } from '@/engine/core/pbrTextures';

function tintByMaterial(root: THREE.Object3D, matchSubstring: string, hex: number): void {
  const key = matchSubstring.toLowerCase();
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      const matName = (child.material.name || '').toLowerCase();
      const meshName = (child.name || '').toLowerCase();
      if (matName.includes(key) || meshName.includes(key)) {
        const mat = child.material.clone();
        mat.color.setHex(hex);
        child.material = mat;
      }
    }
  });
}

function textureByMaterial(root: THREE.Object3D, matchSubstring: string, tex: THREE.CanvasTexture, roughness = 0.88): void {
  const key = matchSubstring.toLowerCase();
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      const matName = (child.material.name || '').toLowerCase();
      const meshName = (child.name || '').toLowerCase();
      if (matName.includes(key) || meshName.includes(key)) {
        const mat = child.material.clone();
        mat.color.setHex(0xffffff);
        mat.map = tex;
        mat.roughness = roughness;
        mat.needsUpdate = true;
        child.material = mat;
      }
    }
  });
}

function getBedTopY(bed: THREE.Object3D, fallback = 0.56): number {
  bed.updateMatrixWorld(true);
  const box = new THREE.Box3();
  bed.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mName = ((child.material as THREE.Material | undefined)?.name || '').toLowerCase();
      const cName = (child.name || '').toLowerCase();
      if (mName.includes('duvet') || mName.includes('mattress') || mName.includes('sheet') || cName.includes('duvet')) {
        box.expandByObject(child);
      }
    }
  });
  return box.isEmpty() ? fallback : box.max.y;
}

/** Anti-flickering painted interior drywall/tile lining flush against structural walls */
function addWallLining(
  b: SetBuilder,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  yBot: number,
  yTop: number,
  mat: THREE.Material,
  baseboardHex?: number
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.max(0.05, Math.hypot(dx, dz));
  const h = yTop - yBot;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const angle = Math.atan2(dz, dx);
  const m = mat as THREE.Material & {
    polygonOffset?: boolean;
    polygonOffsetFactor?: number;
    polygonOffsetUnits?: number;
  };
  m.polygonOffset = true;
  m.polygonOffsetFactor = -1;
  m.polygonOffsetUnits = -2;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.032), mat);
  panel.position.set(cx, yBot + h / 2, cz);
  panel.rotation.y = -angle;
  panel.castShadow = false;
  panel.receiveShadow = true;
  b.group.add(panel);

  if (baseboardHex !== undefined && yBot <= 0.05) {
    const bb = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.01, 0.13, 0.048),
      new THREE.MeshStandardMaterial({ color: baseboardHex, roughness: 0.56, metalness: 0.03 })
    );
    bb.position.set(cx, yBot + 0.065, cz);
    bb.rotation.y = -angle;
    bb.receiveShadow = true;
    b.group.add(bb);
  }
}

function makeHangingPendant(
  parent: THREE.Group,
  x: number,
  ceilingY: number,
  dropY: number,
  z: number,
  shadeColor: number,
  bulbMat: THREE.MeshStandardMaterial
): THREE.Group {
  const grp = new THREE.Group();
  const blackMetal = makeMetalMat(0x1f2329, 0.38, 0.84);
  const cordLen = Math.max(0.2, ceilingY - dropY);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.04, 12), blackMetal);
  canopy.position.set(x, ceilingY - 0.02, z);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, cordLen, 6), blackMetal);
  cord.position.set(x, dropY + cordLen / 2, z);
  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.24, 0.18, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: shadeColor, roughness: 0.36, metalness: 0.65, side: THREE.DoubleSide })
  );
  dome.position.set(x, dropY + 0.09, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), bulbMat);
  bulb.position.set(x, dropY + 0.01, z);
  grp.add(canopy, cord, dome, bulb);
  parent.add(grp);
  return grp;
}

function makeIndustrialWindow(
  b: SetBuilder,
  x: number,
  yBot: number,
  yTop: number,
  z: number,
  w: number,
  cols: number,
  rows: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  rotY = 0,
  curtains = false
): void {
  const h = yTop - yBot;
  const cy = (yBot + yTop) / 2;
  const grp = new THREE.Group();
  grp.position.set(x, cy, z);
  grp.rotation.y = rotY;

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
  grp.add(glass);

  const mkBar = (bw: number, bh: number, bd: number, bx: number, by: number, bz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frameMat);
    m.position.set(bx, by, bz);
    grp.add(m);
  };
  mkBar(w + 0.12, 0.09, 0.24, 0, -h / 2 + 0.045, 0);
  mkBar(w + 0.12, 0.09, 0.24, 0, h / 2 - 0.045, 0);
  mkBar(0.09, h, 0.24, -w / 2, 0, 0);
  mkBar(0.09, h, 0.24, w / 2, 0, 0);
  mkBar(w + 0.24, 0.06, 0.36, 0, -h / 2 + 0.02, 0.07);

  for (let c = 1; c < cols; c++) {
    mkBar(0.04, h, 0.075, -w / 2 + (w * c) / cols, 0, 0);
  }
  for (let r = 1; r < rows; r++) {
    mkBar(w, 0.04, 0.075, 0, -h / 2 + (h * r) / rows, 0);
  }

  // Sheer warm cream-tan factory window curtains matching real Stage 14 photo!
  if (curtains) {
    const drapeMat = new THREE.MeshStandardMaterial({
      color: 0xe6dac4,
      transparent: true,
      opacity: 0.56,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.46, h + 0.25, 0.05), drapeMat);
      drape.position.set(side * (w / 2 - 0.12), -0.05, 0.2);
      grp.add(drape);
    }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, w + 0.4, 10), frameMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, h / 2 + 0.1, 0.2);
    grp.add(rod);
  }

  b.group.add(grp);
}

/**
 * EXACT 1:1 Stage 14 New Girl Loft 4D Replica (837 Traction Ave, LA Arts District)
 * Verified against user's uploaded floorplan AND Architectural Digest / Emily Henderson photos!
 */
export function buildNewGirlSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);

  const minX = -11.6;
  const maxX = 10.2;
  const minZ = -7.5;
  const maxZ = 9.6; // Expanded so Schmidt's Suite is a spacious 5.6m x 6.1m (exact AD photo scale!)
  const W = maxX - minX;
  const D = maxZ - minZ;
  const CX = (minX + maxX) / 2;
  const CZ = (minZ + maxZ) / 2;
  const H = 4.35;

  // Photo-matched PBR Materials
  const oakFloorMat = makeWoodMat('oak', 8, 6, 0.72, 0.04);
  const concreteFloorMat = makeConcreteMat(false, 2.5, 2);
  const concreteColMat = makeConcreteMat(false, 2, 3);
  const darkTimberCeilMat = makeWoodMat('dark', 6, 5, 0.82, 0.02);
  const redBrickMat = makeBrickMat('red', 5, 3);
  const redBrickShortMat = makeBrickMat('red', 2.2, 2.6);
  const loftTaupeMat = makePlasterMat('#c9b8a1', 4, 2, 0.9);
  const steelMat = makeMetalMat(0x282c32, 0.46, 0.74);
  const brushedSteelMat = makeMetalMat(0xbfc6cd, 0.24, 0.9);
  const hvacMat = makeMetalMat(0x969da5, 0.38, 0.78);
  const brassMat = makeMetalMat(0xd4a953, 0.24, 0.9);
  const chromeMat = makeMetalMat(0xd4d9df, 0.18, 0.94);
  const walnutMat = makeWoodMat('walnut', 2, 1.5, 0.56, 0.08);
  const honeyWoodCabMat = makeWoodMat('oak', 2, 1.5, 0.56, 0.1);
  honeyWoodCabMat.color.setHex(0xb06e3a); // Warm honey/cherry cabinets from AD photo!
  const honeyPanelMat = makeWoodMat('oak', 1, 1, 0.62, 0.06);
  honeyPanelMat.color.setHex(0x8e562a);
  const rafterWoodMat = makeWoodMat('dark', 4, 1, 0.78, 0.03);
  const darkWoodMat = makeWoodMat('dark', 2, 1.5, 0.62, 0.08);
  const butcherBlockMat = makeWoodMat('oak', 1.8, 1.0, 0.58, 0.08);

  // CRITICAL PHOTO FIX: Kitchen walls are DEEP DARK SLATE-BLUE (#1e3a4c)!
  const kitchenNavyWallMat = makePlasterMat('#1e3a4c', 3, 2, 0.86);
  const slidingBlueHex = 0x3c566b;
  const jessWallMat = makePlasterMat('#1d838e', 2, 2, 0.86);
  const nickWallMat = makePlasterMat('#c9a64d', 2.5, 2, 0.9); // Authentic mustard/ochre drywall (step_30!)
  const schmidtWallMat = makePlasterMat('#ebe7de', 2, 2, 0.86);
  const winstonMustardMat = makePlasterMat('#c29336', 2, 2, 0.88);
  const winstonOliveMat = makePlasterMat('#435435', 2, 2, 0.88);
  // Authentic cream/tan square ceramic wall tile with scattered dark teal-blue accent tiles (step_57 & step_61!)
  const bathWallTex = createSignTexture('ng_bath_cream_teal_v5', 512, 512, (cctx, cw, ch) => {
    cctx.fillStyle = '#c9be9e';
    cctx.fillRect(0, 0, cw, ch);
    const step = 64;
    const accents = new Set(['1,2', '4,1', '6,3', '2,5', '5,6', '0,4', '7,0']);
    for (let r = 0; r < ch / step; r++) {
      for (let c = 0; c < cw / step; c++) {
        cctx.fillStyle = accents.has(`${r},${c}`) ? '#3c6e78' : ((r + c) % 2 === 0 ? '#e3d8b8' : '#d8cca9');
        cctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      }
    }
  });
  bathWallTex.wrapS = THREE.RepeatWrapping;
  bathWallTex.wrapT = THREE.RepeatWrapping;
  bathWallTex.repeat.set(3, 1.5);
  const bathTileWallMat = new THREE.MeshStandardMaterial({ map: bathWallTex, roughness: 0.34, metalness: 0.04 });
  const bathFloorTex = createSignTexture('ng_bath_hex_v5', 512, 512, (cctx, cw, ch) => {
    cctx.fillStyle = '#bfb396';
    cctx.fillRect(0, 0, cw, ch);
    const step = 64;
    for (let r = 0; r < ch / step; r++) {
      for (let c = 0; c < cw / step; c++) {
        cctx.fillStyle = (r + c) % 2 === 0 ? '#d8ccb0' : '#cabda0';
        cctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      }
    }
  });
  bathFloorTex.wrapS = THREE.RepeatWrapping;
  bathFloorTex.wrapT = THREE.RepeatWrapping;
  bathFloorTex.repeat.set(3, 3);
  const bathFloorMat = new THREE.MeshStandardMaterial({ map: bathFloorTex, roughness: 0.44, metalness: 0.04 });
  const windowGlassMat = makeGlassMat(0xdceeff, 0.16);
  const warmBulbMat = makeEmissiveMat(0xffd796, 1.25);
  const fairyBulbMat = makeEmissiveMat(0xffe0a3, 1.2);
  const pendantAmberMat = makeEmissiveMat(0xffcc80, 1.25);

  // ── FLOOR, ANTI-BLINK INLAYS & RICH DARK-TIMBER WAREHOUSE CEILING ──
  b.addFloor(W, D, CX, 0, CZ, oakFloorMat, false);
  b.addFloorInlay(4.85, 5.15, -9.05, 0.02, -4.8, bathFloorMat, 0.018);
  const entryRugTex = getRugTexture('ng_entry_rug_v4', '#dfd6c4', '#b89f7d', '#5c4b3b');
  b.addFloorInlay(2.3, 3.0, 1.55, 0.018, 0.85, new THREE.MeshStandardMaterial({ map: entryRugTex, roughness: 0.94 }), 0.016);
  b.addFloorInlay(3.4, 2.8, 2.1, 0.016, 4.2, concreteFloorMat, 0.016);

  // Dark-stained exposed timber warehouse ceiling + heavy horizontal rafters (exact Stage 14 photo!)
  b.addCeiling(W, D, CX, H, CZ, darkTimberCeilMat);
  for (let jz = -6.8; jz <= 7.8; jz += 1.45) {
    b.addBox(W - 0.4, 0.18, 0.12, CX, H - 0.09, jz, rafterWoodMat, { castShadow: false });
  }
  for (const bz of [-4.4, -0.5, 3.2]) {
    b.addBox(W - 0.4, 0.34, 0.24, CX, H - 0.26, bz, rafterWoodMat, { castShadow: false });
  }
  const addDuct = (x1: number, z1: number, x2: number, z2: number, y: number, r: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const duct = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), hvacMat);
    duct.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    duct.rotation.x = Math.PI / 2;
    duct.rotation.z = -Math.atan2(dx, dz);
    b.group.add(duct);
  };
  addDuct(2.4, -7.2, 2.4, 2.6, 3.85, 0.22);
  addDuct(7.4, -7.2, 7.4, 3.2, 3.85, 0.2);

  // ═══════════════════════════════════════════════════════════════
  // PERIMETER WALLS, RED BRICK & CURTAINED FACTORY WINDOWS
  // ═══════════════════════════════════════════════════════════════
  // North exterior brick wall (z = -7.5)
  b.addWall(-11.6, -7.5, -5.2, -7.5, H, 0.28, redBrickShortMat, { addBaseboard: true, baseboardColor: 0x3b2c22 });
  b.addWall(-5.2, -7.5, -1.2, -7.5, 1.15, 0.28, redBrickShortMat, { addBaseboard: true });
  b.addWall(-5.2, -7.5, -1.2, -7.5, 0.7, 0.28, redBrickShortMat, { baseY: 3.65, collide: false });
  makeIndustrialWindow(b, -3.2, 1.15, 3.65, -7.5, 4.0, 4, 4, steelMat, windowGlassMat, 0, true);
  b.addWall(-1.2, -7.5, 0.6, -7.5, H, 0.28, redBrickShortMat, { addBaseboard: true });

  // Main Open Loft North windows + sheer cream curtains (exact photo!)
  b.addWall(0.6, -7.5, 9.6, -7.5, 0.85, 0.28, redBrickMat, { addBaseboard: true, baseboardColor: 0x3b2c22 });
  b.addWall(0.6, -7.5, 9.6, -7.5, 0.5, 0.28, redBrickMat, { baseY: 3.85, collide: false });
  b.addWall(4.6, -7.5, 5.4, -7.5, 3.0, 0.28, redBrickShortMat, { baseY: 0.85 });
  makeIndustrialWindow(b, 2.6, 0.85, 3.85, -7.5, 4.0, 5, 5, steelMat, windowGlassMat, 0, true);
  makeIndustrialWindow(b, 7.5, 0.85, 3.85, -7.5, 4.2, 5, 5, steelMat, windowGlassMat, 0, true);
  b.addWall(9.6, -7.5, 10.2, -7.5, H, 0.28, redBrickShortMat, { addBaseboard: true });

  // East exterior brick wall (x = 10.2): Balcony French Doors + Dining/Kitchen windows!
  b.addWall(10.2, -7.5, 10.2, -6.2, H, 0.28, redBrickShortMat, { addBaseboard: true });
  b.addWall(10.2, -6.2, 10.2, -2.4, 0.9, 0.28, redBrickMat, { addBaseboard: true });
  b.addWall(10.2, -6.2, 10.2, -2.4, 0.55, 0.28, redBrickMat, { baseY: 3.8, collide: false });
  makeIndustrialWindow(b, 10.2, 0.9, 3.8, -4.3, 3.8, 4, 4, steelMat, windowGlassMat, Math.PI / 2, true);
  // Double black-framed French balcony doors (x = 10.2, z: -2.0..-0.2) matching real photo!
  b.addWall(10.2, -2.4, 10.2, -2.0, H, 0.28, redBrickShortMat);
  b.addWall(10.2, -2.0, 10.2, -0.2, 0.55, 0.28, redBrickShortMat, { baseY: 3.8, collide: false });
  makeIndustrialWindow(b, 10.2, 0.02, 3.8, -1.1, 1.8, 2, 5, steelMat, windowGlassMat, Math.PI / 2, false);
  b.addCollider(10.0, 10.4, -2.0, -0.2, 0, 3.8, 'balcony_doors');
  // Kitchen East window
  b.addWall(10.2, -0.2, 10.2, 0.4, H, 0.28, redBrickShortMat);
  b.addWall(10.2, 0.4, 10.2, 2.4, 0.9, 0.28, redBrickMat);
  b.addWall(10.2, 0.4, 10.2, 2.4, 0.55, 0.28, redBrickMat, { baseY: 3.8, collide: false });
  makeIndustrialWindow(b, 10.2, 0.9, 3.8, 1.4, 2.0, 2, 4, steelMat, windowGlassMat, Math.PI / 2, false);
  // Schmidt's wide East brick wall (x = 10.2, z: 2.4..9.6) with real factory window!
  b.addWall(10.2, 2.4, 10.2, 5.0, H, 0.28, redBrickShortMat, { addBaseboard: true });
  b.addWall(10.2, 5.0, 10.2, 7.8, 0.95, 0.28, redBrickShortMat, { addBaseboard: true });
  b.addWall(10.2, 5.0, 10.2, 7.8, 0.6, 0.28, redBrickShortMat, { baseY: 3.75, collide: false });
  makeIndustrialWindow(b, 10.2, 0.95, 3.75, 6.4, 2.8, 3, 4, steelMat, windowGlassMat, Math.PI / 2, true);
  b.addWall(10.2, 7.8, 10.2, 9.6, H, 0.28, redBrickShortMat, { addBaseboard: true });

  // Basketball hoop mounted high on East brick pier right beside double French doors (EXACT photo 1!)
  b.group.add(b.models.spawnModel('basketball_hoop', { position: [9.98, 2.55, -2.18], rotationY: -Math.PI / 2, scale: 0.72 }));

  // West exterior wall (x = -11.6)
  b.addWall(-11.6, -7.5, -11.6, 5.2, H, 0.28, redBrickMat, { addBaseboard: true, baseboardColor: 0x3b2c22 });

  // South stepped exterior perimeter (Winston -> Nick -> Entry 4D -> Schmidt brick wall!)
  b.addWall(-11.6, 5.2, -5.8, 5.2, H, 0.28, redBrickShortMat, { addBaseboard: true });
  b.addWall(-5.8, 5.2, -5.8, 5.4, H, 0.28, redBrickShortMat);
  b.addWall(-5.8, 5.4, 0.0, 5.4, H, 0.28, redBrickShortMat, { addBaseboard: true });
  b.addWall(0.0, 2.8, 0.0, 5.4, H, 0.28, loftTaupeMat, { addBaseboard: true });
  b.addWall(0.0, 2.8, 3.9, 2.8, H, 0.28, loftTaupeMat, { addBaseboard: true });
  b.addWall(3.9, -0.2, 3.9, 3.5, H, 0.28, loftTaupeMat, { addBaseboard: true });
  b.addDoorwayWall(3.9, 3.5, 10.2, 3.5, H, 0.24, loftTaupeMat, 0.8, 1.25, 2.35, { trimColor: 0x262a30, addBaseboard: true });
  // Schmidt's SPACIOUS Master Suite (x: 4.6..10.2, z: 3.5..9.6 — 5.6m x 6.1m!)
  b.addWall(4.6, 3.5, 4.6, 9.6, H, 0.26, loftTaupeMat, { addBaseboard: true });
  // South exposed red-brick headboard wall with TWO RECESSED CINDERBLOCK NICHES (EXACT AD photo step_10!)
  b.addWall(4.6, 9.6, 10.2, 9.6, H, 0.28, redBrickShortMat, { addBaseboard: true });
  const cinderMat = makeConcreteMat(false, 1.5, 2.5);
  cinderMat.color.setHex(0x8c8a80);
  for (const nx of [6.65, 8.15]) {
    // Deep recessed brick arch frame + grey cinderblock infill panel + photo perched on sill!
    b.addBox(1.02, 2.38, 0.14, nx, 2.32, 9.44, cinderMat, { castShadow: false });
    b.addBox(1.1, 0.08, 0.22, nx, 1.12, 9.4, redBrickShortMat, { castShadow: false });
    b.addBox(0.08, 2.46, 0.2, nx - 0.52, 2.32, 9.4, redBrickShortMat, { castShadow: false });
    b.addBox(0.08, 2.46, 0.2, nx + 0.52, 2.32, 9.4, redBrickShortMat, { castShadow: false });
    b.addBox(0.26, 0.22, 0.03, nx + 0.12, 1.27, 9.36, makeFabricMat(0xf4f1ea));
  }

  // Hazy LA Arts District skyline outside windows
  const skylineMat = new THREE.MeshBasicMaterial({ map: getSkylineTexture('la', ctx.initialMood) });
  const skyN = new THREE.Mesh(new THREE.PlaneGeometry(32, 10), skylineMat);
  skyN.position.set(0, 2.8, -10.8);
  const skyE = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), skylineMat);
  skyE.position.set(13.4, 2.8, -2.0);
  skyE.rotation.y = -Math.PI / 2;
  b.group.add(skyN, skyE);

  // Tall dark-brown round wooden structural column matching real Stage 14 photo!
  const woodCol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, H, 16), rafterWoodMat);
  woodCol.position.set(4.95, H / 2, -5.65);
  woodCol.castShadow = true;
  woodCol.receiveShadow = true;
  b.group.add(woodCol);
  b.addCollider(4.76, 5.14, -5.84, -5.46, 0, H, 'wood_col');
  // Concrete outer wall pilasters
  for (const [cx, cz] of [[0.0, -7.2], [5.0, -7.2], [9.9, -7.2]]) {
    b.addBox(0.56, H, 0.56, cx, H / 2, cz, concreteColMat, { collide: true, castShadow: true, receiveShadow: true });
  }

  // ═══════════════════════════════════════════════════════════════
  // ENTRY 4D: COBALT-BLUE DOUBLE FRENCH GLASS DOORS & SCIENCE WONDER POSTER
  // ═══════════════════════════════════════════════════════════════
  b.addPortalDoor({
    id: 'ng_exit_hub',
    target: 'hub',
    label: 'Cobalt-Blue Door 4D — Exit to Stage 99',
    x: 2.1,
    z: 2.66,
    rotationY: Math.PI,
    width: 1.48,
    height: 2.42,
    doorColor: 0x2558a8, // Exact iconic cobalt-blue from Emily Henderson photo!
    accentColor: 0x60a5fa,
    plaqueText: 'LOFT 4D · EXIT',
    plaqueSub: 'RETURN TO STAGE 99',
  });
  // Polaroid photo collage flanking blue door 4D
  b.addFramedArt({
    key: 'ng_polaroids_4d',
    x: 1.0,
    y: 1.62,
    z: 2.64,
    w: 0.62,
    h: 0.82,
    rotationY: Math.PI,
    frameColor: 0x262626,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#c9b8a1';
      cctx.fillRect(0, 0, cw, ch);
      const colors = ['#f4a261', '#2a9d8f', '#e76f51', '#457b9d', '#e9c46a', '#b53f5e'];
      for (let i = 0; i < 6; i++) {
        const px = 28 + (i % 2) * 180;
        const py = 26 + Math.floor(i / 2) * 150;
        cctx.fillStyle = '#ffffff';
        cctx.fillRect(px, py, 128, 134);
        cctx.fillStyle = colors[i];
        cctx.fillRect(px + 10, py + 10, 108, 92);
      }
    },
  });
  const evictionArt = b.addFramedArt({
    key: 'ng_eviction_v4',
    x: 3.16,
    y: 1.66,
    z: 2.64,
    w: 0.42,
    h: 0.56,
    rotationY: Math.PI,
    frameColor: 0x262626,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#fef3c7';
      cctx.fillRect(0, 0, cw, ch);
      cctx.fillStyle = '#b91c1c';
      cctx.font = 'bold 42px Arial, sans-serif';
      cctx.textAlign = 'center';
      cctx.fillText('EVICTION', cw / 2, 72);
      cctx.fillStyle = '#1f2937';
      cctx.font = 'bold 26px "Courier New", monospace';
      cctx.fillText('ENGRAM', cw / 2, 162);
      cctx.fillText('PATTERSKY', cw / 2, 200);
    },
  });
  b.addInteractable({
    id: 'ng_eviction_note',
    label: 'Notice of Eviction',
    actionHint: 'Read Prank Flyer',
    object: evictionArt,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.openInspect({
        id: 'ng_eviction',
        showTitle: 'New Girl · Entry 4D',
        title: 'Engram Pattersky — Eviction Notice',
        quote: '“It’s an anagram for ‘Prank Sinatra’!”',
        description: 'Winston Bishop’s legendary fake landlord eviction notice signed by the mysterious Engram Pattersky.',
        accent: '#f59e0b',
      });
    },
  });

  // Prominent Vintage Red "SCIENCE WONDER STORIES" Poster on Entry/Kitchen corner wall (exact photo 1!)
  b.addFramedArt({
    key: 'ng_science_wonder',
    x: 3.74,
    y: 2.02,
    z: 1.25,
    w: 0.72,
    h: 1.05,
    rotationY: -Math.PI / 2,
    frameColor: 0x1a1a1a,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#a4161a';
      cctx.fillRect(0, 0, cw, ch);
      cctx.fillStyle = '#fde68a';
      cctx.font = 'bold 28px Georgia, serif';
      cctx.textAlign = 'center';
      cctx.fillText('SCIENCE', cw / 2, 54);
      cctx.fillStyle = '#f8f9fa';
      cctx.font = 'bold 58px Impact, sans-serif';
      cctx.fillText('WONDER', cw / 2, 124);
      cctx.fillStyle = '#fca311';
      cctx.font = 'bold 30px Georgia, serif';
      cctx.fillText('STORIES', cw / 2, 168);
      cctx.fillStyle = '#1d3557';
      cctx.beginPath();
      cctx.arc(cw / 2, 275, 86, 0, Math.PI * 2);
      cctx.fill();
      cctx.fillStyle = '#e5383b';
      cctx.fillRect(cw / 2 - 22, 210, 44, 120);
    },
  });
  // Drop-zone wood table w/ red bowl + Carved Red Wooden Lattice Shelf right beside Science Wonder poster!
  b.addBox(0.84, 0.74, 0.46, 3.35, 0.37, 1.35, walnutMat, { collide: true });
  const redBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.09, 14), makeFabricMat(0xc92a2a));
  redBowl.position.set(3.35, 0.785, 1.35);
  b.group.add(redBowl);
  b.addBox(0.76, 1.48, 0.32, 3.45, 0.74, 0.05, makeFabricMat(0xb53c2e), { collide: true });
  b.spawnSolidModel('armchair', { position: [3.2, 0, 2.22], rotationY: -Math.PI * 0.7, scale: 0.78, tint: 0xb53c2e, tintOnlyLight: true });

  // ═══════════════════════════════════════════════════════════════
  // LIVING ROOM: COGNAC L-SECTIONAL, HONEY-WOOD CUBBIES & COFFEE TABLE
  // ═══════════════════════════════════════════════════════════════
  const creamRugTex = getRugTexture('ng_cream_rug_v4', '#dfd6c4', '#cbbda4', '#b5a489');
  b.addFloorInlay(4.2, 4.5, 3.05, 0.02, -4.15, new THREE.MeshStandardMaterial({ map: creamRugTex, roughness: 0.94 }), 0.018);

  const sofaSouth = b.spawnSolidModel('tufted_sofa', { position: [3.25, 0, -2.05], rotationY: Math.PI }, { id: 'sofa_south' });
  tintByMaterial(sofaSouth, 'upholstery', 0x7a3f1f);
  tintByMaterial(sofaSouth, 'pillow', 0xd96b38);
  const sofaEast = b.spawnSolidModel('tufted_sofa', { position: [4.55, 0, -3.7], rotationY: -Math.PI / 2 }, { id: 'sofa_east' });
  tintByMaterial(sofaEast, 'upholstery', 0x7a3f1f);
  tintByMaterial(sofaEast, 'pillow', 0xe29a4b);

  // Open-backed honey-wood cubby shelf wrapping back of L-sectional (EXACT photo 1!)
  b.addBox(2.25, 0.74, 0.38, 3.3, 0.37, -1.32, honeyWoodCabMat, { collide: true, name: 'sofa_back_shelf' });
  b.addBox(0.38, 0.74, 2.15, 5.22, 0.37, -3.65, honeyWoodCabMat, { collide: true, name: 'sofa_east_shelf' });
  for (let i = 0; i < 4; i++) {
    b.addBox(0.34, 0.07, 0.26, 2.55 + i * 0.42, 0.16, -1.32, makeFabricMat([0x9b2226, 0x1d4ed8, 0xd97706, 0x15803d][i]));
  }
  const ironGrp = new THREE.Group();
  ironGrp.position.set(4.05, 0.74, -1.32);
  ironGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.22), chromeMat));
  const ironB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.17), makeFabricMat(0x2a6cb0));
  ironB.position.y = 0.045;
  ironGrp.add(ironB);
  b.group.add(ironGrp);

  const cookieBox = b.models.spawnModel('ng_cookie_box', { position: [2.75, 0.74, -1.32], rotationY: 0.35, scale: 1.15 });
  b.group.add(cookieBox);
  const cookieBeacon = b.addEggBeacon(2.75, 1.24, -1.32, 0xf59e0b);
  b.addInteractable({
    id: 'newgirl_cookie_egg',
    label: 'Gave Me Cookie, Got You Cookie!',
    actionHint: 'Inspect Cookie Box',
    object: cookieBox,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('newgirl_cookie', 'Cookie Box', 'New Girl');
      ic.openInspect({
        id: 'newgirl_cookie',
        showTitle: 'New Girl · Nick & Schmidt',
        title: '“Gave Me Cookie, Got You Cookie!”',
        quote: '“You gave me cookie, I got you cookie, man!”',
        description: 'The legendary oversized bakery cookie with red-and-white baker’s twine right on the honey-wood back-of-sofa shelving unit.',
        accent: '#f59e0b',
      });
    },
  });

  // Square honey-wood open-shelf coffee table (EXACT photo 1 — with green dish & yellow bowl!)
  b.addBox(1.06, 0.055, 0.96, 2.95, 0.42, -3.95, honeyWoodCabMat, { collide: true, name: 'coffee_table' });
  b.addBox(0.96, 0.03, 0.86, 2.95, 0.14, -3.95, honeyWoodCabMat);
  for (const lx of [2.48, 3.42]) {
    for (const lz of [-4.38, -3.52]) {
      b.addBox(0.06, 0.42, 0.06, lx, 0.21, lz, honeyWoodCabMat);
    }
  }
  const greenDish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.03, 14), makeFabricMat(0x528246));
  greenDish.position.set(3.25, 0.46, -3.82);
  const yellowBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.05, 14), makeFabricMat(0xe0a83a));
  yellowBowl.position.set(2.68, 0.47, -4.1);
  b.group.add(greenDish, yellowBowl);

  // True American ("Floor is Lava")
  const taCardTex = createSignTexture('ng_ta_card_v4', 256, 128, (cctx, cw, ch) => {
    cctx.fillStyle = '#1f2937';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = '#ef4444';
    cctx.lineWidth = 6;
    cctx.strokeRect(6, 6, cw - 12, ch - 12);
    cctx.fillStyle = '#f8fafc';
    cctx.font = 'bold 28px Georgia, serif';
    cctx.textAlign = 'center';
    cctx.fillText('TRUE AMERICAN', cw / 2, 48);
    cctx.fillStyle = '#fbbf24';
    cctx.font = 'bold 18px monospace';
    cctx.fillText('FLOOR IS LAVA', cw / 2, 94);
  });
  const taCard = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), new THREE.MeshStandardMaterial({ map: taCardTex, roughness: 0.6, side: THREE.DoubleSide }));
  taCard.position.set(2.92, 0.51, -3.72);
  taCard.rotation.x = -0.35;
  b.group.add(taCard);
  const taBeacon = b.addEggBeacon(2.95, 0.84, -3.95, 0xef4444);

  const lavaOverlayMat = new THREE.MeshBasicMaterial({ color: 0xd9381e, transparent: true, opacity: 0.0, depthWrite: false });
  const lavaOverlay = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 10.8), lavaOverlayMat);
  lavaOverlay.rotation.x = -Math.PI / 2;
  lavaOverlay.position.set(5.1, 0.026, -2.0);
  lavaOverlay.visible = false;
  b.group.add(lavaOverlay);

  const safeRingMat = makeEmissiveMat(0x10b981, 1.9);
  const safeRingsGroup = new THREE.Group();
  for (const [rx, rz, rad] of [[3.25, -2.05, 1.15], [4.55, -3.7, 1.15], [1.95, -6.25, 0.72], [2.95, -3.95, 0.85], [7.1, 0.95, 1.35], [7.45, -4.3, 1.35]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(rad * 0.88, rad, 24), safeRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(rx, 0.038, rz);
    safeRingsGroup.add(ring);
  }
  safeRingsGroup.visible = false;
  b.group.add(safeRingsGroup);

  let trueAmericanOn = false;
  b.addInteractable({
    id: 'newgirl_true_american',
    label: 'True American Rules',
    actionHint: 'Toggle Floor is Lava',
    object: taCard,
    maxDistance: 3.6,
    onInteract: (ic: InteractableContext) => {
      trueAmericanOn = !trueAmericanOn;
      lavaOverlay.visible = true;
      safeRingsGroup.visible = trueAmericanOn;
      ic.playSfx('clink');
      ic.collectEasterEgg('newgirl_trueamerican', 'True American Rules', 'New Girl');
      ic.showToast(
        trueAmericanOn ? 'TRUE AMERICAN: ON!' : 'True American: Paused',
        trueAmericanOn ? '“JFK! FDR! The floor is molten lava — jump on the furniture!”' : 'Safe to step off the furniture again.',
        3.2
      );
    },
  });

  // Tufted tan leather ottoman + low-slung lounge chair in NW living corner (EXACT photo 1!)
  const nwChair = b.spawnSolidModel('armchair', { position: [1.95, 0, -6.25], rotationY: Math.PI * 0.28 }, { id: 'nw_chair' });
  tintByMaterial(nwChair, 'armchair_fabric', 0xb68a4c);
  b.addBox(0.68, 0.42, 0.68, 2.52, 0.21, -5.58, makeFabricMat(0xb67b3c, 0xe8b878, 0.62), { collide: true });

  // West Living Wall (x = 0.0): 5-tier open black-steel industrial shelf + TV console + Turntable!
  b.addBox(0.42, 2.15, 0.04, 0.32, 1.075, -2.55, steelMat);
  b.addBox(0.42, 2.15, 0.04, 0.32, 1.075, -3.45, steelMat);
  for (const sy of [0.22, 0.68, 1.14, 1.6, 2.06]) {
    b.addBox(0.42, 0.03, 0.94, 0.32, sy, -3.0, walnutMat);
  }
  b.addCollider(0.1, 0.56, -3.5, -2.5, 0, 2.15, 'ind_shelf');

  b.addBox(0.46, 0.62, 1.65, 0.35, 0.31, -4.4, walnutMat, { collide: true });
  b.addBox(0.06, 0.72, 1.24, 0.35, 0.98, -4.4, steelMat, { collide: true });
  const tvScreenMat = new THREE.MeshStandardMaterial({ color: 0x162235, emissive: new THREE.Color(0x2d4c5c), emissiveIntensity: 0.45, roughness: 0.18 });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.64), tvScreenMat);
  tvScreen.position.set(0.39, 0.98, -4.4);
  tvScreen.rotation.y = Math.PI / 2;
  b.group.add(tvScreen);
  let tvOn = true;
  b.addInteractable({
    id: 'ng_tv',
    label: 'Loft 4D Television',
    actionHint: 'Toggle TV',
    object: tvScreen,
    maxDistance: 3.8,
    onInteract: (ic) => {
      tvOn = !tvOn;
      tvScreenMat.emissiveIntensity = tvOn ? 0.45 : 0.02;
      ic.playSfx('click');
      ic.showToast(tvOn ? 'TV On' : 'TV Off', tvOn ? 'Now playing: Dirty Dancing.' : 'TV switched off.', 2.2);
    },
  });

  // Spinning vintage vinyl turntable
  b.addBox(0.46, 0.62, 0.72, 0.35, 0.31, -5.85, walnutMat, { collide: true });
  const ttPlinth = b.addBox(0.38, 0.08, 0.48, 0.35, 0.66, -5.85, makeMetalMat(0x282624, 0.4, 0.4));
  const vinylPlatter = new THREE.Group();
  vinylPlatter.position.set(0.35, 0.708, -5.85);
  vinylPlatter.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 22), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.22 })),
    new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.013, 16), new THREE.MeshStandardMaterial({ color: 0xe07a5f, roughness: 0.5 }))
  );
  b.group.add(vinylPlatter);
  let vinylPlaying = true;
  b.addInteractable({
    id: 'newgirl_turntable',
    label: 'Vintage Vinyl Turntable',
    actionHint: 'Play / Pause LP',
    object: ttPlinth,
    maxDistance: 3.4,
    onInteract: (ic) => {
      vinylPlaying = !vinylPlaying;
      ic.playSfx('vinyl');
      ic.showToast(vinylPlaying ? 'Now Spinning' : 'Paused', vinylPlaying ? '“Hey girl, whatcha doin’?”' : 'Needle lifted.', 2.2);
    },
  });

  // Ceiling fan
  const fanGroup = new THREE.Group();
  fanGroup.position.set(3.1, 3.9, -4.0);
  const fanBlades = new THREE.Group();
  fanBlades.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), steelMat));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.7), walnutMat);
    blade.position.set(0, 0, 0.46);
    arm.add(blade);
    fanBlades.add(arm);
  }
  fanGroup.add(fanBlades);
  b.group.add(fanGroup);

  // ═══════════════════════════════════════════════════════════════
  // DINING ROOM (NORTH-EAST CORNER, EXACT PHOTO & FLOORPLAN!)
  // ═══════════════════════════════════════════════════════════════
  b.addBox(1.12, 0.065, 2.25, 7.45, 0.74, -4.3, butcherBlockMat, { collide: true, name: 'dining_table' });
  for (const lx of [6.98, 7.92]) {
    for (const lz of [-5.28, -3.32]) {
      b.addBox(0.08, 0.72, 0.08, lx, 0.36, lz, darkWoodMat);
    }
  }
  const diningChairs: Array<[number, number, number, number]> = [
    [6.66, -4.85, Math.PI / 2, 0x2a9d8f],
    [6.66, -3.75, Math.PI / 2, 0xd97706],
    [8.24, -4.85, -Math.PI / 2, 0xdc2626],
    [8.24, -3.75, -Math.PI / 2, 0x16a34a],
    [7.45, -5.75, 0, 0xd9ccb2], // Beige rolling captain's chair from photo!
    [7.45, -2.85, Math.PI, 0x2563eb],
  ];
  for (const [cx, cz, ry, tint] of diningChairs) {
    b.spawnSolidModel('dining_chair', { position: [cx, 0, cz], rotationY: ry, tint, tintOnlyLight: true });
  }
  makeHangingPendant(b.group, 7.45, H - 0.14, 2.38, -4.3, 0x3b424c, warmBulbMat);

  const neChair = b.spawnSolidModel('armchair', { position: [9.15, 0, -6.35], rotationY: -Math.PI * 0.72 }, { id: 'ne_recliner' });
  tintByMaterial(neChair, 'armchair_fabric', 0xe5e0d6);
  b.spawnSolidModel('floor_lamp', { position: [9.55, 0, -7.0], scale: 1.02 });
  b.addBox(0.46, 0.76, 1.85, 9.76, 0.38, -4.3, walnutMat, { collide: true });
  const midChair = b.spawnSolidModel('armchair', { position: [7.45, 0, -1.6], rotationY: Math.PI }, { id: 'mid_yellow_chair' });
  tintByMaterial(midChair, 'armchair_fabric', 0xe6c35c);

  // ═══════════════════════════════════════════════════════════════
  // KITCHEN: DARK SLATE-BLUE WALLS + HONEY WOOD CABINETS + STAINLESS ISLAND!
  // ═══════════════════════════════════════════════════════════════
  addWallLining(b, 4.06, -0.1, 4.06, 3.36, 0, H, kitchenNavyWallMat, 0x3b2c22);
  // Split navy wall lining around Schmidt's doorway (x: 8.315..9.565, y: 0..2.35) so opening is completely clear!
  addWallLining(b, 4.06, 3.36, 8.30, 3.36, 0, H, kitchenNavyWallMat, 0x3b2c22);
  addWallLining(b, 9.58, 3.36, 10.04, 3.36, 0, H, kitchenNavyWallMat, 0x3b2c22);
  addWallLining(b, 8.30, 3.36, 9.58, 3.36, 2.36, H, kitchenNavyWallMat);

  // West run (along x = 4.38): Brushed stainless-steel fridge + Gas stove + honey wood base cabinets
  const fridge = b.spawnSolidModel('retro_fridge', { position: [4.45, 0, 0.48], rotationY: Math.PI / 2 }, { id: 'ng_fridge' });
  tintByMaterial(fridge, 'enamel', 0xbec6ce); // Brushed stainless steel!
  b.addBox(0.7, 0.84, 0.72, 4.42, 0.42, 1.25, honeyWoodCabMat, { collide: true });
  b.addBox(0.74, 0.05, 0.76, 4.42, 0.865, 1.25, butcherBlockMat);
  b.spawnSolidModel('gas_stove', { position: [4.45, 0, 2.02], rotationY: Math.PI / 2 }, { id: 'ng_stove' });
  b.addBox(0.7, 0.84, 0.65, 4.42, 0.42, 2.75, honeyWoodCabMat, { collide: true });
  b.addBox(0.74, 0.05, 0.68, 4.42, 0.865, 2.75, butcherBlockMat);
  // Open wooden upper kitchen shelves stacked with plates & bowls (matching AD photo!)
  for (const sy of [1.58, 2.02]) {
    b.addBox(0.32, 0.04, 2.1, 4.24, sy, 1.85, honeyWoodCabMat);
    for (let i = 0; i < 4; i++) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.07, 12), makeFabricMat(i % 2 === 0 ? 0xf8f9fa : 0xe0a83a));
      bowl.position.set(4.24, sy + 0.055, 1.05 + i * 0.48);
      b.group.add(bowl);
    }
  }

  // South kitchen run: warm honey-wood Shaker cabinets + stainless farmhouse sink + upper shelves
  b.addBox(3.4, 0.84, 0.7, 6.45, 0.42, 2.98, honeyWoodCabMat, { collide: true });
  b.addBox(3.44, 0.05, 0.74, 6.45, 0.865, 2.98, butcherBlockMat);
  for (const kx of [5.25, 6.1, 6.95, 7.75]) {
    b.addBox(0.68, 0.62, 0.02, kx, 0.41, 2.62, honeyPanelMat);
    b.addBox(0.08, 0.024, 0.03, kx, 0.64, 2.6, brassMat);
  }
  b.addBox(0.66, 0.06, 0.48, 6.25, 0.895, 2.98, chromeMat);
  const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 10), chromeMat);
  faucet.position.set(6.25, 1.06, 3.16);
  b.group.add(faucet);

  // OPEN STAINLESS-STEEL INDUSTRIAL PREP ISLAND (EXACT AD photo!)
  b.addBox(2.35, 0.055, 0.98, 7.1, 0.895, 0.95, brushedSteelMat, { collide: true, name: 'kitchen_island' });
  b.addBox(2.2, 0.03, 0.84, 7.1, 0.24, 0.95, brushedSteelMat); // Lower steel wire shelf
  for (const lx of [6.02, 8.18]) {
    for (const lz of [0.54, 1.36]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 10), brushedSteelMat);
      leg.position.set(lx, 0.44, lz);
      b.group.add(leg);
    }
  }
  b.addCollider(5.92, 8.28, 0.46, 1.44, 0, 0.92, 'kitchen_island_legs');
  // 4 metal industrial barstools
  for (const [sx, sz, ry] of [
    [6.6, 0.14, 0],
    [7.6, 0.14, 0],
    [6.6, 1.76, Math.PI],
    [7.6, 1.76, Math.PI],
  ]) {
    b.spawnSolidModel('barstool', { position: [sx, 0, sz], rotationY: ry });
  }
  // 2 iconic industrial glass/metal dome pendants over island
  makeHangingPendant(b.group, 6.5, H - 0.14, 2.38, 0.95, 0x9c7b5c, pendantAmberMat);
  makeHangingPendant(b.group, 7.7, H - 0.14, 2.38, 0.95, 0x9c7b5c, pendantAmberMat);

  // BLENDER HERO PROP #1: The Glass Douchebag Jar prominently on the stainless-steel island!
  const douchebagJar = b.models.spawnModel('ng_douchebag_jar', { position: [6.28, 0.922, 0.95], rotationY: -0.45, scale: 1.25 });
  b.group.add(douchebagJar);
  const jarBeacon = b.addEggBeacon(6.28, 1.48, 0.95, 0x10b981);
  const schmidtQuotes = [
    '“Jar! You just called my artisanal kimono a bathrobe!”',
    '“Youths! Put a dollar in the jar — immediately!”',
    '“Chut-a-ney. That is literally five dollars worth of bad pronunciation.”',
    '“You have the towel ethics of a feral raccoon. JAR.”',
  ];
  let jarCount = 0;
  b.addInteractable({
    id: 'newgirl_douchebag_jar',
    label: 'The Douchebag Jar',
    actionHint: 'Drop $1 in Jar',
    object: douchebagJar,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('coin');
      jarCount = ic.incrementMiniScore('Douchebag Jar $', 1);
      ic.collectEasterEgg('newgirl_jar', 'The Douchebag Jar', 'New Girl');
      ic.showToast(`Douchebag Jar: $${jarCount}`, schmidtQuotes[(jarCount - 1) % schmidtQuotes.length], 3.0);
      if (jarCount === 1) {
        ic.openInspect({
          id: 'newgirl_jar',
          showTitle: 'New Girl · Loft 4D Kitchen',
          title: 'The Glass Douchebag Jar',
          quote: '“You broke the law of the loft. Pay the jar.”',
          description: 'Custom-crafted in Blender with bail wire, crumpled dollar bills, coins, pink sticky note, and masking-tape label.',
          accent: '#10b981',
        });
      }
    },
  });

  const annoyanceBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.09, 14), makeFabricMat(0xf4a261));
  annoyanceBowl.position.set(7.85, 0.97, 0.95);
  b.group.add(annoyanceBowl);
  b.addInteractable({
    id: 'ng_annoyance_bowl',
    label: "Jess's Annoyance Bowl",
    actionHint: 'Pull Note',
    object: annoyanceBowl,
    maxDistance: 3.2,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.showToast("Jess's Annoyance Bowl", '“Note #14: Who keeps using my polka-dot mug without rinsing it?!”', 2.8);
    },
  });

  b.addBox(0.46, 0.84, 1.9, 9.76, 0.42, 0.65, walnutMat, { collide: true });
  b.spawnSolidModel('potted_plant', { position: [9.55, 0, -1.65], scale: 1.05 });

  // ═══════════════════════════════════════════════════════════════
  // SCHMIDT'S SPACIOUS MASTER SUITE (5.6m x 6.1m — EXACT AD PHOTO!)
  // ═══════════════════════════════════════════════════════════════
  addWallLining(b, 4.74, 3.64, 4.74, 9.44, 0, H, schmidtWallMat, 0x262a30);
  addWallLining(b, 4.74, 3.64, 8.28, 3.64, 0, H, schmidtWallMat, 0x262a30);
  b.addSwingingDoor({
    id: 'ng_schmidt_door',
    label: "Schmidt's Bedroom Door",
    x: 8.94,
    z: 3.5,
    rotationY: 0,
    width: 1.25,
    height: 2.35,
    color: 0xb08456,
    openAngle: Math.PI * 0.48,
    startOpen: true,
  });
  // Large deep navy/teal shag rug (4.4m x 3.8m)
  b.addFloorInlay(4.4, 3.8, 7.4, 0.02, 7.25, new THREE.MeshStandardMaterial({ map: getRugTexture('ng_schm_navy_v5', '#153445', '#1c4459', '#0e2532'), roughness: 0.96 }), 0.016);
  // Queen platform bed w/ horizontal tan/taupe striped duvet + milk crates underneath!
  const schmStripeTex = createSignTexture('ng_schmidt_stripes_v5', 512, 512, (cctx, cw, ch) => {
    const cols = ['#b8a088', '#d8cab8', '#8d745c', '#e6dcd0'];
    for (let y = 0; y < ch; y += 64) {
      cctx.fillStyle = cols[(y / 64) % cols.length];
      cctx.fillRect(0, y, cw, 64);
    }
  });
  const schmidtBed = b.spawnSolidModel('bed_frame', { position: [7.4, 0, 8.2], rotationY: Math.PI }, { id: 'schmidt_bed' });
  textureByMaterial(schmidtBed, 'duvet', schmStripeTex, 0.9);
  for (const cx of [6.95, 7.85]) {
    b.addBox(0.36, 0.24, 0.34, cx, 0.12, 7.25, makeMetalMat(0x282c30, 0.7, 0.2));
  }
  // Twin crisp white nightstands + glowing cylindrical white drum lamps!
  for (const nx of [6.02, 8.78]) {
    b.addBox(0.52, 0.54, 0.48, nx, 0.27, 8.85, schmidtWallMat, { collide: true });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 16), makeEmissiveMat(0xfff1d4, 1.35));
    drum.position.set(nx, 0.76, 8.85);
    b.group.add(drum);
  }
  // West wall: TALL OPEN WARM-CHERRY BUILT-IN WARDROBE SHELVING w/ folded sweaters, shoes, boxes & ties!
  b.addBox(0.56, 2.78, 3.6, 5.04, 1.39, 6.95, honeyWoodCabMat, { collide: true });
  for (const sy of [0.45, 0.92, 1.38, 1.84, 2.3]) {
    b.addBox(0.62, 0.04, 3.58, 5.06, sy, 6.95, darkWoodMat);
    // Neatly folded sweaters, storage boxes & dress shoes
    for (let i = 0; i < 4; i++) {
      const col = [0x1e3a5f, 0x9ca3af, 0xe5e0d6, 0x7c2d23, 0x2a9d8f][(i + Math.round(sy * 3)) % 5];
      b.addBox(0.38, 0.16, 0.52, 5.14, sy + 0.1, 5.65 + i * 0.85, makeFabricMat(col));
    }
  }
  b.addBox(0.56, 0.62, 0.58, 5.65, 0.31, 8.65, makeFabricMat(0x3b2618), { collide: true }); // Dark leather tufted ottoman!
  // East foreground: Dark leather armchair + black rolling console desk + drum lamp
  const schmChair = b.spawnSolidModel('armchair', { position: [9.45, 0, 5.45], rotationY: -Math.PI * 0.72 }, { id: 'schm_chair' });
  tintByMaterial(schmChair, 'armchair_fabric', 0x2b2927);
  b.addBox(0.52, 0.78, 1.25, 9.65, 0.39, 7.65, steelMat, { collide: true });
  // Swuit Rack + 3-head copper floor lamp + dark dresser w/ cologne + NORWAY poster!
  const swuitRack = b.spawnSolidModel('ng_swuit_rack', { position: [5.65, 0, 4.35], rotationY: 0.45, scale: 1.04 }, { id: 'ng_swuit' });
  const swuitBeacon = b.addEggBeacon(5.65, 1.88, 4.35, 0x60a5fa);
  b.addInteractable({
    id: 'newgirl_swuit_egg',
    label: "Schmidt's Swuit (Sweatpant-Suit)",
    actionHint: 'Inspect Swuit',
    object: swuitRack,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('newgirl_swuit', 'The Swuit', 'New Girl');
      ic.openInspect({
        id: 'newgirl_swuit',
        showTitle: 'New Girl · Schmidt’s Suite',
        title: 'The Swuit — “Comfort Meets Boardroom”',
        quote: '“DON’T SETTLE FOR SUBSTITUTES. IT’S A SWUIT.”',
        description: 'Heather-grey fleece blazer with brass buttons and drawstrings, displayed in Schmidt’s expanded suite beside his open wardrobe, brick niches & Norway poster.',
        accent: '#60a5fa',
      });
    },
  });
  b.addBox(1.15, 0.88, 0.48, 6.75, 0.44, 3.92, darkWoodMat, { collide: true });
  for (let i = 0; i < 4; i++) {
    const cologne = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), makeGlassMat(0x60a5fa, 0.65));
    cologne.position.set(6.42 + i * 0.22, 0.95, 3.92);
    b.group.add(cologne);
  }
  b.addFramedArt({
    key: 'ng_schmidt_norway',
    x: 9.88,
    y: 1.88,
    z: 3.7,
    w: 0.66,
    h: 0.92,
    frameColor: 0x3b2618,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#c84b31';
      cctx.fillRect(0, 0, cw, ch);
      cctx.fillStyle = '#2d4263';
      cctx.fillRect(0, ch * 0.66, cw, ch * 0.34);
      cctx.fillStyle = '#ecdbba';
      cctx.font = 'bold 58px Impact, sans-serif';
      cctx.textAlign = 'center';
      cctx.fillText('NORWAY', cw / 2, ch - 52);
    },
  });
  b.addFramedArt({
    key: 'ng_schmidt_cece_v4',
    x: 4.8,
    y: 1.92,
    z: 4.8,
    w: 0.92,
    h: 0.64,
    rotationY: Math.PI / 2,
    frameColor: 0xd4a953,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#0f172a';
      cctx.fillRect(0, 0, cw, ch);
      cctx.fillStyle = '#f8fafc';
      cctx.font = 'bold 34px Georgia, serif';
      cctx.textAlign = 'center';
      cctx.fillText('SCHMIDT ♥ CECE', cw / 2, 122);
      cctx.fillStyle = '#fbbf24';
      cctx.font = '24px monospace';
      cctx.fillText('ROOFTOP WEDDING · S05', cw / 2, 200);
    },
  });

  // ═══════════════════════════════════════════════════════════════
  // WEATHERED SLATE-BLUE SLIDING HALLWAY DOOR (ZERO FLICKER!)
  // ═══════════════════════════════════════════════════════════════
  b.addWall(0.0, -7.5, 0.0, -1.5, H, 0.24, loftTaupeMat, { addBaseboard: true });
  b.addWall(0.0, 0.55, 0.0, 2.8, H, 0.24, loftTaupeMat, { addBaseboard: true });
  b.addDoorwayWall(0.0, -1.5, 0.0, 0.55, H, 0.24, loftTaupeMat, 0.5, 1.85, 2.55, { trimColor: 0x262a30, addBaseboard: true });
  b.addBox(0.08, 0.08, 4.2, 0.19, 2.72, -1.45, steelMat, { castShadow: false });
  b.addSwingingDoor({
    id: 'ng_hall_sliding',
    label: 'Slate-Blue Hallway Sliding Door',
    x: 0.0,
    z: -0.475,
    rotationY: Math.PI / 2,
    width: 1.85,
    height: 2.55,
    thickness: 0.085,
    color: slidingBlueHex,
    sliding: true,
    slideOffset: -1.8,
    slideRailOffset: 0.18, // Glides cleanly OUTSIDE wall face — ZERO z-fighting!
    metalSfx: true,
    startOpen: true,
  });

  const kissPlaque = b.addFramedArt({
    key: 'ng_first_kiss_v4',
    x: 0.16,
    y: 1.72,
    z: -2.05,
    w: 0.58,
    h: 0.44,
    rotationY: Math.PI / 2,
    frameColor: slidingBlueHex,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#0f2424';
      cctx.fillRect(0, 0, cw, ch);
      cctx.strokeStyle = '#5eead4';
      cctx.lineWidth = 6;
      cctx.strokeRect(10, 10, cw - 20, ch - 20);
      cctx.fillStyle = '#fde68a';
      cctx.font = 'bold 34px Georgia, serif';
      cctx.textAlign = 'center';
      cctx.fillText('COOLER', cw / 2, 118);
      cctx.fillStyle = '#e2e8f0';
      cctx.font = '24px "Courier New", monospace';
      cctx.fillText('S02E15 · FIRST KISS', cw / 2, 200);
    },
  });
  const kissBeacon = b.addEggBeacon(0.28, 2.15, -2.05, 0x5eead4);
  b.addInteractable({
    id: 'ng_first_kiss_egg',
    label: 'The Sliding Door Kiss',
    actionHint: 'Remember S02E15',
    object: kissPlaque,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('newgirl_firstkiss', 'Nick & Jess First Kiss', 'New Girl');
      ic.openInspect({
        id: 'newgirl_firstkiss',
        showTitle: 'New Girl · The Cooler',
        title: 'Nick & Jess’s First Kiss',
        quote: '“I meant something like that.”',
        description: 'Right beside this towering weathered blue sliding barn door after True American.',
        accent: '#5eead4',
      });
    },
  });

  // Hallway runner, 2 teal chairs outside Bathroom & stacked Washer/Dryer alcove
  b.addFloorInlay(3.2, 1.15, -2.5, 0.018, -0.48, new THREE.MeshStandardMaterial({ map: entryRugTex, roughness: 0.94 }), 0.014);
  for (const cx of [-6.28, -5.74]) {
    const ch = b.spawnSolidModel('armchair', { position: [cx, 0, -6.55], rotationY: 0, scale: 0.68 });
    tintByMaterial(ch, 'armchair_fabric', 0x2a9d8f);
  }
  // Washer/Dryer stacked cleanly in hallway laundry alcove between Bathroom (x=-6.6) and Jess's West wall (x=-5.2)
  b.addBox(0.62, 0.85, 0.62, -6.22, 0.425, -3.2, schmidtWallMat, { collide: true });
  b.addBox(0.62, 0.85, 0.62, -5.54, 0.425, -3.2, schmidtWallMat, { collide: true });

  // ═══════════════════════════════════════════════════════════════
  // JESS'S BEDROOM (BRIGHT TURQUOISE WALLS + BRICK WINDOW WALL!)
  // ═══════════════════════════════════════════════════════════════
  b.addWall(-5.2, -7.5, -5.2, -1.6, H, 0.22, loftTaupeMat, { addBaseboard: true });
  b.addDoorwayWall(-5.2, -1.6, 0.0, -1.6, H, 0.22, loftTaupeMat, 0.78, 1.25, 2.35, { trimColor: 0xf6f2ec, addBaseboard: true });
  addWallLining(b, -0.14, -7.35, -0.14, -1.74, 0, H, jessWallMat, 0xf6f2ec);
  addWallLining(b, -5.06, -7.35, -5.06, -1.74, 0, H, jessWallMat, 0xf6f2ec);
  addWallLining(b, -5.06, -1.74, -1.8, -1.74, 0, H, jessWallMat, 0xf6f2ec);
  b.addSwingingDoor({
    id: 'ng_jess_door',
    label: "Jess's Bedroom Door",
    x: -1.14,
    z: -1.6,
    rotationY: 0,
    width: 1.25,
    height: 2.35,
    color: 0xe6e0d4,
    openAngle: -Math.PI * 0.48,
    startOpen: true,
  });

  const folkDuvetTex = createSignTexture('ng_jess_folk_v4', 512, 512, (cctx, cw, ch) => {
    cctx.fillStyle = '#1f1c24';
    cctx.fillRect(0, 0, cw, ch);
    const cols = ['#e07a5f', '#f4a261', '#e9c46a', '#2a9d8f', '#f28482'];
    for (let gy = 48; gy < ch; gy += 92) {
      for (let gx = 48; gx < cw; gx += 92) {
        cctx.fillStyle = cols[((gx + gy) / 92) % cols.length];
        cctx.beginPath();
        cctx.arc(gx, gy, 24, 0, Math.PI * 2);
        cctx.fill();
        cctx.fillStyle = '#fef3c7';
        cctx.beginPath();
        cctx.arc(gx, gy, 8, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  });
  const jessBed = b.spawnSolidModel('bed_frame', { position: [-1.25, 0, -5.3], rotationY: -Math.PI / 2 }, { id: 'jess_bed' });
  textureByMaterial(jessBed, 'duvet', folkDuvetTex, 0.9);
  // Concrete floor inlay + tan woven jute rug (exact AD photo step_39 & step_43!)
  b.addFloorInlay(4.9, 5.6, -2.6, 0.015, -4.55, concreteFloorMat, 0.012);
  b.addFloorInlay(2.3, 2.5, -3.55, 0.024, -5.1, makeFabricMat(0xb89b6e, 0xcbb084, 0.96), 0.016);
  // 5 framed botanical/folk artworks above Jess's bed + coral-red armoire + dandelion poster!
  for (let i = 0; i < 5; i++) {
    const col = [0x5da283, 0xe76f51, 0xf4a261, 0x264653, 0xe9c46a][i];
    b.addBox(0.03, i % 2 === 0 ? 0.36 : 0.28, 0.28, -0.18, i < 3 ? 2.08 : 1.62, -6.1 + (i % 3) * 0.42, makeFabricMat(col));
  }
  b.addBox(0.56, 1.98, 0.88, -4.75, 0.99, -2.18, makeFabricMat(0xd45b3f), { collide: true }); // Coral-red armoire!
  b.addBookshelf(-4.72, 0, -6.85, Math.PI / 2, 1.12, 1.15, 0.32, 0x5da283, true); // Low lime-green bookcase
  b.addFramedArt({
    key: 'ng_jess_dandelion',
    x: -3.15,
    y: 1.88,
    z: -1.78,
    rotationY: Math.PI,
    w: 0.92,
    h: 0.64,
    frameColor: 0x7c5c3b,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#e6dbb8';
      cctx.fillRect(0, 0, cw, ch);
      cctx.strokeStyle = '#3f6212';
      cctx.lineWidth = 10;
      cctx.beginPath();
      cctx.moveTo(cw * 0.5, ch - 40);
      cctx.lineTo(cw * 0.5, 110);
      cctx.stroke();
      cctx.fillStyle = '#facc15';
      cctx.beginPath();
      cctx.arc(cw * 0.5, 110, 52, 0, Math.PI * 2);
      cctx.fill();
      cctx.fillStyle = '#365314';
      cctx.font = 'bold 26px Georgia, serif';
      cctx.textAlign = 'center';
      cctx.fillText('TARAXACUM', cw / 2, ch - 28);
    },
  });
  // Vintage mint-green desk (#5da283) + orange swivel chair (EXACT AD photo!)
  b.addBox(1.55, 0.055, 0.62, -3.15, 0.74, -2.12, makeFabricMat(0x5da283), { collide: true });
  for (const lx of [-3.82, -2.48]) {
    b.addBox(0.06, 0.72, 0.54, lx, 0.36, -2.12, makeFabricMat(0x478267));
  }
  b.addBox(0.42, 0.46, 0.4, -3.15, 0.23, -2.72, makeMetalMat(0xd95d28, 0.42, 0.38), { collide: true });
  for (let i = 0; i < 10; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), fairyBulbMat);
    bulb.position.set(-0.22, 2.86 - Math.abs(Math.sin(i * 0.6)) * 0.12, -7.0 + i * 0.44);
    b.group.add(bulb);
  }
  const ukulele = b.models.spawnModel('ng_ukulele', { position: [-2.12, 0, -2.15], rotationY: -0.35, rotationX: -0.18, scale: 1.15 });
  b.group.add(ukulele);
  const ukeBeacon = b.addEggBeacon(-2.12, 0.88, -2.15, 0xf28482);
  b.addInteractable({
    id: 'newgirl_ukulele_egg',
    label: "Jess's Soprano Ukulele",
    actionHint: 'Strum Ukulele',
    object: ukulele,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('newgirl_ukulele', "Jess's Ukulele", 'New Girl');
      ic.openInspect({
        id: 'newgirl_ukulele',
        showTitle: 'New Girl · Jess’s Room',
        title: 'Jess’s Honey-Wood Ukulele',
        quote: '“Hey girl, whatcha doin’? Hey girl, where you goin’?”',
        description: 'Ready for improvised theme songs and crafting marathons in Jess’s turquoise bedroom.',
        accent: '#f28482',
      });
    },
  });

  // ═══════════════════════════════════════════════════════════════
  // NICK'S BEDROOM (x: -5.8..0.0, z: 0.6..5.4)
  // ═══════════════════════════════════════════════════════════════
  b.addDoorwayWall(-5.8, 0.6, 0.0, 0.6, H, 0.22, loftTaupeMat, 0.78, 1.25, 2.35, { trimColor: 0x3b2c22, addBaseboard: true });
  b.addWall(-5.8, 0.6, -5.8, 5.4, H, 0.22, loftTaupeMat, { addBaseboard: true });
  addWallLining(b, -5.66, 0.74, -5.66, 5.24, 0, H, nickWallMat, 0x4b3b2e);
  addWallLining(b, -5.66, 5.24, -0.14, 5.24, 0, H, nickWallMat, 0x4b3b2e);
  addWallLining(b, -0.14, 0.74, -0.14, 5.24, 0, H, nickWallMat, 0x4b3b2e);
  b.addSwingingDoor({
    id: 'ng_nick_door',
    label: "Nick's Bedroom Door",
    x: -1.28,
    z: 0.6,
    rotationY: 0,
    width: 1.25,
    height: 2.35,
    color: 0x6f5038,
    openAngle: Math.PI * 0.48,
    startOpen: true,
  });
  const nickBed = b.spawnSolidModel('bed_frame', { position: [-4.55, 0, 3.25], rotationY: Math.PI / 2 }, { id: 'nick_bed' });
  tintByMaterial(nickBed, 'duvet', 0x4d7c4f);
  // Brown vintage leather steamer trunk at foot of Nick's bed (step_30!)
  b.addBox(0.56, 0.44, 1.02, -3.12, 0.22, 3.25, makeWoodMat('dark', 1, 1, 0.65, 0.1), { collide: true });
  // White bowling pin on Nick's sawhorse desk + taped WILCO / bridge / gorilla posters!
  const bPin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.048, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.3 }));
  bPin.position.set(-2.35, 0.94, 4.78);
  b.group.add(bPin);
  b.addFramedArt({
    key: 'ng_nick_wilco',
    x: -5.62,
    y: 1.98,
    z: 3.15,
    rotationY: Math.PI / 2,
    w: 0.56,
    h: 0.72,
    frameColor: 0x3b2c22,
    draw: (cctx, cw, ch) => {
      cctx.fillStyle = '#0f2f24';
      cctx.fillRect(0, 0, cw, ch);
      cctx.fillStyle = '#eab308';
      cctx.font = 'bold 64px Impact, sans-serif';
      cctx.textAlign = 'center';
      cctx.fillText('WILCO', cw / 2, 118);
      cctx.fillStyle = '#ef4444';
      cctx.beginPath();
      cctx.arc(cw / 2, 232, 62, 0, Math.PI * 2);
      cctx.fill();
    },
  });
  // DIY cinderblock-and-wood-plank bookcase in NW corner!
  for (const sy of [0.22, 0.72, 1.22]) {
    b.addBox(0.32, 0.04, 1.28, -5.42, sy, 1.55, honeyWoodCabMat);
    b.addBox(0.28, 0.18, 0.22, -5.42, sy - 0.11, 1.04, cinderMat);
    b.addBox(0.28, 0.18, 0.22, -5.42, sy - 0.11, 2.06, cinderMat);
  }
  b.addBox(0.46, 0.36, 0.42, -5.25, 0.18, 2.05, makeFabricMat(0xb68d5c), { collide: true });
  const nickRedSofa = b.spawnSolidModel('tufted_sofa', { position: [-0.82, 0, 3.55], rotationY: -Math.PI / 2, scale: 0.78 }, { id: 'nick_red_sofa' });
  tintByMaterial(nickRedSofa, 'upholstery', 0xb5322a);
  b.addBox(1.85, 0.06, 0.68, -2.9, 0.74, 4.78, walnutMat, { collide: true });
  b.addBox(0.08, 0.72, 0.6, -3.72, 0.36, 4.78, darkWoodMat);
  b.addBox(0.08, 0.72, 0.6, -2.08, 0.36, 4.78, darkWoodMat);
  b.spawnSolidModel('office_chair', { position: [-2.85, 0, 4.02], rotationY: 0.18 }, { id: 'nick_chair' });
  b.addBookshelf(-3.7, 0, 1.0, 0, 1.8, 1.85, 0.36, 0x5c3d28, true);

  const pwTex = createSignTexture('ng_pepperwood_v4', 256, 320, (cctx, cw, ch) => {
    cctx.fillStyle = '#f4ebd7';
    cctx.fillRect(0, 0, cw, ch);
    cctx.fillStyle = '#7f1d1d';
    cctx.font = 'bold 26px Georgia, serif';
    cctx.textAlign = 'center';
    cctx.fillText('PEPPERWOOD', cw / 2, 92);
    cctx.fillText('CHRONICLES', cw / 2, 130);
    cctx.fillStyle = '#1f2937';
    cctx.font = '18px monospace';
    cctx.fillText('“The Znyk”', cw / 2, 200);
  });
  const manuscript = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.36), [
    makeFabricMat(0xebe2ce), makeFabricMat(0xebe2ce),
    new THREE.MeshStandardMaterial({ map: pwTex, roughness: 0.78 }),
    makeFabricMat(0xebe2ce), makeFabricMat(0xebe2ce), makeFabricMat(0xebe2ce),
  ]);
  manuscript.position.set(-2.9, 0.802, 4.78);
  b.group.add(manuscript);
  const pwBeacon = b.addEggBeacon(-2.9, 1.06, 4.78, 0x38bdf8);
  b.addInteractable({
    id: 'newgirl_pepperwood_egg',
    label: 'The Pepperwood Chronicles',
    actionHint: 'Read Manuscript',
    object: manuscript,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('newgirl_pepperwood', 'Pepperwood Chronicles', 'New Girl');
      ic.openInspect({
        id: 'newgirl_pepperwood',
        showTitle: 'New Girl · Nick’s Bedroom',
        title: 'The Pepperwood Chronicles / The Znyk',
        quote: '“Thin crust pizza? No thank you. I’m from Chicago.”',
        description: 'Nick Miller’s gloriously misspelled zombie-noir manuscript on his cluttered desk beside the red loveseat.',
        accent: '#38bdf8',
      });
    },
  });

  // ═══════════════════════════════════════════════════════════════
  // WINSTON'S BEDROOM (x: -11.6..-5.8, z: 0.4..5.2)
  // ═══════════════════════════════════════════════════════════════
  b.addDoorwayWall(-11.6, 0.4, -5.8, 0.4, H, 0.22, loftTaupeMat, 0.74, 1.25, 2.35, { trimColor: 0x3b2c22, addBaseboard: true });
  addWallLining(b, -11.44, 0.54, -11.44, 5.04, 0, H, winstonOliveMat, 0x3b2c22);
  addWallLining(b, -11.44, 5.04, -5.94, 5.04, 0, H, winstonMustardMat, 0x3b2c22);
  addWallLining(b, -5.94, 0.54, -5.94, 5.04, 0, H, winstonMustardMat, 0x3b2c22);
  b.addSwingingDoor({
    id: 'ng_winston_door',
    label: "Winston's Bedroom Door",
    x: -7.31,
    z: 0.4,
    rotationY: 0,
    width: 1.25,
    height: 2.35,
    color: 0x3b7a75,
    openAngle: Math.PI * 0.48,
    startOpen: true,
  });
  const winBed = b.spawnSolidModel('bed_frame', { position: [-7.05, 0, 2.85], rotationY: -Math.PI / 2 }, { id: 'winston_bed' });
  tintByMaterial(winBed, 'duvet', 0x6f8f3d);
  // FULL-WALL iconic sci-fi / giant green sea-monster mural behind Winston's bed (step_47!)
  const muralTex = createSignTexture('ng_winston_mural_v5', 1024, 512, (cctx, cw, ch) => {
    const g = cctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, '#312e81');
    g.addColorStop(0.55, '#6b21a8');
    g.addColorStop(0.75, '#be185d');
    g.addColorStop(1, '#991b1b');
    cctx.fillStyle = g;
    cctx.fillRect(0, 0, cw, ch);
    // Red jagged landscape horizon
    cctx.fillStyle = '#7f1d1d';
    cctx.beginPath();
    cctx.moveTo(0, ch);
    cctx.lineTo(0, ch * 0.72);
    cctx.lineTo(220, ch * 0.58);
    cctx.lineTo(480, ch * 0.74);
    cctx.lineTo(780, ch * 0.55);
    cctx.lineTo(cw, ch * 0.68);
    cctx.lineTo(cw, ch);
    cctx.closePath();
    cctx.fill();
    // Giant emerald sea-monster silhouette w/ glowing yellow eyes & white sword!
    cctx.fillStyle = '#15803d';
    cctx.beginPath();
    cctx.ellipse(cw * 0.5, ch * 0.52, 138, 175, 0, 0, Math.PI * 2);
    cctx.fill();
    cctx.fillStyle = '#4ade80';
    cctx.beginPath();
    cctx.ellipse(cw * 0.44, ch * 0.36, 22, 14, -0.2, 0, Math.PI * 2);
    cctx.ellipse(cw * 0.56, ch * 0.36, 22, 14, 0.2, 0, Math.PI * 2);
    cctx.fill();
    cctx.strokeStyle = '#f8fafc';
    cctx.lineWidth = 14;
    cctx.beginPath();
    cctx.moveTo(cw * 0.64, ch * 0.56);
    cctx.lineTo(cw * 0.78, ch * 0.22);
    cctx.stroke();
  });
  const winMural = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 2.7),
    new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.85 })
  );
  winMural.position.set(-5.98, 1.95, 2.85);
  winMural.rotation.y = -Math.PI / 2;
  b.group.add(winMural);
  // Black & red workout weight bench in brick corner (step_47!)
  b.addBox(0.38, 0.44, 1.12, -6.55, 0.22, 4.35, makeFabricMat(0x18181b), { collide: true });
  b.addBox(0.32, 0.08, 0.48, -6.55, 0.46, 4.65, makeFabricMat(0xdc2626));
  b.addFloorInlay(2.8, 3.0, -8.35, 0.02, 2.85, new THREE.MeshStandardMaterial({ map: getRugTexture('ng_win_rug_v4', '#efe5d6', '#d8a642', '#1d4f6b'), roughness: 0.92 }), 0.016);
  b.addBox(0.66, 0.74, 1.45, -11.05, 0.37, 1.55, walnutMat, { collide: true });
  b.spawnSolidModel('office_chair', { position: [-10.35, 0, 1.55], rotationY: -Math.PI / 2 }, { id: 'win_chair' });
  const winYellowChair = b.spawnSolidModel('armchair', { position: [-10.6, 0, 4.25], rotationY: Math.PI * 0.72 }, { id: 'win_yellow_chair' });
  tintByMaterial(winYellowChair, 'armchair_fabric', 0xdca538);
  b.addBox(0.5, 0.38, 0.5, -9.95, 0.19, 3.85, makeFabricMat(0xdca538), { collide: true });
  b.group.add(b.models.spawnModel('basketball_hoop', { position: [-9.2, 1.85, 0.58], rotationY: 0, scale: 0.78 }));
  const bball = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc95b1e, roughness: 0.72 }));
  bball.position.set(-9.1, 0.125, 1.05);
  b.group.add(bball);
  let bballBounce = 0;
  b.addInteractable({
    id: 'ng_bball',
    label: "Winston's Latvia Basketball",
    actionHint: 'Dribble Ball',
    object: bball,
    onInteract: (ic) => {
      bballBounce = 1.0;
      ic.playSfx('knock');
      ic.showToast('Latvia #22', '“I played pro ball in Latvia! Put some respect on it!”', 2.4);
    },
  });
  const ferguson = b.spawnSolidModel('ng_ferguson_cat', { position: [-8.6, 0, 4.45], rotationY: Math.PI * 0.88, scale: 1.15 }, { id: 'ng_ferguson' });
  const fergBeacon = b.addEggBeacon(-8.6, 0.68, 4.45, 0xfbbf24);
  b.addInteractable({
    id: 'newgirl_ferguson_egg',
    label: 'Furguson the Cat',
    actionHint: 'Pet Furguson',
    object: ferguson,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('newgirl_ferguson', 'Furguson the Cat', 'New Girl');
      ic.openInspect({
        id: 'newgirl_ferguson',
        showTitle: 'New Girl · Winston’s Room',
        title: 'Furguson Michael Jordan Bishop',
        quote: '“Me and Furguson about to do some puzzlin’!”',
        description: 'Winston’s prized tabby lounging on his tufted velvet cushion with gold-belled collar.',
        accent: '#fbbf24',
      });
    },
  });
  b.addBox(0.98, 0.045, 0.84, -8.8, 0.74, 2.65, walnutMat, { collide: true });
  for (const lx of [-9.22, -8.38]) {
    for (const lz of [2.3, 3.0]) {
      b.addBox(0.055, 0.72, 0.055, lx, 0.36, lz, steelMat);
    }
  }
  const puzzleBoard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.015, 0.5), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 }));
  puzzleBoard.position.set(-8.8, 0.77, 2.65);
  b.group.add(puzzleBoard);
  const pzBeacon = b.addEggBeacon(-8.8, 1.06, 2.65, 0xf59e0b);
  let placed = 0;
  b.addInteractable({
    id: 'newgirl_jigsaw_puzzle',
    label: "Winston's 100-pc Jigsaw Puzzle",
    actionHint: 'Place Puzzle Piece',
    object: puzzleBoard,
    maxDistance: 3.4,
    onInteract: (ic) => {
      placed += 1;
      ic.playSfx('click');
      ic.incrementMiniScore('Puzzle Pieces', 1);
      ic.collectEasterEgg('newgirl_puzzle', "Winston's Jigsaw Puzzle", 'New Girl');
      ic.showToast('Puzzlin’!', `Piece #${placed} snapped into place!`, 2.2);
    },
  });

  // ═══════════════════════════════════════════════════════════════
  // COMMUNAL DORM-STYLE BATHROOM (x: -11.6..-6.6, z: -7.5..-2.2)
  // ═══════════════════════════════════════════════════════════════
  b.addWall(-6.6, -7.5, -6.6, -2.2, H, 0.22, loftTaupeMat, { addBaseboard: true });
  b.addDoorwayWall(-11.6, -2.2, -6.6, -2.2, H, 0.22, loftTaupeMat, 0.82, 1.25, 2.35, { trimColor: 0xe6e8ec, addBaseboard: true });
  addWallLining(b, -11.44, -7.35, -6.74, -7.35, 0.02, 2.2, bathTileWallMat);
  addWallLining(b, -6.74, -7.35, -6.74, -2.34, 0.02, 2.2, bathTileWallMat);
  addWallLining(b, -11.44, -7.35, -11.44, -2.34, 0.02, 2.2, bathTileWallMat);
  b.addSwingingDoor({
    id: 'ng_bath_door',
    label: 'Communal Bathroom Door',
    x: -7.5,
    z: -2.2,
    rotationY: 0,
    width: 1.25,
    height: 2.35,
    color: 0xaec4b8,
    openAngle: -Math.PI * 0.48,
    startOpen: true,
  });
  for (const ux of [-9.45, -8.55]) {
    const u = b.models.spawnModel('ng_urinal', { position: [ux, 0.48, -7.14], rotationY: 0, scale: 1.02 });
    b.group.add(u);
    b.addObjectCollider(u, { id: `ng_urinal_${ux}` });
  }
  b.addBox(0.06, 1.75, 1.35, -7.95, 0.875, -6.72, makePlasterMat('#cfd8dc', 1, 1, 0.5), { collide: true });
  b.spawnSolidModel('toilet_vanity', { position: [-7.25, 0.02, -6.85], rotationY: 0 }, { id: 'ng_toilet' });
  b.addWall(-10.15, -7.4, -10.15, -3.45, 2.4, 0.14, bathTileWallMat, { collide: true });
  b.addBox(0.54, 0.82, 2.3, -9.82, 0.41, -4.95, walnutMat, { collide: true });
  const porcelainMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f5f2, roughness: 0.16, clearcoat: 0.68 });
  for (const sz of [-5.55, -4.35]) {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.05, 16), porcelainMat);
    basin.position.set(-9.82, 0.845, sz);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.88), new THREE.MeshStandardMaterial({ color: 0xd8e4ed, metalness: 0.9, roughness: 0.08 }));
    mirror.position.set(-10.06, 1.62, sz);
    mirror.rotation.y = Math.PI / 2;
    const medFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 0.68), brushedSteelMat);
    medFrame.position.set(-10.09, 1.62, sz);
    b.group.add(medFrame, basin, mirror);
  }
  // Soap dispenser & brushed-stainless paper towel dispenser (step_61!)
  b.addBox(0.08, 0.18, 0.11, -10.06, 1.24, -4.95, brushedSteelMat, { castShadow: false });
  b.addBox(0.11, 0.34, 0.26, -10.04, 1.38, -3.72, brushedSteelMat, { castShadow: false });
  b.addBox(1.18, 0.08, 3.8, -10.85, 0.04, -5.4, porcelainMat, { castShadow: false });
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 10), chromeMat);
  riser.position.set(-11.35, 1.5, -5.6);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.04, 14), chromeMat);
  head.position.set(-11.12, 2.15, -5.6);
  b.group.add(riser, head);
  b.addBox(1.65, 0.06, 0.42, -9.2, 0.45, -2.58, makeFabricMat(0x2a6cb0, 0x60a5fa, 0.62), { collide: true });
  b.addBox(0.06, 0.42, 0.36, -9.9, 0.21, -2.58, darkWoodMat);
  b.addBox(0.06, 0.42, 0.36, -8.5, 0.21, -2.58, darkWoodMat);

  // ── FAST, ZERO-BLINK LIGHTING (2 RectAreaLights + 1024px shadow map!) ──
  const hemi = new THREE.HemisphereLight(0xf7e7ce, 0x5c4632, 0.96);
  b.group.add(hemi);
  const keySun = new THREE.DirectionalLight(0xffe0b2, 1.52);
  keySun.position.set(4.0, 10.5, -14.0);
  keySun.castShadow = true;
  keySun.shadow.mapSize.set(1024, 1024);
  keySun.shadow.camera.near = 1;
  keySun.shadow.camera.far = 38;
  keySun.shadow.camera.left = -14;
  keySun.shadow.camera.right = 14;
  keySun.shadow.camera.top = 12;
  keySun.shadow.camera.bottom = -12;
  keySun.shadow.bias = -0.0006;
  keySun.shadow.normalBias = 0.04;
  b.group.add(keySun);

  const winRects: THREE.RectAreaLight[] = [
    b.addRectLight(4.8, 2.35, -7.0, 7.6, 2.8, 0xffe8c8, 3.6, [4.2, 0.2, 1.4]),
    b.addRectLight(9.7, 2.35, -1.8, 6.2, 2.8, 0xffe8c8, 2.8, [4.0, 0.2, -1.4]),
  ];
  b.addDustMotes(4.8, 2.2, -2.8, 8.5, 2.6, 6.0, 85, 0xffe7b8);

  const practicals: Array<{ light: THREE.PointLight; day: number; golden: number; night: number }> = [
    { light: b.addPointLight(3.1, 3.3, -3.8, 0xffd59c, 2.8, 12), day: 2.6, golden: 4.0, night: 5.4 },
    { light: b.addPointLight(7.4, 2.4, -4.3, 0xffd092, 3.0, 10), day: 2.8, golden: 4.0, night: 5.2 },
    { light: b.addPointLight(7.1, 2.25, 0.95, 0xffcb80, 3.6, 10), day: 3.4, golden: 4.6, night: 5.8 },
    { light: b.addPointLight(2.1, 2.8, 1.2, 0xffd8a8, 2.6, 9), day: 2.4, golden: 3.6, night: 4.8 },
    { light: b.addPointLight(7.4, 2.6, 6.6, 0xfff0dc, 4.2, 10.5), day: 3.8, golden: 4.6, night: 5.8 },
    { light: b.addPointLight(-3.8, 2.6, -0.5, 0xffdfa8, 2.8, 10), day: 2.6, golden: 3.6, night: 4.6 },
    { light: b.addPointLight(-2.6, 2.4, -4.5, 0xffd4b8, 3.8, 8.5), day: 3.6, golden: 4.6, night: 5.6 },
    { light: b.addPointLight(-2.9, 2.2, 3.1, 0xffd094, 3.4, 8.5), day: 3.0, golden: 4.2, night: 5.4 },
    { light: b.addPointLight(-8.8, 2.5, 2.8, 0xffd594, 3.6, 8.5), day: 3.2, golden: 4.4, night: 5.4 },
    { light: b.addPointLight(-8.9, 2.6, -4.8, 0xf6f8fc, 3.8, 8.5), day: 3.6, golden: 4.2, night: 5.2 },
  ];

  // Zones & 7 sweeping tour keyframes
  b.addZone('Entry 4D Vestibule', 0.0, 3.9, -0.8, 2.8);
  b.addZone('Sunlit Loft Living Room', 0.0, 5.8, -7.5, -0.8);
  b.addZone('Farmhouse Dining Area', 5.8, 10.2, -7.5, -1.2);
  b.addZone('Honey-Wood & Navy Kitchen', 3.9, 10.2, -1.2, 3.5);
  b.addZone("Schmidt's Brick-Wall Suite", 4.6, 10.2, 3.5, 9.6);
  b.addZone('Private Bedroom Hallway', -6.6, 0.0, -2.2, 0.6);
  b.addZone("Jess's Turquoise Room", -5.2, 0.0, -7.5, -1.6);
  b.addZone("Nick's Bedroom", -5.8, 0.0, 0.6, 5.4);
  b.addZone("Winston's Bedroom", -11.6, -5.8, 0.4, 5.2);
  b.addZone('Communal Dual-Urinal Bathroom', -11.6, -6.6, -7.5, -2.2);

  b.tourKeyframes.push(
    { position: { x: 2.1, y: 1.72, z: 1.7 }, lookAt: { x: 3.4, y: 1.15, z: -4.2 }, duration: 4.5, label: 'Door 4D Entry & Living Vista' },
    { position: { x: 5.6, y: 1.55, z: -1.2 }, lookAt: { x: 7.4, y: 1.0, z: -4.4 }, duration: 4.2, label: 'Dining Table & Balcony Doors' },
    { position: { x: 8.6, y: 1.65, z: -0.6 }, lookAt: { x: 5.2, y: 1.1, z: 1.8 }, duration: 4.4, label: 'Navy-Wall Kitchen & Stainless Island' },
    { position: { x: 8.9, y: 1.62, z: 2.8 }, lookAt: { x: 8.45, y: 1.0, z: 6.8 }, duration: 2.6, label: 'Hallway to Schmidt’s Suite' },
    { position: { x: 8.6, y: 1.62, z: 4.2 }, lookAt: { x: 7.2, y: 1.15, z: 8.2 }, duration: 4.4, label: "Schmidt's Brick Suite & Swuit" },
    { position: { x: -2.4, y: 1.55, z: -2.6 }, lookAt: { x: -1.5, y: 1.0, z: -5.3 }, duration: 4.0, label: "Jess's Turquoise Room & Ukulele" },
    { position: { x: -7.8, y: 1.55, z: 1.6 }, lookAt: { x: -9.0, y: 0.75, z: 4.1 }, duration: 4.0, label: "Winston's Puzzle & Furguson" },
    { position: { x: -7.6, y: 1.55, z: -3.2 }, lookAt: { x: -9.0, y: 1.0, z: -6.9 }, duration: 4.0, label: 'Dual-Urinal Communal Bathroom' }
  );

  const applyMood = (mood: LightingMood) => {
    skylineMat.map = getSkylineTexture('la', mood);
    skylineMat.needsUpdate = true;
    hemi.intensity = mood === 'day' ? 0.96 : mood === 'golden' ? 0.74 : 0.44;
    keySun.intensity = mood === 'day' ? 1.52 : mood === 'golden' ? 1.4 : 0.45;
    keySun.color.setHex(mood === 'day' ? 0xffe0b2 : mood === 'golden' ? 0xff9f52 : 0x88aae8);
    winRects[0].intensity = mood === 'day' ? 3.6 * 0.44 : mood === 'golden' ? 2.8 * 0.44 : 1.0 * 0.44;
    winRects[1].intensity = mood === 'day' ? 2.8 * 0.44 : mood === 'golden' ? 2.2 * 0.44 : 0.8 * 0.44;
    for (const p of practicals) p.light.intensity = p[mood];
  };
  applyMood(ctx.initialMood);

  return {
    id: 'newgirl',
    title: 'Loft 4D — 837 Traction Ave',
    showBadge: 'NEW GIRL · EXACT STAGE 14',
    accent: '#10b981',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX, maxX, minZ, maxZ },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 0.94,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.02, 1.0, 0.96],
      vignette: 0.18,
      bloomStrength: 0.14,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0xe6dcc8, golden: 0x3f261e, night: 0x10141f },
    fogDensity: 0.008,
    backgroundColor: { day: 0xbfdcf5, golden: 0xc26e48, night: 0x090d1a },
    envIntensity: { day: 0.82, golden: 0.7, night: 0.5 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);
      fanBlades.rotation.y += dt * 0.85;
      if (vinylPlaying) vinylPlatter.rotation.y += dt * 3.2;
      if (bballBounce > 0) {
        bballBounce = Math.max(0, bballBounce - dt * 1.4);
        bball.position.y = 0.125 + Math.abs(Math.sin(bballBounce * Math.PI * 3)) * 0.45 * bballBounce;
      }
      if (trueAmericanOn) {
        lavaOverlayMat.opacity = 0.2 + Math.sin(elapsed * 3.0) * 0.05;
        safeRingMat.emissiveIntensity = 1.9 + Math.sin(elapsed * 4.5) * 0.4;
      } else if (lavaOverlay.visible) {
        lavaOverlayMat.opacity = Math.max(0, lavaOverlayMat.opacity - dt * 1.2);
        if (lavaOverlayMat.opacity <= 0.005) lavaOverlay.visible = false;
      }
      jarBeacon.rotation.y = elapsed * 1.8;
      cookieBeacon.rotation.y = elapsed * 1.8 + 0.6;
      taBeacon.rotation.y = elapsed * 1.8 + 1.2;
      kissBeacon.rotation.y = elapsed * 1.8 + 1.8;
      pwBeacon.rotation.y = elapsed * 1.8 + 2.4;
      ukeBeacon.rotation.y = elapsed * 1.8 + 3.0;
      swuitBeacon.rotation.y = elapsed * 1.8 + 3.6;
      fergBeacon.rotation.y = elapsed * 1.8 + 4.2;
      pzBeacon.rotation.y = elapsed * 1.8 + 4.8;
    },
  };
}
