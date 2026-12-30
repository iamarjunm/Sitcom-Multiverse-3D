import * as THREE from 'three';
import type { BuiltSet, LightingMood } from '@/types/sitcom';
import { SetBuilder, type SetBuildContext } from '@/engine/core/setHelpers';
import {
  makeBrickMat,
  makeCarpetMat,
  makeEmissiveMat,
  makeFabricMat,
  makeGlassMat,
  makeMarbleMat,
  makeMetalMat,
  makePlasterMat,
  makeWoodMat,
} from '@/engine/core/materials';
import { createSignTexture } from '@/engine/core/pbrTextures';

function tintAll(root: THREE.Object3D, hex: number, emissiveHex?: number, emissiveIntensity = 0): void {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      const m = child.material.clone();
      m.color.setHex(hex);
      if (emissiveHex !== undefined) {
        m.emissive.setHex(emissiveHex);
        m.emissiveIntensity = emissiveIntensity;
      }
      child.material = m;
    }
  });
}

function makePedestal(b: SetBuilder, x: number, z: number, accent: number, topY = 0.92, r = 0.22, baseY = 0): number {
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.04, r + 0.06, 0.05, 18),
    makeMetalMat(0x1e222b, 0.35, 0.72)
  );
  base.position.set(x, baseY + 0.025, z);
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.76, r * 0.84, topY - 0.1, 18),
    makePlasterMat('#1d222d', 1, 1, 0.45)
  );
  col.position.set(x, baseY + 0.05 + (topY - 0.1) / 2, z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.82, 0.011, 8, 22),
    makeEmissiveMat(accent, 1.55)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, baseY + topY - 0.05, z);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.055, 18), makeMarbleMat(true, 1, 1));
  cap.position.set(x, baseY + topY - 0.028, z);
  b.group.add(base, col, ring, cap);
  b.addCollider(x - r - 0.04, x + r + 0.04, z - r - 0.04, z + r + 0.04, baseY, baseY + topY + 0.45);
  return baseY + topY;
}

function addGoldenPineapple(parent: THREE.Group, x: number, y: number, z: number): void {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.42,
      metalness: 0.12,
      emissive: new THREE.Color(0x854d0e),
      emissiveIntensity: 0.25,
    })
  );
  body.scale.set(0.88, 1.32, 0.88);
  body.position.y = 0.14;
  grp.add(body);
  const leafMat = makeFabricMat(0x16a34a, 0x4ade80, 0.6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.17, 5), leafMat);
    leaf.position.set(Math.cos(a) * 0.035, 0.34, Math.sin(a) * 0.035);
    leaf.rotation.set(Math.sin(a) * 0.45, a, -Math.cos(a) * 0.45);
    grp.add(leaf);
  }
  parent.add(grp);
}

function addMiniCrown(parent: THREE.Group, x: number, y: number, z: number): void {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const gold = makeMetalMat(0xf6c445, 0.2, 0.94);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 20), gold);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.04;
  grp.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), gold);
    spike.position.set(Math.cos(a) * 0.1, 0.11, Math.sin(a) * 0.1);
    grp.add(spike);
  }
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), makeEmissiveMat(0x38bdf8, 1.7));
  jewel.position.set(0, 0.08, 0.11);
  grp.add(jewel);
  parent.add(grp);
}

function addYellowUmbrella(b: SetBuilder, x: number, z: number): void {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  const brass = makeMetalMat(0xdcb45c, 0.25, 0.9);
  const yellow = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.46,
    emissive: new THREE.Color(0xeab308),
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.36, 16), brass);
  stand.position.y = 0.18;
  const umb = new THREE.Group();
  umb.position.set(0, 0.12, 0);
  umb.rotation.z = -0.14;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 8), makeMetalMat(0x2d241c, 0.5, 0.3));
  shaft.position.y = 0.52;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 12, 1, true), yellow);
  canopy.position.y = 1.02;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.12, 8), brass);
  tip.position.y = 1.24;
  umb.add(shaft, canopy, tip);
  grp.add(stand, umb);
  b.group.add(grp);
  b.addCollider(x - 0.18, x + 0.18, z - 0.18, z + 0.18, 0, 1.25);
}

/** Builds a walk-in themed pavilion cabin protruding 2.6m into the grand Stage 99 concourse */
function buildCabinShell(
  b: SetBuilder,
  opts: {
    cx: number;
    cz: number;
    rotY: number;
    width: number;
    depth: number;
    height: number;
    wallMat: THREE.Material;
    trimMat: THREE.Material;
    floorMat: THREE.Material;
    accent: number;
    signTitle: string;
    signSub: string;
  }
): { toWorld: (lx: number, ly: number, lz: number) => [number, number, number] } {
  const { cx, cz, rotY, width, depth, height, wallMat, trimMat, floorMat, accent } = opts;
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cos + lz * sin,
    ly,
    cz - lx * sin + lz * cos,
  ];

  const fMat = floorMat as THREE.Material & {
    polygonOffset?: boolean;
    polygonOffsetFactor?: number;
    polygonOffsetUnits?: number;
  };
  fMat.polygonOffset = true;
  fMat.polygonOffsetFactor = -2;
  fMat.polygonOffsetUnits = -4;
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.024, depth - 0.1), floorMat);
  floorMesh.position.set(cx, 0.012, cz);
  floorMesh.rotation.y = rotY;
  floorMesh.receiveShadow = true;
  b.group.add(floorMesh);

  const addSide = (sx: number) => {
    const [p1x, , p1z] = toWorld(sx, 0, -depth / 2);
    const [p2x, , p2z] = toWorld(sx, 0, depth / 2);
    b.addWall(p1x, p1z, p2x, p2z, height, 0.18, wallMat, { addBaseboard: true, baseboardColor: 0x1e222b });
    const [px, , pz] = toWorld(sx, 0, depth / 2);
    b.addBox(0.24, height + 0.12, 0.24, px, (height + 0.12) / 2, pz, trimMat, { collide: true, castShadow: false });
  };
  addSide(-width / 2);
  addSide(width / 2);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.22, depth + 0.36), trimMat);
  roof.position.set(cx, height + 0.11, cz);
  roof.rotation.y = rotY;
  roof.castShadow = false;
  roof.receiveShadow = true;
  b.group.add(roof);

  const [stripX, , stripZ] = toWorld(0, height - 0.02, depth / 2 + 0.15);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.055, 0.06), makeEmissiveMat(accent, 1.6));
  strip.position.set(stripX, height - 0.02, stripZ);
  strip.rotation.y = rotY;
  b.group.add(strip);

  const fasciaTex = createSignTexture(`hub_cabin_${opts.signTitle}`, 512, 112, (cctx, cw, ch) => {
    cctx.fillStyle = '#0f131b';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = `#${accent.toString(16).padStart(6, '0')}`;
    cctx.lineWidth = 7;
    cctx.strokeRect(5, 5, cw - 10, ch - 10);
    cctx.fillStyle = '#ffffff';
    cctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText(opts.signTitle, cw / 2, ch * 0.42);
    cctx.fillStyle = `#${accent.toString(16).padStart(6, '0')}`;
    cctx.font = '600 18px monospace';
    cctx.fillText(opts.signSub, cw / 2, ch * 0.78);
  });
  const [sx, , sz] = toWorld(0, height + 0.46, depth / 2 + 0.16);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.68, 0.08), trimMat);
  signBack.position.set(sx, height + 0.46, sz);
  signBack.rotation.y = rotY;
  b.group.add(signBack);
  const [fx, , fz] = toWorld(0, height + 0.46, depth / 2 + 0.21);
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.04, 0.6),
    new THREE.MeshStandardMaterial({
      map: fasciaTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: fasciaTex,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  signPlane.position.set(fx, height + 0.46, fz);
  signPlane.rotation.y = rotY;
  b.group.add(signPlane);

  const [lx, , lz] = toWorld(0, height - 0.35, 0.15);
  b.addPointLight(lx, height - 0.35, lz, accent, 4.2, 7.5);

  return { toWorld };
}

/** Adds an illuminated museum curator lectern plaque with inspect card */
function addCuratorLectern(
  b: SetBuilder,
  opts: {
    id: string;
    x: number;
    baseY: number;
    z: number;
    showTitle: string;
    title: string;
    quote: string;
    description: string;
    accent: string;
    accentHex: number;
    badgeLabel: string;
  }
): void {
  const grp = new THREE.Group();
  grp.position.set(opts.x, opts.baseY, opts.z);

  const darkWood = makeWoodMat('walnut', 1, 1, 0.45, 0.18);
  const brass = makeMetalMat(0xdcb45c, 0.24, 0.92);

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.26), brass);
  foot.position.set(0, 0.02, 0);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.96, 12), darkWood);
  post.position.set(0, 0.52, 0);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.035, 12), brass);
  collar.position.set(0, 0.98, 0);

  const head = new THREE.Group();
  head.position.set(0, 1.03, -0.02);
  head.rotation.x = -0.62;
  head.rotation.y = Math.PI;
  const backing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.028), darkWood);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.30, 0.018), brass);
  trim.position.set(0, 0, -0.008);

  const tex = createSignTexture(`museum_plaque_${opts.id}`, 384, 240, (cctx, cw, ch) => {
    cctx.fillStyle = '#0f131b';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = opts.accent;
    cctx.lineWidth = 8;
    cctx.strokeRect(8, 8, cw - 16, ch - 16);
    cctx.fillStyle = opts.accent;
    cctx.font = 'bold 20px monospace';
    cctx.textAlign = 'center';
    cctx.fillText(opts.badgeLabel, cw / 2, 48);
    cctx.fillStyle = '#f8fafc';
    cctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    cctx.fillText(opts.showTitle.toUpperCase(), cw / 2, 108);
    cctx.fillStyle = '#cbd5e1';
    cctx.font = '600 18px "Segoe UI", Arial, sans-serif';
    cctx.fillText(opts.title, cw / 2, 152);
    cctx.fillStyle = '#f6b73c';
    cctx.font = 'bold 17px monospace';
    cctx.fillText('[E] INSPECT CURATOR NOTE', cw / 2, 202);
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.24),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.24,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  face.position.set(0, 0, 0.016);
  head.add(trim, backing, face);

  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.014), makeEmissiveMat(opts.accentHex, 1.4));
  glow.position.set(0, 0.145, 0.025);
  head.add(glow);

  grp.add(foot, post, collar, head);
  b.group.add(grp);
  b.addCollider(opts.x - 0.19, opts.x + 0.19, opts.z - 0.17, opts.z + 0.17, opts.baseY, opts.baseY + 1.18);

  b.addInteractable({
    id: `museum_curator_${opts.id}`,
    label: `${opts.showTitle} — ${opts.title}`,
    actionHint: 'Read Curator Note',
    object: backing,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.openInspect({
        id: `museum_${opts.id}`,
        showTitle: opts.showTitle.toUpperCase(),
        title: opts.title,
        quote: opts.quote,
        description: opts.description,
        accent: opts.accent,
      });
    },
  });
}

