import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeBrickMat,
  makeEmissiveMat,
  makeFabricMat,
  makeGlassMat,
  makeMarbleMat,
  makeMetalMat,
  makePlasterMat,
  makeTileMat,
  makeWoodMat,
} from '@/engine/core/materials';
import {
  createSignTexture,
  getRugTexture,
  getSkylineTexture,
} from '@/engine/core/pbrTextures';

const BRO_CODE_ARTICLES = [
  'Article 1: "Bros before… well, you know the rest."',
  'Article 2: "A Bro is always entitled to do something stupid, as long as the rest of his Bros are all doing it."',
  'Article 24: "When wearing a baseball cap, a Bro may position the brim at either 12 or 6 o’clock."',
  'Article 34: "Bros cannot make eye contact during a Devil’s Threeway."',
  'Article 58: "A Bro does not share dessert."',
  'Article 87: "A Bro shall at all times say yes."',
  'Article 115: "The ‘Leash’ rule: Wait three days before calling back… unless it’s legendary."',
];

const APARTMENT_TRACKS = [
  "I'm Gonna Be (500 Miles) — The Proclaimers (Side A, Stuck!)",
  'The Funeral — Band of Horses',
  'Shake It Out — Florence + The Machine',
  'Simple Song — The Shins',
  'La Vie en Rose — Tracy McConnell (Ukulele)',
  'Inside of Love — Nada Surf',
];

