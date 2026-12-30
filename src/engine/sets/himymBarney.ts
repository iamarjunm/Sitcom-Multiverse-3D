import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeEmissiveMat,
  makeFabricMat,
  makeGlassMat,
  makeMarbleMat,
  makeMetalMat,
  makePlasterMat,
  makeTileMat,
  makeWoodMat,
} from '@/engine/core/materials';
import { createSignTexture, getSkylineTexture } from '@/engine/core/pbrTextures';

const BARNEY_PLAYS: Array<{ title: string; line: string }> = [
  {
    title: 'The Playbook — Page 12',
    line: '“The Scuba Diver”: Flee a fake underwater expedition in full wetsuit for instant mystery.',
  },
  {
    title: 'The Playbook — Page 37',
    line: '“The Lorenzo von Matterhorn”: Invent a billionaire daredevil backed by 6 fake Wikipedia articles.',
  },
  {
    title: 'The Playbook — Page 64',
    line: '“The Ted Mosby”: Look tragically earnest and accidentally mention getting left at the altar.',
  },
  {
    title: 'The Playbook — Page 88',
    line: '“The He’s Not Coming”: Wait calmly in a bespoke tuxedo on the observation deck until destiny knocks.',
  },
  {
    title: 'The Bro Code — Article 1',
    line: '“Bros before... well, you already know the rest.”',
  },
  {
    title: 'The Bro Code — Article 22',
    line: '“There is no law that prohibits a woman from being a Bro.”',
  },
  {
    title: 'The Bro Code — Article 89',
    line: '“The mom of a Bro is always off-limits. Exception: see appendix (there is no appendix).”',
  },
  {
    title: 'The Bro Code — Article 114',
    line: '“A Bro shall always compliment a fellow Bro’s suit, cufflinks, and pocket square.”',
  },
];

interface PenthouseTheme {
  name: string;
  shortLabel: string;
  primary: number;
  secondary: number;
  hexPrimary: string;
  hexSecondary: string;
  roomTint: number;
  spotTint: number;
}

const PENTHOUSE_THEMES: PenthouseTheme[] = [
  {
    name: 'LEGENDARY SAPPHIRE',
    shortLabel: 'SAPPHIRE',
    primary: 0x3b82f6,
    secondary: 0x7ab8ff,
    hexPrimary: '#3b82f6',
    hexSecondary: '#93c5fd',
    roomTint: 0x8bb8ff,
    spotTint: 0xdbeafe,
  },
  {
    name: 'SUIT-UP GOLD',
    shortLabel: 'GOLD',
    primary: 0xeab308,
    secondary: 0xfde047,
    hexPrimary: '#eab308',
    hexSecondary: '#fde047',
    roomTint: 0xffd57a,
    spotTint: 0xfef3c7,
  },
  {
    name: 'ROMANCE CRIMSON',
    shortLabel: 'CRIMSON',
    primary: 0xe11d48,
    secondary: 0xfb7185,
    hexPrimary: '#e11d48',
    hexSecondary: '#fb7185',
    roomTint: 0xff8098,
    spotTint: 0xffe4e6,
  },
];