/** Simple crisp poster drawing helper for gallery tribute artwork */
function drawMuseumPoster(
  cctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  bgTop: string,
  bgBot: string,
  accent: string,
  eyebrow: string,
  lines: string[],
  footer: string,
  motif: (c: CanvasRenderingContext2D, w: number, h: number, a: string) => void
): void {
  const g = cctx.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  cctx.fillStyle = g;
  cctx.fillRect(0, 0, cw, ch);

  // Inner gallery mat border
  cctx.strokeStyle = 'rgba(248,250,252,0.18)';
  cctx.lineWidth = 10;
  cctx.strokeRect(18, 18, cw - 36, ch - 36);
  cctx.strokeStyle = accent;
  cctx.lineWidth = 4;
  cctx.strokeRect(28, 28, cw - 56, ch - 56);

  motif(cctx, cw, ch, accent);

  cctx.fillStyle = accent;
  cctx.font = 'bold 20px monospace';
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';
  cctx.fillText(eyebrow, cw / 2, 68);

  cctx.fillStyle = '#f8fafc';
  const lineH = 44;
  const startY = ch * 0.62 - ((lines.length - 1) * lineH) / 2;
  cctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  lines.forEach((line, idx) => {
    cctx.fillText(line, cw / 2, startY + idx * lineH);
  });

  cctx.fillStyle = '#e2e8f0';
  cctx.font = '600 18px Georgia, serif';
  cctx.fillText(footer, cw / 2, ch - 52);
}

/** Builds a sleek frameless glass & brushed-brass safety balustrade along an axis-aligned span */
function addGlassRailing(
  b: SetBuilder,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  baseY: number,
  height = 1.05,
  postSpacing = 2.6
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.max(0.1, Math.hypot(dx, dz));
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const angle = Math.atan2(dz, dx);

  const brassMat = makeMetalMat(0xdcb45c, 0.24, 0.92);
  const glassMat = makeGlassMat(0xd8eeff, 0.20);

  const grp = new THREE.Group();
  grp.position.set(cx, baseY, cz);
  grp.rotation.y = -angle;

  // Low brass shoe channel
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.075), brassMat);
  shoe.position.set(0, 0.03, 0);
  grp.add(shoe);

  // Frameless glass sheet
  const glass = new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, height - 0.12, 0.024), glassMat);
  glass.position.set(0, 0.06 + (height - 0.12) / 2, 0);
  grp.add(glass);

  // Brushed brass top handrail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.055, 0.085), brassMat);
  rail.position.set(0, height - 0.027, 0);
  grp.add(rail);

  // Slim vertical brass stanchion posts
  const count = Math.max(1, Math.round(len / postSpacing));
  for (let i = 0; i <= count; i++) {
    const px = -len / 2 + (len * i) / count;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.048, height, 0.058), brassMat);
    post.position.set(px, height / 2, 0);
    grp.add(post);
  }
  b.group.add(grp);

  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const hx = (len * cos + 0.14 * sin) / 2;
  const hz = (len * sin + 0.14 * cos) / 2;
  b.addCollider(cx - hx, cx + hx, cz - hz, cz + hz, baseY, baseY + height + 0.1);
}

