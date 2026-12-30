import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeBrickMat,
  makeEmissiveMat,
  makeFabricMat,
  makeMarbleMat,
  makeMetalMat,
  makePlasterMat,
  makeTileMat,
  makeWoodMat,
} from '@/engine/core/materials';
import { createSignTexture } from '@/engine/core/pbrTextures';

const BARNEY_ELEVATOR_QUOTES = [
  'Suit up! Penthouse access granted — wait for it… LEGENDARY!',
  'Rule #1 of the Fortress: Only wear a tie narrower than your confidence.',
  'Challenge accepted. Pressing PH does not guarantee lasers are disarmed.',
  'When I get sad, I stop being sad and be awesome instead. True story.',
  'Suit-up alarm triggered! Check your blazer before exiting the elevator.',
];

export function buildHimymSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);

  // West 81st Street Brownstone Foyer bounds: x = -9.5..9.5 (19m), z = -6.2..6.2 (12.4m), H = 4.2m
  const W = 19.0;
  const D = 12.4;
  const H = 4.2;
  const HW = W / 2; // 9.5
  const HD = D / 2; // 6.2

  // Shared PBR material palette
  const floorMat = makeWoodMat('herringbone', 6, 4, 0.58, 0.12);
  const redBrickMat = makeBrickMat('red', 5, 2);
  const warmBrickMat = makeBrickMat('warm', 6, 2);
  const ceilingPlasterMat = makePlasterMat('#3a2c24', 5, 3, 0.92);
  const darkWalnutMat = makeWoodMat('walnut', 2, 2, 0.6, 0.12);
  const mahoganyMat = makeWoodMat('dark', 2, 2, 0.58, 0.12);
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: 0xe6dac7, roughness: 0.52, metalness: 0.04 });
  const subwayTileMat = makeTileMat('#ede7db', '#a79e8f', 14, 1.5);
  const blackTrimMat = makeMetalMat(0x1f2228, 0.42, 0.55);
  const brassMat = makeMetalMat(0xdab35b, 0.24, 0.92);
  const agedBrassMat = makeMetalMat(0xb68d40, 0.34, 0.85);
  const chromeMat = makeMetalMat(0xd4dce6, 0.16, 0.95);
  const brushedSteelMat = makeMetalMat(0x98a2b0, 0.28, 0.88);
  const darkMarbleMat = makeMarbleMat(true, 2, 2);
  const runnerVelvetMat = makeFabricMat(0x6e1a24, 0xb8525e, 0.88);
  const emeraldMat = makeFabricMat(0x14532d, 0x34d399, 0.86);
  const sconceGlowMat = makeEmissiveMat(0xffdca0, 1.1);
  const coveGlowMat = makeEmissiveMat(0xffcf88, 0.95);

  const eggBeacons: THREE.Mesh[] = [];
  const eggBeaconBaseY: number[] = [];
  const trackBeacon = (mesh: THREE.Mesh) => {
    eggBeacons.push(mesh);
    eggBeaconBaseY.push(mesh.position.y);
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 1. FLOOR, THRESHOLD INLAYS & VELVET PROMENADE RUNNER
  // ═══════════════════════════════════════════════════════════════════════
  b.addFloor(W + 0.4, D + 0.4, 0, 0, 0, floorMat, false);

  // Subtle brass floor perimeter border framing the herringbone field
  b.addBox(W - 1.0, 0.012, 0.08, 0, 0.006, -HD + 0.55, agedBrassMat, { castShadow: false });
  b.addBox(W - 1.0, 0.012, 0.08, 0, 0.006, HD - 0.55, agedBrassMat, { castShadow: false });
  b.addBox(0.08, 0.012, D - 1.1, -HW + 0.55, 0.006, 0, agedBrassMat, { castShadow: false });
  b.addBox(0.08, 0.012, D - 1.1, HW - 0.55, 0.006, 0, agedBrassMat, { castShadow: false });

  // Vintage Manhattan mosaic-tile gallery apron along north wall beneath the 3 doors
  const mosaicTex = createSignTexture('himym_foyer_mosaic', 512, 256, (c, mw, mh) => {
    c.fillStyle = '#e7dfd0';
    c.fillRect(0, 0, mw, mh);
    const tile = 32;
    for (let y = 0; y < mh; y += tile) {
      for (let x = 0; x < mw; x += tile) {
        const checker = ((x / tile) + (y / tile)) % 2 === 0;
        c.fillStyle = checker ? '#dfd5c3' : '#2c2520';
        c.fillRect(x, y, tile, tile);
        c.strokeStyle = '#9c9282';
        c.lineWidth = 1.5;
        c.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
      }
    }
    // Warm classic Greek-key inspired border stripes
    c.fillStyle = '#1b1612';
    c.fillRect(0, mh - 20, mw, 10);
    c.fillStyle = '#c49b45';
    c.fillRect(0, mh - 10, mw, 4);
  });
  mosaicTex.wrapS = THREE.RepeatWrapping;
  mosaicTex.wrapT = THREE.RepeatWrapping;
  mosaicTex.repeat.set(9, 1);
  const apronMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.6, 1.55),
    new THREE.MeshStandardMaterial({ map: mosaicTex, roughness: 0.42, metalness: 0.06 })
  );
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.set(0, 0.008, -HD + 0.92);
  apronMesh.receiveShadow = true;
  b.group.add(apronMesh);

  // Burgundy velvet central runner leading straight from spawn/exit toward Apt 4C
  b.addBox(2.2, 0.018, 10.6, 0, 0.011, 0.55, runnerVelvetMat, { castShadow: false });
  b.addBox(0.075, 0.022, 10.6, -1.07, 0.013, 0.55, brassMat, { castShadow: false });
  b.addBox(0.075, 0.022, 10.6, 1.07, 0.013, 0.55, brassMat, { castShadow: false });

  // Cross-gallery velvet runner uniting all 3 north portals seamlessly
  b.addBox(12.6, 0.018, 1.48, 0, 0.012, -3.55, runnerVelvetMat, { castShadow: false });
  b.addBox(12.6, 0.022, 0.07, 0, 0.014, -4.27, brassMat, { castShadow: false });
  b.addBox(12.6, 0.022, 0.07, 0, 0.014, -2.83, brassMat, { castShadow: false });

  // Individual runner spurs extending into each door threshold
  for (const sx of [-5.4, 5.4]) {
    b.addBox(1.82, 0.018, 1.15, sx, 0.011, -4.85, runnerVelvetMat, { castShadow: false });
    b.addBox(0.065, 0.021, 1.15, sx - 0.89, 0.013, -4.85, brassMat, { castShadow: false });
    b.addBox(0.065, 0.021, 1.15, sx + 0.89, 0.013, -4.85, brassMat, { castShadow: false });
  }

  // Distinct threshold mats for each iconic destination
  b.addBox(1.9, 0.022, 0.72, -5.4, 0.015, -5.45, emeraldMat, { castShadow: false });
  b.addBox(1.72, 0.022, 0.72, 0, 0.015, -5.45, makeFabricMat(0x5c3a21, 0xeab308, 0.88), { castShadow: false });
  b.addBox(2.05, 0.024, 0.76, 5.4, 0.016, -5.45, darkMarbleMat, { castShadow: false });
  const barneyMatStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.012, 0.035),
    makeEmissiveMat(0x4f7dff, 1.35)
  );
  barneyMatStrip.position.set(5.4, 0.028, -5.08);
  b.group.add(barneyMatStrip);

  // Subtle brass carpet doormat label for Apartment 4C
  const mat4CTex = createSignTexture('himym_mat_4c', 256, 128, (c, cw, ch) => {
    c.fillStyle = '#4f3018';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#d4a644';
    c.lineWidth = 8;
    c.strokeRect(10, 10, cw - 20, ch - 20);
    c.fillStyle = '#f5d78c';
    c.font = 'bold 42px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('APT 4C', cw / 2, ch / 2);
  });
  const mat4C = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.56),
    new THREE.MeshStandardMaterial({ map: mat4CTex, roughness: 0.9 })
  );
  mat4C.rotation.x = -Math.PI / 2;
  mat4C.position.set(0, 0.029, -5.42);
  b.group.add(mat4C);

  // ═══════════════════════════════════════════════════════════════════════
  // 2. ENVELOPE WALLS, WAINSCOTING, SUBWAY TILE & COFFERED CEILING
  // ═══════════════════════════════════════════════════════════════════════
  // North hero wall (warm Manhattan brick)
  b.addWall(-HW, -HD, HW, -HD, H, 0.32, warmBrickMat, {
    addBaseboard: true,
    baseboardColor: 0x24160e,
    crownColor: 0x2d1b12,
  });
  // South exit wall (warm red brick)
  b.addWall(-HW, HD, HW, HD, H, 0.32, redBrickMat, {
    addBaseboard: true,
    baseboardColor: 0x24160e,
    crownColor: 0x2d1b12,
  });
  // West & East exposed red brick side walls
  b.addWall(-HW, -HD, -HW, HD, H, 0.32, redBrickMat, {
    addBaseboard: true,
    baseboardColor: 0x24160e,
    crownColor: 0x2d1b12,
  });
  b.addWall(HW, -HD, HW, HD, H, 0.32, redBrickMat, {
    addBaseboard: true,
    baseboardColor: 0x24160e,
    crownColor: 0x2d1b12,
  });

  // Dark walnut lower wainscoting + vintage subway-tile accent strip along West, East & South flanks
  const addSideWallTreatment = (wallX: number, sign: 1 | -1) => {
    // Lower dark walnut wainscoting (y = 0 .. 1.16)
    b.addBox(0.08, 1.14, D - 0.36, wallX + sign * 0.19, 0.57, 0, darkWalnutMat, { castShadow: false });
    // Raised wainscot shadowbox molding panels
    for (let pz = -4.6; pz <= 4.6; pz += 1.84) {
      b.addBox(0.03, 0.72, 1.38, wallX + sign * 0.245, 0.58, pz, mahoganyMat, { castShadow: false });
      b.addBox(0.018, 0.62, 1.24, wallX + sign * 0.26, 0.58, pz, darkWalnutMat, { castShadow: false });
    }
    // Wainscot chair rail cap
    b.addBox(0.14, 0.08, D - 0.32, wallX + sign * 0.21, 1.18, 0, mahoganyMat, { castShadow: false });

    // Vintage glossy cream subway-tile accent band (y = 1.22 .. 1.72)
    b.addBox(0.05, 0.5, D - 0.36, wallX + sign * 0.18, 1.47, 0, subwayTileMat, { castShadow: false });
    // Slim dark ceramic + brass bullnose top & bottom accent strips
    b.addBox(0.08, 0.045, D - 0.34, wallX + sign * 0.195, 1.74, 0, blackTrimMat, { castShadow: false });
    b.addBox(0.09, 0.025, D - 0.34, wallX + sign * 0.2, 1.77, 0, agedBrassMat, { castShadow: false });
  };
  addSideWallTreatment(-HW, 1);
  addSideWallTreatment(HW, -1);

  // Matching wainscoting + subway-tile accent strip flanking the South exit door
  for (const fx of [-5.25, 5.25]) {
    b.addBox(8.2, 1.14, 0.08, fx, 0.57, HD - 0.19, darkWalnutMat, { castShadow: false });
    b.addBox(8.2, 0.08, 0.14, fx, 1.18, HD - 0.21, mahoganyMat, { castShadow: false });
    b.addBox(8.2, 0.5, 0.05, fx, 1.47, HD - 0.18, subwayTileMat, { castShadow: false });
    b.addBox(8.2, 0.045, 0.08, fx, 1.74, HD - 0.195, blackTrimMat, { castShadow: false });
    b.addBox(8.2, 0.025, 0.09, fx, 1.77, HD - 0.2, agedBrassMat, { castShadow: false });
  }
  for (const px of [-8.2, -6.2, -4.2, -2.2, 2.2, 4.2, 6.2, 8.2]) {
    b.addBox(1.42, 0.72, 0.03, px, 0.58, HD - 0.245, mahoganyMat, { castShadow: false });
    b.addBox(1.28, 0.62, 0.018, px, 0.58, HD - 0.26, darkWalnutMat, { castShadow: false });
  }

  // Coffered dark timber ceiling (H = 4.2m)
  b.addCeiling(W + 0.4, D + 0.4, 0, H, 0, ceilingPlasterMat);
  for (const bz of [-5.85, -2.95, 0, 2.95, 5.85]) {
    b.addBox(W - 0.2, 0.26, 0.28, 0, H - 0.13, bz, mahoganyMat, { castShadow: false });
    b.addBox(W - 0.2, 0.04, 0.34, 0, H - 0.26, bz, darkWalnutMat, { castShadow: false });
  }
  for (const bx of [-9.15, -5.4, -2.7, 2.7, 5.4, 9.15]) {
    b.addBox(0.28, 0.24, D - 0.2, bx, H - 0.12, 0, mahoganyMat, { castShadow: false });
    b.addBox(0.34, 0.04, D - 0.2, bx, H - 0.24, 0, darkWalnutMat, { castShadow: false });
  }
  // Subtle recessed brass cove trim lines inside central ceiling coffers
  for (const cx of [-4.05, 0, 4.05]) {
    for (const cz of [-1.48, 1.48]) {
      const stripLenX = cx === 0 ? 4.6 : 2.1;
      b.addBox(stripLenX, 0.025, 0.04, cx, H - 0.02, cz - 1.05, coveGlowMat, { castShadow: false });
      b.addBox(stripLenX, 0.025, 0.04, cx, H - 0.02, cz + 1.05, coveGlowMat, { castShadow: false });
    }
  }

  // Grand low-profile brass vestibule chandelier high above eye line (bottom y ~ 3.45m)
  const addBrassPendant = (x: number, y: number, z: number, radius = 0.56) => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const rodLen = Math.max(0.1, H - y);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, rodLen, 10), agedBrassMat);
    rod.position.y = rodLen / 2;
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 16), agedBrassMat);
    canopy.position.y = rodLen - 0.03;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.026, 12, 32), brassMat);
    ring.rotation.x = Math.PI / 2;
    grp.add(rod, canopy, ring);

    const arms = radius > 0.45 ? 6 : 4;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2;
      const sx = Math.cos(a) * radius;
      const sz = Math.sin(a) * radius;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, radius, 8), agedBrassMat);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -a;
      spoke.position.set(sx * 0.5, 0.06, sz * 0.5);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.06, 10), brassMat);
      cup.position.set(sx, 0.04, sz);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), sconceGlowMat);
      globe.position.set(sx, 0.11, sz);
      grp.add(spoke, cup, globe);
    }
    b.group.add(grp);
  };
  addBrassPendant(0, 3.45, 0.25, 0.68);
  addBrassPendant(-5.4, 3.55, -1.5, 0.42);
  addBrassPendant(5.4, 3.55, -1.5, 0.42);

  // Classic brass & frosted-globe wall sconces helper
  const addWallSconce = (x: number, y: number, z: number, rotY: number, globeMat: THREE.Material = sconceGlowMat) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.03), agedBrassMat);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.18), brassMat);
    arm.position.set(0, -0.02, 0.09);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.065, 12), brassMat);
    cup.position.set(0, 0.02, 0.16);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), globeMat);
    globe.position.set(0, 0.11, 0.16);
    g.add(plate, arm, cup, globe);
    b.group.add(g);
  };

  // Side wall sconces (carefully spaced between plaques, mailboxes & posters)
  for (const sz of [-4.8, -2.2, 1.6, 4.2]) {
    addWallSconce(-HW + 0.18, 2.38, sz, Math.PI / 2);
    addWallSconce(HW - 0.18, 2.38, sz, -Math.PI / 2);
  }
  // North gallery flanking sconces
  addWallSconce(-7.52, 2.28, -HD + 0.18, 0);
  addWallSconce(-3.28, 2.28, -HD + 0.18, 0);
  addWallSconce(-2.22, 2.28, -HD + 0.18, 0);
  addWallSconce(2.22, 2.28, -HD + 0.18, 0);
  // South exit flanking sconces
  addWallSconce(-1.62, 2.28, HD - 0.18, Math.PI);
  addWallSconce(1.62, 2.28, HD - 0.18, Math.PI);

  // ═══════════════════════════════════════════════════════════════════════
  // 3. NORTH HERO WALL — 3 SYMMETRIC ICONIC PORTAL DOORS (z = -5.98)
  // ═══════════════════════════════════════════════════════════════════════

  // ── DOOR 1: MACLAREN'S PUB (x = -5.4, target = 'himym_bar') ──
  // Dark mahogany pub surround & stained-glass sidelights
  b.addBox(3.75, 1.18, 0.08, -5.4, 0.59, -HD + 0.19, mahoganyMat, { castShadow: false });
  b.addBox(3.9, 3.45, 0.06, -5.4, 1.725, -HD + 0.17, makeWoodMat('dark', 1, 2, 0.62, 0.1), { castShadow: false });
  // Fluted mahogany pilasters flanking Door 1
  for (const px of [-6.62, -4.18]) {
    b.addBox(0.24, 3.22, 0.18, px, 1.61, -HD + 0.25, mahoganyMat, { castShadow: true });
    b.addBox(0.3, 0.18, 0.22, px, 0.09, -HD + 0.26, darkWalnutMat, { castShadow: false });
    b.addBox(0.32, 0.12, 0.22, px, 3.22, -HD + 0.26, agedBrassMat, { castShadow: false });
  }
  b.addBox(2.96, 0.14, 0.24, -5.4, 3.36, -HD + 0.27, mahoganyMat, { castShadow: true });

  // Glowing emerald & amber stained-glass pub sidelight panels
  const pubGlassTex = createSignTexture('himym_pub_sidelight', 160, 480, (c, pw, ph) => {
    const grad = c.createLinearGradient(0, 0, 0, ph);
    grad.addColorStop(0, '#146c3f');
    grad.addColorStop(0.35, '#d99a26');
    grad.addColorStop(0.7, '#b45309');
    grad.addColorStop(1, '#14532d');
    c.fillStyle = grad;
    c.fillRect(0, 0, pw, ph);
    c.strokeStyle = '#1b130d';
    c.lineWidth = 6;
    for (let i = -pw; i < ph + pw; i += 44) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(pw, i + pw * 0.9);
      c.stroke();
      c.beginPath();
      c.moveTo(pw, i);
      c.lineTo(0, i + pw * 0.9);
      c.stroke();
    }
    // Shamrock medallion
    c.fillStyle = '#22c55e';
    c.beginPath();
    c.arc(pw / 2, ph * 0.34, 22, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fde68a';
    c.lineWidth = 5;
    c.stroke();
  });
  const pubGlassMat = new THREE.MeshStandardMaterial({
    map: pubGlassTex,
    emissive: new THREE.Color(0xffca6b),
    emissiveMap: pubGlassTex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  for (const gx of [-7.04, -3.76]) {
    b.addBox(0.46, 2.38, 0.08, gx, 1.48, -HD + 0.2, mahoganyMat, { castShadow: false });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 2.2), pubGlassMat);
    pane.position.set(gx, 1.48, -HD + 0.245);
    b.group.add(pane);
  }

  // Portal 1 — MacLaren's Pub
  b.addPortalDoor({
    id: 'himym_bar_portal',
    target: 'himym_bar',
    label: "MacLaren's Pub — Half-Flight Down",
    x: -5.4,
    z: -5.98,
    rotationY: 0,
    width: 1.72,
    height: 2.48,
    doorColor: 0x3b1812,
    accentColor: 0x22c55e,
    plaqueText: "MACLAREN'S PUB",
    plaqueSub: 'EST. 1995 · HALF-FLIGHT DOWN',
  });
  // Double-pub-door brass kickplate & center astragal accents (non-blocking flush trim)
  b.addBox(0.055, 2.42, 0.02, -5.4, 1.21, -5.885, agedBrassMat, { castShadow: false });
  b.addBox(1.56, 0.22, 0.018, -5.4, 0.16, -5.888, brassMat, { castShadow: false });
  b.addBox(0.14, 0.42, 0.018, -5.98, 1.15, -5.888, brassMat, { castShadow: false });

  // Glowing green/amber neon marquee above MacLaren's portal (y = 3.74, clear above plaque!)
  const macNeonTex = createSignTexture('himym_foyer_maclarens_neon', 1024, 200, (c, cw, ch) => {
    c.fillStyle = '#0d0b0a';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#22c55e';
    c.lineWidth = 10;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 4;
    c.strokeRect(28, 28, cw - 56, ch - 56);
    for (const sx of [78, cw - 78]) {
      c.fillStyle = '#22c55e';
      c.beginPath();
      c.arc(sx, ch / 2 - 12, 13, 0, Math.PI * 2);
      c.arc(sx - 12, ch / 2 + 5, 13, 0, Math.PI * 2);
      c.arc(sx + 12, ch / 2 + 5, 13, 0, Math.PI * 2);
      c.fill();
      c.fillRect(sx - 2.5, ch / 2 + 12, 5, 18);
    }
    c.shadowColor = '#f59e0b';
    c.shadowBlur = 14;
    c.fillStyle = '#ffe08a';
    c.font = 'bold 62px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText("MACLAREN'S PUB · EST. 1995", cw / 2, ch / 2 + 2);
  });
  const macNeonMat = new THREE.MeshStandardMaterial({
    map: macNeonTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: macNeonTex,
    emissiveIntensity: 1.08,
    roughness: 0.22,
    toneMapped: false,
  });
  const macNeonSign = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.44, 0.12), macNeonMat);
  macNeonSign.position.set(-5.4, 3.66, -5.82);
  b.group.add(macNeonSign);

  // Sidewalk-style chalkboard easel to the left of MacLaren's door (Interactive Prop!)
  const easelGrp = new THREE.Group();
  easelGrp.position.set(-7.95, 0, -5.05);
  easelGrp.rotation.y = 0.28;
  const easelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.16, 0.07), mahoganyMat);
  easelFrame.position.y = 0.72;
  easelFrame.castShadow = true;
  const easelTex = createSignTexture('himym_foyer_easel', 320, 460, (c, ew, eh) => {
    c.fillStyle = '#15221a';
    c.fillRect(0, 0, ew, eh);
    c.strokeStyle = '#d9a441';
    c.lineWidth = 8;
    c.strokeRect(10, 10, ew - 20, eh - 20);
    c.fillStyle = '#fde68a';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText("TONIGHT AT", ew / 2, 58);
    c.fillText("MACLAREN'S", ew / 2, 98);
    c.fillStyle = '#4ade80';
    c.font = '600 22px monospace';
    c.fillText('— SPECIALS —', ew / 2, 148);
    c.fillStyle = '#f8fafc';
    c.font = '600 22px "Segoe UI", Arial, sans-serif';
    c.fillText('Wharmpess Lager $5', ew / 2, 204);
    c.fillText('Minnesota Tidal Wave', ew / 2, 248);
    c.fillText('Robin Scherbatsky', ew / 2, 292);
    c.fillText('Thanksgiving Wings', ew / 2, 336);
    c.fillStyle = '#fbbf24';
    c.font = 'italic 22px Georgia, serif';
    c.fillText('Red booth reserved!', ew / 2, 400);
  });
  const easelBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 1.02),
    new THREE.MeshStandardMaterial({ map: easelTex, roughness: 0.78 })
  );
  easelBoard.position.set(0, 0.72, 0.04);
  const legGeo = new THREE.BoxGeometry(0.055, 0.34, 0.055);
  const legL = new THREE.Mesh(legGeo, mahoganyMat);
  legL.position.set(-0.3, 0.17, 0);
  const legR = legL.clone();
  legR.position.x = 0.3;
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.12, 0.05), mahoganyMat);
  strut.position.set(0, 0.56, -0.22);
  strut.rotation.x = 0.3;
  easelGrp.add(easelFrame, easelBoard, legL, legR, strut);
  b.group.add(easelGrp);
  b.addCollider(-8.4, -7.5, -5.45, -4.65, 0, 1.35);

  b.addInteractable({
    id: 'himym_foyer_easel_int',
    label: "MacLaren's Pub Menu Easel",
    actionHint: 'Read Specials',
    object: easelBoard,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('clink');
      ic.openInspect({
        id: 'himym_foyer_easel_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: "MacLaren's Pub — Tonight's Specials",
        quote: '“Ask Carl the bartender for the secret off-menu pour.”',
        description:
          'Half-flight down from West 81st Street sits the gang’s second home. Inside wait the red tufted corner booth, draft tap towers, emerald Tiffany lamps, neon jukebox, and a dartboard.',
        accent: '#22c55e',
      });
    },
  });

  // ── DOOR 2: TED, MARSHALL & LILY'S APT 4C (x = 0, target = 'himym_ted') ──
  // Classic painted cream brownstone pilasters & carved walnut crown pediment
  for (const px of [-1.05, 1.05]) {
    b.addBox(0.24, 3.32, 0.16, px, 1.66, -HD + 0.24, creamTrimMat, { castShadow: true });
    b.addBox(0.3, 0.18, 0.2, px, 0.09, -HD + 0.25, darkWalnutMat, { castShadow: false });
    b.addBox(0.3, 0.15, 0.22, px, 3.28, -HD + 0.26, agedBrassMat, { castShadow: false });
  }
  b.addBox(2.68, 0.14, 0.24, 0, 3.36, -HD + 0.26, darkWalnutMat, { castShadow: true });

  // Portal 2 — Apartment 4C
  b.addPortalDoor({
    id: 'himym_ted_portal',
    target: 'himym_ted',
    label: "Ted, Marshall & Lily's Apt 4C",
    x: 0,
    z: -5.98,
    rotationY: 0,
    width: 1.52,
    height: 2.48,
    doorColor: 0x5b3520,
    accentColor: 0xeab308,
    plaqueText: 'APARTMENT 4C',
    plaqueSub: 'TED · MARSHALL · LILY',
  });

  // Gleaming brass "4C" door plaque mounted proudly on Apt 4C door leaf
  const plaque4CTex = createSignTexture('himym_door_4c_brass', 256, 128, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, '#f3d37c');
    g.addColorStop(0.5, '#c89b3b');
    g.addColorStop(1, '#f0cc6e');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#3b240b';
    c.lineWidth = 10;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#1b1106';
    c.font = 'bold 74px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('4C', cw / 2, ch / 2 + 3);
  });
  const door4CPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.2, 0.02),
    new THREE.MeshStandardMaterial({ map: plaque4CTex, metalness: 0.72, roughness: 0.26 })
  );
  door4CPlaque.position.set(0, 1.84, -5.885);
  b.group.add(door4CPlaque);

  // Brass pediment plaque above Door 2 ("4C · WEST 81ST ST")
  const ped4CTex = createSignTexture('himym_pediment_4c', 640, 144, (c, cw, ch) => {
    c.fillStyle = '#21150c';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#e2b955';
    c.lineWidth = 8;
    c.strokeRect(10, 10, cw - 20, ch - 20);
    c.fillStyle = '#fde68a';
    c.font = 'bold 48px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('4C  ·  BROWNSTONE WALK-UP', cw / 2, ch / 2 + 2);
  });
  const ped4C = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.4, 0.1),
    new THREE.MeshStandardMaterial({
      map: ped4CTex,
      emissive: new THREE.Color(0xffe09c),
      emissiveMap: ped4CTex,
      emissiveIntensity: 0.35,
      roughness: 0.32,
    })
  );
  ped4C.position.set(0, 3.66, -5.84);
  b.group.add(ped4C);

  // Glowing YELLOW UMBRELLA leaning beside left frame of Apt 4C (x = -1.52, z = -5.32)
  const umbGrp = new THREE.Group();
  umbGrp.position.set(-1.52, 0, -5.32);
  const standCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.56, 20), brassMat);
  standCyl.position.y = 0.28;
  standCyl.castShadow = true;
  const standRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 10, 24), brassMat);
  standRim.rotation.x = Math.PI / 2;
  standRim.position.y = 0.56;
  const standVoid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0x16110d, roughness: 0.92 })
  );
  standVoid.position.y = 0.54;
  const umbTilt = new THREE.Group();
  umbTilt.position.set(0.02, 0, 0);
  umbTilt.rotation.set(0.12, 0.3, -0.22);
  const umbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.32, 10), darkWalnutMat);
  umbShaft.position.y = 0.88;
  const umbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 10, 16, Math.PI), darkWalnutMat);
  umbHandle.position.set(0.06, 0.64, 0);
  umbHandle.rotation.z = Math.PI;
  const umbYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: new THREE.Color(0xfacc15),
    emissiveIntensity: 0.48,
    roughness: 0.3,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const umbCanopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.46),
    umbYellowMat
  );
  umbCanopy.scale.set(1.0, 0.72, 1.0);
  umbCanopy.position.y = 1.14;
  const umbTip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.15, 8), chromeMat);
  umbTip.position.y = 1.54;
  umbTilt.add(umbShaft, umbHandle, umbCanopy, umbTip);
  umbGrp.add(standCyl, standRim, standVoid, umbTilt);
  b.group.add(umbGrp);
  b.addCollider(-1.82, -1.22, -5.62, -5.02, 0, 1.15);

  trackBeacon(b.addEggBeacon(-1.32, 1.72, -5.24, 0xfacc15));
  let umbSpinTimer = 0;

  b.addInteractable({
    id: 'himym_foyer_umbrella_int',
    label: 'The Yellow Umbrella',
    actionHint: 'Inspect Umbrella',
    object: umbCanopy,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('chime');
      umbSpinTimer = 1.4;
      ic.collectEasterEgg('himym_foyer_umbrella', 'The Yellow Umbrella (Apt 4C)', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_foyer_umbrella_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'The Iconic Yellow Umbrella',
        quote: '“It’s a sign from the universe — initials T.M. on the handle.”',
        description:
          'Left glowing right outside Apartment 4C’s door on West 81st Street. Step inside to visit Ted, Marshall & Lily’s living room, the fireplace, the crossed swords, and the full-scale Blue French Horn!',
        accent: '#facc15',
      });
    },
  });

  // Miniature BLUE FRENCH HORN Plaque mounted beside right frame of Apt 4C (x = +1.58)
  const hornPlaqueBack = b.addBox(0.68, 0.72, 0.05, 1.58, 1.88, -HD + 0.19, mahoganyMat, { castShadow: false });
  b.addBox(0.58, 0.62, 0.03, 1.58, 1.88, -HD + 0.215, makeFabricMat(0x16213e, 0x3b82f6, 0.85), { castShadow: false });
  const hornSconceBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.14), brassMat);
  hornSconceBar.position.set(1.58, 2.32, -HD + 0.27);
  const hornSconceBulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.06), makeEmissiveMat(0xffe9b5, 1.3));
  hornSconceBulb.position.set(1.58, 2.295, -HD + 0.27);
  b.group.add(hornSconceBar, hornSconceBulb);
  const miniHorn = b.models.spawnModel('french_horn', {
    position: [1.58, 1.69, -HD + 0.29],
    scale: 0.74,
    castShadow: false,
  });
  b.group.add(miniHorn);
  const hornMiniTag = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.075, 0.015),
    brassMat
  );
  hornMiniTag.position.set(1.58, 1.58, -HD + 0.235);
  b.group.add(hornMiniTag);

  trackBeacon(b.addEggBeacon(1.58, 2.48, -HD + 0.34, 0x3b82f6));

  b.addInteractable({
    id: 'himym_foyer_horn_int',
    label: 'Miniature Blue French Horn Plaque',
    actionHint: 'Inspect Relic',
    object: hornPlaqueBack,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('himym_foyer_horn', 'Blue French Horn Plaque', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_foyer_horn_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'The Blue French Horn',
        quote: '“If I could have stolen you a whole orchestra, I would have.”',
        description:
          'A miniature velvet-mounted tribute right outside Apartment 4C — reminding every guest of Ted & Robin’s first date at Carmichaels before you step inside.',
        accent: '#3b82f6',
      });
    },
  });

  // ── DOOR 3: BARNEY'S FORTRESS OF BARNITUDE — PENTHOUSE ELEVATOR (x = +5.4, target = 'himym_barney') ──
  // Dark marble surround backing frame
  b.addBox(3.75, 3.92, 0.06, 5.4, 1.96, -HD + 0.17, darkMarbleMat, { castShadow: false });
  // Sleek brushed-chrome elevator columns
  for (const px of [4.26, 6.54]) {
    b.addBox(0.34, 3.38, 0.18, px, 1.69, -HD + 0.25, brushedSteelMat, { castShadow: true });
    b.addBox(0.06, 3.24, 0.05, px + (px < 5.4 ? 0.17 : -0.17), 1.68, -HD + 0.33, chromeMat, { castShadow: false });
  }
  b.addBox(2.68, 0.14, 0.22, 5.4, 3.38, -HD + 0.26, brushedSteelMat, { castShadow: true });

  // Vertical glowing sapphire LED elevator accent strips flanking frame
  const barneyLedMat = makeEmissiveMat(0x5282ff, 1.25);
  b.addBox(0.036, 3.0, 0.036, 3.92, 1.68, -HD + 0.24, barneyLedMat, { castShadow: false });
  b.addBox(0.036, 3.0, 0.036, 6.88, 1.68, -HD + 0.24, barneyLedMat, { castShadow: false });

  // Portal 3 — Barney's Penthouse Elevator
  b.addPortalDoor({
    id: 'himym_barney_portal',
    target: 'himym_barney',
    label: "Barney's Fortress of Barnitude — Penthouse Elevator",
    x: 5.4,
    z: -5.98,
    rotationY: 0,
    width: 1.78,
    height: 2.52,
    doorColor: 0x262d3a,
    accentColor: 0x6366f1,
    plaqueText: 'PENTHOUSE · PH',
    plaqueSub: 'FORTRESS OF BARNITUDE',
  });
  // Brushed-chrome twin elevator center seam & stainless kickplate
  b.addBox(0.03, 2.5, 0.025, 5.4, 1.25, -5.884, chromeMat, { castShadow: false });
  b.addBox(1.72, 0.16, 0.018, 5.4, 0.11, -5.888, brushedSteelMat, { castShadow: false });

  // Sleek glowing sapphire LED header marquee: "PH · SUIT UP"
  const phHeaderTex = createSignTexture('himym_foyer_ph_led', 1024, 196, (c, cw, ch) => {
    c.fillStyle = '#070b14';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#6366f1';
    c.lineWidth = 8;
    c.strokeRect(12, 12, cw - 24, ch - 24);
    c.fillStyle = '#38bdf8';
    c.font = 'bold 54px monospace';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('▲', 56, ch / 2 + 2);
    c.textAlign = 'right';
    c.fillText('▲', cw - 56, ch / 2 + 2);

    c.shadowColor = '#6366f1';
    c.shadowBlur = 14;
    c.fillStyle = '#c7d2fe';
    c.font = 'bold 68px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('PH  ·  SUIT UP', cw / 2, ch / 2 + 2);
  });
  const phHeaderMat = new THREE.MeshStandardMaterial({
    map: phHeaderTex,
    emissive: new THREE.Color(0x93b8ff),
    emissiveMap: phHeaderTex,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    toneMapped: false,
  });
  const phHeader = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.42, 0.12), phHeaderMat);
  phHeader.position.set(5.4, 3.68, -5.82);
  b.group.add(phHeader);

  // Interactive Penthouse Elevator Call Button Panel on right chrome column
  const callPanel = b.addBox(0.2, 0.42, 0.05, 6.54, 1.32, -HD + 0.36, chromeMat, { castShadow: false });
  const btnUp = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 16), makeEmissiveMat(0x38bdf8, 1.3));
  btnUp.rotation.x = Math.PI / 2;
  btnUp.position.set(6.54, 1.4, -HD + 0.39);
  const btnPh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 16), makeEmissiveMat(0x818cf8, 1.3));
  btnPh.rotation.x = Math.PI / 2;
  btnPh.position.set(6.54, 1.24, -HD + 0.39);
  b.group.add(btnUp, btnPh);
  let elevatorSurgeTimer = 0;

  b.addInteractable({
    id: 'himym_foyer_elevator_btn',
    label: 'Penthouse Elevator Call Panel (PH)',
    actionHint: 'Summon Elevator',
    object: callPanel,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('metal_door');
      elevatorSurgeTimer = 1.6;
      const count = ic.incrementMiniScore('Suit Up Count', 1);
      const quote = BARNEY_ELEVATOR_QUOTES[(count - 1) % BARNEY_ELEVATOR_QUOTES.length];
      ic.showToast('DING — Penthouse PH Summoned!', `${quote} (Suit Up #${count})`, 3.4);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 4. SOUTH WALL — RETURN PORTAL TO STAGE 99 HUB (z = +5.98, rotY = PI)
  // ═══════════════════════════════════════════════════════════════════════
  for (const px of [-1.06, 1.06]) {
    b.addBox(0.24, 3.24, 0.16, px, 1.62, HD - 0.24, darkWalnutMat, { castShadow: false });
  }
  b.addBox(2.58, 0.18, 0.22, 0, 3.3, HD - 0.25, mahoganyMat, { castShadow: false });

  b.addPortalDoor({
    id: 'himym_exit_hub',
    target: 'hub',
    label: 'Return to Stage 99 Lobby',
    x: 0,
    z: 5.98,
    rotationY: Math.PI,
    width: 1.56,
    height: 2.42,
    doorColor: 0x3f1b20,
    accentColor: 0xf6b73c,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'SOUNDSTAGE HUB',
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 5. SIDE WALLS — "WEST 81ST STREET" PLAQUE, MAILBOXES & ART GALLERY
  // ═══════════════════════════════════════════════════════════════════════
  // Framed "WEST 81ST STREET · NEW YORK CITY" Brass Plaque (West Brick Wall center!)
  b.addFramedArt({
    key: 'himym_west_81st_brass',
    x: -HW + 0.19,
    y: 2.58,
    z: -0.2,
    w: 2.9,
    h: 0.94,
    resW: 960,
    resH: 312,
    rotationY: Math.PI / 2,
    frameColor: 0x26170c,
    emissive: 0.2,
    draw: (c, cw, ch) => {
      const grad = c.createLinearGradient(0, 0, cw, ch);
      grad.addColorStop(0, '#c99b3c');
      grad.addColorStop(0.5, '#f0d078');
      grad.addColorStop(1, '#b5862e');
      c.fillStyle = grad;
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#2a1a0a';
      c.lineWidth = 14;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.strokeStyle = '#5a3b14';
      c.lineWidth = 4;
      c.strokeRect(32, 32, cw - 64, ch - 64);
      // Corner rivets
      for (const [rx, ry] of [[48, 48], [cw - 48, 48], [48, ch - 48], [cw - 48, ch - 48]]) {
        c.fillStyle = '#3b240b';
        c.beginPath();
        c.arc(rx, ry, 8, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#1b1106';
      c.font = 'bold 62px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('WEST 81ST STREET', cw / 2, ch * 0.41);
      c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      c.fillText('UPPER WEST SIDE  ·  NEW YORK CITY', cw / 2, ch * 0.72);
    },
  });

  // Vintage green NYC enamel street blade on West wall north flank
  b.addFramedArt({
    key: 'himym_nyc_street_sign',
    x: -HW + 0.19,
    y: 2.75,
    z: -3.5,
    w: 1.5,
    h: 0.44,
    resW: 512,
    resH: 150,
    rotationY: Math.PI / 2,
    frameColor: 0xe2e8f0,
    emissive: 0.14,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f5c36';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#f8fafc';
      c.lineWidth = 8;
      c.strokeRect(10, 10, cw - 20, ch - 20);
      c.fillStyle = '#ffffff';
      c.font = 'bold 54px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('W 81 ST  ·  NYC', cw / 2, ch / 2 + 2);
    },
  });

  // Vintage Brass Apartment Mailboxes (West wall, z = +2.65)
  const mailboxGrp = new THREE.Group();
  mailboxGrp.position.set(-HW + 0.34, 1.38, 2.55);
  const mbCasing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 1.38), agedBrassMat);
  mbCasing.castShadow = true;
  mailboxGrp.add(mbCasing);
  const boxTex = createSignTexture('himym_mailboxes', 512, 320, (c, bw, bh) => {
    c.fillStyle = '#a88136';
    c.fillRect(0, 0, bw, bh);
    const cols = 4;
    const rows = 3;
    const cw = bw / cols;
    const ch = bh / rows;
    const labels = ['1A', '1B', '2A', '2B', '3A', '3B', '3C', '4A', '4B', '4C', '5A', 'PH'];
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const y = r * ch;
        const lbl = labels[r * cols + col];
        c.fillStyle = lbl === '4C' ? '#e8c468' : lbl === 'PH' ? '#9cb2d6' : '#c79f4a';
        c.fillRect(x + 6, y + 6, cw - 12, ch - 12);
        c.strokeStyle = '#3f2b0d';
        c.lineWidth = 4;
        c.strokeRect(x + 6, y + 6, cw - 12, ch - 12);
        c.fillStyle = '#291c09';
        c.fillRect(x + 22, y + 20, cw - 44, 10);
        c.fillStyle = '#1b1106';
        c.font = 'bold 26px monospace';
        c.textAlign = 'center';
        c.fillText(lbl, x + cw / 2, y + ch * 0.72);
      }
    }
  });
  const mbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.82),
    new THREE.MeshStandardMaterial({ map: boxTex, metalness: 0.78, roughness: 0.28 })
  );
  mbFace.rotation.y = Math.PI / 2;
  mbFace.position.x = 0.145;
  mailboxGrp.add(mbFace);
  // Sticking white envelope peeking out of box 4C!
  const env = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.015, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.68 })
  );
  env.position.set(0.18, -0.22, -0.18);
  env.rotation.z = -0.14;
  mailboxGrp.add(env);
  b.group.add(mailboxGrp);
  b.addCollider(-HW, -HW + 0.56, 1.8, 3.3, 0, 1.9);

  trackBeacon(b.addEggBeacon(-HW + 0.6, 1.96, 2.55, 0xf59e0b));

  b.addInteractable({
    id: 'himym_foyer_mailbox_int',
    label: 'Brownstone Brass Mailboxes (4C)',
    actionHint: 'Check Mail',
    object: mbCasing,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.collectEasterEgg('himym_foyer_mailbox', 'Apartment 4C Mailbox', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_foyer_mailbox_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'Box 4C — Mosby / Eriksen / Aldrin',
        quote: '“One suspiciously overdue Slap Bet summons and 40 magazines for Robin.”',
        description:
          'Classic tarnished brass mailboxes guarding West 81st Street. Notice box PH has a sleek blue-tinted plaque marked “Do NOT send junk mail — Barney Stinson.”',
        accent: '#f59e0b',
      });
    },
  });

  // East wall architectural tribute plaque & vintage framed posters
  b.addFramedArt({
    key: 'himym_east_legendary_plaque',
    x: HW - 0.19,
    y: 2.58,
    z: -0.2,
    w: 2.75,
    h: 0.94,
    resW: 920,
    resH: 312,
    rotationY: -Math.PI / 2,
    frameColor: 0x1a1e28,
    emissive: 0.18,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f1626';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#6366f1';
      c.lineWidth = 10;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.strokeStyle = '#eab308';
      c.lineWidth = 4;
      c.strokeRect(32, 32, cw - 64, ch - 64);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 54px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('“IT’S GOING TO BE LEGEN—”', cw / 2, ch * 0.4);
      c.fillStyle = '#fde047';
      c.font = 'bold 34px monospace';
      c.fillText('— WAIT FOR IT —  DARY!', cw / 2, ch * 0.72);
    },
  });

  b.addFramedArt({
    key: 'himym_east_gnb_poster',
    x: HW - 0.19,
    y: 2.52,
    z: 2.65,
    w: 0.96,
    h: 1.24,
    rotationY: -Math.PI / 2,
    frameColor: 0x261a12,
    emissive: 0.1,
    draw: (c, cw, ch) => {
      c.fillStyle = '#10243a';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 10;
      c.strokeRect(16, 16, cw - 32, ch - 32);
      // Stylized architectural skyscraper silhouette
      c.fillStyle = '#60a5fa';
      c.fillRect(cw * 0.42, 74, cw * 0.16, 200);
      c.fillRect(cw * 0.36, 128, cw * 0.28, 146);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 34px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('GNB TOWER', cw / 2, 316);
      c.fillStyle = '#93c5fd';
      c.font = '600 20px monospace';
      c.fillText('T. MOSBY, ARCHITECT', cw / 2, 350);
    },
  });

  // South wall decorative NYC subway map & Slap Bet vintage art flanking Exit Door
  b.addFramedArt({
    key: 'himym_south_subway',
    x: -4.6,
    y: 2.52,
    z: HD - 0.19,
    w: 1.75,
    h: 1.12,
    rotationY: Math.PI,
    frameColor: 0x1c1917,
    emissive: 0.08,
    draw: (c, cw, ch) => {
      c.fillStyle = '#ebe5d8';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#1c1917';
      c.lineWidth = 8;
      c.strokeRect(12, 12, cw - 24, ch - 24);
      // Bold stylized Manhattan subway route lines
      const routes: Array<[string, number, number, number, number]> = [
        ['#ef4444', 60, 320, 440, 60],
        ['#22c55e', 90, 350, 460, 140],
        ['#2563eb', 40, 260, 420, 210],
        ['#eab308', 140, 40, 360, 340],
      ];
      for (const [col, x1, y1, x2, y2] of routes) {
        c.strokeStyle = col;
        c.lineWidth = 14;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      }
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(240, 195, 16, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.font = 'bold 26px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('MANHATTAN · 81ST ST', cw / 2, 348);
    },
  });

  b.addFramedArt({
    key: 'himym_south_playbook_art',
    x: 4.6,
    y: 2.52,
    z: HD - 0.19,
    w: 1.45,
    h: 1.12,
    rotationY: Math.PI,
    frameColor: 0x2a1b12,
    emissive: 0.08,
    draw: (c, cw, ch) => {
      c.fillStyle = '#2c1418';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#d9a441';
      c.lineWidth = 10;
      c.strokeRect(14, 14, cw - 28, ch - 28);
      c.fillStyle = '#fde68a';
      c.font = 'bold 46px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('3 DOORS', cw / 2, 130);
      c.fillStyle = '#f8fafc';
      c.font = '600 28px monospace';
      c.fillText('← PUB   ·   4C   ·   PH →', cw / 2, 224);
      c.fillStyle = '#fca5a5';
      c.font = 'italic 26px Georgia, serif';
      c.fillText('New York City, EST. 2005', cw / 2, 294);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 6. COZY VESTIBULE FURNITURE, POTTED PALMS & FLOOR LAMPS
  // ═══════════════════════════════════════════════════════════════════════
  // Classic tufted leather waiting benches flanking the side brick walls (wide open center!)
  b.group.add(
    b.models.spawnModel('tufted_sofa', {
      position: [-8.35, 0, -0.2],
      rotationY: Math.PI / 2,
      scale: 0.96,
      tint: 0x4b261b,
      tintOnlyLight: true,
    }),
    b.models.spawnModel('tufted_sofa', {
      position: [8.35, 0, -0.2],
      rotationY: -Math.PI / 2,
      scale: 0.96,
      tint: 0x2d323e,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-9.05, -7.65, -1.3, 0.9, 0, 0.95);
  b.addCollider(7.65, 9.05, -1.3, 0.9, 0, 0.95);

  // Small East console table holding coffee mug & architectural book
  b.addBox(0.56, 0.84, 1.4, 8.85, 0.42, 2.65, darkWalnutMat, { collide: true });
  b.addBox(0.64, 0.05, 1.5, 8.85, 0.855, 2.65, mahoganyMat, { castShadow: false });
  b.group.add(
    b.models.spawnModel('coffee_mug', { position: [8.82, 0.88, 2.3], scale: 1.05 }),
    b.models.spawnModel('desk_lamp', { position: [8.85, 0.88, 3.05], rotationY: -Math.PI / 2, scale: 0.92 })
  );

  // Lush potted palms framing corners and gallery transitions (zero blocked sightlines!)
  const palmPositions: Array<[number, number, number]> = [
    [-8.65, -5.25, 1.25],
    [-2.75, -5.35, 1.05],
    [2.75, -5.35, 1.05],
    [8.65, -5.25, 1.25],
    [-8.65, 5.2, 1.2],
    [8.65, 5.2, 1.2],
  ];
  for (const [px, pz, sc] of palmPositions) {
    b.group.add(b.models.spawnModel('potted_plant', { position: [px, 0, pz], scale: sc }));
    b.addCollider(px - 0.36, px + 0.36, pz - 0.36, pz + 0.36, 0, 1.2);
  }

  // Warm brass floor lamps flanking side seating & north penthouse edge
  b.group.add(
    b.models.spawnModel('floor_lamp', { position: [-8.3, 0, -2.5], scale: 1.06 }),
    b.models.spawnModel('floor_lamp', { position: [8.3, 0, -2.5], scale: 1.06 }),
    b.models.spawnModel('floor_lamp', { position: [-3.8, 0, 5.35], scale: 1.02 }),
    b.models.spawnModel('floor_lamp', { position: [3.8, 0, 5.35], scale: 1.02 })
  );

  // ═══════════════════════════════════════════════════════════════════════
  // 7. BALANCED PRESTIGE LIGHTING (DAY / GOLDEN / NIGHT)
  // ═══════════════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xfff2dc, 0x4a3b30, 1.38);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xfff2dd, 1.85);
  key.position.set(4.5, 10.5, 8.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 9;
  key.shadow.camera.bottom = -9;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 28;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key);

  // Soft architectural RectAreaLight gallery washes over all 3 hero portals & center rug
  const rectCenter = b.addRectLight(0, H - 0.25, 1.4, 8.0, 2.4, 0xffe9c7, 4.6, [0, 0, -1.0]);
  const rectBar = b.addRectLight(-5.4, H - 0.25, -4.1, 4.4, 1.7, 0xd8f5df, 4.1, [-5.4, 1.3, -6.0]);
  const rectTed = b.addRectLight(0, H - 0.25, -4.1, 4.2, 1.7, 0xffe6b3, 4.5, [0, 1.4, -6.0]);
  const rectBarney = b.addRectLight(5.4, H - 0.25, -4.1, 4.4, 1.7, 0xb8d0ff, 4.5, [5.4, 1.4, -6.0]);

  // 8 Balanced Practical PointLights (no blackout, no glare!)
  const ptMacNeon = b.addPointLight(-5.4, 2.75, -4.85, 0x7af09e, 9.5, 10);
  const ptMacAmber = b.addPointLight(-7.2, 2.35, -3.2, 0xffbd6d, 9.5, 10);
  const ptTedLantern = b.addPointLight(0, 2.95, -4.65, 0xffd992, 12.5, 11);
  const ptHornAccent = b.addPointLight(1.58, 2.45, -5.25, 0x93c5fd, 7.5, 6);
  const ptBarneySapph = b.addPointLight(5.4, 2.85, -4.65, 0x6e9bff, 12.0, 10);
  const ptWestWall = b.addPointLight(-7.2, 2.6, 1.4, 0xffcf8d, 10.5, 12);
  const ptEastWall = b.addPointLight(7.2, 2.6, 1.4, 0xffcf8d, 10.5, 12);
  const ptSouthExit = b.addPointLight(0, 3.3, 3.8, 0xffdfb0, 12.0, 13);

  // Subtle volumetric warm atmosphere shafts & floating golden dust motes
  b.addVolumetricShaft(-5.6, 2.2, 0.8, 2.2, 4.6, 0.22, 0.28, -0.35, 0xffe0ad, 0.055);
  b.addVolumetricShaft(5.6, 2.2, 0.8, 2.2, 4.6, 0.22, -0.28, 0.35, 0xd8e5ff, 0.048);
  b.addDustMotes(0, 2.1, -0.4, 15, 2.8, 9, 100, 0xffe9c2);

  // ═══════════════════════════════════════════════════════════════════════
  // 8. ZONES, TOUR KEYFRAMES, MOOD & ANIMATION LOOP
  // ═══════════════════════════════════════════════════════════════════════
  b.addZone('West 81st Street Foyer', -HW, HW, -HD, HD);
  b.addZone("MacLaren's Pub Threshold", -9.5, -2.8, -6.2, -2.2);
  b.addZone('Apartment 4C Landing', -2.8, 2.8, -6.2, -2.2);
  b.addZone('Penthouse Elevator Lobby', 2.8, 9.5, -6.2, -2.2);

  b.tourKeyframes.push(
    { position: { x: 0, y: 1.85, z: 4.9 }, lookAt: { x: 0, y: 1.85, z: -5.9 }, duration: 4.8, label: 'West 81st Street — 3 Iconic Doors' },
    { position: { x: -4.2, y: 1.75, z: -1.4 }, lookAt: { x: -5.4, y: 2.0, z: -5.9 }, duration: 4.2, label: "MacLaren's Pub · Est. 1995" },
    { position: { x: -0.4, y: 1.7, z: -1.8 }, lookAt: { x: 0, y: 1.9, z: -5.9 }, duration: 4.4, label: 'Apt 4C — Umbrella & Blue Horn' },
    { position: { x: 4.2, y: 1.8, z: -1.4 }, lookAt: { x: 5.4, y: 2.0, z: -5.9 }, duration: 4.2, label: "Barney's Penthouse Elevator · PH" },
    { position: { x: -3.8, y: 1.85, z: 1.2 }, lookAt: { x: -9.3, y: 2.2, z: 0.4 }, duration: 4.2, label: 'Brass Plaque & 4C Mailboxes' }
  );

  let baseBarneyPt = 12.0;
  let baseMacPt = 9.5;
  let baseTedPt = 12.5;
  let baseHornPt = 7.5;

  const applyMood = (mood: LightingMood) => {
    if (mood === 'day') {
      hemi.intensity = 1.38;
      hemi.color.setHex(0xfff2dc);
      hemi.groundColor.setHex(0x4a3b30);
      key.intensity = 1.85;
      key.color.setHex(0xfff2dd);
      rectCenter.intensity = 4.6 * 0.44;
      rectBar.intensity = 4.1 * 0.44;
      rectTed.intensity = 4.5 * 0.44;
      rectBarney.intensity = 4.5 * 0.44;
      baseMacPt = 9.5;
      baseTedPt = 12.5;
      baseHornPt = 7.5;
      baseBarneyPt = 12.0;
      ptMacAmber.intensity = 9.5;
      ptWestWall.intensity = 10.5;
      ptEastWall.intensity = 10.5;
      ptSouthExit.intensity = 12.0;
      coveGlowMat.emissiveIntensity = 0.85;
      sconceGlowMat.emissiveIntensity = 1.0;
    } else if (mood === 'golden') {
      hemi.intensity = 1.15;
      hemi.color.setHex(0xffcfa0);
      hemi.groundColor.setHex(0x3e2d24);
      key.intensity = 1.65;
      key.color.setHex(0xffbd78);
      rectCenter.intensity = 4.1 * 0.44;
      rectBar.intensity = 4.0 * 0.44;
      rectTed.intensity = 4.4 * 0.44;
      rectBarney.intensity = 4.2 * 0.44;
      baseMacPt = 11.0;
      baseTedPt = 14.0;
      baseHornPt = 8.2;
      baseBarneyPt = 13.0;
      ptMacAmber.intensity = 11.0;
      ptWestWall.intensity = 11.8;
      ptEastWall.intensity = 11.8;
      ptSouthExit.intensity = 13.0;
      coveGlowMat.emissiveIntensity = 1.05;
      sconceGlowMat.emissiveIntensity = 1.15;
    } else {
      hemi.intensity = 0.92;
      hemi.color.setHex(0xaec3f0);
      hemi.groundColor.setHex(0x28232d);
      key.intensity = 1.0;
      key.color.setHex(0x9bbaff);
      rectCenter.intensity = 3.2 * 0.44;
      rectBar.intensity = 3.8 * 0.44;
      rectTed.intensity = 3.9 * 0.44;
      rectBarney.intensity = 4.6 * 0.44;
      baseMacPt = 12.5;
      baseTedPt = 14.5;
      baseHornPt = 9.0;
      baseBarneyPt = 15.0;
      ptMacAmber.intensity = 12.5;
      ptWestWall.intensity = 12.8;
      ptEastWall.intensity = 12.8;
      ptSouthExit.intensity = 13.5;
      coveGlowMat.emissiveIntensity = 1.2;
      sconceGlowMat.emissiveIntensity = 1.28;
    }
    ptMacNeon.intensity = baseMacPt;
    ptTedLantern.intensity = baseTedPt;
    ptHornAccent.intensity = baseHornPt;
    ptBarneySapph.intensity = baseBarneyPt;
  };
  applyMood(ctx.initialMood);

  return {
    id: 'himym',
    title: 'HIMYM 3-Door NYC Foyer',
    showBadge: 'HOW I MET YOUR MOTHER · 3 DOORS',
    accent: '#eab308',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -HW, maxX: HW, minZ: -HD, maxZ: HD },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 1.08,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.02, 1.0, 0.97],
      vignette: 0.22,
      bloomStrength: 0.24,
      bloomThreshold: 0.92,
    },
    fogColor: { day: 0x2f251e, golden: 0x2b1e19, night: 0x101320 },
    fogDensity: 0.008,
    backgroundColor: { day: 0x241c17, golden: 0x1d1412, night: 0x090c16 },
    envIntensity: { day: 0.88, golden: 0.84, night: 0.78 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);

      // Gentle MacLaren's green/amber neon marquee breathing
      macNeonMat.emissiveIntensity = 1.04 + Math.sin(elapsed * 2.3) * 0.1;
      ptMacNeon.intensity = baseMacPt + Math.sin(elapsed * 2.3) * 0.9;

      // Subtle Barney sapphire elevator pulse + interactive call button surge
      const basePh = 1.15 + Math.sin(elapsed * 2.0) * 0.12;
      if (elevatorSurgeTimer > 0) {
        elevatorSurgeTimer = Math.max(0, elevatorSurgeTimer - dt);
        const surge = Math.sin((elevatorSurgeTimer / 1.6) * Math.PI);
        phHeaderMat.emissiveIntensity = basePh + surge * 0.85;
        barneyLedMat.emissiveIntensity = 1.25 + surge * 1.1;
        ptBarneySapph.intensity = baseBarneyPt + surge * 12;
      } else {
        phHeaderMat.emissiveIntensity = basePh;
        barneyLedMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.0) * 0.15;
        ptBarneySapph.intensity = baseBarneyPt + Math.sin(elapsed * 2.0) * 0.8;
      }

      // Gentle interactive Yellow Umbrella twirl
      if (umbSpinTimer > 0) {
        umbSpinTimer = Math.max(0, umbSpinTimer - dt);
        const decay = umbSpinTimer / 1.4;
        umbTilt.rotation.y = 0.3 + Math.sin(elapsed * 18) * 0.35 * decay;
        umbYellowMat.emissiveIntensity = 0.48 + decay * 0.42;
      } else {
        umbTilt.rotation.y = 0.3;
        umbYellowMat.emissiveIntensity = 0.46 + Math.sin(elapsed * 1.8) * 0.06;
      }

      // Subtle breathing on collectible Easter egg beacons
      for (let i = 0; i < eggBeacons.length; i++) {
        eggBeacons[i].rotation.y = elapsed * 1.6 + i;
        eggBeacons[i].position.y = eggBeaconBaseY[i] + Math.sin(elapsed * 2.2 + i) * 0.05;
      }
    },
  };
}
