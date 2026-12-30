import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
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
import { createSignTexture } from '@/engine/core/pbrTextures';

const SHOW_TITLE = 'Brooklyn Nine-Nine';
const ACCENT_HEX = '#38bdf8';

function createSlideTexture(key: string, slideIndex: number): THREE.CanvasTexture {
  const slides: Array<{ badge: string; title: string; bullets: string[]; accent: string; footer: string }> = [
    {
      badge: 'MORNING BRIEFING · 08:30 HRS',
      title: 'HALLOWEEN HEIST SECURITY PROTOCOL',
      bullets: [
        '• Evidence Lockup keypad rotated (NO, Jake, not 1-9-8-1)',
        '• Cheddar is NOT an authorized distraction asset',
        '• Nobody leaves the bullpen until midnight sharp',
        '• Current Champion: Classified (depends who you ask)',
      ],
      accent: '#f59e0b',
      footer: 'CAPT. RAYMOND HOLT  |  DO NOT SMILE DURING BRIEFING',
    },
    {
      badge: 'ACTIVE CASE #409 · TASK FORCE',
      title: 'THE PONTIAC BANDIT (AGAIN)',
      bullets: [
        '• Alias: Doug Judy  —  Status: Probably Singing Karaoke',
        '• Last seen near Atlantic Ave in a stolen 2004 Firebird',
        '• Note from Peralta: "He is my best friend AND nemesis"',
        '• Reminder: DO NOT let him borrow patrol keys',
      ],
      accent: '#38bdf8',
      footer: 'LEAD DETECTIVE: J. PERALTA  |  BACKUP: R. DIAZ',
    },
    {
      badge: 'PRECINCT BUDGET REVIEW · Q4',
      title: 'BREAK ROOM YOGURT ALLOCATION',
      bullets: [
        '• Terry’s Full-Fat Greek Yogurt: 42% of cold storage',
        '• Hitchcock & Scully garlic bread incident: $3,400',
        '• Vending machine B4 permanently jams on Doritos',
        '• Replacement binders for Santiago: Approved ($980)',
      ],
      accent: '#10b981',
      footer: 'SGT. T. JEFFORDS  |  “TERRY LOVES FISCAL RESPONSIBILITY”',
    },
    {
      badge: 'HOLDING & INTERROGATION UPDATE',
      title: 'LINE-UP & MIRROR PROTOCOL',
      bullets: [
        '• Line-up suspects are NOT allowed to sing Backstreet Boys',
        '• Observation tape deck reel #2 is currently live',
        '• Cell 01 sliding gate freshly oiled (still clangs loud)',
        '• Mugshot wall height range: 5\'0" to 6\'6" — eyes forward',
      ],
      accent: '#ef4444',
      footer: '99TH PRECINCT  |  NINE-NINE!!',
    },
  ];

  const s = slides[slideIndex % slides.length];
  return createSignTexture(`${key}_${slideIndex}`, 1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(148,163,184,0.09)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = s.accent;
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 54, w, 54);

    ctx.fillStyle = s.accent;
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(s.badge, 48, 62);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
    ctx.fillText(s.title, 48, 128);

    ctx.strokeStyle = 'rgba(248,250,252,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 156);
    ctx.lineTo(w - 48, 156);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 28px "Segoe UI", Arial, sans-serif';
    s.bullets.forEach((line, idx) => {
      ctx.fillText(line, 56, 224 + idx * 56);
    });

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.footer, w / 2, h - 20);
  });
}

function addWallLabel(
  b: SetBuilder,
  key: string,
  text: string,
  sub: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  w = 1.6,
  h = 0.42,
  bg = '#0f172a',
  accent = '#f59e0b'
): THREE.Mesh {
  const tex = createSignTexture(key, 512, 140, (ctx, cw, ch) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, cw - 14, ch - 14);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cw / 2, sub ? ch * 0.42 : ch * 0.52);
    if (sub) {
      ctx.fillStyle = accent;
      ctx.font = '600 21px monospace';
      ctx.fillText(sub, cw / 2, ch * 0.75);
    }
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.22,
      roughness: 0.34,
    })
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  b.group.add(mesh);
  return mesh;
}

function buildFilingCabinet(
  b: SetBuilder,
  x: number,
  y: number,
  z: number,
  rotY: number,
  bodyMat: THREE.Material,
  handleMat: THREE.Material
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.48, 0.58), bodyMat);
  body.position.y = 0.74;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const seamMat = makeMetalMat(0x28313c, 0.45, 0.7);
  for (let i = 0; i < 4; i++) {
    const dy = 0.22 + i * 0.35;
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.3, 0.025), seamMat);
    face.position.set(0, dy, 0.295);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.03), handleMat);
    handle.position.set(0, dy + 0.04, 0.32);
    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.055, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xede6d6, roughness: 0.7 })
    );
    tag.position.set(0, dy - 0.06, 0.312);
    g.add(face, handle, tag);
  }
  b.group.add(g);
}

function buildFullBookshelf(
  b: SetBuilder,
  x: number,
  y: number,
  z: number,
  rotationY: number,
  w = 1.8,
  h = 2.15,
  d = 0.36,
  woodStyle: 'dark' | 'walnut' = 'walnut',
  seed = 0
): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotationY;

  const wood = makeWoodMat(woodStyle, 1, 1, 0.58, 0.2);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, d), wood);
  sideL.position.set(-w / 2 + 0.022, h / 2, 0);
  sideL.castShadow = true;
  sideL.receiveShadow = true;
  const sideR = sideL.clone();
  sideR.position.x = w / 2 - 0.022;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), wood);
  back.position.set(0, h / 2, -d / 2 + 0.015);
  grp.add(sideL, sideR, back);

  const shelves = 5;
  const bookGeo = new THREE.BoxGeometry(0.046, 0.24, 0.22);
  const bookMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.64, metalness: 0.04 });
  const maxBooks = shelves * 26;
  const books = new THREE.InstancedMesh(bookGeo, bookMat, maxBooks);
  books.frustumCulled = false;
  books.castShadow = false;
  books.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const palette = [
    0xb91c1c, // crimson binder
    0x1d4ed8, // precinct blue
    0x0f766e, // teal volume
    0xd97706, // amber law book
    0x334155, // slate case log
    0x7c3aed, // violet reference
    0xe7dec8, // cream archive
    0x15803d, // forest manual
    0x9f1239, // burgundy tome
    0x0284c7, // sky binder
    0xca8a04, // mustard folio
    0x475569, // steel ledger
  ];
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
      let bx = -w / 2 + 0.095;
      while (bx < w / 2 - 0.11 && idx < maxBooks) {
        const keep = Math.sin(slot * 17.3 + s * 5.7 + seed * 3.1) > -0.72;
        if (keep) {
          const bScaleX = 0.78 + ((slot * 13 + s * 3) % 5) * 0.18;
          const bScaleH = 0.76 + ((slot * 37 + s * 7) % 9) * 0.048;
          const bScaleZ = 0.84 + ((slot * 7 + s) % 4) * 0.08;
          const tilt = (slot * 19 + s * 5) % 13 === 0 ? 0.14 : 0;
          dummy.position.set(bx, sy + 0.018 + 0.12 * bScaleH, 0.02 + ((slot % 3) - 1) * 0.014);
          dummy.rotation.set(0, 0, tilt);
          dummy.scale.set(bScaleX, bScaleH, bScaleZ);
          dummy.updateMatrix();
          books.setMatrixAt(idx, dummy.matrix);
          color.setHex(palette[(slot * 5 + s * 3 + seed) % palette.length]);
          books.setColorAt(idx, color);
          idx += 1;
        }
        bx += 0.064 + ((slot * 11 + s) % 3) * 0.022;
        slot += 1;
      }
    }
  }
  books.count = idx;
  books.instanceMatrix.needsUpdate = true;
  if (books.instanceColor) books.instanceColor.needsUpdate = true;
  grp.add(books);

  b.group.add(grp);
  return grp;
}

function buildCeilingFan(b: SetBuilder, x: number, y: number, z: number, steelMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8), steelMat);
  rod.position.y = 0.775;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.04, 14), steelMat);
  canopy.position.y = 1.53;
  g.add(rod, canopy);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.12, 14), steelMat);
  g.add(hub);

  const spinner = new THREE.Group();
  const bladeMat = makeMetalMat(0x1f252e, 0.42, 0.75);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.18), bladeMat);
    const a = (i * Math.PI) / 2;
    blade.position.set(Math.cos(a) * 0.54, 0, Math.sin(a) * 0.54);
    blade.rotation.y = -a;
    blade.rotation.x = 0.14;
    spinner.add(blade);
  }
  g.add(spinner);
  b.group.add(g);
  return spinner;
}

function buildVerticalBarsPanel(
  b: SetBuilder,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  baseY: number,
  height: number,
  barMat: THREE.Material,
  collide = true,
  mapFloor = 0
): THREE.Group {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.max(0.1, Math.hypot(dx, dz));
  const angle = Math.atan2(dz, dx);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;

  const grp = new THREE.Group();
  grp.position.set(cx, baseY, cz);
  grp.rotation.y = -angle;

  const railYs = [0.06, height * 0.46, height - 0.06];
  for (const ry of railYs) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.065, 0.065), barMat);
    rail.position.y = ry;
    rail.castShadow = true;
    grp.add(rail);
  }

  const count = Math.max(3, Math.floor(len / 0.15));
  const barGeo = new THREE.CylinderGeometry(0.017, 0.017, height, 8);
  for (let i = 0; i <= count; i++) {
    const bx = -len / 2 + (len * i) / count;
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(bx, height / 2, 0);
    bar.castShadow = true;
    grp.add(bar);
  }

  b.group.add(grp);

  if (collide) {
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const halfX = (len * cos + 0.12 * sin) / 2;
    const halfZ = (len * sin + 0.12 * cos) / 2;
    b.addCollider(cx - halfX, cx + halfX, cz - halfZ, cz + halfZ, baseY, baseY + height);
  }
  b.mapWalls.push({ x1, z1, x2, z2, color: '#94a3b8', floor: mapFloor });
  return grp;
}

function buildVenetianBlinds(
  b: SetBuilder,
  x: number,
  yStart: number,
  yEnd: number,
  z: number,
  length: number,
  rotY: number,
  slatCount = 12
): void {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  const woodSlatMat = makeWoodMat('oak', 2, 1, 0.54, 0.18);
  for (let i = 0; i < slatCount; i++) {
    const sy = yStart + ((yEnd - yStart) * i) / Math.max(1, slatCount - 1);
    const slat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.012, 0.048), woodSlatMat);
    slat.position.y = sy;
    slat.rotation.x = 0.24;
    grp.add(slat);
  }
  const cordMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.85 });
  for (const cx of [-length * 0.38, 0, length * 0.38]) {
    const cord = new THREE.Mesh(new THREE.BoxGeometry(0.01, yEnd - yStart + 0.08, 0.012), cordMat);
    cord.position.set(cx, (yStart + yEnd) / 2, 0);
    grp.add(cord);
  }
  b.group.add(grp);
}

function buildDetectiveDesk(
  b: SetBuilder,
  opts: {
    id: string;
    x: number;
    y?: number;
    z: number;
    w?: number;
    d?: number;
    facing: 'north' | 'south';
    deskMat: THREE.Material;
    frameMat: THREE.Material;
    lampTint?: number;
    chairTint?: number;
    chairCount?: 1 | 2;
    label: string;
    quote: string;
    description: string;
  }
): THREE.Group {
  const y = opts.y ?? 0;
  const w = opts.w ?? 1.56;
  const d = opts.d ?? 0.86;
  const topY = 0.76;
  const g = new THREE.Group();
  g.position.set(opts.x, y, opts.z);

  // Tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), opts.deskMat);
  top.position.y = topY - 0.027;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Side drawer pedestals
  for (const side of [-1, 1]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.4, topY - 0.06, d - 0.08), opts.frameMat);
    ped.position.set(side * (w / 2 - 0.22), (topY - 0.06) / 2, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    g.add(ped);
  }
  // Modesty panel
  const backPanelZ = opts.facing === 'north' ? -d / 2 + 0.08 : d / 2 - 0.08;
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(w - 0.82, 0.44, 0.04), opts.frameMat);
  modesty.position.set(0, 0.46, backPanelZ);
  g.add(modesty);

  // Monitor + lamp on top
  const pcRot = opts.facing === 'north' ? 0 : Math.PI;
  const pcZ = opts.facing === 'north' ? -0.18 : 0.18;
  const pc = b.models.spawnModel('monitor_pc', {
    position: [-w * 0.22, topY, pcZ],
    rotationY: pcRot,
    scale: 0.92,
  });
  const lamp = b.models.spawnModel('desk_lamp', {
    position: [w * 0.34, topY, pcZ * 0.9],
    rotationY: opts.facing === 'north' ? -0.45 : Math.PI - 0.45,
    scale: 0.85,
    tint: opts.lampTint,
  });
  g.add(pc, lamp);

  // Manila folders + case stack
  const folderColors = [0xd8c390, 0xcab07a, 0xe8d9b0];
  for (let i = 0; i < 3; i++) {
    const fld = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.018, 0.31),
      new THREE.MeshStandardMaterial({ color: folderColors[i], roughness: 0.82 })
    );
    fld.position.set(0.08 + (i - 1) * 0.02, topY + 0.009 + i * 0.019, -pcZ * 0.45);
    fld.rotation.y = (i - 1) * 0.08;
    g.add(fld);
  }

  b.group.add(g);
  b.addCollider(opts.x - w / 2, opts.x + w / 2, opts.z - d / 2, opts.z + d / 2, y, y + topY + 0.08);

  // Chairs positioned on detective side
  const chairZ = opts.facing === 'north' ? opts.z + d / 2 + 0.42 : opts.z - d / 2 - 0.42;
  const chairRot = opts.facing === 'north' ? Math.PI : 0;
  if (opts.chairCount === 2) {
    b.group.add(
      b.models.spawnModel('office_chair', { position: [opts.x - 0.48, y, chairZ], rotationY: chairRot + 0.14, tint: opts.chairTint }),
      b.models.spawnModel('office_chair', { position: [opts.x + 0.48, y, chairZ], rotationY: chairRot - 0.12, tint: opts.chairTint })
    );
  } else {
    b.group.add(
      b.models.spawnModel('office_chair', { position: [opts.x, y, chairZ], rotationY: chairRot + 0.1, tint: opts.chairTint })
    );
  }

  b.addInteractable({
    id: `desk_${opts.id}`,
    label: opts.label,
    actionHint: 'Inspect Desk',
    object: top,
    maxDistance: 3.3,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.openInspect({
        id: `desk_card_${opts.id}`,
        showTitle: SHOW_TITLE,
        title: opts.label,
        quote: opts.quote,
        description: opts.description,
        accent: ACCENT_HEX,
      });
    },
  });

  return g;
}