export function buildHubSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const W = 30;
  const D = 20;
  const H = 7.8;
  const F2 = 4.2;

  // Grand herringbone walnut concourse (Floor 1)
  b.addFloor(W, D, 0, 0, 0, makeWoodMat('herringbone', 11, 8, 0.58, 0.12), false);

  // Red-carpet grand aisle & brass borders (polygonOffset — zero z-fighting!)
  const runnerMat = new THREE.MeshStandardMaterial({ color: 0x6f1924, roughness: 0.9, metalness: 0.02 });
  const runnerTrimMat = makeMetalMat(0xdcb45c, 0.28, 0.85);
  b.addFloorInlay(4.0, 14.0, 0, 0.018, 1.4, runnerMat, 0.018);
  b.addFloorInlay(0.11, 14.0, -2.06, 0.02, 1.4, runnerTrimMat, 0.02);
  b.addFloorInlay(0.11, 14.0, 2.06, 0.02, 1.4, runnerTrimMat, 0.02);

  // Brass Stage 99 star medallion
  const starTex = createSignTexture('hub_floor_star_v2', 512, 512, (cctx, cw, ch) => {
    cctx.fillStyle = '#181c26';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = '#d4a953';
    cctx.lineWidth = 14;
    cctx.beginPath();
    cctx.arc(cw / 2, ch / 2, 232, 0, Math.PI * 2);
    cctx.stroke();
    cctx.fillStyle = 'rgba(212,169,83,0.22)';
    cctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 186 : 82;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cw / 2 + Math.cos(a) * r;
      const py = ch / 2 + Math.sin(a) * r;
      if (i === 0) cctx.moveTo(px, py);
      else cctx.lineTo(px, py);
    }
    cctx.closePath();
    cctx.fill();
    cctx.strokeStyle = '#f6b73c';
    cctx.lineWidth = 5;
    cctx.stroke();
  });
  b.addFloorInlay(4.6, 4.6, 0, 0.022, -0.4, new THREE.MeshStandardMaterial({ map: starTex, roughness: 0.42, metalness: 0.28 }), 0.016);

  // Perimeter soundstage walls & ceiling at H = 7.8 m
  const wallMat = makePlasterMat('#2f3647', 5, 3, 0.86);
  const darkPanelMat = makeWoodMat('dark', 3, 2, 0.54, 0.14);
  const ceilingMat = makePlasterMat('#242b3a', 5, 4, 0.9);
  const brassMat = makeMetalMat(0xdfb85b, 0.22, 0.92);

  b.addWall(-W / 2, -D / 2, W / 2, -D / 2, H, 0.32, wallMat, { addBaseboard: true, baseboardColor: 0x16181f, crownColor: 0x3b3f4c });
  b.addWall(-W / 2, D / 2, W / 2, D / 2, H, 0.32, wallMat, { addBaseboard: true, baseboardColor: 0x16181f, crownColor: 0x3b3f4c });
  b.addWall(-W / 2, -D / 2, -W / 2, D / 2, H, 0.32, wallMat, { addBaseboard: true, baseboardColor: 0x16181f, crownColor: 0x3b3f4c });
  b.addWall(W / 2, -D / 2, W / 2, D / 2, H, 0.32, wallMat, { addBaseboard: true, baseboardColor: 0x16181f, crownColor: 0x3b3f4c });
  b.addCeiling(W, D, 0, H, 0, ceilingMat);

  // Overhead studio trusses (y = 7.69) & warm upward-lit glow bars (y = 7.56)
  const trussMat = makeMetalMat(0x28303f, 0.44, 0.72);
  const trussGlowMat = makeEmissiveMat(0xffe4b0, 1.35);
  for (const tz of [-6.0, -2.0, 2.0, 6.0]) {
    b.addBox(W - 1, 0.22, 0.22, 0, H - 0.11, tz, trussMat, { castShadow: false });
  }
  for (const tx of [-10.5, -3.5, 3.5, 10.5]) {
    b.addBox(0.2, 0.2, D - 1, tx, H - 0.1, 0, trussMat, { castShadow: false });
  }
  for (const gz of [-5.8, -1.8, 2.2]) {
    b.addBox(18.0, 0.05, 0.14, 0, H - 0.24, gz, trussGlowMat, { castShadow: false });
  }

  // Grand Stage 99 Marquee centered cleanly on Floor 1 North wall between Friends & New Girl cabins (under F2 slab!)
  const marqueeTex = createSignTexture('hub_marquee_v4', 1024, 256, (cctx, mw, mh) => {
    cctx.fillStyle = '#0f131b';
    cctx.fillRect(0, 0, mw, mh);
    cctx.strokeStyle = '#f6b73c';
    cctx.lineWidth = 10;
    cctx.strokeRect(8, 8, mw - 16, mh - 16);
    cctx.fillStyle = '#f6b73c';
    cctx.font = 'bold 68px "Segoe UI", Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('STAGE 99', mw / 2, mh * 0.36);
    cctx.fillStyle = '#f8fafc';
    cctx.font = '600 28px monospace';
    cctx.fillText('MULTIVERSE SOUNDSTAGE', mw / 2, mh * 0.64);
    cctx.fillStyle = '#fde68a';
    cctx.font = '600 22px monospace';
    cctx.fillText('↑ FLOOR 2: FULL MEMORABILIA MUSEUM', mw / 2, mh * 0.85);
  });
  b.addBox(3.15, 1.32, 0.08, 0, 2.75, -D / 2 + 0.2, makeMetalMat(0x141720, 0.5, 0.4), { castShadow: false });
  const marquee = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.18),
    new THREE.MeshStandardMaterial({
      map: marqueeTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: marqueeTex,
      emissiveIntensity: 0.56,
      roughness: 0.25,
    })
  );
  marquee.position.set(0, 2.75, -D / 2 + 0.25);
  b.group.add(marquee);

  // Subtle ON AIR badge mounted above the Floor 2 museum entrance on South wall (y = 6.95)
  const onAirTex = createSignTexture('hub_on_air_v2', 512, 140, (cctx, ow, oh) => {
    cctx.fillStyle = '#1b0709';
    cctx.fillRect(0, 0, ow, oh);
    cctx.strokeStyle = '#ef4444';
    cctx.lineWidth = 10;
    cctx.strokeRect(8, 8, ow - 16, oh - 16);
    cctx.fillStyle = '#ff4b4b';
    cctx.font = 'bold 72px Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('ON AIR', ow / 2, oh / 2 + 4);
  });
  const onAirMat = new THREE.MeshStandardMaterial({
    map: onAirTex,
    emissive: new THREE.Color(0xff2e2e),
    emissiveMap: onAirTex,
    emissiveIntensity: 1.35,
    toneMapped: false,
  });
  const onAir = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 0.16), onAirMat);
  onAir.position.set(0, 3.62, D / 2 - 0.28);
  onAir.rotation.y = Math.PI;
  b.group.add(onAir);

  // ═══════════════════════════════════════════════════════════════
  // 7 WALK-IN THEMED CABINS / PORTAL PAVILIONS (FLOOR 1)
  // ═══════════════════════════════════════════════════════════════

  // 1. THE OFFICE CABIN (North wall x = -10.5)
  buildCabinShell(b, {
    cx: -10.5,
    cz: -8.5,
    rotY: 0,
    width: 3.6,
    depth: 2.6,
    height: 3.25,
    wallMat: makePlasterMat('#d6d0c4', 2, 2, 0.88),
    trimMat: makeMetalMat(0x28303c, 0.45, 0.72),
    floorMat: makeCarpetMat('#6b6863', '#5c5a55', 2, 2),
    accent: 0x3b82f6,
    signTitle: 'THE OFFICE',
    signSub: 'DUNDER MIFFLIN · SCRANTON',
  });
  b.addPortalDoor({
    id: 'office',
    target: 'office',
    label: 'The Office — Dunder Mifflin Suite 200',
    x: -10.5,
    z: -9.68,
    doorColor: 0x5c6672,
    accentColor: 0x3b82f6,
    plaqueText: 'SUITE 200',
    plaqueSub: 'SCRANTON BRANCH',
  });
  const dmBoxTex = createSignTexture('hub_dm_box_v2', 256, 160, (cctx, cw, ch) => {
    cctx.fillStyle = '#eae6dc';
    cctx.fillRect(0, 0, cw, ch);
    cctx.fillStyle = '#1d4ed8';
    cctx.fillRect(0, 0, cw, 38);
    cctx.fillStyle = '#fff';
    cctx.font = 'bold 20px Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.fillText('DUNDER MIFFLIN', cw / 2, 25);
    cctx.fillStyle = '#1e3a8a';
    cctx.font = 'bold 26px Georgia, serif';
    cctx.fillText('PAPER CO.', cw / 2, 92);
  });
  b.addBox(0.58, 0.34, 0.42, -11.75, 0.17, -8.55, new THREE.MeshStandardMaterial({ map: dmBoxTex, roughness: 0.78 }), { collide: true });
  b.addBox(0.54, 0.32, 0.4, -11.72, 0.5, -8.52, new THREE.MeshStandardMaterial({ map: dmBoxTex, roughness: 0.78 }));
  const offPedY = makePedestal(b, -9.25, -8.55, 0x3b82f6, 0.92, 0.22);
  b.group.add(b.models.spawnModel('dundie_trophy', { position: [-9.25, offPedY, -8.55], scale: 1.15 }));

  // 2. FRIENDS CABIN (North wall x = -3.5)
  buildCabinShell(b, {
    cx: -3.5,
    cz: -8.5,
    rotY: 0,
    width: 3.6,
    depth: 2.6,
    height: 3.25,
    wallMat: makePlasterMat('#765799', 2, 2, 0.85),
    trimMat: makeFabricMat(0x1f5f47, 0x4ca683, 0.72),
    floorMat: makeWoodMat('oak', 2, 2, 0.62, 0.08),
    accent: 0xc084fc,
    signTitle: 'FRIENDS · #20',
    signSub: 'CENTRAL PERK & APT 20',
  });
  b.addPortalDoor({
    id: 'friends',
    target: 'friends',
    label: 'Friends — Monica & Rachel’s Apt #20',
    x: -3.5,
    z: -9.68,
    doorColor: 0x70518f,
    accentColor: 0xc084fc,
    plaqueText: 'APT #20',
    plaqueSub: 'GREENWICH VILLAGE',
    framePeephole: true,
  });
  const frPedY = makePedestal(b, -4.75, -8.55, 0xfacc15, 0.86, 0.22);
  b.group.add(
    b.models.spawnModel('coffee_mug', { position: [-4.83, frPedY, -8.52], scale: 1.32 }),
    b.models.spawnModel('coffee_mug', { position: [-4.67, frPedY, -8.58], scale: 1.15, tint: 0xf97316 })
  );
  b.spawnSolidModel('potted_plant', { position: [-2.25, 0, -8.55], scale: 0.92 });
  for (let i = 0; i < 6; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeEmissiveMat(0xffe08a, 1.5));
    bulb.position.set(-4.8 + i * 0.52, 3.04 - Math.sin((i / 5) * Math.PI) * 0.12, -7.22);
    b.group.add(bulb);
  }

  // 3. NEW GIRL LOFT 4D CABIN (North wall x = 3.5)
  buildCabinShell(b, {
    cx: 3.5,
    cz: -8.5,
    rotY: 0,
    width: 3.6,
    depth: 2.6,
    height: 3.25,
    wallMat: makeBrickMat('red', 2, 2),
    trimMat: makeWoodMat('dark', 2, 1, 0.72, 0.05),
    floorMat: makeWoodMat('oak', 2, 2, 0.72, 0.05),
    accent: 0x10b981,
    signTitle: 'LOFT 4D',
    signSub: 'NEW GIRL · 837 TRACTION',
  });
  b.addPortalDoor({
    id: 'newgirl',
    target: 'newgirl',
    label: 'New Girl — Industrial Loft 4D',
    x: 3.5,
    z: -9.68,
    doorColor: 0x2558a8,
    accentColor: 0x10b981,
    plaqueText: 'LOFT 4D',
    plaqueSub: 'LA ARTS DISTRICT',
  });
  const ngPedY1 = makePedestal(b, 2.25, -8.55, 0x10b981, 0.94, 0.22);
  b.group.add(b.models.spawnModel('ng_douchebag_jar', { position: [2.25, ngPedY1, -8.55], scale: 1.38 }));
  const ngPedY2 = makePedestal(b, 4.75, -8.55, 0xf59e0b, 0.88, 0.22);
  b.group.add(b.models.spawnModel('ng_cookie_box', { position: [4.75, ngPedY2, -8.55], rotationY: 0.35, scale: 1.15 }));

  // 4. BROOKLYN NINE-NINE CABIN (North wall x = 10.5)
  buildCabinShell(b, {
    cx: 10.5,
    cz: -8.5,
    rotY: 0,
    width: 3.6,
    depth: 2.6,
    height: 3.25,
    wallMat: makePlasterMat('#1e324a', 2, 2, 0.74),
    trimMat: makeMetalMat(0x1f2937, 0.38, 0.82),
    floorMat: makePlasterMat('#334155', 2, 2, 0.65),
    accent: 0x38bdf8,
    signTitle: '99TH PRECINCT',
    signSub: 'BROOKLYN NINE-NINE',
  });
  b.addPortalDoor({
    id: 'b99',
    target: 'b99',
    label: 'Brooklyn Nine-Nine — 2-Floor Precinct & Jail',
    x: 10.5,
    z: -9.68,
    width: 1.48,
    doorColor: 0x1e3a5f,
    accentColor: 0x38bdf8,
    plaqueText: 'PRECINCT 99',
    plaqueSub: 'BULLPEN · JAIL · F2',
  });
  const b99PedY = makePedestal(b, 9.25, -8.55, 0x38bdf8, 0.92, 0.23);
  addMiniCrown(b.group, 9.25, b99PedY, -8.55);
  const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), makeGlassMat(0xbae6fd, 0.26));
  vitrine.position.set(9.25, b99PedY + 0.17, -8.55);
  b.group.add(vitrine);
  const stripeTex = createSignTexture('hub_caution_v2', 256, 64, (cctx, cw, ch) => {
    cctx.fillStyle = '#eab308';
    cctx.fillRect(0, 0, cw, ch);
    cctx.fillStyle = '#111827';
    for (let sx = -64; sx < cw + 64; sx += 44) {
      cctx.beginPath();
      cctx.moveTo(sx, 0);
      cctx.lineTo(sx + 22, 0);
      cctx.lineTo(sx - 6, ch);
      cctx.lineTo(sx - 28, ch);
      cctx.closePath();
      cctx.fill();
    }
  });
  const cautionMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.58 });
  b.addBox(0.58, 0.42, 0.44, 11.75, 0.21, -8.55, makeMetalMat(0x334155, 0.4, 0.72), { collide: true });
  b.addBox(0.6, 0.08, 0.46, 11.75, 0.38, -8.55, cautionMat);

  // 5. THE BIG BANG THEORY CABIN (West wall x = -13.5, z = -1.2)
  buildCabinShell(b, {
    cx: -13.5,
    cz: -1.2,
    rotY: Math.PI / 2,
    width: 3.8,
    depth: 2.6,
    height: 3.25,
    wallMat: makePlasterMat('#9e917d', 2, 2, 0.88),
    trimMat: makeMetalMat(0x3f3c37, 0.42, 0.72),
    floorMat: makePlasterMat('#b8afa0', 2, 2, 0.74),
    accent: 0xf59e0b,
    signTitle: 'BIG BANG 4A/4B',
    signSub: 'PASADENA · ELEVATOR BROKEN',
  });
  b.addPortalDoor({
    id: 'tbbt',
    target: 'tbbt',
    label: 'The Big Bang Theory — Apt 4A & 4B Hallway',
    x: -14.68,
    z: -1.2,
    rotationY: Math.PI / 2,
    doorColor: 0x8b623c,
    accentColor: 0xf59e0b,
    plaqueText: 'APT 4A & 4B',
    plaqueSub: 'OUT OF ORDER',
  });
  b.addBox(0.04, 0.09, 1.5, -14.52, 1.32, -1.2, cautionMat);
  b.addBox(0.04, 0.09, 1.5, -14.52, 1.72, -1.2, cautionMat);
  const tbbtPedY1 = makePedestal(b, -13.45, -2.55, 0xf59e0b, 0.88, 0.22);
  b.group.add(b.models.spawnModel('dna_helix', { position: [-13.45, tbbtPedY1, -2.55], scale: 0.72 }));
  const tbbtPedY2 = makePedestal(b, -13.45, 0.15, 0x22c55e, 0.88, 0.22);
  b.group.add(b.models.spawnModel('green_lantern', { position: [-13.45, tbbtPedY2, 0.15], scale: 1.0 }));

  // 6. HOW I MET YOUR MOTHER CABIN (East wall x = 13.5, z = -2.4)
  buildCabinShell(b, {
    cx: 13.5,
    cz: -2.4,
    rotY: -Math.PI / 2,
    width: 3.8,
    depth: 2.6,
    height: 3.25,
    wallMat: makeWoodMat('dark', 2, 2, 0.62, 0.1),
    trimMat: makeMetalMat(0x521b22, 0.48, 0.2),
    floorMat: makeWoodMat('dark', 2, 2, 0.7, 0.06),
    accent: 0xeab308,
    signTitle: 'HIMYM · NYC',
    signSub: 'MACLAREN’S · 4C · FORTRESS',
  });
  b.addPortalDoor({
    id: 'himym',
    target: 'himym',
    label: 'How I Met Your Mother — 3-Door NYC Foyer',
    x: 14.68,
    z: -2.4,
    rotationY: -Math.PI / 2,
    width: 1.48,
    doorColor: 0x511c21,
    accentColor: 0xeab308,
    plaqueText: '3 DOORS · NYC',
    plaqueSub: 'PUB · 4C & ROOF · FORTRESS',
  });
  addYellowUmbrella(b, 13.45, -3.72);
  const blueHorn = b.models.spawnModel('french_horn', {
    position: [14.3, 3.06, -2.4],
    rotationY: -Math.PI / 2,
    scale: 0.9,
    castShadow: false,
  });
  tintAll(blueHorn, 0x2563eb, 0x1d4ed8, 0.26);
  b.group.add(blueHorn);
  const pubPedY = makePedestal(b, 13.45, -1.08, 0xeab308, 0.88, 0.2);
  b.group.add(b.models.spawnModel('tiffany_lamp', { position: [13.45, pubPedY, -1.08], scale: 0.9 }));

  // 7. PSYCH CABIN (East wall x = 13.5, z = 4.2)
  buildCabinShell(b, {
    cx: 13.5,
    cz: 4.2,
    rotY: -Math.PI / 2,
    width: 3.8,
    depth: 2.6,
    height: 3.25,
    wallMat: makePlasterMat('#16402c', 2, 2, 0.78),
    trimMat: makeWoodMat('oak', 2, 1, 0.65, 0.08),
    floorMat: makeWoodMat('oak', 3, 2, 0.74, 0.05),
    accent: 0x22c55e,
    signTitle: 'PSYCH AGENCY',
    signSub: 'SANTA BARBARA BOARDWALK',
  });
  const psychNeon = makeEmissiveMat(0x22c55e, 1.75);
  b.addBox(0.08, 2.75, 0.08, 14.52, 1.38, 3.25, psychNeon, { castShadow: false });
  b.addBox(0.08, 2.75, 0.08, 14.52, 1.38, 5.15, psychNeon, { castShadow: false });
  b.addBox(0.08, 0.08, 1.98, 14.52, 2.75, 4.2, psychNeon, { castShadow: false });
  b.addPortalDoor({
    id: 'psych',
    target: 'psych',
    label: 'Psych — Santa Barbara Boardwalk Detective Agency',
    x: 14.68,
    z: 4.2,
    rotationY: -Math.PI / 2,
    width: 1.38,
    doorColor: 0x1e5c3a,
    accentColor: 0x22c55e,
    plaqueText: 'PSYCH',
    plaqueSub: 'SPOT THE PINEAPPLE',
  });
  const psychPedY = makePedestal(b, 13.45, 2.9, 0x22c55e, 0.94, 0.22);
  addGoldenPineapple(b.group, 13.45, psychPedY, 2.9);
  b.spawnSolidModel('potted_plant', { position: [13.45, 0, 5.5], scale: 1.15 });

  // ── CENTER CONCOURSE: PODIUM, CAMERA, SOFAS & STANCHIONS ──
  b.addBox(2.0, 0.2, 2.0, 0, 0.1, -0.4, makeMarbleMat(true, 1, 1), { collide: true });
  b.addBox(1.1, 0.98, 0.65, 0, 0.69, -0.4, darkPanelMat, { collide: true });
  b.group.add(
    b.models.spawnModel('dundie_trophy', { position: [-0.34, 1.18, -0.4], scale: 1.15 }),
    b.models.spawnModel('coffee_mug', { position: [0.0, 1.18, -0.56], scale: 1.1 })
  );
  addGoldenPineapple(b.group, 0.34, 1.18, -0.4);

  const clap = b.addBox(0.56, 0.38, 0.06, 0, 1.37, -0.22, makeMetalMat(0x111827, 0.4, 0.4), { castShadow: false });
  b.addInteractable({
    id: 'hub_guide',
    label: 'Stage 99 Directory',
    actionHint: 'Inspect Guide',
    object: clap,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.openInspect({
        id: 'hub_dir',
        showTitle: 'STAGE 99 SOUNDSTAGE',
        title: '7 Cabins & Floor 2 Museum',
        quote: '“Cue the studio lights. Action!”',
        description:
          'Walk inside any of the 7 themed cabins on Floor 1, or climb the SW Grand Oak & Brass Staircase up to Floor 2 to tour the Sitcom Memorabilia Museum — where each corner auto-plays its show’s theme from the Jukebox.',
        accent: '#f6b73c',
      });
    },
  });

  // Classic film camera on tripod
  const camGrp = new THREE.Group();
  camGrp.position.set(-4.8, 0, 5.2);
  camGrp.rotation.y = -0.35;
  const tripMat = makeMetalMat(0x22262e, 0.42, 0.72);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 1.48, 8), tripMat);
    leg.position.set(Math.cos(a) * 0.24, 0.7, Math.sin(a) * 0.24);
    leg.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
    camGrp.add(leg);
  }
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.48), tripMat);
  camBody.position.set(0, 1.5, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.24, 14), makeMetalMat(0x111827, 0.25, 0.85));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 1.5, -0.32);
  const tally = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), makeEmissiveMat(0xef4444, 1.8));
  tally.position.set(0, 1.66, -0.18);
  camGrp.add(camBody, lens, tally);
  b.group.add(camGrp);
  b.addObjectCollider(camGrp, { id: 'hub_camera' });

  // SW sofa & floor lamp shifted right so SW grand staircase landing is wide open
  b.spawnSolidModel('tufted_sofa', { position: [-6.8, 0, 6.2], rotationY: Math.PI * 0.8, tint: 0x3b2a22, tintOnlyLight: true });
  b.spawnSolidModel('tufted_sofa', { position: [8.2, 0, 6.2], rotationY: -Math.PI * 0.8, tint: 0x3b2a22, tintOnlyLight: true });
  b.spawnSolidModel('floor_lamp', { position: [-8.5, 0, 7.2], scale: 1.02 });
  b.spawnSolidModel('floor_lamp', { position: [10.0, 0, 7.2], scale: 1.02 });

  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8b1824, roughness: 0.72 });
  for (const sx of [-2.3, 2.3]) {
    for (const sz of [-3.6, -0.4, 2.8, 6.0]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 10), brassMat);
      post.position.set(sx, 0.46, sz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 14), brassMat);
      base.position.set(sx, 0.025, sz);
      b.group.add(post, base);
    }
    for (const [z1, z2] of [[-3.6, -0.4], [-0.4, 2.8], [2.8, 6.0]]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, z2 - z1, 8), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(sx, 0.78, (z1 + z2) / 2);
      b.group.add(rope);
    }
    b.addCollider(sx - 0.12, sx + 0.12, -3.7, 6.1, 0, 0.95);
  }

  // ═══════════════════════════════════════════════════════════════
  // SW GRAND SWEEPING OAK & BRASS STAIRCASE (z=2.6, y=0 -> z=8.8, y=4.2)
  // ═══════════════════════════════════════════════════════════════
  const stairCenterX = -12.8;
  const stairW = 2.6;
  const stairStartZ = 2.6;
  const stairEndZ = 8.8;
  const stairRun = stairEndZ - stairStartZ;
  const stairSteps = 18;
  const stepRise = F2 / stairSteps;
  const stepRun = stairRun / stairSteps;
  const oakTreadMat = makeWoodMat('dark', 2, 1, 0.48, 0.14);
  const riserMat = makeWoodMat('walnut', 1, 1, 0.62, 0.06);
  const stairGlassMat = makeGlassMat(0xdceeff, 0.22);

  for (let i = 0; i < stairSteps; i++) {
    const topY = (i + 1) * stepRise;
    const cz = stairStartZ + (i + 0.5) * stepRun;
    // Beveled-look dark oak tread overhanging riser slightly
    const tread = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.085, stepRun + 0.055), oakTreadMat);
    tread.position.set(stairCenterX, topY - 0.0425, cz - 0.012);
    tread.castShadow = true;
    tread.receiveShadow = true;
    b.group.add(tread);

    // Warm brushed-brass nosing strip on leading edge (-Z)
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(stairW + 0.02, 0.024, 0.036), brassMat);
    nosing.position.set(stairCenterX, topY - 0.012, cz - stepRun / 2 - 0.024);
    b.group.add(nosing);

    // Solid dark walnut riser skirt
    const riser = new THREE.Mesh(new THREE.BoxGeometry(stairW - 0.04, stepRise + 0.02, 0.045), riserMat);
    riser.position.set(stairCenterX, topY - stepRise / 2, cz - stepRun / 2 + 0.018);
    riser.receiveShadow = true;
    b.group.add(riser);
  }

  // Twin sloped structural oak stringers + frameless glass & brushed-brass balustrades
  const slopeLen = Math.hypot(stairRun, F2);
  const slopeAngle = Math.atan2(F2, stairRun);
  const midZ = (stairStartZ + stairEndZ) / 2;
  for (const side of [-1, 1]) {
    const bx = stairCenterX + side * (stairW / 2 + 0.04);

    // Diagonal structural stringer beam underneath treads
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, slopeLen + 0.25), riserMat);
    stringer.position.set(bx, F2 / 2 - 0.14, midZ);
    stringer.rotation.x = -slopeAngle;
    stringer.castShadow = true;
    stringer.receiveShadow = true;
    b.group.add(stringer);

    // Sloped brass bottom trim rail
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, slopeLen), brassMat);
    botTrim.position.set(bx, F2 / 2 + 0.04, midZ);
    botTrim.rotation.x = -slopeAngle;
    b.group.add(botTrim);

    // Frameless glass balustrade pane following exact stair slope
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.94, slopeLen), stairGlassMat);
    glassPane.position.set(bx, F2 / 2 + 0.54, midZ);
    glassPane.rotation.x = -slopeAngle;
    b.group.add(glassPane);

    // Gleaming brushed-brass sloped handrail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.058, slopeLen + 0.18), brassMat);
    rail.position.set(bx, F2 / 2 + 1.03, midZ);
    rail.rotation.x = -slopeAngle;
    b.group.add(rail);

    // Brass vertical balustrade posts
    for (const p of [0, 0.25, 0.5, 0.75, 1.0]) {
      const pz = stairStartZ + stairRun * p;
      const py = F2 * p;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.058, 1.08, 0.058), brassMat);
      post.position.set(bx, py + 0.52, pz);
      b.group.add(post);
      // Decorative brass ball finial on foot & top newel posts
      if (p === 0 || p === 1) {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), brassMat);
        finial.position.set(bx, py + 1.11, pz);
        b.group.add(finial);
      }
    }

    // Stepped side balustrade colliders hugging the slope
    const colSteps = 10;
    for (let k = 0; k < colSteps; k++) {
      const t0 = k / colSteps;
      const t1 = (k + 1) / colSteps;
      const z0 = stairStartZ + stairRun * t0;
      const z1 = stairStartZ + stairRun * t1;
      const yMid = F2 * ((t0 + t1) / 2);
      b.addCollider(bx - 0.09, bx + 0.09, z0, z1, Math.max(0, yMid - 0.35), yMid + 1.25);
    }
  }

  // Register exact smooth stair ramp zone requested
  b.stairs.push({
    minX: -14.2,
    maxX: -11.4,
    minZ: 2.6,
    maxZ: 8.8,
    axis: 'z',
    startCoord: 2.6,
    endCoord: 8.8,
    startY: 0,
    endY: 4.2,
  });

  // Illuminated brass archway sign at foot of staircase: FLOOR 2 · MEMORABILIA MUSEUM & JUKEBOX ↑
  const archPostH = 2.86;
  for (const ax of [-14.14, -11.46]) {
    b.addBox(0.11, archPostH, 0.11, ax, archPostH / 2, 2.52, brassMat, { collide: false, castShadow: false });
  }
  b.addBox(2.96, 0.56, 0.12, stairCenterX, 2.86, 2.52, makeMetalMat(0x161922, 0.42, 0.72), { castShadow: false });
  const stairSignTex = createSignTexture('hub_stair_sign_v1', 768, 128, (cctx, cw, ch) => {
    cctx.fillStyle = '#12151f';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = '#dfb85b';
    cctx.lineWidth = 8;
    cctx.strokeRect(6, 6, cw - 12, ch - 12);
    cctx.fillStyle = '#f6c445';
    cctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('FLOOR 2 · MEMORABILIA MUSEUM & JUKEBOX ↑', cw / 2, ch * 0.45);
    cctx.fillStyle = '#e2e8f0';
    cctx.font = '600 17px monospace';
    cctx.fillText('7 ICONIC SHOW CORNERS · AUTO-PLAYING THEME SONGS', cw / 2, ch * 0.79);
  });
  const stairSignMat = new THREE.MeshStandardMaterial({
    map: stairSignTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: stairSignTex,
    emissiveIntensity: 0.56,
    roughness: 0.28,
  });
  const stairSignFront = new THREE.Mesh(new THREE.PlaneGeometry(2.82, 0.48), stairSignMat);
  stairSignFront.position.set(stairCenterX, 2.86, 2.45);
  stairSignFront.rotation.y = Math.PI;
  const stairSignBack = new THREE.Mesh(new THREE.PlaneGeometry(2.82, 0.48), stairSignMat);
  stairSignBack.position.set(stairCenterX, 2.86, 2.59);
  b.group.add(stairSignFront, stairSignBack);

  // Subtle brass floor arrow inlay inviting guests to climb
  const arrowTex = createSignTexture('hub_stair_arrow_v1', 256, 128, (cctx, cw, ch) => {
    cctx.fillStyle = '#141720';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = '#d4a953';
    cctx.lineWidth = 6;
    cctx.strokeRect(5, 5, cw - 10, ch - 10);
    cctx.fillStyle = '#f6b73c';
    cctx.font = 'bold 26px monospace';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('↑ FLOOR 2 ↑', cw / 2, ch * 0.42);
    cctx.fillStyle = '#f8fafc';
    cctx.font = '600 18px sans-serif';
    cctx.fillText('MUSEUM GALLERY', cw / 2, ch * 0.74);
  });
  b.addFloorInlay(1.9, 0.72, stairCenterX, 0.02, 2.02, new THREE.MeshStandardMaterial({ map: arrowTex, roughness: 0.45, metalness: 0.2 }), 0.016);

  // ═══════════════════════════════════════════════════════════════
  // FLOOR 2 — FULL-FOOTPRINT MEMORABILIA MUSEUM HALL (30m x 20m, y = 4.2 m)
  // ═══════════════════════════════════════════════════════════════
  const mezFloorMat = makeWoodMat('herringbone', 12, 8, 0.56, 0.14);
  // Full floor slab split cleanly around ONLY the SW stairwell opening (x: -15..-11.4, z: 2.5..8.8)
  b.addFloor(26.4, 20.0, 1.8, F2, 0.0, mezFloorMat, true); // East main hall: x = -11.4..+15.0, z = -10..+10
  b.addFloor(3.6, 12.5, -13.2, F2, -3.75, mezFloorMat, true); // NW strip: x = -15..-11.4, z = -10..+2.5
  b.addFloor(3.6, 1.2, -13.2, F2, 9.4, mezFloorMat, true); // SW top landing: x = -15..-11.4, z = +8.8..+10

  // Underside warm ceiling finish & recessed glow panels for Ground Floor (y = 4.02..4.08)
  const f1UnderMat = makePlasterMat('#242b3a', 6, 4, 0.88);
  const f1GlowMat = makeEmissiveMat(0xffe6ba, 1.15);
  b.addBox(26.4, 0.04, 20.0, 1.8, F2 - 0.14, 0, f1UnderMat, { castShadow: false });
  b.addBox(3.6, 0.04, 12.5, -13.2, F2 - 0.14, -3.75, f1UnderMat, { castShadow: false });
  for (const gx of [-8.0, 0.0, 8.0]) {
    for (const gz of [-5.2, 0.5, 5.8]) {
      b.addBox(2.2, 0.03, 0.45, gx, F2 - 0.165, gz, f1GlowMat, { castShadow: false });
    }
  }

  // Ground-floor structural dark-walnut & brass support columns cleanly tucked along aisle borders
  for (const [colX, colZ] of [[-2.3, -4.8], [2.3, -4.8], [-2.3, 4.8], [2.3, 4.8]] as Array<[number, number]>) {
    b.addBox(0.24, F2 - 0.14, 0.24, colX, (F2 - 0.14) / 2, colZ, darkPanelMat, { collide: true, castShadow: true });
    b.addBox(0.3, 0.08, 0.3, colX, 0.04, colZ, brassMat, { castShadow: false });
    b.addBox(0.3, 0.08, 0.3, colX, F2 - 0.18, colZ, brassMat, { castShadow: false });
  }

  // Brushed-brass fascia trim & safety glass railings ONLY around the SW stairwell cutout!
  b.addBox(0.09, 0.18, 6.3, -11.4, 4.11, 5.65, brassMat, { castShadow: false });
  b.addBox(3.6, 0.18, 0.09, -13.2, 4.11, 2.5, brassMat, { castShadow: false });
  b.addBox(3.6, 0.18, 0.09, -13.2, 4.11, 8.8, brassMat, { castShadow: false });
  addGlassRailing(b, -11.4, 2.5, -11.4, 8.8, F2, 1.05, 2.1);
  addGlassRailing(b, -14.88, 2.5, -11.4, 2.5, F2, 1.05, 1.75);

  // Grand crimson museum carpets spanning East-West & central hall cross-aisles (polygonOffset)
  const galleryRunnerMat = new THREE.MeshStandardMaterial({ color: 0x4c1220, roughness: 0.92, metalness: 0.02 });
  b.addFloorInlay(25.5, 2.0, 0.2, F2 + 0.02, -5.6, galleryRunnerMat, 0.018);
  b.addFloorInlay(25.5, 2.0, 0.2, F2 + 0.02, 5.6, galleryRunnerMat, 0.018);
  b.addFloorInlay(14.0, 8.8, 0.0, F2 + 0.018, 0.0, new THREE.MeshStandardMaterial({ color: 0x1d2331, roughness: 0.85 }), 0.014);
  b.addFloorInlay(14.24, 0.09, 0.0, F2 + 0.022, -4.44, brassMat, 0.016);
  b.addFloorInlay(14.24, 0.09, 0.0, F2 + 0.022, 4.44, brassMat, 0.016);

  // Dark walnut gallery dado wainscoting running cleanly along North, South, East, West walls (y = 4.2..5.16)
  b.addBox(29.6, 0.92, 0.04, 0, 4.66, -9.81, darkPanelMat, { castShadow: false });
  b.addBox(29.6, 0.065, 0.06, 0, 5.15, -9.8, brassMat, { castShadow: false });
  b.addBox(29.6, 0.92, 0.04, 0, 4.66, 9.81, darkPanelMat, { castShadow: false });
  b.addBox(29.6, 0.065, 0.06, 0, 5.15, 9.8, brassMat, { castShadow: false });
  b.addBox(0.04, 0.92, 19.6, -14.81, 4.66, 0, darkPanelMat, { castShadow: false });
  b.addBox(0.06, 0.065, 19.6, -14.8, 5.15, 0, brassMat, { castShadow: false });
  b.addBox(0.04, 0.92, 19.6, 14.81, 4.66, 0, darkPanelMat, { castShadow: false });
  b.addBox(0.06, 0.065, 19.6, 14.8, 5.15, 0, brassMat, { castShadow: false });

  // Overhead museum lighting tracks along North & South walls
  b.addBox(26.0, 0.07, 0.08, 0.0, 7.22, -7.25, makeMetalMat(0x1f2430, 0.35, 0.8), { castShadow: false });
  b.addBox(24.0, 0.07, 0.08, 0.5, 7.22, 7.25, makeMetalMat(0x1f2430, 0.35, 0.8), { castShadow: false });

  // Grand Stage 99 Center Hall Monument & Viewing Lounge (x = 0, z = 0, y = F2)
  b.addBox(2.6, 0.18, 2.6, 0, F2 + 0.09, 0, makeMarbleMat(true, 2, 2), { collide: true });
  b.addBox(1.15, 0.92, 1.15, 0, F2 + 0.64, 0, darkPanelMat, { collide: true });
  b.addBox(1.24, 0.06, 1.24, 0, F2 + 1.13, 0, brassMat, { castShadow: false });
  const centerPlaqueTex = createSignTexture('hub_f2_center_marquee', 512, 160, (cctx, cw, ch) => {
    cctx.fillStyle = '#0f131b';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = '#f6b73c';
    cctx.lineWidth = 8;
    cctx.strokeRect(8, 8, cw - 16, ch - 16);
    cctx.fillStyle = '#f6b73c';
    cctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.fillText('HALL OF SITCOMS', cw / 2, 62);
    cctx.fillStyle = '#e2e8f0';
    cctx.font = '600 22px monospace';
    cctx.fillText('7 SHOW EXHIBITS · REAL CAST PHOTOS & THEMES', cw / 2, 114);
  });
  const centerCap = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.35),
    new THREE.MeshStandardMaterial({ map: centerPlaqueTex, emissive: new THREE.Color(0xffffff), emissiveMap: centerPlaqueTex, emissiveIntensity: 0.42 })
  );
  centerCap.position.set(0, F2 + 0.68, -0.585);
  centerCap.rotation.y = Math.PI;
  const centerCap2 = centerCap.clone();
  centerCap2.position.set(0, F2 + 0.68, 0.585);
  centerCap2.rotation.y = 0;
  b.group.add(centerCap, centerCap2);
  b.group.add(b.models.spawnModel('dundie_trophy', { position: [0, F2 + 1.16, 0], scale: 1.55 }));
  b.spawnSolidModel('tufted_sofa', { position: [-4.4, F2, 0], rotationY: Math.PI / 2, tint: 0x3b2a22, tintOnlyLight: true });
  b.spawnSolidModel('tufted_sofa', { position: [4.4, F2, 0], rotationY: -Math.PI / 2, tint: 0x3b2a22, tintOnlyLight: true });
  b.spawnSolidModel('potted_plant', { position: [-6.4, F2, -3.2], scale: 1.25 });
  b.spawnSolidModel('potted_plant', { position: [6.4, F2, -3.2], scale: 1.25 });
  b.spawnSolidModel('potted_plant', { position: [-6.4, F2, 3.2], scale: 1.25 });
  b.spawnSolidModel('potted_plant', { position: [6.4, F2, 3.2], scale: 1.25 });

  // Aspect-ratio-preserving real cast photo loader with museum walnut/brass frame + ivory mat board!
  const photoLoader = new THREE.TextureLoader();
  const addCastPhotoFrame = (opts: {
    url: string;
    aspect: number;
    caption: string;
    x: number;
    y: number;
    z: number;
    rotY: number;
    maxW: number;
    maxH: number;
    accentStr: string;
  }) => {
    let pw = opts.maxW;
    let ph = pw / opts.aspect;
    if (ph > opts.maxH) {
      ph = opts.maxH;
      pw = ph * opts.aspect;
    }
    const matW = pw + 0.14;
    const matH = ph + 0.2;
    const frameGrp = new THREE.Group();
    frameGrp.position.set(opts.x, opts.y, opts.z);
    frameGrp.rotation.y = opts.rotY;

    // Solid walnut backing board + hollow 4-bar brass border (ZERO overlapping slab behind the photo!)
    const backingMat = makeWoodMat('walnut', 1, 1, 0.52, 0.08);
    const outer = new THREE.Mesh(new THREE.BoxGeometry(matW + 0.08, matH + 0.08, 0.024), backingMat);
    outer.position.set(0, 0, 0.0);
    // 4 hollow perimeter brass lip rails (never spans behind the photo!)
    const railThick = 0.022;
    const railDepth = 0.032;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(matW + 0.044, railThick, railDepth), brassMat);
    topBar.position.set(0, matH / 2 + railThick / 2, 0.024);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(matW + 0.044, railThick, railDepth), brassMat);
    botBar.position.set(0, -matH / 2 - railThick / 2, 0.024);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(railThick, matH, railDepth), brassMat);
    leftBar.position.set(-matW / 2 - railThick / 2, 0, 0.024);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(railThick, matH, railDepth), brassMat);
    rightBar.position.set(matW / 2 + railThick / 2, 0, 0.024);

    // Ivory museum mat board clearly separated in front of backing (+2cm clearance before photo!)
    const matBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(matW, matH),
      new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.92, metalness: 0.0 })
    );
    matBoard.position.set(0, 0, 0.022);
    frameGrp.add(outer, topBar, botBar, leftBar, rightBar, matBoard);

    const tex = photoLoader.load(opts.url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const photoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        metalness: 0.0,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tex,
        emissiveIntensity: 0.24,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
      })
    );
    photoPlane.position.set(0, 0.03, 0.046);
    frameGrp.add(photoPlane);

    const capTex = createSignTexture(`museum_cap_${opts.url}`, 512, 48, (cctx, cw, ch) => {
      cctx.fillStyle = '#181c26';
      cctx.fillRect(0, 0, cw, ch);
      cctx.fillStyle = opts.accentStr;
      cctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      cctx.textAlign = 'center';
      cctx.textBaseline = 'middle';
      cctx.fillText(opts.caption, cw / 2, ch / 2);
    });
    const capMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(matW - 0.06, 0.095),
      new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.65, metalness: 0.0 })
    );
    capMesh.position.set(0, -matH / 2 + 0.058, 0.048);
    frameGrp.add(capMesh);

    b.group.add(frameGrp);
  };

  // ── 7 SPACIOUS PERIMETER MEMORABILIA EXHIBITS (4 NORTH WALL + 3 SOUTH WALL) ──
  const deckY = F2 + 0.96;

  interface CornerExhibitOpts {
    cx: number;
    wallSide: 'north' | 'south';
    showKey: string;
    headerTitle: string;
    headerSub: string;
    accentHex: number;
    accentStr: string;
    photo1: { url: string; aspect: number; caption: string };
    photo2: { url: string; aspect: number; caption: string };
    vitrineHero: (vx: number, vz: number, ry: number) => void;
    sideDisplay: (sideX: number, sideZ: number, ry: number) => void;
    tribute: {
      key: string;
      bgTop: string;
      bgBot: string;
      eyebrow: string;
      lines: string[];
      footer: string;
      motif: (c: CanvasRenderingContext2D, w: number, h: number, a: string) => void;
    };
    curator: { title: string; quote: string; description: string };
  }

  const addSpaciousExhibit = (o: CornerExhibitOpts) => {
    const isNorth = o.wallSide === 'north';
    const inward = isNorth ? 1 : -1;
    const wallZ = isNorth ? -9.72 : 9.72;
    const rotY = isNorth ? 0 : Math.PI;
    const vitrineZ = isNorth ? -7.35 : 7.35;
    const rugZ = isNorth ? -7.8 : 7.8;

    // Wide luxury exhibit rug & brass border pad (polygonOffset)
    const padMat = new THREE.MeshStandardMaterial({ color: 0x1a1e28, roughness: 0.78, metalness: 0.08 });
    const borderMat = makeMetalMat(o.accentHex, 0.32, 0.78);
    b.addFloorInlay(4.6, 2.7, o.cx, F2 + 0.022, rugZ, padMat, 0.018);
    b.addFloorInlay(4.74, 2.84, o.cx, F2 + 0.018, rugZ, borderMat, 0.014);

    // Hero Glass Vitrine (deck top strictly at F2 + 0.96 = 5.16 m)
    b.spawnSolidModel('museum_vitrine', { position: [o.cx, F2, vitrineZ], rotationY: rotY }, { id: `vitrine_${o.showKey}` });
    o.vitrineHero(o.cx, vitrineZ, rotY);

    const glowRing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.022, 0.84), makeEmissiveMat(o.accentHex, 1.15));
    glowRing.position.set(o.cx, F2 + 0.024, vitrineZ);
    b.group.add(glowRing);

    // Flanking pedestal prop on left of exhibit + curator lectern on right
    o.sideDisplay(o.cx - 1.38 * inward, vitrineZ - 0.55 * inward, rotY);
    addCuratorLectern(b, {
      id: o.showKey,
      x: o.cx + 1.32 * inward,
      baseY: F2,
      z: vitrineZ + 0.4 * inward,
      showTitle: o.headerTitle,
      title: o.curator.title,
      quote: o.curator.quote,
      description: o.curator.description,
      accent: o.accentStr,
      accentHex: o.accentHex,
      badgeLabel: 'FLOOR 2 · ARTIFACT',
    });

    // Overhead mini brass track spotlights angled toward cast photos & vitrine
    for (const dx of [-1.2, 0, 1.2]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.14, 12), brassMat);
      can.position.set(o.cx + dx, 7.12, isNorth ? -7.25 : 7.25);
      can.rotation.x = isNorth ? -0.45 : 0.45;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 10), makeEmissiveMat(0xfff1d2, 2.0));
      lens.position.set(0, -0.072, 0);
      lens.rotation.x = Math.PI / 2;
      can.add(lens);
      b.group.add(can);
    }

    // Exhibit title banner mounted above the photo gallery wall
    const bannerTex = createSignTexture(`museum_banner_${o.showKey}_v2`, 640, 112, (cctx, cw, ch) => {
      cctx.fillStyle = '#111520';
      cctx.fillRect(0, 0, cw, ch);
      cctx.strokeStyle = o.accentStr;
      cctx.lineWidth = 7;
      cctx.strokeRect(5, 5, cw - 10, ch - 10);
      cctx.fillStyle = '#f8fafc';
      cctx.font = 'bold 38px "Segoe UI", Arial, sans-serif';
      cctx.textAlign = 'center';
      cctx.textBaseline = 'middle';
      cctx.fillText(o.headerTitle.toUpperCase(), cw / 2, ch * 0.43);
      cctx.fillStyle = o.accentStr;
      cctx.font = '600 18px monospace';
      cctx.fillText(o.headerSub, cw / 2, ch * 0.78);
    });
    const bannerBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.46, 0.05), makeMetalMat(0x161a24, 0.4, 0.65));
    bannerBack.position.set(o.cx, 7.12, wallZ + inward * 0.01);
    const bannerFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.26, 0.4),
      new THREE.MeshStandardMaterial({ map: bannerTex, emissive: new THREE.Color(0xffffff), emissiveMap: bannerTex, emissiveIntensity: 0.4, roughness: 0.3 })
    );
    bannerFace.position.set(o.cx, 7.12, wallZ + inward * 0.04);
    bannerFace.rotation.y = rotY;
    b.group.add(bannerBack, bannerFace);

    // 2 REAL CAST & SET PHOTOGRAPHS (aspect-ratio safe!) + 1 ICONIC TRIBUTE POSTER
    addCastPhotoFrame({
      url: o.photo1.url,
      aspect: o.photo1.aspect,
      caption: o.photo1.caption,
      x: o.cx,
      y: 6.26,
      z: wallZ + inward * 0.04,
      rotY,
      maxW: 1.85,
      maxH: 1.05,
      accentStr: o.accentStr,
    });
    addCastPhotoFrame({
      url: o.photo2.url,
      aspect: o.photo2.aspect,
      caption: o.photo2.caption,
      x: o.cx - 1.72 * inward,
      y: 5.96,
      z: wallZ + inward * 0.04,
      rotY,
      maxW: 1.32,
      maxH: 0.96,
      accentStr: o.accentStr,
    });
    b.addFramedArt({
      key: `museum_art_${o.showKey}_${o.tribute.key}_v2`,
      x: o.cx + 1.72 * inward,
      y: 5.96,
      z: wallZ + inward * 0.04,
      w: 0.96,
      h: 0.96,
      rotationY: rotY,
      frameColor: 0x241d15,
      emissive: 0.14,
      draw: (cctx, cw, ch) =>
        drawMuseumPoster(cctx, cw, ch, o.tribute.bgTop, o.tribute.bgBot, o.accentStr, o.tribute.eyebrow, o.tribute.lines, o.tribute.footer, o.tribute.motif),
    });
  };

  // ── NORTH WALL EXHIBITS (4 spacious 7m bays, facing +Z South!) ──
  addSpaciousExhibit({
    cx: -10.5,
    wallSide: 'north',
    showKey: 'office',
    headerTitle: 'The Office',
    headerSub: 'DUNDER MIFFLIN · SCRANTON, PA',
    accentHex: 0x3b82f6,
    accentStr: '#3b82f6',
    photo1: { url: '/memorabilia/office_2.jpg', aspect: 1024 / 714, caption: 'THE OFFICE — SCRANTON CAST' },
    photo2: { url: '/memorabilia/office_1.jpg', aspect: 1024 / 768, caption: 'ON SET · WAREHOUSE OFFICE' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(b.models.spawnModel('museum_jello_stapler', { position: [vx, deckY, vz], rotationY: ry + 0.25, scale: 1.45 }));
    },
    sideDisplay: (sx, sz, ry) => {
      const pY = makePedestal(b, sx, sz, 0x3b82f6, 0.92, 0.22, F2);
      b.group.add(b.models.spawnModel('dundie_trophy', { position: [sx, pY, sz], rotationY: ry, scale: 1.18 }));
    },
    tribute: {
      key: 'dm_scranton',
      bgTop: '#162447',
      bgBot: '#0b1224',
      eyebrow: 'EST. 1949',
      lines: ['DUNDER', 'MIFFLIN'],
      footer: 'Limitless Paper in a Paperless World',
      motif: (c, w, _h, a) => {
        c.strokeStyle = a;
        c.lineWidth = 6;
        c.strokeRect(w * 0.24, 108, w * 0.52, 86);
      },
    },
    curator: {
      title: 'Stapler in Lime-Amber Jell-O',
      quote: '“Michael! He put my stuff in Jell-O again!”',
      description: 'Recovered from Dwight Schrute’s desk drawer beside an authentic engraved Dundie Award.',
    },
  });

  addSpaciousExhibit({
    cx: -3.5,
    wallSide: 'north',
    showKey: 'friends',
    headerTitle: 'Friends',
    headerSub: 'CENTRAL PERK · APT #20, NYC',
    accentHex: 0xa855f7,
    accentStr: '#a855f7',
    photo1: { url: '/memorabilia/friends_1.jpg', aspect: 1024 / 858, caption: 'FRIENDS — SEASON ONE CAST' },
    photo2: { url: '/memorabilia/friends_2.jpg', aspect: 1024 / 685, caption: 'CENTRAL PERK · ORIGINAL COUCH' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(b.models.spawnModel('museum_central_perk_couch', { position: [vx, deckY, vz], rotationY: ry, scale: 0.98 }));
    },
    sideDisplay: (sx, sz, ry) => {
      const pY = makePedestal(b, sx, sz, 0xfacc15, 0.92, 0.25, F2);
      b.group.add(
        b.models.spawnModel('coffee_mug', { position: [sx + 0.1, pY, sz], scale: 1.5, tint: 0xf97316 }),
        b.models.spawnModel('peephole_frame', { position: [sx - 0.1, pY + 0.02, sz + 0.08], rotationY: ry + 0.25, rotationX: -0.18, scale: 0.72 })
      );
    },
    tribute: {
      key: 'apt20_door',
      bgTop: '#5b3b7a',
      bgBot: '#2e1d40',
      eyebrow: 'APARTMENT #20',
      lines: ['ICONIC', 'PURPLE DOOR'],
      footer: '“How you doin’?” · 1994–2004',
      motif: (c, w, _h, _a) => {
        c.strokeStyle = '#facc15';
        c.lineWidth = 10;
        c.strokeRect(w * 0.36, 102, w * 0.28, 92);
      },
    },
    curator: {
      title: 'Central Perk Miniature Sofa',
      quote: '“Welcome to the real world. It sucks. You’re gonna love it.”',
      description: 'Museum-scale burnt-orange tufted velvet sofa alongside the yellow peephole frame and ceramic mug.',
    },
  });

  addSpaciousExhibit({
    cx: 3.5,
    wallSide: 'north',
    showKey: 'newgirl',
    headerTitle: 'New Girl',
    headerSub: 'LOFT 4D · 837 TRACTION AVE, LA',
    accentHex: 0x10b981,
    accentStr: '#10b981',
    photo1: { url: '/memorabilia/newgirl_1.jpg', aspect: 1024 / 456, caption: 'NEW GIRL CAST & DOUCHEBAG JAR' },
    photo2: { url: '/memorabilia/newgirl_2.jpg', aspect: 1024 / 685, caption: 'PALEYFEST PANEL · FULL CAST' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(b.models.spawnModel('ng_douchebag_jar', { position: [vx, deckY, vz], rotationY: ry, scale: 1.55 }));
    },
    sideDisplay: (sx, sz, ry) => {
      const pY = makePedestal(b, sx, sz, 0x10b981, 0.92, 0.26, F2);
      b.group.add(b.models.spawnModel('ng_ferguson_cat', { position: [sx, pY, sz], rotationY: ry + 0.18, scale: 0.85 }));
      const ukeY = makePedestal(b, sx, sz + 0.72, 0xf59e0b, 0.66, 0.16, F2);
      b.group.add(b.models.spawnModel('ng_ukulele', { position: [sx, ukeY, sz + 0.72], rotationY: ry, rotationZ: -0.18, scale: 1.0 }));
    },
    tribute: {
      key: 'true_american',
      bgTop: '#1c3a57',
      bgBot: '#0f1f30',
      eyebrow: 'CANDYLAND MEETS FLOOR-IS-LAVA',
      lines: ['TRUE', 'AMERICAN'],
      footer: '“One, two, three, JFK!”',
      motif: (c, w, _h, _a) => {
        c.fillStyle = '#ef4444';
        c.fillRect(w * 0.22, 128, w * 0.56, 18);
        c.fillStyle = '#f8fafc';
        c.fillRect(w * 0.22, 148, w * 0.56, 18);
      },
    },
    curator: {
      title: 'The Official Douchebag Jar',
      quote: '“Are you kidding me? Put a twenty in the jar right now.”',
      description: 'Schmidt’s legendary household penalty jar beside Winston’s cat Ferguson and Jess’s acoustic ukulele.',
    },
  });

  addSpaciousExhibit({
    cx: 10.5,
    wallSide: 'north',
    showKey: 'b99',
    headerTitle: 'Brooklyn 99',
    headerSub: 'NYPD 99TH PRECINCT · HALLOWEEN HEIST',
    accentHex: 0x38bdf8,
    accentStr: '#38bdf8',
    photo1: { url: '/memorabilia/b99_1.jpg', aspect: 1024 / 682, caption: 'BROOKLYN NINE-NINE CAST' },
    photo2: { url: '/memorabilia/b99_2.jpg', aspect: 1024 / 768, caption: 'NYPD 78TH / 99TH PRECINCT' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(b.models.spawnModel('museum_heist_crown', { position: [vx, deckY, vz], rotationY: ry, scale: 1.55 }));
    },
    sideDisplay: (sx, sz, ry) => {
      const pY = makePedestal(b, sx, sz, 0x38bdf8, 0.92, 0.23, F2);
      const badgeTex = createSignTexture('museum_b99_badge_easel', 256, 256, (cctx, cw, ch) => {
        cctx.fillStyle = '#0f2038';
        cctx.fillRect(0, 0, cw, ch);
        cctx.fillStyle = '#f6c445';
        cctx.beginPath();
        cctx.moveTo(cw / 2, 22);
        cctx.lineTo(cw - 48, 56);
        cctx.lineTo(cw - 36, 168);
        cctx.lineTo(cw / 2, 234);
        cctx.lineTo(36, 168);
        cctx.lineTo(48, 56);
        cctx.closePath();
        cctx.fill();
        cctx.fillStyle = '#0b1930';
        cctx.font = 'bold 26px Arial, sans-serif';
        cctx.textAlign = 'center';
        cctx.fillText('NYPD', cw / 2, 92);
        cctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
        cctx.fillText('99', cw / 2, 152);
        cctx.font = 'bold 20px monospace';
        cctx.fillText('DETECTIVE', cw / 2, 194);
      });
      const badgeBoard = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.34, 0.03),
        new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.28, metalness: 0.45 })
      );
      badgeBoard.position.set(sx, pY + 0.16, sz);
      badgeBoard.rotation.set(0.28, ry, 0);
      b.group.add(badgeBoard);
    },
    tribute: {
      key: 'nine_nine_shield',
      bgTop: '#0d223f',
      bgBot: '#071222',
      eyebrow: 'BROOKLYN, NY',
      lines: ['99TH', 'PRECINCT'],
      footer: '“Nine-Nine!” · Cool, cool, cool.',
      motif: (c, w, _h, a) => {
        c.strokeStyle = a;
        c.lineWidth = 7;
        c.beginPath();
        c.arc(w / 2, 146, 38, 0, Math.PI * 2);
        c.stroke();
      },
    },
    curator: {
      title: 'Halloween Heist Crown & Badge',
      quote: '“The Ultimate Human/Genius keeps the crown.”',
      description: 'Jeweled golden Heist Crown on crimson velvet beside the gilded NYPD 99th Precinct Detective Shield.',
    },
  });

  // ── SOUTH WALL EXHIBITS (3 wide bays, facing -Z North!) ──
  addSpaciousExhibit({
    cx: -7.0,
    wallSide: 'south',
    showKey: 'tbbt',
    headerTitle: 'Big Bang Theory',
    headerSub: 'APT 4A · 2311 N. LOS ROBLES, PASADENA',
    accentHex: 0xf59e0b,
    accentStr: '#f59e0b',
    photo1: { url: '/memorabilia/tbbt_1.jpg', aspect: 1024 / 1078, caption: 'THE BIG BANG THEORY CAST' },
    photo2: { url: '/memorabilia/tbbt_2.jpg', aspect: 1024 / 683, caption: 'AMY & SHELDON · PALEYFEST' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(
        b.models.spawnModel('green_lantern', { position: [vx - 0.14, deckY, vz], rotationY: ry, scale: 0.92 }),
        b.models.spawnModel('tbbt_rubiks_cube', { position: [vx + 0.14, deckY, vz], rotationY: ry + 0.35, scale: 1.15 })
      );
    },
    sideDisplay: (sx, sz) => {
      const pY = makePedestal(b, sx, sz, 0xf59e0b, 0.92, 0.22, F2);
      b.group.add(b.models.spawnModel('dna_helix', { position: [sx, pY, sz], scale: 0.72 }));
    },
    tribute: {
      key: 'roommate_agreement',
      bgTop: '#292218',
      bgBot: '#13100b',
      eyebrow: 'BINDING CONTRACT · 4A',
      lines: ['ROOMMATE', 'AGREEMENT'],
      footer: 'Section 74-C: Sheldon’s Spot',
      motif: (c, w, _h, a) => {
        c.strokeStyle = a;
        c.lineWidth = 4;
        c.strokeRect(w * 0.28, 108, w * 0.44, 88);
      },
    },
    curator: {
      title: 'Green Lantern & Rubik’s Tissue Cube',
      quote: '“In brightest day, in blackest night... Bazinga!”',
      description: 'Sheldon’s glowing Green Lantern power battery and Rubik’s Cube tissue box beside the rotating DNA helix.',
    },
  });

  addSpaciousExhibit({
    cx: 0.5,
    wallSide: 'south',
    showKey: 'himym',
    headerTitle: 'HIMYM',
    headerSub: 'MACLAREN’S PUB · APT 4C, NYC',
    accentHex: 0xeab308,
    accentStr: '#eab308',
    photo1: { url: '/memorabilia/himym_1.jpg', aspect: 1024 / 768, caption: 'HOW I MET YOUR MOTHER CAST' },
    photo2: { url: '/memorabilia/himym_2.jpg', aspect: 1024 / 683, caption: 'SAN DIEGO COMIC-CON PANEL' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(b.models.spawnModel('museum_yellow_umbrella', { position: [vx, deckY, vz], rotationY: ry, scale: 1.05 }));
    },
    sideDisplay: (sx, sz, ry) => {
      const pY = makePedestal(b, sx, sz, 0x3b82f6, 0.92, 0.22, F2);
      const blueHorn = b.models.spawnModel('french_horn', { position: [sx, pY, sz], rotationY: ry - 0.35, scale: 0.78 });
      tintAll(blueHorn, 0x2563eb, 0x1d4ed8, 0.28);
      b.group.add(blueHorn);
      b.group.add(b.models.spawnModel('crossed_swords', { position: [sx, 4.72, 9.64], rotationY: ry, scale: 0.78 }));
    },
    tribute: {
      key: 'maclarens_pub',
      bgTop: '#4a141b',
      bgBot: '#21090c',
      eyebrow: 'NEW YORK CITY',
      lines: ['MACLAREN’S', 'PUB'],
      footer: 'Downstairs Booth · Open Late',
      motif: (c, w, _h, a) => {
        c.strokeStyle = a;
        c.lineWidth = 6;
        c.beginPath();
        c.arc(w / 2, 146, 36, 0, Math.PI * 2);
        c.stroke();
      },
    },
    curator: {
      title: 'The Yellow Umbrella & Slap Trophy',
      quote: '“It’s going to be legend—wait for it—dary!”',
      description: 'The iconic yellow umbrella in its brass stand beside the Blue French Horn and Ted & Marshall’s crossed swords.',
    },
  });

  addSpaciousExhibit({
    cx: 8.0,
    wallSide: 'south',
    showKey: 'psych',
    headerTitle: 'Psych',
    headerSub: 'SANTA BARBARA BOARDWALK AGENCY',
    accentHex: 0x22c55e,
    accentStr: '#22c55e',
    photo1: { url: '/memorabilia/psych_1.jpg', aspect: 1024 / 768, caption: 'PSYCH CAST BACKSTAGE' },
    photo2: { url: '/memorabilia/psych_2.jpg', aspect: 1024 / 768, caption: 'COMIC-CON PANEL + PINEAPPLE' },
    vitrineHero: (vx, vz, ry) => {
      b.group.add(b.models.spawnModel('museum_golden_pineapple', { position: [vx, deckY, vz], rotationY: ry, scale: 1.48 }));
    },
    sideDisplay: (sx, sz, ry) => {
      const pY = makePedestal(b, sx, sz, 0x22c55e, 0.92, 0.23, F2);
      const psychPlaqueTex = createSignTexture('museum_psych_neon_plaque', 320, 140, (cctx, cw, ch) => {
        cctx.fillStyle = '#071b10';
        cctx.fillRect(0, 0, cw, ch);
        cctx.strokeStyle = '#4ade80';
        cctx.lineWidth = 10;
        cctx.strokeRect(8, 8, cw - 16, ch - 16);
        cctx.fillStyle = '#4ade80';
        cctx.font = 'bold 74px "Segoe UI", Arial, sans-serif';
        cctx.textAlign = 'center';
        cctx.textBaseline = 'middle';
        cctx.fillText('PSYCH', cw / 2, ch / 2 + 4);
      });
      const signMat = new THREE.MeshStandardMaterial({
        map: psychPlaqueTex,
        emissive: new THREE.Color(0x22c55e),
        emissiveMap: psychPlaqueTex,
        emissiveIntensity: 1.45,
        toneMapped: false,
      });
      const neonBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.045), signMat);
      neonBox.position.set(sx, pY + 0.12, sz);
      neonBox.rotation.set(0.24, ry, 0);
      b.group.add(neonBox);
    },
    tribute: {
      key: 'spot_pineapple',
      bgTop: '#3a2d08',
      bgBot: '#1c1504',
      eyebrow: 'HIDDEN IN EVERY EPISODE',
      lines: ['SPOT THE', 'PINEAPPLE'],
      footer: 'Should I slice this up for the road?',
      motif: (c, w, _h, _a) => {
        c.fillStyle = '#eab308';
        c.beginPath();
        c.arc(w / 2, 152, 32, 0, Math.PI * 2);
        c.fill();
      },
    },
    curator: {
      title: 'The Golden Pineapple & Loupe',
      quote: '“I know, you know, that I’m not telling the truth.”',
      description: 'Faceted golden pineapple beside the brass detective magnifying glass and glowing green Psych window sign.',
    },
  });

  // ── Floor 2 East Wall Center: Classic Show-Theme Jukebox Station ──
  b.spawnSolidModel('jukebox', { position: [13.35, F2, 0.0], rotationY: -Math.PI / 2, scale: 1.08 }, { id: 'hub_museum_jukebox' });
  const jbPlaqueTex = createSignTexture('hub_f2_jukebox_sign', 384, 112, (cctx, cw, ch) => {
    cctx.fillStyle = '#141720';
    cctx.fillRect(0, 0, cw, ch);
    cctx.strokeStyle = '#f6b73c';
    cctx.lineWidth = 7;
    cctx.strokeRect(5, 5, cw - 10, ch - 10);
    cctx.fillStyle = '#f6b73c';
    cctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('MULTIVERSE JUKEBOX', cw / 2, ch * 0.42);
    cctx.fillStyle = '#e2e8f0';
    cctx.font = '600 17px monospace';
    cctx.fillText('7 REAL THEME SONGS · AUTO-PLAYS BY CORNER', cw / 2, ch * 0.78);
  });
  const jbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 0.48),
    new THREE.MeshStandardMaterial({
      map: jbPlaqueTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: jbPlaqueTex,
      emissiveIntensity: 0.48,
      roughness: 0.3,
    })
  );
  jbSign.position.set(14.78, 6.28, 0.0);
  jbSign.rotation.y = -Math.PI / 2;
  b.group.add(jbSign);
  const jbHit = b.addBox(0.28, 1.5, 0.9, 13.35, F2 + 0.85, 0.0, makeGlassMat(0xffffff, 0.01), { castShadow: false });
  b.addInteractable({
    id: 'hub_jukebox_info',
    label: 'Multiverse Jukebox',
    actionHint: 'Inspect Jukebox',
    object: jbHit,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('vinyl');
      ic.openInspect({
        id: 'museum_jukebox',
        showTitle: 'STAGE 99 · JUKEBOX',
        title: 'Authentic Theme Song Soundtrack',
        quote: '“Cue the theme song!”',
        description:
          'Walk into any of the 7 sitcom exhibits around Floor 2 to automatically spin that show’s actual theme recording, or pick any track manually in the playlist panel.',
        accent: '#f6b73c',
      });
    },
  });

  // ── LIGHTING (bright Ground Floor + full 30x20m Floor 2 Museum Hall) ──
  const hemi = new THREE.HemisphereLight(0xffe8c6, 0x4b5268, 1.72);
  b.group.add(hemi);
  const key = new THREE.DirectionalLight(0xffdfb0, 1.75);
  key.position.set(3, 14, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -17;
  key.shadow.camera.right = 17;
  key.shadow.camera.top = 13;
  key.shadow.camera.bottom = -13;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.04;
  b.group.add(key);

  b.addRectLight(0, 3.85, -1.0, 14, 4.0, 0xffe4bc, 3.6, [0, 0, -4.0]);
  b.addPointLight(-7.5, 3.4, 0.5, 0xffecc8, 8.0, 16);
  b.addPointLight(7.5, 3.4, 0.5, 0xffecc8, 8.0, 16);

  // Full Floor 2 Museum lighting grid (y = 6.9)
  for (const gx of [-9.5, 0.0, 9.5]) {
    b.addPointLight(gx, 6.9, -6.2, 0xffebd0, 8.5, 16);
    b.addPointLight(gx, 6.9, 6.2, 0xffebd0, 8.5, 16);
  }
  b.addPointLight(0, 6.9, 0.0, 0xfff0d4, 9.0, 18);
  b.addPointLight(-12.8, 6.8, 6.2, 0xffe2b0, 7.5, 12);
  b.addDustMotes(0, 5.8, 0, 26, 2.8, 16, 95, 0xffdfb0);

  // ── EXACT ZONE REGISTRATION (Floor 2 perimeter alcoves FIRST so auto-jukebox matches before hall/concourse!) ──
  b.addZone('Memorabilia · The Office', -14.8, -7.0, -9.8, -4.4, 3.5, 8.0);
  b.addZone('Memorabilia · Friends', -7.0, 0.0, -9.8, -4.4, 3.5, 8.0);
  b.addZone('Memorabilia · New Girl', 0.0, 7.0, -9.8, -4.4, 3.5, 8.0);
  b.addZone('Memorabilia · Brooklyn 99', 7.0, 14.8, -9.8, -4.4, 3.5, 8.0);
  b.addZone('Memorabilia · Big Bang Theory', -11.4, -3.2, 4.4, 9.8, 3.5, 8.0);
  b.addZone('Memorabilia · HIMYM', -3.2, 4.2, 4.4, 9.8, 3.5, 8.0);
  b.addZone('Memorabilia · Psych', 4.2, 14.8, 4.4, 9.8, 3.5, 8.0);
  b.addZone('Stage 99 · Floor 2 Museum', -15.0, 15.0, -10.0, 10.0, 3.5, 8.0);
  b.addZone('Stage 99 Grand Concourse', -15, 15, -10, 10, -0.5, 3.5);

  // Tour keyframes (Floor 1 cabins + FULL Floor 2 Museum Hall panorama & exhibits!)
  b.tourKeyframes.push(
    { position: { x: 0, y: 2.0, z: 7.4 }, lookAt: { x: 0, y: 1.9, z: -8.5 }, duration: 5, label: 'Stage 99 — 7 Walk-In Cabins' },
    { position: { x: -7.5, y: 1.8, z: -2.6 }, lookAt: { x: -6.8, y: 1.5, z: -8.6 }, duration: 4.5, label: 'The Office & Friends Cabins' },
    { position: { x: 7.5, y: 1.8, z: -2.6 }, lookAt: { x: 6.8, y: 1.5, z: -8.6 }, duration: 4.5, label: 'Loft 4D & Brooklyn 99 Cabins' },
    { position: { x: 4.0, y: 1.8, z: 1.2 }, lookAt: { x: 13.8, y: 1.6, z: 0.8 }, duration: 4.5, label: 'HIMYM & Psych East Pavilions' },
    { position: { x: -11.5, y: 6.0, z: -1.8 }, lookAt: { x: 3.5, y: 5.7, z: -7.2 }, duration: 5.5, label: 'Floor 2 — Full Memorabilia Hall (North Wall)' },
    { position: { x: -3.5, y: 5.95, z: -3.4 }, lookAt: { x: -3.5, y: 5.95, z: -9.6 }, duration: 4.8, label: 'Floor 2 — Friends Cast Photos & Central Perk' },
    { position: { x: 1.2, y: 6.0, z: 2.4 }, lookAt: { x: -2.2, y: 5.8, z: 8.8 }, duration: 5.2, label: 'Floor 2 — TBBT, HIMYM & Psych Wall' }
  );

  const applyMood = (mood: LightingMood) => {
    hemi.intensity = mood === 'day' ? 1.68 : mood === 'golden' ? 1.32 : 0.98;
    key.intensity = mood === 'day' ? 1.85 : mood === 'golden' ? 1.5 : 0.98;
    key.color.setHex(mood === 'day' ? 0xfff3de : mood === 'golden' ? 0xffbe76 : 0x99b8ff);
  };
  applyMood(ctx.initialMood);

  return {
    id: 'hub',
    title: 'Stage 99 Lobby',
    showBadge: 'SOUNDSTAGE HUB · 2 FLOORS',
    accent: '#f6b73c',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 1.04,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.02, 1.0, 0.98],
      vignette: 0.2,
      bloomStrength: 0.16,
      bloomThreshold: 1.38,
    },
    fogColor: { day: 0x1e212b, golden: 0x241d22, night: 0x0e1018 },
    fogDensity: 0.01,
    backgroundColor: { day: 0x1a1d26, golden: 0x1c171c, night: 0x0a0c12 },
    envIntensity: { day: 0.82, golden: 0.78, night: 0.72 },
    applyMood,
    update(dt, elapsed) {
      b.updateCommon(dt, elapsed);
      onAirMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.2) * 0.25;
    },
  };
}
