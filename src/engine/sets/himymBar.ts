import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeBrickMat,
  makeEmissiveMat,
  makeGlassMat,
  makeMetalMat,
  makePlasterMat,
  makeWoodMat,
} from '@/engine/core/materials';
import { createSignTexture } from '@/engine/core/pbrTextures';

const JUKEBOX_TRACKS = [
  "I'm Gonna Be (500 Miles) — The Proclaimers",
  "Let's Go to the Mall — Robin Sparkles",
  'Nothing Suits Me Like a Suit — Barney Stinson',
  'Murder Train — The Foreskins',
  'Bang Bang Bangity Bang — The Gang',
  'Sandcastles in the Sand — Robin Sparkles',
];

const JUKEBOX_GLOW_COLORS = [
  0xff62c4,
  0x38bdf8,
  0xfbbf24,
  0x4ade80,
  0xef4444,
  0xa855f7,
];

const POUR_TOASTS = [
  'Wharmpess Beer poured fresh — crisp, hoppy, suspiciously proud.',
  'MacLaren’s Irish Stout — silky nitro head, Carl approves.',
  'The Minnesota Tidal Wave — sweet, potent, legally distinct.',
  'Amber Pub Ale — ice-cold straight from the mahogany line.',
  'House Red Lager — pulled for the gang in the red booth.',
];

interface PintStation {
  group: THREE.Group;
  liquid: THREE.Mesh;
  foam: THREE.Mesh;
  baseY: number;
  pulse: number;
}