export function buildB99Set(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const W = 27.0; // x: -13.5 .. 13.5
  const D = 21.0; // z: -10.5 .. 10.5
  const H = 7.4;  // Double-height precinct ceiling
  const MEZZ_Y = 3.6;

  // ── SHARED PBR MATERIALS ──
  const terrazzoMat = makeConcreteMat(false, 7, 6);
  const jailFloorMat = makeConcreteMat(true, 4, 4);
  const jailWallMat = makeConcreteMat(true, 4, 3);
  const mezzFloorMat = makeConcreteMat(false, 5, 4);
  const creamPlasterMat = makePlasterMat('#dcd3c2', 5, 3, 0.85);
  const upperPlasterMat = makePlasterMat('#d4cab7', 6, 2, 0.88);
  const brickAccentMat = makeBrickMat('warm', 4, 3);
  const redBrickMat = makeBrickMat('red', 3, 2);
  const dadoMat = makePlasterMat('#6d7c78', 4, 1, 0.72);
  const woodOakMat = makeWoodMat('oak', 2, 1, 0.54, 0.25);
  const woodWalnutMat = makeWoodMat('walnut', 2, 1, 0.45, 0.36);
  const darkWoodMat = makeWoodMat('dark', 2, 1, 0.42, 0.38);
  const darkSteelMat = makeMetalMat(0x232a34, 0.38, 0.82);
  const jailBarMat = makeMetalMat(0x2a313a, 0.32, 0.88);
  const brushedSteelMat = makeMetalMat(0x9ea9b5, 0.24, 0.92);
  const brassMat = makeMetalMat(0xdcb45c, 0.22, 0.92);
  const grayCabinetMat = makeMetalMat(0x5c6672, 0.46, 0.65);
  const tileBreakMat = makeTileMat('#d7e1e6', '#97a8b2', 6, 3);
  const ceilingMat = makePlasterMat('#262b34', 6, 5, 0.92);

  // ── FLOORS & MAIN CEILING ──
  b.addFloor(W, D, 0, 0, 0, terrazzoMat, false);
  // Concrete Jail Wing floor inlay slightly raised to avoid z-fighting
  b.addBox(7.45, 0.016, 20.7, 9.72, 0.008, 0, jailFloorMat, { castShadow: false });
  // Precinct ceiling
  b.addCeiling(W, D, 0, H, 0, ceilingMat);

  // ── OUTER PERIMETER WALLS (7.4m double height) ──
  b.addWall(-13.5, -10.5, 13.5, -10.5, H, 0.34, creamPlasterMat, { addBaseboard: true, baseboardColor: 0x3b4442, mapFloor: 0 });
  b.addWall(-13.5, 10.5, 13.5, 10.5, H, 0.34, creamPlasterMat, { addBaseboard: true, baseboardColor: 0x3b4442, mapFloor: 0 });
  b.addWall(-13.5, -10.5, -13.5, 10.5, H, 0.34, brickAccentMat, { addBaseboard: true, baseboardColor: 0x3b4442, mapFloor: 0 });
  b.addWall(13.5, -10.5, 13.5, 10.5, H, 0.34, jailWallMat, { addBaseboard: true, baseboardColor: 0x262c34, mapFloor: 0 });

  // Mirror outer frame walls on floor 1 minimap layer so blueprint reads cleanly upstairs
  b.mapWalls.push(
    { x1: -13.5, z1: -10.5, x2: 13.5, z2: -10.5, floor: 1 },
    { x1: -13.5, z1: 10.5, x2: 13.5, z2: 10.5, floor: 1 },
    { x1: -13.5, z1: -10.5, x2: -13.5, z2: 10.5, floor: 1 },
    { x1: 13.5, z1: -10.5, x2: 13.5, z2: 10.5, floor: 1 }
  );

  // Lower wainscoting gray-green dado panels + dark wood rail along precinct South & Lobby walls
  const addDado = (x: number, z: number, w: number, d: number) => {
    b.addBox(w, 1.08, d, x, 0.54, z, dadoMat, { castShadow: false });
    b.addBox(w + 0.02, 0.07, d + 0.03, x, 1.1, z, woodWalnutMat, { castShadow: false });
  };
  addDado(-0.5, 10.31, 13.4, 0.04); // South wall across lobby & bullpen
  addDado(-13.31, 7.2, 0.04, 6.2);  // Break Room west lower dado

  // ── EXPOSED STEEL TRUSSES, DUCTWORK & COLUMNS ──
  const colPositions: Array<[number, number]> = [
    [-7.3, 4.35],
    [5.85, 6.8],
    [5.85, -3.6],
    [1.8, -3.6],
  ];
  for (const [cx, cz] of colPositions) {
    const colH = cx === 1.8 ? MEZZ_Y : H;
    b.addBox(0.32, colH, 0.32, cx, colH / 2, cz, darkSteelMat, { collide: true });
    // Small base plinth ring
    b.addBox(0.42, 0.14, 0.42, cx, 0.07, cz, darkSteelMat, { castShadow: false });
  }
  for (const tz of [-7.0, -3.0, 1.0, 5.0, 8.6]) {
    b.addBox(W - 0.8, 0.24, 0.22, 0, H - 0.38, tz, darkSteelMat, { castShadow: false });
  }
  for (const tx of [-8.0, -2.0, 4.0, 9.6]) {
    b.addBox(0.22, 0.2, D - 0.8, tx, H - 0.56, 0, darkSteelMat, { castShadow: false });
  }
  // Overhead galvanized HVAC ductwork trunks
  const ductMat = makeMetalMat(0x7c8794, 0.48, 0.72);
  b.addBox(24.0, 0.38, 0.56, 0, H - 0.92, -1.0, ductMat, { castShadow: false });
  b.addBox(0.48, 0.34, 17.5, 4.5, H - 0.94, 0.5, ductMat, { castShadow: false });
  b.addBox(0.42, 0.32, 17.5, 10.6, H - 0.96, 0.5, ductMat, { castShadow: false });

  // ── GLOWING LINEAR FLUORESCENT TROFFERS ──
  const trofferMat = makeEmissiveMat(0xf8f6ee, 1.45);
  const trofferCoords: Array<[number, number]> = [
    [-2.0, 2.2],
    [2.6, 2.2],
    [-2.0, -1.4],
    [2.6, -1.4],
    [0.4, 7.6],
    [-10.2, 7.4],
    [9.8, 6.4],
    [9.8, -0.4],
    [9.8, -6.8],
  ];
  const trofferRodGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.14, 6);
  const trofferCanopyGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.03, 8);
  for (const [lx, lz] of trofferCoords) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.38), darkSteelMat);
    housing.position.set(lx, H - 1.18, lz);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.04, 0.28), trofferMat);
    lens.position.set(lx, H - 1.23, lz);
    const rodL = new THREE.Mesh(trofferRodGeo, darkSteelMat);
    rodL.position.set(lx - 0.9, 6.83, lz);
    const rodR = new THREE.Mesh(trofferRodGeo, darkSteelMat);
    rodR.position.set(lx + 0.9, 6.83, lz);
    const capL = new THREE.Mesh(trofferCanopyGeo, darkSteelMat);
    capL.position.set(lx - 0.9, H - 0.015, lz);
    const capR = new THREE.Mesh(trofferCanopyGeo, darkSteelMat);
    capR.position.set(lx + 0.9, H - 0.015, lz);
    b.group.add(housing, lens, rodL, rodR, capL, capR);
  }

  // Slow-turning industrial ceiling fans high over the bullpen atrium
  const fan1 = buildCeilingFan(b, -0.2, H - 1.55, 2.0, darkSteelMat);
  const fan2 = buildCeilingFan(b, 2.4, H - 1.55, 6.2, darkSteelMat);

  // ── HIGH CLERESTORY NYC WINDOWS (West Wall y = 4.2..6.5) ──
  const windowGlassMat = makeGlassMat(0xffe9c2, 0.38);
  const windowPaneMats: THREE.MeshStandardMaterial[] = [];
  for (const wz of [-7.0, -2.0, 2.8, 7.2]) {
    const wFrame = new THREE.Group();
    wFrame.position.set(-13.3, 5.45, wz);
    wFrame.rotation.y = Math.PI / 2;

    const skyMat = new THREE.MeshStandardMaterial({
      color: 0xffefd0,
      emissive: new THREE.Color(0xffe2b0),
      emissiveIntensity: 0.72,
      roughness: 0.4,
    });
    windowPaneMats.push(skyMat);
    const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), skyMat);
    skyBack.position.z = -0.02;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), windowGlassMat);
    glass.position.z = 0.02;
    wFrame.add(skyBack, glass);

    // Industrial grid mullions
    for (const mx of [-1.6, -0.54, 0.54, 1.6]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.18, 0.12), darkSteelMat);
      m.position.set(mx, 0, 0.04);
      wFrame.add(m);
    }
    for (const my of [-1.05, 0, 1.05]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 0.12), darkSteelMat);
      m.position.set(0, my, 0.04);
      wFrame.add(m);
    }
    b.group.add(wFrame);
  }

  // Soft volumetric sunbeams pouring diagonally across the double-height bullpen
  b.addVolumetricShaft(-6.5, 4.3, 2.6, 3.2, 10.5, 0, 0, -0.95, 0xffe4b3, 0.055);
  b.addVolumetricShaft(-6.5, 4.5, -2.0, 2.9, 9.8, 0, 0, -0.95, 0xffe4b3, 0.05);
  b.addVolumetricShaft(-6.5, 4.3, 7.0, 2.8, 9.6, 0, 0, -0.95, 0xffe4b3, 0.048);
  b.addDustMotes(-1.5, 3.8, 1.5, 18, 5.2, 14, 150, 0xffe9c2);

  // ════════════════════════════════════════════════════════════════
  // 1. ENTRANCE LOBBY & "99" ELEVATOR BANK (x: -4..4, z: 6.5..10.3)
  // ════════════════════════════════════════════════════════════════
  // Return Portal Door to Stage 99 Hub
  b.addPortalDoor({
    id: 'b99_exit_hub',
    target: 'hub',
    label: 'Exit to Stage 99 Lobby',
    x: -3.2,
    z: 10.22,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.38,
    doorColor: 0x1e3a5f,
    accentColor: 0x38bdf8,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'RETURN TO SOUNDSTAGE',
  });

  // Twin Brushed-Steel Elevator Doors labeled "99"
  const elevGroup = new THREE.Group();
  elevGroup.position.set(0.65, 0, 10.26);
  elevGroup.rotation.y = Math.PI;
  // Dark outer steel portal surround
  const elevArch = new THREE.Mesh(new THREE.BoxGeometry(4.05, 3.15, 0.18), darkSteelMat);
  elevArch.position.y = 1.575;
  elevGroup.add(elevArch);

  const elevLeds: THREE.MeshStandardMaterial[] = [];
  for (const ex of [-1.0, 1.0]) {
    // Double brushed-steel door leaves
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.38, 0.06), brushedSteelMat);
      leaf.position.set(ex + side * 0.34, 1.19, 0.09);
      leaf.receiveShadow = true;
      elevGroup.add(leaf);
    }
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.38, 0.08), darkSteelMat);
    seam.position.set(ex, 1.19, 0.095);
    elevGroup.add(seam);

    // Glowing amber floor indicator display above each door
    const indBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.06), makeMetalMat(0x11161d, 0.4, 0.5));
    indBack.position.set(ex, 2.66, 0.1);
    const indMat = makeEmissiveMat(0xf59e0b, 1.8);
    elevLeds.push(indMat);
    const indGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.12), indMat);
    indGlow.position.set(ex, 2.66, 0.135);
    elevGroup.add(indBack, indGlow);
  }
  b.group.add(elevGroup);

  // Iconic bold "99" elevator wall badge between/above elevators
  addWallLabel(b, 'b99_elev_sign', 'ELEVATORS  ·  99', 'BROOKLYN · 99TH PRECINCT', 0.65, 3.45, 10.31, Math.PI, 3.6, 0.62, '#0f172a', '#f59e0b');

  // Brass call button panel between elevator doors (interactive!)
  const callPanel = b.addBox(0.18, 0.34, 0.06, 0.65, 1.24, 10.14, brassMat, { castShadow: false });
  const callBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12), makeEmissiveMat(0xf59e0b, 1.5));
  callBtn.rotation.x = Math.PI / 2;
  callBtn.position.set(0.65, 1.28, 10.11);
  b.group.add(callBtn);

  let elevCount = 0;
  b.addInteractable({
    id: 'b99_elev_call',
    label: 'Elevator "99" Call Button',
    actionHint: 'Summon Elevator',
    object: callPanel,
    maxDistance: 3.4,
    onInteract: (ic) => {
      elevCount += 1;
      ic.playSfx('chime');
      const lines = [
        'DING! Express car arrives — wait, Hitchcock is holding the door.',
        'Car 2 stuck on Floor 5 with a suspicious vending cart.',
        'Going up? Evidence Lockup is actually up the bullpen stairs!',
      ];
      ic.showToast('Elevator 99', lines[elevCount % lines.length], 3.2);
    },
  });

  // Lobby visitor bench & potted plant (keeps spawn x:0, z:8.6 wide open!)
  b.addBox(1.85, 0.08, 0.52, 4.15, 0.48, 9.65, woodOakMat, { collide: true });
  b.addBox(0.12, 0.44, 0.42, 3.4, 0.22, 9.65, darkSteelMat);
  b.addBox(0.12, 0.44, 0.42, 4.9, 0.22, 9.65, darkSteelMat);
  b.group.add(
    b.models.spawnModel('potted_plant', { position: [5.15, 0, 8.95], scale: 1.15 }),
    b.models.spawnModel('potted_plant', { position: [-4.6, 0, 9.4], scale: 1.2 })
  );

  // Iconic Low Wooden/Metal Half-Gate Fence separating Lobby from Bullpen (z = 6.2)
  const buildHalfFence = (x1: number, x2: number, z: number) => {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    b.addBox(len, 0.5, 0.1, cx, 0.25, z, dadoMat, { collide: true });
    b.addBox(len + 0.06, 0.075, 0.15, cx, 1.06, z, woodWalnutMat, { collide: false });
    const balusters = Math.max(3, Math.floor(len / 0.22));
    for (let i = 0; i <= balusters; i++) {
      const bx = x1 + (len * i) / balusters;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.54, 0.032), darkSteelMat);
      bar.position.set(bx, 0.77, z);
      b.group.add(bar);
    }
    b.addCollider(x1, x2, z - 0.12, z + 0.12, 0, 1.12);
    b.mapWalls.push({ x1, z1: z, x2, z2: z, color: '#a87e52', floor: 0 });
  };
  buildHalfFence(-4.0, -0.98, 6.2);
  buildHalfFence(0.98, 4.0, 6.2);
  // Gate anchor posts
  b.addBox(0.14, 1.16, 0.14, -0.98, 0.58, 6.2, woodWalnutMat, { collide: true });
  b.addBox(0.14, 1.16, 0.14, 0.98, 0.58, 6.2, woodWalnutMat, { collide: true });
  // Crisp steel end posts terminating the lobby half-fence cleanly
  for (const endX of [-4.0, 4.0]) {
    b.addBox(0.12, 1.14, 0.14, endX, 0.57, 6.2, darkSteelMat, { collide: true });
    b.addBox(0.18, 0.06, 0.2, endX, 0.03, 6.2, darkSteelMat, { castShadow: false });
    b.addBox(0.15, 0.04, 0.17, endX, 1.16, 6.2, brushedSteelMat, { castShadow: false });
  }

  // "THE FULL BULLPEN!" swinging half-gate (starts wide open for clean entrance sightline!)
  b.addSwingingDoor({
    id: 'b99_bullpen_gate',
    label: '"THE FULL BULLPEN!" Half-Gate',
    x: 0,
    y: 0,
    z: 6.2,
    width: 1.84,
    height: 1.05,
    thickness: 0.06,
    color: 0x6b472d,
    openAngle: -Math.PI * 0.58,
    startOpen: true,
  });

  // ════════════════════════════════════════════════════════════════
  // 2. CENTRAL DETECTIVE BULLPEN (6 Personalized Desks + Seal & Board)
  // ════════════════════════════════════════════════════════════════
  const deskTopMat = makeWoodMat('oak', 1, 1, 0.52, 0.28);
  const darkDeskTopMat = makeMetalMat(0x28303b, 0.42, 0.65);

  // Subtle low frosted divider between paired facing desks
  const addPodDivider = (x: number, z: number, w: number) => {
    b.addBox(w, 0.42, 0.04, x, 0.97, z, makeGlassMat(0xcde2ef, 0.45), { castShadow: false });
    b.addBox(w + 0.04, 0.04, 0.06, x, 1.18, z, darkSteelMat, { castShadow: false });
  };
  addPodDivider(-1.95, 2.25, 1.56);
  addPodDivider(2.35, 2.25, 1.56);

  // 1) JAKE PERALTA (SW desk, facing North — messy papers, NAKATOMI PLAZA mug, toy badge)
  const jakeDesk = buildDetectiveDesk(b, {
    id: 'jake',
    x: -1.95,
    z: 2.75,
    facing: 'north',
    deskMat: deskTopMat,
    frameMat: grayCabinetMat,
    lampTint: 0x3b82f6,
    chairTint: 0x2a3b52,
    label: "Jake Peralta's Desk",
    quote: '“Cool, cool, cool, cool, cool. No doubt, no doubt, no doubt.”',
    description:
      'Buried in orange soda cans, scattered case notes, a shiny plastic toy badge, and his prized “NAKATOMI PLAZA — 1988” coffee mug. Half a Die Hard trivia bracket sits taped under the keyboard.',
  });
  // Messy paper scatter + Nakatomi mug + toy badge
  const nakatomiMug = b.models.spawnModel('coffee_mug', { position: [0.45, 0.76, -0.05], scale: 1.05, tint: 0xdc2626 });
  jakeDesk.add(nakatomiMug);
  for (let i = 0; i < 6; i++) {
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.008, 0.28),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf6f3ea : 0xfce7a2, roughness: 0.9 })
    );
    sheet.position.set(-0.22 + (i * 0.14) % 0.65, 0.764 + i * 0.004, 0.16 - (i % 3) * 0.14);
    sheet.rotation.y = (i - 2.5) * 0.28;
    jakeDesk.add(sheet);
  }
  const badgeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 6), brassMat);
  badgeDisc.position.set(0.32, 0.77, 0.24);
  jakeDesk.add(badgeDisc);

  // 2) AMY SANTIAGO (across from Jake — hyper-organized RAINBOW BINDERS!)
  const amyDesk = buildDetectiveDesk(b, {
    id: 'amy',
    x: -1.95,
    z: 1.75,
    facing: 'south',
    deskMat: deskTopMat,
    frameMat: grayCabinetMat,
    lampTint: 0xeab308,
    chairTint: 0x3b4858,
    label: "Amy Santiago's Desk",
    quote: '“Ooh, mama! Keep those tabs color-coded by sub-precinct!”',
    description:
      'Every paperclip rests at an exact 90-degree angle beside a breathtaking rainbow arc of 12 laminated binders labeled A-Z, complete with backup laminator tabs and a gold-star sticker sheet.',
  });
  const rainbowColors = [0xdc2626, 0xea580c, 0xf59e0b, 0x84cc16, 0x10b981, 0x06b6d4, 0x2563eb, 0x7c3aed, 0xdb2777, 0x475569, 0x0ea5e9, 0xe11d48];
  rainbowColors.forEach((col, i) => {
    const binder = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.3, 0.2),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
    );
    binder.position.set(-0.02 + i * 0.044, 0.91, 0.28);
    binder.castShadow = true;
    amyDesk.add(binder);
  });

  // 3) ROSA DIAZ (NW bullpen desk — austere matte black vibe)
  const rosaDesk = buildDetectiveDesk(b, {
    id: 'rosa',
    x: -1.95,
    z: -1.25,
    facing: 'south',
    deskMat: darkDeskTopMat,
    frameMat: darkSteelMat,
    lampTint: 0x14171d,
    chairTint: 0x1c1f24,
    label: "Rosa Diaz's Desk",
    quote: '“What kind of woman doesn’t have an axe?”',
    description:
      'Zero personal photos. Zero sticky notes. One austere matte-black lamp, an unblinking monitor, a sleek black leather jacket draped over the chair, and a small matte-black mug nobody dares touch.',
  });
  const rosaMug = b.models.spawnModel('coffee_mug', { position: [0.46, 0.76, -0.15], scale: 0.95, tint: 0x16191f });
  const leatherJacket = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.5, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.12 })
  );
  leatherJacket.position.set(-0.02, 0.72, -1.11);
  leatherJacket.rotation.y = 0.1;
  leatherJacket.castShadow = true;
  rosaDesk.add(rosaMug, leatherJacket);

  // 4) CHARLES BOYLE (SE bullpen desk — culinary notes & bone broth soup mug)
  const charlesDesk = buildDetectiveDesk(b, {
    id: 'charles',
    x: 2.35,
    z: 2.75,
    facing: 'north',
    deskMat: deskTopMat,
    frameMat: grayCabinetMat,
    lampTint: 0xf97316,
    chairTint: 0x5c4738,
    label: "Charles Boyle's Desk",
    quote: '“Nikolaj. No, say it right — Nikolaj.”',
    description:
      'Overflowing with hand-annotated Brooklyn ramen rankings, an oversized artisanal bone-broth soup mug, two jars of mystery truffle oil, and printed wedding-planning mood boards.',
  });
  const soupMug = b.models.spawnModel('coffee_mug', { position: [0.42, 0.76, 0.08], scale: 1.25, tint: 0xf59e0b });
  const menuCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.015, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.78 })
  );
  menuCard.position.set(0.18, 0.768, 0.18);
  charlesDesk.add(soupMug, menuCard);

  // 5) TERRY JEFFORDS (across from Charles — dumbbells + yogurt cups!)
  const terryDesk = buildDetectiveDesk(b, {
    id: 'terry',
    x: 2.35,
    z: 1.75,
    facing: 'south',
    deskMat: woodWalnutMat,
    frameMat: grayCabinetMat,
    lampTint: 0x0ea5e9,
    chairTint: 0x1e3a5f,
    label: "Sgt. Terry Jeffords' Desk",
    quote: '“TERRY LOVES YOGURT! And Terry loves maintaining peak bicep symmetry.”',
    description:
      'Reinforced oak desktop holding two neat full-fat Greek yogurt cups, a tiny crayon portrait by Cagney & Lacey, and a pair of 40-lb steel dumbbells resting beside the file drawer.',
  });
  // Pair of iron dumbbells on the floor right beside Terry's desk
  const dbMat = makeMetalMat(0x272c34, 0.35, 0.85);
  for (const dzOff of [-0.14, 0.14]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 8), dbMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(1.02, 0.085, dzOff);
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 12), dbMat);
    w1.rotation.z = Math.PI / 2;
    w1.position.set(0.86, 0.085, dzOff);
    const w2 = w1.clone();
    w2.position.x = 1.18;
    terryDesk.add(bar, w1, w2);
  }
  // Yogurt cup stack on Terry's desk
  const yogMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.35 });
  const yogLidMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 });
  for (const yx of [0.36, 0.52]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.1, 14), yogMat);
    cup.position.set(yx, 0.81, -0.2);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 14), yogLidMat);
    lid.position.set(yx, 0.865, -0.2);
    terryDesk.add(cup, lid);
  }

  // 6) HITCHCOCK & SCULLY (wide double desk — pizza box stack & snack boxes!)
  const hsDesk = buildDetectiveDesk(b, {
    id: 'hs',
    x: 2.35,
    z: -1.25,
    w: 2.02,
    facing: 'south',
    deskMat: deskTopMat,
    frameMat: grayCabinetMat,
    lampTint: 0xd97706,
    chairTint: 0x4b5563,
    chairCount: 2,
    label: "Hitchcock & Scully's Desk",
    quote: '“We’re a package deal, baby! Also, can someone pass the ranch?”',
    description:
      'A double-wide sanctuary of garlic-bread crumbs, three stacked Brooklyn pizza boxes, two glowing snack cartons, and the precinct’s legendary hidden wing-sauce stash.',
  });
  // Pizza box stack
  const pizzaMat = new THREE.MeshStandardMaterial({ color: 0xd4a977, roughness: 0.88 });
  for (let i = 0; i < 3; i++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.048, 0.42), pizzaMat);
    box.position.set(0.32, 0.784 + i * 0.05, 0.04);
    box.rotation.y = (i - 1) * 0.14;
    box.castShadow = true;
    hsDesk.add(box);
  }
  // Snack boxes
  const snackColors = [0xef4444, 0xfacc15, 0x22c55e];
  snackColors.forEach((sc, i) => {
    const sn = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, 0.11),
      new THREE.MeshStandardMaterial({ color: sc, roughness: 0.65 })
    );
    sn.position.set(-0.62 + i * 0.18, 0.87, -0.14);
    hsDesk.add(sn);
  });

  // ── NORTH BULLPEN FOCAL WALL (z = -5.2) — Seal, Murder Corkboard & Clock ──
  // Divides Bullpen from Observation/Interrogation (open East entry into Interrogation B at x = 4.7!)
  b.addDoorwayWall(-2.0, -5.2, 5.92, -5.2, MEZZ_Y - 0.08, 0.22, brickAccentMat, 0.847, 1.38, 2.3, {
    baseY: 0,
    trimColor: 0x3b424c,
    mapFloor: 0,
  });
  // Heavy Steel Swinging Door into Interrogation Room B
  b.addSwingingDoor({
    id: 'b99_interrogation_door',
    label: 'Interrogation Room B Door',
    x: 4.71,
    y: 0,
    z: -5.2,
    width: 1.32,
    height: 2.26,
    color: 0x4b5563,
    metalSfx: true,
    openAngle: -Math.PI * 0.5,
  });
  addWallLabel(b, 'b99_interr_sign', 'INTERROGATION B', 'SUSPECT ACCESS', 4.71, 2.66, -5.06, 0, 1.5, 0.36, '#1e293b', '#ef4444');

  // Prominent NYPD 99TH PRECINCT Gold-and-Blue Wall Seal
  b.addFramedArt({
    key: 'b99_nypd_seal',
    x: -0.45,
    y: 2.15,
    z: -5.06,
    w: 1.55,
    h: 1.55,
    resW: 512,
    resH: 512,
    frameColor: 0x1e2530,
    emissive: 0.14,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0c1f3d';
      c.fillRect(0, 0, cw, ch);
      const cx = cw / 2;
      const cy = ch / 2;
      // Outer gold rings
      c.beginPath();
      c.arc(cx, cy, 224, 0, Math.PI * 2);
      c.fillStyle = '#173869';
      c.fill();
      c.lineWidth = 18;
      c.strokeStyle = '#dfb44d';
      c.stroke();

      c.beginPath();
      c.arc(cx, cy, 168, 0, Math.PI * 2);
      c.fillStyle = '#0c2345';
      c.fill();
      c.lineWidth = 8;
      c.strokeStyle = '#f5d273';
      c.stroke();

      // Big shield center "99"
      c.fillStyle = '#f5d273';
      c.font = 'bold 136px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('99', cx, cy + 8);

      c.fillStyle = '#f8fafc';
      c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      c.fillText('NYPD · PRECINCT', cx, 98);
      c.fillStyle = '#93c5fd';
      c.font = 'bold 28px monospace';
      c.fillText('BROOKLYN, NY', cx, ch - 96);
    },
  });

  // Giant Red-String Murder Corkboard!
  const corkBoard = b.addFramedArt({
    key: 'b99_murder_board',
    x: 1.98,
    y: 1.82,
    z: -5.06,
    w: 2.55,
    h: 1.48,
    resW: 768,
    resH: 448,
    frameColor: 0x5c3c24,
    draw: (c, cw, ch) => {
      c.fillStyle = '#9d7448';
      c.fillRect(0, 0, cw, ch);
      // subtle cork speckle
      for (let i = 0; i < 650; i++) {
        c.fillStyle = i % 2 === 0 ? 'rgba(65,38,14,0.22)' : 'rgba(235,205,165,0.2)';
        c.fillRect((i * 197) % cw, (i * 131) % ch, 3, 3);
      }
      const pins: Array<[number, number, string, string]> = [
        [120, 120, '#fef9c3', 'CASE #409'],
        [320, 95, '#f8fafc', 'JUDY?'],
        [525, 115, '#e0f2fe', 'DOCKS 9PM'],
        [660, 210, '#fee2e2', 'FIREBIRD'],
        [230, 310, '#f8fafc', 'ALIBI'],
        [435, 325, '#fef08a', 'KARAOKE!'],
        [110, 290, '#fecaca', 'SUSPECT'],
      ];
      // Red yarn connections
      c.strokeStyle = '#dc2626';
      c.lineWidth = 4;
      const links: Array<[number, number]> = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 3], [1, 5], [6, 4], [6, 0]];
      for (const [a, bIdx] of links) {
        c.beginPath();
        c.moveTo(pins[a][0], pins[a][1]);
        c.lineTo(pins[bIdx][0], pins[bIdx][1]);
        c.stroke();
      }
      // Pinned index cards & Polaroids
      for (const [px, py, col, label] of pins) {
        c.save();
        c.translate(px, py);
        c.rotate(((px + py) % 11 - 5) * 0.025);
        c.fillStyle = col;
        c.fillRect(-52, -40, 104, 82);
        c.strokeStyle = 'rgba(0,0,0,0.2)';
        c.lineWidth = 2;
        c.strokeRect(-52, -40, 104, 82);
        c.fillStyle = '#1e293b';
        c.font = 'bold 16px monospace';
        c.textAlign = 'center';
        c.fillText(label, 0, 24);
        c.fillStyle = '#334155';
        c.fillRect(-38, -28, 76, 36);
        // Red pushpin
        c.beginPath();
        c.arc(0, -34, 7, 0, Math.PI * 2);
        c.fillStyle = '#ef4444';
        c.fill();
        c.restore();
      }
    },
  });
  b.addInteractable({
    id: 'b99_corkboard',
    label: 'Red-String Murder Corkboard',
    actionHint: 'Inspect Leads',
    object: corkBoard,
    maxDistance: 4.2,
    onInteract: (ic) => {
      ic.playSfx('click');
      ic.openInspect({
        id: 'cork_info',
        showTitle: SHOW_TITLE,
        title: 'Pontiac Bandit Case Board',
        quote: '“Tigers and Toucs! Doug Judy strikes again.”',
        description:
          'Seventeen stolen Firebirds, three karaoke alibis, one cruise ship incident, and a giant sticky note reading: “DO NOT TRUST — HE WILL BEFRIEND YOU.”',
        accent: '#ef4444',
      });
    },
  });

  // Live Analog Precinct Wall Clock (hands tick in update())
  const clockGrp = new THREE.Group();
  clockGrp.position.set(-1.58, 2.72, -5.05);
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 24), darkSteelMat);
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 24),
    new THREE.MeshStandardMaterial({ color: 0xf8f5ec, roughness: 0.45 })
  );
  clockFace.position.z = 0.032;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.015), darkSteelMat);
  hourHand.position.set(0, 0.055, 0.04);
  const hourPivot = new THREE.Group();
  hourPivot.add(hourHand);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.18, 0.015), darkSteelMat);
  minHand.position.set(0, 0.08, 0.045);
  const minPivot = new THREE.Group();
  minPivot.add(minHand);
  const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.2, 0.015), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
  secHand.position.set(0, 0.085, 0.05);
  const secPivot = new THREE.Group();
  secPivot.add(secHand);
  clockGrp.add(clockRim, clockFace, hourPivot, minPivot, secPivot);
  b.group.add(clockGrp);

  // Back corridor alcove behind stairs (water cooler + wanted posters)
  b.addBox(0.42, 0.96, 0.42, -5.8, 0.48, -9.85, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }), { collide: true });
  const coolerJug = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 14), makeGlassMat(0x60a5fa, 0.55));
  coolerJug.position.set(-5.8, 1.18, -9.85);
  b.group.add(coolerJug);
  buildFilingCabinet(b, -4.6, 0, -9.95, 0, grayCabinetMat, brushedSteelMat);
  buildFilingCabinet(b, -3.9, 0, -9.95, 0, grayCabinetMat, brushedSteelMat);

  // ════════════════════════════════════════════════════════════════
  // 3. CAPTAIN RAYMOND HOLT'S GLASS CORNER OFFICE (x:-13.2..-7.2, z:-10.2..-4.0)
  // ════════════════════════════════════════════════════════════════
  // East Glass Wall overlooking entire Bullpen + Swinging Glass Door
  b.addGlassPartition(-7.2, -10.2, -7.2, -6.32, MEZZ_Y - 0.08, {
    frameColor: 0x281f1a,
    glassTint: 0xdceeff,
    glassOpacity: 0.24,
    kneeWallHeight: 0.85,
    kneeWallMat: woodWalnutMat,
    mullionCount: 3,
  });
  b.addGlassPartition(-7.2, -4.92, -7.2, -4.0, MEZZ_Y - 0.08, {
    frameColor: 0x281f1a,
    glassTint: 0xdceeff,
    glassOpacity: 0.24,
    kneeWallHeight: 0.85,
    kneeWallMat: woodWalnutMat,
    mullionCount: 1,
  });
  // Door header glass transom above Holt's door
  b.addGlassPartition(-7.2, -6.32, -7.2, -4.92, 1.22, {
    baseY: 2.3,
    frameColor: 0x281f1a,
    glassTint: 0xdceeff,
    glassOpacity: 0.24,
    mullionCount: 1,
    collide: false,
  });
  b.addSwingingDoor({
    id: 'b99_holt_door',
    label: "Captain Holt's Office Door",
    x: -7.2,
    y: 0,
    z: -5.62,
    rotationY: Math.PI / 2,
    width: 1.38,
    height: 2.28,
    color: 0x2c2018,
    glass: true,
    openAngle: Math.PI * 0.48,
  });
  // South Glass Partition overlooking Briefing/corridor + Wood Venetian Blinds
  b.addGlassPartition(-13.2, -4.0, -7.2, -4.0, MEZZ_Y - 0.08, {
    frameColor: 0x281f1a,
    glassTint: 0xdceeff,
    glassOpacity: 0.24,
    kneeWallHeight: 0.85,
    kneeWallMat: woodWalnutMat,
    mullionCount: 4,
  });
  buildVenetianBlinds(b, -7.24, 1.9, 3.25, -8.26, 3.6, Math.PI / 2, 10);
  buildVenetianBlinds(b, -10.2, 2.05, 3.25, -4.04, 5.6, 0, 9);

  // Executive Persian Rug inside Holt's Office
  b.addBox(4.8, 0.02, 4.4, -10.2, 0.01, -7.1, makeFabricMat(0x4c1d24, 0x8b4a52, 0.92), { castShadow: false });

  // Immaculate Mahogany Executive Desk
  b.addBox(2.24, 0.07, 1.02, -10.2, 0.74, -7.15, darkWoodMat, { collide: true });
  b.addBox(2.08, 0.7, 0.86, -10.2, 0.35, -7.15, woodWalnutMat, { collide: false });
  b.addBox(0.38, 0.08, 0.1, -9.65, 0.81, -6.78, brassMat); // nameplate "CAPT. RAYMOND HOLT"
  b.group.add(
    b.models.spawnModel('exec_chair', { position: [-10.2, 0, -8.25], rotationY: 0, scale: 1.05 }),
    b.models.spawnModel('monitor_pc', { position: [-10.55, 0.775, -7.25], rotationY: Math.PI, scale: 0.92 }),
    b.models.spawnModel('desk_lamp', { position: [-9.4, 0.775, -7.2], rotationY: 2.2, scale: 0.95, tint: 0xdcb45c }),
    b.models.spawnModel('armchair', { position: [-11.0, 0, -5.55], rotationY: Math.PI, scale: 0.92, tint: 0x3b2a22 }),
    b.models.spawnModel('armchair', { position: [-9.4, 0, -5.55], rotationY: Math.PI, scale: 0.92, tint: 0x3b2a22 }),
    b.models.spawnModel('floor_lamp', { position: [-12.5, 0, -4.95], scale: 1.05 }),
    b.models.spawnModel('potted_plant', { position: [-7.9, 0, -9.45], scale: 1.15 })
  );

  // Sleek Credenza & Bookshelf
  b.addBox(2.8, 0.86, 0.56, -10.2, 0.43, -9.9, darkWoodMat, { collide: true });
  buildFullBookshelf(b, -13.02, 0, -7.1, Math.PI / 2, 1.9, 2.25, 0.36, 'dark', 1);
  b.addCollider(-13.28, -12.78, -8.05, -6.15, 0, 2.25);

  // US & NYPD Flags on tall brass poles with gold finials
  const addFlag = (x: number, z: number, colorA: number, colorB: number) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 16), brassMat);
    base.position.set(x, 0.04, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 2.65, 10), brassMat);
    pole.position.set(x, 1.35, z);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), brassMat);
    finial.position.set(x, 2.7, z);
    const drape1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.14), makeFabricMat(colorA, 0xffffff, 0.85));
    drape1.position.set(x + 0.16, 2.02, z);
    drape1.rotation.z = -0.14;
    const drape2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.16), makeFabricMat(colorB, 0xffffff, 0.85));
    drape2.position.set(x + 0.24, 1.96, z + 0.02);
    drape2.rotation.z = -0.18;
    b.group.add(base, pole, finial, drape1, drape2);
  };
  addFlag(-12.55, -9.45, 0x991b1b, 0x1e3a8a); // US flag colors
  addFlag(-11.75, -9.45, 0x0c2d57, 0xdcb44d); // NYPD / NY flag colors

  // ★ EASTER EGG #2: b99_cheddar — Framed Portrait of Cheddar the Corgi
  const cheddarArt = b.addFramedArt({
    key: 'b99_cheddar_portrait',
    x: -10.2,
    y: 1.92,
    z: -10.26,
    w: 1.12,
    h: 1.36,
    resW: 512,
    resH: 620,
    frameColor: 0xc9a03f,
    emissive: 0.12,
    draw: (c, cw, ch) => {
      const bg = c.createRadialGradient(cw / 2, ch * 0.42, 40, cw / 2, ch * 0.5, cw * 0.72);
      bg.addColorStop(0, '#5a3a26');
      bg.addColorStop(1, '#22150e');
      c.fillStyle = bg;
      c.fillRect(0, 0, cw, ch);

      // Regal velvet gold inner border
      c.strokeStyle = '#e5be62';
      c.lineWidth = 10;
      c.strokeRect(18, 18, cw - 36, ch - 36);

      // Stylized fluffy Welsh Corgi silhouette
      // Ears
      c.fillStyle = '#d98a3f';
      c.beginPath();
      c.moveTo(155, 225);
      c.lineTo(132, 95);
      c.lineTo(222, 175);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(357, 225);
      c.lineTo(380, 95);
      c.lineTo(290, 175);
      c.closePath();
      c.fill();
      // Inner pink ears
      c.fillStyle = '#f2b8a2';
      c.beginPath();
      c.moveTo(166, 204);
      c.lineTo(148, 125);
      c.lineTo(205, 176);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(346, 204);
      c.lineTo(364, 125);
      c.lineTo(307, 176);
      c.closePath();
      c.fill();

      // Head & white chest ruff
      c.fillStyle = '#f8f4ec';
      c.beginPath();
      c.ellipse(cw / 2, 405, 122, 108, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#d98a3f';
      c.beginPath();
      c.ellipse(cw / 2, 265, 114, 102, 0, 0, Math.PI * 2);
      c.fill();

      // White blaze & muzzle
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(cw / 2, 305, 62, 52, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(234, 245);
      c.lineTo(256, 175);
      c.lineTo(278, 245);
      c.closePath();
      c.fill();

      // Eyes & shiny nose
      c.fillStyle = '#18181b';
      c.beginPath();
      c.arc(212, 250, 14, 0, Math.PI * 2);
      c.arc(300, 250, 14, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(217, 245, 5, 0, Math.PI * 2);
      c.arc(305, 245, 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1f2937';
      c.beginPath();
      c.ellipse(cw / 2, 294, 22, 16, 0, 0, Math.PI * 2);
      c.fill();

      // Tiny regal red bow tie
      c.fillStyle = '#b91c1c';
      c.beginPath();
      c.moveTo(cw / 2, 378);
      c.lineTo(cw / 2 - 42, 355);
      c.lineTo(cw / 2 - 42, 402);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(cw / 2, 378);
      c.lineTo(cw / 2 + 42, 355);
      c.lineTo(cw / 2 + 42, 402);
      c.closePath();
      c.fill();
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.arc(cw / 2, 378, 12, 0, Math.PI * 2);
      c.fill();

      // Brass nameplate
      c.fillStyle = '#dfb44d';
      c.fillRect(102, 514, 308, 60);
      c.fillStyle = '#1f1608';
      c.font = 'bold 34px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('CHEDDAR', cw / 2, 554);
    },
  });
  const cheddarBeacon = b.addEggBeacon(-10.2, 2.74, -10.15, 0xf6b73c);
  b.addInteractable({
    id: 'b99_cheddar_int',
    label: 'Portrait of Cheddar the Corgi',
    actionHint: 'Collect Easter Egg',
    object: cheddarArt,
    maxDistance: 4.5,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('b99_cheddar', 'Cheddar the Corgi Portrait', SHOW_TITLE);
      ic.openInspect({
        id: 'egg_cheddar',
        showTitle: SHOW_TITLE,
        title: 'Cheddar — Fluffy Boy',
        quote: '“You’re not Cheddar! You’re just some common bitch.”',
        description:
          'Captain Holt’s impeccably framed oil portrait of Brooklyn’s sharpest Welsh Corgi, sporting a crimson bow tie and unshakeable heist discipline.',
        accent: '#f59e0b',
      });
    },
  });

  // ════════════════════════════════════════════════════════════════
  // 4. BRIEFING ROOM (x: -13.2..-7.2, z: -3.6..4.0)
  // ════════════════════════════════════════════════════════════════
  // Thin chase closing gap between Holt's South wall (-4.0) & Briefing North wall (-3.6)
  b.addWall(-13.2, -3.6, -7.2, -3.6, MEZZ_Y - 0.08, 0.24, creamPlasterMat, { mapFloor: 0 });
  // East wall with doorway placed cleanly at z = -2.15 (under tall clear upper stair end!)
  b.addDoorwayWall(-7.2, -3.6, -7.2, 4.0, MEZZ_Y - 0.08, 0.22, creamPlasterMat, 0.19, 1.48, 2.3, {
    baseY: 0,
    trimColor: 0x3b424c,
    mapFloor: 0,
  });
  b.addSwingingDoor({
    id: 'b99_briefing_door',
    label: 'Briefing Room Door',
    x: -7.2,
    y: 0,
    z: -2.15,
    rotationY: Math.PI / 2,
    width: 1.42,
    height: 2.26,
    color: 0x3f4c5c,
    openAngle: Math.PI * 0.52,
    startOpen: true,
  });
  addWallLabel(b, 'b99_brief_sign', 'BRIEFING ROOM', 'DAILY ROLL CALL', -7.06, 2.66, -2.15, Math.PI / 2, 1.45, 0.34, '#0f172a', '#38bdf8');

  // Shared dividing wall between Briefing Room (z:4.0) and Break Room (z:4.4) with connecting doorway at x = -8.6
  b.addDoorwayWall(-13.2, 4.2, -7.2, 4.2, MEZZ_Y - 0.08, 0.32, creamPlasterMat, 0.76, 1.42, 2.3, {
    baseY: 0,
    trimColor: 0x3b424c,
    mapFloor: 0,
  });
  b.addSwingingDoor({
    id: 'b99_brief_break_door',
    label: 'Break Room Passage Door',
    x: -8.64,
    y: 0,
    z: 4.2,
    width: 1.38,
    height: 2.26,
    color: 0x5c4632,
    startOpen: true,
  });

  // Wooden Podium facing East toward rows of briefing chairs
  b.addBox(0.62, 1.08, 0.72, -12.05, 0.54, 0.25, woodWalnutMat, { collide: true });
  const podiumTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.82), woodOakMat);
  podiumTop.position.set(-11.98, 1.12, 0.25);
  podiumTop.rotation.z = 0.22;
  b.group.add(podiumTop);

  // Interactive Smart Briefing Board (cycles 4 hilarious slides!)
  let slideIdx = 0;
  const slideTex0 = createSlideTexture('b99_slide', 0);
  const slideMat = new THREE.MeshStandardMaterial({
    map: slideTex0,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: slideTex0,
    emissiveIntensity: 0.28,
    roughness: 0.32,
  });
  const boardFrame = b.addBox(0.08, 1.72, 3.32, -13.25, 1.88, 0.25, darkSteelMat, { castShadow: false });
  const boardScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 1.56), slideMat);
  boardScreen.position.set(-13.19, 1.88, 0.25);
  boardScreen.rotation.y = Math.PI / 2;
  b.group.add(boardScreen);

  b.addInteractable({
    id: 'b99_brief_board',
    label: 'Smart Briefing Board',
    actionHint: 'Next Case Slide',
    object: boardFrame,
    maxDistance: 5.5,
    onInteract: (ic) => {
      slideIdx = (slideIdx + 1) % 4;
      const nextTex = createSlideTexture('b99_slide', slideIdx);
      slideMat.map = nextTex;
      slideMat.emissiveMap = nextTex;
      slideMat.needsUpdate = true;
      ic.playSfx('click');
      ic.showToast('Briefing Slide', `Switched to Roll Call Slide ${slideIdx + 1} / 4`, 2.0);
    },
  });

  // 8 Briefing Chairs in 2 neat rows of 4 facing West toward podium
  for (const cx of [-10.35, -8.9]) {
    for (const cz of [-1.0, -0.1, 0.8, 1.7]) {
      b.group.add(
        b.models.spawnModel('dining_chair', { position: [cx, 0, cz], rotationY: -Math.PI / 2, tint: 0x2c3b4f, scale: 0.96 })
      );
    }
  }
  b.addCollider(-10.65, -8.6, -1.25, 1.95, 0, 0.9); // gentle unified block keeps walking wide around aisles

  // ════════════════════════════════════════════════════════════════
  // 5. BREAK ROOM (x: -13.2..-7.2, z: 4.4..10.2)
  // ════════════════════════════════════════════════════════════════
  b.addDoorwayWall(-7.2, 4.2, -7.2, 10.3, MEZZ_Y - 0.08, 0.22, creamPlasterMat, 0.36, 1.6, 2.35, {
    baseY: 0,
    trimColor: 0x3b424c,
    mapFloor: 0,
  });
  addWallLabel(b, 'b99_break_sign', 'BREAK ROOM', 'YOGURT & COFFEE', -7.06, 2.7, 6.4, Math.PI / 2, 1.38, 0.32, '#0f172a', '#10b981');

  // Kitchenette Counter + Tile Backsplash
  b.addBox(0.76, 0.9, 3.05, -12.82, 0.45, 7.9, woodOakMat, { collide: true });
  b.addBox(0.8, 0.05, 3.12, -12.8, 0.92, 7.9, makeConcreteMat(false, 2, 2));
  b.addBox(0.06, 0.72, 3.05, -13.26, 1.32, 7.9, tileBreakMat, { castShadow: false });
  // Coffee maker
  b.addBox(0.32, 0.38, 0.28, -12.78, 1.14, 7.35, darkSteelMat);
  const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.16, 12), makeGlassMat(0x2a180d, 0.82));
  carafe.position.set(-12.56, 1.025, 7.35);
  b.group.add(carafe);
  // Donut box
  b.addBox(0.36, 0.09, 0.36, -12.75, 0.99, 8.55, new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.72 }));

  // ★ EASTER EGG #3: b99_yogurt — Terry's Full-Fat Greek Yogurt Fridge
  const yogurtFridge = b.models.spawnModel('retro_fridge', {
    position: [-12.68, 0, 5.45],
    rotationY: Math.PI / 2,
    scale: 1.05,
    tint: 0x8ecae6,
    tintOnlyLight: false,
  });
  b.group.add(yogurtFridge);
  b.addCollider(-13.25, -12.15, 4.9, 6.0, 0, 1.85);
  addWallLabel(b, 'b99_yogurt_note', "TERRY'S FRIDGE", 'DO NOT TOUCH!', -13.24, 2.08, 5.45, Math.PI / 2, 0.96, 0.28, '#fef08a', '#0284c7');
  const yogurtBeacon = b.addEggBeacon(-12.05, 1.98, 5.45, 0x38bdf8);

  b.addInteractable({
    id: 'b99_yogurt_int',
    label: "Terry's Full-Fat Greek Yogurt Fridge",
    actionHint: 'Collect Easter Egg',
    object: yogurtFridge,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('b99_yogurt', "Terry's Yogurt Fridge", SHOW_TITLE);
      ic.openInspect({
        id: 'egg_yogurt',
        showTitle: SHOW_TITLE,
        title: "Terry's Yogurt Stash",
        quote: '“Terry loves yogurt! Terry does NOT love yogurt thieves.”',
        description:
          'Twelve neatly stacked tubs of organic full-fat mango & strawberry Greek yogurt — each individually labeled with a Sharpie warning signed by Sgt. Jeffords.',
        accent: '#38bdf8',
      });
    },
  });

  // Precinct Vending Machine (interactive!)
  const vendBody = b.addBox(1.06, 1.96, 0.78, -10.8, 0.98, 9.88, makeMetalMat(0x1e3a5f, 0.42, 0.62), { collide: true });
  const vendGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 1.24),
    makeEmissiveMat(0x1e293b, 0.45)
  );
  vendGlass.position.set(-10.92, 1.18, 9.48);
  vendGlass.rotation.y = Math.PI;
  b.group.add(vendGlass);
  const snackPalette = [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const item = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.14, 0.04),
        makeEmissiveMat(snackPalette[(r + c) % snackPalette.length], 0.45)
      );
      item.position.set(-11.16 + c * 0.16, 0.78 + r * 0.25, 9.46);
      b.group.add(item);
    }
  }
  b.addInteractable({
    id: 'b99_vending',
    label: 'Precinct Vending Machine',
    actionHint: 'Buy Snack',
    object: vendBody,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('coin');
      ic.showToast('Vending Machine', 'B4 jammed again! Wait — two packets of pretzels fell out!', 2.8);
    },
  });

  // Round Break Table + 3 chairs
  const breakTblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 20), woodOakMat);
  breakTblTop.position.set(-9.65, 0.74, 7.55);
  breakTblTop.castShadow = true;
  breakTblTop.receiveShadow = true;
  const breakPed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.34, 0.72, 12), darkSteelMat);
  breakPed.position.set(-9.65, 0.36, 7.55);
  b.group.add(breakTblTop, breakPed);
  b.addCollider(-10.35, -8.95, 6.85, 8.25, 0, 0.8);
  b.group.add(
    b.models.spawnModel('dining_chair', { position: [-9.65, 0, 6.55], rotationY: 0, tint: 0x3b4858 }),
    b.models.spawnModel('dining_chair', { position: [-8.65, 0, 7.65], rotationY: -Math.PI / 2, tint: 0x3b4858 }),
    b.models.spawnModel('dining_chair', { position: [-10.65, 0, 7.65], rotationY: Math.PI / 2, tint: 0x3b4858 }),
    b.models.spawnModel('coffee_mug', { position: [-9.45, 0.77, 7.45], tint: 0xf8fafc })
  );

  // ════════════════════════════════════════════════════════════════
  // 6. OBSERVATION & INTERROGATION ROOMS (x: -2.0..5.8, z: -10.2..-5.2)
  // ════════════════════════════════════════════════════════════════
  // West wall of Observation Room with doorway at z = -7.45
  b.addDoorwayWall(-2.0, -10.3, -2.0, -5.2, MEZZ_Y - 0.08, 0.22, creamPlasterMat, 0.56, 1.38, 2.3, {
    baseY: 0,
    trimColor: 0x3b424c,
    mapFloor: 0,
  });
  b.addSwingingDoor({
    id: 'b99_obs_door',
    label: 'Observation Room Door',
    x: -2.0,
    y: 0,
    z: -7.44,
    rotationY: Math.PI / 2,
    width: 1.32,
    height: 2.26,
    color: 0x383e47,
    openAngle: Math.PI * 0.48,
  });

  // Real DARK-TINTED One-Way Physical Mirror Glass Wall dividing Observation & Interrogation!
  b.addGlassPartition(1.8, -10.3, 1.8, -5.2, MEZZ_Y - 0.08, {
    frameColor: 0x1a1f28,
    glassTint: 0x162438,
    glassOpacity: 0.58,
    kneeWallHeight: 0.92,
    kneeWallMat: jailWallMat,
    mullionCount: 3,
  });

  // Observation Viewing Console & 2 Chairs
  b.addBox(0.76, 0.06, 2.7, 1.25, 0.76, -7.75, darkWoodMat, { collide: true });
  b.addBox(0.68, 0.73, 2.5, 1.25, 0.36, -7.75, darkSteelMat);
  b.group.add(
    b.models.spawnModel('office_chair', { position: [0.32, 0, -8.35], rotationY: Math.PI / 2, tint: 0x1f2937 }),
    b.models.spawnModel('office_chair', { position: [0.32, 0, -7.15], rotationY: Math.PI / 2, tint: 0x1f2937 })
  );

  // ★ EASTER EGG #4: b99_lineup — "I Want It That Way" Reel-to-Reel Recorder Console
  const recGroup = new THREE.Group();
  recGroup.position.set(1.22, 0.79, -7.75);
  recGroup.rotation.y = -Math.PI / 2;
  const recBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.42), makeMetalMat(0x28303b, 0.38, 0.72));
  recBody.position.y = 0.08;
  recGroup.add(recBody);

  const reelMat = brushedSteelMat;
  const leftReel = new THREE.Group();
  leftReel.position.set(-0.14, 0.18, -0.04);
  const rightReel = new THREE.Group();
  rightReel.position.set(0.14, 0.18, -0.04);
  for (const reel of [leftReel, rightReel]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 18), reelMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.035, 10), darkSteelMat);
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.018), darkSteelMat);
    notch.position.y = 0.015;
    reel.add(disc, hub, notch);
    recGroup.add(reel);
  }
  const recLedMat = makeEmissiveMat(0xef4444, 2.0);
  const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), recLedMat);
  recLed.position.set(0.2, 0.14, 0.15);
  recGroup.add(recLed);
  b.group.add(recGroup);
  const lineupBeacon = b.addEggBeacon(1.22, 1.24, -7.75, 0xef4444);

  let recorderPlaying = true;
  b.addInteractable({
    id: 'b99_lineup_int',
    label: 'Line-Up Audio Recorder Console',
    actionHint: 'Play Tape / Collect Egg',
    object: recGroup,
    maxDistance: 3.4,
    onInteract: (ic) => {
      recorderPlaying = !recorderPlaying;
      ic.playSfx('chime');
      ic.collectEasterEgg('b99_lineup', '"I Want It That Way" Recorder', SHOW_TITLE);
      ic.openInspect({
        id: 'egg_lineup',
        showTitle: SHOW_TITLE,
        title: '“I Want It That Way” — Tape #99',
        quote: '“Number 5. Number 5 killed my brother.” — “Oh my God, I forgot about that part.”',
        description:
          'Recorded straight through the one-way interrogation mirror during Brooklyn Nine-Nine’s most legendary lineup. Press play to spin the magnetic reels.',
        accent: '#ef4444',
      });
    },
  });

  // Interrogation Room B Interior (stark concrete, steel table, 2 chairs, hanging cone lamp)
  b.addBox(3.75, 0.02, 4.95, 3.82, 0.01, -7.72, jailFloorMat, { castShadow: false });
  // Bolted steel interrogation table
  b.addBox(1.42, 0.06, 0.96, 3.92, 0.74, -7.9, brushedSteelMat, { collide: true });
  b.addBox(0.14, 0.71, 0.14, 3.38, 0.355, -7.9, darkSteelMat);
  b.addBox(0.14, 0.71, 0.14, 4.46, 0.355, -7.9, darkSteelMat);
  // Suspect file & mic
  b.addBox(0.24, 0.02, 0.32, 3.9, 0.78, -7.9, new THREE.MeshStandardMaterial({ color: 0xd8c390, roughness: 0.8 }));
  // 2 metal folding chairs
  b.group.add(
    b.models.spawnModel('dining_chair', { position: [3.92, 0, -8.86], rotationY: 0, tint: 0x5c6672, scale: 0.94 }),
    b.models.spawnModel('dining_chair', { position: [3.92, 0, -6.92], rotationY: Math.PI, tint: 0x5c6672, scale: 0.94 })
  );
  // Stark Hanging Cone Lamp dangling over interrogation table
  const coneCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.32, 6), darkSteelMat);
  coneCord.position.set(3.92, 2.86, -7.9);
  const coneShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.24, 18, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x252b34, roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide })
  );
  coneShade.position.set(3.92, 2.18, -7.9);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), makeEmissiveMat(0xffe7ba, 2.4));
  bulb.position.set(3.92, 2.11, -7.9);
  b.group.add(coneCord, coneShade, bulb);

  // ════════════════════════════════════════════════════════════════
  // 7. HOLDING CELL / JAIL WING (x: 6.0..13.3, z: -10.2..10.2)
  // ════════════════════════════════════════════════════════════════
  // Dividing wall at x = 6.0 between Bullpen/Lobby and Jail Wing (wide open entry at z = 5.0!)
  b.addDoorwayWall(6.0, -10.4, 6.0, 10.4, MEZZ_Y, 0.28, jailWallMat, 0.74, 1.85, 2.42, {
    baseY: 0,
    trimColor: 0x2a313a,
    mapFloor: 0,
  });
  // Upper wire/glass overlook security wall between Mezzanine East edge and Jail Wing
  b.addGlassPartition(6.0, -10.4, 6.0, -3.6, 3.8, {
    baseY: MEZZ_Y,
    frameColor: 0x1e2530,
    glassTint: 0x8ea3b8,
    glassOpacity: 0.24,
    kneeWallHeight: 1.05,
    kneeWallMat: jailWallMat,
    mullionCount: 5,
  });
  // Upper concrete bulkhead over south jail entrance
  b.addWall(6.0, -3.6, 6.0, 10.4, H - MEZZ_Y, 0.28, jailWallMat, { baseY: MEZZ_Y, collide: false, mapFloor: 1 });

  // Illuminated amber warning bar & sign over Jail doorway from Bullpen
  const jailBarLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.9), makeEmissiveMat(0xf59e0b, 1.7));
  jailBarLight.position.set(5.82, 2.58, 5.0);
  b.group.add(jailBarLight);
  addWallLabel(b, 'b99_jail_entry', 'HOLDING & BOOKING', 'CELLS 01 & 02  →', 5.84, 2.94, 5.0, -Math.PI / 2, 1.9, 0.42, '#0f172a', '#f59e0b');

  // Heavy Concrete Holding Cell Enclosure Walls & Dark Slab Ceiling (y = 3.5m)
  b.addWall(8.6, -9.85, 13.35, -9.85, 3.55, 0.26, jailWallMat, { mapFloor: 0 }); // Cell 1 North wall
  b.addWall(8.6, -3.6, 13.35, -3.6, 3.55, 0.28, jailWallMat, { mapFloor: 0 });   // Divider between Cell 1 & 2
  b.addWall(8.6, 2.65, 13.35, 2.65, 3.55, 0.26, jailWallMat, { mapFloor: 0 });    // Cell 2 South wall
  // Solid security ceiling slab above both holding cells (walkable visually dark cap)
  b.addBox(4.95, 0.18, 12.85, 10.95, 3.52, -3.6, jailWallMat, { castShadow: true });

  // ── HOLDING CELL 1 (x: 8.6..13.2, z: -9.8..-3.8) ──
  buildVerticalBarsPanel(b, 8.6, -9.85, 8.6, -7.48, 0, 3.45, jailBarMat, true, 0);
  buildVerticalBarsPanel(b, 8.6, -6.12, 8.6, -3.6, 0, 3.45, jailBarMat, true, 0);
  // Transom bars above gate
  buildVerticalBarsPanel(b, 8.6, -7.48, 8.6, -6.12, 2.34, 1.12, jailBarMat, false, 0);
  // Interactive Sliding Barred Steel Gate #1!
  b.addSwingingDoor({
    id: 'b99_cell_1_gate',
    label: 'Holding Cell 1 Gate',
    x: 8.6,
    y: 0,
    z: -6.8,
    rotationY: Math.PI / 2,
    width: 1.36,
    height: 2.32,
    bars: true,
    sliding: true,
    slideOffset: 1.24,
    metalSfx: true,
    color: 0x2a313a,
  });
  addWallLabel(b, 'b99_cell1_lbl', 'CELL 01', 'HOLDING', 8.48, 2.75, -6.8, -Math.PI / 2, 1.05, 0.34, '#111827', '#f59e0b');
  // Inside Cell 1: bolted steel bench + blanket + toilet/sink + caged bulb + Doug Judy etching
  b.addBox(2.5, 0.08, 0.56, 11.2, 0.46, -9.28, brushedSteelMat, { collide: true });
  b.addBox(0.14, 0.44, 0.48, 10.2, 0.22, -9.28, darkSteelMat);
  b.addBox(0.14, 0.44, 0.48, 12.2, 0.22, -9.28, darkSteelMat);
  b.addBox(0.68, 0.09, 0.46, 12.0, 0.54, -9.28, makeFabricMat(0x475569, 0x94a3b8, 0.9));
  b.group.add(b.models.spawnModel('toilet_vanity', { position: [13.04, 0, -4.5], rotationY: -Math.PI / 2, scale: 0.78, tint: 0x9aa4b2 }));
  b.addCollider(12.64, 13.36, -4.95, -4.05, 0, 1.1);
  addWallLabel(b, 'b99_judy_etch', 'DOUG JUDY', 'WAS HERE (AGAIN)', 13.26, 1.55, -6.8, -Math.PI / 2, 1.2, 0.36, '#334155', '#e2e8f0');

  const cellBulb1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), makeEmissiveMat(0xfff1cc, 2.2));
  cellBulb1.position.set(10.8, 3.28, -6.8);
  const cellCage1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 8, 1, true), darkSteelMat);
  cellCage1.position.set(10.8, 3.3, -6.8);
  b.group.add(cellBulb1, cellCage1);

  // ── HOLDING CELL 2 (x: 8.6..13.2, z: -3.4..2.6) ──
  buildVerticalBarsPanel(b, 8.6, -3.6, 8.6, -1.08, 0, 3.45, jailBarMat, true, 0);
  buildVerticalBarsPanel(b, 8.6, 0.28, 8.6, 2.65, 0, 3.45, jailBarMat, true, 0);
  buildVerticalBarsPanel(b, 8.6, -1.08, 8.6, 0.28, 2.34, 1.12, jailBarMat, false, 0);
  // Interactive Sliding Barred Steel Gate #2!
  b.addSwingingDoor({
    id: 'b99_cell_2_gate',
    label: 'Holding Cell 2 Gate',
    x: 8.6,
    y: 0,
    z: -0.4,
    rotationY: Math.PI / 2,
    width: 1.36,
    height: 2.32,
    bars: true,
    sliding: true,
    slideOffset: 1.24,
    metalSfx: true,
    color: 0x2a313a,
  });
  addWallLabel(b, 'b99_cell2_lbl', 'CELL 02', 'GENERAL', 8.48, 2.75, -0.4, -Math.PI / 2, 1.05, 0.34, '#111827', '#f59e0b');
  // Inside Cell 2: bolted bench + toilet/sink + caged bulb
  b.addBox(2.5, 0.08, 0.56, 11.2, 0.46, 2.08, brushedSteelMat, { collide: true });
  b.addBox(0.14, 0.44, 0.48, 10.2, 0.22, 2.08, darkSteelMat);
  b.addBox(0.14, 0.44, 0.48, 12.2, 0.22, 2.08, darkSteelMat);
  b.group.add(b.models.spawnModel('toilet_vanity', { position: [13.04, 0, -2.55], rotationY: -Math.PI / 2, scale: 0.78, tint: 0x9aa4b2 }));
  b.addCollider(12.64, 13.36, -3.0, -2.1, 0, 1.1);

  const cell2BulbMat = makeEmissiveMat(0xfff1cc, 2.1);
  const cellBulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cell2BulbMat);
  cellBulb2.position.set(10.8, 3.28, -0.4);
  b.group.add(cellBulb2);

  // ── BOOKING DESK & MUGSHOT HEIGHT-CHART WALL (keeps b99_jail spawn x:7.45, z:5.2 wide open!) ──
  b.addBox(0.96, 0.96, 2.25, 7.45, 0.48, 7.95, woodWalnutMat, { collide: true });
  b.addBox(1.04, 0.06, 2.34, 7.45, 0.98, 7.95, brushedSteelMat);
  b.group.add(b.models.spawnModel('monitor_pc', { position: [7.4, 1.01, 7.55], rotationY: -Math.PI / 2, scale: 0.9 }));
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.055, 14), brassMat);
  bell.position.set(7.75, 1.04, 8.6);
  b.group.add(bell);
  b.addInteractable({
    id: 'b99_booking_bell',
    label: 'Booking Desk Bell',
    actionHint: 'Ring Bell',
    object: bell,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('clink');
      ic.showToast('Booking Desk', 'Please empty your pockets and stand by the height chart!', 2.6);
    },
  });

  // Iconic Striped Mugshot Height-Chart Wall on East side (5'0" - 6'6")
  b.addFramedArt({
    key: 'b99_mugshot_chart',
    x: 13.26,
    y: 1.52,
    z: 6.75,
    w: 2.55,
    h: 2.6,
    rotationY: -Math.PI / 2,
    resW: 640,
    resH: 640,
    frameColor: 0x1e2530,
    emissive: 0.12,
    draw: (c, cw, ch) => {
      c.fillStyle = '#e8ecf1';
      c.fillRect(0, 0, cw, ch);
      // Blue NYPD header band
      c.fillStyle = '#0f2c5c';
      c.fillRect(0, 0, cw, 112);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('BOOKING · 99TH PRECINCT', cw / 2, 52);
      c.fillStyle = '#f5d273';
      c.font = 'bold 20px monospace';
      c.fillText('NEW YORK CITY POLICE DEPT', cw / 2, 86);

      // Height lines 6'6" down to 5'0"
      const labels = ['6\'6"', '6\'4"', '6\'2"', '6\'0"', '5\'10"', '5\'8"', '5\'6"', '5\'4"', '5\'2"', '5\'0"'];
      labels.forEach((lbl, idx) => {
        const y = 148 + idx * 48;
        c.strokeStyle = idx % 2 === 0 ? '#1e293b' : '#64748b';
        c.lineWidth = idx % 2 === 0 ? 4 : 2;
        c.beginPath();
        c.moveTo(86, y);
        c.lineTo(cw - 86, y);
        c.stroke();

        c.fillStyle = '#0f172a';
        c.font = 'bold 22px monospace';
        c.textAlign = 'left';
        c.fillText(lbl, 16, y + 7);
        c.textAlign = 'right';
        c.fillText(lbl, cw - 16, y + 7);
      });
    },
  });

  // Tripod Camera facing the mugshot chart (interactive flash!)
  const camTripod = new THREE.Group();
  camTripod.position.set(10.65, 0, 6.75);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 1.48, 6), darkSteelMat);
    const a = (i * Math.PI * 2) / 3;
    leg.position.set(Math.cos(a) * 0.22, 0.72, Math.sin(a) * 0.22);
    leg.rotation.z = Math.cos(a) * 0.24;
    leg.rotation.x = -Math.sin(a) * 0.24;
    camTripod.add(leg);
  }
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), makeMetalMat(0x1f252e, 0.35, 0.72));
  camBody.position.set(0, 1.48, 0);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.14, 14), brushedSteelMat);
  camLens.rotation.z = Math.PI / 2;
  camLens.position.set(0.16, 1.48, 0);
  camTripod.add(camBody, camLens);
  b.group.add(camTripod);

  const mugshotFlash = b.addPointLight(11.6, 2.35, 6.75, 0xffffff, 0, 9, 2);
  let flashTimer = 0;
  b.addInteractable({
    id: 'b99_mugshot_cam',
    label: 'Booking Mugshot Camera',
    actionHint: 'Snap Mugshot Flash',
    object: camTripod,
    maxDistance: 3.6,
    onInteract: (ic) => {
      flashTimer = 0.55;
      ic.playSfx('spark');
      ic.showToast('Mugshot Taken!', 'Stand against the 5\'0"–6\'6" chart for Photo Mode!', 2.6);
    },
  });

  // ════════════════════════════════════════════════════════════════
  // 8. WALKABLE STAIRCASE & 2ND-FLOOR MEZZANINE (y = 3.6m)
  // ════════════════════════════════════════════════════════════════
  b.addStaircase({
    startX: -5.6,
    startZ: 4.2,
    axis: 'z',
    direction: -1,
    width: 1.65,
    runLength: 7.4,
    startY: 0,
    endY: MEZZ_Y,
    steps: 18,
    treadColor: 0x7a593c,
    railColor: 0x1e2530,
    sideWalls: false,
  });
  // Connecting top landing lip bridging stair end (z=-3.2) seamlessly onto north mezzanine deck (z=-3.6)
  b.addFloor(1.88, 0.4, -5.6, MEZZ_Y, -3.4, mezzFloorMat, true);
  // Arch stanchion sign at the foot of the stairs (grounded cleanly to floor!)
  b.addBox(0.06, 2.38, 0.06, -6.46, 1.19, 4.35, darkSteelMat);
  b.addBox(0.06, 2.38, 0.06, -4.74, 1.19, 4.35, darkSteelMat);
  b.addBox(1.82, 0.08, 0.08, -5.6, 2.38, 4.35, darkSteelMat);
  b.addBox(1.48, 0.4, 0.04, -5.6, 2.22, 4.37, darkSteelMat, { castShadow: false });
  addWallLabel(b, 'b99_upstairs_sign', '↑ FLOOR 2', 'EVIDENCE · LT OFFICE', -5.6, 2.22, 4.41, 0, 1.45, 0.36, '#0f172a', '#0ea5e9');

  // Support posts under north edge of mezzanine clear of Briefing doorway
  b.addBox(0.22, MEZZ_Y, 0.22, -6.58, MEZZ_Y / 2, -3.6, darkSteelMat, { collide: true });
  b.addBox(0.22, MEZZ_Y, 0.22, -4.62, MEZZ_Y / 2, -3.6, darkSteelMat, { collide: true });

  // ── 2ND-FLOOR MEZZANINE SLABS (registerPlatform = true!) ──
  // North Mezzanine Deck: x: -13.2..5.8, z: -10.32..-3.6
  b.addFloor(19.0, 6.72, -3.7, MEZZ_Y, -6.96, mezzFloorMat, true);
  // West Upper Catwalk: x: -13.33..-7.6, z: -3.6..7.0
  b.addFloor(5.73, 10.6, -10.465, MEZZ_Y, 1.7, mezzFloorMat, true);

  // Dark steel trim fascia lip split cleanly around stair opening (x: -6.54..-4.66)
  b.addBox(1.06, 0.22, 0.14, -7.07, MEZZ_Y - 0.11, -3.6, darkSteelMat, { castShadow: false });
  b.addBox(10.46, 0.22, 0.14, 0.57, MEZZ_Y - 0.11, -3.6, darkSteelMat, { castShadow: false });
  b.addBox(0.14, 0.22, 10.6, -7.6, MEZZ_Y - 0.11, 1.7, darkSteelMat, { castShadow: false });
  b.addBox(5.73, 0.22, 0.14, -10.465, MEZZ_Y - 0.11, 7.0, darkSteelMat, { castShadow: false });

  // Steel safety railings along open mezzanine overlooks (mapFloor: 1!)
  const addRailing = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    const angle = Math.atan2(dz, dx);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const rg = new THREE.Group();
    rg.position.set(cx, MEZZ_Y, cz);
    rg.rotation.y = -angle;

    const topR = new THREE.Mesh(new THREE.BoxGeometry(len, 0.055, 0.065), darkSteelMat);
    topR.position.y = 1.04;
    const midR = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.045), darkSteelMat);
    midR.position.y = 0.56;
    const kick = new THREE.Mesh(new THREE.BoxGeometry(len, 0.11, 0.05), darkSteelMat);
    kick.position.y = 0.055;
    rg.add(topR, midR, kick);

    const posts = Math.max(2, Math.floor(len / 0.95));
    for (let i = 0; i <= posts; i++) {
      const px = -len / 2 + (len * i) / posts;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.04, 0.045), darkSteelMat);
      post.position.set(px, 0.52, 0);
      rg.add(post);
    }
    b.group.add(rg);

    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const hx = (len * cos + 0.1 * sin) / 2;
    const hz = (len * sin + 0.1 * cos) / 2;
    b.addCollider(cx - hx, cx + hx, cz - hz, cz + hz, MEZZ_Y, MEZZ_Y + 1.2);
    b.mapWalls.push({ x1, z1, x2, z2, color: '#38bdf8', floor: 1 });
  };
  addRailing(-7.6, -3.6, -6.54, -3.6); // West connector beside stairs
  // Opening x: -6.54 .. -4.66 left completely open for top of stairs!
  addRailing(-6.54, -3.6, -6.54, -3.2); // West side guardrail flanking stair landing
  addRailing(-4.66, -3.6, -4.66, -3.2); // East side guardrail flanking stair landing
  addRailing(-4.66, -3.6, 5.8, -3.6);  // Wide North Mezzanine overlook
  addRailing(-7.6, -3.6, -7.6, 7.0);   // West Catwalk East overlook
  addRailing(-13.2, 7.0, -7.6, 7.0);   // West Catwalk South edge overlook

  // ── 2ND FLOOR: EVIDENCE LOCKUP CAGE (x: -3.2..0.2, z: -10.2..-6.6) ──
  buildVerticalBarsPanel(b, -3.2, -10.3, -3.2, -6.6, MEZZ_Y, 3.0, jailBarMat, true, 1);
  buildVerticalBarsPanel(b, 0.2, -10.3, 0.2, -6.6, MEZZ_Y, 3.0, jailBarMat, true, 1);
  buildVerticalBarsPanel(b, -3.2, -6.6, -2.18, -6.6, MEZZ_Y, 3.0, jailBarMat, true, 1);
  buildVerticalBarsPanel(b, -0.82, -6.6, 0.2, -6.6, MEZZ_Y, 3.0, jailBarMat, true, 1);
  buildVerticalBarsPanel(b, -2.18, -6.6, -0.82, -6.6, MEZZ_Y + 2.34, 0.66, jailBarMat, false, 1);
  // Sliding barred lockup gate!
  b.addSwingingDoor({
    id: 'b99_evidence_gate',
    label: 'Evidence Lockup Cage Gate',
    x: -1.5,
    y: MEZZ_Y,
    z: -6.6,
    width: 1.36,
    height: 2.32,
    bars: true,
    sliding: true,
    slideOffset: 1.15,
    metalSfx: true,
    color: 0x2a313a,
  });
  addWallLabel(b, 'b99_ev_sign', 'EVIDENCE LOCKUP', 'AUTHORIZED ONLY · HEIST VAULT', -1.5, MEZZ_Y + 2.66, -6.54, 0, 2.35, 0.4, '#0f172a', '#f59e0b');

  // ★ EASTER EGG #1: b99_heist — Glowing Halloween Heist Crown & Cummerbund
  b.addBox(0.76, 1.02, 0.76, -1.5, MEZZ_Y + 0.51, -7.2, darkSteelMat, { collide: true });
  b.addBox(0.84, 0.06, 0.84, -1.5, MEZZ_Y + 1.04, -7.2, makeFabricMat(0x7f1d1d, 0xf87171, 0.85));

  const heistTrophy = new THREE.Group();
  heistTrophy.position.set(-1.5, MEZZ_Y + 1.24, -7.2);
  // Velvet red cummerbund sash wrapped at base
  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.055, 10, 24),
    makeFabricMat(0x991b1b, 0xfca5a5, 0.78)
  );
  sash.rotation.x = Math.PI / 2;
  sash.position.y = -0.14;
  // Glowing golden Halloween Heist Crown
  const crownBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.14, 0.14, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf5b942,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.75,
      metalness: 0.92,
      roughness: 0.18,
      side: THREE.DoubleSide,
    })
  );
  heistTrophy.add(sash, crownBase);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), brassMat);
    spike.position.set(Math.cos(a) * 0.145, 0.14, Math.sin(a) * 0.145);
    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      makeEmissiveMat(i % 2 === 0 ? 0x38bdf8 : 0xef4444, 2.2)
    );
    jewel.position.set(Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16);
    heistTrophy.add(spike, jewel);
  }
  b.group.add(heistTrophy);
  const heistBeacon = b.addEggBeacon(-1.5, MEZZ_Y + 1.85, -7.2, 0xf6b73c);

  b.addInteractable({
    id: 'b99_heist_int',
    label: 'Halloween Heist Crown & Cummerbund',
    actionHint: 'Collect Easter Egg',
    object: heistTrophy,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('b99_heist', 'Halloween Heist Crown & Cummerbund', SHOW_TITLE);
      ic.openInspect({
        id: 'egg_heist',
        showTitle: SHOW_TITLE,
        title: 'The Cummerbund & Crown',
        quote: '“I AM AN AMAZING DETECTIVE / GENIUS!”',
        description:
          'Locked securely on the 2nd-floor Evidence Cage (allegedly). A sparkling championship crown paired with the crimson cummerbund that started the precinct’s fiercest annual tradition.',
        accent: '#f59e0b',
      });
    },
  });

  // ── 2ND FLOOR: LIEUTENANT'S GLASS UPPER OFFICE (x: -13.2..-7.8, z: -10.2..-5.8) ──
  b.addGlassPartition(-7.8, -10.3, -7.8, -5.8, 3.0, {
    baseY: MEZZ_Y,
    frameColor: 0x222933,
    glassTint: 0xdceeff,
    glassOpacity: 0.25,
    kneeWallHeight: 0.85,
    kneeWallMat: woodWalnutMat,
    mullionCount: 3,
  });
  b.addGlassPartition(-13.2, -5.8, -9.45, -5.8, 3.0, {
    baseY: MEZZ_Y,
    frameColor: 0x222933,
    glassTint: 0xdceeff,
    glassOpacity: 0.25,
    kneeWallHeight: 0.85,
    kneeWallMat: woodWalnutMat,
    mullionCount: 2,
  });
  b.addGlassPartition(-8.08, -5.8, -7.8, -5.8, 3.0, {
    baseY: MEZZ_Y,
    frameColor: 0x222933,
    glassTint: 0xdceeff,
    glassOpacity: 0.25,
    mullionCount: 1,
    collide: false,
  });
  b.addSwingingDoor({
    id: 'b99_lt_door',
    label: "Lieutenant's Upper Office Door",
    x: -8.76,
    y: MEZZ_Y,
    z: -5.8,
    width: 1.34,
    height: 2.26,
    color: 0x2c2018,
    glass: true,
    openAngle: -Math.PI * 0.48,
  });
  // Inside LT Office
  b.addBox(1.85, 0.06, 0.88, -10.6, MEZZ_Y + 0.74, -8.2, woodWalnutMat, { collide: true });
  b.addBox(1.68, 0.7, 0.74, -10.6, MEZZ_Y + 0.35, -8.2, darkWoodMat);
  b.group.add(
    b.models.spawnModel('exec_chair', { position: [-10.6, MEZZ_Y, -9.05], rotationY: 0, tint: 0x2a2f3a }),
    b.models.spawnModel('monitor_pc', { position: [-10.85, MEZZ_Y + 0.77, -8.25], rotationY: Math.PI, scale: 0.9 }),
    b.models.spawnModel('desk_lamp', { position: [-9.95, MEZZ_Y + 0.77, -8.25], rotationY: Math.PI - 0.5, scale: 0.9 }),
    b.models.spawnModel('potted_plant', { position: [-12.5, MEZZ_Y, -9.45], scale: 1.1 })
  );
  addWallLabel(b, 'b99_lt_plaque', 'AMAZING DETECTIVE', '— / GENIUS —', -10.6, MEZZ_Y + 2.05, -10.26, 0, 1.8, 0.56, '#1e293b', '#f59e0b');

  // ── 2ND FLOOR: RECORDS & TALL GRAY FILE CABINETS (x: 0.8..5.5, z: -10.2..-5.0) ──
  for (let i = 0; i < 6; i++) {
    buildFilingCabinet(b, 1.2 + i * 0.78, MEZZ_Y, -9.85, 0, grayCabinetMat, brushedSteelMat);
  }
  b.addCollider(0.85, 5.45, -10.2, -9.52, MEZZ_Y, MEZZ_Y + 1.55);

  // Two upper analyst desks + cold case boxes
  buildDetectiveDesk(b, {
    id: 'upper_1',
    x: 2.25,
    y: MEZZ_Y,
    z: -6.8,
    facing: 'north',
    deskMat: deskTopMat,
    frameMat: grayCabinetMat,
    chairTint: 0x3b4858,
    label: 'Upper Records Desk',
    quote: '“Cold cases archived from 1986–2014.”',
    description: 'Stacks of banker boxes containing decades of Brooklyn precinct incident reports and one misplaced pizza menu from 1997.',
  });
  // Stacked cardboard archive boxes
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xbda17c, roughness: 0.85 });
  b.addBox(0.46, 0.34, 0.52, 4.5, MEZZ_Y + 0.17, -6.5, boxMat, { collide: true });
  b.addBox(0.44, 0.32, 0.5, 4.52, MEZZ_Y + 0.5, -6.48, boxMat);
  b.addBox(0.48, 0.34, 0.52, 5.1, MEZZ_Y + 0.17, -6.5, boxMat, { collide: true });

  // ── WEST UPPER CATWALK FURNISHINGS (x: -13.2..-8.4, z: -5.2..6.6) ──
  for (const cz of [-4.2, -3.2, -2.2, 1.4, 2.4, 3.4]) {
    buildFilingCabinet(b, -12.82, MEZZ_Y, cz, Math.PI / 2, grayCabinetMat, brushedSteelMat);
  }
  b.addCollider(-13.2, -12.48, -4.6, -1.8, MEZZ_Y, MEZZ_Y + 1.55);
  b.addCollider(-13.2, -12.48, 1.0, 3.8, MEZZ_Y, MEZZ_Y + 1.55);
  buildFullBookshelf(b, -13.02, MEZZ_Y, -0.4, Math.PI / 2, 1.8, 2.15, 0.36, 'walnut', 2);
  b.addCollider(-13.28, -12.78, -1.35, 0.55, MEZZ_Y, MEZZ_Y + 2.15);
  // Copy machine station at south end of West catwalk
  b.addBox(0.75, 1.02, 0.86, -12.55, MEZZ_Y + 0.51, 5.15, makeMetalMat(0x94a3b8, 0.45, 0.35), { collide: true });
  b.addBox(0.66, 0.08, 0.78, -12.55, MEZZ_Y + 1.06, 5.15, darkSteelMat);
  b.group.add(b.models.spawnModel('potted_plant', { position: [-8.35, MEZZ_Y, 6.25], scale: 1.15 }));

  // Subtle decorative NYPD banner suspended cleanly from the z=-3.0 overhead steel truss!
  b.addBox(0.035, 0.62, 0.035, -1.0, 6.72, -3.0, darkSteelMat, { castShadow: false });
  b.addBox(0.035, 0.62, 0.035, 1.8, 6.72, -3.0, darkSteelMat, { castShadow: false });
  b.addBox(3.86, 0.82, 0.05, 0.4, 6.05, -3.03, darkSteelMat, { castShadow: false });
  addWallLabel(b, 'b99_truss_banner', '99TH PRECINCT', 'NINE-NINE!!', 0.4, 6.05, -3.0, 0, 3.8, 0.76, '#0c2345', '#f5d273');

  // Red brick accent trim strip along mezzanine north wall
  b.addBox(19.0, 0.65, 0.06, -3.7, MEZZ_Y + 0.32, -10.3, redBrickMat, { castShadow: false });
  b.addBox(19.0, 3.1, 0.05, -3.7, MEZZ_Y + 2.2, -10.31, upperPlasterMat, { castShadow: false });

  // ════════════════════════════════════════════════════════════════
  // 9. BALANCED MULTI-LAYER LIGHTING & MOODS
  // ════════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x3b4454, 1.12);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xffefd6, 1.85);
  key.position.set(-14, 15, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -16;
  key.shadow.camera.right = 16;
  key.shadow.camera.top = 13;
  key.shadow.camera.bottom = -13;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 42;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key);

  // Physically based RectAreaLight fluorescent troffers & clerestory window glows
  b.addRectLight(-0.8, H - 1.3, 1.5, 5.5, 2.2, 0xf6f2e8, 3.6, [-0.8, 0, 1.5]);
  b.addRectLight(2.4, H - 1.3, 6.2, 4.5, 1.8, 0xf6f2e8, 2.8, [2.4, 0, 6.2]);
  b.addRectLight(10.0, H - 1.3, 5.8, 4.2, 1.8, 0xe8f1fa, 3.2, [10.0, 0, 5.8]);
  b.addRectLight(-13.0, 5.45, 0.2, 7.2, 2.0, 0xffe6bd, 3.8, [0, 2.2, 0.2]);

  // Practical PointLights for warm/cool room identity
  const plBullpen = b.addPointLight(0.2, 3.4, 1.4, 0xfff0d4, 7.2, 15, 1.6);
  const plLobby = b.addPointLight(0.65, 3.0, 8.6, 0xffe8c2, 6.0, 12, 1.7);
  const plHolt = b.addPointLight(-10.2, 2.85, -7.1, 0xffdfb0, 6.2, 10, 1.7);
  const plBrief = b.addPointLight(-10.2, 2.9, 0.2, 0xf3f6fc, 5.8, 10, 1.7);
  const plBreak = b.addPointLight(-10.4, 2.85, 7.2, 0xfff2dc, 6.2, 10, 1.7);
  const plInterr = b.addPointLight(3.92, 1.98, -7.9, 0xffdfa8, 9.0, 8, 1.8);
  const plObs = b.addPointLight(0.2, 2.4, -7.7, 0x7aaee0, 4.2, 8, 1.8);
  const plJailHall = b.addPointLight(10.2, 3.1, 5.8, 0xdfeeff, 7.0, 12, 1.6);
  const plCell1 = b.addPointLight(10.8, 2.95, -6.8, 0xf5e5c4, 5.8, 9, 1.7);
  const plCell2 = b.addPointLight(10.8, 2.95, -0.4, 0xf5e5c4, 5.8, 9, 1.7);
  const plHeist = b.addPointLight(-1.5, MEZZ_Y + 2.35, -7.2, 0xffd26a, 8.5, 9, 1.6);
  const plLt = b.addPointLight(-10.5, MEZZ_Y + 2.45, -8.0, 0xffe8c4, 6.0, 9, 1.7);

  // ── ZONES (multi-floor aware!) ──
  b.addZone('99th Lobby & Elevators', -4.2, 5.8, 6.2, 10.4, -0.5, 3.4);
  b.addZone('Detective Bullpen', -6.8, 5.8, -5.1, 6.2, -0.5, 3.4);
  b.addZone("Captain Holt's Office", -13.4, -7.2, -10.4, -4.0, -0.5, 3.4);
  b.addZone('Briefing Room', -13.4, -7.2, -3.7, 4.1, -0.5, 3.4);
  b.addZone('Break Room', -13.4, -7.2, 4.3, 10.4, -0.5, 3.4);
  b.addZone('Observation Room', -2.0, 1.8, -10.4, -5.2, -0.5, 3.4);
  b.addZone('Interrogation Room B', 1.8, 5.8, -10.4, -5.2, -0.5, 3.4);
  b.addZone('Holding Cell 1', 8.6, 13.4, -9.9, -3.6, -0.5, 3.5);
  b.addZone('Holding Cell 2', 8.6, 13.4, -3.6, 2.7, -0.5, 3.5);
  b.addZone('Booking & Holding Wing', 6.0, 13.4, -10.4, 10.4, -0.5, 7.6);
  b.addZone('Evidence Lockup (F2)', -3.2, 0.2, -10.4, -6.6, 3.1, 7.6);
  b.addZone("Lieutenant's Office (F2)", -13.4, -7.8, -10.4, -5.8, 3.1, 7.6);
  b.addZone('Mezzanine Catwalk (F2)', -13.4, 5.8, -10.4, 7.2, 3.1, 7.6);

  // ── TOUR KEYFRAMES ──
  b.tourKeyframes.push(
    { position: { x: 0, y: 1.9, z: 8.6 }, lookAt: { x: 0.4, y: 2.0, z: -4.8 }, duration: 5.5, label: 'Entrance & Full Bullpen' },
    { position: { x: -3.4, y: 1.8, z: 2.0 }, lookAt: { x: -10.2, y: 1.6, z: -7.2 }, duration: 5.0, label: "Captain Holt's Glass Office" },
    { position: { x: 4.1, y: 1.7, z: -5.8 }, lookAt: { x: 3.4, y: 1.4, z: -8.6 }, duration: 4.5, label: 'Interrogation B & Mirror' },
    { position: { x: 9.2, y: 1.85, z: 5.4 }, lookAt: { x: 9.8, y: 1.5, z: -4.2 }, duration: 5.2, label: 'Booking & Barred Holding Cells' },
    { position: { x: -5.5, y: 2.6, z: 2.2 }, lookAt: { x: -3.2, y: 4.8, z: -6.8 }, duration: 4.8, label: 'Stairway to 2nd Floor' },
    { position: { x: -5.2, y: 5.1, z: -5.8 }, lookAt: { x: 2.4, y: 1.5, z: 2.2 }, duration: 5.5, label: 'Mezzanine Overlook & Heist Vault' }
  );

  // ── LIGHTING MOOD CONTROLLER ──
  const applyMood = (mood: LightingMood) => {
    const isDay = mood === 'day';
    const isGolden = mood === 'golden';
    hemi.intensity = isDay ? 1.25 : isGolden ? 0.98 : 0.62;
    hemi.color.setHex(isDay ? 0xfff5e4 : isGolden ? 0xffd2a1 : 0x6f8db8);
    key.intensity = isDay ? 2.1 : isGolden ? 1.85 : 0.72;
    key.color.setHex(isDay ? 0xfff4df : isGolden ? 0xffb870 : 0x7da4e0);

    for (const pm of windowPaneMats) {
      pm.color.setHex(isDay ? 0xeef5ff : isGolden ? 0xffcf94 : 0x1e3562);
      pm.emissive.setHex(isDay ? 0xddeeff : isGolden ? 0xffab5e : 0x224075);
      pm.emissiveIntensity = isDay ? 0.85 : isGolden ? 0.92 : 0.45;
    }
    for (const sh of b.windowShafts) {
      const m = sh.material as THREE.MeshBasicMaterial;
      m.color.setHex(isDay ? 0xfff0d4 : isGolden ? 0xffb866 : 0x3b5998);
      m.opacity = isDay ? 0.052 : isGolden ? 0.088 : 0.025;
    }

    const interiorBoost = isDay ? 1.0 : isGolden ? 1.12 : 1.32;
    plBullpen.intensity = 7.0 * interiorBoost;
    plLobby.intensity = 5.8 * interiorBoost;
    plHolt.intensity = 6.0 * interiorBoost;
    plBrief.intensity = 5.6 * interiorBoost;
    plBreak.intensity = 6.0 * interiorBoost;
    plInterr.intensity = isDay ? 8.5 : isGolden ? 9.5 : 11.5;
    plObs.intensity = isDay ? 3.8 : 4.8;
    plJailHall.intensity = 6.8 * interiorBoost;
    plCell1.intensity = 5.8 * interiorBoost;
    plHeist.intensity = isDay ? 8.0 : isGolden ? 9.5 : 12.0;
    plLt.intensity = 5.8 * interiorBoost;
  };
  applyMood(ctx.initialMood);

  return {
    id: 'b99',
    title: '99th Precinct & Holding Jail',
    showBadge: 'BROOKLYN NINE-NINE · 2 FLOORS',
    accent: ACCENT_HEX,
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -13.5, maxX: 13.5, minZ: -10.5, maxZ: 10.5 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 0.94,
      saturation: 1.08,
      contrast: 1.06,
      tint: [1.01, 1.0, 0.99],
      vignette: 0.22,
      bloomStrength: 0.14,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0x2a3340, golden: 0x332824, night: 0x101724 },
    fogDensity: 0.0085,
    backgroundColor: { day: 0x222a36, golden: 0x261e1d, night: 0x0c111c },
    envIntensity: { day: 0.88, golden: 0.84, night: 0.68 },
    applyMood,
    update(dt, elapsed, mood) {
      b.updateCommon(dt, elapsed);

      // Slow ceiling fans
      fan1.rotation.y += dt * 1.15;
      fan2.rotation.y -= dt * 0.95;

      // Floating & rotating Halloween Heist Crown
      heistTrophy.rotation.y = elapsed * 0.65;
      heistTrophy.position.y = MEZZ_Y + 1.24 + Math.sin(elapsed * 2.1) * 0.045;

      // Pulsing Easter egg beacons
      const pulse = Math.sin(elapsed * 3.0) * 0.05;
      heistBeacon.rotation.y = elapsed * 1.4;
      heistBeacon.position.y = MEZZ_Y + 1.85 + pulse;
      cheddarBeacon.rotation.y = elapsed * 1.4;
      cheddarBeacon.position.y = 2.74 + pulse;
      yogurtBeacon.rotation.y = elapsed * 1.4;
      yogurtBeacon.position.y = 1.98 + pulse;
      lineupBeacon.rotation.y = elapsed * 1.4;
      lineupBeacon.position.y = 1.24 + pulse;

      // Reel-to-reel audio tape deck animation
      const reelSpeed = recorderPlaying ? 2.4 : 0;
      leftReel.rotation.y += dt * reelSpeed;
      rightReel.rotation.y += dt * reelSpeed * 0.92;
      recLedMat.emissiveIntensity = recorderPlaying ? 1.4 + Math.sin(elapsed * 5.2) * 0.8 : 0.18;

      // Live wall clock hands
      secPivot.rotation.z = -elapsed * ((Math.PI * 2) / 60);
      minPivot.rotation.z = -elapsed * ((Math.PI * 2) / 3600) - 1.1;
      hourPivot.rotation.z = -2.4;

      // Subtle amber elevator floor indicator sweep
      elevLeds.forEach((mat, idx) => {
        mat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.0 + idx * 1.8) * 0.55;
      });

      // Gentle institutional bulb shimmer in Cell 2
      const baseCell = mood === 'night' ? 7.6 : 5.8;
      const flicker = Math.sin(elapsed * 19.0) > 0.94 ? 0.68 : 1.0;
      plCell2.intensity = baseCell * flicker;
      cell2BulbMat.emissiveIntensity = 2.0 * flicker;

      // Booking mugshot camera flash fade-out
      if (flashTimer > 0) {
        flashTimer = Math.max(0, flashTimer - dt);
        mugshotFlash.intensity = flashTimer > 0.35 ? 26.0 : (flashTimer / 0.35) * 18.0;
      } else {
        mugshotFlash.intensity = 0;
      }
    },
  };
}