export function buildHimymBarneySet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const H = 4.2;

  // ═══════════════════════════════════════════════════════════════════════
  // SHARED ARCHITECTURAL MATERIALS (Anti-Glare Satin Marble & Matte Slats)
  // ═══════════════════════════════════════════════════════════════════════
  const marbleFloorMat = makeMarbleMat(true, 5, 4);
  marbleFloorMat.roughness = 0.34;
  marbleFloorMat.metalness = 0.04;
  marbleFloorMat.clearcoat = 0.28;
  marbleFloorMat.clearcoatRoughness = 0.38;

  // Matte-satin charcoal wood architectural walls — zero plank lines, zero glitter!
  const slatWallMat = makeWoodMat('dark', 1, 1, 0.72, 0.08);
  const slatRibMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e26,
    roughness: 0.74,
    metalness: 0.05,
  });
  const darkPlasterMat = makePlasterMat('#1e222c', 3, 2, 0.88);
  const ceilMat = makePlasterMat('#151923', 4, 3, 0.92);
  const slateFloorMat = makeTileMat('#282e36', '#14181f', 6, 6);
  slateFloorMat.roughness = 0.48;
  slateFloorMat.clearcoat = 0.14;
  slateFloorMat.clearcoatRoughness = 0.45;
  const slateWallMat = makeTileMat('#222831', '#14181f', 5, 3);
  slateWallMat.roughness = 0.56;
  slateWallMat.clearcoat = 0.1;

  const chromeMat = makeMetalMat(0xd0d7e2, 0.22, 0.9);
  const darkSteelMat = makeMetalMat(0x181c24, 0.42, 0.78);
  const brassMat = makeMetalMat(0xd9b155, 0.26, 0.88);
  const walnutMat = makeWoodMat('walnut', 1, 1, 0.62, 0.1);
  const mirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xa6bed8,
    metalness: 0.92,
    roughness: 0.08,
    clearcoat: 0.8,
    clearcoatRoughness: 0.08,
  });

  // Dynamic mood-themeable LED materials (restrained emissive so bloom stays razor-crisp!)
  const primaryLedMat = makeEmissiveMat(PENTHOUSE_THEMES[0].primary, 0.98);
  primaryLedMat.toneMapped = true;
  const secondaryLedMat = makeEmissiveMat(PENTHOUSE_THEMES[0].secondary, 0.88);
  secondaryLedMat.toneMapped = true;
  const warmWhiteLedMat = makeEmissiveMat(0xfff1d4, 0.95);
  warmWhiteLedMat.toneMapped = true;

  // Dynamic references for mood & theme updates
  let themeIdx = 0;
  let currentMood: LightingMood = ctx.initialMood;
  const skylineMats: THREE.MeshBasicMaterial[] = [];
  const themeAccentLights: THREE.PointLight[] = [];
  const eggBeacons: THREE.Mesh[] = [];
  const eggBeaconBaseY: number[] = [];
  const trackBeacon = (mesh: THREE.Mesh) => {
    eggBeacons.push(mesh);
    eggBeaconBaseY.push(mesh.position.y);
  };

  // Helper to mount crisp 3D vertical acoustic wood slats along accent walls
  const addVerticalSlats = (
    x: number,
    z: number,
    length: number,
    height: number,
    axis: 'x' | 'z',
    spacing = 0.14,
    baseY = 0
  ) => {
    const count = Math.floor(length / spacing);
    const geo =
      axis === 'x'
        ? new THREE.BoxGeometry(0.045, height, 0.04)
        : new THREE.BoxGeometry(0.04, height, 0.045);
    const inst = new THREE.InstancedMesh(geo, slatRibMat, Math.max(1, count));
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const off = -length / 2 + spacing * 0.5 + i * spacing;
      dummy.position.set(
        axis === 'x' ? x + off : x,
        baseY + height / 2,
        axis === 'z' ? z + off : z
      );
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    b.group.add(inst);
  };

  // ═══════════════════════════════════════════════════════════════════════
  // FLOORS, CEILINGS & PANORAMIC MANHATTAN SKYLINE BACKDROPS
  // ═══════════════════════════════════════════════════════════════════════
  // Main penthouse dark satin marble floor across Lounge, Suit Closet & Bedroom
  b.addFloor(17.2, 16.4, 2.1, 0, 0, marbleFloorMat, false);
  // West Spa Bath dark slate tiled floor
  b.addFloor(4.4, 8.8, -8.4, 0, -3.7, slateFloorMat, false);
  // SW Gallery dark satin marble floor connecting seamlessly
  b.addFloor(4.4, 7.8, -8.4, 0, 4.3, marbleFloorMat, false);

  // Soaring Penthouse Ceiling
  b.addCeiling(21.4, 16.4, 0, H, 0, ceilMat);

  // Stepped Coffered Recessed Ceiling Tray — Living Lounge
  b.addBox(10.6, 0.14, 12.6, 0, H - 0.17, -0.4, ceilMat, { castShadow: false });
  // Crisp sapphire/theme-synced LED cove strips recessed around tray perimeter
  b.addBox(10.66, 0.04, 0.06, 0, H - 0.11, -6.72, primaryLedMat, { castShadow: false });
  b.addBox(10.66, 0.04, 0.06, 0, H - 0.11, 5.92, primaryLedMat, { castShadow: false });
  b.addBox(0.06, 0.04, 12.68, -5.32, H - 0.11, -0.4, secondaryLedMat, { castShadow: false });
  b.addBox(0.06, 0.04, 12.68, 5.32, H - 0.11, -0.4, primaryLedMat, { castShadow: false });

  // Secondary subtle ceiling cove inside Entry Foyer
  b.addBox(5.2, 0.035, 0.05, 0, H - 0.06, 6.75, warmWhiteLedMat, { castShadow: false });

  // Panoramic Manhattan Skyline Backdrops (North, East-North & South-Bedroom views!)
  const initialSky = getSkylineTexture('nyc', ctx.initialMood);
  const addSkylinePlane = (
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const mat = new THREE.MeshBasicMaterial({ map: initialSky, fog: false });
    skylineMats.push(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    b.group.add(mesh);
  };
  addSkylinePlane(30, 12, 0, 3.2, -10.6, 0);
  addSkylinePlane(26, 12, 13.4, 3.2, 0, -Math.PI / 2);
  addSkylinePlane(18, 12, 7.6, 3.2, 10.6, Math.PI);

  // ═══════════════════════════════════════════════════════════════════════
  // OUTER PERIMETER WALLS (x: -10.5..10.5, z: -8.0..8.0, H = 4.2m)
  // ═══════════════════════════════════════════════════════════════════════
  // North wall: Spa Bath solid | Living Lounge panoramic glass | Suit Closet solid
  b.addWall(-10.5, -8.0, -6.2, -8.0, H, 0.28, slateWallMat, {
    addBaseboard: true,
    baseboardColor: 0x161a22,
  });
  b.addGlassPartition(-6.2, -8.0, 6.3, -8.0, H, {
    frameColor: 0x151922,
    glassTint: 0xa2c8ff,
    glassOpacity: 0.14,
    kneeWallHeight: 0.22,
    kneeWallMat: marbleFloorMat,
    mullionCount: 6,
  });
  b.addWall(6.3, -8.0, 10.5, -8.0, H, 0.28, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
  });

  // East wall: Solid dark backing behind Suit Closet rack & Bedroom headboard
  b.addWall(10.5, -8.0, 10.5, 8.0, H, 0.28, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
  });

  // South wall: SW Alcove solid | Elevator Foyer & Portals solid | Bedroom skyline glass!
  b.addWall(-10.5, 8.0, -6.2, 8.0, H, 0.28, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
  });
  b.addWall(-6.2, 8.0, 6.3, 8.0, H, 0.28, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
    crownColor: 0x1e232e,
  });
  addVerticalSlats(-4.85, 7.83, 2.2, H - 0.24, 'x', 0.15);
  addVerticalSlats(4.85, 7.83, 2.2, H - 0.24, 'x', 0.15);
  b.addGlassPartition(6.3, 8.0, 10.5, 8.0, H, {
    frameColor: 0x151922,
    glassTint: 0x9ec5ff,
    glassOpacity: 0.14,
    kneeWallHeight: 0.24,
    kneeWallMat: marbleFloorMat,
    mullionCount: 3,
  });

  // West wall: continuous architectural perimeter wall
  b.addWall(-10.5, -8.0, -10.5, 0.6, H, 0.28, slateWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
  });
  b.addWall(-10.5, 0.6, -10.5, 8.0, H, 0.28, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
    crownColor: 0x1e232e,
  });

  // ═══════════════════════════════════════════════════════════════════════
  // INTERIOR PARTITIONS & GENEROUS DOORWAYS
  // ═══════════════════════════════════════════════════════════════════════
  // West Living Lounge wall (x = -6.2, z: -8.0..0.6) — solid slat wall backing Trooper & Hoop!
  b.addWall(-6.2, -8.0, -6.2, 0.6, H, 0.24, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
    crownColor: 0x1e232e,
  });
  addVerticalSlats(-6.05, -5.5, 3.8, H - 0.24, 'z', 0.15);

  // Spa Bath South wall (z = 0.6, x: -10.5..-6.2) with generous 1.6m sliding glass doorway!
  const bathDoorInfo = b.addDoorwayWall(-10.5, 0.6, -6.2, 0.6, H, 0.22, darkPlasterMat, 0.56, 1.6, 2.38, {
    trimColor: 0x1e2430,
    addBaseboard: true,
    baseboardColor: 0x14171e,
  });
  b.addSwingingDoor({
    id: 'barney_spa_door',
    label: 'Mini Spa Bath Glass Door',
    x: bathDoorInfo.doorCenter.x,
    z: bathDoorInfo.doorCenter.z,
    width: 1.54,
    height: 2.34,
    color: 0x1c222d,
    glass: true,
    sliding: true,
    slideOffset: -1.32,
    startOpen: true,
  });

  // East Living Lounge ↔ Suit Closet Glass Partition (x = 6.3, z: -8.0..-0.3)
  // Wide 3.2m open walkthrough doorway at z: -5.8..-2.6 so all 10 suits glow right into lounge!
  b.addGlassPartition(6.3, -8.0, 6.3, -5.8, H, {
    frameColor: 0x171c26,
    glassTint: 0xd0e2ff,
    glassOpacity: 0.16,
    kneeWallHeight: 0.12,
    kneeWallMat: darkSteelMat,
    mullionCount: 2,
  });
  // Header above open Suit Closet portal (y = 2.88..4.2)
  b.addBox(0.24, 1.32, 3.2, 6.3, 3.54, -4.2, slatWallMat, { castShadow: true });
  b.addBox(0.28, 0.08, 3.26, 6.3, 2.86, -4.2, darkSteelMat);
  b.addBox(0.28, 0.04, 3.1, 6.3, 2.81, -4.2, warmWhiteLedMat, { castShadow: false });
  b.addFramedArt({
    key: 'barney_closet_sign',
    x: 6.14,
    y: 3.38,
    z: -4.2,
    w: 2.15,
    h: 0.44,
    resW: 512,
    resH: 112,
    rotationY: -Math.PI / 2,
    frameColor: 0x12161f,
    emissive: 0.28,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0c1018';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#eab308';
      c.lineWidth = 6;
      c.strokeRect(8, 8, cw - 16, ch - 16);
      c.fillStyle = '#fde68a';
      c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('SUIT CLOSET  ·  SUIT UP!', cw / 2, ch / 2);
    },
  });
  // South glass section + pillar housing the interactive "SUIT UP!" button
  b.addGlassPartition(6.3, -2.6, 6.3, -0.78, H, {
    frameColor: 0x171c26,
    glassTint: 0xd0e2ff,
    glassOpacity: 0.16,
    kneeWallHeight: 0.12,
    kneeWallMat: darkSteelMat,
    mullionCount: 2,
  });
  b.addBox(0.28, H, 0.48, 6.3, H / 2, -0.54, slatWallMat, { collide: true });

  // Solid divider wall separating Suit Closet & Crazy Bedroom (z = -0.3, x: 6.3..10.5)
  b.addWall(6.3, -0.3, 10.5, -0.3, H, 0.24, darkPlasterMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
  });

  // East Living Lounge ↔ Crazy Bedroom Partition (x = 6.3, z: -0.3..8.0)
  // Glass window teaser (z: -0.3..1.9) + WIDE 2.4m glowing open doorway (z: 1.9..4.3) + Vault wall (z: 4.3..8.0)
  b.addGlassPartition(6.3, -0.3, 6.3, 1.9, H, {
    frameColor: 0x171c26,
    glassTint: 0x9ec5ff,
    glassOpacity: 0.18,
    kneeWallHeight: 0.56,
    kneeWallMat: darkSteelMat,
    mullionCount: 2,
  });
  // Glowing open doorway header & trim into Barney's Crazy Bedroom (z: 1.9..4.3)
  b.addBox(0.26, 1.32, 2.4, 6.3, 3.54, 3.1, slatWallMat, { castShadow: true });
  b.addBox(0.3, 2.88, 0.12, 6.3, 1.44, 1.92, darkSteelMat);
  b.addBox(0.3, 2.88, 0.12, 6.3, 1.44, 4.28, darkSteelMat);
  b.addBox(0.32, 0.1, 2.52, 6.3, 2.86, 3.1, darkSteelMat);
  // Crisp LED doorway halo framing entrance from spawn sightline!
  b.addBox(0.05, 2.74, 0.04, 6.13, 1.37, 1.92, primaryLedMat, { castShadow: false });
  b.addBox(0.05, 2.74, 0.04, 6.13, 1.37, 4.28, primaryLedMat, { castShadow: false });
  b.addBox(0.05, 0.04, 2.42, 6.13, 2.78, 3.1, secondaryLedMat, { castShadow: false });
  b.addFramedArt({
    key: 'barney_bedroom_sign',
    x: 6.13,
    y: 3.36,
    z: 3.1,
    w: 2.25,
    h: 0.44,
    resW: 512,
    resH: 112,
    rotationY: -Math.PI / 2,
    frameColor: 0x12161f,
    emissive: 0.34,
    draw: (c, cw, ch) => {
      c.fillStyle = '#090e1c';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#6366f1';
      c.lineWidth = 6;
      c.strokeRect(8, 8, cw - 16, ch - 16);
      c.fillStyle = '#e0e7ff';
      c.font = 'bold 28px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText("BARNEY'S BEDROOM  →", cw / 2, ch / 2);
    },
  });
  // Solid West Bedroom Wall housing Mood Panel & Hidden Playbook Vault (x = 6.3, z: 4.3..8.0)
  b.addWall(6.3, 4.3, 6.3, 8.0, H, 0.24, slatWallMat, {
    addBaseboard: true,
    baseboardColor: 0x14171e,
    crownColor: 0x1e232e,
  });

  // ═══════════════════════════════════════════════════════════════════════
  // SOUTH FOYER: BRUSHED-CHROME ELEVATOR & RETURN PORTALS
  // ═══════════════════════════════════════════════════════════════════════
  // Twin brushed-chrome penthouse elevator doors right behind spawn (x = 0, z = 7.82)
  const elevGrp = new THREE.Group();
  elevGrp.position.set(0, 0, 7.8);
  elevGrp.rotation.y = Math.PI;
  const elevOuter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.72, 0.14), darkSteelMat);
  elevOuter.position.set(0, 1.36, 0);
  const elevDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.48, 0.08), chromeMat);
  elevDoorL.position.set(-0.47, 1.24, 0.05);
  const elevDoorR = elevDoorL.clone();
  elevDoorR.position.x = 0.47;
  const elevSeam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 2.48, 0.095), darkSteelMat);
  elevSeam.position.set(0, 1.24, 0.05);
  const elevHeaderTex = createSignTexture('barney_elev_hdr', 512, 96, (c, cw, ch) => {
    c.fillStyle = '#0c1018';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#60a5fa';
    c.lineWidth = 4;
    c.strokeRect(4, 4, cw - 8, ch - 8);
    c.fillStyle = '#facc15';
    c.font = 'bold 38px monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('PH  ·  FORTRESS EXPRESS', cw / 2, ch / 2);
  });
  const elevHeader = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.34),
    new THREE.MeshStandardMaterial({
      map: elevHeaderTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: elevHeaderTex,
      emissiveIntensity: 0.42,
      roughness: 0.25,
    })
  );
  elevHeader.position.set(0, 2.94, 0.08);
  const callPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.04), chromeMat);
  callPlate.position.set(1.22, 1.18, 0.05);
  const callBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 12), primaryLedMat);
  callBtn.rotation.x = Math.PI / 2;
  callBtn.position.set(1.22, 1.18, 0.075);
  elevGrp.add(elevOuter, elevDoorL, elevDoorR, elevSeam, elevHeader, callPlate, callBtn);
  b.group.add(elevGrp);

  b.addInteractable({
    id: 'barney_elevator_btn',
    label: 'Penthouse Private Elevator',
    actionHint: 'Ding!',
    object: callPlate,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.showToast('Private Elevator Locked', 'Use the HIMYM 3-Door Foyer or Stage 99 Exit doors beside the elevator.', 2.8);
    },
  });

  // Two Required Return Portals on South Wall
  b.addPortalDoor({
    id: 'barney_to_himym',
    target: 'himym',
    label: '← HIMYM 3-Door Foyer',
    x: -2.8,
    z: 7.75,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.38,
    doorColor: 0x262e3d,
    accentColor: 0xeab308,
    plaqueText: '← HIMYM 3-DOOR FOYER',
    plaqueSub: 'MACLAREN’S & APT 4C',
  });
  b.addPortalDoor({
    id: 'barney_to_hub',
    target: 'hub',
    label: 'EXIT · STAGE 99',
    x: 2.8,
    z: 7.75,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.38,
    doorColor: 0x1e2433,
    accentColor: 0x6366f1,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'SOUNDSTAGE HUB',
  });

  // ═══════════════════════════════════════════════════════════════════════
  // ZONE 1 — HIGH-TECH LIVING LOUNGE (x: -6.2..6.2, z: -7.8..7.6)
  // ═══════════════════════════════════════════════════════════════════════
  // Large Dark Matte Charcoal Area Rug — ELIMINATES floor specular whiteout under TV!
  const rugTex = createSignTexture('barney_penthouse_rug', 512, 512, (c, cw, ch) => {
    c.fillStyle = '#1b1f28';
    c.fillRect(0, 0, cw, ch);
    // Subtle charcoal woven crosshatch & sleek geometric border
    c.strokeStyle = 'rgba(255,255,255,0.035)';
    c.lineWidth = 2;
    for (let i = 0; i < cw; i += 8) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, ch);
      c.stroke();
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(cw, i);
      c.stroke();
    }
    c.strokeStyle = 'rgba(99,115,148,0.28)';
    c.lineWidth = 10;
    c.strokeRect(22, 22, cw - 44, ch - 44);
    c.strokeStyle = 'rgba(148,163,184,0.16)';
    c.lineWidth = 3;
    c.strokeRect(42, 42, cw - 84, ch - 84);
  });
  const rugMat = new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.97,
    metalness: 0.0,
  });
  const mainRug = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.018, 5.4), rugMat);
  mainRug.position.set(0, 0.009, -2.95);
  mainRug.receiveShadow = true;
  b.group.add(mainRug);

  // ── Massive 300-Inch Wall TV (x = 0, y = 2.2, z = -7.58, screen 5.8m × 2.5m) ──
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 1024;
  tvCanvas.height = 448;
  const tvCtx = tvCanvas.getContext('2d')!;
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  tvTex.anisotropy = 8;

  const tvSlides: Array<{ line1: string; line2: string; accent: string; bgA: string; bgB: string }> = [
    {
      line1: 'LEGEN—WAIT FOR IT—DARY!',
      line2: 'BARNEY STINSON  ·  FORTRESS OF BARNITUDE',
      accent: '#facc15',
      bgA: '#081226',
      bgB: '#162b56',
    },
    {
      line1: 'SUIT UP!',
      line2: 'ITALIAN WOOL  ·  SILK TIE  ·  100% AWESOME',
      accent: '#60a5fa',
      bgA: '#091020',
      bgB: '#1c2f59',
    },
    {
      line1: 'HIGH FIVE!',
      line2: 'REQUESTING UP-TOP  ·  SELF-FIVE AUTHORIZED',
      accent: '#38bdf8',
      bgA: '#081524',
      bgB: '#0f3c63',
    },
    {
      line1: 'BRO CODE #1',
      line2: 'EST. 1776  ·  APPROVED BY BARNABUS STINSON',
      accent: '#fb923c',
      bgA: '#170f1d',
      bgB: '#331e3b',
    },
  ];
  let tvSlideIdx = 0;

  const drawTvSlide = () => {
    const s = tvSlides[tvSlideIdx % tvSlides.length];
    const grad = tvCtx.createLinearGradient(0, 0, tvCanvas.width, tvCanvas.height);
    grad.addColorStop(0, s.bgA);
    grad.addColorStop(0.5, s.bgB);
    grad.addColorStop(1, s.bgA);
    tvCtx.fillStyle = grad;
    tvCtx.fillRect(0, 0, tvCanvas.width, tvCanvas.height);

    // Crisp horizontal subtle scanline sheen
    tvCtx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < tvCanvas.height; y += 6) {
      tvCtx.fillRect(0, y, tvCanvas.width, 2);
    }

    const aura = tvCtx.createRadialGradient(512, 210, 30, 512, 210, 410);
    aura.addColorStop(0, 'rgba(96,165,250,0.22)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    tvCtx.fillStyle = aura;
    tvCtx.fillRect(0, 0, tvCanvas.width, tvCanvas.height);

    tvCtx.strokeStyle = s.accent;
    tvCtx.lineWidth = 8;
    tvCtx.strokeRect(20, 20, tvCanvas.width - 40, tvCanvas.height - 40);

    tvCtx.fillStyle = s.accent;
    tvCtx.font = 'bold 62px "Segoe UI", Arial, sans-serif';
    tvCtx.textAlign = 'center';
    tvCtx.textBaseline = 'middle';
    tvCtx.fillText(s.line1, 512, 198);

    tvCtx.fillStyle = '#e2e8f0';
    tvCtx.font = '600 26px monospace';
    tvCtx.fillText(s.line2, 512, 294);
    tvTex.needsUpdate = true;
  };
  drawTvSlide();

  // Brushed chrome vertical TV stanchions framing skyline behind the floating screen
  for (const tx of [-2.3, 2.3]) {
    b.addBox(0.14, H, 0.16, tx, H / 2, -7.76, chromeMat, { castShadow: false });
  }
  // Grounded low matte-charcoal media credenza + soundbar beneath TV
  b.addBox(5.4, 0.34, 0.48, 0, 0.17, -7.42, darkSteelMat, { collide: true });
  b.addBox(2.2, 0.09, 0.14, 0, 0.385, -7.32, new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.52 }));
  b.addBox(5.36, 0.025, 0.03, 0, 0.04, -7.17, primaryLedMat, { castShadow: false });

  const tvBezel = b.addBox(6.04, 2.74, 0.12, 0, 2.2, -7.58, new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.35, metalness: 0.55 }), { collide: false });
  const tvScreenMat = new THREE.MeshStandardMaterial({
    map: tvTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tvTex,
    emissiveIntensity: 0.88,
    roughness: 0.28,
    metalness: 0.04,
  });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.5), tvScreenMat);
  tvScreen.position.set(0, 2.2, -7.51);
  b.group.add(tvScreen);
  // Subtle bias light bars behind TV bezel (mood-synced!)
  b.addBox(5.8, 0.045, 0.04, 0, 3.6, -7.66, primaryLedMat, { castShadow: false });
  b.addBox(5.8, 0.045, 0.04, 0, 0.8, -7.66, primaryLedMat, { castShadow: false });

  b.addInteractable({
    id: 'barney_tv',
    label: '300-Inch Penthouse TV',
    actionHint: 'Switch Channel',
    object: tvBezel,
    maxDistance: 8.5,
    onInteract: (ic) => {
      ic.playSfx('click');
      tvSlideIdx = (tvSlideIdx + 1) % tvSlides.length;
      drawTvSlide();
      ic.showToast('300" Screen Updated', tvSlides[tvSlideIdx].line1, 2.2);
    },
  });

  // ── Life-Size Trooper Statue on Marble Plinth (x = -4.2, z = -5.4) ──
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.25, 32), marbleFloorMat);
  plinth.position.set(-4.2, 0.125, -5.4);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.02, 10, 36), primaryLedMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.set(-4.2, 0.025, -5.4);
  b.group.add(plinth, plinthRing);
  b.addCollider(-4.88, -3.52, -6.08, -4.72, 0, 2.35);

  const trooper = b.models.spawnModel('trooper_statue', {
    position: [-4.2, 0.25, -5.4],
    rotationY: 0.48,
    scale: 1.05,
  });
  b.group.add(trooper);

  // Adjacent Chrome Candy Bowl Stand — pole ends CLEANLY at bottom of bowl (y = 0.90), zero piercing!
  const cx = -3.26;
  const cz = -4.92;
  const candyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.04, 20), chromeMat);
  candyBase.position.set(cx, 0.02, cz);
  const candyPole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.86, 12), chromeMat);
  candyPole.position.set(cx, 0.47, cz); // 0.04 .. 0.90 exactly!
  const candyCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.028, 0.03, 16), chromeMat);
  candyCollar.position.set(cx, 0.895, cz); // Cradles bottom of bowl at y = 0.90
  const glassBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54),
    makeGlassMat(0xdff0ff, 0.52)
  );
  glassBowl.position.set(cx, 1.06, cz); // Bottom pole at 1.06 - 0.16 = 0.90!
  b.group.add(candyBase, candyPole, candyCollar, glassBowl);
  b.addCollider(cx - 0.2, cx + 0.2, cz - 0.2, cz + 0.2, 0, 1.15);

  const candyColors = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xa855f7, 0xf97316];
  for (let i = 0; i < 12; i++) {
    const ringR = i < 4 ? 0.036 : 0.078;
    const angle = i < 4 ? (i / 4) * Math.PI * 2 : ((i - 4) / 8) * Math.PI * 2 + 0.3;
    const cy = i < 4 ? 0.955 : 0.99;
    const candy = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 10, 8),
      new THREE.MeshStandardMaterial({
        color: candyColors[i % candyColors.length],
        roughness: 0.22,
        metalness: 0.38,
      })
    );
    candy.position.set(cx + Math.cos(angle) * ringR, cy, cz + Math.sin(angle) * ringR);
    b.group.add(candy);
  }

  trackBeacon(b.addEggBeacon(-4.2, 2.58, -5.4, 0x60a5fa));

  b.addInteractable({
    id: 'barney_trooper_egg',
    label: "Barney's Trooper Statue",
    actionHint: 'Inspect Statue',
    object: trooper,
    maxDistance: 4.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('himym_trooper', "Barney's Trooper Statue", 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_trooper_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'Life-Size Trooper Statue & Candy Bowl',
        quote: '“Have you ever seen a cooler thing to greet guests? Grab a lemon drop!”',
        description:
          'Standing guard inside the Fortress of Barnitude on a spotlighted black marble plinth, right beside its dedicated chrome candy bowl.',
        accent: '#6366f1',
      });
    },
  });

  // ── Sleek Black Leather L-Sectional & Glass Coffee Table ──
  b.group.add(
    b.models.spawnModel('tufted_sofa', {
      position: [0, 0, -0.78],
      rotationY: Math.PI,
      scale: 1.08,
      tint: 0x20242d,
      tintOnlyLight: true,
    }),
    b.models.spawnModel('tufted_sofa', {
      position: [-2.38, 0, -2.55],
      rotationY: Math.PI / 2,
      scale: 1.04,
      tint: 0x20242d,
      tintOnlyLight: true,
    })
  );
  b.addCollider(-1.28, 1.28, -1.32, -0.24, 0, 0.92);
  b.addCollider(-2.92, -1.84, -3.72, -1.38, 0, 0.92);

  // Tempered glass & chrome coffee table
  const glassTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.04, 1.16),
    makeGlassMat(0xcde4ff, 0.34)
  );
  glassTop.position.set(0, 0.43, -2.7);
  const tableFrame = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 1.08), chromeMat);
  tableFrame.position.set(0, 0.39, -2.7);
  b.group.add(glassTop, tableFrame);
  for (const [lx, lz] of [
    [-0.98, -3.16],
    [0.98, -3.16],
    [-0.98, -2.24],
    [0.98, -2.24],
  ]) {
    b.addBox(0.05, 0.38, 0.05, lx, 0.19, lz, chromeMat);
  }
  b.addCollider(-1.12, 1.12, -3.3, -2.1, 0, 0.52);

  // The Playbook & The Bro Code hardcover books on coffee table
  const playbookCoverTex = createSignTexture('barney_pb_cover', 256, 320, (c, cw, ch) => {
    c.fillStyle = '#4c1118';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#facc15';
    c.lineWidth = 10;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    c.fillStyle = '#fde68a';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('THE', cw / 2, 108);
    c.fillText('PLAYBOOK', cw / 2, 160);
    c.font = 'italic 20px Georgia, serif';
    c.fillText('B. Stinson', cw / 2, 240);
  });
  const broCodeCoverTex = createSignTexture('barney_bc_cover', 256, 320, (c, cw, ch) => {
    c.fillStyle = '#111827';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#eab308';
    c.lineWidth = 10;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    c.fillStyle = '#facc15';
    c.font = 'bold 36px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('THE', cw / 2, 108);
    c.fillText('BRO CODE', cw / 2, 160);
    c.font = 'italic 20px Georgia, serif';
    c.fillText('Est. 1776', cw / 2, 240);
  });
  const bookEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.85 });
  const playbookBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.056, 0.42),
    [bookEdgeMat, bookEdgeMat, new THREE.MeshStandardMaterial({ map: playbookCoverTex, roughness: 0.36 }), darkSteelMat, bookEdgeMat, bookEdgeMat]
  );
  playbookBook.position.set(-0.42, 0.478, -2.68);
  playbookBook.rotation.y = 0.22;
  const broCodeBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.06, 0.42),
    [bookEdgeMat, bookEdgeMat, new THREE.MeshStandardMaterial({ map: broCodeCoverTex, roughness: 0.36 }), darkSteelMat, bookEdgeMat, bookEdgeMat]
  );
  broCodeBook.position.set(0.42, 0.48, -2.74);
  broCodeBook.rotation.y = -0.18;
  b.group.add(playbookBook, broCodeBook);

  let playIdx = 0;
  b.addInteractable({
    id: 'barney_playbook_table',
    label: 'The Playbook & The Bro Code',
    actionHint: 'Flip Page',
    object: playbookBook,
    maxDistance: 4.0,
    onInteract: (ic) => {
      ic.playSfx('click');
      const entry = BARNEY_PLAYS[playIdx % BARNEY_PLAYS.length];
      playIdx += 1;
      ic.showToast(entry.title, entry.line, 3.8);
    },
  });

  // ── Playable Indoor Basketball Hoop on West Wall (x = -6.0, z = -1.6) ──
  const backboardTex = createSignTexture('barney_acrylic_bb', 512, 360, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.strokeStyle = 'rgba(255,255,255,0.92)';
    c.lineWidth = 14;
    c.strokeRect(12, 12, cw - 24, ch - 24);
    c.strokeStyle = '#ef4444';
    c.lineWidth = 10;
    c.strokeRect(cw * 0.33, ch * 0.48, cw * 0.34, ch * 0.38);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('STINSON ARENA', cw / 2, 54);
  });
  const bbGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.96, 1.38),
    makeGlassMat(0xd8ecff, 0.34)
  );
  bbGlass.position.set(-6.04, 2.22, -1.6);
  const bbDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.34, 0.92),
    new THREE.MeshBasicMaterial({ map: backboardTex, transparent: true, depthWrite: false })
  );
  bbDecal.position.set(-6.02, 2.22, -1.6);
  bbDecal.rotation.y = Math.PI / 2;
  b.group.add(bbGlass, bbDecal);

  const hoop = b.models.spawnModel('basketball_hoop', {
    position: [-5.96, 1.62, -1.6],
    rotationY: Math.PI / 2,
    scale: 1.24,
  });
  b.group.add(hoop);

  // Subtle floor shooting marker & basketball resting on chrome ring tee
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xe66a1e, roughness: 0.68, metalness: 0.04 });
  const teeRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 10, 20), chromeMat);
  teeRing.rotation.x = Math.PI / 2;
  teeRing.position.set(-3.92, 0.014, -1.6);
  const bball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), ballMat);
  bball.position.set(-3.92, 0.13, -1.6);
  bball.castShadow = true;
  // Classic black seam rings on basketball
  const seamMat = new THREE.MeshBasicMaterial({ color: 0x161616 });
  const seamA = new THREE.Mesh(new THREE.TorusGeometry(0.121, 0.004, 6, 24), seamMat);
  const seamB = seamA.clone();
  seamB.rotation.y = Math.PI / 2;
  bball.add(seamA, seamB);
  b.group.add(teeRing, bball);

  let shotTimer = -1;
  const triggerHoopsShot = (ic: Parameters<Parameters<typeof b.addInteractable>[0]['onInteract']>[0]) => {
    shotTimer = 0;
    ic.playSfx('swish');
    const score = ic.incrementMiniScore('Fortress Hoops', 2);
    ic.showToast('SWISH!! +2 PTS', `Nothing but net in the Fortress! Hoops Score: ${score}`, 2.5);
  };
  b.addInteractable({
    id: 'barney_hoop',
    label: 'Indoor Basketball Hoop',
    actionHint: 'Shoot Basketball',
    object: hoop,
    maxDistance: 5.5,
    onInteract: triggerHoopsShot,
  });
  b.addInteractable({
    id: 'barney_basketball',
    label: 'Leather Basketball',
    actionHint: 'Drain a Jumper',
    object: bball,
    maxDistance: 4.5,
    onInteract: triggerHoopsShot,
  });

  // ── Toggleable Red Laser Security Grid (z = 4.2 framing entrance walkway) ──
  const laserGridGrp = new THREE.Group();
  const laserBeamMat = makeEmissiveMat(0xff1e3c, 1.35);
  laserBeamMat.toneMapped = true;
  const laserBeams: THREE.Mesh[] = [];
  for (const px of [-2.35, 2.35]) {
    b.addBox(0.12, 2.48, 0.14, px, 1.24, 4.2, darkSteelMat, { collide: true });
    b.addBox(0.03, 2.38, 0.04, px > 0 ? px - 0.068 : px + 0.068, 1.24, 4.2, chromeMat, { castShadow: false });
  }
  for (const ly of [0.42, 0.86, 1.3, 1.74, 2.18]) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, 4.56, 8),
      laserBeamMat
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, ly, 4.2);
    laserGridGrp.add(beam);
    laserBeams.push(beam);
    // Emitter lens caps
    for (const px of [-2.28, 2.28]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), laserBeamMat);
      cap.position.set(px, ly, 4.2);
      laserGridGrp.add(cap);
    }
  }
  b.group.add(laserGridGrp);

  // Sleek Security Keypad Switch right on East pylon facing Spawn (+Z)
  let lasersArmed = true;
  let laserScale = 1;
  const keypadCanvas = document.createElement('canvas');
  keypadCanvas.width = 256;
  keypadCanvas.height = 160;
  const kpCtx = keypadCanvas.getContext('2d')!;
  const kpTex = new THREE.CanvasTexture(keypadCanvas);
  kpTex.colorSpace = THREE.SRGBColorSpace;
  const drawKeypad = () => {
    kpCtx.fillStyle = '#0c1018';
    kpCtx.fillRect(0, 0, 256, 160);
    kpCtx.strokeStyle = lasersArmed ? '#ef4444' : '#22c55e';
    kpCtx.lineWidth = 8;
    kpCtx.strokeRect(8, 8, 240, 144);
    kpCtx.fillStyle = lasersArmed ? '#ff6b7a' : '#4ade80';
    kpCtx.font = 'bold 30px monospace';
    kpCtx.textAlign = 'center';
    kpCtx.fillText(lasersArmed ? 'LASERS ARMED' : 'DISARMED', 128, 66);
    kpCtx.fillStyle = '#e2e8f0';
    kpCtx.font = '600 22px "Segoe UI", Arial, sans-serif';
    kpCtx.fillText(lasersArmed ? 'TAP TO DISARM' : 'TAP TO ARM', 128, 114);
    kpTex.needsUpdate = true;
  };
  drawKeypad();

  const kpHousing = b.addBox(0.32, 0.22, 0.06, 2.35, 1.32, 4.31, darkSteelMat, { castShadow: false });
  const kpScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.175),
    new THREE.MeshStandardMaterial({
      map: kpTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: kpTex,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  kpScreen.position.set(2.35, 1.32, 4.345);
  b.group.add(kpScreen);

  b.addInteractable({
    id: 'barney_laser_keypad',
    label: 'Laser Grid Keypad',
    actionHint: 'Arm / Disarm Lasers',
    object: kpHousing,
    maxDistance: 4.0,
    onInteract: (ic) => {
      lasersArmed = !lasersArmed;
      drawKeypad();
      ic.playSfx('spark');
      ic.showToast(
        lasersArmed ? 'LASER GRID ARMED' : 'LASER GRID DISARMED',
        lasersArmed
          ? 'Perimeter beams active — intruders will be politely judged.'
          : 'Walkway cleared — welcome to the Fortress of Barnitude!',
        2.6
      );
    },
  });

  // ── Chrome & Crystal Scotch Bar Cart (x = 4.2, z = -4.6) ──
  const cartGrp = new THREE.Group();
  cartGrp.position.set(4.2, 0, -4.6);
  const cartBot = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.035, 0.56), chromeMat);
  cartBot.position.y = 0.26;
  const cartTop = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.035, 0.56), makeGlassMat(0xe2f2ff, 0.48));
  cartTop.position.y = 0.84;
  for (const [lx, lz] of [
    [-0.43, -0.24],
    [0.43, -0.24],
    [-0.43, 0.24],
    [0.43, 0.24],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.86, 10), chromeMat);
    leg.position.set(lx, 0.43, lz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12), darkSteelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(lx, 0.035, lz);
    cartGrp.add(leg, wheel);
  }
  // Crystal decanter filled with amber Glen McKenna 30-Year
  const decanter = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.14),
    new THREE.MeshPhysicalMaterial({ color: 0xc96a08, roughness: 0.08, clearcoat: 1.0 })
  );
  decanter.position.set(-0.22, 0.968, 0);
  const stopper = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), makeGlassMat(0xffffff, 0.65));
  stopper.position.set(-0.22, 1.11, 0);
  // Ice bucket + rocks glasses
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.15, 16), chromeMat);
  bucket.position.set(-0.22, 0.352, 0.05);
  cartGrp.add(cartBot, cartTop, decanter, stopper, bucket);
  for (const [gx, gz] of [
    [0.14, -0.1],
    [0.29, -0.06],
    [0.18, 0.12],
    [0.33, 0.1],
  ]) {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.034, 0.085, 12),
      makeGlassMat(0xf1f5f9, 0.48)
    );
    glass.position.set(gx, 0.9, gz);
    cartGrp.add(glass);
  }
  b.group.add(cartGrp);
  b.addCollider(3.7, 4.7, -4.92, -4.28, 0, 1.15);

  b.addInteractable({
    id: 'barney_scotch_cart',
    label: 'Glen McKenna 30-Year Cart',
    actionHint: 'Pour a Dram',
    object: decanter,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('clink');
      ic.showToast('Glen McKenna 30-Year', 'Neat, served in crystal — no ice, only swagger.', 2.8);
    },
  });

  // Living Lounge accent plants & sculptural lamp
  b.group.add(
    b.models.spawnModel('potted_plant', { position: [5.4, 0, -7.1], scale: 1.25 }),
    b.models.spawnModel('potted_plant', { position: [-5.3, 0, 6.7], scale: 1.2 }),
    b.models.spawnModel('potted_plant', { position: [5.3, 0, 6.8], scale: 1.2 }),
    b.models.spawnModel('floor_lamp', { position: [3.2, 0, -1.0], scale: 1.05 })
  );

  // ═══════════════════════════════════════════════════════════════════════
  // ZONE 2 — BACKLIT WALK-IN SUIT CLOSET (x: 6.4..10.3, z: -7.6..-0.6)
  // ═══════════════════════════════════════════════════════════════════════
  // Warm walnut shelving backing + raised grounded shoe shelf
  b.addBox(0.08, 3.6, 6.8, 10.22, 1.8, -4.15, walnutMat, { castShadow: false });
  b.addBox(0.76, 0.28, 6.6, 9.8, 0.14, -4.15, darkSteelMat, { collide: true }); // Top at y = 0.28
  b.addBox(0.78, 0.08, 6.6, 9.8, 3.12, -4.15, darkSteelMat, { castShadow: false });
  // Backlit LED wash bar above rack + under shelf
  const closetLedMat = makeEmissiveMat(0xfff0cc, 1.0);
  closetLedMat.toneMapped = true;
  b.addBox(0.06, 0.04, 6.4, 9.52, 3.06, -4.15, closetLedMat, { castShadow: false });
  b.addBox(0.04, 0.03, 6.4, 9.42, 0.26, -4.15, primaryLedMat, { castShadow: false });

  // Chrome hanging rod (suitRod)
  const suitRod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 6.4, 12), chromeMat);
  suitRod.rotation.x = Math.PI / 2;
  suitRod.position.set(9.62, 2.38, -4.15);
  b.group.add(suitRod);

  // 10 Tailored Charcoal / Navy / Pinstripe Suits — crisp white shirt cuffs offset cleanly to front (-X)!
  const suitColors = [
    0x161b26, 0x263144, 0x111419, 0x2f2630, 0x182a4c,
    0x252830, 0x0f172a, 0x333a47, 0x1a1e28, 0x3b2029,
  ];
  const tieColors = [0xef4444, 0x3b82f6, 0xeab308, 0x94a3b8, 0x6366f1];
  const shirtWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.78 });
  const dressShoeMat = new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.24, metalness: 0.22 });

  for (let i = 0; i < 10; i++) {
    const sz = -6.72 + i * 0.56;
    const jacketMat = makeFabricMat(suitColors[i], 0x94a3b8, 0.68);
    // Tailored suit jacket (x: 9.35..9.89)
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.94, 0.22), jacketMat);
    jacket.position.set(9.62, 1.82, sz);
    jacket.castShadow = true;
    // Crisp white front shirt V & cuff peeking cleanly OFF front face (-X) — zero piercing!
    const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 0.095), shirtWhiteMat);
    shirtFront.position.set(9.338, 2.08, sz);
    const shirtCuff = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.14), shirtWhiteMat);
    shirtCuff.position.set(9.342, 1.38, sz);
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.26, 0.036),
      new THREE.MeshStandardMaterial({ color: tieColors[i % tieColors.length], roughness: 0.38 })
    );
    tie.position.set(9.322, 2.01, sz);
    // Real chrome hanger hook rising cleanly from shoulder up over suitRod (y = 2.38)!
    const hangerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8), chromeMat);
    hangerNeck.position.set(9.62, 2.345, sz);
    const hangerHook = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 12, Math.PI * 1.25), chromeMat);
    hangerHook.rotation.y = Math.PI / 2;
    hangerHook.rotation.z = -0.3;
    hangerHook.position.set(9.62, 2.392, sz);
    // Grounded pair of dress shoes resting cleanly ON shelf top (0.28 + 0.045 = 0.325)
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.1), dressShoeMat);
    shoeL.position.set(9.64, 0.325, sz - 0.075);
    const shoeR = shoeL.clone();
    shoeR.position.z = sz + 0.075;
    b.group.add(jacket, shirtFront, shirtCuff, tie, hangerNeck, hangerHook, shoeL, shoeR);
  }

  // Interactive "SUIT UP!" wall button mounted on glass pillar facing lounge (-X)
  let suitFlashTimer = 0;
  const suitBtnTex = createSignTexture('barney_suit_btn', 256, 128, (c, cw, ch) => {
    c.fillStyle = '#0c1018';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#eab308';
    c.lineWidth = 8;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#fde047';
    c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('SUIT UP!', cw / 2, ch * 0.44);
    c.fillStyle = '#93c5fd';
    c.font = '600 18px monospace';
    c.fillText('SPOTLIGHT BOOST', cw / 2, ch * 0.78);
  });
  const suitBtnBox = b.addBox(0.06, 0.2, 0.38, 6.12, 1.35, -0.54, darkSteelMat, { castShadow: false });
  const suitBtnFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.17),
    new THREE.MeshStandardMaterial({
      map: suitBtnTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: suitBtnTex,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  suitBtnFace.position.set(6.086, 1.35, -0.54);
  suitBtnFace.rotation.y = -Math.PI / 2;
  b.group.add(suitBtnFace);

  // Drama spotlight beam cones hidden until "SUIT UP!" triggers!
  const beamMatGold = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamMatBlue = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 2; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 3.6, 20, 1, true),
      i === 0 ? beamMatGold : beamMatBlue
    );
    cone.position.set(9.1, 2.2, i === 0 ? -5.3 : -2.9);
    b.group.add(cone);
  }

  const triggerSuitUp = (ic: Parameters<Parameters<typeof b.addInteractable>[0]['onInteract']>[0]) => {
    suitFlashTimer = 2.4;
    ic.playSfx('chime');
    ic.showToast('SUIT UP!', 'Italian wool, silk tie, flawless fit — you look LEGEN—wait for it—DARY!', 3.2);
  };
  b.addInteractable({
    id: 'barney_suit_up_btn',
    label: '"SUIT UP!" Closet Button',
    actionHint: 'Activate Spotlights',
    object: suitBtnBox,
    maxDistance: 4.0,
    onInteract: triggerSuitUp,
  });
  b.addInteractable({
    id: 'barney_suit_rack',
    label: 'Bespoke Walk-In Suit Rack',
    actionHint: 'SUIT UP!',
    object: suitRod,
    maxDistance: 4.4,
    onInteract: triggerSuitUp,
  });

  // ═══════════════════════════════════════════════════════════════════════
  // ZONE 3 — ENTERABLE CRAZY BARNEY'S BEDROOM (x: 6.4..10.3, z: 0.0..7.8)
  // ═══════════════════════════════════════════════════════════════════════
  // Plush dark bedroom rug under bed pedestal
  const bedRug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.016, 4.4), rugMat);
  bedRug.position.set(8.65, 0.008, 3.1);
  bedRug.receiveShadow = true;
  b.group.add(bedRug);

  // Mirrored Headboard Panel Wall (East wall x = 10.32 behind bed)
  const hbFrame = b.addBox(0.08, 2.46, 3.64, 10.31, 1.56, 3.1, darkSteelMat, { castShadow: false });
  hbFrame.receiveShadow = true;
  for (const hz of [1.92, 3.1, 4.28]) {
    const mirrorPane = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.24), mirrorMat);
    mirrorPane.position.set(10.26, 1.56, hz);
    mirrorPane.rotation.y = -Math.PI / 2;
    b.group.add(mirrorPane);
  }
  b.addBox(0.04, 0.04, 3.68, 10.26, 2.8, 3.1, primaryLedMat, { castShadow: false });
  b.addBox(0.04, 0.04, 3.68, 10.26, 0.34, 3.1, secondaryLedMat, { castShadow: false });

  // Overhead Mirrored Ceiling Accent Canopy above bed!
  b.addBox(2.74, 0.12, 3.18, 8.92, 3.86, 3.1, darkSteelMat, { castShadow: false });
  const ceilMirror = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.9), mirrorMat);
  ceilMirror.rotation.x = Math.PI / 2;
  ceilMirror.position.set(8.92, 3.79, 3.1);
  b.group.add(ceilMirror);
  b.addBox(2.76, 0.035, 0.04, 8.92, 3.8, 1.51, primaryLedMat, { castShadow: false });
  b.addBox(2.76, 0.035, 0.04, 8.92, 3.8, 4.69, primaryLedMat, { castShadow: false });
  b.addBox(0.04, 0.035, 3.2, 7.55, 3.8, 3.1, secondaryLedMat, { castShadow: false });

  // ── Motorized Tilt / Eject Bed on Sculpted Hydraulic Pedestal Platform ──
  const bedPedestal = b.addBox(2.38, 0.24, 2.08, 9.15, 0.12, 3.1, darkSteelMat, { collide: false });
  bedPedestal.receiveShadow = true;
  // Amber glowing underglow LED strip framing hydraulic base
  const bedUnderglowMat = makeEmissiveMat(0xf59e0b, 1.0);
  bedUnderglowMat.toneMapped = true;
  b.addBox(2.42, 0.035, 0.035, 9.15, 0.05, 2.05, bedUnderglowMat, { castShadow: false });
  b.addBox(2.42, 0.035, 0.035, 9.15, 0.05, 4.15, bedUnderglowMat, { castShadow: false });
  b.addBox(0.035, 0.035, 2.1, 7.95, 0.05, 3.1, bedUnderglowMat, { castShadow: false });

  // Twin telescoping hydraulic piston rods beneath headboard end
  const pistonL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.4, 12), chromeMat);
  pistonL.position.set(9.78, 0.2, 2.55);
  const pistonR = pistonL.clone();
  pistonR.position.z = 3.65;
  b.group.add(pistonL, pistonR);

  // Tilt pivot anchored at the foot (west) edge x = 8.12 — tilting +Z lifts headboard UP like an Escape Hatch ramp!
  const bedTiltPivot = new THREE.Group();
  bedTiltPivot.position.set(8.12, 0.26, 3.1);
  const bedSubframe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 1.72), darkSteelMat);
  bedSubframe.position.set(1.04, 0.03, 0);
  const bedModel = b.models.spawnModel('bed_frame', {
    position: [1.04, 0.06, 0],
    rotationY: -Math.PI / 2,
    tint: 0x313c54,
    tintOnlyLight: true,
  });
  bedTiltPivot.add(bedSubframe, bedModel);
  b.group.add(bedTiltPivot);
  b.addCollider(8.06, 10.22, 2.14, 4.06, 0, 1.15);

  let bedEjected = false;
  let bedTiltCurrent = 0;

  // ── BARNEY'S SECRET "HO-BE-GONE" GARBAGE CHUTE & DUMPSTER PRANK GAME! ──
  const chuteHatchMat = makeMetalMat(0x2d3544, 0.35, 0.85);
  const chuteBase = b.addBox(1.15, 0.14, 1.35, 7.25, 0.07, 3.1, chuteHatchMat, { collide: false });
  // Glowing red hazard border framing the trapdoor chute at foot of bed
  const chuteTrimMat = makeEmissiveMat(0xef4444, 1.35);
  b.addBox(1.22, 0.03, 0.04, 7.25, 0.15, 2.41, chuteTrimMat, { castShadow: false });
  b.addBox(1.22, 0.03, 0.04, 7.25, 0.15, 3.79, chuteTrimMat, { castShadow: false });
  // Metal chute slide sloping into a bright green NYC Alley Dumpster!
  const chuteSlide = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 1.6), makeMetalMat(0x94a3b8, 0.25, 0.92));
  chuteSlide.position.set(6.75, 0.28, 3.1);
  chuteSlide.rotation.z = 0.42;
  b.group.add(chuteSlide);
  // Green Alley Dumpster sitting right outside the chute landing pad
  const dumpMat = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.65, metalness: 0.28 });
  b.addBox(1.12, 0.82, 1.48, 5.75, 0.41, 3.1, dumpMat, { collide: true, name: 'barney_dumpster' });
  const dumpLid = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 1.5), makeMetalMat(0x111827, 0.5, 0.4));
  dumpLid.position.set(5.75, 0.86, 3.1);
  b.group.add(dumpLid);

  // Comedic tuxedo-pillow "Slide Dummy" that launches off the bed into the dumpster!
  const dummyGrp = new THREE.Group();
  dummyGrp.position.set(9.1, 0.72, 3.1);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.58), makeFabricMat(0x1e293b));
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), makeFabricMat(0xdc2626));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), makeFabricMat(0xf1e5d6));
  head.position.set(0.36, 0.02, 0);
  dummyGrp.add(torso, tie, head);
  dummyGrp.visible = false;
  b.group.add(dummyGrp);

  let chuteAnim = -1;
  const chuteBtn = b.addBox(0.24, 0.24, 0.24, 7.25, 0.92, 1.98, makeEmissiveMat(0xef4444, 1.5), { collide: true });
  b.addBox(0.08, 0.8, 0.08, 7.25, 0.4, 1.98, darkSteelMat);
  b.addInteractable({
    id: 'barney_garbage_chute',
    label: 'Ho-Be-Gone Garbage Chute',
    actionHint: 'Eject to Dumpster!',
    object: chuteBtn,
    maxDistance: 3.8,
    onInteract: (ic) => {
      bedEjected = true;
      chuteAnim = 0;
      dummyGrp.visible = true;
      const landings = ic.incrementMiniScore('Dumpster Landings', 1);
      ic.playSfx('metal_door');
      ic.collectEasterEgg('himym_garbage_chute', 'Barney’s Garbage Chute', 'How I Met Your Mother');
      ic.showToast(
        `DUMPSTER LANDING #${landings}!`,
        '“Legen— wait for it — straight into the alley garbage! Suit up!”',
        3.2
      );
      window.setTimeout(() => {
        bedEjected = false;
      }, 2400);
    },
  });
  void chuteBase;

  // High-Tech North Nightstand (x = 9.75, z = 1.56) — Alarm Clock, Glass Lamp & RED EJECT BUTTON!
  b.addBox(0.56, 0.56, 0.52, 9.75, 0.28, 1.56, walnutMat, { collide: true });
  b.addBox(0.58, 0.03, 0.54, 9.75, 0.575, 1.56, darkSteelMat);
  b.group.add(
    b.models.spawnModel('desk_lamp', {
      position: [9.84, 0.59, 1.38],
      rotationY: -Math.PI / 2,
      scale: 0.9,
    })
  );

  // Glowing "HIMYM: AWESOME" digital alarm clock
  const clockTex = createSignTexture('barney_alarm_clock', 256, 128, (c, cw, ch) => {
    c.fillStyle = '#070a12';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 6;
    c.strokeRect(6, 6, cw - 12, ch - 12);
    c.fillStyle = '#38bdf8';
    c.font = 'bold 48px monospace';
    c.textAlign = 'center';
    c.fillText('11:59', cw / 2, 62);
    c.fillStyle = '#facc15';
    c.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    c.fillText('HIMYM: AWESOME', cw / 2, 102);
  });
  const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.2), darkSteelMat);
  clockBody.position.set(9.72, 0.64, 1.62);
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.085),
    new THREE.MeshStandardMaterial({
      map: clockTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: clockTex,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    })
  );
  clockFace.position.set(9.664, 0.64, 1.62);
  clockFace.rotation.y = -Math.PI / 2;
  b.group.add(clockBody, clockFace);

  b.addInteractable({
    id: 'barney_alarm_clock',
    label: 'HIMYM: AWESOME Alarm Clock',
    actionHint: 'Snooze',
    object: clockBody,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.showToast('11:59 — AWESOME TIME', '“When I get sad, I stop being sad and be awesome instead. True story.”', 3.0);
    },
  });

  // Glowing Red Motorized Bed "EJECT / RELAX" Panic Button Console
  const ejectBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), chromeMat);
  ejectBase.position.set(9.58, 0.615, 1.72);
  const ejectBtnMat = makeEmissiveMat(0xef4444, 1.25);
  ejectBtnMat.toneMapped = true;
  const ejectBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.04, 18), ejectBtnMat);
  ejectBtn.position.set(9.58, 0.655, 1.72);
  b.group.add(ejectBase, ejectBtn);

  b.addInteractable({
    id: 'barney_bed_eject',
    label: 'Bed Control: EJECT / RELAX',
    actionHint: 'Toggle Tilt Bed',
    object: ejectBtn,
    maxDistance: 3.6,
    onInteract: (ic) => {
      bedEjected = !bedEjected;
      ic.playSfx('spark');
      ic.showToast(
        bedEjected ? 'EJECT SEQUENCE ENGAGED' : 'RELAX MODE RESTORED',
        bedEjected
          ? 'The Escape Hatch Bed Activated — Request Denied!'
          : 'Hydraulics lowering — returning to Legendary Sleep Mode.',
        3.2
      );
    },
  });

  // South Nightstand (x = 9.75, z = 4.64)
  b.addBox(0.56, 0.56, 0.52, 9.75, 0.28, 4.64, walnutMat, { collide: true });
  b.addBox(0.58, 0.03, 0.54, 9.75, 0.575, 4.64, darkSteelMat);
  b.group.add(
    b.models.spawnModel('desk_lamp', {
      position: [9.84, 0.59, 4.82],
      rotationY: -Math.PI / 2,
      scale: 0.9,
    })
  );
  const waterGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.1, 12), makeGlassMat(0xdcf0ff, 0.52));
  waterGlass.position.set(9.62, 0.64, 4.54);
  b.group.add(waterGlass);

  // Luxury bench at South panoramic skyline corner + leaning mirror + tall plant
  b.addBox(1.5, 0.44, 0.48, 8.35, 0.22, 6.9, makeFabricMat(0x222630, 0x64748b, 0.72), { collide: true });
  b.group.add(b.models.spawnModel('potted_plant', { position: [9.8, 0, 7.1], scale: 1.2 }));

  // ── Hidden Motorized Playbook Wall Vault (Bedroom West wall x = 6.44, z = 6.0) ──
  // Dark recessed vault casing holding glowing GOLDEN "THE PLAYBOOK — ORIGINAL EDITION"
  b.addBox(0.14, 1.18, 0.98, 6.5, 1.66, 6.0, darkSteelMat, { castShadow: false });
  const vaultInnerMat = new THREE.MeshStandardMaterial({ color: 0x18131a, roughness: 0.9 });
  b.addBox(0.04, 1.02, 0.82, 6.48, 1.66, 6.0, vaultInnerMat, { castShadow: false });
  const vaultLedMat = makeEmissiveMat(0xfde047, 0.92);
  vaultLedMat.toneMapped = true;
  b.addBox(0.03, 0.035, 0.76, 6.54, 2.13, 6.0, vaultLedMat, { castShadow: false });
  // Subtle golden beacon inside vault revealed when painting swings open
  const vaultBeacon = b.addEggBeacon(6.66, 1.94, 6.0, 0xfacc15);
  vaultBeacon.visible = false;
  const vaultBeaconBaseY = 1.94;
  // Brass display pedestal inside vault
  b.addBox(0.1, 0.03, 0.42, 6.52, 1.42, 6.0, brassMat);
  // Golden Playbook Original Edition inside safe vault!
  const goldBookTex = createSignTexture('barney_vault_pb_gold', 256, 320, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, '#92600e');
    g.addColorStop(0.5, '#facc15');
    g.addColorStop(1, '#a16207');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#3b1f05';
    c.lineWidth = 10;
    c.strokeRect(16, 16, cw - 32, ch - 32);
    c.fillStyle = '#291504';
    c.font = 'bold 30px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('THE', cw / 2, 102);
    c.fillText('PLAYBOOK', cw / 2, 148);
    c.font = 'bold 18px monospace';
    c.fillText('ORIGINAL ED.', cw / 2, 224);
  });
  const goldBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.4, 0.3),
    [new THREE.MeshStandardMaterial({ map: goldBookTex, metalness: 0.65, roughness: 0.25 }), darkSteelMat, brassMat, brassMat, brassMat, brassMat]
  );
  goldBook.position.set(6.525, 1.64, 6.0);
  goldBook.rotation.z = -0.14;
  b.group.add(goldBook);

  // Hinged framed art panel covering vault — anchored at North edge (z = 5.51), swings OUTWARD (+X) with rotationY > 0!
  const vaultDoorPivot = new THREE.Group();
  vaultDoorPivot.position.set(6.59, 1.66, 5.51);
  const vaultArtTex = createSignTexture('barney_vault_art', 384, 480, (c, cw, ch) => {
    c.fillStyle = '#090f1d';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#1e3a8a';
    c.fillRect(36, 46, 160, 320);
    c.fillStyle = '#eab308';
    c.beginPath();
    c.arc(238, 196, 86, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 6;
    c.strokeRect(18, 18, cw - 36, ch - 36);
    c.fillStyle = '#f8fafc';
    c.font = 'bold 30px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('SUIT UP', cw / 2, 424);
  });
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.18, 0.98), darkSteelMat);
  artFrame.position.set(0, 0, 0.49);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.06),
    new THREE.MeshStandardMaterial({ map: vaultArtTex, roughness: 0.42 })
  );
  artCanvas.position.set(0.025, 0, 0.49);
  artCanvas.rotation.y = Math.PI / 2;
  vaultDoorPivot.add(artFrame, artCanvas);
  b.group.add(vaultDoorPivot);

  let vaultOpen = false;
  let vaultAngle = 0;

  b.addInteractable({
    id: 'barney_vault_door',
    label: 'Hinged "SUIT UP" Painting',
    actionHint: 'Open / Close Vault',
    object: artFrame,
    maxDistance: 3.8,
    onInteract: (ic) => {
      vaultOpen = !vaultOpen;
      ic.playSfx('metal_door');
      ic.showToast(
        vaultOpen ? 'SECRET VAULT REVEALED' : 'Vault Concealed',
        vaultOpen ? 'Inside sits the Original Golden Edition of The Playbook!' : 'Painting latched shut — secret safe secured.',
        2.8
      );
    },
  });

  b.addInteractable({
    id: 'barney_vault_playbook',
    label: 'The Playbook — Original Edition',
    actionHint: 'Inspect Golden Edition',
    object: goldBook,
    maxDistance: 3.8,
    onInteract: (ic) => {
      if (!vaultOpen) {
        vaultOpen = true;
      }
      ic.playSfx('chime');
      ic.collectEasterEgg('himym_vault_playbook', 'The Playbook (Original Edition)', 'How I Met Your Mother');
      ic.openInspect({
        id: 'himym_vault_playbook_card',
        showTitle: 'HOW I MET YOUR MOTHER',
        title: 'The Playbook — Original Golden Edition',
        quote: '“It’s a collection of the finest plays ever run — and one final play called The Robin.”',
        description:
          'Locked behind a motorized abstract canvas in Barney’s bedroom wall vault. Leather-bound in gilded gold leaf — handle with legendary respect.',
        accent: '#eab308',
      });
    },
  });

  // ── Interactive Penthouse LED Mood Control Panel (x = 6.46, z = 4.86) ──
  const moodPanelCanvas = document.createElement('canvas');
  moodPanelCanvas.width = 256;
  moodPanelCanvas.height = 320;
  const mpCtx = moodPanelCanvas.getContext('2d')!;
  const mpTex = new THREE.CanvasTexture(moodPanelCanvas);
  mpTex.colorSpace = THREE.SRGBColorSpace;
  const drawMoodPanel = () => {
    const t = PENTHOUSE_THEMES[themeIdx];
    mpCtx.fillStyle = '#0a0e18';
    mpCtx.fillRect(0, 0, 256, 320);
    mpCtx.strokeStyle = t.hexPrimary;
    mpCtx.lineWidth = 8;
    mpCtx.strokeRect(8, 8, 240, 304);
    mpCtx.fillStyle = '#e2e8f0';
    mpCtx.font = 'bold 20px monospace';
    mpCtx.textAlign = 'center';
    mpCtx.fillText('PENTHOUSE LED MOOD', 128, 48);
    PENTHOUSE_THEMES.forEach((opt, i) => {
      const y = 92 + i * 68;
      mpCtx.fillStyle = i === themeIdx ? opt.hexPrimary : '#161d2b';
      mpCtx.fillRect(28, y, 200, 50);
      mpCtx.fillStyle = i === themeIdx ? '#080b12' : '#94a3b8';
      mpCtx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
      mpCtx.fillText(opt.shortLabel, 128, y + 32);
    });
    mpTex.needsUpdate = true;
  };
  drawMoodPanel();

  const moodPanelHousing = b.addBox(0.05, 0.48, 0.38, 6.44, 1.42, 4.86, darkSteelMat, { castShadow: false });
  const moodPanelScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.42),
    new THREE.MeshStandardMaterial({
      map: mpTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: mpTex,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );
  moodPanelScreen.position.set(6.47, 1.42, 4.86);
  moodPanelScreen.rotation.y = Math.PI / 2;
  b.group.add(moodPanelScreen);

  const syncPenthouseTheme = () => {
    const t = PENTHOUSE_THEMES[themeIdx];
    primaryLedMat.color.setHex(t.primary);
    primaryLedMat.emissive.setHex(t.primary);
    secondaryLedMat.color.setHex(t.secondary);
    secondaryLedMat.emissive.setHex(t.secondary);
    for (const pl of themeAccentLights) {
      pl.color.setHex(t.roomTint);
    }
    drawMoodPanel();
  };

  b.addInteractable({
    id: 'barney_mood_panel',
    label: 'Penthouse LED Mood Control',
    actionHint: 'Cycle LED Theme',
    object: moodPanelHousing,
    maxDistance: 3.6,
    onInteract: (ic) => {
      themeIdx = (themeIdx + 1) % PENTHOUSE_THEMES.length;
      syncPenthouseTheme();
      ic.playSfx('click');
      ic.showToast('PENTHOUSE LED MOOD', `Active theme: ${PENTHOUSE_THEMES[themeIdx].name}`, 2.5);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // ZONE 4 — SLEEK WEST ALCOVE: MINI SPA BATH (x: -10.3..-6.4, z: -7.6..0.5)
  // ═══════════════════════════════════════════════════════════════════════
  // Frameless Glass Rain Shower (NW corner x: -10.35..-8.3, z: -7.8..-5.4)
  b.addBox(2.05, 0.08, 2.35, -9.32, 0.04, -6.62, new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.72 }));
  b.addGlassPartition(-8.3, -7.85, -8.3, -5.45, 2.35, {
    frameColor: 0x333b4a,
    glassTint: 0xdcf0ff,
    glassOpacity: 0.22,
    mullionCount: 2,
  });
  // Shower hardware (chrome ceiling rain arm + wall mixer)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), chromeMat);
  arm.position.set(-9.4, H - 0.55, -6.65);
  const rainHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20), chromeMat);
  rainHead.position.set(-9.4, H - 0.76, -6.65);
  const mixerBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.16), chromeMat);
  mixerBar.position.set(-10.32, 1.32, -6.65);
  b.group.add(arm, rainHead, mixerBar);
  // Subtle recessed backlit niche with amber spa bottles
  b.addBox(0.05, 0.34, 0.62, -10.33, 1.55, -7.25, warmWhiteLedMat, { castShadow: false });
  for (const bz of [-7.4, -7.25, -7.1]) {
    const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.17, 10), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.24 }));
    sb.position.set(-10.28, 1.47, bz);
    b.group.add(sb);
  }

  // Modern toilet_vanity backed cleanly against West wall facing East (+X)
  b.group.add(
    b.models.spawnModel('toilet_vanity', {
      position: [-9.86, 0, -3.55],
      rotationY: Math.PI / 2,
    })
  );
  b.addCollider(-10.3, -9.4, -3.95, -3.15, 0, 0.9);

  // Illuminated Floating Vanity Sink & Backlit Mirror along East bath wall (x = -6.68)
  b.addBox(0.56, 0.48, 2.25, -6.62, 0.54, -2.9, walnutMat, { collide: true });
  b.addBox(0.6, 0.055, 2.3, -6.62, 0.805, -2.9, makeMarbleMat(false, 2, 2));
  // Vessel sink + chrome gooseneck faucet
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.16 }));
  basin.position.set(-6.64, 0.89, -2.9);
  const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.28, 10), chromeMat);
  faucet.position.set(-6.4, 0.96, -2.9);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 10), chromeMat);
  spout.rotation.z = Math.PI / 2;
  spout.position.set(-6.47, 1.09, -2.9);
  b.group.add(basin, faucet, spout);
  // Crisp folded white towels stacked on vanity counter
  const towelMat = makeFabricMat(0xf8fafc, 0xffffff, 0.92);
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.36), towelMat);
    t.position.set(-6.62, 0.86 + i * 0.056, -3.72);
    b.group.add(t);
  }
  // Backlit Floating Mirror
  const haloBack = b.addBox(0.03, 1.16, 1.98, -6.34, 1.72, -2.9, warmWhiteLedMat, { castShadow: false });
  haloBack.receiveShadow = false;
  const bathMirror = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.06), mirrorMat);
  bathMirror.position.set(-6.365, 1.72, -2.9);
  bathMirror.rotation.y = -Math.PI / 2;
  b.group.add(bathMirror);
  // Spa Bath plant
  b.group.add(b.models.spawnModel('potted_plant', { position: [-9.65, 0, -0.55], scale: 1.0 }));

  // ── SW Alcove / Trophy Gallery connecting Lounge → Spa Bath (x: -10.3..-6.4, z: 0.7..7.6) ──
  b.group.add(
    b.models.spawnModel('armchair', {
      position: [-8.6, 0, 5.2],
      rotationY: Math.PI * 0.65,
      tint: 0x2a3140,
      tintOnlyLight: true,
    }),
    b.models.spawnModel('floor_lamp', { position: [-9.6, 0, 6.2], scale: 1.02 })
  );
  b.addCollider(-9.05, -8.15, 4.75, 5.65, 0, 0.9);
  b.addFramedArt({
    key: 'barney_awesome_poster',
    x: -10.33,
    y: 2.05,
    z: 3.4,
    w: 1.35,
    h: 1.75,
    rotationY: Math.PI / 2,
    frameColor: 0x10141c,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0c1220';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#eab308';
      c.lineWidth = 10;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.fillStyle = '#fde047';
      c.font = 'bold 48px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('CHALLENGE', cw / 2, 145);
      c.fillText('ACCEPTED', cw / 2, 205);
      c.fillStyle = '#60a5fa';
      c.font = '600 26px monospace';
      c.fillText('TRUE STORY · EST. 2005', cw / 2, 290);
    },
  });

  // ═══════════════════════════════════════════════════════════════════════
  // LIGHTING — Balanced, Crisp, Glare-Free Luxury Penthouse Illumination
  // ═══════════════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xdce8ff, 0x2a2f3a, 1.05);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xfff0da, 1.15);
  key.position.set(5, 13, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 36;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key);

  // Subtle horizontal RectAreaLights (NEVER angled sharply down onto the marble floor!)
  const northSkyRect = b.addRectLight(0, 2.35, -7.72, 10.6, 2.6, 0x7cb0ff, 2.0, [0, 2.2, 2.0]);
  const tvRect = b.addRectLight(0, 2.2, -7.38, 5.2, 2.0, 0x6ea8ff, 1.4, [0, 2.2, 2.0]);
  const bedSkyRect = b.addRectLight(8.4, 2.2, 7.72, 3.6, 2.5, 0x8bb8ff, 2.2, [8.4, 1.9, 2.0]);

  // 9 Balanced Practical PointLights across every single zone
  const loungeCenterPt = b.addPointLight(0, 3.55, -1.8, 0x8bb8ff, 14, 14);
  const foyerPt = b.addPointLight(0, 3.4, 5.2, 0xd8e6ff, 13, 12);
  const trooperPt = b.addPointLight(-4.2, 3.5, -5.0, 0xf4f8ff, 17, 9);
  const hoopsPt = b.addPointLight(-4.4, 3.35, -1.5, 0xfff0d8, 12, 10);
  const closetPt = b.addPointLight(8.3, 3.1, -4.15, 0xfff1d2, 18, 10);
  const bedroomPt = b.addPointLight(8.5, 3.4, 3.1, 0x8bb8ff, 15, 11);
  const vaultPt = b.addPointLight(7.5, 2.55, 5.8, 0xffe2a8, 11, 8);
  const spaPt = b.addPointLight(-8.3, 3.45, -3.5, 0xf0f6ff, 16, 10);
  const galleryPt = b.addPointLight(-8.2, 3.35, 4.4, 0xffebd0, 12, 9);
  themeAccentLights.push(loungeCenterPt, bedroomPt);

  // Subtle ambient dust motes catching penthouse light
  b.addDustMotes(0, 2.2, -2.5, 9, 2.6, 8, 70, 0xd6e6ff);

  // ═══════════════════════════════════════════════════════════════════════
  // ZONES, 7 SWEEPING TOUR KEYFRAMES & MOOD
  // ═══════════════════════════════════════════════════════════════════════
  b.addZone('Elevator Foyer & Security Grid', -6.2, 6.2, 3.8, 8.2);
  b.addZone('Fortress Living Lounge', -6.2, 6.2, -8.2, 3.8);
  b.addZone('Backlit Walk-In Suit Closet', 6.3, 10.6, -8.2, -0.3);
  b.addZone("Barney's Crazy Bedroom", 6.3, 10.6, -0.3, 8.2);
  b.addZone('Penthouse Mini Spa Bath', -10.6, -6.3, -8.2, 0.6);
  b.addZone('Trophy Gallery & Alcove', -10.6, -6.3, 0.6, 8.2);

  b.tourKeyframes.push(
    { position: { x: 0, y: 1.85, z: 6.2 }, lookAt: { x: 0, y: 1.95, z: -7.2 }, duration: 4.6, label: 'Fortress of Barnitude — Entry Sightline' },
    { position: { x: -1.4, y: 1.7, z: -4.2 }, lookAt: { x: -4.2, y: 1.5, z: -5.4 }, duration: 4.2, label: 'Trooper Statue & Candy Bowl' },
    { position: { x: -2.0, y: 1.7, z: -1.6 }, lookAt: { x: -5.9, y: 2.0, z: -1.6 }, duration: 3.8, label: 'Indoor Basketball Hoop' },
    { position: { x: 3.2, y: 1.8, z: -4.15 }, lookAt: { x: 9.6, y: 1.75, z: -4.15 }, duration: 4.4, label: 'Backlit Walk-In Suit Closet' },
    { position: { x: 6.8, y: 1.75, z: 2.8 }, lookAt: { x: 9.6, y: 1.45, z: 3.1 }, duration: 4.6, label: "Barney's Interactive Bedroom" },
    { position: { x: 8.6, y: 1.7, z: 4.9 }, lookAt: { x: 6.5, y: 1.62, z: 5.95 }, duration: 4.2, label: 'Hidden Playbook Wall Vault' },
    { position: { x: -8.3, y: 1.75, z: 0.1 }, lookAt: { x: -8.6, y: 1.45, z: -5.6 }, duration: 4.2, label: 'Mini Spa Bath & Rain Shower' }
  );

  let baseClosetIntensity = 18;
  const applyMood = (mood: LightingMood) => {
    currentMood = mood;
    const sky = getSkylineTexture('nyc', mood);
    for (const sm of skylineMats) {
      sm.map = sky;
      sm.needsUpdate = true;
    }

    if (mood === 'day') {
      hemi.intensity = 1.24;
      hemi.color.setHex(0xedf4ff);
      key.intensity = 1.4;
      key.color.setHex(0xfff6e5);
      northSkyRect.color.setHex(0x9ecaff);
      northSkyRect.intensity = 2.6;
      bedSkyRect.color.setHex(0xa8d0ff);
      bedSkyRect.intensity = 2.6;
      tvRect.intensity = 1.2;
      foyerPt.intensity = 13;
      trooperPt.intensity = 16;
      hoopsPt.intensity = 12;
      spaPt.intensity = 15;
      galleryPt.intensity = 12;
      vaultPt.intensity = 10;
      loungeCenterPt.intensity = 13;
      bedroomPt.intensity = 14;
      baseClosetIntensity = 17;
      primaryLedMat.emissiveIntensity = 0.85;
      secondaryLedMat.emissiveIntensity = 0.78;
    } else if (mood === 'golden') {
      hemi.intensity = 1.08;
      hemi.color.setHex(0xffd2a6);
      key.intensity = 1.25;
      key.color.setHex(0xffc280);
      northSkyRect.color.setHex(0xff9a5c);
      northSkyRect.intensity = 2.2;
      bedSkyRect.color.setHex(0xffaa66);
      bedSkyRect.intensity = 2.3;
      tvRect.intensity = 1.4;
      foyerPt.intensity = 13.5;
      trooperPt.intensity = 17;
      hoopsPt.intensity = 13;
      spaPt.intensity = 16;
      galleryPt.intensity = 13;
      vaultPt.intensity = 11.5;
      loungeCenterPt.intensity = 14;
      bedroomPt.intensity = 15;
      baseClosetIntensity = 18;
      primaryLedMat.emissiveIntensity = 0.96;
      secondaryLedMat.emissiveIntensity = 0.86;
    } else {
      hemi.intensity = 0.88;
      hemi.color.setHex(0xb8ccff);
      key.intensity = 0.9;
      key.color.setHex(0x9ab8ff);
      northSkyRect.color.setHex(0x4b74d6);
      northSkyRect.intensity = 1.8;
      bedSkyRect.color.setHex(0x4f78d8);
      bedSkyRect.intensity = 1.9;
      tvRect.intensity = 1.6;
      foyerPt.intensity = 14;
      trooperPt.intensity = 19;
      hoopsPt.intensity = 13.5;
      spaPt.intensity = 17;
      galleryPt.intensity = 13;
      vaultPt.intensity = 12;
      loungeCenterPt.intensity = 15.5;
      bedroomPt.intensity = 16.5;
      baseClosetIntensity = 19.5;
      primaryLedMat.emissiveIntensity = 1.08;
      secondaryLedMat.emissiveIntensity = 0.96;
    }
  };
  applyMood(ctx.initialMood);

  let lastTvSwap = 0;

  return {
    id: 'himym_barney',
    title: "Barney's Fortress of Barnitude",
    showBadge: 'HOW I MET YOUR MOTHER · PENTHOUSE',
    accent: '#6366f1',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -10.8, maxX: 10.8, minZ: -8.3, maxZ: 8.3 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 1.04,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.0, 1.0, 1.02],
      vignette: 0.22,
      bloomStrength: 0.24,
      bloomThreshold: 0.92,
    },
    fogColor: { day: 0x1e2536, golden: 0x241d26, night: 0x090d1a },
    fogDensity: 0.0075,
    backgroundColor: { day: 0x172133, golden: 0x1c151d, night: 0x060914 },
    envIntensity: { day: 0.72, golden: 0.68, night: 0.62 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);

      // Gentle Easter egg beacon bob
      for (let i = 0; i < eggBeacons.length; i++) {
        eggBeacons[i].rotation.y = elapsed * 1.6 + i;
        eggBeacons[i].position.y = eggBeaconBaseY[i] + Math.sin(elapsed * 2.1 + i) * 0.05;
      }

      // Cycle 300" TV slides every 5.2s
      if (elapsed - lastTvSwap > 5.2) {
        lastTvSwap = elapsed;
        tvSlideIdx = (tvSlideIdx + 1) % tvSlides.length;
        drawTvSlide();
      }

      // Laser security grid smooth deploy / retract + crisp pulse
      const targetScale = lasersArmed ? 1 : 0;
      laserScale += (targetScale - laserScale) * Math.min(1, dt * 8.5);
      laserGridGrp.visible = laserScale > 0.02;
      for (const beam of laserBeams) {
        const thickness = Math.max(0.08, laserScale);
        beam.scale.set(thickness, 1, thickness);
      }
      laserBeamMat.emissiveIntensity = laserScale * (1.15 + Math.sin(elapsed * 6.5) * 0.16);

      // Indoor Basketball Arc Shot Animation
      if (shotTimer >= 0) {
        shotTimer += dt;
        const dur = 1.35;
        if (shotTimer <= dur) {
          const u = shotTimer / dur;
          if (u < 0.68) {
            const p = u / 0.68;
            // Clean parabolic arc from floor tee (-3.92, 0.13) straight into hoop rim (-5.65, 2.04)
            const x = -3.92 + (-5.65 - -3.92) * p;
            const y = 0.13 * (1 - p) + 2.04 * p + Math.sin(p * Math.PI) * 1.45;
            bball.position.set(x, y, -1.6);
            bball.rotation.z = p * Math.PI * 3.5;
          } else {
            const q = (u - 0.68) / 0.32;
            const drop = Math.min(1, q * 1.35);
            const bounce = q > 0.74 ? Math.sin(((q - 0.74) / 0.26) * Math.PI) * 0.38 : 0;
            const y = 2.04 * (1 - drop * drop) + 0.13 * (drop * drop) + bounce;
            bball.position.set(-5.65 + q * 0.42, Math.max(0.13, y), -1.6);
            bball.rotation.z += dt * 4.5;
          }
        } else {
          shotTimer = -1;
          bball.position.set(-3.92, 0.13, -1.6);
          bball.rotation.set(0, 0, 0);
        }
      }

      // Suit Closet "SUIT UP!" gold-and-sapphire spotlight pulse
      if (suitFlashTimer > 0) {
        suitFlashTimer = Math.max(0, suitFlashTimer - dt);
        const surge = Math.sin((suitFlashTimer / 2.4) * Math.PI);
        const flashTint = Math.sin(elapsed * 12) > 0 ? 0xfacc15 : 0x60a5fa;
        closetPt.color.setHex(flashTint);
        closetPt.intensity = baseClosetIntensity + surge * 26;
        closetLedMat.emissiveIntensity = 1.0 + surge * 0.8;
        beamMatGold.opacity = surge * 0.18;
        beamMatBlue.opacity = surge * 0.18;
      } else {
        closetPt.color.setHex(0xfff1d2);
        closetPt.intensity = baseClosetIntensity;
        closetLedMat.emissiveIntensity = currentMood === 'night' ? 1.1 : 0.95;
        beamMatGold.opacity = 0;
        beamMatBlue.opacity = 0;
      }

      // Motorized Tilt / Eject Bed Animation + telescoping hydraulic pistons!
      const tiltTarget = bedEjected ? 0.34 : 0;
      bedTiltCurrent += (tiltTarget - bedTiltCurrent) * Math.min(1, dt * 4.2);
      bedTiltPivot.rotation.z = bedTiltCurrent;
      const liftH = Math.sin(bedTiltCurrent) * 1.66;
      const pHeight = 0.24 + liftH;
      pistonL.scale.y = Math.max(0.5, pHeight / 0.4);
      pistonL.position.y = pHeight / 2;
      pistonR.scale.y = pistonL.scale.y;
      pistonR.position.y = pistonL.position.y;
      if (bedEjected) {
        bedUnderglowMat.color.setHex(0xef4444);
        bedUnderglowMat.emissive.setHex(0xef4444);
        bedUnderglowMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 9) * 0.3;
      } else {
        bedUnderglowMat.color.setHex(0xf59e0b);
        bedUnderglowMat.emissive.setHex(0xf59e0b);
        bedUnderglowMat.emissiveIntensity = 0.85;
      }

      // Barney's Garbage Chute Dummy Launch Animation into Alley Dumpster!
      if (chuteAnim >= 0) {
        chuteAnim += dt;
        const dur = 1.4;
        if (chuteAnim <= dur) {
          const u = chuteAnim / dur;
          const x = 9.1 - u * 3.35;
          const y = u < 0.45 ? 0.72 + Math.sin((u / 0.45) * Math.PI) * 0.55 : Math.max(0.55, 1.0 - ((u - 0.45) / 0.55) * 0.5);
          dummyGrp.position.set(x, y, 3.1);
          dummyGrp.rotation.z = u * Math.PI * 3.2;
          dumpLid.rotation.z = u > 0.65 && u < 0.95 ? 0.95 : 0;
          dumpLid.position.y = u > 0.65 && u < 0.95 ? 1.15 : 0.86;
        } else {
          chuteAnim = -1;
          dummyGrp.visible = false;
          dumpLid.rotation.z = 0;
          dumpLid.position.y = 0.86;
        }
      }

      // Hidden Playbook Wall Vault smooth hinged door swing (outward +X into bedroom!)
      const vaultTarget = vaultOpen ? 1.82 : 0;
      if (Math.abs(vaultAngle - vaultTarget) > 0.002) {
        vaultAngle += (vaultTarget - vaultAngle) * Math.min(1, dt * 5.2);
        vaultDoorPivot.rotation.y = vaultAngle;
      }
      vaultBeacon.visible = vaultAngle > 0.35;
      if (vaultBeacon.visible) {
        vaultBeacon.rotation.y = elapsed * 1.9;
        vaultBeacon.position.y = vaultBeaconBaseY + Math.sin(elapsed * 2.4) * 0.04;
      }
    },
  };
}