export function buildHimymTedSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);

  const H = 3.2;
  const WT = 0.24;
  const WT_INT = 0.2;

  // ═══════════════════════════════════════════════════════════════════════
  // MATERIALS — Authentic Upper West Side Pre-War Palette
  // Smooth fine-grain walnut/dark (rx <= 2, ry <= 2) => ZERO plank-grid or glitter
  // ═══════════════════════════════════════════════════════════════════════
  const creamPlaster = makePlasterMat('#d6cbb8', 2, 2, 0.92);
  const bedroomTedPlaster = makePlasterMat('#c7c0b2', 2, 2, 0.92);
  const bedroomMlPlaster = makePlasterMat('#d4c2b2', 2, 2, 0.92);
  const bathUpperPlaster = makePlasterMat('#dfe3dc', 2, 2, 0.88);
  const ceilingPlaster = makePlasterMat('#eae2d3', 3, 3, 0.94);

  const brickHero = makeBrickMat('red', 5, 2);
  const brickExterior = makeBrickMat('warm', 5, 4);

  const oakFloor = makeWoodMat('oak', 6, 5, 0.64, 0.08);
  const smoothWalnut = makeWoodMat('walnut', 1, 1, 0.62, 0.08);
  const smoothDarkWood = makeWoodMat('dark', 1, 1, 0.64, 0.08);
  const smoothHoneyWood = makeWoodMat('oak', 1, 1, 0.62, 0.08);

  const kitchenFloorTile = makeTileMat('#ded6c7', '#bdb4a4', 5, 6);
  const subwayTile = makeTileMat('#ece8df', '#cbc4b7', 5, 2);
  const bathFloorTile = makeTileMat('#d4e0de', '#aeb8b6', 6, 7);
  const bathWallTile = makeTileMat('#e7ece9', '#c6ceca', 6, 3);

  const lightMarble = makeMarbleMat(false, 1, 1);
  const brassMat = makeMetalMat(0xd4ad52, 0.28, 0.88);
  const chromeMat = makeMetalMat(0xd7dde5, 0.2, 0.92);
  const wroughtIron = makeMetalMat(0x1f2329, 0.52, 0.72);
  const creamTrim = new THREE.MeshStandardMaterial({ color: 0xeee8db, roughness: 0.52, metalness: 0.03 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.22, metalness: 0.04 });
  const matteBlack = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.72, metalness: 0.15 });
  const glassPaneMat = makeGlassMat(0xdceeff, 0.22);

  // Track dynamic mood/animation handles
  const skylineMats: THREE.MeshBasicMaterial[] = [];
  const exteriorGlowMats: THREE.MeshStandardMaterial[] = [];
  const lampShadeMats: THREE.MeshStandardMaterial[] = [];
  const eggBeacons: THREE.Mesh[] = [];
  const eggBeaconBaseY: number[] = [];
  const trackBeacon = (m: THREE.Mesh) => {
    eggBeacons.push(m);
    eggBeaconBaseY.push(m.position.y);
  };

  // ═══════════════════════════════════════════════════════════════════════
  // FLOORS & CEILING (x: -8.5..8.5, z: -7.5..7.5, H = 3.2m)
  // ═══════════════════════════════════════════════════════════════════════
  b.addFloor(17.0, 15.0, 0, 0, 0, oakFloor, false);
  // Subtle ceramic tile floor inlays for Galley Kitchen & Shared Bathroom
  b.addBox(3.46, 0.014, 6.75, -6.65, 0.007, 0.02, kitchenFloorTile, { castShadow: false });
  b.addBox(3.46, 0.014, 5.1, 6.65, 0.007, 4.85, bathFloorTile, { castShadow: false });
  b.addCeiling(17.2, 15.2, 0, H, 0, ceilingPlaster);

  // Pre-war Upper West Side smooth walnut ceiling beams across living area
  for (const bz of [-4.6, -1.2, 2.2]) {
    b.addBox(9.5, 0.15, 0.2, 0, H - 0.075, bz, smoothWalnut, { castShadow: false });
  }
  // Living room brass flush-mount fixtures & ceiling fan anchor
  const addCeilingFixture = (x: number, z: number, radius = 0.22, emissiveColor = 0xfff0d0) => {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.025, radius + 0.025, 0.06, 20), brassMat);
    rim.position.set(x, H - 0.03, z);
    const globeMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ea,
      emissive: new THREE.Color(emissiveColor),
      emissiveIntensity: 0.95,
      roughness: 0.3,
    });
    lampShadeMats.push(globeMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), globeMat);
    globe.position.set(x, H - 0.04, z);
    globe.scale.y = 0.55;
    b.group.add(rim, globe);
  };
  addCeilingFixture(0.0, 5.2, 0.21);
  addCeilingFixture(-6.55, 0.2, 0.2);
  addCeilingFixture(6.5, 0.0, 0.19);
  addCeilingFixture(6.6, -4.8, 0.19);
  addCeilingFixture(-6.6, -5.3, 0.19);
  addCeilingFixture(6.65, 4.9, 0.2, 0xf2f6ff);

  // Gently spinning living room ceiling fan (x: -0.3, z: -3.0)
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-0.3, H - 0.04, -3.0);
  const fanCanopy = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.08, 16), brassMat);
  fanCanopy.position.y = -0.04;
  const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12), brassMat);
  fanRod.position.y = -0.16;
  const fanHub = new THREE.Group();
  fanHub.position.y = -0.28;
  const fanMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.09, 20), brassMat);
  const fanLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e3,
    emissive: new THREE.Color(0xffe4b3),
    emissiveIntensity: 1.05,
    roughness: 0.28,
  });
  lampShadeMats.push(fanLightMat);
  const fanBulb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), fanLightMat);
  fanBulb.position.y = -0.08;
  fanBulb.scale.y = 0.58;
  fanHub.add(fanMotor, fanBulb);
  for (let i = 0; i < 5; i++) {
    const bladeAnchor = new THREE.Group();
    bladeAnchor.rotation.y = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.04), brassMat);
    arm.position.set(0.16, 0.01, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.014, 0.13), smoothWalnut);
    blade.position.set(0.45, 0.01, 0);
    blade.rotation.x = 0.12;
    bladeAnchor.add(arm, blade);
    fanHub.add(bladeAnchor);
  }
  fanGroup.add(fanCanopy, fanRod, fanHub);
  b.group.add(fanGroup);

  // ═══════════════════════════════════════════════════════════════════════
  // HELPER — Recessed Double-Hung Brownstone Window Wall Opening
  // ═══════════════════════════════════════════════════════════════════════
  const addBrownstoneWindow = (opts: {
    x: number;
    z: number;
    axis: 'x' | 'z';
    width: number;
    sillY: number;
    topY: number;
    wallMat: THREE.Material;
    curtains?: boolean;
    curtainColor?: number;
    inwardSign: 1 | -1; // +1 if interior is in +axis perpendicular direction
  }) => {
    const w = opts.width;
    const h = opts.topY - opts.sillY;
    const cy = opts.sillY + h / 2;
    const isAlongZ = opts.axis === 'z'; // lies in YZ plane (West/East wall)

    const placePiece = (
      pw: number,
      ph: number,
      pd: number,
      uOff: number,
      py: number,
      nOff: number,
      mat: THREE.Material,
      collide = false,
      castShadow = true
    ) => {
      const gx = isAlongZ ? opts.x + nOff * opts.inwardSign : opts.x + uOff;
      const gz = isAlongZ ? opts.z + uOff : opts.z + nOff * opts.inwardSign;
      const bw = isAlongZ ? pd : pw;
      const bd = isAlongZ ? pw : pd;
      return b.addBox(bw, ph, bd, gx, py, gz, mat, { collide, castShadow });
    };

    // Knee wall & top header
    if (opts.sillY > 0.04) {
      placePiece(w, opts.sillY, WT, 0, opts.sillY / 2, 0, opts.wallMat, true);
    }
    const headerH = H - opts.topY;
    if (headerH > 0.04) {
      placePiece(w, headerH, WT, 0, opts.topY + headerH / 2, 0, opts.wallMat, false);
    }

    // Cream casing, deep sill, double-hung sash frame & muntins
    placePiece(w + 0.18, 0.065, WT + 0.12, 0, opts.sillY + 0.01, 0.02, creamTrim, false);
    placePiece(w + 0.18, 0.08, WT + 0.08, 0, opts.topY - 0.01, 0.01, creamTrim, false);
    placePiece(0.08, h + 0.08, WT + 0.06, -w / 2 + 0.02, cy, 0.01, creamTrim, false);
    placePiece(0.08, h + 0.08, WT + 0.06, w / 2 - 0.02, cy, 0.01, creamTrim, false);
    // Meeting rail + muntins
    placePiece(w - 0.08, 0.05, 0.07, 0, cy + 0.04, 0, creamTrim, false, false);
    placePiece(0.04, h, 0.05, 0, cy, 0, creamTrim, false, false);
    placePiece(w - 0.08, 0.032, 0.045, 0, opts.sillY + h * 0.27, 0, creamTrim, false, false);
    placePiece(w - 0.08, 0.032, 0.045, 0, opts.sillY + h * 0.77, 0, creamTrim, false, false);
    // Glass pane
    placePiece(w - 0.06, h - 0.04, 0.024, 0, cy, 0, glassPaneMat, false, false);

    // Optional soft linen drapes framing window
    if (opts.curtains) {
      const drapeMat = makeFabricMat(opts.curtainColor ?? 0xe2d6c2, 0xfff8eb, 0.9);
      const drapeH = h + 0.55;
      const drapeY = opts.topY + 0.1 - drapeH / 2;
      for (const side of [-1, 1]) {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.135, drapeH, 12), drapeMat);
        const u = side * (w / 2 + 0.14);
        const gx = isAlongZ ? opts.x + 0.2 * opts.inwardSign : opts.x + u;
        const gz = isAlongZ ? opts.z + u : opts.z + 0.2 * opts.inwardSign;
        mesh.position.set(gx, Math.max(drapeH / 2, drapeY), gz);
        mesh.scale.set(isAlongZ ? 0.65 : 1.0, 1.0, isAlongZ ? 1.0 : 0.65);
        mesh.castShadow = true;
        b.group.add(mesh);
      }
      // Brass curtain rod
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, w + 0.68, 12), brassMat);
      rod.rotation.z = isAlongZ ? 0 : Math.PI / 2;
      rod.rotation.x = isAlongZ ? Math.PI / 2 : 0;
      const rx = isAlongZ ? opts.x + 0.2 * opts.inwardSign : opts.x;
      const rz = isAlongZ ? opts.z : opts.z + 0.2 * opts.inwardSign;
      rod.position.set(rx, opts.topY + 0.14, rz);
      b.group.add(rod);
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // PERIMETER & INTERIOR WALLS
  // ═══════════════════════════════════════════════════════════════════════
  // North Outer Wall (z = -7.5, inner face z = -7.38!)
  b.addWall(-8.5, -7.5, -4.8, -7.5, H, WT, bedroomMlPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addWall(-4.8, -7.5, 4.8, -7.5, H, WT, brickHero, {
    addBaseboard: true,
    baseboardColor: 0x3b281c,
    crownColor: 0xeee8db,
  });
  b.addWall(4.8, -7.5, 8.5, -7.5, H, WT, bedroomTedPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });

  // South Outer Wall (z = 7.5, with sunlit bay window at x = -7.0..-4.8)
  b.addWall(-8.5, 7.5, -7.0, 7.5, H, WT, creamPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addWall(-4.8, 7.5, 4.8, 7.5, H, WT, creamPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addWall(4.8, 7.5, 8.5, 7.5, H, WT, bathUpperPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  addBrownstoneWindow({
    x: -5.9,
    z: 7.5,
    axis: 'x',
    width: 2.2,
    sillY: 0.65,
    topY: 2.75,
    wallMat: creamPlaster,
    curtains: true,
    curtainColor: 0xe3d8c3,
    inwardSign: -1,
  });

  // West Outer Wall (x = -8.5, 3 windows: M&L Bedroom, Kitchen, Fire Escape!)
  b.addWall(-8.5, -7.5, -8.5, -5.1, H, WT, bedroomMlPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  addBrownstoneWindow({
    x: -8.5,
    z: -4.4,
    axis: 'z',
    width: 1.4,
    sillY: 0.85,
    topY: 2.65,
    wallMat: bedroomMlPlaster,
    curtains: true,
    curtainColor: 0xc9b4aa,
    inwardSign: 1,
  });
  b.addWall(-8.5, -3.7, -8.5, 0.0, H, WT, creamPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  addBrownstoneWindow({
    x: -8.5,
    z: 0.7,
    axis: 'z',
    width: 1.4,
    sillY: 1.15,
    topY: 2.65,
    wallMat: creamPlaster,
    curtains: false,
    inwardSign: 1,
  });
  b.addWall(-8.5, 1.4, -8.5, 4.35, H, WT, creamPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  addBrownstoneWindow({
    x: -8.5,
    z: 5.4,
    axis: 'z',
    width: 2.1,
    sillY: 0.62,
    topY: 2.75,
    wallMat: creamPlaster,
    curtains: true,
    curtainColor: 0xe3d8c3,
    inwardSign: 1,
  });
  b.addWall(-8.5, 6.45, -8.5, 7.5, H, WT, creamPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });

  // East Outer Wall (x = 8.5, Ted's Bedroom window at z = -4.9..-3.3)
  b.addWall(8.5, -7.5, 8.5, -4.9, H, WT, bedroomTedPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  addBrownstoneWindow({
    x: 8.5,
    z: -4.1,
    axis: 'z',
    width: 1.6,
    sillY: 0.85,
    topY: 2.65,
    wallMat: bedroomTedPlaster,
    curtains: true,
    curtainColor: 0x8ea0ab,
    inwardSign: -1,
  });
  b.addWall(8.5, -3.3, 8.5, 2.2, H, WT, creamPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addWall(8.5, 2.2, 8.5, 7.5, H, WT, bathUpperPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });

  // Interior Room Partitions (All doorways >= 1.32m wide, 2.32m tall -> real furnished rooms!)
  // Marshall & Lily's Bedroom (x: -8.3..-4.8, z: -7.3..-3.4)
  b.addWall(-8.5, -3.4, -4.8, -3.4, H, WT_INT, bedroomMlPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addDoorwayWall(-4.8, -7.5, -4.8, -3.4, H, WT_INT, creamPlaster, 0.744, 1.32, 2.32, {
    trimColor: 0xeee8db,
    addBaseboard: true,
    baseboardColor: 0xeee8db,
  });
  b.addSwingingDoor({
    id: 'himym_ted_door_ml',
    label: "Marshall & Lily's Bedroom",
    x: -4.8,
    z: -4.45,
    rotationY: -Math.PI / 2,
    width: 1.32,
    height: 2.32,
    color: 0x6b4b32,
    openAngle: -Math.PI * 0.48, // swings West (-X) into M&L bedroom
    startOpen: true,
  });

  // Ted's Bedroom (x: 4.8..8.3, z: -7.3..-2.2)
  b.addWall(4.8, -2.2, 8.5, -2.2, H, WT_INT, bedroomTedPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addDoorwayWall(4.8, -7.5, 4.8, -2.2, H, WT_INT, creamPlaster, 0.575, 1.32, 2.32, {
    trimColor: 0xeee8db,
    addBaseboard: true,
    baseboardColor: 0xeee8db,
  });
  b.addSwingingDoor({
    id: 'himym_ted_door_ted',
    label: "Ted's Bedroom",
    x: 4.8,
    z: -4.45,
    rotationY: -Math.PI / 2,
    width: 1.32,
    height: 2.32,
    color: 0x6b4b32,
    openAngle: Math.PI * 0.48, // swings East (+X) into Ted's bedroom
    startOpen: true,
  });

  // Shared Bathroom (x: 4.8..8.3, z: 2.2..7.2)
  b.addWall(4.8, 2.2, 8.5, 2.2, H, WT_INT, bathUpperPlaster, {
    addBaseboard: true,
    baseboardColor: 0xeee8db,
    crownColor: 0xeee8db,
  });
  b.addDoorwayWall(4.8, 2.2, 4.8, 7.5, H, WT_INT, creamPlaster, 0.255, 1.32, 2.32, {
    trimColor: 0xeee8db,
    addBaseboard: true,
    baseboardColor: 0xeee8db,
  });
  b.addSwingingDoor({
    id: 'himym_ted_door_bath',
    label: 'Shared Bathroom',
    x: 4.8,
    z: 3.55,
    rotationY: -Math.PI / 2,
    width: 1.32,
    height: 2.32,
    color: 0xe6dfd0,
    openAngle: Math.PI * 0.48, // swings East (+X) into bathroom
    startOpen: false,
  });

  // ═══════════════════════════════════════════════════════════════════════
  // EXTERIOR W. 81ST STREET BROWNSTONES, SKY & WROUGHT-IRON FIRE ESCAPE
  // ═══════════════════════════════════════════════════════════════════════
  const skyWestMat = new THREE.MeshBasicMaterial({ map: getSkylineTexture('nyc', ctx.initialMood) });
  skylineMats.push(skyWestMat);
  const skyWest = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), skyWestMat);
  skyWest.position.set(-15.5, 3.2, 0.0);
  skyWest.rotation.y = Math.PI / 2;
  b.group.add(skyWest);

  const skyEast = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), skyWestMat);
  skyEast.position.set(14.5, 2.6, -4.1);
  skyEast.rotation.y = -Math.PI / 2;
  b.group.add(skyEast);

  const skySouth = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), skyWestMat);
  skySouth.position.set(-5.9, 2.8, 14.5);
  skySouth.rotation.y = Math.PI;
  b.group.add(skySouth);

  // Opposite-side red-brick Upper West Side buildings across W. 81st Street
  const buildAcrossFacade = (x: number, z: number, rotY: number, w: number, h: number, key: string) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    fg.rotation.y = rotY;
    const facade = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), brickExterior);
    facade.position.y = h / 2 - 1.2;
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.25, 0.36, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x615044, roughness: 0.85 })
    );
    cornice.position.set(0, h - 1.2, 0.14);
    fg.add(facade, cornice);
    const extWinMat = new THREE.MeshStandardMaterial({
      color: 0x3b4654,
      emissive: new THREE.Color(0xffd28a),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    exteriorGlowMats.push(extWinMat);
    const cols = Math.max(3, Math.floor(w / 2.2));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = -w / 2 + 1.15 + c * ((w - 2.3) / Math.max(1, cols - 1));
        const wy = 0.2 + r * 2.2;
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.48, 0.08), new THREE.MeshStandardMaterial({ color: 0x3d3630, roughness: 0.7 }));
        winFrame.position.set(wx, wy, 0.21);
        const isLit = (r + c + key.length) % 3 !== 0;
        const pane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.9, 1.3),
          isLit ? extWinMat : new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.22 })
        );
        pane.position.set(wx, wy, 0.255);
        fg.add(winFrame, pane);
      }
    }
    b.group.add(fg);
  };
  buildAcrossFacade(-13.8, 0.8, Math.PI / 2, 16.5, 8.8, 'west');
  buildAcrossFacade(-5.9, 12.8, Math.PI, 9.0, 8.2, 'south');
  buildAcrossFacade(13.2, -4.1, -Math.PI / 2, 8.5, 8.2, 'east');

  // Authentic Black Wrought-Iron Fire Escape Ledge outside West Window (x: -9.85..-8.62, z: 3.9..6.9)
  const fireEscGrp = new THREE.Group();
  const feY = 0.56;
  // Steel grating deck bars
  for (let gx = -9.78; gx <= -8.68; gx += 0.14) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 3.0), wroughtIron);
    slat.position.set(gx, feY, 5.4);
    fireEscGrp.add(slat);
  }
  for (const gz of [3.95, 5.4, 6.85]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.06), wroughtIron);
    beam.position.set(-9.25, feY - 0.015, gz);
    fireEscGrp.add(beam);
  }
  // Guardrails & vertical balusters
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 3.04), wroughtIron);
  railTop.position.set(-9.82, feY + 1.02, 5.4);
  const railMid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 3.04), wroughtIron);
  railMid.position.set(-9.82, feY + 0.52, 5.4);
  fireEscGrp.add(railTop, railMid);
  for (const sz of [3.92, 6.88]) {
    const sRail = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.05, 0.05), wroughtIron);
    sRail.position.set(-9.22, feY + 1.02, sz);
    fireEscGrp.add(sRail);
  }
  for (let bz = 3.95; bz <= 6.85; bz += 0.24) {
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.04, 6), wroughtIron);
    bal.position.set(-9.82, feY + 0.52, bz);
    fireEscGrp.add(bal);
  }
  // Angled escape ladder going upward past the window
  const ladder = new THREE.Group();
  ladder.position.set(-9.42, feY + 1.6, 4.45);
  ladder.rotation.x = 0.22;
  for (const lx of [-0.22, 0.22]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.6, 0.04), wroughtIron);
    stile.position.x = lx;
    ladder.add(stile);
  }
  for (let ry = -1.4; ry <= 1.4; ry += 0.35) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6), wroughtIron);
    rung.rotation.z = Math.PI / 2;
    rung.position.y = ry;
    ladder.add(rung);
  }
  fireEscGrp.add(ladder);
  // Small terracotta herb box perched on outer fire escape sill
  const flowerBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.2, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x9b4f38, roughness: 0.85 })
  );
  flowerBox.position.set(-8.74, 0.74, 5.4);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.88 });
  for (const fz of [5.18, 5.4, 5.62]) {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 1), foliageMat);
    bush.position.set(-8.74, 0.92, fz);
    fireEscGrp.add(bush);
  }
  fireEscGrp.add(flowerBox);
  b.group.add(fireEscGrp);

  // Interactive Fire Escape Access Prop on inside sill
  const feLatch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.14), brassMat);
  feLatch.position.set(-8.36, 1.72, 5.4);
  b.group.add(feLatch);
  b.addInteractable({
    id: 'himym_fire_escape',
    label: 'W. 81st St. Fire Escape Window',
    actionHint: 'Peek Outside',
    object: feLatch,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.openInspect({
        id: 'himym_fire_escape_card',
        showTitle: 'UPPER WEST SIDE · W. 81ST ST.',
        title: 'The Fire Escape & MacLaren’s Below',
        quote: '“One floor down to MacLaren’s — or straight out the fire escape for emergency pizza runs.”',
        description:
          'Classic New York brownstone charm: double-hung sash frames overlooking the weathered brick across West 81st Street, complete with wrought-iron grates and a fresh herb box on the sill.',
        accent: '#d9a441',
      });
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // ENTRY FOYER & RETURN PORTALS (z = 7.3)
  // ═══════════════════════════════════════════════════════════════════════
  b.addPortalDoor({
    id: 'himym_ted_back_foyer',
    target: 'himym',
    label: 'Back to HIMYM 3-Door Foyer',
    x: -2.8,
    z: 7.3,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.36,
    doorColor: 0x5c3a21,
    accentColor: 0xeab308,
    plaqueText: '← HIMYM 3-DOOR FOYER',
    plaqueSub: 'MACLAREN’S · BARNEY’S',
  });

  b.addPortalDoor({
    id: 'himym_ted_exit_hub',
    target: 'hub',
    label: 'Exit to Stage 99 Lobby',
    x: 2.8,
    z: 7.3,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.36,
    doorColor: 0x2c3342,
    accentColor: 0xf6b73c,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'SOUNDSTAGE HUB',
  });

  // Cozy entryway console bench + buzzer intercom between the two doors
  b.addBox(1.45, 0.055, 0.42, 0.0, 0.74, 7.12, smoothWalnut, { collide: true });
  for (const lx of [-0.62, 0.62]) {
    b.addBox(0.055, 0.72, 0.055, lx, 0.36, 7.0, smoothWalnut);
    b.addBox(0.055, 0.72, 0.055, lx, 0.36, 7.24, smoothWalnut);
  }
  const keyDish = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.035, 16), brassMat);
  keyDish.position.set(0.25, 0.785, 7.12);
  const mailStack = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.045, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xf0eadb, roughness: 0.8 })
  );
  mailStack.position.set(-0.22, 0.79, 7.12);
  mailStack.rotation.y = 0.18;
  b.group.add(keyDish, mailStack);

  // Subtle brass intercom buzzer panel beside the foyer door
  b.addBox(0.16, 0.3, 0.035, -3.72, 1.38, 7.35, brassMat, { castShadow: false });

  // Framed vintage NYC Subway Map above entry console (facing North into room)
  b.addFramedArt({
    key: 'himym_ted_subway_map',
    x: 0.0,
    y: 1.88,
    z: 7.35,
    w: 1.75,
    h: 1.05,
    rotationY: Math.PI,
    frameColor: 0x261d16,
    draw: (c, cw, ch) => {
      c.fillStyle = '#e8dfc9';
      c.fillRect(0, 0, cw, ch);
      // Hudson & East Rivers
      c.fillStyle = '#b4c9d6';
      c.fillRect(0, 0, 88, ch);
      c.fillRect(cw - 110, 0, 110, ch);
      // Subway trunk lines
      c.lineWidth = 10;
      c.strokeStyle = '#dc2626'; c.beginPath(); c.moveTo(118, ch); c.lineTo(190, 22); c.stroke();
      c.strokeStyle = '#2563eb'; c.beginPath(); c.moveTo(165, ch); c.lineTo(280, 18); c.stroke();
      c.strokeStyle = '#16a34a'; c.beginPath(); c.moveTo(290, ch); c.lineTo(360, 26); c.stroke();
      c.strokeStyle = '#eab308'; c.beginPath(); c.moveTo(110, 250); c.lineTo(395, 115); c.stroke();
      c.strokeStyle = '#9333ea'; c.beginPath(); c.moveTo(90, 185); c.lineTo(420, 185); c.stroke();
      // 81st St pin
      c.fillStyle = '#111827';
      c.beginPath(); c.arc(178, 126, 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#b91c1c';
      c.font = 'bold 26px Arial, sans-serif';
      c.fillText('MANHATTAN · APT 4C', 112, 34);
      c.font = 'bold 20px monospace';
      c.fillStyle = '#1e293b';
      c.fillText('W. 81ST ST.', 196, 132);
    },
  });

  // Woven entryway runner rug guiding eye straight North toward living room
  const runnerRug = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 3.3),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('himym_ted_runner', '#5c3128', '#c89640', '#2b434d'),
      roughness: 0.94,
    })
  );
  runnerRug.rotation.x = -Math.PI / 2;
  runnerRug.position.set(0.0, 0.012, 4.95);
  runnerRug.receiveShadow = true;
  b.group.add(runnerRug);

  // ── Vivid YELLOW UMBRELLA in Brass Stand (x = -1.45, z = 6.4, Easter Egg!) ──
  const umbrellaGrp = new THREE.Group();
  umbrellaGrp.position.set(-1.45, 0, 6.4);
  const standCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.56, 20), brassMat);
  standCyl.position.y = 0.28;
  standCyl.castShadow = true;
  const standRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 10, 24), brassMat);
  standRim.rotation.x = Math.PI / 2;
  standRim.position.y = 0.56;
  const standInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0x19140f, roughness: 0.92 })
  );
  standInner.position.y = 0.53;

  const umbTilt = new THREE.Group();
  umbTilt.position.set(0.02, 0.0, 0.0);
  umbTilt.rotation.set(0.14, 0.42, -0.18);
  const umbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.24, 10), smoothWalnut);
  umbShaft.position.y = 0.86;
  const umbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.017, 10, 16, Math.PI), smoothWalnut);
  umbHandle.position.set(0.06, 0.62, 0);
  umbHandle.rotation.z = Math.PI;
  const umbYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: new THREE.Color(0xfacc15),
    emissiveIntensity: 0.28,
    roughness: 0.34,
    clearcoat: 0.28,
    side: THREE.DoubleSide,
  });
  const umbCanopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
    umbYellowMat
  );
  umbCanopy.scale.set(1.0, 0.68, 1.0);
  umbCanopy.position.y = 1.08;
  umbCanopy.castShadow = true;
  const umbTip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.14, 8), chromeMat);
  umbTip.position.y = 1.46;
  umbTilt.add(umbShaft, umbHandle, umbCanopy, umbTip);
  umbrellaGrp.add(standCyl, standRim, standInner, umbTilt);
  b.group.add(umbrellaGrp);
  b.addCollider(-1.7, -1.2, 6.15, 6.65, 0, 1.2);
  trackBeacon(b.addEggBeacon(-1.26, 1.68, 6.56, 0xfacc15));

  let umbSpinPulse = 0;
  b.addInteractable({
    id: 'himym_umbrella_egg',
    label: 'The Yellow Umbrella',
    actionHint: 'Inspect Umbrella',
    object: umbCanopy,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('chime');
      umbSpinPulse = 1.0;
      ic.collectEasterEgg('himym_umbrella', 'The Yellow Umbrella', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_umbrella_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'The Iconic Yellow Umbrella',
        quote: '“Sometimes things have to fall apart to make way for better things — with initials T.M. on the handle.”',
        description:
          'Left behind on St. Patrick’s Day, carried across rainy Manhattan sidewalks, and waiting right beside the entry door of Apartment 4C as the brightest golden omen in television history.',
        accent: '#facc15',
      });
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // LIVING ROOM HERO NORTH BRICK WALL (z = -7.38, x: -4.68..4.68)
  // Symmetric composition: Left Shelf | Blue Horn | Fireplace+Swords | TV Console | Right Shelf
  // ═══════════════════════════════════════════════════════════════════════

  // ── 1. TWO FORWARD-FACING PACKED BOOKSHELVES (rotationY: 0 -> facing +Z!) ──
  b.addBookshelf(-3.82, 0, -7.19, 0, 1.48, 2.34, 0.36, 0x3b2618);
  b.addBookshelf(3.82, 0, -7.19, 0, 1.48, 2.34, 0.36, 0x3b2618);
  b.addCollider(-4.58, -3.06, -7.38, -7.0, 0, 2.36);
  b.addCollider(3.06, 4.58, -7.38, -7.0, 0, 2.36);

  // ── 2. REALISTIC BRICK FIREPLACE MANTEL (FLUSH against z = -7.38!) ──
  const fpGrp = new THREE.Group();
  fpGrp.position.set(0, 0, -7.38);

  // Raised cream-veined marble hearth stone
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.11, 0.78), lightMarble);
  hearth.position.set(0, 0.055, 0.39);
  hearth.receiveShadow = true;
  fpGrp.add(hearth);

  // Smooth dark walnut mantelpiece pillars + crown shelf (flush back at z_local = 0!)
  for (const sx of [-0.88, 0.88]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.24, 0.44), smoothDarkWood);
    col.position.set(sx, 0.72, 0.22);
    col.castShadow = true;
    col.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.49), smoothDarkWood);
    cap.position.set(sx, 1.28, 0.245);
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.12, 0.48), smoothDarkWood);
    basePlinth.position.set(sx, 0.16, 0.24);
    fpGrp.add(col, cap, basePlinth);
  }
  const fpLintel = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.26, 0.46), smoothDarkWood);
  fpLintel.position.set(0, 1.22, 0.23);
  fpLintel.castShadow = true;
  const mantelShelf = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.09, 0.56), smoothDarkWood);
  mantelShelf.position.set(0, 1.38, 0.28);
  mantelShelf.castShadow = true;
  mantelShelf.receiveShadow = true;
  fpGrp.add(fpLintel, mantelShelf);

  // Dark matte soot brick firebox interior (NO blown-out solid white rectangle!)
  const sootMat = new THREE.MeshStandardMaterial({ color: 0x181311, roughness: 0.96, metalness: 0.02 });
  const innerMarbleFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 0.2), lightMarble);
  innerMarbleFrameL.position.set(-0.62, 0.58, 0.31);
  const innerMarbleFrameR = innerMarbleFrameL.clone();
  innerMarbleFrameR.position.x = 0.62;
  const innerMarbleFrameT = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.15, 0.2), lightMarble);
  innerMarbleFrameT.position.set(0, 1.02, 0.31);
  const fireboxBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.94, 0.08), sootMat);
  fireboxBack.position.set(0, 0.56, 0.04);
  const fireboxSideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.34), sootMat);
  fireboxSideL.position.set(-0.54, 0.56, 0.19);
  const fireboxSideR = fireboxSideL.clone();
  fireboxSideR.position.x = 0.54;
  const fireboxFloor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.38), sootMat);
  fireboxFloor.position.set(0, 0.13, 0.21);
  fpGrp.add(innerMarbleFrameL, innerMarbleFrameR, innerMarbleFrameT, fireboxBack, fireboxSideL, fireboxSideR, fireboxFloor);

  // Wrought-iron fireplace grate & brass andirons
  for (const gx of [-0.3, -0.1, 0.1, 0.3]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.24), wroughtIron);
    bar.position.set(gx, 0.21, 0.22);
    fpGrp.add(bar);
  }
  for (const ax of [-0.34, 0.34]) {
    const andPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.28, 10), brassMat);
    andPost.position.set(ax, 0.25, 0.35);
    const andBall = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), brassMat);
    andBall.position.set(ax, 0.4, 0.35);
    fpGrp.add(andPost, andBall);
  }

  // Stacked charred oak logs + softly glowing ember coals (below bloom threshold!)
  const logMat = new THREE.MeshStandardMaterial({ color: 0x2e1d13, roughness: 0.94 });
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.68, 10), logMat);
  log1.rotation.z = Math.PI / 2;
  log1.rotation.y = 0.08;
  log1.position.set(0, 0.26, 0.2);
  const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.6, 10), logMat);
  log2.rotation.z = Math.PI / 2 - 0.16;
  log2.rotation.y = -0.15;
  log2.position.set(-0.04, 0.34, 0.21);
  const log3 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.48, 10), logMat);
  log3.rotation.z = Math.PI / 2 + 0.22;
  log3.rotation.y = 0.12;
  log3.position.set(0.08, 0.36, 0.18);
  fpGrp.add(log1, log2, log3);

  const coalMats: THREE.MeshStandardMaterial[] = [];
  const coalPositions: Array<[number, number, number, number]> = [
    [-0.18, 0.17, 0.2, 0.065],
    [-0.07, 0.18, 0.24, 0.07],
    [0.05, 0.17, 0.21, 0.075],
    [0.16, 0.175, 0.19, 0.06],
    [0.0, 0.22, 0.17, 0.055],
    [-0.12, 0.23, 0.16, 0.05],
    [0.11, 0.23, 0.17, 0.052],
  ];
  for (let i = 0; i < coalPositions.length; i++) {
    const [cx, cy, cz, cr] = coalPositions[i];
    const cMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x6b220d : 0x8f2d0d,
      emissive: new THREE.Color(i % 2 === 0 ? 0xd94e14 : 0xff7b1f),
      emissiveIntensity: i % 2 === 0 ? 0.85 : 1.08,
      roughness: 0.9,
    });
    coalMats.push(cMat);
    const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 0), cMat);
    coal.scale.set(1.2, 0.55, 1.0);
    coal.position.set(cx, cy, cz);
    fpGrp.add(coal);
  }

  // Soft translucent flickering amber flames (additive planes/cones, never solid white!)
  const flameMeshes: THREE.Mesh[] = [];
  const flameConfigs: Array<[number, number, number, number, number, number]> = [
    [-0.14, 0.42, 0.2, 0.09, 0.24, 0xff7c24],
    [-0.01, 0.46, 0.19, 0.1, 0.3, 0xffaa38],
    [0.12, 0.41, 0.2, 0.085, 0.23, 0xff8526],
    [0.04, 0.39, 0.22, 0.065, 0.19, 0xffc254],
  ];
  for (const [fx, fy, fz, fr, fh, fc] of flameConfigs) {
    const fMat = new THREE.MeshBasicMaterial({
      color: fc,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fMesh = new THREE.Mesh(new THREE.ConeGeometry(fr, fh, 8), fMat);
    fMesh.position.set(fx, fy, fz);
    flameMeshes.push(fMesh);
    fpGrp.add(fMesh);
  }

  // Brass candlesticks, framed group photo & vintage mantel clock
  for (const cx of [-0.95, 0.95]) {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.055, 0.2, 12), brassMat);
    holder.position.set(cx, 1.525, 0.26);
    const taper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.72 })
    );
    taper.position.set(cx, 1.69, 0.26);
    const wick = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), makeEmissiveMat(0xffbe55, 1.3));
    wick.scale.y = 1.6;
    wick.position.set(cx, 1.78, 0.26);
    fpGrp.add(holder, taper, wick);
  }
  const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.1), smoothDarkWood);
  clockBody.position.set(-0.56, 1.515, 0.26);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e1, roughness: 0.5 })
  );
  clockFace.position.set(-0.56, 1.52, 0.312);
  fpGrp.add(clockBody, clockFace);

  // Small terracotta succulent pot on right mantel
  const mantelPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.05, 0.1, 12),
    new THREE.MeshStandardMaterial({ color: 0xa4573f, roughness: 0.8 })
  );
  mantelPot.position.set(0.58, 1.475, 0.26);
  const mantelPlant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 1), foliageMat);
  mantelPlant.position.set(0.58, 1.56, 0.26);
  fpGrp.add(mantelPot, mantelPlant);

  b.group.add(fpGrp);
  b.addCollider(-1.22, 1.22, -7.42, -6.62, 0, 1.5);

  // ── 3. BLENDER CROSSED SWORDS mounted flush against brick above mantel (Easter Egg!) ──
  const swordsPivot = new THREE.Group();
  swordsPivot.position.set(0, 1.88, -7.31);
  const swords = b.models.spawnModel('crossed_swords', { scale: 1.42 });
  swordsPivot.add(swords);
  b.group.add(swordsPivot);
  let swordDuelTimer = 0;

  trackBeacon(b.addEggBeacon(0.0, 2.98, -7.22, 0xeab308));

  b.addInteractable({
    id: 'himym_swords_egg',
    label: 'The Crossed Swords',
    actionHint: 'Clash Swords!',
    object: swords,
    maxDistance: 4.5,
    onInteract: (ic) => {
      ic.playSfx('clink');
      swordDuelTimer = 1.65;
      ic.collectEasterEgg('himym_swords', 'The Crossed Swords', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_swords_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: "Ted & Marshall's Crossed Swords",
        quote: '“En garde! Whoever wins gets the apartment — and the coffee table!”',
        description:
          'Mounted proudly above the red-brick fireplace in Apartment 4C. Pulled straight down off the wall for spontaneous medieval duels over who owns the apartment.',
        accent: '#eab308',
      });
    },
  });

  // ── 4. UNMISTAKABLE ROYAL-BLUE FRENCH HORN + BRASS GALLERY PICTURE LIGHT (Easter Egg!) ──
  const hornGrp = new THREE.Group();
  hornGrp.position.set(-2.18, 2.08, -7.36);

  // Subtle walnut shadowbox backing plaque framing the royal-blue metallic horn
  const hornBack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.045), smoothDarkWood);
  hornBack.position.set(0, 0.08, 0.02);
  const hornVelvet = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.74, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xe6dac6, roughness: 0.92 })
  );
  hornVelvet.position.set(0, 0.08, 0.042);

  // Brass gallery picture-light sconce mounted right above frame
  const hornArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), brassMat);
  hornArm.position.set(0, 0.56, 0.08);
  const hornBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.54, 14), brassMat);
  hornBar.rotation.z = Math.PI / 2;
  hornBar.position.set(0, 0.57, 0.18);
  const hornBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d4,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  lampShadeMats.push(hornBulbMat);
  const hornBulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.03), hornBulbMat);
  hornBulb.position.set(0, 0.545, 0.18);

  // Spawn untinted royal-blue Blender french_horn cleanly facing +Z into living room!
  const blueHorn = b.models.spawnModel('french_horn', {
    position: [0, -0.24, 0.12],
    scale: 1.56,
  });
  hornGrp.add(hornBack, hornVelvet, hornArm, hornBar, hornBulb, blueHorn);
  b.group.add(hornGrp);

  // Low dark-wood radiator cover / vinyl ledge beneath the Blue French Horn
  b.addBox(1.18, 0.72, 0.34, -2.18, 0.36, -7.2, smoothWalnut, { collide: true });
  b.addBox(1.24, 0.04, 0.38, -2.18, 0.74, -7.19, smoothWalnut, { castShadow: false });
  b.group.add(b.models.spawnModel('potted_plant', { position: [-2.42, 0.76, -7.16], scale: 0.42 }));

  trackBeacon(b.addEggBeacon(-2.18, 2.86, -7.18, 0x3b82f6));

  let hornPulseTimer = 0;
  b.addInteractable({
    id: 'himym_horn_egg',
    label: 'The Blue French Horn',
    actionHint: 'Inspect Relic',
    object: hornBack,
    maxDistance: 4.5,
    onInteract: (ic) => {
      ic.playSfx('chime');
      hornPulseTimer = 1.1;
      ic.collectEasterEgg('himym_horn', 'The Blue French Horn', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_horn_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'The Blue French Horn',
        quote: '“If I could have stolen you a whole orchestra, I would have.”',
        description:
          'Swiped straight off the wall of Carmichaels on Ted and Robin’s very first date — the unmistakable royal-blue metallic emblem of hopeless romance hanging on the brick wall of Apartment 4C.',
        accent: '#3b82f6',
      });
    },
  });

  // ── 5. FLAT-SCREEN TV ON DARK WOOD MEDIA CONSOLE (x = 2.02, z = -7.08) ──
  b.addBox(1.48, 0.56, 0.44, 2.02, 0.28, -7.14, smoothDarkWood, { collide: true });
  // Console sliding cabinet doors & brass pulls
  for (const cx of [1.66, 2.38]) {
    b.addBox(0.62, 0.36, 0.025, cx, 0.29, -6.91, smoothWalnut, { castShadow: false });
    b.addBox(0.08, 0.018, 0.03, cx === 1.66 ? 1.88 : 2.16, 0.32, -6.89, brassMat, { castShadow: false });
  }
  const tvScreenTex = createSignTexture('himym_ted_tv', 512, 288, (c, cw, ch) => {
    const grad = c.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#0c1f3a');
    grad.addColorStop(0.55, '#19355c');
    grad.addColorStop(1, '#091529');
    c.fillStyle = grad;
    c.fillRect(0, 0, cw, ch);
    // Metro News 1 broadcast graphic!
    c.fillStyle = '#dc2626';
    c.fillRect(0, ch - 62, cw, 62);
    c.fillStyle = '#f8fafc';
    c.font = 'bold 24px Arial, sans-serif';
    c.fillText('METRO NEWS 1', 22, ch - 24);
    c.fillStyle = '#fde68a';
    c.font = '600 18px monospace';
    c.fillText('LIVE · ROBIN SCHERBATSKY', 220, ch - 25);
    c.fillStyle = '#93c5fd';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('NYC TONIGHT', cw / 2, ch * 0.42);
    c.fillStyle = '#cbd5e1';
    c.font = '18px Arial, sans-serif';
    c.fillText('“But, um…” — Forecast: Yellow Umbrella', cw / 2, ch * 0.58);
  });
  const tvGrp = new THREE.Group();
  tvGrp.position.set(2.02, 0.56, -7.06);
  tvGrp.rotation.y = -0.18; // subtly angled toward sofa!
  const tvBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.24), matteBlack);
  tvBase.position.y = 0.015;
  const tvNeck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), matteBlack);
  tvNeck.position.y = 0.09;
  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.74, 0.055), matteBlack);
  tvBezel.position.y = 0.5;
  tvBezel.castShadow = true;
  const tvScreenMat = new THREE.MeshStandardMaterial({
    map: tvScreenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tvScreenTex,
    emissiveIntensity: 0.48,
    roughness: 0.18,
  });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.66), tvScreenMat);
  tvScreen.position.set(0, 0.5, 0.03);
  tvGrp.add(tvBase, tvNeck, tvBezel, tvScreen);
  b.group.add(tvGrp);

  let tvOn = true;
  b.addInteractable({
    id: 'himym_ted_tv',
    label: 'Living Room TV (Metro News 1)',
    actionHint: 'Toggle TV',
    object: tvBezel,
    maxDistance: 4.5,
    onInteract: (ic) => {
      tvOn = !tvOn;
      ic.playSfx('click');
      tvScreenMat.emissiveIntensity = tvOn ? 0.48 : 0.02;
      tvScreenMat.color.setHex(tvOn ? 0xffffff : 0x151922);
      ic.showToast(
        tvOn ? 'TV On — Metro News 1' : 'TV Off',
        tvOn ? '“Robin Scherbatsky reporting live from W. 81st!”' : 'Time for a sword duel instead.',
        2.4
      );
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // LIVING ROOM HERO CENTER — Persian Rug, Leather Sofa, Armchair, Ottoman, Coffee Table
  // ═══════════════════════════════════════════════════════════════════════
  const tedRug = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 4.6),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('himym_ted_v2', '#703028', '#d9a441', '#2c4c5c'),
      roughness: 0.93,
    })
  );
  tedRug.rotation.x = -Math.PI / 2;
  tedRug.position.set(-0.35, 0.015, -3.25);
  tedRug.receiveShadow = true;
  b.group.add(tedRug);

  // Worn reddish-brown leather Blender tufted_sofa facing North (-Z) toward hearth & TV
  b.group.add(
    b.models.spawnModel('tufted_sofa', {
      position: [-0.3, 0, -1.65],
      rotationY: Math.PI,
      scale: 1.02,
      tint: 0x7b3e28,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-1.44, 0.84, -2.14, -1.16, 0, 0.9);

  // Warm knitted throw blanket draped gracefully along sofa back edge
  const throwBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.42, 0.14),
    makeFabricMat(0xb8763e, 0xf2d1ad, 0.92)
  );
  throwBlanket.position.set(-0.98, 0.64, -1.25);
  throwBlanket.rotation.z = 0.06;
  b.group.add(throwBlanket);

  // Mismatched olive armchair angled toward fireplace & coffee table
  b.group.add(
    b.models.spawnModel('armchair', {
      position: [-2.58, 0, -3.55],
      rotationY: 1.25,
      scale: 1.04,
      tint: 0x52644f,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-3.04, -2.12, -4.01, -3.09, 0, 0.92);

  // Matching leather/fabric tufted ottoman resting near armchair
  const ottoGrp = new THREE.Group();
  ottoGrp.position.set(-1.82, 0, -3.12);
  ottoGrp.rotation.y = 0.95;
  const ottoTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.19, 0.46),
    makeFabricMat(0x7c4330, 0xc7927d, 0.72)
  );
  ottoTop.position.y = 0.3;
  ottoTop.castShadow = true;
  ottoTop.receiveShadow = true;
  const ottoBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.42), smoothDarkWood);
  ottoBase.position.y = 0.17;
  for (const [ox, oz] of [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.14, 10), smoothDarkWood);
    leg.position.set(ox, 0.07, oz);
    ottoGrp.add(leg);
  }
  ottoGrp.add(ottoTop, ottoBase);
  b.group.add(ottoGrp);
  b.addCollider(-2.12, -1.52, -3.42, -2.82, 0, 0.45);

  // Smooth oak coffee table with takeout boxes, mugs, architecture sketches & Bro Code!
  b.addBox(1.48, 0.055, 0.82, -0.3, 0.44, -3.15, smoothHoneyWood, { collide: true });
  b.addBox(1.3, 0.035, 0.64, -0.3, 0.17, -3.15, smoothHoneyWood, { castShadow: false });
  for (const [lx, lz] of [[-0.96, -3.48], [0.36, -3.48], [-0.96, -2.82], [0.36, -2.82]]) {
    b.addBox(0.06, 0.42, 0.06, lx, 0.21, lz, smoothHoneyWood);
  }

  // Chinese takeout cartons + red pagoda stripe + wooden chopsticks
  const cartonMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.78 });
  const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
  for (const [tx, tz, rot] of [[-0.68, -3.02, 0.22], [-0.48, -3.32, -0.35]] as Array<[number, number, number]>) {
    const cGrp = new THREE.Group();
    cGrp.position.set(tx, 0.468, tz);
    cGrp.rotation.y = rot;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.125, 0.135), cartonMat);
    box.position.y = 0.062;
    box.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.14), redStripeMat);
    stripe.position.y = 0.068;
    const chop = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.22, 6), smoothHoneyWood);
    chop.rotation.z = Math.PI / 2;
    chop.position.set(0.0, 0.135, 0.015);
    cGrp.add(box, stripe, chop);
    b.group.add(cGrp);
  }

  // Architecture sketch pad lying flat on coffee table
  const sketchTex = createSignTexture('himym_arch_sketch', 384, 256, (c, cw, ch) => {
    c.fillStyle = '#f4efe2';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#334155';
    c.lineWidth = 3;
    c.strokeRect(18, 18, cw - 36, ch - 36);
    // Skyline elevation pencil lines
    c.strokeStyle = '#1e3a8a';
    c.lineWidth = 2.5;
    c.strokeRect(115, 70, 52, 138);
    c.strokeRect(178, 38, 66, 170);
    c.strokeRect(256, 92, 48, 116);
    c.beginPath(); c.moveTo(211, 38); c.lineTo(211, 14); c.stroke();
    c.fillStyle = '#475569';
    c.font = 'bold 16px monospace';
    c.fillText('MOSBY SKETCH · 4C', 28, 226);
  });
  const sketchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.28),
    new THREE.MeshStandardMaterial({ map: sketchTex, roughness: 0.85 })
  );
  sketchMesh.rotation.x = -Math.PI / 2;
  sketchMesh.rotation.z = 0.14;
  sketchMesh.position.set(-0.22, 0.47, -2.96);
  b.group.add(sketchMesh);

  // *The Bro Code* magazine/book on coffee table (interactive!)
  const broTex = createSignTexture('himym_bro_code_cover', 256, 320, (c, cw, ch) => {
    c.fillStyle = '#1b2845';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#d9a441';
    c.lineWidth = 8;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    c.fillStyle = '#fde68a';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('THE', cw / 2, 74);
    c.font = 'bold 46px Georgia, serif';
    c.fillText('BRO', cw / 2, 128);
    c.fillText('CODE', cw / 2, 178);
    c.fillStyle = '#cbd5e1';
    c.font = '600 17px Arial, sans-serif';
    c.fillText('BY BARNEY STINSON', cw / 2, 248);
  });
  const broBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.032, 0.3),
    [
      new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x1b2845, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ map: broTex, roughness: 0.52 }),
      new THREE.MeshStandardMaterial({ color: 0x1b2845, roughness: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.85 }),
    ]
  );
  broBook.position.set(0.14, 0.484, -3.2);
  broBook.rotation.y = -0.24;
  broBook.castShadow = true;
  b.group.add(broBook);

  let broIdx = 0;
  b.addInteractable({
    id: 'himym_bro_code',
    label: 'The Bro Code',
    actionHint: 'Read Random Article',
    object: broBook,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.showToast('The Bro Code — Barney Stinson', BRO_CODE_ARTICLES[broIdx % BRO_CODE_ARTICLES.length], 4.0);
      broIdx += 1;
    },
  });

  // Coffee mugs, cozy floor lamps & leafy houseplants
  b.group.add(
    b.models.spawnModel('coffee_mug', { position: [-0.82, 0.468, -3.38], scale: 1.05 }),
    b.models.spawnModel('coffee_mug', { position: [0.22, 0.468, -2.86], rotationY: 1.2, scale: 1.05 }),
    b.models.spawnModel('floor_lamp', { position: [-3.42, 0, -5.85], scale: 1.05 }),
    b.models.spawnModel('floor_lamp', { position: [-1.96, 0, -1.35], scale: 1.0 }),
    b.models.spawnModel('potted_plant', { position: [-3.92, 0, -3.98], scale: 1.05 }),
    b.models.spawnModel('potted_plant', { position: [4.22, 0, -6.48], scale: 1.15 }),
    b.models.spawnModel('potted_plant', { position: [-7.6, 0, 6.75], scale: 1.12 })
  );

  // ═══════════════════════════════════════════════════════════════════════
  // TED'S DRAFTING DESK & GNB SKYSCRAPER SCALE MODEL (x: 3.4, z: -2.8)
  // ═══════════════════════════════════════════════════════════════════════
  const deskGrp = new THREE.Group();
  deskGrp.position.set(3.4, 0, -2.8);
  // Smooth walnut drafting desk surface (0.86m along X x 1.62m along Z)
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.055, 1.62), smoothWalnut);
  deskTop.position.y = 0.82;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGrp.add(deskTop);
  for (const [lx, lz] of [[-0.36, -0.72], [0.36, -0.72], [-0.36, 0.72], [0.36, 0.72]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.8, 0.055), wroughtIron);
    leg.position.set(lx, 0.4, lz);
    leg.castShadow = true;
    deskGrp.add(leg);
  }
  const crossRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.44), wroughtIron);
  crossRail.position.set(0.36, 0.24, 0);
  deskGrp.add(crossRail);

  // Rolled architectural blueprint sheet flat on drafting desk
  const bpTex = createSignTexture('himym_ted_gnb_bp', 512, 320, (c, cw, ch) => {
    c.fillStyle = '#153b78';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 1;
    for (let x = 0; x < cw; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ch); c.stroke(); }
    for (let y = 0; y < ch; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); }
    c.strokeStyle = '#dbeafe';
    c.lineWidth = 4;
    c.strokeRect(185, 76, 142, 184);
    c.strokeRect(212, 110, 88, 150);
    c.strokeRect(234, 46, 44, 64);
    c.beginPath(); c.moveTo(256, 46); c.lineTo(256, 16); c.stroke();
    c.fillStyle = '#fde68a';
    c.font = 'bold 20px monospace';
    c.fillText('GNB TOWER — T. MOSBY', 24, 294);
  });
  const bpPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.88),
    new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.65 })
  );
  bpPlane.rotation.x = -Math.PI / 2;
  bpPlane.rotation.z = -Math.PI / 2;
  bpPlane.position.set(-0.04, 0.85, -0.22);
  deskGrp.add(bpPlane);

  // Brass cylinder caddy holding rolled blueprint tubes beside desk
  const tubeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 16), brassMat);
  tubeStand.position.set(0.28, 0.21, -0.96);
  deskGrp.add(tubeStand);
  for (let i = 0; i < 4; i++) {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.72 + (i % 2) * 0.1, 10),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xe7f0fb : 0xf4eee0, roughness: 0.72 })
    );
    roll.position.set(0.24 + (i % 2) * 0.07, 0.44, -1.0 + Math.floor(i / 2) * 0.07);
    roll.rotation.z = (i - 1.5) * 0.08;
    deskGrp.add(roll);
  }

  // Green banker's desk lamp (Blender desk_lamp tinted emerald glass shade!)
  deskGrp.add(
    b.models.spawnModel('desk_lamp', {
      position: [0.22, 0.848, -0.58],
      rotationY: -1.8,
      scale: 1.08,
      tint: 0x168049,
      tintOnlyLight: true,
    })
  );

  // Terraced Translucent Blue-Glass GNB Skyscraper Scale Model!
  const gnbBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.46), chromeMat);
  gnbBase.position.set(0.02, 0.865, 0.48);
  const gnbGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b9ce2,
    transparent: true,
    opacity: 0.76,
    roughness: 0.08,
    metalness: 0.35,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const gnbBandMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const gnbModel = new THREE.Group();
  gnbModel.position.set(0.02, 0.882, 0.48);
  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), gnbGlassMat);
  tier1.position.y = 0.12;
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), gnbGlassMat);
  tier2.position.y = 0.37;
  const tier3 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), gnbGlassMat);
  tier3.position.y = 0.62;
  const tier4 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), gnbGlassMat);
  tier4.position.y = 0.82;
  const gnbSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.015, 0.24, 8), chromeMat);
  gnbSpire.position.y = 1.02;
  for (const [ty, tw] of [[0.18, 0.33], [0.42, 0.25], [0.66, 0.17], [0.85, 0.11]]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.016, tw), gnbBandMat);
    band.position.y = ty;
    gnbModel.add(band);
  }
  gnbModel.add(tier1, tier2, tier3, tier4, gnbSpire);
  deskGrp.add(gnbBase, gnbModel);
  b.group.add(deskGrp);
  b.addCollider(2.94, 3.86, -3.65, -1.95, 0, 1.0);

  // Dining chair tucked on the West side of Ted's drafting desk
  b.group.add(
    b.models.spawnModel('dining_chair', {
      position: [2.48, 0, -2.85],
      rotationY: Math.PI / 2,
      scale: 1.02,
    })
  );

  let gnbGlowPulse = 0;
  b.addInteractable({
    id: 'himym_gnb_tower',
    label: 'GNB Skyscraper Scale Model',
    actionHint: 'Inspect Blueprint',
    object: tier2,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('click');
      gnbGlowPulse = 1.2;
      ic.openInspect({
        id: 'himym_gnb_card',
        showTitle: 'MOSBIUS DESIGNS · NYC',
        title: 'Goliath National Bank Tower',
        quote: '“It’s going to define the Manhattan skyline — and definitely NOT look like Hammond Druthers’ draft.”',
        description:
          'Ted Mosby’s proudest architectural commission: terraced translucent blue-glass setbacks, brushed steel podium, illuminated floor slabs, and a soaring Midtown spire.',
        accent: '#38bdf8',
      });
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // SEMI-OPEN GALLEY KITCHEN (x: -8.38..-4.8, z: -3.25..3.55)
  // ═══════════════════════════════════════════════════════════════════════
  // Subway tile backsplash behind West counter (avoiding window opening z: 0..1.4, y: 1.15..2.65)
  b.addBox(0.06, 0.72, 3.25, -8.35, 1.28, -1.62, subwayTile, { castShadow: false });
  b.addBox(0.06, 0.25, 1.4, -8.35, 1.04, 0.7, subwayTile, { castShadow: false });
  b.addBox(0.06, 0.72, 1.9, -8.35, 1.28, 2.35, subwayTile, { castShadow: false });

  // Cream Retro Fridge flush against West wall (back at -8.36!)
  b.group.add(
    b.models.spawnModel('retro_fridge', {
      position: [-8.0, 0, -2.72],
      rotationY: Math.PI / 2,
      tint: 0xe6e0d2,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-8.38, -7.62, -3.12, -2.32, 0, 1.8);

  // Gas Stove flush against West wall (front faces +X into kitchen!)
  b.group.add(
    b.models.spawnModel('gas_stove', {
      position: [-8.02, 0, -1.25],
      rotationY: Math.PI / 2,
    })
  );
  b.addCollider(-8.38, -7.66, -1.66, -0.84, 0, 0.96);

  // Microwave + Range Hood mounted above gas stove
  b.addBox(0.42, 0.34, 0.76, -8.17, 1.68, -1.25, chromeMat, { castShadow: false });
  b.addBox(0.02, 0.22, 0.48, -7.95, 1.68, -1.32, matteBlack, { castShadow: false });
  b.addBox(0.02, 0.14, 0.12, -7.95, 1.68, -0.96, new THREE.MeshStandardMaterial({ color: 0x202732, roughness: 0.4 }), { castShadow: false });

  // Honey-wood lower cabinetry & butcher-block counter (split around stove)
  const cabBody = new THREE.MeshStandardMaterial({ color: 0xc2925b, roughness: 0.62 });
  // Slim filler counter between fridge & stove
  b.addBox(0.66, 0.88, 0.68, -8.04, 0.44, -1.98, cabBody, { collide: true });
  b.addBox(0.7, 0.045, 0.7, -8.02, 0.9, -1.98, smoothHoneyWood);
  // Long main counter south of stove (sink, prep & coffee zone)
  b.addBox(0.66, 0.88, 4.18, -8.04, 0.44, 1.25, cabBody, { collide: true });
  b.addBox(0.7, 0.045, 4.22, -8.02, 0.9, 1.25, smoothHoneyWood);

  // Recessed stainless sink basin + chrome gooseneck faucet under West kitchen window
  b.addBox(0.46, 0.028, 0.72, -8.0, 0.925, 0.7, chromeMat, { castShadow: false });
  const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.26, 10), chromeMat);
  faucetStem.position.set(-8.26, 1.05, 0.7);
  const faucetArc = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 8, 16, Math.PI), chromeMat);
  faucetArc.position.set(-8.18, 1.18, 0.7);
  b.group.add(faucetStem, faucetArc);

  // Upper honey-wood cabinets flanking kitchen window
  b.addBox(0.36, 0.72, 0.72, -8.2, 2.22, -1.98, smoothHoneyWood);
  b.addBox(0.36, 0.74, 0.78, -8.2, 2.22, -1.25, smoothHoneyWood);
  b.addBox(0.36, 0.74, 1.62, -8.2, 2.22, 2.38, smoothHoneyWood);
  // Brass mug rail beneath upper cabinet with hanging mugs
  const mugRail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.28, 8), brassMat);
  mugRail.rotation.x = Math.PI / 2;
  mugRail.position.set(-8.16, 1.78, 2.35);
  b.group.add(mugRail);
  for (let i = 0; i < 4; i++) {
    const mz = 1.9 + i * 0.3;
    const mugColors = [0xd64541, 0xf2c94c, 0x2d6a9f, 0x4b8e6b];
    const hMug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.036, 0.095, 10),
      new THREE.MeshStandardMaterial({ color: mugColors[i], roughness: 0.35 })
    );
    hMug.position.set(-8.14, 1.69, mz);
    b.group.add(hMug);
  }
  // Kitchen counter props: coffee maker, cutting board, fruit bowl
  b.addBox(0.24, 0.32, 0.2, -8.1, 1.08, -0.35, matteBlack, { castShadow: false });
  b.addBox(0.3, 0.024, 0.42, -7.95, 0.935, 0.05, smoothWalnut, { castShadow: false });
  const fruitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.08, 16), porcelainMat);
  fruitBowl.position.set(-7.96, 0.96, 2.1);
  b.group.add(fruitBowl);
  for (const [fx, fz, fc] of [[-7.98, 2.07, 0xdc2626], [-7.91, 2.12, 0xeab308], [-8.0, 2.14, 0x65a30d]]) {
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), new THREE.MeshStandardMaterial({ color: fc, roughness: 0.48 }));
    apple.position.set(fx, 1.02, fz);
    b.group.add(apple);
  }

  // Breakfast Pass-Through Peninsula Counter (x: -5.05, z: -2.0..1.35 -> 2.2m walkway south!)
  b.addBox(0.56, 1.0, 3.35, -5.05, 0.5, -0.32, cabBody, { collide: true });
  b.addBox(0.76, 0.055, 3.45, -4.96, 1.025, -0.32, smoothHoneyWood, { collide: true });
  // Brass accent molding on peninsula front face (+X facing living room)
  for (const pz of [-1.4, -0.32, 0.76]) {
    b.addBox(0.025, 0.7, 0.86, -4.76, 0.52, pz, smoothHoneyWood, { castShadow: false });
  }
  // Overhead open pass-through beam + hanging brass rack
  b.addBox(0.18, 0.24, 3.45, -5.05, 3.08, -0.32, smoothWalnut, { castShadow: false });
  b.group.add(b.models.spawnModel('coffee_mug', { position: [-4.95, 1.055, -0.82], scale: 1.0 }));

  // 2 Blender Barstools at Breakfast Peninsula
  b.group.add(
    b.models.spawnModel('barstool', {
      position: [-4.32, 0, -0.95],
      rotationY: -Math.PI / 2,
      tint: 0x7b3e28,
      tintOnlyLight: true,
    }),
    b.models.spawnModel('barstool', {
      position: [-4.32, 0, 0.35],
      rotationY: -Math.PI / 2,
      tint: 0x7b3e28,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-4.54, -4.1, -1.18, -0.72, 0, 0.82);
  b.addCollider(-4.54, -4.1, 0.12, 0.58, 0, 0.82);

  // Small sunlit round bistro table by South-West Fire Escape bay window!
  const bistroTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.045, 22), smoothWalnut);
  bistroTop.position.set(-5.85, 0.74, 4.95);
  bistroTop.castShadow = true;
  const bistroPed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.72, 14), wroughtIron);
  bistroPed.position.set(-5.85, 0.36, 4.95);
  b.group.add(bistroTop, bistroPed);
  b.addCollider(-6.36, -5.34, 4.44, 5.46, 0, 0.82);
  b.group.add(
    b.models.spawnModel('dining_chair', { position: [-5.85, 0, 4.18], rotationY: 0 }),
    b.models.spawnModel('dining_chair', { position: [-5.85, 0, 5.72], rotationY: Math.PI }),
    b.models.spawnModel('coffee_mug', { position: [-5.72, 0.765, 4.92], scale: 1.0 })
  );

  // ═══════════════════════════════════════════════════════════════════════
  // EAST HALLWAY — VINYL RECORD CREDENZA & GALLERY NOOK (x: 4.8..8.38, z: -2.2..2.2)
  // ═══════════════════════════════════════════════════════════════════════
  b.addBox(0.46, 0.76, 1.88, 8.12, 0.38, 0.0, smoothWalnut, { collide: true });
  for (const rz of [-0.62, 0.0, 0.62]) {
    b.addBox(0.025, 0.52, 0.54, 7.88, 0.38, rz, smoothDarkWood, { castShadow: false });
  }
  // Vintage turntable with spinning LP platter!
  const ttPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.44), smoothDarkWood);
  ttPlinth.position.set(8.12, 0.79, -0.35);
  const vinylDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.008, 24),
    matteBlack
  );
  vinylDisc.position.set(8.12, 0.828, -0.35);
  const vinylLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.01, 16),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 })
  );
  vinylLabel.position.set(8.12, 0.83, -0.35);
  const toneArm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 6), chromeMat);
  toneArm.rotation.x = Math.PI / 2;
  toneArm.rotation.y = -0.24;
  toneArm.position.set(8.05, 0.84, -0.45);
  b.group.add(ttPlinth, vinylDisc, vinylLabel, toneArm);

  let vinylAngle = 0;
  let vinylBoost = 0;
  let trackIdx = 0;
  b.addInteractable({
    id: 'himym_turntable',
    label: 'Apartment 4C Turntable',
    actionHint: 'Next Record',
    object: ttPlinth,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('vinyl');
      vinylBoost = 1.0;
      trackIdx = (trackIdx + 1) % APARTMENT_TRACKS.length;
      ic.showToast('Now Spinning on Vinyl', APARTMENT_TRACKS[trackIdx], 3.2);
    },
  });

  // Stack of colorful LP sleeves next to turntable
  const lpColors = [0x9b2c2c, 0x2b6cb0, 0xd69e2e, 0x2f855a, 0x6b46c1];
  for (let i = 0; i < 5; i++) {
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.018),
      new THREE.MeshStandardMaterial({ color: lpColors[i], roughness: 0.7 })
    );
    sleeve.position.set(8.12, 0.92, 0.35 + i * 0.032);
    sleeve.rotation.x = (i - 2) * 0.04;
    b.group.add(sleeve);
  }
  b.group.add(b.models.spawnModel('potted_plant', { position: [8.06, 0.76, 0.78], scale: 0.44 }));

  // Framed "INTERVENTION" witty banner nod above record console!
  b.addFramedArt({
    key: 'himym_ted_intervention',
    x: 8.34,
    y: 1.92,
    z: 0.0,
    w: 1.56,
    h: 0.88,
    rotationY: -Math.PI / 2,
    frameColor: 0x3b2416,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f5eedc';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#991b1b';
      c.lineWidth = 10;
      c.strokeRect(16, 16, cw - 32, ch - 32);
      c.fillStyle = '#991b1b';
      c.font = 'bold 54px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('INTERVENTION', cw / 2, 148);
      c.fillStyle = '#334155';
      c.font = 'italic 26px Georgia, serif';
      c.fillText('“This is out of love, Ted.”', cw / 2, 224);
      c.fillStyle = '#78716c';
      c.font = '600 20px monospace';
      c.fillText('APARTMENT 4C · EST. 2005', cw / 2, 290);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // TED'S BEDROOM (x: 4.8..8.38, z: -7.38..-2.2) — Fully Furnished!
  // ═══════════════════════════════════════════════════════════════════════
  const tedBedRug = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 2.0),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('himym_ted_bed_rug', '#3b4f63', '#d4ad52', '#1e293b'),
      roughness: 0.94,
    })
  );
  tedBedRug.rotation.x = -Math.PI / 2;
  tedBedRug.position.set(7.1, 0.014, -5.55);
  tedBedRug.receiveShadow = true;
  b.group.add(tedBedRug);

  // Queen bed headboard against North wall (rotationY: 0 -> headboard at -Z!)
  b.group.add(
    b.models.spawnModel('bed_frame', {
      position: [7.35, 0, -6.3],
      rotationY: 0,
      scale: 1.0,
    })
  );
  b.addCollider(6.52, 8.18, -7.36, -5.24, 0, 1.1);

  // Nightstand & warm reading lamp
  b.addBox(0.5, 0.54, 0.44, 6.08, 0.27, -7.08, smoothWalnut, { collide: true });
  b.group.add(b.models.spawnModel('desk_lamp', { position: [6.08, 0.54, -7.08], rotationY: 0.4, scale: 0.92 }));

  // Ted's bedroom study desk & chair along South wall
  b.addBox(1.38, 0.05, 0.56, 7.12, 0.74, -2.62, smoothWalnut, { collide: true });
  for (const [lx, lz] of [[6.5, -2.84], [7.74, -2.84], [6.5, -2.4], [7.74, -2.4]]) {
    b.addBox(0.05, 0.72, 0.05, lx, 0.36, lz, smoothDarkWood);
  }
  b.group.add(
    b.models.spawnModel('dining_chair', { position: [7.12, 0, -3.22], rotationY: 0 }),
    b.models.spawnModel('coffee_mug', { position: [7.52, 0.765, -2.6], scale: 0.95 })
  );

  // Framed architectural posters inside Ted's bedroom
  b.addFramedArt({
    key: 'himym_ted_arch_poster1',
    x: 7.35,
    y: 1.95,
    z: -7.34,
    w: 1.35,
    h: 0.88,
    frameColor: 0x1e293b,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f294a';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#dbeafe';
      c.lineWidth = 4;
      c.strokeRect(24, 24, cw - 48, ch - 48);
      c.fillStyle = '#93c5fd';
      c.fillRect(110, 180, 292, 26);
      c.fillStyle = '#bfdbfe';
      c.fillRect(165, 118, 178, 22);
      c.fillStyle = '#e0f2fe';
      c.fillRect(212, 82, 88, 14);
      c.fillStyle = '#fde68a';
      c.font = 'bold 26px monospace';
      c.textAlign = 'center';
      c.fillText('MODERNISM · 1936', cw / 2, 286);
    },
  });
  b.addFramedArt({
    key: 'himym_ted_arch_poster2',
    x: 7.12,
    y: 1.88,
    z: -2.32,
    w: 1.12,
    h: 0.82,
    rotationY: Math.PI,
    frameColor: 0x2a1f16,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f4eee0';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#334155';
      c.lineWidth = 6;
      c.beginPath(); c.arc(cw / 2, ch * 0.45, 76, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#b45309';
      c.font = 'bold 30px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('ARCHITECTURAL', cw / 2, ch * 0.78);
      c.fillStyle = '#1e293b';
      c.font = '600 22px monospace';
      c.fillText('DIGEST · NYC', cw / 2, ch * 0.9);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // MARSHALL & LILY'S BEDROOM (x: -8.38..-4.8, z: -7.38..-3.4) — Fully Furnished!
  // ═══════════════════════════════════════════════════════════════════════
  const mlBedRug = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.8),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('himym_ml_bed_rug', '#6e3a38', '#e6b87d', '#4f6d61'),
      roughness: 0.94,
    })
  );
  mlBedRug.rotation.x = -Math.PI / 2;
  mlBedRug.position.set(-7.15, 0.014, -5.55);
  mlBedRug.receiveShadow = true;
  b.group.add(mlBedRug);

  // Queen bed headboard against North wall with warm terracotta-rose duvet
  b.group.add(
    b.models.spawnModel('bed_frame', {
      position: [-7.3, 0, -6.3],
      rotationY: 0,
      scale: 1.0,
      tint: 0x9b5a55,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-8.12, -6.48, -7.36, -5.24, 0, 1.1);

  // Nightstand + reading lamp + tiny stack of Minnesota law books
  b.addBox(0.5, 0.54, 0.44, -6.02, 0.27, -7.08, smoothWalnut, { collide: true });
  b.group.add(b.models.spawnModel('desk_lamp', { position: [-6.02, 0.54, -7.08], rotationY: -0.4, scale: 0.9 }));
  b.addBox(0.2, 0.04, 0.14, -6.02, 0.56, -6.92, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 }), { castShadow: false });
  b.addBox(0.18, 0.035, 0.13, -6.02, 0.598, -6.92, new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72 }), { castShadow: false });

  // Lily's Wooden Painting Easel & San Francisco Golden Gate Bridge Canvas!
  const easelGrp = new THREE.Group();
  easelGrp.position.set(-7.42, 0, -4.18);
  easelGrp.rotation.y = 1.95; // angled visibly right toward the doorway!
  const easelLegL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.72, 0.045), smoothHoneyWood);
  easelLegL.position.set(-0.28, 0.82, 0);
  easelLegL.rotation.z = -0.18;
  const easelLegR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.72, 0.045), smoothHoneyWood);
  easelLegR.position.set(0.28, 0.82, 0);
  easelLegR.rotation.z = 0.18;
  const easelLegRear = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.56, 0.045), smoothHoneyWood);
  easelLegRear.position.set(0, 0.72, -0.34);
  easelLegRear.rotation.x = 0.42;
  const easelLedge = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.12), smoothHoneyWood);
  easelLedge.position.set(0, 0.82, 0.06);

  const sfTex = createSignTexture('himym_lily_sf_painting', 512, 384, (c, cw, ch) => {
    const grad = c.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#3b82f6');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(0.78, '#fb7185');
    grad.addColorStop(1, '#1e3a5f');
    c.fillStyle = grad;
    c.fillRect(0, 0, cw, ch);
    // Bay water reflection
    c.fillStyle = '#1e3a5f';
    c.fillRect(0, 260, cw, 124);
    // Iconic Golden Gate Bridge towers & suspension cables!
    c.strokeStyle = '#c2410c';
    c.fillStyle = '#c2410c';
    c.fillRect(118, 92, 22, 185);
    c.fillRect(368, 92, 22, 185);
    c.fillRect(20, 210, cw - 40, 14);
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(0, 186);
    c.quadraticCurveTo(129, 108, 129, 98);
    c.quadraticCurveTo(254, 218, 379, 98);
    c.quadraticCurveTo(445, 165, cw, 195);
    c.stroke();
    c.fillStyle = '#fef3c7';
    c.font = 'italic bold 26px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('SAN FRANCISCO — L.A.', cw / 2, 344);
  });
  const canvasFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.56, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.72 })
  );
  canvasFrame.position.set(0, 1.12, 0.04);
  canvasFrame.rotation.x = -0.14;
  const sfPainting = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.52),
    new THREE.MeshStandardMaterial({ map: sfTex, roughness: 0.55 })
  );
  sfPainting.position.set(0, 1.12, 0.062);
  sfPainting.rotation.x = -0.14;
  easelGrp.add(easelLegL, easelLegR, easelLegRear, easelLedge, canvasFrame, sfPainting);
  b.group.add(easelGrp);
  b.addCollider(-7.82, -7.02, -4.58, -3.78, 0, 1.5);

  b.addInteractable({
    id: 'himym_lily_easel',
    label: "Lily's San Francisco Canvas",
    actionHint: 'Inspect Painting',
    object: sfPainting,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.openInspect({
        id: 'himym_lily_easel_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: "Lily's Art Fellowship Easel",
        quote: '“It’s San Francisco — sometimes you just have to find out if you’re an artist.”',
        description:
          'Lily Aldrin’s sunset painting of the Golden Gate Bridge, tucked neatly beside the sunlit bedroom window — right across from Marshall’s stack of Columbia Law textbooks.',
        accent: '#f59e0b',
      });
    },
  });

  // Framed "SAN FRANCISCO" & "MINNESOTA" keepsake art on M&L South bedroom wall (facing North -Z into room!)
  b.addFramedArt({
    key: 'himym_ml_poster_sf',
    x: -6.15,
    y: 1.9,
    z: -3.53,
    w: 1.18,
    h: 0.82,
    rotationY: Math.PI,
    frameColor: 0x3b2618,
    draw: (c, cw, ch) => {
      c.fillStyle = '#e7dfd0';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#991b1b';
      c.lineWidth = 8;
      c.strokeRect(14, 14, cw - 28, ch - 28);
      c.fillStyle = '#7c2d12';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('VIKINGS', cw / 2, 130);
      c.fillStyle = '#581c87';
      c.font = 'bold 30px Arial, sans-serif';
      c.fillText('MINNESOTA · NYC', cw / 2, 200);
      c.fillStyle = '#b45309';
      c.font = 'italic 24px Georgia, serif';
      c.fillText('Marshall & Lily 4Eva', cw / 2, 266);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // SHARED BATHROOM (x: 4.8..8.38, z: 2.2..7.38) — Fully Furnished!
  // ═══════════════════════════════════════════════════════════════════════
  // Crisp subway-tile lower wainscot (y: 0..1.35) along East, South, North walls
  b.addBox(0.06, 1.35, 5.1, 8.35, 0.675, 4.85, bathWallTile, { castShadow: false });
  b.addBox(3.46, 1.35, 0.06, 6.65, 0.675, 7.35, bathWallTile, { castShadow: false });
  b.addBox(3.46, 1.35, 0.06, 6.65, 0.675, 2.32, bathWallTile, { castShadow: false });

  // Blender toilet_vanity flush against East wall facing West (-X -> rotationY: -Math.PI/2)
  b.group.add(
    b.models.spawnModel('toilet_vanity', {
      position: [7.96, 0, 3.85],
      rotationY: -Math.PI / 2,
      scale: 1.0,
    })
  );
  b.addCollider(7.6, 8.36, 3.55, 4.15, 0, 0.85);

  // Pedestal Sink + Mirror + Warm Brass Vanity Sconce (East wall, z = 5.05)
  const sinkPed = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.72, 16), porcelainMat);
  sinkPed.position.set(8.05, 0.36, 5.05);
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.64), porcelainMat);
  sinkBasin.position.set(8.05, 0.78, 5.05);
  sinkBasin.castShadow = true;
  const sinkHollow = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.03, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xbacbd0, roughness: 0.15 })
  );
  sinkHollow.position.set(8.03, 0.84, 5.05);
  const bathFaucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.16, 10), chromeMat);
  bathFaucet.position.set(8.24, 0.92, 5.05);
  const soapBottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.034, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.25 })
  );
  soapBottle.position.set(8.22, 0.92, 4.82);
  b.group.add(sinkPed, sinkBasin, sinkHollow, bathFaucet, soapBottle);
  b.addCollider(7.78, 8.36, 4.7, 5.4, 0, 0.9);

  // Mirror + brass sconce above sink
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.88, 0.68), smoothWalnut);
  mirrorFrame.position.set(8.34, 1.56, 5.05);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.78),
    makeMetalMat(0xbac8d4, 0.06, 0.94)
  );
  mirrorGlass.position.set(8.315, 1.56, 5.05);
  mirrorGlass.rotation.y = -Math.PI / 2;
  const sconceBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.48), brassMat);
  sconceBar.position.set(8.3, 2.1, 5.05);
  for (const gz of [4.88, 5.22]) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), fanLightMat);
    globe.position.set(8.24, 2.1, gz);
    b.group.add(globe);
  }
  b.group.add(mirrorFrame, mirrorGlass, sconceBar);

  // Porcelain Bathtub + Chrome Rod + Pleated Shower Curtain (South alcove)
  b.addBox(2.38, 0.56, 0.96, 7.12, 0.28, 6.84, porcelainMat, { collide: true });
  b.addBox(2.12, 0.04, 0.74, 7.12, 0.55, 6.84, new THREE.MeshStandardMaterial({ color: 0xc8d8dc, roughness: 0.14 }), { castShadow: false });
  const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.025, 0.08, 12), chromeMat);
  showerHead.rotation.z = Math.PI / 3;
  showerHead.position.set(8.18, 2.08, 6.84);
  const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.46, 12), chromeMat);
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(7.1, 2.12, 6.32);
  b.group.add(showerHead, curtainRod);

  // Half-drawn teal-and-cream pleated shower curtain
  const curtainTex = createSignTexture('himym_bath_curtain', 256, 256, (c, cw, ch) => {
    for (let x = 0; x < cw; x += 32) {
      c.fillStyle = (x / 32) % 2 === 0 ? '#e8e4d9' : '#4a8580';
      c.fillRect(x, 0, 32, ch);
    }
  });
  const curtainMat = new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.85, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.21, 1.9, 0.045), curtainMat);
    fold.position.set(6.02 + i * 0.19, 1.15, 6.32 + (i % 2 === 0 ? 0.02 : -0.02));
    b.group.add(fold);
  }
  // Plush bath mat beside tub
  const bathMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.022, 0.56),
    makeFabricMat(0xd4a44a, 0xffe4ad, 0.95)
  );
  bathMat.position.set(6.95, 0.025, 5.95);
  b.group.add(bathMat);

  // Chrome Towel Bar with folded towels on West bathroom wall (x = 4.96)
  const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 10), chromeMat);
  towelBar.rotation.x = Math.PI / 2;
  towelBar.position.set(4.96, 1.24, 5.35);
  const towelA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.28), makeFabricMat(0xd9a441, 0xffe6a6, 0.95));
  towelA.position.set(4.99, 0.96, 5.18);
  const towelB = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.28), makeFabricMat(0x3b5c73, 0x99b8cc, 0.95));
  towelB.position.set(4.99, 0.96, 5.52);
  b.group.add(towelBar, towelA, towelB);

  // ═══════════════════════════════════════════════════════════════════════
  // BALANCED WARM LIGHTING RIG (Zero Dark Rooms, Crisp 2048px Shadows!)
  // ═══════════════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xfff0d8, 0x3b2f26, 0.95);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xffe6c2, 1.35);
  key.position.set(-10.5, 9.2, 8.2);
  key.target.position.set(0.2, 0.0, -2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -11;
  key.shadow.camera.right = 11;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.near = 1.0;
  key.shadow.camera.far = 36;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key, key.target);

  // RectAreaLight window daylight bounces + soft brick hero fill
  const winWestFireRect = b.addRectLight(-8.12, 1.75, 5.4, 2.0, 1.9, 0xfff0d6, 3.6, [0, 1.1, 3.8]);
  const winWestKitRect = b.addRectLight(-8.12, 1.85, 0.7, 1.4, 1.3, 0xfff2dc, 2.8, [-4.2, 1.0, 0.7]);
  const winSouthBayRect = b.addRectLight(-5.9, 1.75, 7.12, 2.0, 1.9, 0xffeed0, 3.4, [-3.0, 1.0, 1.0]);
  const heroBrickWash = b.addRectLight(0.0, 2.75, -5.65, 5.6, 0.85, 0xffe4be, 2.2, [0.0, 1.55, -7.35]);

  // Practical warm PointLights across EVERY room (zero dark corners!)
  const fpGlowPt = b.addPointLight(0.0, 0.48, -6.78, 0xff7a29, 5.4, 7.5, 2.0);
  const livingPt = b.addPointLight(-1.6, 2.45, -2.6, 0xffe2b8, 10.5, 13, 2.0);
  const hornSpotPt = b.addPointLight(-2.18, 2.48, -6.72, 0xfff0d0, 5.8, 6.0, 2.0);
  const deskPt = b.addPointLight(3.2, 2.15, -2.5, 0xffe5b8, 9.5, 11, 2.0);
  const kitchenPt = b.addPointLight(-6.55, 2.65, 0.2, 0xffebd2, 10.5, 10.5, 2.0);
  const foyerPt = b.addPointLight(0.0, 2.75, 5.2, 0xffe4bc, 10.0, 11.5, 2.0);
  const hallPt = b.addPointLight(6.5, 2.7, 0.0, 0xffe6c2, 8.8, 9.5, 2.0);
  const tedBedPt = b.addPointLight(6.6, 2.6, -4.8, 0xffe1b5, 10.5, 10.0, 2.0);
  const mlBedPt = b.addPointLight(-6.6, 2.6, -5.3, 0xffdfbd, 9.8, 9.5, 2.0);
  const bathPt = b.addPointLight(6.65, 2.55, 4.9, 0xf2f6ff, 11.0, 10.0, 2.0);

  const warmRoomLights = [livingPt, deskPt, kitchenPt, foyerPt, hallPt, tedBedPt, mlBedPt];

  // Subtle sunlit shafts & floating dust motes near West Fire Escape window
  b.addVolumetricShaft(-6.85, 1.68, 5.4, 1.9, 3.6, 0, 0, 1.05, 0xffe4b3, 0.065);
  b.addDustMotes(-0.6, 1.95, -2.8, 7.5, 2.2, 6.5, 95, 0xffe9c2);

  // ═══════════════════════════════════════════════════════════════════════
  // ZONES & TOUR KEYFRAMES
  // ═══════════════════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════════════════
  // WALKABLE NYC BROWNSTONE ROOFTOP (y = 3.4m) + BACK-SIDE ACCESS
  // ═══════════════════════════════════════════════════════════════════════
  const roofY = 3.4;
  const roofMat = makePlasterMat('#4a4642', 6, 6, 0.92);
  b.addFloor(17.6, 15.6, 0, roofY, 0, roofMat, true);
  // Solid brick parapet safety walls around all 4 edges so player can never fall off
  b.addWall(-8.8, -7.8, 8.8, -7.8, 1.05, 0.34, brickHero, { baseY: roofY, collide: true });
  b.addWall(-8.8, 7.8, 8.8, 7.8, 1.05, 0.34, brickHero, { baseY: roofY, collide: true });
  b.addWall(-8.8, -7.8, -8.8, 7.8, 1.05, 0.34, brickHero, { baseY: roofY, collide: true });
  b.addWall(8.8, -7.8, 8.8, 7.8, 1.05, 0.34, brickHero, { baseY: roofY, collide: true });

  // Iconic Wooden NYC Rooftop Water Tower on steel legs
  const wtGrp = new THREE.Group();
  wtGrp.position.set(-5.8, roofY, -5.2);
  const legMat = makeMetalMat(0x282c32, 0.5, 0.72);
  for (const [lx, lz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), legMat);
    leg.position.set(lx, 1.1, lz);
    wtGrp.add(leg);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.1, 16), smoothWalnut);
  tank.position.y = 3.15;
  const coneRoof = new THREE.Mesh(new THREE.ConeGeometry(1.28, 0.9, 16), makeMetalMat(0x3a3f46, 0.6, 0.5));
  coneRoof.position.y = 4.65;
  wtGrp.add(tank, coneRoof);
  b.group.add(wtGrp);
  b.addCollider(-7.0, -4.6, -6.4, -4.0, roofY, roofY + 3.0, 'nyc_water_tower');

  // Rooftop glass skylight, Slutty Pumpkin party table, chairs & café string lights!
  b.addBox(2.4, 0.35, 1.8, 0.0, roofY + 0.175, -1.5, makeGlassMat(0x93c5fd, 0.38), { collide: true });
  b.addBox(2.5, 0.08, 1.9, 0.0, roofY + 0.36, -1.5, wroughtIron);
  // Roof Party String Lights overhead
  const stringGlow = makeEmissiveMat(0xffd78c, 1.45);
  for (let i = 0; i < 8; i++) {
    const sx = -6.2 + i * 1.75;
    const bulbA = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), stringGlow);
    bulbA.position.set(sx, roofY + 2.8 - Math.sin((i / 7) * Math.PI) * 0.25, 2.5);
    const bulbB = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), stringGlow);
    bulbB.position.set(sx, roofY + 2.8 - Math.sin((i / 7) * Math.PI) * 0.25, -2.5);
    b.group.add(bulbA, bulbB);
  }
  // Roof party chairs, table & Slutty Pumpkin glowing jack-o'-lantern!
  b.addBox(1.2, 0.72, 0.8, 2.6, roofY + 0.36, 1.8, smoothWalnut, { collide: true });
  const pumpkin = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 12),
    makeEmissiveMat(0xf97316, 1.0)
  );
  pumpkin.position.set(2.6, roofY + 0.88, 1.8);
  b.group.add(pumpkin);
  b.addPointLight(2.6, roofY + 2.2, 1.8, 0xffd28a, 9.5, 16);
  b.addPointLight(-3.8, roofY + 2.4, -3.5, 0xffcfa0, 8.0, 14);
  b.group.add(
    b.models.spawnModel('armchair', { position: [1.4, roofY, 1.8], rotationY: Math.PI / 2, tint: 0x3b82f6, tintOnlyLight: true }),
    b.models.spawnModel('armchair', { position: [3.8, roofY, 1.8], rotationY: -Math.PI / 2, tint: 0xeab308, tintOnlyLight: true }),
    b.models.spawnModel('potted_plant', { position: [6.8, roofY, 5.8], scale: 1.25 }),
    b.models.spawnModel('potted_plant', { position: [-6.8, roofY, 5.8], scale: 1.25 })
  );

  // Back-side Rooftop Access Door inside Apt 4C Foyer + Return Hatch on Roof!
  const roofAccessDoor = b.addBox(0.92, 2.15, 0.14, -3.3, 1.075, 7.26, makeMetalMat(0x283546, 0.42, 0.72), { collide: true });
  b.addFramedArt({
    key: 'himym_roof_sign',
    x: -3.3,
    y: 2.38,
    z: 7.22,
    w: 1.2,
    h: 0.34,
    rotationY: Math.PI,
    frameColor: 0xeab308,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#facc15';
      c.font = 'bold 34px Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('↑ ROOFTOP & BACK EXIT', cw / 2, ch / 2);
    },
  });
  b.addInteractable({
    id: 'himym_go_roof',
    label: 'Back Exit → NYC Rooftop',
    actionHint: 'Climb to Rooftop',
    object: roofAccessDoor,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('metal_door');
      ic.showToast('HIMYM ROOFTOP', 'Head up the West Fire-Escape stairs to the Upper West Side roof, or press C for the Rooftop Tour!', 3.6);
    },
  });

  // REAL WALKABLE ROOFTOP ACCESS STAIRCASE along West Fire Escape leading up onto roofY = 3.4!
  b.addStaircase({
    startX: -9.6,
    startZ: 4.8,
    axis: 'z',
    direction: -1,
    width: 1.35,
    runLength: 8.8,
    startY: 0,
    endY: roofY,
    steps: 14,
    treadColor: 0x2a2f36,
    railColor: 0x1b1e24,
    sideWalls: false,
  });
  // Solid landing slab connecting stair top to roof!
  b.addFloor(2.6, 3.0, -9.6, roofY, -5.2, roofMat, true);

  b.addZone('Upper West Side Rooftop', -10.5, 9.0, -8.0, 8.0, roofY - 0.5, roofY + 6.0);
  b.tourKeyframes.push({
    position: { x: 4.2, y: roofY + 1.85, z: 5.2 },
    lookAt: { x: -3.2, y: roofY + 1.5, z: -3.6 },
    duration: 4.8,
    label: 'HIMYM Walkable Rooftop & Water Tower',
  });

  b.addZone('Entry Foyer & Yellow Umbrella', -4.8, 4.8, 3.8, 7.5);
  b.addZone('Living Room & Hearth', -4.8, 4.8, -7.5, 3.8);
  b.addZone('Galley Kitchen & Pass-Through', -8.5, -4.8, -3.4, 3.6);
  b.addZone('Sunlit Fire Escape Nook', -8.5, -4.8, 3.6, 7.5);
  b.addZone('East Hallway & Vinyl Nook', 4.8, 8.5, -2.2, 2.2);
  b.addZone("Ted's Bedroom", 4.8, 8.5, -7.5, -2.2);
  b.addZone("Marshall & Lily's Bedroom", -8.5, -4.8, -7.5, -3.4);
  b.addZone('Shared Bathroom', 4.8, 8.5, 2.2, 7.5);

  b.tourKeyframes.push(
    { position: { x: 0.0, y: 1.75, z: 5.4 }, lookAt: { x: -0.2, y: 1.5, z: -7.2 }, duration: 4.5, label: 'Apartment 4C — Hero Sightline' },
    { position: { x: -1.6, y: 1.65, z: -3.9 }, lookAt: { x: -1.1, y: 1.68, z: -7.3 }, duration: 4.2, label: 'Fireplace, Swords & Blue Horn' },
    { position: { x: 0.8, y: 1.62, z: -0.4 }, lookAt: { x: 3.4, y: 1.35, z: -2.6 }, duration: 4.0, label: 'Ted’s Drafting Desk & GNB Tower' },
    { position: { x: -3.2, y: 1.65, z: 2.2 }, lookAt: { x: -7.6, y: 1.25, z: -0.4 }, duration: 4.0, label: 'Galley Kitchen & Pass-Through' },
    { position: { x: -5.2, y: 1.68, z: 3.8 }, lookAt: { x: -8.5, y: 1.45, z: 5.4 }, duration: 3.8, label: 'Fire Escape & W. 81st Street' },
    { position: { x: 3.4, y: 1.65, z: 6.2 }, lookAt: { x: -1.8, y: 1.2, z: 6.8 }, duration: 4.0, label: 'Entry Foyer & Yellow Umbrella' }
  );

  let baseFireIntensity = 5.4;
  let baseHornLight = 5.8;

  const applyMood = (mood: LightingMood) => {
    const sky = getSkylineTexture('nyc', mood);
    for (const sm of skylineMats) {
      sm.map = sky;
      sm.needsUpdate = true;
    }

    if (mood === 'day') {
      hemi.intensity = 1.12;
      hemi.color.setHex(0xfff5e4);
      hemi.groundColor.setHex(0x524234);
      key.intensity = 1.62;
      key.color.setHex(0xfff1d6);
      winWestFireRect.intensity = 4.2 * 0.44;
      winWestFireRect.color.setHex(0xfff2dc);
      winWestKitRect.intensity = 3.2 * 0.44;
      winSouthBayRect.intensity = 4.0 * 0.44;
      heroBrickWash.intensity = 2.0 * 0.44;
      for (const pl of warmRoomLights) pl.intensity = 9.2;
      bathPt.intensity = 10.5;
      baseFireIntensity = 4.8;
      baseHornLight = 5.2;
      for (const em of exteriorGlowMats) em.emissiveIntensity = 0.08;
      for (const lm of lampShadeMats) lm.emissiveIntensity = 0.85;
      for (const s of b.windowShafts) (s.material as THREE.MeshBasicMaterial).opacity = 0.075;
    } else if (mood === 'golden') {
      hemi.intensity = 0.94;
      hemi.color.setHex(0xffd29f);
      hemi.groundColor.setHex(0x3b281c);
      key.intensity = 1.48;
      key.color.setHex(0xffb870);
      winWestFireRect.intensity = 4.0 * 0.44;
      winWestFireRect.color.setHex(0xffb870);
      winWestKitRect.intensity = 3.0 * 0.44;
      winSouthBayRect.intensity = 3.6 * 0.44;
      heroBrickWash.intensity = 2.3 * 0.44;
      for (const pl of warmRoomLights) pl.intensity = 10.6;
      bathPt.intensity = 11.2;
      baseFireIntensity = 5.8;
      baseHornLight = 6.2;
      for (const em of exteriorGlowMats) em.emissiveIntensity = 0.45;
      for (const lm of lampShadeMats) lm.emissiveIntensity = 1.1;
      for (const s of b.windowShafts) (s.material as THREE.MeshBasicMaterial).opacity = 0.095;
    } else {
      hemi.intensity = 0.72;
      hemi.color.setHex(0x9fb6e8);
      hemi.groundColor.setHex(0x28201a);
      key.intensity = 0.72;
      key.color.setHex(0x88a8f0);
      winWestFireRect.intensity = 1.8 * 0.44;
      winWestFireRect.color.setHex(0x6388d6);
      winWestKitRect.intensity = 1.4 * 0.44;
      winSouthBayRect.intensity = 1.6 * 0.44;
      heroBrickWash.intensity = 2.6 * 0.44;
      for (const pl of warmRoomLights) pl.intensity = 12.2;
      bathPt.intensity = 12.0;
      baseFireIntensity = 6.8;
      baseHornLight = 7.4;
      for (const em of exteriorGlowMats) em.emissiveIntensity = 0.85;
      for (const lm of lampShadeMats) lm.emissiveIntensity = 1.32;
      for (const s of b.windowShafts) (s.material as THREE.MeshBasicMaterial).opacity = 0.02;
    }
  };
  applyMood(ctx.initialMood);

  return {
    id: 'himym_ted',
    title: "Ted & Marshall's Apt 4C",
    showBadge: 'HOW I MET YOUR MOTHER · UPPER WEST SIDE',
    accent: '#eab308',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -8.5, maxX: 8.5, minZ: -7.5, maxZ: 7.5 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 1.0,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.02, 1.0, 0.97],
      vignette: 0.22,
      bloomStrength: 0.14,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0x2d261f, golden: 0x2a1f18, night: 0x0e121f },
    fogDensity: 0.008,
    backgroundColor: { day: 0x5c85b5, golden: 0x70483e, night: 0x0a1020 },
    envIntensity: { day: 0.9, golden: 0.84, night: 0.72 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);

      // Gentle living room ceiling fan spin
      fanHub.rotation.y = elapsed * 1.15;

      // Subtle vinyl record spin on East hallway turntable (accelerates on track switch!)
      if (vinylBoost > 0) vinylBoost = Math.max(0, vinylBoost - dt * 1.4);
      vinylAngle += dt * (2.2 + vinylBoost * 6.0);
      vinylDisc.rotation.y = vinylAngle;
      vinylLabel.rotation.y = vinylAngle;

      // Soft warm flickering fireplace flames & coals (no blown-out white!)
      for (let i = 0; i < flameMeshes.length; i++) {
        const fm = flameMeshes[i];
        fm.scale.y = 0.88 + Math.sin(elapsed * (6.5 + i * 1.3) + i) * 0.18;
        fm.scale.x = 0.94 + Math.cos(elapsed * (5.2 + i) + i * 0.8) * 0.1;
      }
      for (let i = 0; i < coalMats.length; i++) {
        const base = i % 2 === 0 ? 0.82 : 1.05;
        coalMats[i].emissiveIntensity = base + Math.sin(elapsed * 4.5 + i * 1.7) * 0.14;
      }
      fpGlowPt.intensity = baseFireIntensity + Math.sin(elapsed * 6.2) * 0.85 + Math.cos(elapsed * 10.4) * 0.35;

      // Floating Easter egg beacons anchored cleanly to baseY
      for (let i = 0; i < eggBeacons.length; i++) {
        eggBeacons[i].rotation.y = elapsed * 1.6 + i;
        eggBeacons[i].position.y = eggBeaconBaseY[i] + Math.sin(elapsed * 2.1 + i) * 0.045;
      }

      // Crossed Swords clash duel wobble
      if (swordDuelTimer > 0) {
        swordDuelTimer = Math.max(0, swordDuelTimer - dt);
        const decay = swordDuelTimer / 1.65;
        swordsPivot.rotation.z = Math.sin(elapsed * 28) * 0.18 * decay;
      } else {
        swordsPivot.rotation.z = 0;
      }

      // Blue French Horn gallery light pulse on inspect
      if (hornPulseTimer > 0) {
        hornPulseTimer = Math.max(0, hornPulseTimer - dt);
        hornSpotPt.intensity = baseHornLight + Math.sin((hornPulseTimer / 1.1) * Math.PI) * 7.5;
      } else {
        hornSpotPt.intensity = baseHornLight;
      }

      // Yellow Umbrella playful twirl pulse on inspect
      if (umbSpinPulse > 0) {
        umbSpinPulse = Math.max(0, umbSpinPulse - dt * 0.9);
        umbTilt.rotation.y = 0.42 + Math.sin((1 - umbSpinPulse) * Math.PI * 2) * 0.45 * umbSpinPulse;
      } else {
        umbTilt.rotation.y = 0.42;
      }

      // GNB Skyscraper illuminated floor slabs pulse on inspect
      if (gnbGlowPulse > 0) {
        gnbGlowPulse = Math.max(0, gnbGlowPulse - dt);
        gnbBandMat.emissiveIntensity = 0.85 + Math.sin((gnbGlowPulse / 1.2) * Math.PI) * 0.95;
      } else {
        gnbBandMat.emissiveIntensity = 0.85;
      }
    },
  };
}