export function buildHimymBarSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);

  // Room dimensions: 17m wide (x: -8.5..8.5) x 15m deep (z: -7.5..7.5), ceiling H = 3.6m
  const HALF_W = 8.5;
  const HALF_D = 7.5;
  const H = 3.6;

  // ── Carefully calibrated satin/matte materials (ZERO plank-grid glitter!) ──
  const floorMat = makeWoodMat('dark', 5, 4, 0.78, 0.04);
  const platformWoodMat = makeWoodMat('dark', 2, 2, 0.74, 0.06);
  const barMahoganyMat = makeWoodMat('dark', 2, 1, 0.72, 0.08);
  const barTopMat = makeWoodMat('dark', 2, 1, 0.76, 0.06);
  const barTrimMat = makeWoodMat('walnut', 1.5, 1, 0.72, 0.06);
  const oakTableMat = makeWoodMat('walnut', 1.6, 1.2, 0.7, 0.08);
  const boothWalnutMat = makeWoodMat('walnut', 2, 1, 0.72, 0.07);
  const wainscotMat = makeWoodMat('dark', 2, 1, 0.76, 0.05);
  const beamMat = makeWoodMat('dark', 2, 1, 0.8, 0.03);
  const plasterWallMat = makePlasterMat('#8a6848', 4, 2, 0.9);
  const brickWallMat = makeBrickMat('warm', 5, 2);
  const ceilingMat = makePlasterMat('#2e1618', 4, 4, 0.94);

  const brassMat = makeMetalMat(0xd4ad56, 0.28, 0.88);
  const antiqueBrassMat = makeMetalMat(0xa8843c, 0.36, 0.82);
  const chromeMat = makeMetalMat(0xcfd6de, 0.22, 0.92);
  const castIronMat = makeMetalMat(0x202226, 0.56, 0.7);
  const steelHousingMat = makeMetalMat(0x16191e, 0.58, 0.72);
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.9, metalness: 0.04 });

  // Deep supple tufted burgundy leather (satin matte — rich highlights, no plastic glare)
  const burgundyLeatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x6e141c,
    roughness: 0.58,
    metalness: 0.02,
    sheen: 0.42,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0x9e323c),
    clearcoat: 0.06,
    clearcoatRoughness: 0.52,
  });
  const burgundyDeepMat = new THREE.MeshStandardMaterial({
    color: 0x450b11,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Tracked dynamic mood targets
  const windowPaneMats: THREE.MeshStandardMaterial[] = [];
  const shelfLedMats: THREE.MeshStandardMaterial[] = [];
  const warmLights: THREE.PointLight[] = [];
  const boothLights: THREE.PointLight[] = [];
  const barLights: THREE.PointLight[] = [];
  const sconceBulbMats: THREE.MeshStandardMaterial[] = [];
  const eggBeacons: THREE.Mesh[] = [];
  const eggBeaconBaseY: number[] = [];
  const trackBeacon = (m: THREE.Mesh) => {
    eggBeacons.push(m);
    eggBeaconBaseY.push(m.position.y);
  };

  // Helper: authentic dark mahogany recessed wainscot panel run along a wall
  const addWainscotRun = (
    x: number,
    z: number,
    length: number,
    rotY: number,
    bays: number
  ) => {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    // Lower solid back board
    const back = new THREE.Mesh(new THREE.BoxGeometry(length, 1.28, 0.055), wainscotMat);
    back.position.set(0, 0.64, 0);
    back.receiveShadow = true;
    grp.add(back);
    // Base plinth molding + chair rail cap
    const base = new THREE.Mesh(new THREE.BoxGeometry(length + 0.02, 0.14, 0.09), beamMat);
    base.position.set(0, 0.07, 0.02);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(length + 0.02, 0.075, 0.115), barTrimMat);
    cap.position.set(0, 1.315, 0.028);
    grp.add(base, cap);
    // Raised rectangular recessed molding frames per bay
    const bayW = length / bays;
    for (let i = 0; i < bays; i++) {
      const bx = -length / 2 + bayW * (i + 0.5);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.2, bayW - 0.18), 0.78, 0.028),
        barTrimMat
      );
      panel.position.set(bx, 0.72, 0.036);
      panel.receiveShadow = true;
      const inner = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.14, bayW - 0.34), 0.58, 0.018),
        wainscotMat
      );
      inner.position.set(bx, 0.72, 0.048);
      grp.add(panel, inner);
    }
    b.group.add(grp);
  };

  // Helper: warm antique brass wall sconce with frosted amber globe
  const addWallSconce = (x: number, y: number, z: number, rotY: number) => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16), antiqueBrassMat);
    plate.rotation.x = Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), antiqueBrassMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, -0.02, 0.07);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.04, 14), antiqueBrassMat);
    cup.position.set(0, 0.02, 0.13);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b0,
      emissive: new THREE.Color(0xffb454),
      emissiveIntensity: 1.05,
      roughness: 0.35,
    });
    sconceBulbMats.push(bulbMat);
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), bulbMat);
    shade.scale.set(1, 1.15, 1);
    shade.position.set(0, 0.095, 0.13);
    grp.add(plate, arm, cup, shade);
    b.group.add(grp);
  };

  // Helper: hanging emerald Tiffany pendant anchored with solid brass downrod FLUSH to ceiling H = 3.6
  const addHangingTiffany = (x: number, lampY: number, z: number, scale = 1.04) => {
    const lamp = b.models.spawnModel('tiffany_lamp', {
      position: [x, lampY, z],
      scale,
    });
    b.group.add(lamp);
    // Exact geometry from blender/generate_assets.py: tiffany_lamp top cap sits at local y = 0.56 * scale
    const socketIntoCap = lampY + 0.53 * scale;
    const rodLen = Math.max(0.06, H - socketIntoCap);
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, rodLen, 12),
      brassMat
    );
    rod.position.set(x, socketIntoCap + rodLen / 2, z);
    rod.castShadow = false;
    b.group.add(rod);
    // Turned brass ceiling canopy rosette flush against H = 3.60
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.056, 0.036, 20),
      antiqueBrassMat
    );
    canopy.position.set(x, H - 0.018, z);
    b.group.add(canopy);
    // Small brass collar ring above lamp cap
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.028, 14),
      brassMat
    );
    collar.position.set(x, lampY + 0.558 * scale, z);
    b.group.add(collar);
  };

  // Helper: sculpted amber pint glass with translucent wall, amber ale & cream foam
  const pintOuterMat = makeGlassMat(0xfff1d6, 0.34);
  const aleMat = new THREE.MeshPhysicalMaterial({
    color: 0xc26e12,
    roughness: 0.14,
    metalness: 0.02,
    transparent: true,
    opacity: 0.88,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });
  const stoutMat = new THREE.MeshPhysicalMaterial({
    color: 0x26120a,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
  });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.92, metalness: 0 });
  const coasterTex = createSignTexture('maclarens_coaster', 128, 128, (c, cw, ch) => {
    c.fillStyle = '#144429';
    c.beginPath();
    c.arc(cw / 2, ch / 2, cw / 2 - 2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e5be67';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cw / 2, ch / 2, cw / 2 - 10, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#f8e6b4';
    c.font = 'bold 16px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText("MACLAREN'S", cw / 2, ch / 2 - 8);
    c.font = 'bold 12px Arial, sans-serif';
    c.fillText('PUB · NYC', cw / 2, ch / 2 + 12);
  });
  const coasterMat = new THREE.MeshStandardMaterial({ map: coasterTex, roughness: 0.9 });

  const addPintGlass = (
    x: number,
    baseY: number,
    z: number,
    fillFrac = 0.65,
    stout = false,
    withCoaster = true
  ): { group: THREE.Group; liquid: THREE.Mesh; foam: THREE.Mesh } => {
    const grp = new THREE.Group();
    grp.position.set(x, baseY, z);
    let glassY = 0;
    if (withCoaster) {
      const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.005, 18), coasterMat);
      coaster.position.y = 0.0025;
      grp.add(coaster);
      glassY = 0.005;
    }
    const gH = 0.16;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.033, gH, 16), pintOuterMat);
    outer.position.y = glassY + gH / 2;
    const liqH = Math.max(0.03, (gH - 0.025) * fillFrac);
    const topR = 0.032 + (0.041 - 0.032) * (liqH / gH);
    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(topR, 0.031, liqH, 16),
      stout ? stoutMat : aleMat
    );
    liquid.position.y = glassY + 0.006 + liqH / 2;
    const foam = new THREE.Mesh(
      new THREE.CylinderGeometry(topR + 0.001, topR, 0.022, 16),
      foamMat
    );
    foam.position.y = glassY + 0.006 + liqH + 0.011;
    // Heavy glass base disc
    const gBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.033, 0.01, 14),
      makeGlassMat(0xffe8c2, 0.55)
    );
    gBase.position.y = glassY + 0.005;
    grp.add(gBase, liquid, foam, outer);
    b.group.add(grp);
    return { group: grp, liquid, foam };
  };

  // Helper: backlit leaded stained-glass pub window
  const addStainedGlassWindow = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    key: string
  ) => {
    const tex = createSignTexture(`himym_bar_sg_${key}`, 320, 240, (c, cw, ch) => {
      const grad = c.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, '#146e42');
      grad.addColorStop(0.28, '#c99732');
      grad.addColorStop(0.68, '#b86220');
      grad.addColorStop(1, '#5e211b');
      c.fillStyle = grad;
      c.fillRect(0, 0, cw, ch);
      // Warm mottled stained-glass panes
      for (let i = 0; i < 40; i++) {
        const px = ((i * 73) % cw);
        const py = ((i * 41) % ch);
        c.fillStyle = i % 2 === 0 ? 'rgba(255,224,150,0.14)' : 'rgba(20,90,48,0.12)';
        c.beginPath();
        c.arc(px, py, 24, 0, Math.PI * 2);
        c.fill();
      }
      // Diamond lead lattice
      c.strokeStyle = '#1b1410';
      c.lineWidth = 5;
      for (let i = -ch; i < cw + ch; i += 40) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i + ch * 0.72, ch);
        c.stroke();
        c.beginPath();
        c.moveTo(i + ch * 0.72, 0);
        c.lineTo(i, ch);
        c.stroke();
      }
      // Center emerald clover medallion
      const mx = cw / 2;
      const my = ch * 0.44;
      c.fillStyle = '#0e2d1a';
      c.beginPath();
      c.arc(mx, my, 44, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#22a354';
      c.beginPath();
      c.arc(mx, my - 11, 13, 0, Math.PI * 2);
      c.arc(mx - 12, my + 8, 13, 0, Math.PI * 2);
      c.arc(mx + 12, my + 8, 13, 0, Math.PI * 2);
      c.fill();
      c.fillRect(mx - 2.5, my + 14, 5, 16);
      c.strokeStyle = '#f2cc70';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(mx, my, 42, 0, Math.PI * 2);
      c.stroke();
    });
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    // Heavy mahogany outer frame & deep projecting sill
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.11, 0.12), barTrimMat);
    frameTop.position.set(0, h / 2 + 0.055, 0.02);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.08, 0.18), barTrimMat);
    frameBot.position.set(0, -h / 2 - 0.04, 0.05);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.16, 0.11), barTrimMat);
    frameL.position.set(-w / 2 - 0.055, 0, 0.02);
    const frameR = frameL.clone();
    frameR.position.x = w / 2 + 0.055;
    wg.add(frameTop, frameBot, frameL, frameR);

    const paneMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffc97a),
      emissiveMap: tex,
      emissiveIntensity: 0.72,
      roughness: 0.3,
    });
    windowPaneMats.push(paneMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat);
    pane.position.z = 0.02;
    wg.add(pane);

    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.055), barTrimMat);
    mullV.position.z = 0.04;
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.055), barTrimMat);
    mullH.position.set(0, h * 0.12, 0.04);
    wg.add(mullV, mullH);
    b.group.add(wg);
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 1. SHELL ARCHITECTURE (Floor, Ceiling Flush Beams, Brick & Wainscot Walls)
  // ═══════════════════════════════════════════════════════════════════════
  b.addFloor(HALF_W * 2 + 0.4, HALF_D * 2 + 0.4, 0, 0, 0, floorMat, false);
  b.addCeiling(HALF_W * 2 + 0.4, HALF_D * 2 + 0.4, 0, H, 0, ceilingMat);

  // Outer perimeter walls
  // North wall (warm brick behind dartboard & chalkboard menu)
  b.addWall(-HALF_W, -HALF_D, HALF_W, -HALF_D, H, 0.28, brickWallMat, {
    addBaseboard: true,
    baseboardColor: 0x24150d,
    crownColor: 0x2b1a10,
  });
  // South wall (warm brick vestibule entrance wall)
  b.addWall(-HALF_W, HALF_D, HALF_W, HALF_D, H, 0.28, brickWallMat, {
    addBaseboard: true,
    baseboardColor: 0x24150d,
    crownColor: 0x2b1a10,
  });
  // West wall (ochre plaster above mahogany wainscoting behind booth & jukebox)
  b.addWall(-HALF_W, -HALF_D, -HALF_W, HALF_D, H, 0.28, plasterWallMat, {
    addBaseboard: true,
    baseboardColor: 0x24150d,
    crownColor: 0x2b1a10,
  });
  // East wall (ochre plaster behind mirror backbar & neon sign)
  b.addWall(HALF_W, -HALF_D, HALF_W, HALF_D, H, 0.28, plasterWallMat, {
    addBaseboard: true,
    baseboardColor: 0x24150d,
    crownColor: 0x2b1a10,
  });

  // Mahogany wainscoting panel runs along lower walls (y: 0..1.32)
  addWainscotRun(-8.33, -4.15, 6.45, Math.PI / 2, 5);
  addWainscotRun(-8.33, 5.35, 4.05, Math.PI / 2, 3);
  addWainscotRun(-3.9, -7.33, 8.9, 0, 7);
  addWainscotRun(4.4, -7.33, 7.9, 0, 6);
  addWainscotRun(8.33, 5.65, 3.4, -Math.PI / 2, 3);
  addWainscotRun(8.33, -6.35, 2.0, -Math.PI / 2, 2);

  // Flush mahogany coffered ceiling beams (beam height 0.22, center y = H - 0.11 = 3.49 -> top flush at 3.60!)
  const beamH = 0.22;
  const beamCenterY = H - beamH / 2;
  for (const bz of [-5.0, -1.9, 1.2, 4.3]) {
    b.addBox(HALF_W * 2 - 0.26, beamH, 0.22, 0, beamCenterY, bz, beamMat, { castShadow: false });
  }
  for (const bx of [-5.6, -1.6, 2.55, 6.0]) {
    b.addBox(0.22, beamH - 0.02, HALF_D * 2 - 0.26, bx, H - (beamH - 0.02) / 2, 0, beamMat, { castShadow: false });
  }
  // Subtle decorative brass intersection plates flush on bottom of beam joints
  for (const bz of [-5.0, -1.9, 1.2, 4.3]) {
    for (const bx of [-5.6, -1.6, 2.55, 6.0]) {
      b.addBox(0.28, 0.025, 0.28, bx, H - beamH - 0.01, bz, antiqueBrassMat, { castShadow: false });
    }
  }

  // Subtle decorative stained-glass pub windows (West & North walls)
  addStainedGlassWindow(-8.31, 2.38, 1.2, Math.PI / 2, 2.25, 1.38, 'west_booth');
  addStainedGlassWindow(-8.31, 2.38, -5.3, Math.PI / 2, 1.75, 1.34, 'west_north');
  addStainedGlassWindow(-8.31, 2.38, 5.15, Math.PI / 2, 1.75, 1.34, 'west_south');
  addStainedGlassWindow(-5.25, 2.34, -7.31, 0, 2.05, 1.4, 'north_west');
  addStainedGlassWindow(4.8, 2.34, -7.31, 0, 2.15, 1.4, 'north_east');

  // Brass wall sconces flanking windows and walls
  addWallSconce(-8.31, 2.15, -1.7, Math.PI / 2);
  addWallSconce(-8.31, 2.15, 3.85, Math.PI / 2);
  addWallSconce(-3.65, 2.15, -7.31, 0);
  addWallSconce(2.45, 2.15, -7.31, 0);
  addWallSconce(8.31, 2.2, 5.2, -Math.PI / 2);
  addWallSconce(0.0, 2.55, 7.31, Math.PI);

  // ═══════════════════════════════════════════════════════════════════════
  // 2. HALF-FLIGHT BRICK ENTRANCE STAIRS VESTIBULE & RETURN PORTALS (South)
  // ═══════════════════════════════════════════════════════════════════════
  const brickStepMat = makeBrickMat('red', 3, 1);
  const oakNosingMat = makeWoodMat('walnut', 2, 1, 0.74, 0.06);

  // Generous 9.6m wide brick vestibule landing (z: 6.56..7.38, y = 0.36) behind spawn (z = 5.8)
  const landY = 0.36;
  b.addBox(9.6, landY, 0.84, 0, landY / 2, 6.98, brickStepMat, { receiveShadow: true, castShadow: false });
  b.addPlatform(-4.8, 4.8, 6.56, 7.42, landY);
  // Step 2 (z: 6.38..6.56, y = 0.24)
  b.addBox(9.6, 0.24, 0.2, 0, 0.12, 6.47, brickStepMat, { receiveShadow: true, castShadow: false });
  b.addBox(9.64, 0.032, 0.22, 0, 0.232, 6.47, oakNosingMat, { castShadow: false });
  // Step 1 (z: 6.20..6.38, y = 0.12)
  b.addBox(9.6, 0.12, 0.2, 0, 0.06, 6.29, brickStepMat, { receiveShadow: true, castShadow: false });
  b.addBox(9.64, 0.032, 0.22, 0, 0.112, 6.29, oakNosingMat, { castShadow: false });
  // Landing front oak nosing lip
  b.addBox(9.64, 0.035, 0.08, 0, landY - 0.014, 6.59, oakNosingMat, { castShadow: false });

  // Smooth stair ramp zone matching brick steps so walking backward climbs smoothly!
  b.stairs.push({
    minX: -4.75,
    maxX: 4.75,
    minZ: 6.16,
    maxZ: 6.62,
    axis: 'z',
    startCoord: 6.2,
    endCoord: 6.58,
    startY: 0,
    endY: landY,
  });

  // Low brick cheek-walls + polished brass entrance handrails flanking vestibule
  for (const side of [-1, 1]) {
    const wx = side * 4.9;
    b.addBox(0.22, 0.92, 1.24, wx, 0.46, 6.78, brickStepMat, { collide: true });
    b.addBox(0.28, 0.06, 1.3, wx, 0.94, 6.78, oakNosingMat, { castShadow: false });
    // Brass handrail rising gracefully along inside edge of cheek wall (6.16, 0.92) -> (6.74, 1.22)
    const railSlope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.66, 12),
      brassMat
    );
    railSlope.rotation.x = Math.PI / 2 - Math.atan2(0.3, 0.58);
    railSlope.position.set(side * 4.72, 1.07, 6.45);
    const railPostLow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.032, 0.92, 12),
      brassMat
    );
    railPostLow.position.set(side * 4.72, 0.46, 6.16);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), brassMat);
    finial.position.set(side * 4.72, 0.94, 6.16);
    const railTopBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.65, 12),
      brassMat
    );
    railTopBar.rotation.x = Math.PI / 2;
    railTopBar.position.set(side * 4.72, 1.2, 7.05);
    const railPostHi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.03, 0.86, 12),
      brassMat
    );
    railPostHi.position.set(side * 4.72, landY + 0.43, 6.74);
    b.group.add(railSlope, railPostLow, finial, railTopBar, railPostHi);
  }

  // Brick pilasters framing entrance portal bay
  b.addBox(0.32, H, 0.22, -4.92, H / 2, 7.34, brickStepMat, { collide: false });
  b.addBox(0.32, H, 0.22, 0, H / 2, 7.34, brickStepMat, { collide: false });
  b.addBox(0.32, H, 0.22, 4.92, H / 2, 7.34, brickStepMat, { collide: false });

  // Return Portal 1: HIMYM 3-Door Foyer
  b.addPortalDoor({
    id: 'himym_bar_to_foyer',
    target: 'himym',
    label: '← HIMYM 3-DOOR FOYER',
    x: -3.2,
    y: landY,
    z: 7.25,
    rotationY: Math.PI,
    width: 1.44,
    height: 2.34,
    doorColor: 0x3e2416,
    accentColor: 0xeab308,
    plaqueText: '← HIMYM FOYER',
    plaqueSub: '3-DOOR HALL · APT 4C',
  });

  // Return Portal 2: Stage 99 Hub
  b.addPortalDoor({
    id: 'himym_bar_to_hub',
    target: 'hub',
    label: 'EXIT · STAGE 99',
    x: 3.2,
    y: landY,
    z: 7.25,
    rotationY: Math.PI,
    width: 1.44,
    height: 2.34,
    doorColor: 0x4b1c20,
    accentColor: 0xf6b73c,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'SOUNDSTAGE HUB',
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 3. AUTHENTIC RED TUFTED CORNER BOOTH (LEFT: x: -5.4, z: -0.8..3.2)
  // ═══════════════════════════════════════════════════════════════════════
  const platY = 0.14;
  // Raised dark wood platform (low step — cleanly walkable!)
  b.addBox(4.52, platY, 4.24, -6.1, platY / 2, 1.2, platformWoodMat, {
    receiveShadow: true,
    castShadow: false,
  });
  b.addPlatform(-8.36, -3.84, -0.92, 3.32, platY);
  // Crisp brass step nosing trim along open sides of platform
  b.addBox(0.036, 0.022, 4.26, -3.855, platY - 0.008, 1.2, brassMat, { castShadow: false });
  b.addBox(4.52, 0.022, 0.036, -6.1, platY - 0.008, -0.905, brassMat, { castShadow: false });
  b.addBox(4.52, 0.022, 0.036, -6.1, platY - 0.008, 3.305, brassMat, { castShadow: false });

  // Warm subtle recessed amber kick-glow beneath platform edge
  const platGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffb85c,
    emissive: new THREE.Color(0xff9c3d),
    emissiveIntensity: 0.72,
    roughness: 0.4,
  });
  shelfLedMats.push(platGlowMat);
  b.addBox(0.02, 0.02, 4.18, -3.86, 0.03, 1.2, platGlowMat, { castShadow: false });

  // Framed dark wood partition walls (North z = -0.82, South z = +3.22) topped with solid brass rails!
  for (const [pz, pSign] of [[-0.82, -1], [3.22, 1]] as const) {
    // Panel body
    b.addBox(4.36, 1.28, 0.16, -6.18, platY + 0.64, pz, barMahoganyMat, {
      collide: false,
      receiveShadow: true,
    });
    // Raised molding panels facing OUT into the pub
    for (let i = 0; i < 4; i++) {
      const mx = -7.78 + i * 1.06;
      b.addBox(0.86, 0.88, 0.032, mx, platY + 0.66, pz + pSign * 0.085, barTrimMat, { castShadow: false });
      b.addBox(0.68, 0.7, 0.02, mx, platY + 0.66, pz + pSign * 0.095, wainscotMat, { castShadow: false });
    }
    // Overhanging beveled mahogany cap rail
    b.addBox(4.42, 0.07, 0.22, -6.18, platY + 1.315, pz, barTrimMat, { castShadow: false });
    // Chunky square mahogany aisle newel post + brass finial ball
    b.addBox(0.2, 1.4, 0.22, -3.96, platY + 0.7, pz, barMahoganyMat, { collide: false });
    b.addBox(0.24, 0.06, 0.26, -3.96, platY + 1.42, pz, barTrimMat, { castShadow: false });
    const postBall = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), brassMat);
    postBall.position.set(-3.96, platY + 1.5, pz);
    b.group.add(postBall);
    // Double brass privacy rail spanning top of partition wall
    for (const ry of [platY + 1.48, platY + 1.6]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 4.3, 12), brassMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(-6.15, ry, pz);
      b.group.add(rail);
    }
    for (const sx of [-7.95, -6.85, -5.75, -4.65]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.29, 10), brassMat);
      st.position.set(sx, platY + 1.48, pz);
      b.group.add(st);
    }
    b.mapWalls.push({ x1: -8.36, z1: pz, x2: -3.9, z2: pz, color: '#7f1d1d', floor: 0 });
  }

  // Seamless Continuous Joined U-Shaped Tufted Burgundy Leather Banquettes (ZERO gaps!)
  // Plinth toe-kicks resting flush on platY = 0.14
  b.addBox(0.96, 0.14, 3.88, -7.84, platY + 0.07, 1.2, beamMat);
  b.addBox(4.2, 0.14, 0.96, -6.22, platY + 0.07, -0.26, beamMat);
  b.addBox(4.2, 0.14, 0.96, -6.22, platY + 0.07, 2.66, beamMat);

  // Brass kick-trim strip at front of plinth
  b.addBox(0.02, 0.025, 1.9, -7.35, platY + 0.03, 1.2, brassMat, { castShadow: false });
  b.addBox(3.16, 0.025, 0.02, -5.7, platY + 0.03, 0.22, brassMat, { castShadow: false });
  b.addBox(3.16, 0.025, 0.02, -5.7, platY + 0.03, 2.18, brassMat, { castShadow: false });

  // Seat deck bases (exact butt-joint at z = 0.26 and z = 2.14 — NO gaps, NO z-fighting!)
  const seatTopY = platY + 0.48; // 0.62
  const seatH = 0.34;
  const seatCenterY = seatTopY - seatH / 2;
  // West center seat (strictly z: 0.26 .. 2.14)
  b.addBox(0.78, seatH, 1.88, -7.67, seatCenterY, 1.2, burgundyLeatherMat);
  // North seat (x: -8.06 .. -4.10, z: -0.46 .. 0.26) — wraps seamlessly into NW corner!
  b.addBox(3.96, seatH, 0.72, -6.08, seatCenterY, -0.1, burgundyLeatherMat);
  // South seat (x: -8.06 .. -4.10, z: 2.14 .. 2.86) — wraps seamlessly into SW corner!
  b.addBox(3.96, seatH, 0.72, -6.08, seatCenterY, 2.5, burgundyLeatherMat);

  // Rounded front seat bullnose bolsters (softly mitered spheres in corners!)
  const westRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 1.92, 16),
    burgundyLeatherMat
  );
  westRoll.rotation.x = Math.PI / 2;
  westRoll.position.set(-7.28, seatTopY - 0.095, 1.2);
  const northRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 3.18, 16),
    burgundyLeatherMat
  );
  northRoll.rotation.z = Math.PI / 2;
  northRoll.position.set(-5.69, seatTopY - 0.095, 0.26);
  const southRoll = northRoll.clone();
  southRoll.position.set(-5.69, seatTopY - 0.095, 2.14);
  const cornerRollNW = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), burgundyLeatherMat);
  cornerRollNW.position.set(-7.28, seatTopY - 0.095, 0.26);
  const cornerRollSW = cornerRollNW.clone();
  cornerRollSW.position.set(-7.28, seatTopY - 0.095, 2.14);
  b.group.add(westRoll, northRoll, southRoll, cornerRollNW, cornerRollSW);

  // Slight plush seat cushion crown pads along the U-bench
  for (let i = 0; i < 3; i++) {
    b.addBox(0.7, 0.032, 0.59, -7.65, seatTopY + 0.012, 0.58 + i * 0.62, burgundyLeatherMat, { castShadow: false });
  }
  for (let i = 0; i < 5; i++) {
    b.addBox(0.74, 0.032, 0.66, -7.66 + i * 0.78, seatTopY + 0.012, -0.09, burgundyLeatherMat, { castShadow: false });
    b.addBox(0.74, 0.032, 0.66, -7.66 + i * 0.78, seatTopY + 0.012, 2.49, burgundyLeatherMat, { castShadow: false });
  }

  // Continuous Joined Tufted Backrests (y: 0.56 .. 1.38, zero gap into corners & walls!)
  const backH = 0.82;
  const backCenterY = platY + 0.42 + backH / 2;
  const backTopY = platY + 0.42 + backH; // 1.38
  // West backrest flush against West wall
  b.addBox(0.32, backH, 3.88, -8.16, backCenterY, 1.2, burgundyLeatherMat);
  // North backrest flush against North partition (overlaps 0.02m into West backrest!)
  b.addBox(3.92, backH, 0.32, -6.06, backCenterY, -0.58, burgundyLeatherMat);
  // South backrest flush against South partition (overlaps 0.02m into West backrest!)
  b.addBox(3.92, backH, 0.32, -6.06, backCenterY, 2.98, burgundyLeatherMat);

  // Rounded plush crest top rolls meeting seamlessly in corners
  const crestW = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 3.74, 16),
    burgundyLeatherMat
  );
  crestW.rotation.x = Math.PI / 2;
  crestW.position.set(-8.16, backTopY, 1.2);
  const crestN = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 4.06, 16),
    burgundyLeatherMat
  );
  crestN.rotation.z = Math.PI / 2;
  crestN.position.set(-6.13, backTopY, -0.58);
  const crestS = crestN.clone();
  crestS.position.set(-6.13, backTopY, 2.98);
  b.group.add(crestW, crestN, crestS);

  // Sculpted plush vertical tufted leather channels & deep recessed button tufts
  const tuftBtnGeo = new THREE.SphereGeometry(0.019, 10, 8);
  const addChannelAndTufts = (
    x: number,
    z: number,
    axis: 'x' | 'z',
    faceSign: number
  ) => {
    const channel = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.56, 6, 12),
      burgundyLeatherMat
    );
    channel.scale.set(axis === 'x' ? 0.52 : 1.08, 1, axis === 'z' ? 0.52 : 1.08);
    channel.position.set(
      axis === 'x' ? x + faceSign * 0.032 : x,
      backCenterY,
      axis === 'z' ? z + faceSign * 0.032 : z
    );
    b.group.add(channel);
    // 2 diamond-row tufted buttons per channel
    for (const by of [platY + 0.72, platY + 1.02]) {
      const btn = new THREE.Mesh(tuftBtnGeo, burgundyDeepMat);
      btn.scale.set(axis === 'x' ? 0.5 : 1, 1, axis === 'z' ? 0.5 : 1);
      btn.position.set(
        axis === 'x' ? x + faceSign * 0.092 : x,
        by,
        axis === 'z' ? z + faceSign * 0.092 : z
      );
      b.group.add(btn);
    }
  };
  // West face channels (+X)
  for (let i = 0; i < 12; i++) {
    addChannelAndTufts(-8.01, -0.3 + i * 0.273, 'x', 1);
  }
  // North face channels (+Z) and South face channels (-Z)
  for (let i = 0; i < 13; i++) {
    const tx = -7.8 + i * 0.295;
    addChannelAndTufts(tx, -0.43, 'z', 1);
    addChannelAndTufts(tx, 2.83, 'z', -1);
  }

  // Smooth mahogany end-cheeks closing the east ends of North & South banquettes
  for (const ez of [-0.14, 2.54]) {
    b.addBox(0.08, 0.92, 1.06, -4.08, platY + 0.46, ez, barMahoganyMat, { castShadow: false });
    b.addBox(0.11, 0.06, 1.1, -4.08, platY + 0.93, ez, barTrimMat, { castShadow: false });
  }
  // Subtle brass nailhead trim along booth end-cheeks
  const studGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (let s = 0; s < 6; s++) {
    const sy = platY + 0.24 + s * 0.11;
    for (const sz of [0.22, 2.18]) {
      const stud = new THREE.Mesh(studGeo, brassMat);
      stud.position.set(-4.035, sy, sz);
      b.group.add(stud);
    }
  }

  // Booth Colliders (snug against bench seats & partitions, platform remains walkable!)
  b.addCollider(-8.36, -3.9, -0.92, 0.28, 0, 1.72, 'booth_north');
  b.addCollider(-8.36, -3.9, 2.12, 3.32, 0, 1.72, 'booth_south');
  b.addCollider(-8.36, -7.24, 0.2, 2.2, 0, 1.48, 'booth_west');

  // Heavy Dark Walnut Booth Table (x: -5.65, z: 1.2, top y = 0.89)
  const tblTopY = platY + 0.75; // 0.89
  b.addBox(2.62, 0.075, 1.24, -5.65, tblTopY - 0.0375, 1.2, boothWalnutMat, {
    collide: true,
    receiveShadow: true,
  });
  // Chamfered thicker edge apron molding wrapping table perimeter
  b.addBox(2.68, 0.055, 0.05, -5.65, tblTopY - 0.042, 0.565, barMahoganyMat, { castShadow: false });
  b.addBox(2.68, 0.055, 0.05, -5.65, tblTopY - 0.042, 1.835, barMahoganyMat, { castShadow: false });
  b.addBox(0.05, 0.055, 1.32, -6.975, tblTopY - 0.042, 1.2, barMahoganyMat, { castShadow: false });
  b.addBox(0.05, 0.055, 1.32, -4.325, tblTopY - 0.042, 1.2, barMahoganyMat, { castShadow: false });
  // Twin ornate cast-iron pedestal legs bolted to platform
  for (const lx of [-6.45, -4.85]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, 0.68, 16), castIronMat);
    col.position.set(lx, platY + 0.34, 1.2);
    col.castShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.05, 16), castIronMat);
    base.position.set(lx, platY + 0.025, 1.2);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 12), antiqueBrassMat);
    flange.position.set(lx, platY + 0.07, 1.2);
    b.group.add(col, base, flange);
  }

  // Props on the Gang's Booth Table: coasters, half-full amber beer glasses, olive tray, votive candle!
  addPintGlass(-6.45, tblTopY, 0.88, 0.58, false, true);
  addPintGlass(-5.85, tblTopY, 1.54, 0.42, false, true);
  addPintGlass(-5.18, tblTopY, 0.84, 0.72, true, true);
  addPintGlass(-4.72, tblTopY, 1.48, 0.5, false, true);
  addPintGlass(-6.62, tblTopY, 1.36, 0.35, false, true);

  // Extra unused MacLaren's pub coaster stack
  for (let c = 0; c < 4; c++) {
    const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.005, 18), coasterMat);
    cs.position.set(-4.65 + (c % 2) * 0.006, tblTopY + 0.0025 + c * 0.005, 1.15);
    b.group.add(cs);
  }

  // The Famous Olive Tray ("The Olive Theory"!)
  const oliveTrayGrp = new THREE.Group();
  oliveTrayGrp.position.set(-5.68, tblTopY, 1.2);
  const trayDish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.022, 24), chromeMat);
  trayDish.position.y = 0.011;
  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.008, 8, 24), chromeMat);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.021;
  oliveTrayGrp.add(trayDish, trayRim);
  const oliveMat = new THREE.MeshPhysicalMaterial({ color: 0x5d7a22, roughness: 0.25, clearcoat: 0.65 });
  const pimientoMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rad = i < 6 ? 0.068 : 0.022;
    const ol = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), oliveMat);
    ol.scale.set(1.25, 0.92, 0.92);
    ol.position.set(Math.cos(ang) * rad, 0.032, Math.sin(ang) * rad);
    ol.rotation.y = ang;
    const pim = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), pimientoMat);
    pim.position.set(Math.cos(ang) * rad + Math.cos(ang) * 0.017, 0.033, Math.sin(ang) * rad + Math.sin(ang) * 0.017);
    oliveTrayGrp.add(ol, pim);
  }
  b.group.add(oliveTrayGrp);

  // Amber glass votive candle + flickering flame
  const votiveCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.038, 0.082, 16),
    makeGlassMat(0xffa438, 0.62)
  );
  votiveCup.position.set(-5.32, tblTopY + 0.041, 1.24);
  const candleFlameMat = makeEmissiveMat(0xffd066, 1.85);
  const candleFlame = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.045, 10), candleFlameMat);
  candleFlame.position.set(-5.32, tblTopY + 0.072, 1.24);
  b.group.add(votiveCup, candleFlame);

  // Vintage brushed chrome napkin dispenser
  const napkinBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.095), chromeMat);
  napkinBox.position.set(-6.12, tblTopY + 0.07, 1.18);
  const napkinPaper = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.11, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.9 })
  );
  napkinPaper.position.set(-6.12, tblTopY + 0.09, 1.225);
  b.group.add(napkinBox, napkinPaper);

  // Subtle brass-red Easter egg beacon hovering over The Gang's Booth
  const boothBeacon = b.addEggBeacon(-5.68, tblTopY + 0.28, 1.2, 0xef4444);
  trackBeacon(boothBeacon);

  b.addInteractable({
    id: 'himym_booth',
    label: "The Gang's Booth",
    actionHint: 'Inspect Booth',
    object: oliveTrayGrp,
    maxDistance: 4.0,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('himym_booth', "The Gang's Booth", 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_booth_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: "The Gang's Booth",
        quote: '“Whatever you do in this life, it’s not legendary unless your friends are there to see it.”',
        description:
          'Modeled after McGee’s Pub on West 55th Street in Manhattan — nine seasons of slap bets, olive theories, interventions, blue French horns, and midnight legends happened right around this walnut table beneath the emerald Tiffany lamps.',
        accent: '#ef4444',
      });
    },
  });

  // 2 Hanging Emerald Blender Tiffany Lamps over the corner booth (anchored flush to H = 3.6!)
  addHangingTiffany(-6.35, 2.26, 1.2, 1.08);
  addHangingTiffany(-4.85, 2.26, 1.2, 1.08);

  // Iconic Yellow Umbrella resting in dark iron stand beside the south end of the booth!
  const umbStandGrp = new THREE.Group();
  umbStandGrp.position.set(-3.48, 0, 3.05);
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 16), castIronMat);
  standBase.position.y = 0.02;
  const standBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.56, 16, 1, true), castIronMat);
  standBody.position.y = 0.28;
  const standRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 8, 20), antiqueBrassMat);
  standRim.rotation.x = Math.PI / 2;
  standRim.position.y = 0.56;
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.04 });
  const umbCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.72, 12), yellowMat);
  umbCanopy.rotation.x = Math.PI;
  umbCanopy.rotation.z = 0.14;
  umbCanopy.position.set(0.03, 0.52, 0.0);
  const umbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8), castIronMat);
  umbShaft.rotation.z = 0.14;
  umbShaft.position.set(0.08, 0.94, 0);
  const umbHook = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 16, Math.PI), barTrimMat);
  umbHook.position.set(0.135, 1.07, 0);
  umbHook.rotation.z = 0.14;
  umbStandGrp.add(standBase, standBody, standRim, umbCanopy, umbShaft, umbHook);
  b.group.add(umbStandGrp);
  b.addCollider(-3.68, -3.28, 2.85, 3.25, 0, 1.05);
  b.addInteractable({
    id: 'himym_bar_umbrella',
    label: 'Forgotten Yellow Umbrella',
    actionHint: 'Inspect Umbrella',
    object: umbCanopy,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.openInspect({
        id: 'himym_bar_umbrella_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'The Yellow Umbrella',
        quote: '“It’s a classic St. Patrick’s Day story waiting to happen.”',
        description:
          'Left behind by a certain bass player right near the booth entrance. Wait a minute — isn’t that the one with the tiny initials TM on the handle?',
        accent: '#eab308',
      });
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 4. LONG MAHOGANY BAR (RIGHT: x: 2.2..7.8, z: -5.2..3.8)
  // ═══════════════════════════════════════════════════════════════════════
  // Main front bar wall (smooth fine-grain mahogany — ZERO plank-grid glitter!)
  b.addBox(0.84, 1.04, 9.0, 2.68, 0.52, -0.7, barMahoganyMat, { collide: true, receiveShadow: true });
  // Dark ebony recessed toe-kick skirt
  b.addBox(0.12, 0.15, 9.0, 2.22, 0.075, -0.7, beamMat, { castShadow: false });

  // 6 Recessed raised mahogany molding bays + 7 fluted pilasters with brass trim shoes
  const bayCount = 6;
  const barStartZ = -5.2;
  const barLen = 9.0;
  const barBayW = barLen / bayCount; // 1.5m
  for (let i = 0; i <= bayCount; i++) {
    const pz = barStartZ + i * barBayW;
    b.addBox(0.085, 0.92, 0.16, 2.24, 0.58, pz, barMahoganyMat, { castShadow: false });
    b.addBox(0.105, 0.09, 0.19, 2.24, 0.17, pz, antiqueBrassMat, { castShadow: false });
    b.addBox(0.105, 0.06, 0.19, 2.24, 0.99, pz, barTrimMat, { castShadow: false });
  }
  for (let i = 0; i < bayCount; i++) {
    const bz = barStartZ + (i + 0.5) * barBayW;
    // Outer chamfer frame
    b.addBox(0.04, 0.72, 1.18, 2.25, 0.59, bz, barTrimMat, { castShadow: false });
    // Deep recessed panel
    b.addBox(0.032, 0.56, 0.98, 2.238, 0.59, bz, wainscotMat, { castShadow: false });
    // Raised center fielded panel
    b.addBox(0.048, 0.42, 0.82, 2.232, 0.59, bz, barMahoganyMat, { castShadow: false });
  }

  // Thick overhanging oil-rubbed mahogany bartop (y: 1.04..1.12, overhang west to x = 2.0)
  b.addBox(1.32, 0.08, 9.26, 2.66, 1.08, -0.7, barTopMat, { collide: false, receiveShadow: true });
  // Smooth bullnose rounded front rail along x = 2.0
  const bullnose = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 9.28, 16), barTopMat);
  bullnose.rotation.x = Math.PI / 2;
  bullnose.position.set(2.0, 1.08, -0.7);
  b.group.add(bullnose);

  // Bar L-Returns closing North & South ends smoothly toward back-bar
  // North return (closed into backbar end)
  b.addBox(4.85, 1.04, 0.72, 5.1, 0.52, -4.92, barMahoganyMat, { collide: true });
  b.addBox(5.0, 0.08, 0.92, 5.1, 1.08, -4.92, barTopMat, { collide: false });
  // South return with brass bar-flap pass-through on the east side
  b.addBox(3.15, 1.04, 0.72, 4.25, 0.52, 3.48, barMahoganyMat, { collide: true });
  b.addBox(3.32, 0.08, 0.92, 4.25, 1.08, 3.48, barTopMat, { collide: false });
  // Front molding detail on South return facing spawn!
  for (let i = 0; i < 2; i++) {
    b.addBox(1.18, 0.7, 0.04, 3.55 + i * 1.4, 0.58, 3.85, barTrimMat, { castShadow: false });
    b.addBox(0.96, 0.52, 0.03, 3.55 + i * 1.4, 0.58, 3.87, wainscotMat, { castShadow: false });
  }

  // Polished Brass Footrail along west front of bar (x = 1.96, y = 0.21)
  const footrail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 8.8, 16), brassMat);
  footrail.rotation.x = Math.PI / 2;
  footrail.position.set(1.96, 0.21, -0.7);
  b.group.add(footrail);
  for (let i = 0; i <= bayCount; i++) {
    const fz = -5.0 + i * (8.6 / bayCount);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 10), brassMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(2.1, 0.21, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.21, 10), brassMat);
    post.position.set(1.96, 0.105, fz);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.016, 12), brassMat);
    flange.position.set(1.96, 0.008, fz);
    b.group.add(arm, post, flange);
  }

  // Minimap visual guide for bar footprint
  b.mapWalls.push(
    { x1: 2.26, z1: -5.2, x2: 2.26, z2: 3.8, color: '#92400e', floor: 0 },
    { x1: 2.26, z1: -5.2, x2: 7.5, z2: -5.2, color: '#92400e', floor: 0 },
    { x1: 2.26, z1: 3.8, x2: 5.8, z2: 3.8, color: '#92400e', floor: 0 }
  );

  // Bartender Behind-Bar Service Island (low y = 0.94 so sightline to liquor bottles stays 100% open!)
  b.addBox(0.86, 0.92, 5.2, 5.25, 0.46, -0.7, barMahoganyMat, { collide: true });
  b.addBox(0.96, 0.055, 5.32, 5.25, 0.945, -0.7, steelHousingMat, { collide: false });
  // Low stainless ice-well & glass washer tucked behind front bar
  b.addBox(0.56, 0.88, 6.2, 3.45, 0.44, -0.7, chromeMat, { collide: true });
  // Gleaming brass-banded wooden draft beer kegs under work island shelf
  for (const kz of [-2.4, -1.6, 0.2, 1.0]) {
    const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.56, 16), chromeMat);
    keg.position.set(5.25, 1.24, kz);
    // Wait: stack only 2 compact mini-kegs on far ends so center view of bottles is crystal clear!
    if (kz === -2.4 || kz === 1.0) {
      keg.scale.set(0.75, 0.65, 0.75);
      keg.position.set(5.25, 1.15, kz);
      b.group.add(keg);
    }
  }
  // Vintage brass cash register on north bar work counter
  const regGrp = new THREE.Group();
  regGrp.position.set(2.74, 1.12, -3.95);
  regGrp.rotation.y = -Math.PI / 2;
  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.34), antiqueBrassMat);
  regBase.position.y = 0.07;
  const regBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.26), antiqueBrassMat);
  regBody.position.set(0, 0.26, -0.02);
  const regFlag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.03), antiqueBrassMat);
  regFlag.position.set(0, 0.44, -0.02);
  regGrp.add(regBase, regBody, regFlag);
  b.group.add(regGrp);

  // Bartop rubber spill mats, pint glasses & brass pub bell
  for (const mz of [-2.9, -0.4, 2.2]) {
    b.addBox(0.22, 0.012, 0.52, 2.22, 1.126, mz, rubberMat, { castShadow: false });
  }
  addPintGlass(2.18, 1.12, -3.15, 0.76, false, true);
  addPintGlass(2.22, 1.12, -0.15, 0.64, true, true);
  addPintGlass(2.2, 1.12, 2.35, 0.82, false, true);
  const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 14), brassMat);
  bellBase.position.set(2.26, 1.14, 1.75);
  const bellDome = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), brassMat);
  bellDome.position.set(2.26, 1.145, 1.75);
  b.group.add(bellBase, bellDome);

  // 2 Blender pub_tap_towers (facing West -X toward stools!) + Interactive Pour-a-Pint Stations
  const pintStations: PintStation[] = [];
  const towerPositions: Array<[number, number, string]> = [
    [2.52, -2.05, 'himym_tap_tower_n'],
    [2.52, 0.95, 'himym_tap_tower_s'],
  ];
  for (const [tx, tz, tid] of towerPositions) {
    const tower = b.models.spawnModel('pub_tap_tower', {
      position: [tx, 1.12, tz],
      rotationY: -Math.PI / 2,
      scale: 1.22,
    });
    b.group.add(tower);
    // Stainless drip tray directly beneath forward faucets
    b.addBox(0.28, 0.022, 0.64, tx - 0.24, 1.131, tz, chromeMat, { castShadow: false });
    // Sculpted pint glass sitting dead-center directly beneath the faucet nozzle
    const p = addPintGlass(tx - 0.175, 1.142, tz - 0.067, 0.55, tid.endsWith('s'), false);
    pintStations.push({
      group: p.group,
      liquid: p.liquid,
      foam: p.foam,
      baseY: 1.142,
      pulse: 0,
    });
    const stationIdx = pintStations.length - 1;
    b.addInteractable({
      id: tid,
      label: "MacLaren's Draft Tap Tower",
      actionHint: 'Pour a Pint',
      object: tower,
      maxDistance: 3.6,
      onInteract: (ic) => {
        ic.playSfx('pour');
        const total = ic.incrementMiniScore('Pints Poured', 1);
        pintStations[stationIdx].pulse = 1.0;
        const msg = POUR_TOASTS[(total - 1) % POUR_TOASTS.length];
        ic.showToast(`Fresh Pint #${total}!`, `${msg} · Pints Poured: ${total}`, 2.8);
      },
    });
  }

  // 6 Red-Topped Blender Barstools neatly spaced along West side of bar (x: 1.55)
  const stoolZs = [-4.45, -2.95, -1.45, 0.05, 1.55, 3.05];
  for (const sz of stoolZs) {
    b.group.add(
      b.models.spawnModel('barstool', {
        position: [1.55, 0, sz],
        rotationY: -Math.PI / 2,
      })
    );
    b.addCollider(1.34, 1.76, sz - 0.2, sz + 0.2, 0, 0.8);
  }

  // 3 Hanging Emerald Blender Tiffany Lamps above the mahogany bar (anchored flush to H = 3.6!)
  addHangingTiffany(2.55, 2.34, -3.4, 1.0);
  addHangingTiffany(2.55, 2.34, -0.7, 1.02);
  addHangingTiffany(2.55, 2.34, 2.0, 1.0);

  // ═══════════════════════════════════════════════════════════════════════
  // 5. MIRROR-BACKED BACK-BAR & 96 REAL 3D SHADED LIQUOR BOTTLES (x: 7.3..8.34)
  // ═══════════════════════════════════════════════════════════════════════
  // Lower mahogany credenza base
  b.addBox(1.06, 0.98, 9.0, 7.82, 0.49, -0.7, barMahoganyMat, { collide: true, receiveShadow: true });
  b.addBox(1.12, 0.06, 9.1, 7.78, 1.0, -0.7, barTopMat, { collide: false });
  // Framed cabinet doors on credenza front
  for (let i = 0; i < 6; i++) {
    const cz = -4.4 + i * 1.48;
    b.addBox(0.04, 0.68, 1.15, 7.28, 0.5, cz, barTrimMat, { castShadow: false });
  }

  // Grand smoked-silver antique mirror backing (x = 8.22, y: 1.02..2.52)
  const backMirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4248,
    metalness: 0.86,
    roughness: 0.16,
    clearcoat: 0.4,
    clearcoatRoughness: 0.15,
    envMapIntensity: 0.85,
  });
  const backMirror = new THREE.Mesh(new THREE.PlaneGeometry(8.56, 1.52), backMirrorMat);
  backMirror.position.set(8.22, 1.78, -0.7);
  backMirror.rotation.y = -Math.PI / 2;
  b.group.add(backMirror);

  // Fluted mahogany pilasters dividing back-bar mirror into 3 grand bays + cornice header
  for (const pz of [-5.04, -2.15, 0.75, 3.64]) {
    b.addBox(0.38, 1.56, 0.24, 8.1, 1.79, pz, barMahoganyMat, { castShadow: false });
    b.addBox(0.42, 0.08, 0.28, 8.1, 2.52, pz, antiqueBrassMat, { castShadow: false });
  }
  b.addBox(0.62, 0.16, 9.04, 8.02, 2.6, -0.7, barMahoganyMat, { castShadow: false });
  b.addBox(0.68, 0.05, 9.14, 7.98, 2.69, -0.7, barTrimMat, { castShadow: false });

  // 4 Tiered dark mahogany bottle shelves with subtle warm LED strips tucked underneath rear edge
  const shelfYs = [1.04, 1.41, 1.78, 2.15];
  const shelfXs = [7.62, 7.82, 7.96, 8.0];
  const underLedMat = new THREE.MeshStandardMaterial({
    color: 0xffc67d,
    emissive: new THREE.Color(0xffaa4d),
    emissiveIntensity: 0.82,
    roughness: 0.4,
  });
  shelfLedMats.push(underLedMat);

  for (let s = 0; s < shelfYs.length; s++) {
    const sy = shelfYs[s];
    const sx = shelfXs[s];
    const sDepth = s === 0 ? 0.56 : 0.38;
    b.addBox(sDepth, 0.036, 8.46, sx, sy, -0.7, barMahoganyMat, { castShadow: false });
    // Subtle warm brass lip trim on front of shelf
    b.addBox(0.02, 0.022, 8.46, sx - sDepth / 2 + 0.008, sy, -0.7, antiqueBrassMat, { castShadow: false });
    // Subtle warm LED strip tucked cleanly UNDER rear edge of upper shelves (backlights glass gently!)
    if (s > 0) {
      b.addBox(0.024, 0.016, 8.3, 8.15, sy - 0.026, -0.7, underLedMat, { castShadow: false });
    }
  }

  // ── 96 Sculpted 3D Shaded Liquor Bottles (body + shoulder + neck + foil cap + parchment label!) ──
  // Realistic translucent glass colors: amber whiskey, emerald gin, ruby vermouth, dark stout, clear vodka
  const spiritColors = [
    0x9e4f12, // amber Irish whiskey
    0x186334, // emerald gin
    0x7d1620, // ruby vermouth
    0x24120a, // dark aged rum / stout
    0xc8d4da, // clear vodka glass
    0xb86819, // golden scotch
    0x1f7540, // green chartreuse / liqueur
    0x5c1118, // vintage red wine
  ];
  const capPalette = [0xd4af37, 0xb87333, 0x7f1d1d, 0x1a1a1d, 0xd4d8de, 0xc9a038];
  const labelPalette = [0xe8dcc2, 0x1e1d1a, 0xdccaa4, 0x3b2a1e, 0xd5dfd2, 0xe5d3a8];

  const MAX_BOTTLES = 96;
  const glassBottleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.06,
    ior: 1.52,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
    transparent: true,
    opacity: 0.88,
    depthWrite: true,
  });
  const foilCapMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.86,
  });
  const paperLabelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
  });

  // Unit geometries scaled per bottle instance for tall/squat silhouette variety!
  const bBodyGeo = new THREE.CylinderGeometry(0.044, 0.046, 0.18, 12);
  const bShoulderGeo = new THREE.CylinderGeometry(0.017, 0.044, 0.055, 12);
  const bNeckGeo = new THREE.CylinderGeometry(0.015, 0.017, 0.075, 10);
  const bCapGeo = new THREE.CylinderGeometry(0.0168, 0.0168, 0.032, 10);
  const bLabelGeo = new THREE.CylinderGeometry(0.0468, 0.0472, 0.082, 12);

  const imBodies = new THREE.InstancedMesh(bBodyGeo, glassBottleMat, MAX_BOTTLES);
  const imShoulders = new THREE.InstancedMesh(bShoulderGeo, glassBottleMat, MAX_BOTTLES);
  const imNecks = new THREE.InstancedMesh(bNeckGeo, glassBottleMat, MAX_BOTTLES);
  const imCaps = new THREE.InstancedMesh(bCapGeo, foilCapMat, MAX_BOTTLES);
  const imLabels = new THREE.InstancedMesh(bLabelGeo, paperLabelMat, MAX_BOTTLES);

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  let bIdx = 0;

  // 4 tiers x 24 bottles per tier = 96 sculpted realistic 3D bottles!
  for (let s = 0; s < shelfYs.length; s++) {
    const syTop = shelfYs[s] + 0.018;
    const baseBx = shelfXs[s];
    for (let k = 0; k < 24 && bIdx < MAX_BOTTLES; k++) {
      // Cluster neatly inside the 3 mirror bays (skipping pilaster centers at -2.15 and 0.75)
      const bay = Math.floor(k / 8); // 0, 1, 2
      const posInBay = k % 8; // 0..7
      const bayStart = bay === 0 ? -4.74 : bay === 1 ? -1.85 : 1.05;
      const bz = bayStart + posInBay * 0.31 + ((bIdx % 3) - 1) * 0.018;
      // Subtle front/back row stagger for rich realistic bar shelf depth
      const bx = baseBx + ((k + s) % 2 === 0 ? -0.065 : 0.045);

      const hMul = 0.85 + ((bIdx * 19 + s * 7) % 6) * 0.075;
      const rMul = (bIdx % 5 === 0) ? 1.18 : (bIdx % 3 === 0 ? 0.92 : 1.0);
      const bodyH = 0.18 * hMul;
      const shH = 0.055 * (0.85 + (bIdx % 3) * 0.12);
      const neckH = 0.075 * (0.8 + ((bIdx * 11) % 4) * 0.12);

      // Bottle glass tint (pure realistic spirit palette!)
      tmpCol.setHex(spiritColors[(bIdx * 3 + s * 5) % spiritColors.length]);

      // Body
      dummy.position.set(bx, syTop + bodyH / 2, bz);
      dummy.rotation.set(0, (bIdx * 0.7) % Math.PI, 0);
      dummy.scale.set(rMul, hMul, rMul);
      dummy.updateMatrix();
      imBodies.setMatrixAt(bIdx, dummy.matrix);
      imBodies.setColorAt(bIdx, tmpCol);

      // Tapered Shoulder
      dummy.position.set(bx, syTop + bodyH + shH / 2 - 0.002, bz);
      dummy.scale.set(rMul, shH / 0.055, rMul);
      dummy.updateMatrix();
      imShoulders.setMatrixAt(bIdx, dummy.matrix);
      imShoulders.setColorAt(bIdx, tmpCol);

      // Slender Neck
      dummy.position.set(bx, syTop + bodyH + shH + neckH / 2 - 0.004, bz);
      dummy.scale.set(0.95 + (rMul - 1) * 0.3, neckH / 0.075, 0.95 + (rMul - 1) * 0.3);
      dummy.updateMatrix();
      imNecks.setMatrixAt(bIdx, dummy.matrix);
      imNecks.setColorAt(bIdx, tmpCol);

      // Foil Cap / Cork Closure
      dummy.position.set(bx, syTop + bodyH + shH + neckH + 0.006, bz);
      dummy.scale.set(0.95 + (rMul - 1) * 0.3, 1, 0.95 + (rMul - 1) * 0.3);
      dummy.updateMatrix();
      imCaps.setMatrixAt(bIdx, dummy.matrix);
      tmpCol.setHex(capPalette[(bIdx * 7 + s) % capPalette.length]);
      imCaps.setColorAt(bIdx, tmpCol);

      // Wraparound Parchment Label
      dummy.position.set(bx, syTop + bodyH * 0.44, bz);
      dummy.scale.set(rMul, 0.8 + (hMul - 0.85) * 0.65, rMul);
      dummy.updateMatrix();
      imLabels.setMatrixAt(bIdx, dummy.matrix);
      tmpCol.setHex(labelPalette[(bIdx * 5 + s * 2) % labelPalette.length]);
      imLabels.setColorAt(bIdx, tmpCol);

      bIdx += 1;
    }
  }

  for (const im of [imBodies, imShoulders, imNecks, imCaps, imLabels]) {
    im.count = bIdx;
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = true;
    b.group.add(im);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 6. FRONT-FACED NEON "MACLAREN'S PUB" SIGN (Dark Steel Box + Single Plane!)
  // ═══════════════════════════════════════════════════════════════════════
  const neonTex = createSignTexture('maclarens_pub_front_neon', 1024, 256, (c, cw, ch) => {
    c.fillStyle = '#0c0908';
    c.fillRect(0, 0, cw, ch);
    // Clean emerald neon outer border
    c.strokeStyle = '#22c55e';
    c.lineWidth = 9;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    // Warm gold inner hairline border
    c.strokeStyle = '#eab308';
    c.lineWidth = 3;
    c.strokeRect(28, 28, cw - 56, ch - 56);

    // Classic Irish shamrock icons left & right
    for (const sx of [98, cw - 98]) {
      c.fillStyle = '#22c55e';
      c.beginPath();
      c.arc(sx, ch / 2 - 15, 16, 0, Math.PI * 2);
      c.arc(sx - 14, ch / 2 + 5, 16, 0, Math.PI * 2);
      c.arc(sx + 14, ch / 2 + 5, 16, 0, Math.PI * 2);
      c.fill();
      c.fillRect(sx - 3, ch / 2 + 16, 6, 20);
    }

    // Crisp gold typography (NO bloom blur overload)
    c.shadowColor = '#d97706';
    c.shadowBlur = 14;
    c.fillStyle = '#ffe59c';
    c.font = 'bold 88px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText("MACLAREN'S", cw / 2, ch * 0.42);

    c.shadowColor = '#22c55e';
    c.shadowBlur = 10;
    c.fillStyle = '#4ade80';
    c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    c.fillText('PUB  ·  EST. 1995  ·  NEW YORK', cw / 2, ch * 0.76);
  });

  const signGrp = new THREE.Group();
  signGrp.position.set(8.29, 3.02, -0.7);
  signGrp.rotation.y = -Math.PI / 2;
  // Dark steel box housing (sides/back stay matte dark metal — ZERO warped text!)
  const signHousing = new THREE.Mesh(
    new THREE.BoxGeometry(4.42, 1.04, 0.14),
    steelHousingMat
  );
  signGrp.add(signHousing);
  // Single front-facing PlaneGeometry face with crisp emissiveIntensity: 1.15
  const neonFaceMat = new THREE.MeshStandardMaterial({
    map: neonTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: neonTex,
    emissiveIntensity: 1.15,
    roughness: 0.25,
    metalness: 0.08,
  });
  const neonFace = new THREE.Mesh(new THREE.PlaneGeometry(4.26, 0.9), neonFaceMat);
  neonFace.position.z = 0.074;
  signGrp.add(neonFace);
  // Brass mounting standoffs linking housing top to ceiling beam line
  for (const bx of [-1.8, 1.8]) {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), castIronMat);
    brace.position.set(bx, 0.56, 0);
    signGrp.add(brace);
  }
  b.group.add(signGrp);

  // ═══════════════════════════════════════════════════════════════════════
  // 7. VINTAGE JUKEBOX (West Wall), DARTBOARD & CHALKBOARD MENU (North Wall)
  // ═══════════════════════════════════════════════════════════════════════
  // Vintage glowing neon Blender jukebox flush against West wainscoting (x = -8.00, z = -3.35)
  const jukebox = b.models.spawnModel('jukebox', {
    position: [-8.0, 0, -3.35],
    rotationY: Math.PI / 2,
    scale: 1.12,
  });
  b.group.add(jukebox);
  b.addCollider(-8.36, -7.62, -3.86, -2.84, 0, 1.68, 'jukebox');
  let jukeIdx = 0;
  const jukeLight = b.addPointLight(-7.05, 1.38, -3.35, JUKEBOX_GLOW_COLORS[0], 6.8, 8.5);

  b.addInteractable({
    id: 'himym_jukebox',
    label: "MacLaren's Vintage Jukebox",
    actionHint: 'Next Track',
    object: jukebox,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('vinyl');
      jukeIdx = (jukeIdx + 1) % JUKEBOX_TRACKS.length;
      jukeLight.color.setHex(JUKEBOX_GLOW_COLORS[jukeIdx]);
      ic.showToast('Now Playing on the Jukebox', JUKEBOX_TRACKS[jukeIdx], 3.0);
    },
  });

  // Interactive Dartboard on North wall (x = -2.0, y = 1.78, z = -7.32, clear open throw lane!)
  const dartGrp = new THREE.Group();
  dartGrp.position.set(-2.0, 1.78, -7.32);
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.86, 0.07), barMahoganyMat);
  const cabScoreTexL = createSignTexture('himym_dart_score_l', 160, 360, (c, cw, ch) => {
    c.fillStyle = '#18241d';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#c89e4b';
    c.lineWidth = 4;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#f8f0dc';
    c.font = 'bold 28px monospace';
    c.textAlign = 'center';
    c.fillText('TED', cw / 2, 48);
    c.fillText('301', cw / 2, 92);
    c.fillText('241', cw / 2, 134);
    c.fillText('181', cw / 2, 176);
    c.fillStyle = '#fde68a';
    c.fillText('CRICKET', cw / 2, 240);
    c.fillText('20  X', cw / 2, 282);
    c.fillText('19  /', cw / 2, 318);
  });
  const cabScoreTexR = createSignTexture('himym_dart_score_r', 160, 360, (c, cw, ch) => {
    c.fillStyle = '#18241d';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#c89e4b';
    c.lineWidth = 4;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#f8f0dc';
    c.font = 'bold 28px monospace';
    c.textAlign = 'center';
    c.fillText('BARNEY', cw / 2, 48);
    c.fillText('501', cw / 2, 92);
    c.fillText('BULL', cw / 2, 134);
    c.fillText('LEGEND', cw / 2, 176);
    c.fillStyle = '#4ade80';
    c.fillText('HIGH:', cw / 2, 240);
    c.fillText('180!', cw / 2, 284);
  });
  const cabDoorL = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.82, 0.03),
    [barMahoganyMat, barMahoganyMat, barMahoganyMat, barMahoganyMat, new THREE.MeshStandardMaterial({ map: cabScoreTexL, roughness: 0.85 }), barMahoganyMat]
  );
  cabDoorL.position.set(-0.54, 0, 0.11);
  cabDoorL.rotation.y = 0.42;
  const cabDoorR = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.82, 0.03),
    [barMahoganyMat, barMahoganyMat, barMahoganyMat, barMahoganyMat, new THREE.MeshStandardMaterial({ map: cabScoreTexR, roughness: 0.85 }), barMahoganyMat]
  );
  cabDoorR.position.set(0.54, 0, 0.11);
  cabDoorR.rotation.y = -0.42;
  dartGrp.add(cabBack, cabDoorL, cabDoorR);

  const dartTex = createSignTexture('himym_bar_dartboard', 512, 512, (c, cw, ch) => {
    const cx = cw / 2;
    const cy = ch / 2;
    c.fillStyle = '#0e0f12';
    c.fillRect(0, 0, cw, ch);
    const nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    for (let i = 0; i < 20; i++) {
      const a0 = (i / 20) * Math.PI * 2 - Math.PI / 2 - Math.PI / 20;
      const a1 = a0 + (Math.PI * 2) / 20;
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, 200, a0, a1);
      c.fillStyle = i % 2 === 0 ? '#dc2626' : '#15803d';
      c.fill();
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, 182, a0, a1);
      c.fillStyle = i % 2 === 0 ? '#111827' : '#f3e5c0';
      c.fill();
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, 122, a0, a1);
      c.fillStyle = i % 2 === 0 ? '#dc2626' : '#15803d';
      c.fill();
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, 104, a0, a1);
      c.fillStyle = i % 2 === 0 ? '#111827' : '#f3e5c0';
      c.fill();
      const am = (a0 + a1) / 2;
      c.fillStyle = '#f8fafc';
      c.font = 'bold 26px Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(nums[i]), cx + Math.cos(am) * 224, cy + Math.sin(am) * 224);
    }
    c.beginPath();
    c.arc(cx, cy, 26, 0, Math.PI * 2);
    c.fillStyle = '#15803d';
    c.fill();
    c.beginPath();
    c.arc(cx, cy, 12, 0, Math.PI * 2);
    c.fillStyle = '#dc2626';
    c.fill();
  });
  const boardMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.285, 0.048, 32),
    [castIronMat, new THREE.MeshStandardMaterial({ map: dartTex, roughness: 0.78 }), castIronMat]
  );
  boardMesh.rotation.x = Math.PI / 2;
  boardMesh.position.z = 0.055;
  dartGrp.add(boardMesh);

  // Brass picture canopy lamp above dartboard
  const dartShade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.1), antiqueBrassMat);
  dartShade.position.set(0, 0.48, 0.16);
  const dartBulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.045), makeEmissiveMat(0xffdca0, 1.35));
  dartBulb.position.set(0, 0.452, 0.16);
  dartGrp.add(dartShade, dartBulb);

  // Animated 3D brass dart pinned in board
  const dartPin = new THREE.Group();
  const dartShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.16, 8), brassMat);
  dartShaft.rotation.x = Math.PI / 2;
  dartShaft.position.z = 0.08;
  const dartFlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.036, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );
  dartFlight.position.z = 0.15;
  dartPin.add(dartShaft, dartFlight);
  dartPin.position.set(0.02, 0.01, 0.075);
  dartGrp.add(dartPin);
  b.group.add(dartGrp);

  // Subtle brass floor throw line (oche) ahead of dartboard
  b.addBox(0.95, 0.008, 0.04, -2.0, 0.004, -4.92, antiqueBrassMat, { castShadow: false });

  b.addInteractable({
    id: 'himym_dartboard',
    label: "MacLaren's Dartboard",
    actionHint: 'Throw Dart',
    object: boardMesh,
    maxDistance: 4.5,
    onInteract: (ic) => {
      ic.playSfx('dart');
      const roll = Math.random();
      let pts = 20;
      let hit = 'Single 20!';
      let dx = 0.01;
      let dy = 0.16;
      if (roll > 0.72) {
        pts = 50;
        hit = 'DOUBLE BULLSEYE!!';
        dx = (Math.random() - 0.5) * 0.022;
        dy = (Math.random() - 0.5) * 0.022;
      } else if (roll > 0.44) {
        pts = 60;
        hit = 'TRIPLE 20!!';
        dx = (Math.random() - 0.5) * 0.03;
        dy = 0.125;
      } else if (roll > 0.2) {
        pts = 25;
        hit = 'Outer Bull (25)';
        dx = (Math.random() - 0.5) * 0.05;
        dy = (Math.random() - 0.5) * 0.05;
      } else {
        pts = 18;
        hit = 'Single 18';
        dx = 0.07;
        dy = 0.135;
      }
      dartPin.position.set(dx, dy, 0.075);
      const total = ic.incrementMiniScore('Bullseye Score', pts);
      ic.showToast(hit, `+${pts} pts · Bullseye Score: ${total}`, 2.5);
    },
  });

  // Irish Pub Chalkboard Menu on North wall (x = 0.62, y = 2.04, z = -7.32)
  const menuArt = b.addFramedArt({
    key: 'himym_bar_chalkboard_menu',
    x: 0.62,
    y: 2.04,
    z: -7.31,
    w: 2.1,
    h: 1.32,
    resW: 768,
    resH: 480,
    frameColor: 0x3a2214,
    emissive: 0.08,
    draw: (c, cw, ch) => {
      c.fillStyle = '#17211c';
      c.fillRect(0, 0, cw, ch);
      // Faint chalk dust wash
      for (let i = 0; i < 120; i++) {
        c.fillStyle = 'rgba(255,255,255,0.02)';
        c.fillRect((i * 89) % cw, (i * 53) % ch, 48, 8);
      }
      c.strokeStyle = '#d4a653';
      c.lineWidth = 8;
      c.strokeRect(14, 14, cw - 28, ch - 28);
      c.strokeStyle = '#4ade80';
      c.lineWidth = 2;
      c.strokeRect(26, 26, cw - 52, ch - 52);
      c.textAlign = 'center';
      c.fillStyle = '#fde68a';
      c.font = 'bold 46px Georgia, serif';
      c.fillText('SIGNATURE SPECIALS', cw / 2, 82);
      c.strokeStyle = '#d4a653';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(90, 108);
      c.lineTo(cw - 90, 108);
      c.stroke();

      c.textAlign = 'left';
      c.fillStyle = '#f8f4e8';
      c.font = 'bold 31px "Segoe UI", Arial, sans-serif';
      c.fillText('• The Minnesota Tidal Wave', 62, 168);
      c.fillText('• The Redheaded Slut', 62, 224);
      c.fillText('• Wharmpess Beer (On Tap)', 62, 280);
      c.fillStyle = '#d6d1c4';
      c.font = '600 26px "Segoe UI", Arial, sans-serif';
      c.fillText('• The Robin Scherbatsky', 62, 336);
      c.fillText('• Thanksgiving Wings', 62, 384);

      c.textAlign = 'right';
      c.fillStyle = '#fde68a';
      c.font = 'bold 30px monospace';
      c.fillText('$8', cw - 62, 168);
      c.fillText('$7', cw - 62, 224);
      c.fillText('$5', cw - 62, 280);
      c.fillText('$8', cw - 62, 336);
      c.fillText('$10', cw - 62, 384);

      c.textAlign = 'center';
      c.fillStyle = '#4ade80';
      c.font = 'italic 26px Georgia, serif';
      c.fillText("Ask Carl for MacLaren's secret menu!", cw / 2, 434);
    },
  });
  b.addInteractable({
    id: 'himym_menu',
    label: "MacLaren's Chalkboard Menu",
    actionHint: 'Read Specials',
    object: menuArt,
    maxDistance: 4.0,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.openInspect({
        id: 'himym_menu_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: "MacLaren's Signature Specials",
        quote: '“Whoever names it gets the drink. Unless it tastes like coconut.”',
        description:
          'Featuring The Minnesota Tidal Wave (also called the Robin Scherbatsky), The Redheaded Slut, ice-cold Wharmpess Beer on tap, and Thanksgiving wings poured late into the Manhattan night by Carl MacLaren.',
        accent: '#22c55e',
      });
    },
  });

  // Vintage framed pub posters (West & East-South walls)
  b.addFramedArt({
    key: 'himym_bar_poster_slap',
    x: -8.31,
    y: 2.28,
    z: -1.7,
    w: 0.9,
    h: 1.18,
    rotationY: Math.PI / 2,
    frameColor: 0x2b1b12,
    draw: (c, cw, ch) => {
      c.fillStyle = '#3f1515';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#d9a441';
      c.lineWidth = 10;
      c.strokeRect(16, 16, cw - 32, ch - 32);
      c.fillStyle = '#fef3c7';
      c.font = 'bold 56px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('SLAP', cw / 2, 118);
      c.fillText('BET', cw / 2, 178);
      c.fillStyle = '#f87171';
      c.font = 'bold 30px Arial, sans-serif';
      c.fillText('COMMISSIONER', cw / 2, 240);
      c.fillStyle = '#fde68a';
      c.font = '600 24px monospace';
      c.fillText('OFFICIAL RULING · 2006', cw / 2, 310);
    },
  });

  b.addFramedArt({
    key: 'himym_bar_poster_wharmpess',
    x: 8.31,
    y: 2.26,
    z: 6.05,
    w: 1.0,
    h: 1.32,
    rotationY: -Math.PI / 2,
    frameColor: 0x261a10,
    draw: (c, cw, ch) => {
      c.fillStyle = '#143322';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#e5be67';
      c.lineWidth = 10;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.fillStyle = '#fde68a';
      c.font = 'bold 46px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('WHARMPESS', cw / 2, 120);
      c.fillStyle = '#ffffff';
      c.font = 'italic 30px Georgia, serif';
      c.fillText('FINE NYC LAGER', cw / 2, 176);
      c.fillStyle = '#d97706';
      c.beginPath();
      c.arc(cw / 2, 260, 48, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#143322';
      c.font = 'bold 28px Georgia, serif';
      c.fillText('EST. 1995', cw / 2, 268);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 8. BOOTH-AREA ROUND OAK TABLES, CHAIRS, BARREL HIGH-TOP & PLANTS
  // ═══════════════════════════════════════════════════════════════════════
  const addRoundOakTable = (cx: number, cz: number, chairAngles: number[], pintFill = 0.62) => {
    const topY = 0.76;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.055, 24), oakTableMat);
    top.position.set(cx, topY - 0.0275, cz);
    top.castShadow = true;
    top.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 8, 28), barMahoganyMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, topY - 0.028, cz);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, topY - 0.06, 14), castIronMat);
    ped.position.set(cx, (topY - 0.06) / 2, cz);
    ped.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.045, 16), castIronMat);
    foot.position.set(cx, 0.0225, cz);
    b.group.add(top, rim, ped, foot);
    b.addCollider(cx - 0.56, cx + 0.56, cz - 0.56, cz + 0.56, 0, topY + 0.05);

    // Table pint + tiny amber votive candle
    addPintGlass(cx - 0.16, topY, cz + 0.1, pintFill, false, true);
    const vc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.065, 12),
      makeGlassMat(0xffae42, 0.64)
    );
    vc.position.set(cx + 0.14, topY + 0.0325, cz - 0.08);
    b.group.add(vc);

    // Radial honey-oak dining chairs facing inward toward table center!
    for (const ang of chairAngles) {
      const chX = cx + Math.cos(ang) * 0.88;
      const chZ = cz + Math.sin(ang) * 0.88;
      // dining_chair front faces +Z in local space; point (+Z) inward toward (-cos,-sin)
      const faceYaw = Math.atan2(-Math.cos(ang), -Math.sin(ang));
      b.group.add(
        b.models.spawnModel('dining_chair', {
          position: [chX, 0, chZ],
          rotationY: faceYaw,
        })
      );
      b.addCollider(chX - 0.24, chX + 0.24, chZ - 0.24, chZ + 0.24, 0, 0.86);
    }
  };

  // Round Oak Table 1 (NW dining nook between jukebox & dartboard lane)
  addRoundOakTable(-4.75, -4.15, [0, Math.PI, -Math.PI / 2], 0.68);
  // Round Oak Table 2 (SW cozy corner nook, well clear of -3.2 portal door)
  addRoundOakTable(-5.95, 5.1, [0, Math.PI * 0.72, -Math.PI * 0.6], 0.5);

  // Oak Whiskey-Barrel High-Top Table in SE lounge nook (east of EXIT portal)
  const bx = 5.65;
  const bz = 5.55;
  const barrelTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.055, 22), oakTableMat);
  barrelTop.position.set(bx, 1.04, bz);
  barrelTop.castShadow = true;
  const barrelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.01, 18), barTrimMat);
  barrelBody.position.set(bx, 0.505, bz);
  barrelBody.castShadow = true;
  for (const hy of [0.18, 0.5, 0.82]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32 - (hy - 0.18) * 0.06, 0.015, 8, 22), castIronMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(bx, hy, bz);
    b.group.add(hoop);
  }
  b.group.add(barrelTop, barrelBody);
  b.addCollider(bx - 0.46, bx + 0.46, bz - 0.46, bz + 0.46, 0, 1.12);
  addPintGlass(bx - 0.14, 1.068, bz + 0.08, 0.7, true, true);
  b.group.add(
    b.models.spawnModel('barstool', { position: [bx - 0.78, 0, bz], rotationY: Math.PI / 2 }),
    b.models.spawnModel('barstool', { position: [bx + 0.78, 0, bz], rotationY: -Math.PI / 2 })
  );
  b.addCollider(bx - 0.98, bx - 0.58, bz - 0.2, bz + 0.2, 0, 0.8);
  b.addCollider(bx + 0.58, bx + 0.98, bz - 0.2, bz + 0.2, 0, 0.8);

  // Extra authentic MacLaren's Pub Neon Banner & Shamrock Crest
  b.addFramedArt({
    key: 'maclarens_legendary_crest',
    x: 0.0,
    y: 2.86,
    z: -7.28,
    w: 2.8,
    h: 0.62,
    frameColor: 0xd4ad56,
    emissive: 0.25,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0e2418';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#eab308';
      c.lineWidth = 8;
      c.strokeRect(8, 8, cw - 16, ch - 16);
      c.fillStyle = '#facc15';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText("♣ MACLAREN'S PUB · EST. 1995 ♣", cw / 2, ch / 2);
    },
  });

  // Corner lush potted pub plants
  b.group.add(
    b.models.spawnModel('potted_plant', { position: [-7.55, 0, -6.55], scale: 1.25 }),
    b.models.spawnModel('potted_plant', { position: [-7.55, 0, 6.55], scale: 1.15 }),
    b.models.spawnModel('potted_plant', { position: [7.55, 0, 6.5], scale: 1.2 }),
    b.models.spawnModel('potted_plant', { position: [3.25, 0, -6.4], scale: 1.1 })
  );

  // ═══════════════════════════════════════════════════════════════════════
  // 9. WARM AMBER-AND-EMERALD LIGHTING (Balanced, Zero Black Corners, Zero Glare!)
  // ═══════════════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xffe7c2, 0x3f2b20, 1.18);
  b.group.add(hemi);

  // Tightly-fitted 2048px DirectionalLight key casting crisp soft pub shadows
  const key = new THREE.DirectionalLight(0xffdfb0, 1.42);
  key.position.set(-7.2, 6.8, 3.6);
  key.target.position.set(0.5, 0.4, -1.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -10.5;
  key.shadow.camera.right = 10.5;
  key.shadow.camera.top = 9.0;
  key.shadow.camera.bottom = -9.0;
  key.shadow.camera.near = 1.0;
  key.shadow.camera.far = 26.0;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  b.group.add(key, key.target);

  // Stained-glass window RectAreaLight soft amber washes + gentle back-bar rack wash
  const westWinRect = b.addRectLight(-8.0, 2.28, 1.2, 2.25, 1.38, 0xffd28c, 3.4, [-4.0, 0.9, 1.2]);
  const northWinRect = b.addRectLight(-5.25, 2.28, -7.02, 2.05, 1.4, 0xffcf82, 3.0, [-4.8, 0.8, -3.2]);
  const backBarRect = b.addRectLight(7.25, 2.02, -0.7, 6.8, 1.25, 0xffbe74, 2.0, [8.2, 1.55, -0.7]);

  // Balanced Practical PointLights (every corner warmly lit, bartop never blown out!)
  const boothPt1 = b.addPointLight(-6.28, 2.06, 1.2, 0xbef2c4, 7.6, 9.5);
  const boothPt2 = b.addPointLight(-4.85, 2.06, 1.2, 0xffd496, 7.2, 9.5);
  boothLights.push(boothPt1, boothPt2);

  const barPtN = b.addPointLight(2.55, 2.12, -3.35, 0xffcf88, 6.0, 9.0);
  const barPtC = b.addPointLight(2.55, 2.12, -0.7, 0xc2f2c8, 6.0, 9.0);
  const barPtS = b.addPointLight(2.55, 2.12, 1.95, 0xffcf88, 6.0, 9.0);
  const backBarPt = b.addPointLight(6.4, 2.35, -0.7, 0xffab5e, 8.6, 11.0);
  barLights.push(barPtN, barPtC, barPtS, backBarPt);

  const aislePt = b.addPointLight(0.0, 2.85, 3.6, 0xffd8a0, 8.2, 13.0);
  const northGalleryPt = b.addPointLight(-0.8, 2.55, -5.5, 0xffd89e, 7.5, 10.5);
  const seCornerPt = b.addPointLight(5.6, 2.6, 5.2, 0xffce8e, 6.8, 9.5);
  warmLights.push(aislePt, northGalleryPt, seCornerPt);

  // Subtle warm volumetric sunbeams & lazy pub dust motes
  b.addVolumetricShaft(-6.4, 1.9, 1.2, 1.9, 3.6, 0, Math.PI / 2, -0.95, 0xffd894, 0.055);
  b.addDustMotes(-0.6, 2.0, -0.5, 13.5, 2.6, 11.5, 95, 0xffdfab);

  // ═══════════════════════════════════════════════════════════════════════
  // 10. ZONES, TOUR KEYFRAMES & MOOD ADJUSTER
  // ═══════════════════════════════════════════════════════════════════════
  b.addZone("MacLaren's Pub — Entrance Vestibule", -4.8, 4.8, 5.6, 7.5);
  b.addZone("MacLaren's Pub — The Gang's Booth", -8.5, -3.6, -1.0, 3.4);
  b.addZone("MacLaren's Pub — Long Mahogany Bar", 1.2, 8.5, -5.4, 4.0);
  b.addZone("MacLaren's Pub — Darts & Jukebox", -8.5, 2.2, -7.5, -1.0);
  b.addZone("MacLaren's Pub — Main Floor", -8.5, 8.5, -7.5, 7.5);

  b.tourKeyframes.push(
    { position: { x: 0.0, y: 1.72, z: 5.7 }, lookAt: { x: 0.0, y: 1.55, z: -3.2 }, duration: 4.5, label: "MacLaren's Pub — Establishing View" },
    { position: { x: -1.8, y: 1.65, z: 2.3 }, lookAt: { x: -5.9, y: 1.28, z: 1.2 }, duration: 4.4, label: "The Gang's Red Tufted Booth" },
    { position: { x: -0.6, y: 1.65, z: 2.1 }, lookAt: { x: 4.8, y: 1.72, z: -1.2 }, duration: 4.6, label: 'Mahogany Bar, Taps & Back-Bar Bottles' },
    { position: { x: -4.2, y: 1.55, z: -2.4 }, lookAt: { x: -8.0, y: 1.05, z: -3.35 }, duration: 4.0, label: 'Vintage Neon Jukebox' },
    { position: { x: -1.2, y: 1.68, z: -3.8 }, lookAt: { x: -0.8, y: 1.85, z: -7.3 }, duration: 4.2, label: 'Dartboard & Signature Specials Menu' }
  );

  let baseCandleIntensity = 1.85;
  let baseBoothPt = 7.4;
  let baseBarPt = 6.0;
  let baseBackBarPt = 8.6;
  let baseWarmPt = 7.5;
  let baseJukePt = 6.8;

  const applyMood = (mood: LightingMood) => {
    if (mood === 'day') {
      hemi.intensity = 1.24;
      hemi.color.setHex(0xfff0d6);
      key.intensity = 1.52;
      key.color.setHex(0xffe8c2);
      westWinRect.intensity = 3.8 * 0.44;
      northWinRect.intensity = 3.4 * 0.44;
      backBarRect.intensity = 2.0 * 0.44;
      for (const wm of windowPaneMats) wm.emissiveIntensity = 0.92;
      for (const sm of sconceBulbMats) sm.emissiveIntensity = 0.95;
      for (const lm of shelfLedMats) lm.emissiveIntensity = 0.72;
      baseBoothPt = 7.0;
      baseBarPt = 5.6;
      baseBackBarPt = 8.0;
      baseWarmPt = 7.2;
      baseJukePt = 6.2;
      baseCandleIntensity = 1.6;
      for (const shaft of b.windowShafts) (shaft.material as THREE.MeshBasicMaterial).opacity = 0.068;
    } else if (mood === 'golden') {
      hemi.intensity = 1.06;
      hemi.color.setHex(0xffcf9a);
      key.intensity = 1.3;
      key.color.setHex(0xffb870);
      westWinRect.intensity = 3.2 * 0.44;
      northWinRect.intensity = 2.8 * 0.44;
      backBarRect.intensity = 2.2 * 0.44;
      for (const wm of windowPaneMats) wm.emissiveIntensity = 0.8;
      for (const sm of sconceBulbMats) sm.emissiveIntensity = 1.1;
      for (const lm of shelfLedMats) lm.emissiveIntensity = 0.86;
      baseBoothPt = 7.8;
      baseBarPt = 6.2;
      baseBackBarPt = 9.0;
      baseWarmPt = 7.6;
      baseJukePt = 7.0;
      baseCandleIntensity = 1.9;
      for (const shaft of b.windowShafts) (shaft.material as THREE.MeshBasicMaterial).opacity = 0.055;
    } else {
      hemi.intensity = 0.88;
      hemi.color.setHex(0xddb896);
      key.intensity = 0.76;
      key.color.setHex(0x9fb8e8);
      westWinRect.intensity = 2.0 * 0.44;
      northWinRect.intensity = 1.8 * 0.44;
      backBarRect.intensity = 2.4 * 0.44;
      for (const wm of windowPaneMats) wm.emissiveIntensity = 0.56;
      for (const sm of sconceBulbMats) sm.emissiveIntensity = 1.25;
      for (const lm of shelfLedMats) lm.emissiveIntensity = 0.98;
      baseBoothPt = 8.6;
      baseBarPt = 6.8;
      baseBackBarPt = 10.0;
      baseWarmPt = 8.2;
      baseJukePt = 8.2;
      baseCandleIntensity = 2.25;
      for (const shaft of b.windowShafts) (shaft.material as THREE.MeshBasicMaterial).opacity = 0.025;
    }
    boothPt1.intensity = baseBoothPt;
    boothPt2.intensity = baseBoothPt - 0.3;
    barPtN.intensity = baseBarPt;
    barPtC.intensity = baseBarPt;
    barPtS.intensity = baseBarPt;
    backBarPt.intensity = baseBackBarPt;
    for (const wl of warmLights) wl.intensity = baseWarmPt;
    jukeLight.intensity = baseJukePt;
  };
  applyMood(ctx.initialMood);

  return {
    id: 'himym_bar',
    title: "MacLaren's Pub",
    showBadge: 'HOW I MET YOUR MOTHER · PUB SET',
    accent: '#ef4444',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -8.8, maxX: 8.8, minZ: -7.8, maxZ: 7.8 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 1.04,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.03, 1.0, 0.96],
      vignette: 0.22,
      bloomStrength: 0.16,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0x2a1f18, golden: 0x251a14, night: 0x161114 },
    fogDensity: 0.008,
    backgroundColor: { day: 0x1e1510, golden: 0x1a120e, night: 0x0e0a0d },
    envIntensity: { day: 0.72, golden: 0.65, night: 0.56 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);

      // Subtle living neon pulse on MACLAREN'S PUB front plane
      neonFaceMat.emissiveIntensity = 1.12 + Math.sin(elapsed * 2.2) * 0.08;

      // Cozy votive candle flicker in The Gang's Booth
      candleFlame.scale.y = 0.9 + Math.sin(elapsed * 8.6) * 0.14;
      candleFlame.rotation.z = Math.sin(elapsed * 6.2) * 0.08;
      candleFlameMat.emissiveIntensity = baseCandleIntensity + Math.sin(elapsed * 9.4) * 0.18;

      // Subtle ambient breathing on jukebox glow & bar light pools
      jukeLight.intensity = baseJukePt + Math.sin(elapsed * 3.1) * 0.45;
      for (const bl of boothLights) {
        bl.intensity = baseBoothPt + Math.sin(elapsed * 1.8) * 0.18;
      }
      for (let i = 0; i < barLights.length - 1; i++) {
        barLights[i].intensity = baseBarPt + Math.cos(elapsed * 1.6 + i) * 0.15;
      }

      // Floating collectible Easter egg beacons
      for (let i = 0; i < eggBeacons.length; i++) {
        eggBeacons[i].rotation.y = elapsed * 1.5 + i;
        eggBeacons[i].position.y = eggBeaconBaseY[i] + Math.sin(elapsed * 2.1 + i) * 0.045;
      }

      // Pint-pour foam rise animation on both tap stations
      for (const st of pintStations) {
        if (st.pulse > 0) {
          st.pulse = Math.max(0, st.pulse - dt * 1.35);
          const wave = Math.sin(st.pulse * Math.PI);
          st.foam.scale.y = 1 + wave * 0.75;
          st.liquid.scale.y = 1 + wave * 0.14;
          st.group.position.y = st.baseY + wave * 0.022;
        } else {
          st.foam.scale.y = 1;
          st.liquid.scale.y = 1;
          st.group.position.y = st.baseY;
        }
      }
    },
  };
}
