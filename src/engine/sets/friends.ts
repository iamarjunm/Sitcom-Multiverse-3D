import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeBrickMat,
  makeEmissiveMat,
  makeFabricMat,
  makeGlassMat,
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

export function buildFriendsSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const H = 3.1;
  const WT = 0.22;

  // ── SIGNATURE FRIENDS PALETTE MATERIALS ──
  const purpleWall = makePlasterMat('#755fa2', 3, 2, 0.85);
  const purpleInset = makePlasterMat('#654d91', 2, 1, 0.88);
  const hallWall = makePlasterMat('#c7bca6', 3, 2, 0.88);
  const rachelWall = makePlasterMat('#d8cfb0', 2, 2, 0.86);
  const monicaWall = makePlasterMat('#b8aad0', 2, 2, 0.85);
  const bathUpperWall = makePlasterMat('#e8ebe6', 2, 2, 0.82);
  const ceilingMat = makePlasterMat('#f0eadf', 4, 4, 0.92);
  const brickWarm = makeBrickMat('warm', 2, 2);
  const oakFloor = makeWoodMat('oak', 6, 5, 0.52, 0.25);
  const hallFloor = makeWoodMat('walnut', 4, 4, 0.58, 0.22);
  const balconyTile = makeTileMat('#8c6854', '#5c4b42', 5, 3);
  const bathTile = makeTileMat('#d0e2de', '#adbdb9', 5, 4);
  const kitchenTile = makeTileMat('#dceae7', '#b5cbc6', 5, 3);

  const creamTrim = new THREE.MeshStandardMaterial({
    color: 0xf2ece0,
    roughness: 0.45,
    metalness: 0.04,
  });
  const tealCabinet = new THREE.MeshStandardMaterial({
    color: 0x3ca3a0,
    roughness: 0.42,
    metalness: 0.08,
  });
  const tealDark = new THREE.MeshStandardMaterial({
    color: 0x2f8786,
    roughness: 0.46,
    metalness: 0.08,
  });
  const butcherBlock = makeWoodMat('oak', 2, 1, 0.46, 0.3);
  const walnutWood = makeWoodMat('walnut', 2, 2, 0.52, 0.28);
  const darkIron = makeMetalMat(0x23262c, 0.42, 0.82);
  const matteIron = makeMetalMat(0x202329, 0.62, 0.65);
  const darkSteelMat = makeMetalMat(0x2d333b, 0.32, 0.78);
  const brassMat = makeMetalMat(0xd9b35b, 0.22, 0.9);
  const chromeMat = makeMetalMat(0xdce2e8, 0.16, 0.95);
  const mirrorGlassMat = makeMetalMat(0xdbe8ef, 0.05, 0.98);
  const copperMat = makeMetalMat(0xc87d4b, 0.25, 0.88);
  const ceramicWhite = new THREE.MeshStandardMaterial({
    color: 0xf5f2eb,
    roughness: 0.22,
    metalness: 0.05,
  });
  const glassPaneMat = makeGlassMat(0xdceeff, 0.22);
  const frostedGlassMat = makeGlassMat(0xe7f1f0, 0.62);

  // ── FLOORS & CEILING ──
  // Main apartment oak hardwood floor (x: -6.5..9.0, z: -6.5..6.8)
  b.addFloor(15.5, 13.3, 1.25, 0, 0.15, oakFloor);
  // Rachel's bedroom oak floor (x: -10.2..-6.5, z: -6.5..1.5)
  b.addFloor(3.7, 8.0, -8.35, 0, -2.5, oakFloor);
  // 4th-floor building hallway darker walnut floor (x: -10.2..-6.5, z: 1.5..6.8)
  b.addFloor(3.7, 5.3, -8.35, 0, 4.15, hallFloor);
  // Bathroom vintage mint tile inlay
  b.addBox(3.3, 0.015, 3.8, 7.3, 0.008, -4.55, bathTile, { castShadow: false });
  // Kitchen subtle tile inlay (east counter zone)
  b.addBox(3.0, 0.012, 4.2, 7.45, 0.006, 0.75, kitchenTile, { castShadow: false });
  // Enterable NYC Balcony outdoor tile deck (x: -2.5..2.8, z: -9.2..-6.5)
  b.addFloor(5.3, 2.7, 0.15, 0, -7.85, balconyTile);
  // Interior ceiling (leaving the outdoor balcony open to the NYC sky)
  b.addCeiling(19.2, 13.3, -0.6, H, 0.15, ceilingMat);

  // Subtle decorative ceiling beams for pre-war Greenwich Village character
  for (const bx of [-6.4, -2.0, 2.2, 5.6]) {
    b.addBox(0.24, 0.18, 13.2, bx, H - 0.09, 0.15, creamTrim, { castShadow: false });
  }

  // ── OUTER SHELL WALLS ──
  // West outer wall (x = -10.2, z = -6.5..6.8)
  b.addWall(-10.2, -6.5, -10.2, 1.5, H, WT, rachelWall, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });
  b.addWall(-10.2, 1.5, -10.2, 6.8, H, WT, hallWall, {
    addBaseboard: true,
    baseboardColor: 0x3b352c,
    crownColor: 0xf2ece0,
  });
  // East outer wall (x = 9.0)
  b.addWall(9.0, -6.5, 9.0, -2.6, H, WT, bathUpperWall, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });
  b.addWall(9.0, -2.6, 9.0, 2.8, H, WT, brickWarm, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });
  b.addWall(9.0, 2.8, 9.0, 6.8, H, WT, purpleWall, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });
  // South outer wall (z = 6.8)
  b.addWall(-10.2, 6.8, -6.5, 6.8, H, WT, hallWall, {
    addBaseboard: true,
    baseboardColor: 0x3b352c,
    crownColor: 0xf2ece0,
  });
  b.addWall(-6.5, 6.8, 9.0, 6.8, H, WT, purpleWall, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });

  // ── NORTH EXTERIOR WALL (z = -6.5) WITH WINDOWS, BAY ALCOVE & BALCONY DOORS ──
  // Rachel's bedroom north wall + window opening (-9.4..-7.3)
  b.addWall(-10.2, -6.5, -9.4, -6.5, H, WT, rachelWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addWall(-7.3, -6.5, -6.5, -6.5, H, WT, rachelWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addBox(2.1, 0.82, WT, -8.35, 0.41, -6.5, rachelWall, { collide: true });
  b.addBox(2.1, 0.42, WT, -8.35, H - 0.21, -6.5, rachelWall);
  b.addBox(2.1, 1.86, 0.03, -8.35, 1.75, -6.5, glassPaneMat, { castShadow: false });
  b.addBox(2.2, 0.08, 0.3, -8.35, 0.84, -6.48, creamTrim);
  b.addBox(0.06, 1.86, 0.08, -8.35, 1.75, -6.5, creamTrim);
  b.addBox(2.1, 0.06, 0.08, -8.35, 1.75, -6.5, creamTrim);

  // Living room north-west purple pier (-6.5..-5.0)
  b.addWall(-6.5, -6.5, -5.0, -6.5, H, WT, purpleWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });

  // Tall Sunlit Greenwich Village Bay Window + built-in cushioned window seat (x: -5.0..-1.6)
  // Extend oak floor slab underneath bay window alcove so it never sits over void
  b.addFloor(3.4, 0.72, -3.3, 0, -6.84, oakFloor);
  // Knee wall pushed slightly north into a bay recess (-7.05)
  b.addBox(3.4, 0.56, 0.22, -3.3, 0.28, -7.08, purpleWall, { collide: true });
  b.addBox(0.22, H, 0.68, -5.0, H / 2, -6.82, purpleWall, { collide: true });
  b.addBox(0.22, H, 0.68, -1.6, H / 2, -6.82, purpleWall, { collide: true });
  b.addBox(3.6, 0.34, 0.72, -3.3, H - 0.17, -6.8, purpleWall);
  b.addBox(3.6, 0.14, 0.76, -3.3, H - 0.07, -6.8, creamTrim);
  // Window seat bench & plush cushion
  b.addBox(3.16, 0.44, 0.72, -3.3, 0.22, -6.62, creamTrim, { collide: true });
  b.addBox(3.12, 0.11, 0.68, -3.3, 0.495, -6.62, makeFabricMat(0x8e6fa0, 0xe8dcf2, 0.86));
  const seatPillowColors = [0xdba652, 0xc96c5a, 0x4b9995, 0xe6d4be];
  for (let i = 0; i < 4; i++) {
    const px = -4.55 + i * 0.83;
    const pil = b.addBox(0.42, 0.36, 0.14, px, 0.72, -6.88, makeFabricMat(seatPillowColors[i], 0xfff5e6, 0.88));
    pil.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    pil.rotation.x = 0.18;
  }
  // Tall triple-pane bay window glass & cream muntins
  b.addBox(3.2, 2.2, 0.03, -3.3, 1.66, -7.08, glassPaneMat, { castShadow: false });
  for (const mx of [-4.9, -3.84, -2.76, -1.7]) {
    b.addBox(0.07, 2.22, 0.1, mx, 1.66, -7.08, creamTrim);
  }
  for (const my of [0.58, 1.48, 2.24, 2.74]) {
    b.addBox(3.3, 0.065, 0.1, -3.3, my, -7.08, creamTrim);
  }
  // Flowing linen drapes framing bay window
  const drapeMat = makeFabricMat(0xded1bc, 0xfff8ee, 0.9);
  for (const dx of [-5.04, -1.56]) {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.68, 12), drapeMat);
    drape.position.set(dx, 1.42, -6.3);
    drape.scale.set(1.0, 1.0, 0.65);
    drape.castShadow = true;
    b.group.add(drape);
  }
  b.addBox(3.85, 0.04, 0.04, -3.3, 2.78, -6.28, brassMat);

  // French Balcony Doors header + wall jamb (-1.6..2.2, opening at -1.4..1.4)
  b.addWall(-1.6, -6.5, -1.4, -6.5, H, WT, purpleWall);
  b.addWall(1.4, -6.5, 2.2, -6.5, H, WT, purpleWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addBox(2.8, 0.78, WT, 0, H - 0.39, -6.5, purpleWall);
  // Crisp white French door casing
  b.addBox(0.1, 2.34, 0.28, -1.42, 1.17, -6.5, creamTrim);
  b.addBox(0.1, 2.34, 0.28, 1.42, 1.17, -6.5, creamTrim);
  b.addBox(3.04, 0.12, 0.3, 0, 2.34, -6.5, creamTrim);
  // Double swinging glass French doors opening outward onto the NYC Balcony
  b.addSwingingDoor({
    id: 'balcony_left',
    label: 'French Balcony Door (Left)',
    x: -0.7,
    z: -6.5,
    rotationY: 0,
    width: 1.36,
    height: 2.28,
    color: 0xf2ece0,
    glass: true,
    openAngle: Math.PI * 0.45,
    startOpen: true,
  });
  b.addSwingingDoor({
    id: 'balcony_right',
    label: 'French Balcony Door (Right)',
    x: 0.7,
    z: -6.5,
    rotationY: Math.PI,
    width: 1.36,
    height: 2.28,
    color: 0xf2ece0,
    glass: true,
    openAngle: -Math.PI * 0.45,
    startOpen: true,
  });

  // Monica's bedroom north wall + window (2.2..5.6)
  b.addWall(2.2, -6.5, 2.95, -6.5, H, WT, monicaWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addWall(4.85, -6.5, 5.6, -6.5, H, WT, monicaWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addBox(1.9, 0.85, WT, 3.9, 0.425, -6.5, monicaWall, { collide: true });
  b.addBox(1.9, 0.45, WT, 3.9, H - 0.225, -6.5, monicaWall);
  b.addBox(1.9, 1.8, 0.03, 3.9, 1.75, -6.5, glassPaneMat, { castShadow: false });
  b.addBox(2.0, 0.08, 0.3, 3.9, 0.87, -6.48, creamTrim);
  b.addBox(0.06, 1.8, 0.08, 3.9, 1.75, -6.5, creamTrim);
  b.addBox(1.9, 0.06, 0.08, 3.9, 1.75, -6.5, creamTrim);

  // Bathroom north wall + frosted window (5.6..9.0)
  b.addWall(5.6, -6.5, 6.55, -6.5, H, WT, bathUpperWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addWall(8.05, -6.5, 9.0, -6.5, H, WT, bathUpperWall, { addBaseboard: true, baseboardColor: 0xf2ece0, crownColor: 0xf2ece0 });
  b.addBox(1.5, 1.15, WT, 7.3, 0.575, -6.5, bathUpperWall, { collide: true });
  b.addBox(1.5, 0.42, WT, 7.3, H - 0.21, -6.5, bathUpperWall);
  b.addBox(1.5, 1.53, 0.03, 7.3, 1.915, -6.5, frostedGlassMat, { castShadow: false });
  b.addBox(1.6, 0.07, 0.28, 7.3, 1.16, -6.48, creamTrim);
  b.addBox(0.06, 1.53, 0.08, 7.3, 1.915, -6.5, creamTrim);

  // ── INTERIOR PARTITION WALLS & DOORWAYS ──
  // Divider between Rachel's Bedroom & 4th-Floor Hallway (z = 1.5)
  b.addWall(-10.2, 1.5, -6.5, 1.5, H, WT, hallWall, {
    addBaseboard: true,
    baseboardColor: 0x3b352c,
    crownColor: 0xf2ece0,
  });

  // Living Room West Wall separating Hallway + Rachel's Bedroom (x = -6.5)
  // Rachel's Bedroom section (-6.5..1.5), doorway centered at z = -0.74
  b.addDoorwayWall(-6.5, -6.5, -6.5, 1.5, H, WT, purpleWall, 0.72, 1.28, 2.28, {
    trimColor: 0xf2ece0,
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
  });
  b.addSwingingDoor({
    id: 'rachel_bedroom',
    label: "Rachel's Bedroom Door",
    x: -6.5,
    z: -0.74,
    rotationY: -Math.PI / 2,
    width: 1.24,
    height: 2.24,
    color: 0xe8dfd0,
    openAngle: -Math.PI * 0.56,
    startOpen: true,
  });

  // Hallway/Apartment entry wall (x = -6.5, z = 1.5..6.8) with Iconic PURPLE DOOR #20
  const door20 = b.addDoorwayWall(-6.5, 1.5, -6.5, 6.8, H, WT, purpleWall, 0.52, 1.32, 2.32, {
    trimColor: 0xf2ece0,
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
  });
  const purpleDoor = b.addSwingingDoor({
    id: 'door_20',
    label: "Monica & Rachel's Purple Door #20",
    x: door20.doorCenter.x,
    z: door20.doorCenter.z,
    rotationY: Math.PI / 2,
    width: 1.28,
    height: 2.28,
    color: 0x68508e,
    openAngle: -Math.PI * 0.54,
    startOpen: false,
  });

  // Ornate gold Peephole Frame mounted on the interior (+Z local -> +X apartment) face of Purple Door #20
  const peepholeObj = b.models.spawnModel('peephole_frame', {
    position: [0.64, 1.48, 0.06],
    scale: 1.12,
    castShadow: false,
  });
  purpleDoor.object.add(peepholeObj);
  // Subtle door number plaque "20" on the hallway exterior face (-Z local -> -X hallway)
  const num20Tex = createSignTexture('friends_door_20_num', 160, 120, (c, w, h) => {
    c.fillStyle = '#4f3a70';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e7c46a';
    c.lineWidth = 6;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#f8df96';
    c.font = 'bold 64px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('20', w / 2, h / 2 + 4);
  });
  const num20 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.18),
    new THREE.MeshStandardMaterial({ map: num20Tex, roughness: 0.35 })
  );
  num20.position.set(0.64, 1.72, -0.05);
  num20.rotation.y = Math.PI;
  purpleDoor.object.add(num20);

  // Subtle Easter egg beacon mounted right above the peephole frame so it swings with the door
  const peepBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.072, 0),
    makeEmissiveMat(0xf6c945, 2.1)
  );
  peepBeacon.position.set(0.64, 1.84, 0.14);
  purpleDoor.object.add(peepBeacon);
  b.addInteractable({
    id: 'egg_peephole',
    label: 'Yellow Peephole Frame',
    actionHint: 'Inspect Easter Egg',
    object: peepholeObj,
    maxDistance: 4.2,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('friends_peephole', 'The Iconic Yellow Peephole Frame', 'Friends');
      ic.openInspect({
        id: 'friends_peephole',
        showTitle: 'FRIENDS · APARTMENT #20',
        title: 'The Iconic Yellow Peephole Frame',
        quote: '“It’s been there since the pilot — nobody remembers the glass breaking!”',
        description:
          'Originally fitted with a mirror that a crew member accidentally shattered, this ornate gold picture frame hanging over the purple door peephole became television’s most famous piece of accidental set dressing.',
        accent: '#a855f7',
      });
    },
  });

  // Living Room / Monica's Bedroom divider (x = 2.2, z = -6.5..-2.6)
  b.addWall(2.2, -6.5, 2.2, -2.6, H, WT, purpleWall, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });

  // Iconic Exposed Red-Brick Structural Column at the living/kitchen/hall corner!
  b.addBox(0.58, H, 0.58, 2.2, H / 2, -2.55, brickWarm, { collide: true, name: 'brick_column' });
  b.addBox(0.66, 0.14, 0.66, 2.2, 0.07, -2.55, creamTrim);
  b.addBox(0.66, 0.12, 0.66, 2.2, H - 0.06, -2.55, creamTrim);

  // Monica's Bedroom & Bathroom south doorway wall (z = -2.6)
  b.addDoorwayWall(2.2, -2.6, 5.6, -2.6, H, WT, purpleWall, 0.42, 1.24, 2.28, {
    trimColor: 0xf2ece0,
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
  });
  b.addSwingingDoor({
    id: 'monica_bedroom',
    label: "Monica's Bedroom Door",
    x: 3.63,
    z: -2.6,
    rotationY: 0,
    width: 1.2,
    height: 2.24,
    color: 0xe8dfd0,
    openAngle: Math.PI * 0.56,
    startOpen: true,
  });
  b.addDoorwayWall(5.6, -2.6, 9.0, -2.6, H, WT, purpleWall, 0.42, 1.22, 2.28, {
    trimColor: 0xf2ece0,
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
  });
  b.addSwingingDoor({
    id: 'bathroom',
    label: 'Bathroom Door',
    x: 7.03,
    z: -2.6,
    rotationY: 0,
    width: 1.18,
    height: 2.24,
    color: 0xe8dfd0,
    openAngle: Math.PI * 0.54,
    startOpen: true,
  });

  // Wall separating Monica's Bedroom & Bathroom (x = 5.6, z = -6.5..-2.6)
  b.addWall(5.6, -6.5, 5.6, -2.6, H, WT, monicaWall, {
    addBaseboard: true,
    baseboardColor: 0xf2ece0,
    crownColor: 0xf2ece0,
  });

  // Framed Greenwich Village Persian Violet wainscoting accents + crisp cream chair rails
  const addWainscotPanel = (px: number, pz: number, width: number, rotY: number) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = rotY;
    const inset = new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, 0.01), purpleInset);
    inset.position.set(0, 0.51, 0.005);
    inset.receiveShadow = true;
    const topM = new THREE.Mesh(new THREE.BoxGeometry(width + 0.072, 0.036, 0.022), creamTrim);
    topM.position.set(0, 0.79, 0.011);
    const botM = topM.clone();
    botM.position.y = 0.23;
    const leftM = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.524, 0.022), creamTrim);
    leftM.position.set(-width / 2 - 0.018, 0.51, 0.011);
    const rightM = leftM.clone();
    rightM.position.x = width / 2 + 0.018;
    pg.add(inset, topM, botM, leftM, rightM);
    b.group.add(pg);
  };

  // South living/dining purple wall chair rail & picture-frame wainscoting
  b.addBox(15.2, 0.06, 0.05, 1.25, 0.92, 6.67, creamTrim, { castShadow: false });
  for (const [px, pw] of [
    [-5.62, 0.92],
    [-2.42, 1.08],
    [-1.02, 1.08],
    [0.38, 1.08],
    [1.78, 1.08],
    [5.78, 1.02],
    [7.04, 1.02],
    [8.22, 0.86],
  ]) {
    addWainscotPanel(px, 6.69, pw, Math.PI);
  }
  // Living/Monica divider east purple wall (below iconic JOUETS poster)
  b.addBox(0.05, 0.06, 3.48, 2.07, 0.92, -4.62, creamTrim, { castShadow: false });
  for (const pz of [-5.58, -4.45, -3.32]) {
    addWainscotPanel(2.09, pz, 0.86, -Math.PI / 2);
  }
  // Living room north-west purple wall (below LAIT THEOPHILE poster)
  b.addBox(1.26, 0.06, 0.05, -5.75, 0.92, -6.37, creamTrim, { castShadow: false });
  addWainscotPanel(-5.75, -6.39, 0.86, 0);
  // Living room west purple wall (between doors & south of Door #20)
  b.addBox(0.05, 0.06, 3.46, -6.37, 0.92, 1.74, creamTrim, { castShadow: false });
  for (const pz of [0.54, 1.55, 2.56]) {
    addWainscotPanel(-6.39, pz, 0.78, Math.PI / 2);
  }
  b.addBox(0.05, 0.06, 1.62, -6.37, 0.92, 5.84, creamTrim, { castShadow: false });
  addWainscotPanel(-6.39, 5.84, 1.04, Math.PI / 2);
  // Dining east purple wall (split cleanly around Monica's secret closet)
  b.addBox(0.05, 0.06, 1.14, 8.87, 0.92, 3.49, creamTrim, { castShadow: false });
  addWainscotPanel(8.89, 3.49, 0.82, -Math.PI / 2);
  b.addBox(0.05, 0.06, 1.4, 8.87, 0.92, 5.94, creamTrim, { castShadow: false });
  addWainscotPanel(8.89, 5.94, 1.02, -Math.PI / 2);

  // ── ZONE 1: 4TH-FLOOR BUILDING HALLWAY ──
  // Return Portal Door to Stage 99 Hub (x: -10.02, z: 4.2, rotationY: Math.PI/2)
  b.addPortalDoor({
    id: 'return_hub',
    target: 'hub',
    label: 'Exit to Stage 99 Lobby',
    x: -10.02,
    z: 4.2,
    rotationY: Math.PI / 2,
    doorColor: 0x3b3545,
    accentColor: 0xa855f7,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'RETURN TO HUB',
  });

  // Hallway olive wainscoting trim
  const wainscotHall = new THREE.MeshStandardMaterial({ color: 0x5c5b4a, roughness: 0.72 });
  b.addBox(0.04, 0.98, 5.1, -10.07, 0.49, 4.15, wainscotHall, { castShadow: false });
  b.addBox(3.5, 0.98, 0.04, -8.35, 0.49, 1.63, wainscotHall, { castShadow: false });

  // Joey & Chandler's Door #19 across the hall (x: -8.35, z: 6.66)
  const door19Grp = new THREE.Group();
  door19Grp.position.set(-8.35, 0, 6.66);
  door19Grp.rotation.y = Math.PI;
  const d19Frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.38, 0.14), creamTrim);
  d19Frame.position.set(0, 1.19, 0);
  const d19Leaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 2.26, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x5a4c3b, roughness: 0.6 })
  );
  d19Leaf.position.set(0, 1.13, 0.05);
  d19Leaf.castShadow = true;
  const d19Knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), brassMat);
  d19Knob.position.set(0.46, 1.0, 0.12);
  const d19PlaqueTex = createSignTexture('friends_door_19', 256, 128, (c, w, h) => {
    c.fillStyle = '#2d241a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d8b45c';
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#f8e3a1';
    c.font = 'bold 54px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('#19', w / 2, 62);
    c.fillStyle = '#d7cbb5';
    c.font = 'bold 20px Arial, sans-serif';
    c.fillText('FOOSBALL · CHICK & DUCK', w / 2, 102);
  });
  const d19Plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.28),
    new THREE.MeshStandardMaterial({ map: d19PlaqueTex, roughness: 0.4 })
  );
  d19Plaque.position.set(0, 1.68, 0.1);
  door19Grp.add(d19Frame, d19Leaf, d19Knob, d19Plaque);
  b.group.add(door19Grp);

  b.addInteractable({
    id: 'friends_door_19',
    label: "Joey & Chandler's Door #19",
    actionHint: 'Knock',
    object: d19Leaf,
    maxDistance: 4.0,
    onInteract: (ic) => {
      ic.playSfx('knock');
      ic.openInspect({
        id: 'door_19_info',
        showTitle: 'FRIENDS · APARTMENT #19',
        title: "Joey & Chandler's Place",
        quote: '“How you doin’? Careful — the duck is loose and Joey doesn’t share food!”',
        description:
          'Directly across the 4th-floor hall from #20: home to two leather Barcaloungers, a championship foosball table, a ceramic white dog, and an unforgettable Magna Doodle on the door.',
        accent: '#f59e0b',
      });
    },
  });

  // Hallway radiator & decorative wall sconce
  b.addBox(0.95, 0.62, 0.24, -8.35, 0.31, 1.78, darkIron, { collide: true });
  b.addFramedArt({
    key: 'friends_hall_bulletin',
    x: -8.35,
    y: 1.62,
    z: 1.64,
    w: 0.88,
    h: 0.62,
    frameColor: 0x3d2e1e,
    draw: (c, cw, ch) => {
      c.fillStyle = '#c59d6c';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#fdf8e8';
      c.fillRect(28, 32, 160, 120);
      c.fillStyle = '#f8e68c';
      c.fillRect(216, 48, 120, 120);
      c.fillStyle = '#e6f2ff';
      c.fillRect(356, 36, 128, 152);
      c.fillStyle = '#1f2937';
      c.font = 'bold 20px Arial, sans-serif';
      c.fillText('BLDG NOTICE', 42, 70);
      c.font = '16px Arial, sans-serif';
      c.fillText('No loud', 42, 102);
      c.fillText('singing!', 42, 124);
      c.fillText('SMELLY', 238, 92);
      c.fillText('CAT?', 246, 122);
      c.fillText('GROVE ST', 372, 82);
      c.fillText('90 BEDFORD', 366, 114);
      c.fillText('APT #19/20', 370, 146);
    },
  });

  // ── ZONE 2: LIVING ROOM (x: -6.5..2.2, z: -6.5..6.8) ──
  // Cozy Persian/Moroccan area rug
  const livingRug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.6),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('friends_living', '#7f2d2c', '#d9a441', '#264653'),
      roughness: 0.92,
    })
  );
  livingRug.rotation.x = -Math.PI / 2;
  livingRug.position.set(-2.95, 0.015, 1.55);
  livingRug.receiveShadow = true;
  b.group.add(livingRug);

  // Cream tufted sofa facing West toward TV console (rotationY: -Math.PI/2)
  const sofa = b.models.spawnModel('tufted_sofa', {
    position: [-1.85, 0, 1.55],
    rotationY: -Math.PI / 2,
    tint: 0xeadcc8,
    tintOnlyLight: true,
    scale: 1.0,
  });
  b.group.add(sofa);
  b.addCollider(-2.34, -1.36, 0.45, 2.65, 0, 0.92);
  // Warm accent throw pillows tucked snugly against the tufted backrest
  for (const [pz, pColor, tiltX] of [
    [0.92, 0xdba652, 0.14],
    [2.18, 0x3ca3a0, -0.14],
  ] as const) {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.34, 0.36),
      makeFabricMat(pColor, 0xfff5e6, 0.88)
    );
    pillow.position.set(-1.77, 0.61, pz);
    pillow.rotation.set(tiltX, 0, -0.24);
    pillow.castShadow = true;
    pillow.receiveShadow = true;
    b.group.add(pillow);
  }

  // Mismatched vintage armchairs (terracotta & sage) framing the coffee table
  const chairTerra = b.models.spawnModel('armchair', {
    position: [-3.45, 0, -0.35],
    rotationY: 0.22,
    tint: 0xc2674a,
    tintOnlyLight: true,
  });
  const chairSage = b.models.spawnModel('armchair', {
    position: [-3.45, 0, 3.45],
    rotationY: Math.PI - 0.2,
    tint: 0x6f8f72,
    tintOnlyLight: true,
  });
  b.group.add(chairTerra, chairSage);
  b.addCollider(-3.9, -3.0, -0.8, 0.1, 0, 0.9);
  b.addCollider(-3.9, -3.0, 3.0, 3.9, 0, 0.9);

  // Wooden Coffee Table centered in living room
  const ctGroup = new THREE.Group();
  ctGroup.position.set(-3.45, 0, 1.55);
  const ctTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 1.38), walnutWood);
  ctTop.position.y = 0.42;
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  const ctShelf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 1.18), walnutWood);
  ctShelf.position.y = 0.16;
  ctGroup.add(ctTop, ctShelf);
  for (const lx of [-0.32, 0.32]) {
    for (const lz of [-0.6, 0.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), walnutWood);
      leg.position.set(lx, 0.21, lz);
      leg.castShadow = true;
      ctGroup.add(leg);
    }
  }
  b.group.add(ctGroup);
  b.addCollider(-3.86, -3.04, 0.84, 2.26, 0, 0.5);

  // Central Perk Giant Coffee Mug (Easter egg #4) + small mugs + cookie plate + magazines
  const giantMug = b.models.spawnModel('coffee_mug', {
    position: [-3.42, 0.445, 1.24],
    rotationY: 0.7,
    scale: 1.85,
    tint: 0xf4e9d6,
    tintOnlyLight: true,
  });
  b.group.add(giantMug);
  const coffeeBeacon = b.addEggBeacon(-3.42, 0.78, 1.24, 0xd99b43);
  b.addInteractable({
    id: 'egg_coffee_mug',
    label: 'Central Perk Giant Coffee Mug',
    actionHint: 'Inspect Easter Egg',
    object: giantMug,
    maxDistance: 4.2,
    onInteract: (ic) => {
      ic.playSfx('clink');
      ic.collectEasterEgg('friends_coffee', 'Central Perk Giant Coffee Mug', 'Friends');
      ic.openInspect({
        id: 'friends_coffee',
        showTitle: 'FRIENDS · CENTRAL PERK',
        title: 'The Oversized Café Mug',
        quote: '“Could I BE drinking any more coffee?”',
        description:
          'Half-bowl, half-mug — borrowed straight from Gunther’s counter two floors downstairs. Always warm, always half-finished while everyone solves their love lives before noon.',
        accent: '#d97706',
      });
    },
  });
  // Two smaller ceramic mugs, plate of cookies, and colorful magazines
  b.group.add(
    b.models.spawnModel('coffee_mug', { position: [-3.58, 0.445, 1.9], rotationY: -0.9, scale: 1.05, tint: 0x3b8ea5, tintOnlyLight: true }),
    b.models.spawnModel('coffee_mug', { position: [-3.28, 0.445, 1.72], rotationY: 2.1, scale: 1.0, tint: 0xc95f49, tintOnlyLight: true })
  );
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.02, 20), ceramicWhite);
  plate.position.set(-3.36, 0.455, 1.5);
  b.group.add(plate);
  const cookieMat = new THREE.MeshStandardMaterial({ color: 0xb97c46, roughness: 0.85 });
  for (const [cx, cz] of [[-3.32, 1.46], [-3.41, 1.52], [-3.35, 1.56]]) {
    const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12), cookieMat);
    ck.position.set(cx, 0.47, cz);
    b.group.add(ck);
  }
  b.addBox(0.24, 0.016, 0.3, -3.55, 0.454, 1.06, new THREE.MeshStandardMaterial({ color: 0x3a6a8c, roughness: 0.6 }));
  b.addBox(0.22, 0.016, 0.28, -3.52, 0.47, 1.09, new THREE.MeshStandardMaterial({ color: 0xd85c4a, roughness: 0.6 }));

  // Wooden TV Entertainment Console against West wall (between Rachel's door & Door #20)
  b.addBox(0.54, 0.72, 1.62, -6.1, 0.36, 1.55, walnutWood, { collide: true });
  b.addBox(0.58, 0.04, 1.68, -6.1, 0.74, 1.55, walnutWood);
  // Vintage 90s CRT TV on console
  const tvBody = b.addBox(0.42, 0.5, 0.66, -6.08, 1.01, 1.55, makeMetalMat(0x2a2d34, 0.55, 0.25), { collide: true });
  const tvChannels: THREE.CanvasTexture[] = [
    createSignTexture('friends_tv_fountain', 512, 384, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1e2c4a');
      g.addColorStop(1, '#503d5e');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fde68a';
      c.font = 'bold 44px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('F · R · I · E · N · D · S', w / 2, h * 0.42);
      c.fillStyle = '#f8fafc';
      c.font = '24px Arial, sans-serif';
      c.fillText("I'LL BE THERE FOR YOU", w / 2, h * 0.58);
      c.fillStyle = '#e85d52';
      c.beginPath();
      c.arc(w / 2 - 110, h * 0.74, 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#facc15';
      c.beginPath();
      c.arc(w / 2, h * 0.74, 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#38bdf8';
      c.beginPath();
      c.arc(w / 2 + 110, h * 0.74, 10, 0, Math.PI * 2);
      c.fill();
    }),
    createSignTexture('friends_tv_perk', 512, 384, (c, w, h) => {
      c.fillStyle = '#143326';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 10;
      c.strokeRect(20, 20, w - 40, h - 40);
      c.fillStyle = '#fef3c7';
      c.font = 'bold 48px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('CENTRAL PERK', w / 2, h * 0.44);
      c.fillStyle = '#fb923c';
      c.font = 'bold 26px monospace';
      c.fillText('LIVE ACOUSTIC NIGHT', w / 2, h * 0.62);
    }),
    createSignTexture('friends_tv_bars', 512, 384, (c, w, h) => {
      const cols = ['#e5e7eb', '#facc15', '#22d3ee', '#4ade80', '#e879f9', '#ef4444', '#3b82f6'];
      cols.forEach((col, i) => {
        c.fillStyle = col;
        c.fillRect((i * w) / cols.length, 0, w / cols.length + 1, h);
      });
    }),
  ];
  let tvChan = 0;
  const tvScreenMat = new THREE.MeshStandardMaterial({
    map: tvChannels[0],
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tvChannels[0],
    emissiveIntensity: 0.72,
    roughness: 0.18,
  });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.39), tvScreenMat);
  tvScreen.position.set(-5.865, 1.02, 1.55);
  tvScreen.rotation.y = Math.PI / 2;
  b.group.add(tvScreen);
  b.addInteractable({
    id: 'friends_tv',
    label: 'Living Room CRT TV',
    actionHint: 'Change Channel',
    object: tvBody,
    maxDistance: 4.5,
    onInteract: (ic) => {
      ic.playSfx('click');
      tvChan = (tvChan + 1) % tvChannels.length;
      tvScreenMat.map = tvChannels[tvChan];
      tvScreenMat.emissiveMap = tvChannels[tvChan];
      tvScreenMat.needsUpdate = true;
      ic.showToast('TV Channel', tvChan === 0 ? 'Classic Theme Loop' : tvChan === 1 ? 'Central Perk Live' : 'NBC Standby Bars', 1.8);
    },
  });
  // Green VCR clock + stacked VHS tapes
  b.addBox(0.28, 0.08, 0.42, -6.08, 0.8, 1.02, makeMetalMat(0x1e2024, 0.5, 0.3));
  b.addBox(0.015, 0.032, 0.12, -5.935, 0.8, 1.08, makeEmissiveMat(0x4dff88, 1.5));
  for (let i = 0; i < 4; i++) {
    b.addBox(0.2, 0.03, 0.12, -6.04, 0.78 + i * 0.032, 2.08, new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x1e293b : 0x7c2d12, roughness: 0.6 }));
  }

  // Side table, floor lamp, bookshelves & lush potted plants in living room
  b.addBox(0.46, 0.54, 0.46, -1.85, 0.27, 0.0, walnutWood, { collide: true });
  b.group.add(
    b.models.spawnModel('desk_lamp', { position: [-1.85, 0.54, 0.0], rotationY: 0.5, scale: 1.0 }),
    b.models.spawnModel('floor_lamp', { position: [-0.85, 0, 0.25], scale: 1.05 }),
    b.models.spawnModel('floor_lamp', { position: [-5.15, 0, 5.85], scale: 1.05 }),
    b.models.spawnModel('potted_plant', { position: [-5.55, 0, -5.65], scale: 1.25 }),
    b.models.spawnModel('potted_plant', { position: [1.65, 0, -5.75], scale: 1.15 }),
    b.models.spawnModel('potted_plant', { position: [0.85, 0, 5.95], scale: 1.1 })
  );
  // Living room bookshelf along south-west purple wall
  b.addBookshelf(-4.2, 0, 6.46, Math.PI, 1.7, 2.05, 0.34, 0x5c3d28);
  b.addCollider(-5.06, -3.34, 6.26, 6.68, 0, 2.05);

  // Coat rack beside Door #20 inside apartment (separated cleanly from floor lamp)
  const rackPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.72, 10), walnutWood);
  rackPole.position.set(-5.95, 0.86, 5.45);
  rackPole.castShadow = true;
  const rackBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 14), walnutWood);
  rackBase.position.set(-5.95, 0.025, 5.45);
  const rackFinial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brassMat);
  rackFinial.position.set(-5.95, 1.74, 5.45);
  b.group.add(rackPole, rackBase, rackFinial);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + 0.4;
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.14, 8), walnutWood);
    peg.position.set(-5.95 + Math.cos(ang) * 0.06, 1.56, 5.45 + Math.sin(ang) * 0.06);
    peg.rotation.z = -Math.cos(ang) * 0.72;
    peg.rotation.x = Math.sin(ang) * 0.72;
    b.group.add(peg);
  }
  b.addCollider(-6.21, -5.69, 5.19, 5.71, 0, 1.76);

  // ── ICONIC FRENCH VINTAGE POSTERS ──
  // 1. ICONIC "JOUETS" POSTER (Easter egg #3) mounted flush on the living-room east purple wall facing -X!
  const jouetsArt = b.addFramedArt({
    key: 'friends_poster_jouets_v2',
    x: 2.067,
    y: 1.66,
    z: -4.45,
    w: 1.04,
    h: 1.38,
    resW: 640,
    resH: 850,
    rotationY: -Math.PI / 2,
    frameColor: 0x1e1914,
    emissive: 0.07,
    draw: (c, cw, ch) => {
      // Aged ivory lithograph paper
      c.fillStyle = '#f1e4c2';
      c.fillRect(0, 0, cw, ch);
      // Double vintage Parisian poster border
      c.strokeStyle = '#1b3568';
      c.lineWidth = 22;
      c.strokeRect(24, 24, cw - 48, ch - 48);
      c.strokeStyle = '#9e1b18';
      c.lineWidth = 6;
      c.strokeRect(48, 48, cw - 96, ch - 96);
      // Warm sunlit ochre circle medallion
      c.fillStyle = '#d99e1c';
      c.beginPath();
      c.arc(cw / 2, ch * 0.45, 198, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#1b3568';
      c.lineWidth = 8;
      c.stroke();
      // Subtle sunburst rays inside medallion
      c.strokeStyle = 'rgba(241, 228, 194, 0.45)';
      c.lineWidth = 10;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        c.beginPath();
        c.moveTo(cw / 2, ch * 0.45);
        c.lineTo(cw / 2 + Math.cos(a) * 190, ch * 0.45 + Math.sin(a) * 190);
        c.stroke();
      }
      // Classic stylized vintage toy soldier / rocking drum motif
      c.fillStyle = '#9e1b18';
      c.beginPath();
      c.arc(cw / 2, ch * 0.41, 96, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f1e4c2';
      c.beginPath();
      c.arc(cw / 2, ch * 0.39, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1b3568';
      c.fillRect(cw * 0.25, ch * 0.56, cw * 0.5, 32);
      c.fillRect(cw * 0.35, ch * 0.45, cw * 0.3, 108);
      // Gold epaulettes & stripe details
      c.fillStyle = '#e6b83f';
      c.fillRect(cw * 0.27, ch * 0.57, cw * 0.46, 10);
      c.fillRect(cw * 0.39, ch * 0.49, cw * 0.22, 12);
      // Bold crisp JOUETS headline
      c.fillStyle = '#9e1b18';
      c.font = 'bold 118px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('JOUETS', cw / 2, ch * 0.175);
      // Crisp subtitle band
      c.fillStyle = '#1b3568';
      c.fillRect(cw * 0.13, ch * 0.75, cw * 0.74, 58);
      c.fillStyle = '#f7ebd0';
      c.font = 'bold 40px Georgia, serif';
      c.fillText('AU BON MARCHÉ', cw / 2, ch * 0.785);
      c.fillStyle = '#1b3568';
      c.font = 'bold 28px Georgia, serif';
      c.fillText('ÉTRENNES · PARIS 1924', cw / 2, ch * 0.875);
    },
  });
  const jouetsBeacon = b.addEggBeacon(1.86, 1.06, -4.45, 0xfbbf24);
  b.addInteractable({
    id: 'egg_jouets',
    label: 'Vintage French "JOUETS" Poster',
    actionHint: 'Inspect Easter Egg',
    object: jouetsArt,
    maxDistance: 4.5,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('friends_jouets', 'Vintage French "JOUETS" Poster', 'Friends');
      ic.openInspect({
        id: 'friends_jouets',
        showTitle: 'FRIENDS · LIVING ROOM ART',
        title: 'Vintage French "JOUETS" Poster',
        quote: '“One of the most famous posters in TV history — right beside the balcony!”',
        description:
          'A nostalgic 1920s Parisian toy-store print from Au Bon Marché, hanging in Monica & Rachel’s apartment across all ten seasons.',
        accent: '#eab308',
      });
    },
  });

  // 2. Iconic red "LAIT THEOPHILE" vintage French milk poster flush left of the bay window
  b.addFramedArt({
    key: 'friends_poster_lait_v2',
    x: -5.75,
    y: 1.66,
    z: -6.365,
    w: 0.86,
    h: 1.2,
    resW: 640,
    resH: 900,
    rotationY: 0,
    frameColor: 0x261d14,
    emissive: 0.05,
    draw: (c, cw, ch) => {
      // Rich vintage crimson field
      c.fillStyle = '#9c221f';
      c.fillRect(0, 0, cw, ch);
      // Double cream lithograph border
      c.strokeStyle = '#f6e4bc';
      c.lineWidth = 18;
      c.strokeRect(24, 24, cw - 48, ch - 48);
      c.lineWidth = 5;
      c.strokeRect(46, 46, cw - 92, ch - 92);
      // Crisp headline typography
      c.fillStyle = '#f6e4bc';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 104px Georgia, serif';
      c.fillText('LAIT', cw / 2, 134);
      c.font = 'bold 64px Georgia, serif';
      c.fillText('THEOPHILE', cw / 2, 224);
      // Warm cream central medallion with classic silhouette pitcher
      c.fillStyle = '#f6e4bc';
      c.beginPath();
      c.arc(cw / 2, ch * 0.56, 186, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#1f2937';
      c.lineWidth = 6;
      c.stroke();
      // Stylized vintage black pitcher silhouette + handle + rim
      c.fillStyle = '#1d222b';
      c.beginPath();
      c.ellipse(cw / 2, ch * 0.61, 86, 106, 0, 0, Math.PI * 2);
      c.fill();
      c.fillRect(cw / 2 - 42, ch * 0.43, 84, 58);
      c.fillRect(cw / 2 - 58, ch * 0.42, 116, 16);
      c.strokeStyle = '#1d222b';
      c.lineWidth = 22;
      c.beginPath();
      c.arc(cw / 2 + 80, ch * 0.56, 42, -Math.PI * 0.45, Math.PI * 0.45);
      c.stroke();
      // Milk highlight crest inside pitcher
      c.fillStyle = '#f6e4bc';
      c.fillRect(cw / 2 - 22, ch * 0.45, 44, 14);
      c.beginPath();
      c.ellipse(cw / 2 - 26, ch * 0.6, 14, 48, -0.18, 0, Math.PI * 2);
      c.fill();
      // Crisp footer band
      c.fillStyle = '#f6e4bc';
      c.fillRect(cw * 0.14, ch * 0.83, cw * 0.72, 62);
      c.fillStyle = '#9c221f';
      c.font = 'bold 36px Georgia, serif';
      c.fillText('PUR · STÉRILISÉ', cw / 2, ch * 0.865);
    },
  });

  // 3. Vintage framed art above the TV console & living room wall
  b.addFramedArt({
    key: 'friends_poster_jazz',
    x: -6.34,
    y: 2.08,
    z: 1.55,
    w: 1.24,
    h: 0.78,
    rotationY: Math.PI / 2,
    frameColor: 0x3b2a1d,
    draw: (c, cw, ch) => {
      c.fillStyle = '#1e293b';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#d9a441';
      c.fillRect(28, 28, cw - 56, ch - 56);
      c.fillStyle = '#1e293b';
      c.fillRect(46, 46, cw - 92, ch - 92);
      c.fillStyle = '#f8e8c8';
      c.font = 'bold 48px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('GREENWICH VILLAGE', cw / 2, ch * 0.42);
      c.fillStyle = '#f59e0b';
      c.font = 'bold 28px monospace';
      c.fillText('NYC · 90 BEDFORD ST', cw / 2, ch * 0.64);
    },
  });

  // ── ZONE 3: ENTERABLE NYC BALCONY (x: -2.5..2.8, z: -9.2..-6.5) ──
  // Wrought-iron railings with solid colliders
  const buildRailing = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    const rg = new THREE.Group();
    rg.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    rg.rotation.y = -angle;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.055, 0.065), darkIron);
    topBar.position.y = 1.06;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.05), darkIron);
    botBar.position.y = 0.14;
    rg.add(topBar, botBar);
    const pickets = Math.max(4, Math.floor(len / 0.16));
    for (let i = 0; i <= pickets; i++) {
      const px = -len / 2 + (len * i) / pickets;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.02, 8), darkIron);
      p.position.set(px, 0.56, 0);
      p.castShadow = true;
      rg.add(p);
    }
    b.group.add(rg);
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const hx = (len * cos + 0.16 * sin) / 2;
    const hz = (len * sin + 0.16 * cos) / 2;
    b.addCollider((x1 + x2) / 2 - hx, (x1 + x2) / 2 + hx, (z1 + z2) / 2 - hz, (z1 + z2) / 2 + hz, 0, 1.6);
  };
  buildRailing(-2.45, -9.12, 2.75, -9.12);
  buildRailing(-2.45, -7.18, -2.45, -9.12);
  buildRailing(2.75, -6.5, 2.75, -9.12);

  // Small Parisian bistro table + 2 chairs + coffee mugs
  const btTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.035, 22), darkIron);
  btTop.position.set(0.15, 0.74, -8.12);
  btTop.castShadow = true;
  const btStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 12), darkIron);
  btStem.position.set(0.15, 0.36, -8.12);
  const btBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.04, 14), darkIron);
  btBase.position.set(0.15, 0.02, -8.12);
  b.group.add(btTop, btStem, btBase);
  b.addCollider(-0.32, 0.62, -8.58, -7.66, 0, 0.8);
  b.group.add(
    b.models.spawnModel('dining_chair', { position: [-0.62, 0, -8.12], rotationY: Math.PI / 2, tint: 0x3b424d, tintOnlyLight: true }),
    b.models.spawnModel('dining_chair', { position: [0.92, 0, -8.12], rotationY: -Math.PI / 2, tint: 0x3b424d, tintOnlyLight: true }),
    b.models.spawnModel('coffee_mug', { position: [0.02, 0.76, -8.12], scale: 1.0, tint: 0xf4e9d6, tintOnlyLight: true }),
    b.models.spawnModel('potted_plant', { position: [-1.95, 0, -8.58], scale: 0.92 }),
    b.models.spawnModel('potted_plant', { position: [2.25, 0, -8.58], scale: 0.92 })
  );

  // Two vertical matte wrought-iron corner posts anchoring the balcony string lights solidly (y = 0..2.72)
  for (const px of [-2.45, 2.75]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.72, 0.055), matteIron);
    post.position.set(px, 1.36, -9.12);
    post.castShadow = true;
    post.receiveShadow = true;
    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.12), matteIron);
    flange.position.set(px, 0.015, -9.12);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), matteIron);
    finial.position.set(px, 2.74, -9.12);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), matteIron);
    hook.position.set(px, 2.66, -9.12);
    hook.rotation.y = Math.PI / 2;
    b.group.add(post, flange, finial, hook);
  }

  // String of warm glowing fairy bulbs anchored solidly between the two corner iron posts
  const fairyMat = makeEmissiveMat(0xffdca2, 2.0);
  const fairyBulbs: THREE.Mesh[] = [];
  const wireCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const fx = -2.45 + t * 5.2;
    const fy = 2.66 - Math.sin(t * Math.PI) * 0.34;
    const fz = -9.12 + Math.sin(t * Math.PI) * 0.42;
    wireCurvePts.push(new THREE.Vector3(fx, fy, fz));
    if (i > 0 && i < 10) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), fairyMat);
      bulb.position.set(fx, fy - 0.06, fz);
      b.group.add(bulb);
      fairyBulbs.push(bulb);
    }
  }
  const wireGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wireCurvePts), 24, 0.01, 6, false);
  b.group.add(new THREE.Mesh(wireGeo, matteIron));

  // Neighboring Greenwich Village red-brick buildings + Manhattan Skyline backdrop
  b.addBox(4.8, 11, 2.0, -7.8, 4.0, -11.4, brickWarm, { castShadow: false });
  b.addBox(4.8, 10, 2.0, 8.2, 3.5, -11.4, brickWarm, { castShadow: false });
  const skyMat = new THREE.MeshStandardMaterial({
    map: getSkylineTexture('nyc', ctx.initialMood),
    emissive: new THREE.Color(0xffffff),
    emissiveMap: getSkylineTexture('nyc', ctx.initialMood),
    emissiveIntensity: 0.72,
    roughness: 1.0,
    side: THREE.DoubleSide,
  });
  const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(34, 15), skyMat);
  skyBack.position.set(-0.5, 4.5, -14.2);
  b.group.add(skyBack);

  // ── ZONE 4: OPEN TURQUOISE KITCHEN & DINING (x: 2.2..8.9, z: -2.6..6.8) ──
  // Retro cream refrigerator with colorful fridge magnets on east exposed-brick wall (lifted +0.012m for kitchen tile)
  const fridge = b.models.spawnModel('retro_fridge', {
    position: [8.42, 0.012, -0.58],
    rotationY: -Math.PI / 2,
    tint: 0xe6e0d2,
    tintOnlyLight: true,
  });
  b.group.add(fridge);
  b.addCollider(8.0, 8.88, -0.98, -0.18, 0.012, 1.832);
  // Cute colorful fridge magnets flushed onto the fridge door face (-X -> x = 8.095)
  const magnetColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf97316, 0xa855f7];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.055, 0.055),
      new THREE.MeshStandardMaterial({ color: magnetColors[i], roughness: 0.4 })
    );
    m.position.set(8.095, 1.252 + (i % 3) * 0.14, -0.76 + Math.floor(i / 3) * 0.22);
    b.group.add(m);
  }

  // East counter run with turquoise lower cabinets + butcher-block countertop (lifted +0.012m for kitchen tile)
  b.addBox(0.68, 0.88, 0.72, 8.54, 0.452, 0.24, tealCabinet, { collide: true });
  b.addBox(0.72, 0.045, 0.76, 8.52, 0.9145, 0.24, butcherBlock);
  // Blender Gas Stove (lifted +0.012m for kitchen tile)
  const stove = b.models.spawnModel('gas_stove', {
    position: [8.46, 0.012, 1.05],
    rotationY: -Math.PI / 2,
  });
  b.group.add(stove);
  b.addCollider(8.08, 8.88, 0.64, 1.46, 0.012, 0.972);
  // Sculpted copper kettle resting cleanly onto front-left gas_stove grate (y = 0.91)
  const kettleGrp = new THREE.Group();
  kettleGrp.position.set(8.365, 0.91, 0.85);
  const kettleBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), copperMat);
  kettleBody.scale.set(1.0, 0.82, 1.0);
  kettleBody.castShadow = true;
  const kettleLid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.018, 14), copperMat);
  kettleLid.position.y = 0.088;
  const kettleKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), darkIron);
  kettleKnob.position.y = 0.11;
  const kettleSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.12, 10), copperMat);
  kettleSpout.position.set(-0.105, 0.038, 0);
  kettleSpout.rotation.z = 0.72;
  const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.01, 8, 18, Math.PI), darkIron);
  kettleHandle.position.y = 0.075;
  kettleGrp.add(kettleBody, kettleLid, kettleKnob, kettleSpout, kettleHandle);
  b.group.add(kettleGrp);
  // Range hood above stove
  b.addBox(0.58, 0.34, 0.86, 8.58, 2.02, 1.05, chromeMat);
  b.addBox(0.32, 0.92, 0.34, 8.72, 2.64, 1.05, chromeMat);

  // Sink base cabinet south of stove (z: 1.47..2.89, lifted +0.012m for kitchen tile)
  b.addBox(0.68, 0.88, 0.36, 8.54, 0.452, 1.65, tealCabinet, { collide: true });
  b.addBox(0.68, 0.88, 0.44, 8.54, 0.452, 2.67, tealCabinet, { collide: true });
  b.addBox(0.68, 0.74, 0.62, 8.54, 0.382, 2.14, tealCabinet, { collide: true });
  // Butcher-block countertop split cleanly around recessed sink cutout (x: 8.27..8.77, z: 1.83..2.45)
  b.addBox(0.72, 0.045, 0.38, 8.52, 0.9145, 1.64, butcherBlock);
  b.addBox(0.72, 0.045, 0.46, 8.52, 0.9145, 2.68, butcherBlock);
  b.addBox(0.11, 0.045, 0.62, 8.215, 0.9145, 2.14, butcherBlock);
  b.addBox(0.11, 0.045, 0.62, 8.825, 0.9145, 2.14, butcherBlock);
  // Crisp recessed sink basin: dark steel inner floor + chrome drain + 4 porcelain rim walls + steel lining
  b.addBox(0.39, 0.02, 0.53, 8.52, 0.762, 2.14, darkSteelMat);
  const sinkDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 16), chromeMat);
  sinkDrain.position.set(8.52, 0.774, 2.14);
  b.group.add(sinkDrain);
  // 4 outer porcelain rim walls framing the recessed basin (y = 0.752..0.955)
  b.addBox(0.055, 0.203, 0.62, 8.2975, 0.8535, 2.14, ceramicWhite);
  b.addBox(0.055, 0.203, 0.62, 8.7425, 0.8535, 2.14, ceramicWhite);
  b.addBox(0.39, 0.203, 0.045, 8.52, 0.8535, 1.8525, ceramicWhite);
  b.addBox(0.39, 0.203, 0.045, 8.52, 0.8535, 2.4275, ceramicWhite);
  // Thin dark steel interior liner walls for crisp basin depth
  b.addBox(0.01, 0.17, 0.53, 8.33, 0.85, 2.14, darkSteelMat, { castShadow: false });
  b.addBox(0.01, 0.17, 0.53, 8.71, 0.85, 2.14, darkSteelMat, { castShadow: false });
  b.addBox(0.38, 0.17, 0.01, 8.52, 0.85, 1.88, darkSteelMat, { castShadow: false });
  b.addBox(0.38, 0.17, 0.01, 8.52, 0.85, 2.4, darkSteelMat, { castShadow: false });
  // Curved gooseneck chrome faucet & cross handles anchored cleanly on east counter deck
  const faucetPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 12), chromeMat);
  faucetPipe.position.set(8.8, 1.077, 2.14);
  const faucetArch = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.013, 8, 16, Math.PI), chromeMat);
  faucetArch.position.set(8.715, 1.21, 2.14);
  const faucetTip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.05, 10), chromeMat);
  faucetTip.position.set(8.63, 1.185, 2.14);
  b.group.add(faucetPipe, faucetArch, faucetTip);
  for (const hz of [2.02, 2.26]) {
    const hBase = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 10), chromeMat);
    hBase.position.set(8.8, 0.962, hz);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.06), chromeMat);
    hBar.position.set(8.8, 0.992, hz);
    b.group.add(hBase, hBar);
  }

  // Colorful open turquoise shelving filled with stacked bowls & plates
  for (const sy of [1.52, 1.98, 2.4]) {
    b.addBox(0.3, 0.038, 1.28, 8.72, sy, 2.18, tealDark);
    const dishColors = [0xf4e8c1, 0xe76f51, 0x2a9d8f, 0x457b9d, 0xf4a261];
    for (let d = 0; d < 5; d++) {
      const stackH = 0.04 + (d % 3) * 0.03;
      const dish = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.08, stackH, 16),
        new THREE.MeshStandardMaterial({ color: dishColors[(d + Math.round(sy * 3)) % dishColors.length], roughness: 0.25 })
      );
      dish.position.set(8.69, sy + 0.02 + stackH / 2, 1.72 + d * 0.23);
      b.group.add(dish);
    }
  }

  // Kitchen Peninsula / Central Perk Espresso Counter (x: 4.2..7.0, z: 0.35..1.05)
  b.addBox(2.8, 0.88, 0.72, 5.6, 0.44, 0.7, tealCabinet, { collide: true });
  b.addBox(2.92, 0.048, 0.82, 5.6, 0.904, 0.7, butcherBlock);
  // Subtle recessed panel moldings along south face
  for (const px of [4.65, 5.6, 6.55]) {
    b.addBox(0.72, 0.56, 0.03, px, 0.46, 1.07, tealDark);
  }
  // Vintage wood barstools tucked neatly south of peninsula (east stool lifted +0.012m for kitchen tile inlay)
  b.group.add(
    b.models.spawnModel('barstool', { position: [4.95, 0, 1.38], tint: 0x9b6b40, tintOnlyLight: true }),
    b.models.spawnModel('barstool', { position: [6.25, 0.012, 1.38], tint: 0x9b6b40, tintOnlyLight: true })
  );
  b.addCollider(4.72, 5.18, 1.15, 1.61, 0, 0.82);
  b.addCollider(6.02, 6.48, 1.15, 1.61, 0.012, 0.832);

  // Overhead hanging Copper Pot Rack above peninsula
  const potRack = new THREE.Group();
  potRack.position.set(5.6, 2.28, 0.7);
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.045, 0.52), copperMat);
  potRack.add(rackFrame);
  for (const cx of [-0.82, 0.82]) {
    for (const cz of [-0.2, 0.2]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.82, 8), darkIron);
      chain.position.set(cx, 0.41, cz);
      potRack.add(chain);
    }
  }
  for (let i = 0; i < 6; i++) {
    const px = -0.7 + i * 0.28;
    const rad = i % 2 === 0 ? 0.13 : 0.095;
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.88, 0.04, 16), copperMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, -0.24 - (i % 2) * 0.06, 0.05 * ((i % 2) * 2 - 1));
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.015), darkIron);
    handle.position.set(px, -0.1, pan.position.z);
    potRack.add(pan, handle);
  }
  b.group.add(potRack);

  // Interactive Central Perk Espresso Machine on Peninsula!
  const espGrp = new THREE.Group();
  espGrp.position.set(5.05, 0.928, 0.7);
  const espBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.34), chromeMat);
  espBody.position.y = 0.18;
  espBody.castShadow = true;
  const espHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.14), darkIron);
  espHead.position.set(0, 0.24, 0.16);
  const espLed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), makeEmissiveMat(0xff9933, 2.2));
  espLed.position.set(0.14, 0.29, 0.175);
  const espDrip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), darkIron);
  espDrip.position.set(0, 0.02, 0.18);
  espGrp.add(espBody, espHead, espLed, espDrip);
  b.group.add(espGrp);

  const steamMeshes: THREE.Mesh[] = [];
  let steamTimer = 0;
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.04 + i * 0.012, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff8ee, transparent: true, opacity: 0.0, depthWrite: false })
    );
    s.position.set(5.05 + (i - 1.5) * 0.03, 1.08 + i * 0.08, 0.85);
    b.group.add(s);
    steamMeshes.push(s);
  }
  b.addInteractable({
    id: 'friends_espresso',
    label: 'Central Perk Espresso Counter',
    actionHint: 'Brew Espresso',
    object: espBody,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('pour');
      steamTimer = 2.6;
      const cups = ic.incrementMiniScore('Coffee Cups', 1);
      ic.showToast('Espresso Brewed!', `Fresh double latte poured! Total Coffee Cups: ${cups}`, 2.1);
    },
  });

  // Fruit bowl & small kitchen props on peninsula
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.08, 16), ceramicWhite);
  bowl.position.set(6.25, 0.968, 0.68);
  b.group.add(bowl);
  const fruitCols = [0xc93b2f, 0xe89f2c, 0x7cb518, 0xc93b2f];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 10, 8),
      new THREE.MeshStandardMaterial({ color: fruitCols[i], roughness: 0.45 })
    );
    f.position.set(6.2 + (i % 2) * 0.1, 1.018, 0.63 + Math.floor(i / 2) * 0.1);
    b.group.add(f);
  }

  // Dining Table (x: 4.0, z: 3.4) with 4 mismatched vintage Blender dining_chairs
  const dtTop = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.055, 28), walnutWood);
  dtTop.position.set(4.0, 0.75, 3.4);
  dtTop.castShadow = true;
  dtTop.receiveShadow = true;
  const dtPed = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.73, 16), walnutWood);
  dtPed.position.set(4.0, 0.365, 3.4);
  const dtBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.04, 18), walnutWood);
  dtBase.position.set(4.0, 0.02, 3.4);
  b.group.add(dtTop, dtPed, dtBase);
  b.addCollider(3.08, 4.92, 2.48, 4.32, 0, 0.8);

  const diningChairConfigs: Array<{ x: number; z: number; rot: number; tint: number }> = [
    { x: 4.0, z: 2.38, rot: 0, tint: 0xd4a437 },
    { x: 4.0, z: 4.42, rot: Math.PI, tint: 0x3a8c8b },
    { x: 2.98, z: 3.4, rot: Math.PI / 2, tint: 0xc95e4f },
    { x: 5.02, z: 3.4, rot: -Math.PI / 2, tint: 0x6b8c63 },
  ];
  for (const dc of diningChairConfigs) {
    b.group.add(
      b.models.spawnModel('dining_chair', {
        position: [dc.x, 0, dc.z],
        rotationY: dc.rot,
        tint: dc.tint,
        tintOnlyLight: true,
      })
    );
  }
  // Vase of fresh yellow tulips with connected green flower stems (y = 0.94..1.08) on dining table
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.22, 14), ceramicWhite);
  vase.position.set(4.0, 0.885, 3.4);
  vase.castShadow = true;
  const vaseThroat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.01, 12),
    new THREE.MeshStandardMaterial({ color: 0x264438, roughness: 0.35 })
  );
  vaseThroat.position.set(4.0, 0.992, 3.4);
  b.group.add(vase, vaseThroat);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.68 });
  const upAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const start = new THREE.Vector3(4.0 + Math.cos(ang) * 0.018, 0.94, 3.4 + Math.sin(ang) * 0.018);
    const end = new THREE.Vector3(4.0 + Math.cos(ang) * 0.055, 1.08, 3.4 + Math.sin(ang) * 0.055);
    const dir = new THREE.Vector3().subVectors(end, start);
    const stemLen = dir.length();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, stemLen, 6), stemMat);
    stem.position.copy(start).add(end).multiplyScalar(0.5);
    stem.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    b.group.add(stem);

    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.065, 0.008), stemMat);
    leaf.position.set(4.0 + Math.cos(ang + 0.35) * 0.046, 1.01, 3.4 + Math.sin(ang + 0.35) * 0.046);
    leaf.rotation.set(Math.sin(ang) * 0.45, -ang, -Math.cos(ang) * 0.45);
    b.group.add(leaf);

    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xfb923c, roughness: 0.55 })
    );
    bloom.scale.set(0.88, 1.15, 0.88);
    bloom.position.copy(end);
    b.group.add(bloom);
  }
  // Warm amber pendant lamp hanging over dining table
  const pendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 8), darkIron);
  pendantCord.position.set(4.0, 2.64, 3.4);
  const pendantShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.22, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xdfb15b, roughness: 0.35, metalness: 0.35, side: THREE.DoubleSide })
  );
  pendantShade.position.set(4.0, 2.15, 3.4);
  const pendantBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), makeEmissiveMat(0xffdca0, 2.3));
  pendantBulb.position.set(4.0, 2.08, 3.4);
  b.group.add(pendantCord, pendantShade, pendantBulb);

  // Sideboard & vintage coffee print + cozy dining vignette along South Dining Wall
  b.addBox(1.85, 0.84, 0.48, 4.0, 0.42, 6.42, tealCabinet, { collide: true });
  b.addBox(1.92, 0.04, 0.54, 4.0, 0.86, 6.42, butcherBlock);
  // Cookbooks, ceramic pitcher, and miniature brass candlestick holders atop sideboard (y = 0.88)
  b.addBox(0.24, 0.038, 0.19, 3.38, 0.899, 6.42, new THREE.MeshStandardMaterial({ color: 0x7f2d2c, roughness: 0.65 }));
  b.addBox(0.21, 0.034, 0.17, 3.39, 0.935, 6.42, new THREE.MeshStandardMaterial({ color: 0x264653, roughness: 0.65 }));
  const sbPitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.22, 12), ceramicWhite);
  sbPitcher.position.set(4.56, 0.99, 6.44);
  b.group.add(sbPitcher);
  for (const cx of [3.86, 4.06]) {
    const cholder = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.034, 0.14, 10), brassMat);
    cholder.position.set(cx, 0.95, 6.42);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.09, 8), ceramicWhite);
    candle.position.set(cx, 1.05, 6.42);
    b.group.add(cholder, candle);
  }
  b.addFramedArt({
    key: 'friends_dining_coffee',
    x: 4.0,
    y: 1.72,
    z: 6.66,
    w: 1.12,
    h: 0.78,
    rotationY: Math.PI,
    frameColor: 0x2e2217,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f2e6d0';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#2f8786';
      c.lineWidth = 14;
      c.strokeRect(20, 20, cw - 40, ch - 40);
      c.fillStyle = '#2f8786';
      c.font = 'bold 54px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('CAFÉ · CHAUD', cw / 2, ch * 0.46);
      c.fillStyle = '#7f2d2c';
      c.font = 'bold 28px monospace';
      c.fillText('GREENWICH VILLAGE', cw / 2, ch * 0.72);
    },
  });
  b.group.add(b.models.spawnModel('potted_plant', { position: [7.9, 0, 5.95], scale: 1.18 }));

  // ── MONICA'S SECRET CLUTTER CLOSET (Easter egg #2) ──
  const closetGrp = new THREE.Group();
  closetGrp.position.set(8.84, 0, 4.65);
  closetGrp.rotation.y = -Math.PI / 2;
  const clFrame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.3, 0.14), creamTrim);
  clFrame.position.set(0, 1.15, 0);
  const clDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 2.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.55 })
  );
  clDoor.position.set(0, 1.1, 0.05);
  clDoor.castShadow = true;
  const clKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), brassMat);
  clKnob.position.set(0.38, 1.0, 0.11);
  const clLock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.05), brassMat);
  clLock.position.set(0.38, 0.86, 0.11);
  closetGrp.add(clFrame, clDoor, clKnob, clLock);
  b.group.add(closetGrp);

  const closetBeacon = b.addEggBeacon(8.46, 1.24, 4.65, 0xa855f7);
  let closetShake = 0;
  b.addInteractable({
    id: 'egg_monica_closet',
    label: "Monica's Secret Clutter Closet",
    actionHint: 'Try Handle (Easter Egg)',
    object: clDoor,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('knock');
      closetShake = 0.55;
      ic.collectEasterEgg('friends_closet', "Monica's Secret Clutter Closet", 'Friends');
      ic.openInspect({
        id: 'friends_closet',
        showTitle: 'FRIENDS · TOP SECRET',
        title: "Monica's Locked Clutter Closet",
        quote: '“I’m messy! Oh, the relief — Chandler, please don’t tell anyone!”',
        description:
          'Behind the only locked door in Manhattan’s cleanest apartment: mismatched skates, 17 tangled holiday garlands, mystery Tupperware lids, unlabeled VHS tapes, and a towering avalanche waiting to burst out.',
        accent: '#a855f7',
      });
    },
  });

  // ── ZONE 5: RACHEL'S BEDROOM (x: -10.2..-6.5, z: -6.5..1.5) ──
  const rachelRug = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.2),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('rachel_rug', '#9c5d72', '#e8cfc8', '#f2d98c'),
      roughness: 0.92,
    })
  );
  rachelRug.rotation.x = -Math.PI / 2;
  rachelRug.position.set(-8.2, 0.015, -3.2);
  rachelRug.receiveShadow = true;
  b.group.add(rachelRug);
  b.group.add(
    b.models.spawnModel('bed_frame', {
      position: [-9.02, 0, -4.1],
      rotationY: Math.PI / 2,
      tint: 0xd98fa3,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-10.08, -7.96, -4.92, -3.28, 0, 1.0);
  // Nightstand & lamp
  b.addBox(0.5, 0.58, 0.46, -9.82, 0.29, -2.75, walnutWood, { collide: true });
  b.group.add(
    b.models.spawnModel('desk_lamp', { position: [-9.82, 0.58, -2.75], scale: 1.0 }),
    b.models.spawnModel('potted_plant', { position: [-7.0, 0, -5.85], scale: 0.98 })
  );
  // Vanity dresser + mirror mounted flush on east wall of Rachel's room (x = -6.61)
  b.addBox(0.46, 0.82, 1.24, -6.84, 0.41, -4.2, creamTrim, { collide: true });
  b.addBox(0.04, 0.88, 0.72, -6.63, 1.38, -4.2, chromeMat);
  b.addBox(0.008, 0.8, 0.64, -6.652, 1.38, -4.2, mirrorGlassMat, { castShadow: false });
  // Closet doors along south wall of Rachel's room
  b.addBox(1.5, 2.2, 0.08, -8.35, 1.1, 1.32, creamTrim);
  b.addFramedArt({
    key: 'rachel_fashion_print',
    x: -10.06,
    y: 1.65,
    z: -4.1,
    w: 0.76,
    h: 1.02,
    rotationY: Math.PI / 2,
    frameColor: 0x3b2a22,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f6ecee';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#9c5d72';
      c.lineWidth = 10;
      c.strokeRect(20, 20, cw - 40, ch - 40);
      c.fillStyle = '#9c5d72';
      c.font = 'bold 44px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('VOGUE NYC', cw / 2, ch * 0.44);
      c.fillStyle = '#5c4b51';
      c.font = 'italic 28px Georgia, serif';
      c.fillText('RALPH · FIFTH AVE', cw / 2, ch * 0.62);
    },
  });

  // ── ZONE 6: MONICA'S BEDROOM (x: 2.2..5.6, z: -6.5..-2.6) ──
  const monicaRug = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 2.0),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('monica_rug', '#6c5a8a', '#dfd4ea', '#c9a96e'),
      roughness: 0.92,
    })
  );
  monicaRug.rotation.x = -Math.PI / 2;
  monicaRug.position.set(3.9, 0.015, -4.65);
  monicaRug.receiveShadow = true;
  b.group.add(monicaRug);
  b.group.add(
    b.models.spawnModel('bed_frame', {
      position: [3.9, 0, -5.25],
      rotationY: 0,
      tint: 0xa689c4,
      tintOnlyLight: true,
    })
  );
  b.addCollider(3.08, 4.72, -6.32, -4.18, 0, 1.0);
  // Symmetrical nightstands & lamps (classic Monica!)
  for (const nx of [2.76, 5.04]) {
    b.addBox(0.46, 0.56, 0.44, nx, 0.28, -5.92, walnutWood, { collide: true });
    b.group.add(b.models.spawnModel('desk_lamp', { position: [nx, 0.56, -5.92], scale: 0.95 }));
  }
  b.addBox(0.44, 0.86, 1.12, 5.24, 0.43, -3.72, walnutWood, { collide: true });
  b.addFramedArt({
    key: 'monica_botanical',
    x: 5.46,
    y: 1.66,
    z: -3.72,
    w: 0.72,
    h: 0.9,
    rotationY: -Math.PI / 2,
    frameColor: 0x3f2d21,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f2f0e6';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#6c5a8a';
      c.lineWidth = 10;
      c.strokeRect(20, 20, cw - 40, ch - 40);
      c.fillStyle = '#5c7c64';
      c.beginPath();
      c.ellipse(cw / 2, ch * 0.48, 86, 130, -0.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#6c5a8a';
      c.font = 'bold 28px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('BOTANIQUE', cw / 2, ch * 0.84);
    },
  });

  // ── ZONE 7: BATHROOM (x: 5.6..9.0, z: -6.5..-2.6) ──
  // True hollow freestanding vintage clawfoot bathtub (4 perimeter walls + recessed basin + water + rubber ducky)
  const tubGrp = new THREE.Group();
  tubGrp.position.set(7.72, 0, -5.65);
  // Recessed basin floor (y = 0.09..0.15)
  const tubBase = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.78), ceramicWhite);
  tubBase.position.y = 0.12;
  tubBase.castShadow = true;
  tubBase.receiveShadow = true;
  const tubDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 14), brassMat);
  tubDrain.position.set(-0.52, 0.153, 0);
  // 4 perimeter tub walls spanning y = 0.15..0.62 (height 0.47, center y = 0.385)
  const tubWallN = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.47, 0.07), ceramicWhite);
  tubWallN.position.set(0, 0.385, -0.355);
  tubWallN.castShadow = true;
  tubWallN.receiveShadow = true;
  const tubWallS = tubWallN.clone();
  tubWallS.position.z = 0.355;
  const tubWallW = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.47, 0.64), ceramicWhite);
  tubWallW.position.set(-0.775, 0.385, 0);
  tubWallW.castShadow = true;
  tubWallW.receiveShadow = true;
  const tubWallE = tubWallW.clone();
  tubWallE.position.x = 0.775;
  // 4 overhanging perimeter rolled rim rails (y = 0.62..0.665, inner opening 1.48 x 0.64)
  const tubRimN = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.045, 0.095), ceramicWhite);
  tubRimN.position.set(0, 0.6425, -0.3725);
  const tubRimS = tubRimN.clone();
  tubRimS.position.z = 0.3725;
  const tubRimW = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.045, 0.65), ceramicWhite);
  tubRimW.position.set(-0.7925, 0.6425, 0);
  const tubRimE = tubRimW.clone();
  tubRimE.position.x = 0.7925;
  // Shimmering turquoise bathwater clearly visible inside basin at y = 0.56
  const tubWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x3ec6da,
    emissive: new THREE.Color(0x165e6b),
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.74,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tubWater = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.64), tubWaterMat);
  tubWater.rotation.x = -Math.PI / 2;
  tubWater.position.y = 0.56;
  // Subtle white bath foam bubble clusters floating near the spout & duck
  const bubbleMat = new THREE.MeshStandardMaterial({ color: 0xf4fcff, roughness: 0.25, transparent: true, opacity: 0.82 });
  for (const [bx, bz, br] of [
    [0.48, -0.1, 0.045],
    [0.54, 0.04, 0.036],
    [0.42, 0.12, 0.032],
    [0.58, -0.06, 0.028],
    [-0.45, -0.14, 0.035],
    [-0.38, -0.19, 0.026],
  ]) {
    const bub = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 8), bubbleMat);
    bub.scale.set(1.0, 0.5, 1.0);
    bub.position.set(bx, 0.565, bz);
    tubGrp.add(bub);
  }
  // Brass clawfoot tub riser, curved spout, cross handles & overflow plate
  const tubSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.22, 10), brassMat);
  tubSpout.position.set(0.79, 0.76, 0);
  const tubNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.18, 10), brassMat);
  tubNozzle.rotation.z = Math.PI / 2;
  tubNozzle.position.set(0.7, 0.85, 0);
  const tubOverflow = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10), brassMat);
  tubOverflow.rotation.z = Math.PI / 2;
  tubOverflow.position.set(0.735, 0.51, 0);
  for (const hz of [-0.12, 0.12]) {
    const hStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.08, 8), brassMat);
    hStem.position.set(0.79, 0.7, hz);
    const hCross = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.012), brassMat);
    hCross.position.set(0.79, 0.74, hz);
    tubGrp.add(hStem, hCross);
  }
  // Sculpted yellow rubber ducky floating cleanly on top of bathwater (y = 0.615)
  const duckGrp = new THREE.Group();
  duckGrp.position.set(-0.22, 0.615, 0.06);
  const duckYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
  const duckOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 });
  const duckEyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 });
  const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), duckYellow);
  duckBody.scale.set(1.25, 0.85, 0.94);
  const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), duckYellow);
  duckHead.position.set(0.052, 0.056, 0);
  const duckBeak = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.028), duckOrange);
  duckBeak.position.set(0.095, 0.048, 0);
  const duckTail = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.05, 8), duckYellow);
  duckTail.rotation.z = Math.PI * 0.38;
  duckTail.position.set(-0.072, 0.024, 0);
  for (const ez of [-0.02, 0.02]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), duckEyeMat);
    eye.position.set(0.084, 0.068, ez);
    duckGrp.add(eye);
  }
  duckGrp.add(duckBody, duckHead, duckBeak, duckTail);
  tubGrp.add(
    tubBase,
    tubDrain,
    tubWallN,
    tubWallS,
    tubWallW,
    tubWallE,
    tubRimN,
    tubRimS,
    tubRimW,
    tubRimE,
    tubWater,
    tubSpout,
    tubNozzle,
    tubOverflow,
    duckGrp
  );
  // Brass clawfeet resting cleanly atop the mint bathroom tile inlay (y = 0.0155)
  for (const fx of [-0.66, 0.66]) {
    for (const fz of [-0.28, 0.28]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), brassMat);
      foot.scale.set(1.15, 0.72, 1.0);
      foot.position.set(fx, 0.053, fz);
      const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.08, 8), brassMat);
      ankle.position.set(fx, 0.088, fz);
      tubGrp.add(foot, ankle);
    }
  }
  b.group.add(tubGrp);
  b.addCollider(6.88, 8.58, -6.08, -5.22, 0.0155, 0.72);

  // Toilet vanity & vintage sink vanity (seated on tile inlay y = 0.0155)
  b.group.add(
    b.models.spawnModel('toilet_vanity', {
      position: [8.42, 0.0155, -3.85],
      rotationY: -Math.PI / 2,
    })
  );
  b.addCollider(8.0, 8.86, -4.15, -3.55, 0.0155, 0.865);
  b.addBox(0.54, 0.84, 0.86, 5.98, 0.4355, -5.68, ceramicWhite, { collide: true });
  b.addBox(0.58, 0.04, 0.9, 5.99, 0.8755, -5.68, ceramicWhite);
  b.addBox(0.036, 0.14, 0.036, 5.82, 0.96, -5.68, chromeMat);
  b.addBox(0.11, 0.02, 0.026, 5.86, 1.03, -5.68, chromeMat);
  // Bathroom mirror flushed cleanly against wall at x = 5.71 (backing center x = 5.73)
  b.addBox(0.04, 0.78, 0.64, 5.73, 1.48, -5.68, chromeMat);
  b.addBox(0.008, 0.7, 0.56, 5.752, 1.48, -5.68, mirrorGlassMat, { castShadow: false });
  // Bath mat raised cleanly above tile inlay (0.0155) at y = 0.022
  const bathMat = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.012, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x6c5a8a, roughness: 0.95 })
  );
  bathMat.position.set(7.55, 0.022, -4.85);
  bathMat.receiveShadow = true;
  b.group.add(bathMat);
  // Real chrome towel bar mounted flush to East bathroom wall (x = 8.89) holding draped purple towel
  const towelBarGrp = new THREE.Group();
  for (const rz of [-4.94, -4.36]) {
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12), chromeMat);
    rosette.rotation.z = Math.PI / 2;
    rosette.position.set(8.882, 1.56, rz);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 8), chromeMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(8.845, 1.56, rz);
    towelBarGrp.add(rosette, arm);
  }
  const towelRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.64, 12), chromeMat);
  towelRod.rotation.x = Math.PI / 2;
  towelRod.position.set(8.805, 1.56, -4.65);
  const towelFab = makeFabricMat(0x7d63a8, 0xd8c8f0, 0.92);
  const towelFold = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 12), towelFab);
  towelFold.rotation.x = Math.PI / 2;
  towelFold.position.set(8.805, 1.56, -4.65);
  const towelFront = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.54, 0.36), towelFab);
  towelFront.position.set(8.786, 1.29, -4.65);
  towelFront.castShadow = true;
  const towelBack = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.48, 0.35), towelFab);
  towelBack.position.set(8.826, 1.32, -4.65);
  const towelHem = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.04, 0.362),
    makeFabricMat(0xdfd4ea, 0xffffff, 0.88)
  );
  towelHem.position.set(8.786, 1.07, -4.65);
  towelBarGrp.add(towelRod, towelFold, towelFront, towelBack, towelHem);
  b.group.add(towelBarGrp);

  // ── BALANCED WARM 90s SITCOM LIGHTING ──
  const hemi = new THREE.HemisphereLight(0xffe9cc, 0x5c4a6b, 1.05);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xffdfb0, 1.85);
  key.position.set(-4.5, 9.5, -13.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 11;
  key.shadow.camera.bottom = -11;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key);

  // Bay window & French balcony RectAreaLights pouring soft golden daylight indoors
  const bayLight = b.addRectLight(-3.3, 1.65, -6.7, 3.0, 2.0, 0xffe4b8, 5.2, [-2.5, 0.8, 1.0]);
  const frenchLight = b.addRectLight(0.0, 1.6, -6.35, 2.5, 2.0, 0xffdca8, 4.6, [0.4, 0.8, 2.0]);
  const kitchenFill = b.addRectLight(5.6, 2.9, 1.2, 4.2, 2.2, 0xfff0d4, 3.2, [5.6, 0, 1.2]);

  // 8 practical PointLights guaranteeing zero dark corners
  const lampLiving = b.addPointLight(-0.85, 1.65, 0.25, 0xffcf8f, 6.2, 11);
  const lampHall = b.addPointLight(-8.35, 2.68, 4.2, 0xffe0b2, 5.6, 10);
  const lampKitchen = b.addPointLight(5.6, 2.55, 0.7, 0xfff2db, 6.8, 12);
  const lampDining = b.addPointLight(4.0, 2.02, 3.4, 0xffcc80, 6.4, 11);
  const lampBalcony = b.addPointLight(0.15, 2.38, -8.0, 0xffd18c, 5.8, 10);
  const lampRachel = b.addPointLight(-8.4, 2.25, -3.5, 0xffdfb2, 5.5, 10);
  const lampMonica = b.addPointLight(3.9, 2.35, -4.6, 0xffe0c4, 5.5, 10);
  const lampBath = b.addPointLight(7.2, 2.45, -4.6, 0xf2f7ff, 5.8, 10);

  // Volumetric golden sunbeams streaming through the bay window + floating dust motes
  b.addVolumetricShaft(-3.3, 1.72, -4.35, 3.0, 5.4, Math.PI * 0.34, 0.08, -0.06, 0xffe2a8, 0.08);
  b.addVolumetricShaft(0.0, 1.68, -4.15, 2.5, 5.0, Math.PI * 0.35, 0.05, 0.02, 0xffdba0, 0.065);
  b.addDustMotes(-2.6, 1.65, -2.5, 5.8, 2.4, 6.5, 115, 0xffebc7);

  // ── ZONES (most specific first for crisp HUD readouts) ──
  b.addZone('NYC Balcony', -2.5, 2.8, -9.2, -6.5);
  b.addZone('4th Floor Hallway', -10.2, -6.5, 1.5, 6.8);
  b.addZone("Rachel's Bedroom", -10.2, -6.5, -6.5, 1.5);
  b.addZone("Monica's Bedroom", 2.2, 5.6, -6.5, -2.6);
  b.addZone('Bathroom', 5.6, 9.0, -6.5, -2.6);
  b.addZone('Turquoise Kitchen', 4.0, 9.0, -2.6, 2.2);
  b.addZone('Dining Area', 2.2, 9.0, 2.2, 6.8);
  b.addZone('Purple Living Room', -6.5, 2.2, -6.5, 6.8);

  // ── TOUR KEYFRAMES ──
  b.tourKeyframes.push(
    { position: { x: -1.8, y: 1.65, z: 5.6 }, lookAt: { x: -2.2, y: 1.35, z: -2.0 }, duration: 5.0, label: 'Monica & Rachel’s Living Room' },
    { position: { x: -0.2, y: 1.65, z: 3.4 }, lookAt: { x: 5.8, y: 1.25, z: 0.7 }, duration: 4.5, label: 'Turquoise Kitchen & Pot Rack' },
    { position: { x: -2.6, y: 1.65, z: -3.2 }, lookAt: { x: 0.15, y: 1.3, z: -8.6 }, duration: 4.5, label: 'Greenwich Village Balcony' },
    { position: { x: -4.2, y: 1.62, z: 4.25 }, lookAt: { x: -6.5, y: 1.48, z: 4.25 }, duration: 3.8, label: 'Iconic Purple Door #20' },
    { position: { x: -8.2, y: 1.62, z: 3.2 }, lookAt: { x: -8.35, y: 1.45, z: 6.6 }, duration: 3.8, label: 'Hallway & Joey/Chandler #19' }
  );

  // ── MOOD CONTROLLER ──
  const applyMood = (mood: LightingMood) => {
    const tex = getSkylineTexture('nyc', mood);
    skyMat.map = tex;
    skyMat.emissiveMap = tex;
    skyMat.emissiveIntensity = mood === 'day' ? 0.65 : mood === 'golden' ? 0.85 : 0.95;
    skyMat.needsUpdate = true;

    if (mood === 'day') {
      hemi.color.setHex(0xfff5e4);
      hemi.groundColor.setHex(0x6b5a78);
      hemi.intensity = 1.15;
      key.color.setHex(0xfff2dc);
      key.intensity = 2.05;
      bayLight.color.setHex(0xfff0d6);
      bayLight.intensity = 5.5;
      frenchLight.color.setHex(0xfff0d6);
      frenchLight.intensity = 4.9;
      kitchenFill.intensity = 3.4;
      lampLiving.intensity = 4.2;
      lampHall.intensity = 4.6;
      lampKitchen.intensity = 5.2;
      lampDining.intensity = 4.8;
      lampBalcony.intensity = 2.8;
      lampRachel.intensity = 4.2;
      lampMonica.intensity = 4.2;
      lampBath.intensity = 5.0;
      fairyMat.emissiveIntensity = 1.2;
      for (const s of b.windowShafts) {
        (s.material as THREE.MeshBasicMaterial).opacity = 0.068;
      }
    } else if (mood === 'golden') {
      hemi.color.setHex(0xffd39b);
      hemi.groundColor.setHex(0x523b5e);
      hemi.intensity = 0.98;
      key.color.setHex(0xffb466);
      key.intensity = 2.25;
      bayLight.color.setHex(0xffc982);
      bayLight.intensity = 6.2;
      frenchLight.color.setHex(0xffc070);
      frenchLight.intensity = 5.4;
      kitchenFill.intensity = 3.0;
      lampLiving.intensity = 6.8;
      lampHall.intensity = 5.6;
      lampKitchen.intensity = 6.4;
      lampDining.intensity = 6.4;
      lampBalcony.intensity = 5.6;
      lampRachel.intensity = 5.5;
      lampMonica.intensity = 5.5;
      lampBath.intensity = 5.6;
      fairyMat.emissiveIntensity = 2.3;
      for (const s of b.windowShafts) {
        (s.material as THREE.MeshBasicMaterial).opacity = 0.115;
      }
    } else {
      hemi.color.setHex(0x5a73a8);
      hemi.groundColor.setHex(0x3b2c44);
      hemi.intensity = 0.62;
      key.color.setHex(0x7ca6ff);
      key.intensity = 0.85;
      bayLight.color.setHex(0x5c84cc);
      bayLight.intensity = 1.8;
      frenchLight.color.setHex(0x5c84cc);
      frenchLight.intensity = 1.5;
      kitchenFill.intensity = 2.8;
      lampLiving.intensity = 8.4;
      lampHall.intensity = 6.6;
      lampKitchen.intensity = 7.4;
      lampDining.intensity = 7.8;
      lampBalcony.intensity = 7.4;
      lampRachel.intensity = 6.8;
      lampMonica.intensity = 6.6;
      lampBath.intensity = 6.2;
      fairyMat.emissiveIntensity = 2.9;
      for (const s of b.windowShafts) {
        (s.material as THREE.MeshBasicMaterial).opacity = 0.015;
      }
    }
  };
  applyMood(ctx.initialMood);

  // Add balcony railings to minimap outline cleanly
  b.mapWalls.push(
    { x1: -2.45, z1: -9.12, x2: 2.75, z2: -9.12, color: '#94a3b8', floor: 0 },
    { x1: -2.45, z1: -7.18, x2: -2.45, z2: -9.12, color: '#94a3b8', floor: 0 },
    { x1: 2.75, z1: -6.5, x2: 2.75, z2: -9.12, color: '#94a3b8', floor: 0 }
  );

  return {
    id: 'friends',
    title: "Monica & Rachel's Apt #20",
    showBadge: 'FRIENDS · GREENWICH VILLAGE',
    accent: '#a855f7',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -10.5, maxX: 9.5, minZ: -9.5, maxZ: 7.5 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 0.92,
      saturation: 1.12,
      contrast: 1.04,
      tint: [1.03, 0.99, 1.01],
      vignette: 0.22,
      bloomStrength: 0.14,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0xdce6f2, golden: 0xf2c89b, night: 0x161a2b },
    fogDensity: 0.0085,
    backgroundColor: { day: 0x9ec3ea, golden: 0xd99b6a, night: 0x0d1221 },
    envIntensity: { day: 0.95, golden: 0.88, night: 0.68 },
    applyMood,
    update(dt, elapsed, mood) {
      b.updateCommon(dt, elapsed);

      // Gentle Easter egg beacon bob & spin
      peepBeacon.position.y = 1.84 + Math.sin(elapsed * 2.4) * 0.04;
      peepBeacon.rotation.y = elapsed * 1.4;
      jouetsBeacon.position.y = 1.06 + Math.sin(elapsed * 2.2 + 1.2) * 0.04;
      jouetsBeacon.rotation.y = elapsed * 1.3;
      coffeeBeacon.position.y = 0.78 + Math.sin(elapsed * 2.6 + 2.4) * 0.035;
      coffeeBeacon.rotation.y = elapsed * 1.5;
      closetBeacon.position.y = 1.24 + Math.sin(elapsed * 2.3 + 3.6) * 0.04;
      closetBeacon.rotation.y = elapsed * 1.4;

      // Subtle Monica closet rattle animation when clicked
      if (closetShake > 0) {
        closetShake = Math.max(0, closetShake - dt);
        clDoor.position.x = Math.sin(elapsed * 55) * 0.018 * (closetShake / 0.55);
      } else {
        clDoor.position.x = 0;
      }

      // Gentle rubber ducky bob on shimmering bathwater (base y = 0.615)
      duckGrp.position.y = 0.615 + Math.sin(elapsed * 1.9) * 0.004;
      duckGrp.rotation.z = Math.sin(elapsed * 1.3) * 0.03;

      // Warm fairy bulb shimmer on the NYC balcony
      const baseGlow = mood === 'night' ? 2.8 : mood === 'golden' ? 2.2 : 1.1;
      for (let i = 0; i < fairyBulbs.length; i++) {
        fairyBulbs[i].scale.setScalar(0.95 + Math.sin(elapsed * 2.6 + i * 0.9) * 0.06);
      }
      fairyMat.emissiveIntensity = baseGlow + Math.sin(elapsed * 1.8) * 0.16;

      // Espresso machine animated steam puffs when brewing
      if (steamTimer > 0) {
        steamTimer = Math.max(0, steamTimer - dt);
        const fade = Math.min(1, steamTimer / 0.8);
        for (let i = 0; i < steamMeshes.length; i++) {
          const s = steamMeshes[i];
          const phase = (elapsed * 1.6 + i * 0.25) % 1;
          s.position.y = 1.08 + phase * 0.55;
          s.scale.setScalar(0.6 + phase * 1.3);
          (s.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.42 * fade;
        }
      } else {
        for (const s of steamMeshes) {
          (s.material as THREE.MeshBasicMaterial).opacity = 0;
        }
      }
    },
  };
}
