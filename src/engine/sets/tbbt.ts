import * as THREE from 'three';
import type { BuiltSet, InteractableContext, LightingMood } from '@/types/sitcom';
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
import { createSignTexture, getSkylineTexture } from '@/engine/core/pbrTextures';

const PERIODIC_ELEMENTS: Array<{ z: number; sym: string; col: number; row: number; grp: number }> = [
  { z: 1, sym: 'H', col: 0, row: 0, grp: 0 }, { z: 2, sym: 'He', col: 17, row: 0, grp: 7 },
  { z: 3, sym: 'Li', col: 0, row: 1, grp: 1 }, { z: 4, sym: 'Be', col: 1, row: 1, grp: 2 },
  { z: 5, sym: 'B', col: 12, row: 1, grp: 5 }, { z: 6, sym: 'C', col: 13, row: 1, grp: 0 },
  { z: 7, sym: 'N', col: 14, row: 1, grp: 0 }, { z: 8, sym: 'O', col: 15, row: 1, grp: 0 },
  { z: 9, sym: 'F', col: 16, row: 1, grp: 6 }, { z: 10, sym: 'Ne', col: 17, row: 1, grp: 7 },
  { z: 11, sym: 'Na', col: 0, row: 2, grp: 1 }, { z: 12, sym: 'Mg', col: 1, row: 2, grp: 2 },
  { z: 13, sym: 'Al', col: 12, row: 2, grp: 4 }, { z: 14, sym: 'Si', col: 13, row: 2, grp: 5 },
  { z: 15, sym: 'P', col: 14, row: 2, grp: 0 }, { z: 16, sym: 'S', col: 15, row: 2, grp: 0 },
  { z: 17, sym: 'Cl', col: 16, row: 2, grp: 6 }, { z: 18, sym: 'Ar', col: 17, row: 2, grp: 7 },
  { z: 19, sym: 'K', col: 0, row: 3, grp: 1 }, { z: 20, sym: 'Ca', col: 1, row: 3, grp: 2 },
  { z: 21, sym: 'Sc', col: 2, row: 3, grp: 3 }, { z: 22, sym: 'Ti', col: 3, row: 3, grp: 3 },
  { z: 23, sym: 'V', col: 4, row: 3, grp: 3 }, { z: 24, sym: 'Cr', col: 5, row: 3, grp: 3 },
  { z: 25, sym: 'Mn', col: 6, row: 3, grp: 3 }, { z: 26, sym: 'Fe', col: 7, row: 3, grp: 3 },
  { z: 27, sym: 'Co', col: 8, row: 3, grp: 3 }, { z: 28, sym: 'Ni', col: 9, row: 3, grp: 3 },
  { z: 29, sym: 'Cu', col: 10, row: 3, grp: 3 }, { z: 30, sym: 'Zn', col: 11, row: 3, grp: 3 },
  { z: 31, sym: 'Ga', col: 12, row: 3, grp: 4 }, { z: 32, sym: 'Ge', col: 13, row: 3, grp: 5 },
  { z: 33, sym: 'As', col: 14, row: 3, grp: 5 }, { z: 34, sym: 'Se', col: 15, row: 3, grp: 0 },
  { z: 35, sym: 'Br', col: 16, row: 3, grp: 6 }, { z: 36, sym: 'Kr', col: 17, row: 3, grp: 7 },
  { z: 37, sym: 'Rb', col: 0, row: 4, grp: 1 }, { z: 38, sym: 'Sr', col: 1, row: 4, grp: 2 },
  { z: 39, sym: 'Y', col: 2, row: 4, grp: 3 }, { z: 40, sym: 'Zr', col: 3, row: 4, grp: 3 },
  { z: 41, sym: 'Nb', col: 4, row: 4, grp: 3 }, { z: 42, sym: 'Mo', col: 5, row: 4, grp: 3 },
  { z: 43, sym: 'Tc', col: 6, row: 4, grp: 3 }, { z: 44, sym: 'Ru', col: 7, row: 4, grp: 3 },
  { z: 45, sym: 'Rh', col: 8, row: 4, grp: 3 }, { z: 46, sym: 'Pd', col: 9, row: 4, grp: 3 },
  { z: 47, sym: 'Ag', col: 10, row: 4, grp: 3 }, { z: 48, sym: 'Cd', col: 11, row: 4, grp: 3 },
  { z: 49, sym: 'In', col: 12, row: 4, grp: 4 }, { z: 50, sym: 'Sn', col: 13, row: 4, grp: 4 },
  { z: 51, sym: 'Sb', col: 14, row: 4, grp: 5 }, { z: 52, sym: 'Te', col: 15, row: 4, grp: 5 },
  { z: 53, sym: 'I', col: 16, row: 4, grp: 6 }, { z: 54, sym: 'Xe', col: 17, row: 4, grp: 7 },
  { z: 55, sym: 'Cs', col: 0, row: 5, grp: 1 }, { z: 56, sym: 'Ba', col: 1, row: 5, grp: 2 },
  { z: 57, sym: 'La', col: 2, row: 5, grp: 8 }, { z: 72, sym: 'Hf', col: 3, row: 5, grp: 3 },
  { z: 73, sym: 'Ta', col: 4, row: 5, grp: 3 }, { z: 74, sym: 'W', col: 5, row: 5, grp: 3 },
  { z: 75, sym: 'Re', col: 6, row: 5, grp: 3 }, { z: 76, sym: 'Os', col: 7, row: 5, grp: 3 },
  { z: 77, sym: 'Ir', col: 8, row: 5, grp: 3 }, { z: 78, sym: 'Pt', col: 9, row: 5, grp: 3 },
  { z: 79, sym: 'Au', col: 10, row: 5, grp: 3 }, { z: 80, sym: 'Hg', col: 11, row: 5, grp: 3 },
  { z: 81, sym: 'Tl', col: 12, row: 5, grp: 4 }, { z: 82, sym: 'Pb', col: 13, row: 5, grp: 4 },
  { z: 83, sym: 'Bi', col: 14, row: 5, grp: 4 }, { z: 84, sym: 'Po', col: 15, row: 5, grp: 5 },
  { z: 85, sym: 'At', col: 16, row: 5, grp: 6 }, { z: 86, sym: 'Rn', col: 17, row: 5, grp: 7 },
  { z: 87, sym: 'Fr', col: 0, row: 6, grp: 1 }, { z: 88, sym: 'Ra', col: 1, row: 6, grp: 2 },
  { z: 89, sym: 'Ac', col: 2, row: 6, grp: 9 }, { z: 104, sym: 'Rf', col: 3, row: 6, grp: 3 },
  { z: 105, sym: 'Db', col: 4, row: 6, grp: 3 }, { z: 106, sym: 'Sg', col: 5, row: 6, grp: 3 },
  { z: 107, sym: 'Bh', col: 6, row: 6, grp: 3 }, { z: 108, sym: 'Hs', col: 7, row: 6, grp: 3 },
  { z: 109, sym: 'Mt', col: 8, row: 6, grp: 3 }, { z: 110, sym: 'Ds', col: 9, row: 6, grp: 3 },
  { z: 111, sym: 'Rg', col: 10, row: 6, grp: 3 }, { z: 112, sym: 'Cn', col: 11, row: 6, grp: 3 },
  { z: 113, sym: 'Nh', col: 12, row: 6, grp: 4 }, { z: 114, sym: 'Fl', col: 13, row: 6, grp: 4 },
  { z: 115, sym: 'Mc', col: 14, row: 6, grp: 4 }, { z: 116, sym: 'Lv', col: 15, row: 6, grp: 4 },
  { z: 117, sym: 'Ts', col: 16, row: 6, grp: 6 }, { z: 118, sym: 'Og', col: 17, row: 6, grp: 7 },
];

function tintByMaterial(root: THREE.Object3D, matchSubstring: string, hex: number): void {
  const key = matchSubstring.toLowerCase();
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      const mName = (child.material.name || '').toLowerCase();
      const cName = (child.name || '').toLowerCase();
      if (mName.includes(key) || cName.includes(key)) {
        const m = child.material.clone();
        m.color.setHex(hex);
        child.material = m;
      }
    }
  });
}

function textureByMaterial(root: THREE.Object3D, matchSubstring: string, tex: THREE.CanvasTexture, roughness = 0.88): void {
  const key = matchSubstring.toLowerCase();
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      const mName = (child.material.name || '').toLowerCase();
      const cName = (child.name || '').toLowerCase();
      if (mName.includes(key) || cName.includes(key)) {
        const m = child.material.clone();
        m.color.setHex(0xffffff);
        m.map = tex;
        m.roughness = roughness;
        m.needsUpdate = true;
        child.material = m;
      }
    }
  });
}

/** Draw terracotta/rust/cream geometric kilim rug (top layer of 4A's iconic double-rug stack!) */
function drawTerracottaKilim(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#a8472e';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#efe0be';
  ctx.lineWidth = 22;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#1f3648';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.fillStyle = '#d89b3c';
  for (let i = 54; i < w - 54; i += 32) {
    ctx.fillRect(i, 42, 16, 16);
    ctx.fillRect(i, h - 58, 16, 16);
  }
  const cx = w / 2;
  const cy = h / 2;
  for (const [ox, oy] of [[-120, 0], [0, 0], [120, 0]]) {
    for (const [rx, ry, col] of [
      [68, 92, '#efe0be'],
      [48, 66, '#1f3648'],
      [30, 42, '#d89b3c'],
      [14, 20, '#8a2b22'],
    ] as Array<[number, number, string]>) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy - ry);
      ctx.lineTo(cx + ox + rx, cy + oy);
      ctx.lineTo(cx + ox, cy + oy + ry);
      ctx.lineTo(cx + ox - rx, cy + oy);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** Draw faux-marbled peach/beige wainscoting texture matching the real Stage 25 elevator hall! */
function drawFauxMarble(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#dab58e';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    const x = ((i * 73) % w);
    const y = ((i * 119) % h);
    const r = 36 + (i % 5) * 24;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(182,126,78,0.34)' : 'rgba(244,224,196,0.38)');
    g.addColorStop(1, 'rgba(218,181,142,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(140,86,44,0.22)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 12; v++) {
    ctx.beginPath();
    ctx.moveTo((v * 52) % w, 0);
    ctx.bezierCurveTo((v * 90 + 40) % w, h * 0.35, (v * 33 + 80) % w, h * 0.7, (v * 110) % w, h);
    ctx.stroke();
  }
  ctx.strokeStyle = '#efe8d8';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
}

/** Draw colorful floral/patchwork upholstery for Penny's iconic accent chair & tapestry */
function drawFloralPatchwork(ctx: CanvasRenderingContext2D, w: number, h: number, bg = '#f6efe4'): void {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const cols = ['#ec4899', '#f97316', '#84cc16', '#06b6d4', '#a855f7', '#eab308'];
  for (let y = 26; y < h; y += 54) {
    for (let x = 26; x < w; x += 54) {
      const idx = Math.floor((x + y * 3) / 54) % cols.length;
      ctx.fillStyle = cols[idx];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw black-and-white geometric patterned tile backsplash matching Penny's real kitchen! */
function drawBwTile(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#ebe8e2';
  ctx.fillRect(0, 0, w, h);
  const step = 64;
  ctx.strokeStyle = '#2c2f34';
  ctx.lineWidth = 4;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      ctx.strokeRect(x + 4, y + 4, step - 8, step - 8);
      ctx.beginPath();
      ctx.arc(x + step / 2, y + step / 2, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3b3e44';
      ctx.fillRect(x + step / 2 - 4, y + step / 2 - 4, 8, 8);
    }
  }
}

function drawPhysicsBoard1(ctx: CanvasRenderingContext2D, cw: number, ch: number, bazinga: boolean): void {
  ctx.fillStyle = '#eceae2';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, cw - 16, ch - 16);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 36px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('M-THEORY / STRING COMPACTIFICATION (11-D)', 34, 58);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, 72);
  ctx.lineTo(815, 72);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold italic 33px Georgia, serif';
  ctx.fillText('S = -T₀ ∫ d²σ √(-h) hᵃᵇ ∂ₐXᵘ ∂_b X_u', 38, 138);
  ctx.fillStyle = '#b91c1c';
  ctx.fillText('iℏ ∂ψ/∂t = [ -ℏ²/(2m) ∇² + V(r,t) ] ψ', 38, 206);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('R_μν - ½ R g_μν + Λ g_μν = (8πG / c⁴) T_μν', 38, 274);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.strokeRect(560, 325, 224, 178);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('?  ½|alive⟩ + ½|dead⟩', 524, 550);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('Do NOT erase — S.L.C.', 40, 712);
  if (bazinga) {
    ctx.save();
    ctx.translate(cw / 2, ch / 2 - 15);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-355, -135, 710, 250);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 16;
    ctx.strokeRect(-355, -135, 710, 250);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 124px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BAZINGA!', 0, -18);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('(The sign error was intentional.)', 0, 66);
    ctx.restore();
  }
}

function drawPhysicsBoard2(ctx: CanvasRenderingContext2D, cw: number, ch: number): void {
  ctx.fillStyle = '#eceae2';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, cw - 16, ch - 16);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 36px Arial, sans-serif';
  ctx.fillText('DOPPLER EFFECT & SUPERFLUIDITY', 38, 60);
  for (let i = 1; i <= 6; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#0f172a' : '#1d4ed8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(170 + i * 26, 268, i * 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = 'bold italic 31px Georgia, serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('f = f₀ · (v ± v_o) / (v ∓ v_s)', 470, 244);
  ctx.fillStyle = '#b91c1c';
  ctx.fillText('MON: THAI · TUE: CHEESECAKE', 42, 620);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 25px sans-serif';
  ctx.fillText('SAT 8:15 PM: LAUNDRY NIGHT', 42, 686);
}

function drawPeriodicTable(ctx: CanvasRenderingContext2D, cw: number, ch: number): void {
  ctx.fillStyle = '#f8f5ec';
  ctx.fillRect(0, 0, cw, ch);
  ctx.fillStyle = '#e2dcd0';
  ctx.fillRect(0, 0, cw, 38);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PERIODIC TABLE OF THE ELEMENTS', cw / 2, 102);
  const grpColors = ['#34d399', '#f87171', '#fb923c', '#facc15', '#60a5fa', '#2dd4bf', '#a78bfa', '#818cf8', '#f472b6', '#e879f9'];
  const padX = 28;
  const startY = 136;
  const cellW = (cw - padX * 2) / 18;
  const cellH = 66;
  for (const el of PERIODIC_ELEMENTS) {
    const x = padX + el.col * cellW;
    const y = startY + el.row * cellH;
    ctx.fillStyle = grpColors[el.grp] ?? '#cbd5e1';
    ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(el.z), x + 6, y + 17);
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(el.sym, x + cellW / 2, y + 48);
  }
}

function drawTvScreen(ctx: CanvasRenderingContext2D, cw: number, ch: number, channel: number): void {
  if (channel === 0) {
    const g = ctx.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, '#091529');
    g.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HALO NIGHT', cw / 2, ch * 0.42);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('4A vs KOOTHRAPPALI · 8:00 PM', cw / 2, ch * 0.65);
  } else if (channel === 1) {
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAR TREK MARATHON', cw / 2, ch * 0.45);
    ctx.fillStyle = '#60a5fa';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('LIVE LONG & PROSPER', cw / 2, ch * 0.68);
  } else {
    ctx.fillStyle = '#0f2f24';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CALTECH LECTURE #404', cw / 2, ch * 0.38);
    ctx.fillStyle = '#86efac';
    ctx.font = 'italic 32px Georgia, serif';
    ctx.fillText('∫ e^(-αx²) dx = √(π / α)', cw / 2, ch * 0.64);
  }
}

/** Multi-pane Pasadena window block placed flush along any wall or diagonal */
function makeMultiWindow(
  b: SetBuilder,
  cx: number,
  yBot: number,
  yTop: number,
  cz: number,
  w: number,
  rotY: number,
  cols: number,
  rows: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  drapeColor?: number
): void {
  const h = yTop - yBot;
  const grp = new THREE.Group();
  grp.position.set(cx, (yBot + yTop) / 2, cz);
  grp.rotation.y = rotY;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
  grp.add(pane);
  const bar = (bw: number, bh: number, bd: number, bx: number, by: number, bz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frameMat);
    m.position.set(bx, by, bz);
    grp.add(m);
  };
  bar(w + 0.14, 0.09, 0.22, 0, -h / 2 + 0.045, 0);
  bar(w + 0.14, 0.09, 0.22, 0, h / 2 - 0.045, 0);
  bar(0.09, h, 0.22, -w / 2, 0, 0);
  bar(0.09, h, 0.22, w / 2, 0, 0);
  for (let c = 1; c < cols; c++) bar(0.04, h, 0.08, -w / 2 + (w * c) / cols, 0, 0);
  for (let r = 1; r < rows; r++) bar(w, 0.04, 0.08, 0, -h / 2 + (h * r) / rows, 0);
  if (drapeColor !== undefined) {
    const dMat = makeFabricMat(drapeColor, drapeColor, 0.88);
    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.46, h + 0.36, 0.1), dMat);
      drape.position.set(side * (w / 2 - 0.1), -0.06, 0.18);
      grp.add(drape);
    }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, w + 0.44, 10), makeMetalMat(0x2a2622, 0.4, 0.8));
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, h / 2 + 0.16, 0.18);
    grp.add(rod);
  }
  b.group.add(grp);
}

function makeWallSconce(parent: THREE.Group, x: number, y: number, z: number, rotY: number, brassMat: THREE.Material, glowMat: THREE.Material): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), brassMat);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), glowMat);
  bowl.position.set(0, -0.02, 0.06);
  g.add(plate, bowl);
  parent.add(g);
}

/**
 * EXACT 1:1 Photo-Verified Replica of The Big Bang Theory (2311 N. Los Robles Ave, Pasadena)
 * Matched to Iñaki Aliste Lizarralde Floorplan + Real Warner Bros Stage 25 Set Photographs:
 *   • Center: 4th-Floor Landing, Brick Stairwells UP (left) & DOWN (right), Dark-Wood Elevator + Yellow X Tape
 *   • Left:   FULL Walkable Penny's Apartment 4B (Turquoise Sofa, Coral Brick Peninsula, Seafoam Bedroom + Paper Lanterns, Lavender Bath)
 *   • Right:  FULL Walkable Apartment 4A (Diagonal Bookcase Wall, Layered Navy+Kilim Rugs, Raised Bay Window, Honey-Oak Kitchen, 3 Back Rooms)
 */
export function buildTbbtSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const H = 3.25;

  // ── PHOTO-MATCHED PBR MATERIALS ──
  const oak4AMat = makeWoodMat('oak', 6, 5, 0.54, 0.16);
  oak4AMat.color.setHex(0xc99662);
  const oak4BMat = makeWoodMat('oak', 6, 5, 0.58, 0.12);
  oak4BMat.color.setHex(0xbd8d63);
  const honeyOakCabMat = makeWoodMat('oak', 2, 1.5, 0.46, 0.18);
  honeyOakCabMat.color.setHex(0xc48d4e);
  const cherryIslandMat = makeWoodMat('oak', 1.6, 1.2, 0.48, 0.14);
  cherryIslandMat.color.setHex(0xa65331);
  const darkWoodMat = makeWoodMat('dark', 2, 1.5, 0.46, 0.16);
  const walnutMat = makeWoodMat('walnut', 2, 1.5, 0.48, 0.18);
  const mahogElevMat = makeWoodMat('dark', 1.5, 2, 0.42, 0.22);
  mahogElevMat.color.setHex(0x4a2918);

  const hallTileMat = makeTileMat('#e2d8c5', '#c8bba4', 6, 5);
  const hallCarpetMat = makeFabricMat(0x285c52, 0x3b786c, 0.94);
  const hallUpperMat = makePlasterMat('#9ba4a8', 3, 2, 0.88);
  const fauxMarbleTex = createSignTexture('tbbt_faux_marble_v2', 512, 512, drawFauxMarble);
  const fauxMarbleMat = new THREE.MeshStandardMaterial({ map: fauxMarbleTex, roughness: 0.58, metalness: 0.04 });
  const hallBrickMat = makeBrickMat('red', 3, 2.5);
  const pennyBrickMat = makeBrickMat('red', 2.5, 2.5);

  const apt4AWallMat = makePlasterMat('#cbb896', 4, 2, 0.88);
  const apt4BWallMat = makePlasterMat('#d7d2c4', 4, 2, 0.88);
  const pennyBedWallMat = makePlasterMat('#9bb6b8', 3, 2, 0.86);
  const pennyBathWallMat = makePlasterMat('#c7a5c9', 2, 2, 0.86);
  const bath4AWallMat = makePlasterMat('#e6d9a2', 2, 2, 0.86);
  const sheldonWallMat = makePlasterMat('#dad2bf', 3, 2, 0.88);
  const leonardWallMat = makePlasterMat('#c5ad8c', 3, 2, 0.88);
  const ceilMat = makePlasterMat('#e5ded0', 5, 4, 0.94);
  const hallCeilMat = makePlasterMat('#c4c7c9', 3, 3, 0.92);

  const creamTrimMat = new THREE.MeshStandardMaterial({ color: 0xefe8d8, roughness: 0.48 });
  const whiteDoorMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.5 });
  const sageBacksplashMat = makeTileMat('#8da287', '#71856c', 6, 2);
  const bwTileTex = createSignTexture('tbbt_4b_bwtile', 256, 256, drawBwTile);
  bwTileTex.wrapS = THREE.RepeatWrapping;
  bwTileTex.wrapT = THREE.RepeatWrapping;
  bwTileTex.repeat.set(3, 1);
  const pennyBacksplashMat = new THREE.MeshStandardMaterial({ map: bwTileTex, roughness: 0.36 });
  const bathTileFloorMat = makeTileMat('#cad4cb', '#9aa89c', 4, 4);
  const pennyBathFloorMat = makeTileMat('#eddce4', '#d1bcc7', 4, 4);

  const slateBlueDoorHex = 0x6b8299;
  const steelMat = makeMetalMat(0xbcc4cd, 0.3, 0.88);
  const chromeMat = makeMetalMat(0xdce2e8, 0.16, 0.94);
  const brassMat = makeMetalMat(0xdcb45c, 0.24, 0.9);
  const darkIronMat = makeMetalMat(0x20242b, 0.4, 0.82);
  const winGlassMat = makeGlassMat(0xdff2ff, 0.16);
  const sconceGlowMat = makeEmissiveMat(0xffe1aa, 1.35);
  const coralCounterMat = new THREE.MeshStandardMaterial({ color: 0xc96a53, roughness: 0.42, metalness: 0.04 });

  // ══════════════════════════════════════════════════════════════
  // A. STRICTLY DISJOINT FLOOR SLABS (Y = 0, ZERO Z-FIGHTING!)
  // ══════════════════════════════════════════════════════════════
  // 1. Hallway Landing (x: -3..+3, z: -0.3..+4.6)
  b.addFloor(6.0, 4.9, 0, 0, 2.15, hallTileMat);
  b.addFloorInlay(4.4, 3.1, 0, 0.018, 1.85, hallCarpetMat, 0.016);
  b.addCeiling(6.0, 4.9, 0, H, 2.15, hallCeilMat);
  b.addCeiling(6.0, 2.5, 0, H, -1.55, hallCeilMat);

  // 2–4. North Stairwell & Elevator Shafts (NO y=0 slab in right stairwell pit!)
  // Hallway left stairwell UP (x: -3.0..-1.2, z: -2.8..-0.3)
  b.addBox(1.8, 0.12, 2.5, -2.1, -0.06, -1.55, hallBrickMat);
  for (let i = 0; i < 8; i++) {
    const sy = 0.2 * (i + 1);
    const sz = -0.38 - i * 0.28;
    b.addBox(1.66, sy, 0.28, -2.1, sy / 2, sz, hallCarpetMat, { castShadow: false });
    b.addBox(0.06, sy + 0.04, 0.28, -1.24, sy / 2, sz, creamTrimMat, { castShadow: false });
    b.addBox(1.66, 0.03, 0.04, -2.1, sy + 0.01, sz + 0.13, oak4AMat, { castShadow: false });
  }
  b.addBox(1.76, 1.6, 0.36, -2.1, 0.8, -2.62, hallCarpetMat, { castShadow: false });
  b.stairs.push({
    minX: -2.95,
    maxX: -1.25,
    minZ: -2.45,
    maxZ: -0.3,
    axis: 'z',
    startCoord: -0.3,
    endCoord: -2.45,
    startY: 0,
    endY: 1.6,
  });
  b.addPlatform(-3.0, -1.2, -2.8, -2.45, 1.6);
  // Handrail along left brick wall
  const upRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.4), darkIronMat);
  upRail.position.set(-2.86, 1.72, -1.45);
  upRail.rotation.x = 0.62;
  b.group.add(upRail);
  // Upper safety barrier at top of stairs so player can't walk out of stage
  b.addCollider(-3.0, -1.2, -2.85, -2.5, 1.5, 3.6);

  // Hallway right stairwell DOWN (x: +1.2..+3.0, z: -2.8..-0.3) — recessed pit!
  b.addBox(1.8, 0.12, 2.5, 2.1, -1.66, -1.55, hallBrickMat, { castShadow: false });
  for (let i = 0; i < 8; i++) {
    const topY = -0.2 * i - 0.12;
    const h = topY + 1.6;
    const sz = -0.45 - i * 0.28;
    b.addBox(1.66, h, 0.28, 2.1, -1.6 + h / 2, sz, hallCarpetMat, { castShadow: false });
    b.addBox(1.66, 0.028, 0.04, 2.1, topY, sz + 0.13, oak4AMat, { castShadow: false });
  }
  const dnRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.35), darkIronMat);
  dnRail.position.set(2.86, -0.02, -1.45);
  dnRail.rotation.x = -0.58;
  b.group.add(dnRail);
  // Transparent waist-height safety stop along z=-0.3 so players peek cleanly down without falling in
  b.addCollider(1.2, 3.0, -0.48, -0.2, 0, 2.0, 'stair_down_guard');

  // 5–8. Penny's Apt 4B Floor Slabs & Ceilings
  b.addFloor(8.4, 4.8, -7.2, 0, 2.2, oak4BMat); // Main/South
  b.addFloor(8.4, 3.0, -7.2, 0, -1.7, oak4BMat); // North Bay/Living
  b.addFloor(5.0, 4.6, -5.5, 0, -5.5, oak4BMat); // Bedroom
  b.addFloor(3.2, 3.0, -6.4, 0, -9.3, pennyBathFloorMat); // En-suite Bath
  b.addCeiling(8.4, 4.8, -7.2, H, 2.2, ceilMat);
  b.addCeiling(8.4, 3.0, -7.2, H, -1.7, ceilMat);
  b.addCeiling(5.0, 4.6, -5.5, H, -5.5, ceilMat);
  b.addCeiling(3.2, 3.0, -6.4, H, -9.3, ceilMat);

  // 9–13. Apt 4A Floor Slabs & Ceilings (widened Southward to z=+5.8 to fit HDTV + both desks!)
  b.addFloor(9.6, 7.6, 7.8, 0, 2.0, oak4AMat); // Living + Kitchen South/Center (z: -1.8..+5.8)
  b.addFloor(9.6, 3.8, 7.8, 0, -3.7, oak4AMat); // Bay Window + Back-Hall Entry
  b.addFloor(3.2, 3.2, 11.0, 0, -7.2, bathTileFloorMat); // Shared Bathroom
  b.addFloor(4.6, 4.6, 14.9, 0, -6.5, oak4AMat); // Sheldon's Bedroom
  b.addFloor(4.6, 4.8, 14.9, 0, -1.8, oak4AMat); // Leonard's Bedroom
  b.addCeiling(9.6, 7.6, 7.8, H, 2.0, ceilMat);
  b.addCeiling(9.6, 3.8, 7.8, H, -3.7, ceilMat);
  b.addCeiling(3.2, 3.2, 11.0, H, -7.2, ceilMat);
  b.addCeiling(4.6, 4.6, 14.9, H, -6.5, ceilMat);
  b.addCeiling(4.6, 4.8, 14.9, H, -1.8, ceilMat);

  // Tight outdoor-only Pasadena skyline planes placed strictly OUTSIDE exterior windows (ZERO room bleed-through!)
  const skylineMat = new THREE.MeshBasicMaterial({ map: getSkylineTexture('pasadena', ctx.initialMood) });
  const bayDiagRot = -Math.atan2(-3.0, 3.4);
  const sky4B = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.4), skylineMat);
  sky4B.position.set(-10.55, 1.9, -2.55);
  sky4B.rotation.y = bayDiagRot;
  const sky4A = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), skylineMat);
  sky4A.position.set(8.1, 1.9, -5.05);
  b.group.add(sky4B, sky4A);

  // ══════════════════════════════════════════════════════════════
  // B. ZONE 1 — 4TH-FLOOR ELEVATOR LOBBY (EXACT STAGE 25 PHOTO!)
  // ══════════════════════════════════════════════════════════════
  // Exposed red-brown brick stairwell interiors (right stairwell extends cleanly above H=3.25 — zero sky leak!)
  b.addWall(-3.0, -2.8, -3.0, -0.3, H + 1.2, 0.24, hallBrickMat, { baseY: 0, collide: true });
  b.addWall(-3.0, -2.8, -1.2, -2.8, H + 1.2, 0.24, hallBrickMat, { baseY: 0, collide: true });
  b.addWall(-1.2, -2.8, -1.2, -0.3, H + 1.2, 0.24, hallBrickMat, { baseY: 0, collide: true });
  b.addWall(1.2, -2.8, 1.2, -0.3, H + 1.95, 0.24, hallBrickMat, { baseY: -1.6, collide: false });
  b.addWall(1.2, -2.8, 3.0, -2.8, H + 1.95, 0.24, hallBrickMat, { baseY: -1.6, collide: false });
  b.addWall(3.0, -2.8, 3.0, -0.3, H + 1.95, 0.24, hallBrickMat, { baseY: -1.6, collide: false });

  // Center elevator surround wall (z = -0.3, x = -1.2..+1.2) — upper cool blue-grey + faux-marble wainscoting
  b.addWall(-1.2, -0.3, 1.2, -0.3, H, 0.24, hallUpperMat, { crownColor: 0xefe8d8, addBaseboard: true, baseboardColor: 0xefe8d8 });
  b.addBox(0.46, 1.32, 0.04, -0.96, 0.66, -0.17, fauxMarbleMat, { castShadow: false });
  b.addBox(0.46, 1.32, 0.04, 0.96, 0.66, -0.17, fauxMarbleMat, { castShadow: false });
  b.addBox(0.46, 0.06, 0.07, -0.96, 1.34, -0.16, creamTrimMat, { castShadow: false });
  b.addBox(0.46, 0.06, 0.07, 0.96, 1.34, -0.16, creamTrimMat, { castShadow: false });

  // Left & Right hallway piers with faux-marble wainscoting + warm half-dome sconces!
  for (const px of [-3.0, 3.0]) {
    const inward = px < 0 ? 1 : -1;
    b.addBox(0.16, 1.32, 0.56, px + inward * 0.06, 0.66, -0.02, fauxMarbleMat, { castShadow: false });
    b.addBox(0.18, 0.06, 0.6, px + inward * 0.06, 1.34, -0.02, creamTrimMat, { castShadow: false });
    makeWallSconce(b.group, px + inward * 0.14, 2.02, 0.28, inward > 0 ? Math.PI / 2 : -Math.PI / 2, brassMat, sconceGlowMat);
  }

  // Dark walnut/mahogany paneled double elevator doors (MATCHES PHOTO!)
  const eFrame = new THREE.Group();
  eFrame.position.set(0, 0, -0.15);
  const eJambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 0.14), creamTrimMat);
  eJambL.position.set(-0.74, 1.24, 0);
  const eJambR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 0.14), creamTrimMat);
  eJambR.position.set(0.74, 1.24, 0);
  const eHeader = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 0.16), creamTrimMat);
  eHeader.position.set(0, 2.46, 0);
  eFrame.add(eJambL, eJambR, eHeader);
  const eDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.38, 0.06), mahogElevMat);
  eDoorL.position.set(-0.34, 1.19, -0.02);
  const eDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.38, 0.06), mahogElevMat);
  eDoorR.position.set(0.34, 1.19, -0.02);
  // Subtle raised dark-wood recessed panel trims
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x361c10, roughness: 0.45 });
  for (const dx of [-0.34, 0.34]) {
    for (const py of [0.68, 1.66]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.02), trimMat);
      p.position.set(dx, py, 0.015);
      eFrame.add(p);
    }
  }
  const eSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.38, 0.03), new THREE.MeshBasicMaterial({ color: 0x050507 }));
  eSeam.position.set(0, 1.19, -0.01);
  // Bold yellow & black crossed X CAUTION tape!
  const tapeTex = createSignTexture('tbbt_caution_v3', 512, 64, (c, tw, th) => {
    c.fillStyle = '#facc15';
    c.fillRect(0, 0, tw, th);
    c.fillStyle = '#111827';
    for (let sx = -40; sx < tw + 40; sx += 110) {
      c.font = '900 30px Arial, sans-serif';
      c.fillText('CAUTION', sx, 42);
    }
  });
  const tapeMat = new THREE.MeshStandardMaterial({ map: tapeTex, roughness: 0.46 });
  const tape1 = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 0.018), tapeMat);
  tape1.position.set(0, 1.32, 0.055);
  tape1.rotation.z = 0.72;
  const tape2 = tape1.clone();
  tape2.position.set(0, 1.32, 0.072);
  tape2.rotation.z = -0.72;
  eFrame.add(eDoorL, eDoorR, eSeam, tape1, tape2);
  b.group.add(eFrame);

  // Red & white OUT OF ORDER placard centered above X (crisp large type)
  b.addFramedArt({
    key: 'tbbt_out_of_order_v4',
    x: 0,
    y: 1.88,
    z: -0.09,
    w: 0.44,
    h: 0.3,
    frameColor: 0xffffff,
    draw: (c, cw, ch) => {
      c.fillStyle = '#dc2626';
      c.fillRect(10, 10, cw - 20, ch - 20);
      c.fillStyle = '#ffffff';
      c.font = '900 58px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('OUT OF', cw / 2, ch * 0.43);
      c.fillText('ORDER', cw / 2, ch * 0.78);
    },
  });

  // Left red fire-alarm box + "IN CASE OF FIRE USE STAIRS" sign
  b.addBox(0.11, 0.14, 0.04, -0.96, 1.24, -0.15, new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 }), { castShadow: false });
  b.addFramedArt({
    key: 'tbbt_fire_sign',
    x: -0.96,
    y: 1.62,
    z: -0.16,
    w: 0.26,
    h: 0.34,
    frameColor: 0x333333,
    draw: (c, cw, ch) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#dc2626';
      c.fillRect(18, 22, cw - 36, 90);
      c.fillStyle = '#111827';
      c.font = 'bold 26px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('USE', cw / 2, 170);
      c.fillText('STAIRS', cw / 2, 206);
    },
  });

  // Right brass elevator call button panel (interactive SPARK Easter egg!)
  const callPanel = b.addBox(0.14, 0.3, 0.035, 0.96, 1.18, -0.15, brassMat, { castShadow: false });
  const callBtnMat = makeEmissiveMat(0xef4444, 1.6);
  const callBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 12), callBtnMat);
  callBtn.rotation.x = Math.PI / 2;
  callBtn.position.set(0.96, 1.18, -0.125);
  b.group.add(callBtn);
  const sparkLight = new THREE.PointLight(0xffb84d, 0, 5.5, 2);
  sparkLight.position.set(0.96, 1.18, 0.08);
  b.group.add(sparkLight);
  const sparkCount = 14;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel: Array<[number, number, number]> = [];
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = 0.96;
    sparkPos[i * 3 + 1] = 1.18;
    sparkPos[i * 3 + 2] = -0.1;
    sparkVel.push([(Math.random() - 0.5) * 1.8, 0.6 + Math.random() * 1.6, 0.3 + Math.random() * 1.2]);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkPoints = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({ color: 0xffe066, size: 0.06, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  b.group.add(sparkPoints);
  let sparkTimer = 0;
  const elevBeacon = b.addEggBeacon(0.96, 1.52, -0.02, 0xf59e0b);
  b.addInteractable({
    id: 'tbbt_elevator_btn',
    label: 'Broken Elevator Call Panel',
    actionHint: 'Press Button',
    object: callPanel,
    maxDistance: 3.6,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('spark');
      sparkTimer = 0.6;
      const attr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) attr.setXYZ(i, 0.96, 1.18, -0.1);
      attr.needsUpdate = true;
      ic.collectEasterEgg('tbbt_elevator', 'Out-of-Order Rocket-Fuel Elevator', 'The Big Bang Theory');
      ic.openInspect({
        id: 'tbbt_elevator',
        showTitle: 'THE BIG BANG THEORY · HALLWAY',
        title: 'Elevator — Out of Order Since 2003',
        quote: '“It’s still broken! Take the stairs — it builds character.”',
        description: 'Ever since Leonard mixed an experimental rocket fuel batch, the yellow caution tape on 2311 N. Los Robles Ave’s dark-wood lift has stayed crossed in an X.',
        accent: '#f59e0b',
      });
    },
  });

  // Hallway West & East walls holding opposing slate-blue doors 4B & 4A!
  b.addDoorwayWall(-3.0, -0.3, -3.0, 4.6, H, 0.24, hallUpperMat, 2.0 / 4.9, 1.24, 2.34, { trimColor: 0xefe8d8, addBaseboard: true, baseboardColor: 0xefe8d8 });
  b.addSwingingDoor({
    id: 'apt4b_front',
    label: "Penny's Door #4B",
    x: -3.0,
    z: 1.7,
    rotationY: -Math.PI / 2,
    width: 1.24,
    height: 2.32,
    color: slateBlueDoorHex,
    openAngle: -Math.PI * 0.5, // Swings inward into Penny's 4B (-X)!
    startOpen: false,
  });
  b.addFramedArt({
    key: 'tbbt_plaque_4b_v3',
    x: -2.86,
    y: 2.66,
    z: 1.7,
    rotationY: Math.PI / 2,
    w: 0.44,
    h: 0.24,
    frameColor: 0x261a0e,
    draw: (c, cw, ch) => {
      c.fillStyle = '#d4af37';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1f160a';
      c.font = 'bold 136px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('4B', cw / 2, ch / 2 + 8);
    },
  });
  // Interactive 3-knock brass knocker right next to Door 4B so BOTH knocking & entering work cleanly!
  const knocker4B = b.addBox(0.08, 0.22, 0.14, -2.86, 1.48, 2.52, brassMat, { castShadow: false });
  let pennyKnocks = 0;
  const pennyBeacon = b.addEggBeacon(-2.74, 1.76, 2.52, 0xf472b6);
  b.addInteractable({
    id: 'tbbt_penny_4b',
    label: "Knock on Penny's #4B",
    actionHint: 'Knock (×3)',
    object: knocker4B,
    maxDistance: 3.4,
    onInteract: (ic: InteractableContext) => {
      pennyKnocks += 1;
      ic.playSfx('knock');
      if (pennyKnocks < 3) {
        ic.showToast(`Knock! (${pennyKnocks}/3)`, '“Penny…”', 1.6);
      } else {
        pennyKnocks = 0;
        ic.collectEasterEgg('tbbt_penny', 'Penny’s Door #4B — 3 Knocks!', 'The Big Bang Theory');
        ic.showToast('Knock! Knock! Knock!', '“Penny! Penny! Penny!” — Open the slate-blue door to walk in!', 3.2);
      }
    },
  });

  b.addDoorwayWall(3.0, -0.3, 3.0, 4.6, H, 0.24, hallUpperMat, 2.0 / 4.9, 1.24, 2.34, { trimColor: 0xefe8d8, addBaseboard: true, baseboardColor: 0xefe8d8 });
  b.addSwingingDoor({
    id: 'apt4a_front',
    label: 'Apartment 4A Front Door',
    x: 3.0,
    z: 1.7,
    rotationY: Math.PI / 2,
    width: 1.24,
    height: 2.32,
    color: slateBlueDoorHex,
    openAngle: -Math.PI * 0.5, // Swings inward into Apt 4A (+X)!
    startOpen: false,
  });
  b.addFramedArt({
    key: 'tbbt_plaque_4a_v3',
    x: 2.86,
    y: 2.66,
    z: 1.7,
    rotationY: -Math.PI / 2,
    w: 0.44,
    h: 0.24,
    frameColor: 0x261a0e,
    draw: (c, cw, ch) => {
      c.fillStyle = '#d4af37';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1f160a';
      c.font = 'bold 136px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('4A', cw / 2, ch / 2 + 8);
    },
  });

  // Hallway South Wall + return portal door to Stage 99 Hub
  b.addWall(-3.0, 4.6, 3.0, 4.6, H, 0.24, hallUpperMat, { crownColor: 0xefe8d8, addBaseboard: true, baseboardColor: 0xefe8d8 });
  b.addPortalDoor({
    id: 'tbbt_exit_hub',
    target: 'hub',
    label: 'Return to Stage 99 Lobby',
    x: 0,
    z: 4.46,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.34,
    doorColor: 0x2f3b4a,
    accentColor: 0xf6b73c,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'BACK TO LOBBY',
  });

  // ══════════════════════════════════════════════════════════════
  // C. ZONE 2 — PENNY'S WALKABLE APARTMENT 4B (EXACT STAGE 25!)
  // ══════════════════════════════════════════════════════════════
  // Perimeter walls around 4B
  b.addWall(-11.4, -0.2, -11.4, 4.6, H, 0.24, apt4BWallMat, { addBaseboard: true, crownColor: 0xf1ede4 });
  b.addWall(-11.4, 4.6, -3.0, 4.6, H, 0.24, apt4BWallMat, { addBaseboard: true, crownColor: 0xf1ede4 });
  // Diagonal NW red-brick bay window wall: (-11.4, -0.2) -> (-8.0, -3.2)
  const bayLen = Math.hypot(3.4, -3.0);
  const bayAngle = Math.atan2(-3.0, 3.4);
  b.addWall(-11.4, -0.2, -8.0, -3.2, 0.85, 0.26, pennyBrickMat, { addBaseboard: true });
  b.addWall(-11.4, -0.2, -8.0, -3.2, 0.55, 0.26, pennyBrickMat, { baseY: 2.7, collide: false });
  b.addWall(-11.4, -0.2, -10.9, -0.64, H, 0.28, pennyBrickMat);
  b.addWall(-8.5, -2.76, -8.0, -3.2, H, 0.28, pennyBrickMat);
  // Collide across window bay at waist-height
  b.addWall(-10.9, -0.64, -8.5, -2.76, 2.7, 0.14, winGlassMat, { collide: true });
  makeMultiWindow(b, -9.7, 0.85, 2.7, -1.7, bayLen * 0.72, -bayAngle, 4, 3, creamTrimMat, winGlassMat, 0x7b843b);

  // Living area oatmeal woven rug + iconic Blender hero props!
  b.addFloorInlay(3.8, 2.9, -6.2, 0.018, 1.85, makeFabricMat(0xd4cbb8, 0xe8e0d0, 0.94), 0.016);
  // Iconic bright turquoise Klippan loveseat (tbbt_penny_sofa.glb) facing South toward TV!
  b.spawnSolidModel('tbbt_penny_sofa', { position: [-6.2, 0, 0.85], rotationY: 0, scale: 1.05 }, { id: 'penny_sofa' });
  // Pale mint-green side table + warm lamp beside sofa
  b.addBox(0.56, 0.54, 0.56, -4.78, 0.27, 0.85, makeFabricMat(0x9fd0a8), { collide: true });
  b.group.add(b.models.spawnModel('desk_lamp', { position: [-4.78, 0.54, 0.85], scale: 0.95 }));
  // Light natural-oak coffee table w/ magazines, mug & wine glass!
  b.addBox(1.22, 0.05, 0.68, -6.2, 0.42, 2.15, oak4BMat, { collide: true });
  for (const [lx, lz] of [[-6.72, 1.88], [-5.68, 1.88], [-6.72, 2.42], [-5.68, 2.42]]) {
    b.addBox(0.06, 0.4, 0.06, lx, 0.2, lz, oak4BMat);
  }
  b.group.add(b.models.spawnModel('coffee_mug', { position: [-6.45, 0.445, 2.05], tint: 0xf97316, tintOnlyLight: true }));
  b.addBox(0.24, 0.018, 0.32, -5.92, 0.454, 2.18, makeFabricMat(0xf472b6));
  const wineGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.012, 0.14, 12), makeGlassMat(0x7f1d1d, 0.72));
  wineGlass.position.set(-6.12, 0.515, 2.28);
  b.group.add(wineGlass);
  b.addInteractable({
    id: 'tbbt_4b_wine',
    label: "Penny's Giant Wine Glass & Script",
    actionHint: 'Inspect',
    object: wineGlass,
    maxDistance: 3.4,
    onInteract: (ic) => {
      ic.playSfx('clink');
      ic.openInspect({
        id: 'tbbt_4b_wine',
        showTitle: 'THE BIG BANG THEORY · APT #4B',
        title: 'Cheesecake Factory & Auditions',
        quote: '“One more shift and I swear I’m booking Serial Ape-ist 3.”',
        description: 'Right across the hall from 4A: bright turquoise Klippan sofa, oatmeal rug, floral armchair, coral-top brick peninsula, and seafoam bedroom.',
        accent: '#06b6d4',
      });
    },
  });

  // Multi-color floral/patchwork accent armchair SW of coffee table (applies floralTex to ALL light upholstery meshes!)
  const floralTex = createSignTexture('tbbt_penny_floral', 512, 512, (c, cw, ch) => drawFloralPatchwork(c, cw, ch));
  const pennyChair = b.spawnSolidModel('armchair', { position: [-7.85, 0, 1.85], rotationY: Math.PI * 0.42 }, { id: 'penny_floral_chair' });
  pennyChair.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      const col = child.material.color;
      const lum = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
      if (lum > 0.28) {
        const fm = child.material.clone();
        fm.color.setHex(0xffffff);
        fm.map = floralTex;
        fm.roughness = 0.88;
        fm.needsUpdate = true;
        child.material = fm;
      }
    }
  });

  // Dining table & red pendant lamp inside brick bay window
  b.addBox(0.95, 0.05, 0.95, -8.55, 0.74, -1.05, oak4BMat, { collide: true });
  b.addBox(0.08, 0.72, 0.08, -8.55, 0.36, -1.05, darkWoodMat);
  b.spawnSolidModel('dining_chair', { position: [-8.0, 0, -0.55], rotationY: -Math.PI * 0.7, tint: 0xf97316, tintOnlyLight: true });
  b.spawnSolidModel('dining_chair', { position: [-9.05, 0, -0.5], rotationY: Math.PI * 0.7, tint: 0xeab308, tintOnlyLight: true });
  const redPend = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 16), makeEmissiveMat(0xef4444, 1.05));
  redPend.position.set(-8.55, 2.24, -1.05);
  const redCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 6), darkIronMat);
  redCord.position.set(-8.55, 2.86, -1.05);
  b.group.add(redPend, redCord);

  // South wall TV media console + bookshelf + red director chair near Door 4B
  b.addBox(1.85, 0.56, 0.44, -6.2, 0.28, 4.28, oak4BMat, { collide: true });
  b.addBox(1.38, 0.78, 0.05, -6.2, 0.95, 4.34, new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.28 }));
  b.addBookshelf(-4.25, 0, -2.75, 0, 1.45, 2.1, 0.34, 0x8b5a2b, true);
  b.spawnSolidModel('dining_chair', { position: [-3.75, 0, 3.65], rotationY: -Math.PI * 0.75, tint: 0xdc2626, tintOnlyLight: true });

  // Penny's colorful pop-art & botanical gallery frames along East & South living room walls
  b.addFramedArt({
    key: 'tbbt_4b_art_1',
    x: -3.14,
    y: 1.85,
    z: 0.35,
    rotationY: -Math.PI / 2,
    w: 0.58,
    h: 0.72,
    frameColor: 0x22262c,
    draw: (c, cw, ch) => {
      c.fillStyle = '#fef3c7';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#ec4899';
      c.beginPath();
      c.arc(cw / 2, ch * 0.45, 92, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#facc15';
      c.beginPath();
      c.arc(cw / 2, ch * 0.45, 42, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.font = 'bold 28px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('PASADENA SUN', cw / 2, ch - 46);
    },
  });
  b.addFramedArt({
    key: 'tbbt_4b_art_2',
    x: -3.14,
    y: 1.85,
    z: -0.65,
    rotationY: -Math.PI / 2,
    w: 0.54,
    h: 0.68,
    frameColor: 0x06b6d4,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f766e';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#fb923c';
      c.fillRect(60, 60, cw - 120, ch - 160);
      c.fillStyle = '#fef08a';
      c.font = 'bold 34px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('BLOOM', cw / 2, ch - 48);
    },
  });

  // Penny's Kitchen (West wall + white magnet fridge + B&W tile + Shaker cabinets + open shelves + coral brick peninsula!)
  b.addBox(0.68, 0.88, 3.6, -10.95, 0.44, 2.55, honeyOakCabMat, { collide: true });
  b.addBox(0.72, 0.05, 3.64, -10.95, 0.905, 2.55, coralCounterMat);
  const cabTrim4B = new THREE.MeshStandardMaterial({ color: 0xa6733b, roughness: 0.52 });
  for (const kz of [1.15, 1.85, 2.55, 3.25, 3.9]) {
    b.addBox(0.025, 0.62, 0.56, -10.6, 0.44, kz, cabTrim4B);
    b.addBox(0.03, 0.025, 0.025, -10.58, 0.64, kz + 0.18, brassMat);
  }
  b.addBox(0.03, 0.68, 3.6, -11.27, 1.28, 2.55, pennyBacksplashMat, { castShadow: false });
  b.addBox(0.38, 0.78, 2.1, -11.08, 2.02, 2.95, honeyOakCabMat);
  for (const uz of [2.25, 2.95, 3.65]) {
    b.addBox(0.025, 0.62, 0.58, -10.88, 2.02, uz, cabTrim4B);
    b.addBox(0.03, 0.025, 0.025, -10.86, 1.8, uz + 0.18, brassMat);
  }
  // Open wooden shelving upper-left with colorful dishes & mugs
  for (const sy of [1.72, 2.12]) {
    b.addBox(0.34, 0.04, 1.05, -11.08, sy, 1.32, honeyOakCabMat);
    for (let i = 0; i < 3; i++) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.08, 12), makeFabricMat([0xf472b6, 0x38bdf8, 0xfacc15][i]));
      bowl.position.set(-11.04, sy + 0.06, 1.02 + i * 0.28);
      b.group.add(bowl);
    }
  }
  const fridge4B = b.spawnSolidModel('retro_fridge', { position: [-10.88, 0, 0.3], rotationY: Math.PI / 2 }, { id: 'penny_fridge' });
  tintByMaterial(fridge4B, 'enamel', 0xedeef0);
  // Brick-base kitchen peninsula w/ coral/terracotta countertop + 2 barstools!
  b.addBox(0.76, 0.88, 2.15, -9.2, 0.44, 2.25, pennyBrickMat, { collide: true });
  b.addBox(0.96, 0.055, 2.3, -9.12, 0.905, 2.25, coralCounterMat, { collide: true });
  b.spawnSolidModel('gas_stove', { position: [-9.2, 0, 1.45], rotationY: Math.PI / 2 }, { id: 'penny_stove' });
  b.spawnSolidModel('barstool', { position: [-8.42, 0, 1.85], rotationY: -Math.PI / 2 });
  b.spawnSolidModel('barstool', { position: [-8.42, 0, 2.75], rotationY: -Math.PI / 2 });

  // Penny's Bedroom (x: -8.0..-3.0, z: -7.8..-3.2) — Seafoam Walls + Turquoise Dresser + Paper Lanterns!
  b.addDoorwayWall(-8.0, -3.2, -3.0, -3.2, H, 0.22, pennyBedWallMat, 2.6 / 5.0, 1.24, 2.32, { trimColor: 0xf1ede4, addBaseboard: true });
  b.addSwingingDoor({
    id: 'penny_bed_door',
    label: "Penny's Bedroom Door",
    x: -5.4,
    z: -3.2,
    rotationY: 0,
    width: 1.24,
    height: 2.3,
    color: 0xf4f0e8,
    openAngle: Math.PI * 0.52,
    startOpen: true,
  });
  b.addWall(-8.0, -7.8, -8.0, -3.2, H, 0.22, pennyBedWallMat, { addBaseboard: true, crownColor: 0xf1ede4 });
  b.addWall(-3.0, -7.8, -3.0, -3.2, H, 0.22, pennyBedWallMat, { addBaseboard: true, crownColor: 0xf1ede4 });
  b.addDoorwayWall(-8.0, -7.8, -4.8, -7.8, H, 0.22, pennyBedWallMat, 0.5, 1.18, 2.3, { trimColor: 0xf1ede4, addBaseboard: true });
  b.addSwingingDoor({
    id: 'penny_bath_door',
    label: "Penny's Bathroom Door",
    x: -6.4,
    z: -7.8,
    rotationY: 0,
    width: 1.18,
    height: 2.28,
    color: 0xf4f0e8,
    openAngle: Math.PI * 0.52,
    startOpen: true,
  });
  b.addWall(-4.8, -7.8, -3.0, -7.8, H, 0.22, pennyBedWallMat, { addBaseboard: true, crownColor: 0xf1ede4 });
  // White louvered bi-fold closet doors on West wall (with horizontal slat louvers!)
  b.addBox(0.08, 2.15, 1.35, -7.86, 1.075, -6.2, whiteDoorMat);
  for (let ly = 0.35; ly <= 1.95; ly += 0.14) {
    b.addBox(0.095, 0.035, 0.56, -7.85, ly, -6.54, creamTrimMat, { castShadow: false });
    b.addBox(0.095, 0.035, 0.56, -7.85, ly, -5.86, creamTrimMat, { castShadow: false });
  }
  // Framed yellow poppy art & pink/green floral curtains flanking Penny's dresser!
  b.addFramedArt({
    key: 'tbbt_penny_poppy',
    x: -7.86,
    y: 1.72,
    z: -3.55,
    rotationY: Math.PI / 2,
    w: 0.44,
    h: 0.58,
    frameColor: 0xd9f99d,
    draw: (c, cw, ch) => {
      c.fillStyle = '#d9f99d';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.arc(cw / 2, ch * 0.45, 76, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#111827';
      c.beginPath();
      c.arc(cw / 2, ch * 0.45, 22, 0, Math.PI * 2);
      c.fill();
    },
  });
  b.addBox(0.12, 2.35, 0.42, -7.82, 1.45, -5.25, makeFabricMat(0xf472b6, 0xfda4af, 0.9));
  // Iconic curvy turquoise dresser + lime/hot-pink lamp (tbbt_penny_dresser.glb)!
  b.spawnSolidModel('tbbt_penny_dresser', { position: [-7.5, 0, -4.45], rotationY: Math.PI / 2, scale: 1.04 }, { id: 'penny_dresser' });
  // Green-and-white patterned bedroom accent chair facing dresser (clear of swinging bedroom door!)
  const pennyBedChair = b.spawnSolidModel('armchair', { position: [-6.85, 0, -5.05], rotationY: -Math.PI * 0.65, scale: 0.85 }, { id: 'penny_bed_chair' });
  tintByMaterial(pennyBedChair, 'armchair_fabric', 0x65a30d);
  // Penny's bed (turquoise sheets + orange patchwork quilt + floral tapestry behind!)
  const pennyBed = b.spawnSolidModel('bed_frame', { position: [-4.22, 0, -5.25], rotationY: -Math.PI / 2 }, { id: 'penny_bed' });
  const patchworkTex = createSignTexture('tbbt_penny_quilt', 512, 512, (c, cw, ch) => drawFloralPatchwork(c, cw, ch, '#f97316'));
  textureByMaterial(pennyBed, 'duvet', patchworkTex, 0.9);
  b.addFloorInlay(1.5, 0.92, -5.75, 0.02, -5.1, makeFabricMat(0xdb2777, 0xf472b6, 0.95), 0.016); // Hot-pink rug!
  const tapestry = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.15), new THREE.MeshStandardMaterial({ map: floralTex, roughness: 0.9 }));
  tapestry.position.set(-4.1, 1.55, -7.66);
  b.group.add(tapestry);
  // Iconic clustered hanging paper lanterns (tbbt_paper_lanterns.glb)!
  b.group.add(b.models.spawnModel('tbbt_paper_lanterns', { position: [-4.65, H - 1.15, -6.05], scale: 1.05, castShadow: false }));
  // Lime-green laundry hamper
  const pennyHamper = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.56, 14), makeFabricMat(0x84cc16));
  pennyHamper.position.set(-3.55, 0.28, -3.75);
  b.group.add(pennyHamper);

  // Penny's En-Suite Lavender-Pink Bathroom (x: -8.0..-4.8, z: -10.8..-7.8)
  b.addWall(-8.0, -10.8, -8.0, -7.8, H, 0.22, pennyBathWallMat, { addBaseboard: true });
  b.addWall(-8.0, -10.8, -4.8, -10.8, H, 0.22, pennyBathWallMat, { addBaseboard: true });
  b.addWall(-4.8, -10.8, -4.8, -7.8, H, 0.22, pennyBathWallMat, { addBaseboard: true });
  b.addBox(1.1, 0.8, 0.52, -7.25, 0.4, -10.42, whiteDoorMat, { collide: true });
  b.addBox(1.14, 0.05, 0.56, -7.25, 0.825, -10.42, new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.25 }));
  const pSink = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.045, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16 }));
  pSink.position.set(-7.25, 0.86, -10.4);
  const pFaucet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), steelMat);
  pFaucet.position.set(-7.25, 0.92, -10.58);
  b.group.add(pSink, pFaucet);
  b.addBox(0.86, 0.96, 0.03, -7.25, 1.56, -10.68, creamTrimMat, { castShadow: false });
  b.addBox(0.78, 0.88, 0.04, -7.25, 1.56, -10.66, new THREE.MeshStandardMaterial({ color: 0xd9e4ec, metalness: 0.92, roughness: 0.06 }), { castShadow: false });
  for (const sx of [-7.75, -6.75]) {
    const sGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), sconceGlowMat);
    sGlobe.position.set(sx, 1.62, -10.64);
    b.group.add(sGlobe);
  }
  b.addFloorInlay(0.95, 0.56, -6.55, 0.02, -9.35, makeFabricMat(0xc084fc, 0xe9d5ff, 0.94), 0.016);
  b.addBox(0.78, 0.52, 1.6, -5.22, 0.26, -8.85, whiteDoorMat, { collide: true });
  const pCurtainTex = createSignTexture('tbbt_penny_shower', 256, 256, (c, cw, ch) => {
    c.fillStyle = '#fdf2f8';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#f9a8d4';
    for (let x = 0; x < cw; x += 32) c.fillRect(x, 0, 14, ch);
  });
  const pCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 1.82),
    new THREE.MeshStandardMaterial({ map: pCurtainTex, roughness: 0.82, side: THREE.DoubleSide })
  );
  pCurtain.position.set(-5.64, 1.24, -8.85);
  pCurtain.rotation.y = Math.PI / 2;
  b.group.add(pCurtain);
  b.spawnSolidModel('toilet_vanity', { position: [-5.35, 0, -10.35], rotationY: 0 }, { id: 'penny_toilet' });
  b.addBox(0.55, 1.25, 0.48, -7.55, 0.625, -8.5, makeFabricMat(0x84cc16), { collide: true });

  // ══════════════════════════════════════════════════════════════
  // D. ZONE 3 — SHELDON & LEONARD'S APT 4A (EXACT STAGE 25!)
  // ══════════════════════════════════════════════════════════════
  // Outer walls (expanded Southward to z = +5.8 to fit HDTV + both desks!)
  b.addWall(3.0, 5.8, 12.6, 5.8, H, 0.24, apt4AWallMat, { addBaseboard: true, crownColor: 0xefe8d8 });
  b.addWall(12.6, 0.6, 12.6, 5.8, H, 0.24, apt4AWallMat, { addBaseboard: true, crownColor: 0xefe8d8 });
  b.addWall(3.0, 4.6, 3.0, 5.8, H, 0.24, apt4AWallMat, { addBaseboard: true, crownColor: 0xefe8d8 });

  // 45° NW Diagonal Wall: (+3.0, -0.2) -> (+6.8, -4.4)
  const diagLen = Math.hypot(3.8, -4.2);
  const diagAng = Math.atan2(-4.2, 3.8);
  const diagNX = Math.sin(-diagAng); // ~+0.742 pointing SE into Apt 4A
  const diagNZ = Math.cos(-diagAng); // ~+0.671
  const diagPt = (u: number, d: number): [number, number] => [3.0 + 3.8 * u + diagNX * d, -0.2 - 4.2 * u + diagNZ * d];
  b.addWall(3.0, -0.2, 6.8, -4.4, H, 0.24, apt4AWallMat, { addBaseboard: true, crownColor: 0xefe8d8 });

  // Tall dark-wood bookcases flanking closet door + whiteboard on diagonal wall!
  const [bk1x, bk1z] = diagPt(0.18, 0.28);
  b.addBookshelf(bk1x, 0, bk1z, -diagAng, 1.45, 2.28, 0.34, 0x3b2618, true);
  const [bk2x, bk2z] = diagPt(0.84, 0.28);
  b.addBookshelf(bk2x, 0, bk2z, -diagAng, 1.28, 2.28, 0.34, 0x3b2618, true);
  // Warm honey-wood coat closet door framed flush on diagonal wall
  const [clx, clz] = diagPt(0.46, 0.14);
  const closetLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.2, 0.05), honeyOakCabMat);
  closetLeaf.position.set(clx, 1.1, clz);
  closetLeaf.rotation.y = -diagAng;
  b.group.add(closetLeaf);

  // Interactive Physics Whiteboard #1 (M-Theory / Bazinga!) mounted right beside DNA helix!
  let bazingaActive = false;
  const wb1Canvas = document.createElement('canvas');
  wb1Canvas.width = 1024;
  wb1Canvas.height = 768;
  const wb1Ctx = wb1Canvas.getContext('2d')!;
  drawPhysicsBoard1(wb1Ctx, 1024, 768, false);
  const wb1Tex = new THREE.CanvasTexture(wb1Canvas);
  wb1Tex.colorSpace = THREE.SRGBColorSpace;
  const [wb1x, wb1z] = diagPt(0.66, 0.16);
  const wb1Face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.86),
    new THREE.MeshStandardMaterial({ map: wb1Tex, roughness: 0.6 })
  );
  wb1Face.position.set(wb1x, 1.56, wb1z);
  wb1Face.rotation.y = -diagAng;
  b.group.add(wb1Face);
  b.addInteractable({
    id: 'tbbt_bazinga_board',
    label: 'Physics Whiteboard #1',
    actionHint: 'Reveal Note',
    object: wb1Face,
    maxDistance: 4.2,
    onInteract: (ic) => {
      bazingaActive = !bazingaActive;
      drawPhysicsBoard1(wb1Ctx, 1024, 768, bazingaActive);
      wb1Tex.needsUpdate = true;
      ic.playSfx('click');
      ic.showToast(bazingaActive ? 'BAZINGA!' : 'M-Theory Restored', bazingaActive ? 'Classic blunder!' : 'Equations reset.', 2.2);
    },
  });

  // Spinning DNA double helix on pedestal beside diagonal bookcase
  const [dnax, dnaz] = diagPt(0.72, 0.65);
  b.addBox(0.46, 0.94, 0.46, dnax, 0.47, dnaz, walnutMat, { collide: true });
  const dnaModel = b.models.spawnModel('dna_helix', { position: [dnax, 0.94, dnaz], scale: 1.32 });
  b.group.add(dnaModel);

  // Diagonal Layered Rugs (-45°!) — Navy base rug + Terracotta Kilim top rug (ZERO z-fighting!)
  const kilimTex = createSignTexture('tbbt_kilim_v3', 512, 512, drawTerracottaKilim);
  b.addFloorInlay(4.1, 3.1, 6.25, 0.018, 0.72, makeFabricMat(0x23415d, 0x2f5375, 0.95), 0.014, -diagAng);
  const kilimMat = new THREE.MeshStandardMaterial({
    map: kilimTex,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  });
  b.addFloorInlay(2.95, 1.9, 6.25, 0.036, 0.72, kilimMat, 0.012, -diagAng);

  // Brown tufted leather sofa facing SE parallel to diagonal wall (Sheldon's Spot!)
  const sofa = b.spawnSolidModel('tufted_sofa', { position: [5.55, 0, -0.05], rotationY: -diagAng }, { id: '4a_sofa' });
  tintByMaterial(sofa, 'upholstery', 0x6e3b1f);
  tintByMaterial(sofa, 'pillow', 0xd9a441);
  // Highlighted Sheldon's Spot cushion + Easter egg!
  const spotBeacon = b.addEggBeacon(5.1, 1.05, 0.25, 0xf59e0b);
  b.addInteractable({
    id: 'tbbt_sheldon_spot',
    label: "Sheldon's Spot",
    actionHint: 'Inspect Spot',
    object: sofa,
    maxDistance: 3.6,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('tbbt_spot', "Sheldon's Spot", 'The Big Bang Theory');
      ic.openInspect({
        id: 'tbbt_spot',
        showTitle: 'THE BIG BANG THEORY · APT #4A',
        title: "Sheldon's Spot (Do Not Sit Here)",
        quote: '“In the winter that seat is close enough to the radiator to remain warm...”',
        description: 'Ideal angle to the TV, prime cross-breeze, and strictly reserved under Article 4 of the Roommate Agreement.',
        accent: '#f59e0b',
      });
    },
  });

  // Cream/ivory upholstered armchair w/ bright orange-red accent pillow tucked naturally against backrest!
  const creamChair = b.spawnSolidModel('armchair', { position: [7.65, 0, -0.22], rotationY: -Math.PI * 0.65 }, { id: '4a_cream_chair' });
  tintByMaterial(creamChair, 'armchair_fabric', 0xdfd5be);
  const orangePillow = b.addBox(0.3, 0.24, 0.09, 7.77, 0.54, -0.16, makeFabricMat(0xe04f2a));
  orangePillow.rotation.set(-0.38, -Math.PI * 0.65, 0);
  // Vintage wooden steamer trunk beside left arm of sofa + entryway console & dartboard (matches Stage 25 photo!)
  b.addBox(0.54, 0.48, 0.42, 4.35, 0.24, 0.92, darkWoodMat, { collide: true });
  b.addBox(0.56, 0.03, 0.44, 4.35, 0.49, 0.92, walnutMat);
  b.addBox(0.1, 0.08, 0.03, 4.35, 0.36, 1.14, brassMat);
  b.addBox(0.46, 0.86, 0.92, 3.38, 0.43, 3.05, honeyOakCabMat, { collide: true });
  const keyBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.07, 14), darkIronMat);
  keyBowl.position.set(3.38, 0.895, 2.95);
  b.group.add(keyBowl);
  b.addFramedArt({
    key: 'tbbt_dartboard',
    x: 3.16,
    y: 1.66,
    z: 2.75,
    rotationY: Math.PI / 2,
    w: 0.46,
    h: 0.46,
    frameColor: 0x111827,
    draw: (c, cw, ch) => {
      c.fillStyle = '#111827';
      c.fillRect(0, 0, cw, ch);
      const cx = cw / 2;
      const cy = ch / 2;
      for (let i = 0; i < 20; i++) {
        const a0 = (i / 20) * Math.PI * 2;
        const a1 = ((i + 1) / 20) * Math.PI * 2;
        c.fillStyle = i % 2 === 0 ? '#111827' : '#f5f0e1';
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, cw * 0.42, a0, a1);
        c.closePath();
        c.fill();
        c.strokeStyle = i % 2 === 0 ? '#dc2626' : '#16a34a';
        c.lineWidth = 14;
        c.beginPath();
        c.arc(cx, cy, cw * 0.39, a0, a1);
        c.stroke();
      }
      c.fillStyle = '#16a34a';
      c.beginPath();
      c.arc(cx, cy, 24, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.arc(cx, cy, 11, 0, Math.PI * 2);
      c.fill();
    },
  });
  const woodChair = b.spawnSolidModel('armchair', { position: [7.78, 0, 1.38], rotationY: -Math.PI * 0.9 }, { id: '4a_wood_chair' });
  tintByMaterial(woodChair, 'armchair_fabric', 0x4b2a19);
  b.spawnSolidModel('floor_lamp', { position: [6.75, 0, -0.82], scale: 1.02 });

  // Iconic Round Beveled Glass-Top Coffee Table (tbbt_glass_coffee_table.glb!) + 3 Chinese takeout cartons + chopsticks + open laptop!
  b.spawnSolidModel('tbbt_glass_coffee_table', { position: [6.45, 0, 0.92], scale: 1.06 }, { id: '4a_coffee_table' });
  const takeoutMat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.78 });
  const pagodaRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  for (const [tx, tz, ry] of [[6.28, 0.85, 0.2], [6.48, 0.98, -0.4], [6.36, 1.08, 0.6]]) {
    const cBox = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.11, 4), takeoutMat);
    cBox.position.set(tx, 0.51, tz);
    cBox.rotation.y = ry + Math.PI / 4;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.058, 0.025, 4), pagodaRed);
    band.position.set(tx, 0.51, tz);
    band.rotation.y = ry + Math.PI / 4;
    b.group.add(cBox, band);
  }
  const lapBase = b.addBox(0.32, 0.016, 0.22, 6.66, 0.464, 0.78, darkIronMat);
  lapBase.rotation.y = -0.35;
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.014), darkIronMat);
  lapLid.position.set(6.72, 0.555, 0.69);
  lapLid.rotation.set(-0.22, -0.35, 0);
  const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), makeEmissiveMat(0x38bdf8, 0.55));
  lapScr.position.set(6.715, 0.555, 0.698);
  lapScr.rotation.set(-0.22, -0.35, 0);
  b.group.add(lapLid, lapScr);

  // Raised Step-Up Bay Window Desk Alcove (x: 6.8..9.4, z: -4.4..-1.8, y = +0.20m)
  b.addBox(2.6, 0.2, 2.6, 8.1, 0.1, -3.1, oak4AMat, { receiveShadow: true });
  b.addPlatform(6.8, 9.4, -4.4, -1.8, 0.2);
  b.stairs.push({
    minX: 6.8,
    maxX: 9.4,
    minZ: -1.8,
    maxZ: -1.45,
    axis: 'z',
    startCoord: -1.45,
    endCoord: -1.8,
    startY: 0,
    endY: 0.2,
  });
  // North bay window wall w/ deep teal velvet drapes!
  b.addWall(6.8, -4.4, 9.4, -4.4, 0.88, 0.24, apt4AWallMat, { addBaseboard: true });
  b.addWall(6.8, -4.4, 9.4, -4.4, 0.5, 0.24, apt4AWallMat, { baseY: 2.75, collide: false });
  makeMultiWindow(b, 8.1, 0.88, 2.75, -4.4, 2.5, 0, 4, 3, creamTrimMat, winGlassMat, 0x1e3a4c);
  // EXACT CNN Stage 25 DC SUPERHERO FIGURE LINEUP on cream ledge across bay window beam!
  b.addBox(2.4, 0.055, 0.18, 8.1, 2.56, -4.2, creamTrimMat, { castShadow: false });
  const dcHeroes: Array<{ x: number; body: number; cape: number; legs: number; hair: number; belt: number }> = [
    { x: 7.22, body: 0x3b2c5c, cape: 0xfacc15, legs: 0x2f2544, hair: 0xb45309, belt: 0xfacc15 }, // Batgirl
    { x: 7.66, body: 0x16a34a, cape: 0x111827, legs: 0x111827, hair: 0x451a03, belt: 0x16a34a }, // Green Lantern
    { x: 8.1, body: 0x6b7280, cape: 0x1e3a8a, legs: 0x4b5563, hair: 0x1e3a8a, belt: 0xfacc15 }, // Batman
    { x: 8.54, body: 0xdc2626, cape: 0xfacc15, legs: 0x15803d, hair: 0x111827, belt: 0xfacc15 }, // Robin
    { x: 8.98, body: 0xea580c, cape: 0x059669, legs: 0x047857, hair: 0xfde047, belt: 0xfacc15 }, // Aquaman
  ];
  for (const h of dcHeroes) {
    const fg = new THREE.Group();
    fg.position.set(h.x, 2.588, -4.18);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.055), new THREE.MeshStandardMaterial({ color: h.body, roughness: 0.42 }));
    torso.position.y = 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshStandardMaterial({ color: h.hair, roughness: 0.5 }));
    head.position.y = 0.36;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.02, 0.06), new THREE.MeshStandardMaterial({ color: h.belt, roughness: 0.35 }));
    belt.position.y = 0.18;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.16, 8), new THREE.MeshStandardMaterial({ color: h.legs, roughness: 0.45 }));
    legL.position.set(-0.024, 0.08, 0);
    const legR = legL.clone();
    legR.position.x = 0.024;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.015), new THREE.MeshStandardMaterial({ color: h.cape, roughness: 0.65 }));
    cape.position.set(0, 0.21, -0.034);
    cape.rotation.x = 0.16;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.016, 10), darkIronMat);
    base.position.y = 0.008;
    fg.add(base, legL, legR, belt, torso, head, cape);
    b.group.add(fg);
  }
  // Tall cream structural post & honey-oak backing strip framing raised bay corner (matches Stage 25 photo!)
  b.addBox(0.24, H, 0.24, 9.35, H / 2, -1.9, creamTrimMat, { collide: true });
  b.addBox(0.04, H, 0.22, 9.22, H / 2, -1.9, honeyOakCabMat, { castShadow: false });
  b.addBox(2.6, 0.22, 0.24, 8.1, H - 0.11, -1.9, creamTrimMat, { castShadow: false });
  // Grounded Sheldon bay-window mahogany desk + silver Apple iMac + green NVIDIA PC tower + 3D Star Trek chess + card-catalog chest!
  b.addBox(1.24, 0.055, 0.68, 7.82, 0.94, -3.55, walnutMat, { collide: true });
  for (const lx of [7.28, 8.36]) {
    b.addBox(0.065, 0.72, 0.58, lx, 0.56, -3.55, darkWoodMat);
  }
  b.addBox(0.36, 0.56, 0.52, 8.18, 0.48, -3.55, darkWoodMat);
  const imacStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), steelMat);
  imacStand.position.set(7.82, 1.02, -3.62);
  const imacBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.035), steelMat);
  imacBody.position.set(7.82, 1.24, -3.62);
  const imacScr = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.29), makeEmissiveMat(0x38bdf8, 0.65));
  imacScr.position.set(7.82, 1.25, -3.6);
  b.group.add(imacStand, imacBody, imacScr);
  for (const spx of [7.46, 8.18]) {
    b.addBox(0.075, 0.16, 0.08, spx, 1.05, -3.6, steelMat);
  }
  // Iconic green NVIDIA gaming PC tower on floor beside Sheldon's bay desk
  b.addBox(0.22, 0.48, 0.42, 7.45, 0.44, -3.28, new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42, metalness: 0.2 }));
  b.addBox(0.23, 0.12, 0.02, 7.45, 0.54, -3.06, darkIronMat);
  // Vintage honey-oak multi-drawer card-catalog chest on right of bay window (matches Stage 25 photo!)
  b.addBox(0.76, 1.04, 0.48, 8.88, 0.72, -3.35, honeyOakCabMat, { collide: true });
  for (let dr = 0; dr < 4; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      b.addBox(0.2, 0.19, 0.025, 8.64 + dc * 0.24, 0.36 + dr * 0.23, -3.1, darkWoodMat, { castShadow: false });
      b.addBox(0.045, 0.02, 0.03, 8.64 + dc * 0.24, 0.36 + dr * 0.23, -3.08, brassMat, { castShadow: false });
    }
  }
  const bayStatue = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.32, 12), steelMat);
  bayStatue.position.set(8.88, 1.4, -3.35);
  const bayPendant = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 16, 1, true), darkIronMat);
  bayPendant.position.set(7.85, 2.55, -3.3);
  const bayBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), sconceGlowMat);
  bayBulb.position.set(7.85, 2.48, -3.3);
  b.group.add(bayStatue, bayPendant, bayBulb);
  b.spawnSolidModel('office_chair', { position: [7.82, 0.2, -2.92], rotationY: Math.PI });
  // Small wood side pedestal w/ 3-tier translucent 3D Star Trek chess set
  b.addBox(0.46, 0.68, 0.44, 7.06, 0.54, -3.28, darkWoodMat, { collide: true });
  for (let lv = 0; lv < 3; lv++) {
    b.addBox(0.18, 0.015, 0.18, 7.02 + lv * 0.04, 0.94 + lv * 0.11, -3.28, makeGlassMat(0xdbeafe, 0.45));
  }
  const lanternModel = b.models.spawnModel('green_lantern', {
    position: [8.42, 0.965, -3.32],
    scale: 1.35,
    emissiveTint: 0x22c55e,
    emissiveIntensity: 1.4,
  });
  b.group.add(lanternModel);
  const lanternBeacon = b.addEggBeacon(8.42, 1.56, -3.32, 0x22c55e);

  // ── 100% AUTHENTIC STAGE 25 APARTMENT 4A PROPS (step_14, step_19, step_24!) ──
  // 1. Framed Vintage Boxing/Fight Poster centered on warm honey-wood closet door (step_14!)
  const [boxX, boxZ] = diagPt(0.46, 0.178);
  b.addFramedArt({
    key: 'tbbt_closet_boxing',
    x: boxX,
    y: 1.54,
    z: boxZ,
    rotationY: -diagAng,
    w: 0.42,
    h: 0.3,
    frameColor: 0x261a12,
    draw: (c, cw, ch) => {
      c.fillStyle = '#1e293b';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#b91c1c';
      c.beginPath();
      c.arc(cw * 0.38, ch * 0.52, 46, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#2563eb';
      c.beginPath();
      c.arc(cw * 0.62, ch * 0.52, 46, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f8fafc';
      c.font = 'bold 26px Impact, sans-serif';
      c.textAlign = 'center';
      c.fillText('RINGSIDE', cw / 2, ch - 28);
    },
  });
  // 2. B&W Architectural/Bridge Photo mounted directly above Whiteboard #1 (step_14!)
  const [bwX, bwZ] = diagPt(0.66, 0.165);
  b.addFramedArt({
    key: 'tbbt_wb_bw_photo',
    x: bwX,
    y: 2.34,
    z: bwZ,
    rotationY: -diagAng,
    w: 0.72,
    h: 0.48,
    frameColor: 0x1e2228,
    draw: (c, cw, ch) => {
      c.fillStyle = '#d4d4d8';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#27272a';
      c.fillRect(0, ch * 0.62, cw, ch * 0.38);
      c.strokeStyle = '#3f3f46';
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(0, ch * 0.62);
      c.quadraticCurveTo(cw * 0.25, ch * 0.22, cw * 0.5, ch * 0.62);
      c.quadraticCurveTo(cw * 0.75, ch * 0.22, cw, ch * 0.62);
      c.stroke();
    },
  });
  // 3. British Bussmann Aerospace Salvage Fuse Block Panel mounted on front of wood column (step_14!)
  const fusePanel = new THREE.Group();
  fusePanel.position.set(9.2, 1.72, -1.9);
  const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.19), darkIronMat);
  fusePanel.add(fBack);
  const ceramicFuseMat = new THREE.MeshStandardMaterial({ color: 0xedeae0, roughness: 0.32 });
  for (let r = 0; r < 6; r++) {
    for (const fz of [-0.048, 0.048]) {
      const fCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 10), ceramicFuseMat);
      fCyl.rotation.x = Math.PI / 2;
      fCyl.position.set(-0.032, -0.34 + r * 0.136, fz);
      const fCap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, 0.025), brassMat);
      fCap.position.set(-0.032, -0.34 + r * 0.136, fz + (fz > 0 ? 0.048 : -0.048));
      fusePanel.add(fCyl, fCap);
    }
  }
  b.group.add(fusePanel);
  // 4. Turquoise-and-brass Celestial Globe atop left diagonal bookcase (step_14!)
  const [glX, glZ] = diagPt(0.18, 0.32);
  const globeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 16), brassMat);
  globeBase.position.set(glX, 2.305, glZ);
  const globeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), new THREE.MeshStandardMaterial({ color: 0x2a8f8c, roughness: 0.38, metalness: 0.12 }));
  globeOrb.position.set(glX, 2.49, glZ);
  const globeRing = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.01, 8, 24), brassMat);
  globeRing.position.set(glX, 2.49, glZ);
  globeRing.rotation.z = 0.4;
  b.group.add(globeBase, globeOrb, globeRing);
  // 5. Celestron Telescope on Tripod in sunlit bay window left corner (matches Stage 25 photo!)
  const scopeGrp = new THREE.Group();
  scopeGrp.position.set(7.16, 0.2, -3.92);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 1.24, 8), darkIronMat);
    leg.position.set(Math.cos(a) * 0.22, 0.58, Math.sin(a) * 0.22);
    leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    scopeGrp.add(leg);
  }
  const sTube = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.72, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.55 }));
  sTube.position.set(0, 1.22, 0);
  sTube.rotation.x = -0.58;
  scopeGrp.add(sTube);
  b.group.add(scopeGrp);
  // 6. Iconic Glossy Black Ceramic BATMAN Bust Cookie Jar on East kitchen counter (step_24!)
  const jarGrp = new THREE.Group();
  jarGrp.position.set(12.14, 0.93, 0.88);
  const batBlack = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.14, metalness: 0.22 });
  const batShoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 16), batBlack);
  batShoulders.position.y = 0.08;
  const batHead = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), batBlack);
  batHead.position.y = 0.22;
  for (const ex of [-0.048, 0.048]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 6), batBlack);
    ear.position.set(ex, 0.31, 0);
    jarGrp.add(ear);
  }
  const oval = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.015, 14), makeFabricMat(0xfacc15));
  oval.rotation.z = Math.PI / 2;
  oval.scale.set(0.6, 1, 1.15);
  oval.position.set(-0.112, 0.1, 0);
  jarGrp.add(batShoulders, batHead, oval);
  b.group.add(jarGrp);
  b.addInteractable({
    id: 'tbbt_batman_cookie_jar',
    label: 'Batman Ceramic Cookie Jar',
    actionHint: 'Open Jar',
    object: jarGrp,
    maxDistance: 3.2,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.showToast('Batman Cookie Jar', 'Filled with chocolate-chip cookies — and zero kryptonite.', 2.6);
    },
  });
  // 7. Framed Golden Gate Bridge Print (left wall), Petre Devos Bicycle Poster (hallway) & Patent Blueprint (south wall)
  b.addFramedArt({
    key: 'tbbt_golden_gate',
    x: 3.16,
    y: 1.88,
    z: 0.45,
    rotationY: Math.PI / 2,
    w: 0.68,
    h: 0.88,
    frameColor: 0x3b2818,
    draw: (c, cw, ch) => {
      c.fillStyle = '#dbeafe';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1e3a8a';
      c.fillRect(0, ch * 0.66, cw, ch * 0.34);
      c.fillStyle = '#b91c1c';
      c.fillRect(cw * 0.25, ch * 0.26, 26, ch * 0.45);
      c.fillRect(cw * 0.72, ch * 0.26, 26, ch * 0.45);
      c.fillRect(0, ch * 0.56, cw, 16);
      c.strokeStyle = '#991b1b';
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(0, ch * 0.56);
      c.quadraticCurveTo(cw * 0.26, ch * 0.26, cw * 0.5, ch * 0.56);
      c.quadraticCurveTo(cw * 0.74, ch * 0.26, cw, ch * 0.56);
      c.stroke();
    },
  });
  b.addFramedArt({
    key: 'tbbt_patent_blueprint',
    x: 5.85,
    y: 1.92,
    z: 5.64,
    rotationY: Math.PI,
    w: 0.64,
    h: 0.88,
    frameColor: 0x262626,
    draw: (c, cw, ch) => {
      c.fillStyle = '#1e3a5f';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 4;
      c.strokeRect(22, 22, cw - 44, ch - 44);
      c.beginPath();
      c.arc(cw / 2, ch * 0.44, 112, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(cw / 2, ch * 0.44, 112, 42, 0.45, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#e0f2fe';
      c.font = 'bold 26px monospace';
      c.textAlign = 'center';
      c.fillText('U.S. PATENT #404', cw / 2, ch - 52);
    },
  });
  b.addFramedArt({
    key: 'tbbt_petre_devos',
    x: 9.56,
    y: 1.85,
    z: -4.95,
    rotationY: Math.PI / 2,
    w: 0.62,
    h: 0.86,
    frameColor: 0x3b2818,
    draw: (c, cw, ch) => {
      c.fillStyle = '#f5d76e';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#1e3a2f';
      c.lineWidth = 10;
      c.beginPath();
      c.arc(cw * 0.34, ch * 0.62, 68, 0, Math.PI * 2);
      c.arc(cw * 0.68, ch * 0.62, 68, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#1e3a2f';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('PETRE DEVOS', cw / 2, 74);
      c.fillStyle = '#991b1b';
      c.font = 'bold 28px Georgia, serif';
      c.fillText('CYCLES · 1924', cw / 2, ch - 42);
    },
  });
  // White labeled comic-book long-boxes along West extension wall (clear of South wall desks!)
  for (const [bz, col, lbl] of [[4.88, 0x1d4ed8, 'DC ARCHIVES'], [4.88, 0xdc2626, 'SILVER AGE']] as Array<[number, number, string]>) {
    const by = lbl === 'DC ARCHIVES' ? 0.16 : 0.48;
    b.addBox(0.4, 0.3, 0.66, 3.42, by, bz, new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.82 }), { collide: lbl === 'DC ARCHIVES' });
    b.addBox(0.02, 0.08, 0.54, 3.63, by, bz, makeFabricMat(col));
  }
  b.addInteractable({
    id: 'tbbt_green_lantern',
    label: 'Green Lantern Power Battery',
    actionHint: 'Charge Lantern',
    object: lanternModel,
    maxDistance: 3.8,
    onInteract: (ic) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('tbbt_lantern', 'Green Lantern Power Battery', 'The Big Bang Theory');
      ic.openInspect({
        id: 'tbbt_lantern',
        showTitle: 'THE BIG BANG THEORY · COLLECTIBLES',
        title: 'Green Lantern Power Battery',
        quote: '“In brightest day, in blackest night!”',
        description: 'Sheldon’s prized DC replica glows with willpower overlooking Pasadena, beneath Batgirl, Green Lantern, Batman, Robin & Aquaman!',
        accent: '#22c55e',
      });
    },
  });

  // ── SOUTH FOURTH WALL (z = +5.8): BOTH COMPUTER DESKS + FULL 3D HDTV & MEDIA CENTER! ──
  b.addBookshelf(3.68, 0, 5.45, Math.PI, 0.92, 2.18, 0.34, 0x3b2618, true);

  // 1. SHELDON'S LIVING-ROOM COMPUTER DESK (West side of TV, x: 4.95, z: 5.18) — grounded solid walnut + drawer pedestal + chair + PC!
  b.addBox(1.48, 0.055, 0.68, 4.95, 0.74, 5.18, walnutMat, { collide: true });
  b.addBox(0.065, 0.72, 0.6, 4.27, 0.36, 5.18, darkWoodMat);
  b.addBox(0.4, 0.72, 0.6, 5.45, 0.36, 5.18, darkWoodMat);
  for (const dy of [0.16, 0.38, 0.58]) {
    b.addBox(0.32, 0.14, 0.025, 5.45, dy, 4.87, walnutMat);
    b.addBox(0.06, 0.018, 0.025, 5.45, dy, 4.85, brassMat);
  }
  b.spawnSolidModel('office_chair', { position: [4.88, 0, 4.44], rotationY: 0 }, { id: 'sheldon_hall_chair' });
  b.group.add(b.models.spawnModel('monitor_pc', { position: [4.95, 0.768, 5.28], rotationY: Math.PI }));
  b.group.add(b.models.spawnModel('desk_lamp', { position: [4.38, 0.768, 5.28], scale: 0.9 }));
  b.addBox(0.24, 0.08, 0.3, 5.45, 0.808, 5.2, makeFabricMat(0x1d4ed8));
  b.addBox(0.22, 0.06, 0.28, 5.45, 0.878, 5.2, makeFabricMat(0xb91c1c));
  for (const spx of [4.6, 5.28]) {
    b.addBox(0.075, 0.16, 0.08, spx, 0.848, 5.3, darkIronMat);
  }

  // 2. CENTER FULL 3D WIDESCREEN HDTV & 2-TIER MEDIA CONSOLE (x: 7.15, z: 5.36)
  b.addBox(1.88, 0.055, 0.5, 7.15, 0.58, 5.36, darkWoodMat, { collide: true });
  b.addBox(1.88, 0.055, 0.5, 7.15, 0.08, 5.36, darkWoodMat);
  b.addBox(1.82, 0.035, 0.46, 7.15, 0.32, 5.36, walnutMat);
  for (const px of [6.25, 7.15, 8.05]) {
    b.addBox(0.055, 0.54, 0.46, px, 0.33, 5.36, darkWoodMat);
  }
  b.addBox(0.32, 0.085, 0.26, 6.59, 0.38, 5.3, new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 }));
  b.addBox(0.03, 0.03, 0.015, 6.49, 0.38, 5.165, makeEmissiveMat(0x22c55e, 1.5));
  b.addBox(0.34, 0.075, 0.28, 6.65, 0.15, 5.3, darkIronMat);
  b.addBox(0.06, 0.22, 0.22, 6.99, 0.445, 5.32, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
  b.addBox(0.38, 0.08, 0.28, 7.61, 0.38, 5.3, darkIronMat);
  b.addBox(0.14, 0.03, 0.015, 7.61, 0.38, 5.155, makeEmissiveMat(0x38bdf8, 1.2));
  for (let i = 0; i < 6; i++) {
    b.addBox(0.04, 0.18, 0.16, 7.39 + i * 0.08, 0.2, 5.3, makeFabricMat([0x16a34a, 0x2563eb, 0x111827, 0xdc2626, 0x16a34a, 0x2563eb][i]));
  }
  for (const sx of [5.98, 8.32]) {
    b.addBox(0.24, 1.06, 0.28, sx, 0.53, 5.38, darkIronMat, { collide: true });
    for (const wy of [0.38, 0.66, 0.88]) {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(wy > 0.8 ? 0.042 : 0.072, wy > 0.8 ? 0.042 : 0.072, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
      cone.rotation.x = Math.PI / 2;
      cone.position.set(sx, wy, 5.235);
      b.group.add(cone);
    }
  }
  const tvMatteMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.28, metalness: 0.35 });
  b.addBox(0.58, 0.035, 0.26, 7.15, 0.625, 5.36, tvMatteMat);
  b.addBox(0.18, 0.16, 0.08, 7.15, 0.71, 5.37, tvMatteMat);
  b.addBox(1.52, 0.9, 0.085, 7.15, 1.18, 5.36, tvMatteMat);
  b.addBox(0.03, 0.015, 0.015, 7.83, 0.76, 5.312, makeEmissiveMat(0x22c55e, 1.4));
  let tvChan = 0;
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 512;
  tvCanvas.height = 288;
  const tvCtx = tvCanvas.getContext('2d')!;
  drawTvScreen(tvCtx, 512, 288, tvChan);
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.78),
    new THREE.MeshStandardMaterial({ map: tvTex, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.78, roughness: 0.15 })
  );
  tvScreen.position.set(7.15, 1.19, 5.312);
  tvScreen.rotation.y = Math.PI;
  b.group.add(tvScreen);
  b.addInteractable({
    id: 'tbbt_tv',
    label: 'Apt 4A Widescreen TV',
    actionHint: 'Switch Channel',
    object: tvScreen,
    maxDistance: 5.5,
    onInteract: (ic) => {
      tvChan = (tvChan + 1) % 3;
      drawTvScreen(tvCtx, 512, 288, tvChan);
      tvTex.needsUpdate = true;
      ic.playSfx('click');
    },
  });

  // 3. LEONARD'S MATTE-BLACK COMPUTER DESK (East side of TV, x: 9.55, z: 5.02 — matches user photo & Wikimedia 6196892784!)
  const leonardDeskMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.55, metalness: 0.12 });
  b.addBox(1.52, 0.055, 0.74, 9.55, 0.74, 5.02, leonardDeskMat, { collide: true });
  for (const [lx, lz] of [[8.85, 4.7], [10.25, 4.7], [8.85, 5.34], [10.25, 5.34]]) {
    b.addBox(0.065, 0.72, 0.065, lx, 0.36, lz, leonardDeskMat);
  }
  b.addBox(0.4, 0.62, 0.54, 10.07, 0.31, 5.02, leonardDeskMat);
  const meshCan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.115, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.65 })
  );
  meshCan.position.set(8.68, 0.17, 4.82);
  b.group.add(meshCan);
  b.spawnSolidModel('office_chair', { position: [9.48, 0, 4.3], rotationY: 0 }, { id: 'leonard_hall_chair' });
  b.group.add(b.models.spawnModel('monitor_pc', { position: [9.48, 0.768, 5.16], rotationY: Math.PI }));
  for (const spx of [9.1, 9.88]) {
    const spk = b.addBox(0.085, 0.17, 0.09, spx, 0.85, 5.18, steelMat);
    spk.rotation.x = -0.18;
  }
  b.addBox(0.24, 0.008, 0.2, 9.95, 0.772, 4.86, makeFabricMat(0x2563eb));
  b.addBox(0.22, 0.04, 0.16, 10.09, 0.788, 5.12, makeFabricMat(0x15803d));
  const penCup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.11, 10), makeFabricMat(0xd97706));
  penCup.position.set(8.98, 0.822, 4.94);
  b.group.add(penCup);
  b.addBox(0.28, 0.06, 0.34, 9.02, 0.798, 5.18, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
  b.addFramedArt({
    key: 'tbbt_leonard_corkboard',
    x: 9.55,
    y: 1.78,
    z: 5.64,
    rotationY: Math.PI,
    w: 1.24,
    h: 0.86,
    frameColor: 0x5c3d28,
    draw: (c, cw, ch) => {
      c.fillStyle = '#c49a6c';
      c.fillRect(0, 0, cw, ch);
      const notes = [
        [24, 24, 110, 140, '#f8fafc'],
        [152, 34, 130, 96, '#fef08a'],
        [304, 22, 160, 130, '#dbeafe'],
        [44, 186, 140, 120, '#fee2e2'],
        [210, 154, 120, 150, '#f8fafc'],
        [350, 174, 126, 130, '#dcfce7'],
      ] as Array<[number, number, number, number, string]>;
      for (const [nx, ny, nw, nh, col] of notes) {
        c.fillStyle = col;
        c.fillRect(nx, ny, nw, nh);
        c.fillStyle = '#334155';
        for (let ly = ny + 20; ly < ny + nh - 16; ly += 16) {
          c.fillRect(nx + 12, ly, nw - 24, 4);
        }
        c.fillStyle = '#dc2626';
        c.beginPath();
        c.arc(nx + nw / 2, ny + 8, 5, 0, Math.PI * 2);
        c.fill();
      }
    },
  });

  // ── APT 4A HONEY-OAK KITCHEN (EXACT MATCH TO step_24: SHAKER DOORS + HOOD + POT RACK + CART!) ──
  b.addWall(10.6, -1.8, 12.6, -1.8, H, 0.22, apt4AWallMat, { addBaseboard: true });
  // Open archway pier behind fridge so walking straight leads to Shared Bathroom, turning right hits Leonard & Sheldon!
  b.addBox(0.24, H, 0.24, 10.6, H / 2, -1.85, creamTrimMat, { collide: true });
  b.addBox(1.36, 0.62, 0.24, 10.0, H - 0.31, -1.85, creamTrimMat, { castShadow: false });
  b.addBox(0.68, 0.88, 4.4, 12.22, 0.44, 0.65, honeyOakCabMat, { collide: true });
  b.addBox(0.72, 0.05, 4.44, 12.22, 0.905, 0.65, new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.35 }));
  b.addBox(0.03, 0.68, 4.6, 12.46, 1.28, 0.55, sageBacksplashMat, { castShadow: false });
  b.addBox(0.38, 0.82, 4.4, 12.35, 2.02, 0.65, honeyOakCabMat);
  const cabRecessMat = new THREE.MeshStandardMaterial({ color: 0xa6733b, roughness: 0.52 });
  for (const kz of [-1.05, -0.35, 0.35, 1.05, 1.75, 2.45]) {
    // Lower Shaker doors + brass knobs
    b.addBox(0.025, 0.62, 0.58, 11.87, 0.44, kz, cabRecessMat);
    b.addBox(0.03, 0.025, 0.025, 11.85, 0.65, kz + 0.18, brassMat);
    // Upper Shaker doors + brass knobs
    b.addBox(0.025, 0.64, 0.58, 12.15, 2.02, kz, cabRecessMat);
    b.addBox(0.03, 0.025, 0.025, 12.13, 1.82, kz + 0.18, brassMat);
  }
  // Stainless steel range hood + flue above stove + wall-mounted pot rack + steel rolling cart!
  b.addBox(0.68, 0.3, 0.88, 11.95, 1.98, -1.32, steelMat);
  b.addBox(0.34, 1.08, 0.32, 11.95, 2.66, -1.48, steelMat);
  b.addBox(0.06, 0.08, 0.95, 12.42, 1.56, 2.1, darkIronMat);
  for (const pz of [1.82, 2.1, 2.38]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.03, 14), pz === 2.1 ? makeMetalMat(0xb87333, 0.3, 0.85) : steelMat);
    pan.rotation.z = Math.PI / 2;
    pan.position.set(12.39, 1.38, pz);
    b.group.add(pan);
  }
  b.addBox(0.46, 0.82, 0.72, 12.15, 0.41, 3.25, steelMat, { collide: true });
  // Stainless-steel fridge + cereal boxes on top!
  const fridge4A = b.spawnSolidModel('retro_fridge', { position: [10.95, 0, -1.3], rotationY: 0 }, { id: '4a_fridge' });
  tintByMaterial(fridge4A, 'enamel', 0xbec6ce);
  for (let i = 0; i < 4; i++) {
    b.addBox(0.14, 0.24, 0.08, 10.72 + i * 0.16, 1.92, -1.32, makeFabricMat([0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e][i]));
  }
  b.spawnSolidModel('gas_stove', { position: [11.95, 0, -1.32], rotationY: 0 }, { id: '4a_stove' });
  // Red tea kettle on stove!
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), makeFabricMat(0xdc2626));
  kettle.position.set(11.95, 0.99, -1.32);
  b.group.add(kettle);
  // Rubik's Cube tissue box (tbbt_rubiks_cube.glb!) on East counter beside microwave!
  b.addBox(0.36, 0.28, 0.52, 12.18, 1.07, 1.38, darkIronMat);
  b.group.add(b.models.spawnModel('tbbt_rubiks_cube', { position: [12.15, 1.21, 1.38], rotationY: 0.4, scale: 1.0 }));
  // Whiteboard #2 on East kitchen wall
  const wb2Tex = createSignTexture('tbbt_wb2_v3', 1024, 768, drawPhysicsBoard2);
  const wb2 = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.84), new THREE.MeshStandardMaterial({ map: wb2Tex, roughness: 0.6 }));
  wb2.position.set(12.46, 1.54, 3.35);
  wb2.rotation.y = -Math.PI / 2;
  b.group.add(wb2);
  // Reddish-cherry butcher-block island on black industrial pipe legs + 3 wooden barstools!
  b.addBox(0.88, 0.06, 1.85, 10.72, 0.89, 1.75, cherryIslandMat, { collide: true });
  b.addBox(0.76, 0.03, 1.7, 10.72, 0.22, 1.75, cherryIslandMat);
  for (const lx of [10.34, 11.1]) {
    for (const lz of [0.92, 2.58]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 8), darkIronMat);
      leg.position.set(lx, 0.44, lz);
      b.group.add(leg);
    }
  }
  for (const sz of [1.1, 1.75, 2.4]) {
    b.spawnSolidModel('barstool', { position: [9.88, 0, sz], rotationY: Math.PI / 2 });
  }
  // White schoolhouse glass pendant globe over island
  const kGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), sconceGlowMat);
  kGlobe.position.set(10.72, 2.38, 1.75);
  const kCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 6), darkIronMat);
  kCord.position.set(10.72, 2.86, 1.75);
  b.group.add(kGlobe, kCord);

  // ── APT 4A BACK HALLWAY, BATHROOM, SHELDON & LEONARD BEDROOMS ──
  b.addWall(9.4, -5.6, 9.4, -4.4, H, 0.22, apt4AWallMat, { addBaseboard: true });
  // Shared Bathroom (x: 9.4..12.6, z: -8.8..-5.6) — straight at end of corridor w/ white frosted-glass door!
  b.addDoorwayWall(9.4, -5.6, 12.6, -5.6, H, 0.2, bath4AWallMat, 0.2656, 1.12, 2.3, { trimColor: 0xf1ede4, addBaseboard: true });
  b.addSwingingDoor({
    id: '4a_bath_door',
    label: 'Shared Bathroom (Periodic Table)',
    x: 10.25,
    z: -5.6,
    rotationY: 0,
    width: 1.12,
    height: 2.28,
    color: 0xf4f0e8,
    glass: true,
    openAngle: Math.PI * 0.52,
    startOpen: false,
  });
  b.addWall(9.4, -8.8, 9.4, -5.6, H, 0.22, bath4AWallMat, { addBaseboard: true });
  b.addWall(9.4, -8.8, 12.6, -8.8, H, 0.22, bath4AWallMat, { addBaseboard: true });
  b.addWall(12.6, -8.8, 12.6, -5.6, H, 0.22, bath4AWallMat, { addBaseboard: true });
  // White beadboard wainscoting panels around solid bathroom walls
  b.addBox(0.04, 1.12, 3.04, 9.52, 0.56, -7.2, whiteDoorMat, { castShadow: false });
  b.addBox(3.04, 1.12, 0.04, 11.0, 0.56, -8.68, whiteDoorMat, { castShadow: false });
  b.addBox(0.04, 1.12, 3.04, 12.48, 0.56, -7.2, whiteDoorMat, { castShadow: false });
  b.addFloorInlay(1.15, 0.58, 10.95, 0.02, -7.35, makeFabricMat(0x4c1d95, 0x6d28d9, 0.94), 0.016);
  b.addFloorInlay(0.68, 0.52, 10.1, 0.02, -6.45, makeFabricMat(0x312e81, 0x4338ca, 0.94), 0.016);
  b.addBox(2.2, 0.56, 0.78, 10.95, 0.28, -8.32, whiteDoorMat, { collide: true });
  const periodicTex = createSignTexture('tbbt_periodic_v3', 1024, 768, drawPeriodicTable);
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.82),
    new THREE.MeshStandardMaterial({ map: periodicTex, roughness: 0.74, side: THREE.DoubleSide })
  );
  curtain.position.set(10.95, 1.24, -7.88);
  b.group.add(curtain);
  b.spawnSolidModel('toilet_vanity', { position: [9.82, 0, -6.95], rotationY: Math.PI / 2 }, { id: '4a_toilet' });
  // Console vanity sink + black/red bath towels matching real Stage 25 photo!
  b.addBox(0.52, 0.82, 0.95, 12.18, 0.41, -7.05, whiteDoorMat, { collide: true });
  b.addBox(0.04, 0.72, 0.65, 12.44, 1.56, -7.05, new THREE.MeshStandardMaterial({ color: 0xd9e4ec, metalness: 0.92, roughness: 0.06 }));
  b.addBox(0.06, 0.62, 0.26, 9.56, 1.48, -7.9, makeFabricMat(0xdc2626));
  b.addBox(0.06, 0.62, 0.26, 9.56, 1.48, -8.24, makeFabricMat(0x111827));

  // East wall dividing Back Hallway from Sheldon's & Leonard's Bedrooms (two swinging paneled doors!)
  b.addDoorwayWall(12.6, -5.6, 12.6, -4.2, H, 0.2, sheldonWallMat, 0.5, 1.12, 2.28, { trimColor: 0xf1ede4, addBaseboard: true });
  b.addSwingingDoor({
    id: 'sheldon_door',
    label: "Sheldon's Bedroom Door",
    x: 12.6,
    z: -4.9,
    rotationY: Math.PI / 2,
    width: 1.12,
    height: 2.26,
    color: 0xf4f0e8,
    openAngle: -Math.PI * 0.5,
    startOpen: false,
  });
  b.addDoorwayWall(12.6, -4.2, 12.6, -1.8, H, 0.2, leonardWallMat, 0.5, 1.16, 2.28, { trimColor: 0xf1ede4, addBaseboard: true });
  b.addSwingingDoor({
    id: 'leonard_door',
    label: "Leonard's Bedroom Door",
    x: 12.6,
    z: -3.0,
    rotationY: Math.PI / 2,
    width: 1.16,
    height: 2.26,
    color: 0xf4f0e8,
    openAngle: -Math.PI * 0.5,
    startOpen: false,
  });
  b.addWall(12.6, -1.8, 12.6, 0.6, H, 0.22, leonardWallMat, { addBaseboard: true });

  // ── SHELDON'S BEDROOM (x: 12.6..17.2, z: -8.8..-4.2) — EXACT STAGE 25 step_6 & step_39! ──
  b.addWall(12.6, -8.8, 17.2, -8.8, H, 0.22, sheldonWallMat, { addBaseboard: true });
  b.addWall(17.2, -8.8, 17.2, -4.2, H, 0.22, sheldonWallMat, { addBaseboard: true });
  b.addWall(12.6, -4.2, 17.2, -4.2, H, 0.2, sheldonWallMat, { addBaseboard: true });
  b.addFloorInlay(2.8, 2.4, 15.1, 0.018, -6.5, makeFabricMat(0xc4b59d, 0xd4c6ae, 0.94), 0.014);
  const shBed = b.spawnSolidModel('bed_frame', { position: [15.85, 0, -6.5], rotationY: -Math.PI / 2 }, { id: 'sheldon_bed' });
  tintByMaterial(shBed, 'duvet', 0x486382); // Slate-blue quilted comforter!
  b.addBox(0.46, 0.52, 0.46, 16.65, 0.26, -7.72, darkWoodMat, { collide: true });
  b.group.add(b.models.spawnModel('desk_lamp', { position: [16.65, 0.52, -7.72], scale: 0.85 }));
  b.addBox(0.46, 0.52, 0.46, 16.65, 0.26, -5.28, darkWoodMat, { collide: true });
  b.group.add(b.models.spawnModel('desk_lamp', { position: [16.65, 0.52, -5.28], rotationY: Math.PI, scale: 0.85 }));
  // 4 Silver-Framed White-Matted DC Comic Covers right above Sheldon's headboard (distinct canonical DC emblems!)
  const dcCovers: Array<{ key: string; z: number; bg: number; title: string; col: string; kind: 'gl' | 'sup' | 'swamp' | 'bat' }> = [
    { key: 'sh_dc_gl_v2', z: -7.12, bg: 0x065f46, title: 'GREEN LANTERN', col: '#4ade80', kind: 'gl' },
    { key: 'sh_dc_sup_v2', z: -6.7, bg: 0x1d4ed8, title: 'SUPERMAN', col: '#facc15', kind: 'sup' },
    { key: 'sh_dc_swamp_v2', z: -6.28, bg: 0x14532d, title: 'SWAMP THING', col: '#86efac', kind: 'swamp' },
    { key: 'sh_dc_bat_v2', z: -5.86, bg: 0x1e293b, title: 'BATMAN', col: '#facc15', kind: 'bat' },
  ];
  for (const cov of dcCovers) {
    b.addFramedArt({
      key: cov.key,
      x: 17.05,
      y: 2.02,
      z: cov.z,
      rotationY: -Math.PI / 2,
      w: 0.34,
      h: 0.46,
      frameColor: 0xcbd5e1,
      draw: (c, cw, ch) => {
        c.fillStyle = '#f8fafc';
        c.fillRect(0, 0, cw, ch);
        c.fillStyle = `#${cov.bg.toString(16).padStart(6, '0')}`;
        c.fillRect(42, 42, cw - 84, ch - 84);
        c.fillStyle = cov.col;
        c.font = 'bold 34px Impact, sans-serif';
        c.textAlign = 'center';
        c.fillText(cov.title, cw / 2, 114);
        const cx = cw / 2;
        const cy = ch * 0.58;
        if (cov.kind === 'gl') {
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(cx, cy, 82, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#16a34a';
          c.fillRect(cx - 56, cy - 58, 112, 18);
          c.fillRect(cx - 56, cy + 40, 112, 18);
          c.lineWidth = 18;
          c.strokeStyle = '#16a34a';
          c.beginPath();
          c.arc(cx, cy, 34, 0, Math.PI * 2);
          c.stroke();
        } else if (cov.kind === 'sup') {
          c.fillStyle = '#facc15';
          c.strokeStyle = '#dc2626';
          c.lineWidth = 14;
          c.beginPath();
          c.moveTo(cx - 66, cy - 54);
          c.lineTo(cx + 66, cy - 54);
          c.lineTo(cx + 88, cy - 12);
          c.lineTo(cx, cy + 78);
          c.lineTo(cx - 88, cy - 12);
          c.closePath();
          c.fill();
          c.stroke();
          c.fillStyle = '#dc2626';
          c.font = '900 96px Georgia, serif';
          c.fillText('S', cx, cy + 32);
        } else if (cov.kind === 'swamp') {
          c.fillStyle = '#22c55e';
          c.beginPath();
          c.arc(cx, cy - 18, 52, 0, Math.PI * 2);
          c.fill();
          c.fillRect(cx - 66, cy + 16, 132, 68);
          c.fillStyle = '#dc2626';
          c.fillRect(cx - 24, cy - 26, 14, 10);
          c.fillRect(cx + 10, cy - 26, 14, 10);
          c.fillStyle = '#fef08a';
          c.font = 'bold 24px monospace';
          c.fillText('DC #1 · 20¢', cx, ch - 62);
        } else {
          c.fillStyle = '#facc15';
          c.beginPath();
          c.ellipse(cx, cy, 92, 56, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#0f172a';
          c.beginPath();
          c.moveTo(cx - 76, cy + 6);
          c.lineTo(cx - 46, cy - 24);
          c.lineTo(cx - 18, cy - 10);
          c.lineTo(cx - 10, cy - 32);
          c.lineTo(cx, cy - 18);
          c.lineTo(cx + 10, cy - 32);
          c.lineTo(cx + 18, cy - 10);
          c.lineTo(cx + 46, cy - 24);
          c.lineTo(cx + 76, cy + 6);
          c.lineTo(cx + 38, cy + 18);
          c.lineTo(cx, cy + 36);
          c.lineTo(cx - 38, cy + 18);
          c.closePath();
          c.fill();
        }
      },
    });
  }
  // North wall (step_6!): 6-drawer warm wood dresser w/ model steam train + low comic bookcase w/ Flash box + House of Secrets print!
  b.addBox(1.18, 1.04, 0.52, 13.75, 0.52, -8.38, honeyOakCabMat, { collide: true });
  // Mini model steam train locomotive + cars on dresser
  b.addBox(0.28, 0.11, 0.1, 13.52, 1.1, -8.38, darkIronMat);
  b.addBox(0.22, 0.09, 0.09, 13.84, 1.09, -8.38, makeFabricMat(0x991b1b));
  b.addBox(0.22, 0.09, 0.09, 14.1, 1.09, -8.38, makeFabricMat(0x166534));
  b.addBookshelf(15.22, 0, -8.44, 0, 1.38, 1.28, 0.36, 0x5c3d28, true);
  // Red-and-black THE FLASH collector box on low bookcase!
  b.addBox(0.24, 0.22, 0.24, 14.82, 1.4, -8.4, makeFabricMat(0xb91c1c));
  b.addFramedArt({
    key: 'sh_house_of_secrets',
    x: 15.22,
    y: 2.02,
    z: -8.64,
    w: 0.62,
    h: 0.72,
    frameColor: 0x1f2937,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f2f24';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#86efac';
      c.font = 'bold 34px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('HOUSE OF', cw / 2, 110);
      c.fillText('SECRETS', cw / 2, 152);
      c.fillStyle = '#facc15';
      c.font = '24px monospace';
      c.fillText('DC · #92', cw / 2, 232);
    },
  });
  b.addBookshelf(16.45, 0, -8.44, 0, 1.0, 2.08, 0.36, 0x5c3d28, true);
  // Fun With Flags & Schedule Whiteboard on South wall
  b.addFramedArt({
    key: 'sh_fun_flags_v4',
    x: 14.6,
    y: 1.82,
    z: -4.34,
    rotationY: Math.PI,
    w: 1.22,
    h: 0.72,
    frameColor: 0x1e3a8a,
    draw: (c, cw, ch) => {
      c.fillStyle = '#eff6ff';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1e3a8a';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('FUN WITH FLAGS', cw / 2, 68);
      c.fillStyle = '#dc2626'; c.fillRect(58, 128, 110, 74);
      c.fillStyle = '#1d4ed8'; c.fillRect(202, 128, 110, 74);
      c.fillStyle = '#16a34a'; c.fillRect(346, 128, 110, 74);
    },
  });

  // ── LEONARD'S BEDROOM (x: 12.6..17.2, z: -4.2..+0.6) — EXACT STAGE 25 step_10 & step_22! ──
  b.addWall(17.2, -4.2, 17.2, 0.6, H, 0.22, leonardWallMat, { addBaseboard: true });
  b.addWall(12.6, 0.6, 17.2, 0.6, H, 0.22, leonardWallMat, { addBaseboard: true });
  b.addFloorInlay(2.8, 2.4, 15.1, 0.018, -1.85, makeFabricMat(0x7c2d23, 0xa8472e, 0.94), 0.014);
  const leBed = b.spawnSolidModel('bed_frame', { position: [15.85, 0, -1.85], rotationY: -Math.PI / 2 }, { id: 'leonard_bed' });
  tintByMaterial(leBed, 'duvet', 0x264b82); // Cobalt/navy blue duvet!
  b.addBox(0.46, 0.52, 0.46, 16.65, 0.26, -3.05, darkWoodMat, { collide: true });
  b.group.add(b.models.spawnModel('desk_lamp', { position: [16.65, 0.52, -3.05], scale: 0.85 }));
  b.addBox(0.46, 0.52, 0.46, 16.65, 0.26, -0.65, darkWoodMat, { collide: true });
  // Gallery wall directly above & flanking Leonard's headboard (step_10 & step_22!)
  b.addFramedArt({
    key: 'le_tin_robots',
    x: 17.05,
    y: 1.72,
    z: -1.85,
    rotationY: -Math.PI / 2,
    w: 1.38,
    h: 0.42,
    frameColor: 0x3b2818,
    draw: (c, cw, ch) => {
      c.fillStyle = '#e5dcc8';
      c.fillRect(0, 0, cw, ch);
      const rCols = ['#2563eb', '#dc2626', '#64748b', '#16a34a', '#ea580c'];
      for (let i = 0; i < 5; i++) {
        const rx = 46 + i * 94;
        c.fillStyle = rCols[i];
        c.fillRect(rx, 88, 54, 118);
        c.fillRect(rx + 10, 42, 34, 42);
        c.fillStyle = '#facc15';
        c.fillRect(rx + 16, 56, 8, 8);
        c.fillRect(rx + 30, 56, 8, 8);
      }
      c.fillStyle = '#111827';
      c.font = 'bold 26px monospace';
      c.textAlign = 'center';
      c.fillText('VINTAGE TIN ROBOTS', cw / 2, ch - 28);
    },
  });
  b.addFramedArt({
    key: 'le_rebel_alliance',
    x: 17.05,
    y: 1.88,
    z: -3.22,
    rotationY: -Math.PI / 2,
    w: 0.72,
    h: 1.02,
    frameColor: 0x111827,
    draw: (c, cw, ch) => {
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f97316';
      c.beginPath();
      c.arc(cw / 2, ch * 0.46, 98, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(cw / 2, ch * 0.39, 64, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f8fafc';
      c.font = 'bold 34px Impact, sans-serif';
      c.textAlign = 'center';
      c.fillText('REBEL ALLIANCE', cw / 2, 54);
      c.font = 'bold 22px monospace';
      c.fillText('X-WING SQUADRON', cw / 2, ch - 36);
    },
  });
  b.addFramedArt({
    key: 'le_retro_rocket',
    x: 17.05,
    y: 1.92,
    z: -0.45,
    rotationY: -Math.PI / 2,
    w: 0.62,
    h: 0.88,
    frameColor: 0xb91c1c,
    draw: (c, cw, ch) => {
      c.fillStyle = '#1e293b';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.moveTo(cw / 2, 64);
      c.lineTo(cw / 2 + 48, 220);
      c.lineTo(cw / 2 - 48, 220);
      c.closePath();
      c.fill();
      c.fillStyle = '#f97316';
      c.fillRect(cw / 2 - 22, 220, 44, 68);
      c.fillStyle = '#fde047';
      c.font = 'bold 28px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('ORBIT 1957', cw / 2, ch - 34);
    },
  });
  // Dark wood combo bookcase/stereo dresser w/ glowing blue hi-fi stereo!
  b.addBookshelf(14.55, 0, 0.25, Math.PI, 1.48, 1.95, 0.36, 0x3b2618, true);
  b.addBox(0.46, 0.22, 0.28, 14.55, 1.12, 0.22, darkIronMat);
  b.addBox(0.28, 0.08, 0.02, 14.55, 1.12, 0.07, makeEmissiveMat(0x38bdf8, 1.25));
  // Accent curtains framing South-wall window niche (clear of ORBIT 1957 poster & nightstand!)
  b.addBox(0.46, 2.25, 0.08, 14.95, 1.48, 0.45, makeFabricMat(0x8a3b2c, 0xc9a86a, 0.88));
  b.addBox(0.46, 2.25, 0.08, 16.45, 1.48, 0.45, makeFabricMat(0x8a3b2c, 0xc9a86a, 0.88));
  b.addBox(1.45, 0.05, 0.62, 14.2, 0.74, -3.72, walnutMat, { collide: true });
  for (const lx of [13.54, 14.86]) {
    b.addBox(0.065, 0.72, 0.56, lx, 0.36, -3.72, darkWoodMat);
  }
  b.spawnSolidModel('office_chair', { position: [14.2, 0, -3.12], rotationY: Math.PI }, { id: 'leonard_bed_chair' });
  b.group.add(b.models.spawnModel('monitor_pc', { position: [14.2, 0.765, -3.82] }));
  const celloGrp = new THREE.Group();
  celloGrp.position.set(13.15, 0, -0.2);
  celloGrp.rotation.set(-0.2, 0.7, 0);
  const cBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.68, 14), new THREE.MeshStandardMaterial({ color: 0x7c361a, roughness: 0.38 }));
  cBody.position.y = 0.44;
  const cNeck = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.04), darkWoodMat);
  cNeck.position.y = 0.96;
  celloGrp.add(cBody, cNeck);
  b.group.add(celloGrp);

  // ══════════════════════════════════════════════════════════════
  // E. FAST, BALANCED LIGHTING (1x 1024px shadow + 2x RectAreaLight!)
  // ══════════════════════════════════════════════════════════════
  const hemi = new THREE.HemisphereLight(0xffeacc, 0x3f362c, 0.96);
  b.group.add(hemi);
  const sunKey = new THREE.DirectionalLight(0xffdfb0, 1.48);
  sunKey.position.set(-2.5, 11.5, -13.0);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(1024, 1024);
  sunKey.shadow.camera.left = -19;
  sunKey.shadow.camera.right = 19;
  sunKey.shadow.camera.top = 15;
  sunKey.shadow.camera.bottom = -15;
  sunKey.shadow.bias = -0.0006;
  sunKey.shadow.normalBias = 0.04;
  b.group.add(sunKey);

  const win4B = b.addRectLight(-9.3, 1.8, -1.3, 2.8, 1.8, 0xffeacc, 2.8, [-6.2, 0.6, 1.6]);
  const win4A = b.addRectLight(8.1, 1.8, -4.0, 2.4, 1.8, 0xffeacc, 2.8, [6.2, 0.6, 1.0]);

  const lights = [
    b.addPointLight(0, 2.6, 1.8, 0xffe2b4, 5.2, 11), // Hallway
    b.addPointLight(-6.2, 2.6, 1.4, 0xffe6c2, 4.8, 11), // Penny 4B living
    b.addPointLight(-10.0, 2.5, 2.2, 0xffe2ba, 4.0, 9), // Penny 4B kitchen
    b.addPointLight(-5.4, 2.5, -5.6, 0xffe0c8, 4.6, 9), // Penny 4B bedroom
    b.addPointLight(-6.4, 2.5, -9.3, 0xf7e4f2, 3.6, 7), // Penny 4B bath
    b.addPointLight(6.4, 2.6, 0.6, 0xffe6c2, 4.8, 12), // 4A living
    b.addPointLight(7.2, 2.6, 4.4, 0xffe6c2, 4.6, 11), // 4A South fourth wall (TV & desks!)
    b.addPointLight(11.0, 2.5, 1.2, 0xffe2ba, 4.8, 10), // 4A kitchen
    b.addPointLight(11.0, 2.5, -7.2, 0xfff3d4, 4.2, 8), // 4A bath
    b.addPointLight(14.9, 2.5, -6.5, 0xffe4bc, 4.2, 9), // Sheldon room
    b.addPointLight(14.9, 2.5, -1.8, 0xffe4bc, 4.2, 9), // Leonard room
  ];

  // Zones & 6 Showcase Tour Keyframes
  b.addZone('4th-Floor Elevator Landing', -3.0, 3.0, -2.8, 4.6);
  b.addZone("Penny's Apt #4B — Living & Bay Window", -11.4, -3.0, -3.2, 4.6);
  b.addZone("Penny's Apt #4B — Bedroom", -8.0, -3.0, -7.8, -3.2);
  b.addZone("Penny's Apt #4B — Bathroom", -8.0, -4.8, -10.8, -7.8);
  b.addZone('Apartment 4A — Living Room', 3.0, 9.6, -4.4, 5.8);
  b.addZone('Apartment 4A — Honey-Oak Kitchen', 9.6, 12.6, -1.8, 5.8);
  b.addZone('Shared Bathroom — Periodic Table', 9.4, 12.6, -8.8, -5.6);
  b.addZone("Sheldon's Bedroom", 12.6, 17.2, -8.8, -4.2);
  b.addZone("Leonard's Bedroom", 12.6, 17.2, -4.2, 0.6);

  b.tourKeyframes.push(
    { position: { x: 0, y: 1.65, z: 3.6 }, lookAt: { x: 0, y: 1.45, z: -0.3 }, duration: 4.5, label: '4th-Floor Hallway & Broken Elevator' },
    { position: { x: 4.2, y: 1.62, z: 3.5 }, lookAt: { x: 7.4, y: 1.2, z: -1.6 }, duration: 4.6, label: 'Apt 4A — Living Room & Bay Alcove' },
    { position: { x: 6.9, y: 1.6, z: 1.1 }, lookAt: { x: 7.2, y: 1.05, z: 5.35 }, duration: 4.8, label: "Apt 4A — TV, Sheldon & Leonard's Desks" },
    { position: { x: 9.1, y: 1.62, z: 3.8 }, lookAt: { x: 11.4, y: 1.1, z: -0.4 }, duration: 4.2, label: 'Apt 4A — Honey-Oak Kitchen' },
    { position: { x: 10.95, y: 1.55, z: -6.05 }, lookAt: { x: 10.95, y: 1.25, z: -8.0 }, duration: 4.2, label: 'Periodic Table Shower Curtain' },
    { position: { x: 13.0, y: 1.58, z: -5.2 }, lookAt: { x: 16.4, y: 1.28, z: -6.8 }, duration: 4.6, label: "Sheldon's DC Comic Bedroom" },
    { position: { x: 13.0, y: 1.58, z: -0.9 }, lookAt: { x: 16.4, y: 1.28, z: -2.0 }, duration: 4.6, label: "Leonard's Sci-Fi Bedroom" },
    { position: { x: -4.1, y: 1.6, z: 3.4 }, lookAt: { x: -8.2, y: 1.05, z: 0.4 }, duration: 4.6, label: "Penny's 4B — Living & Brick Bay" },
    { position: { x: -3.72, y: 1.66, z: -3.45 }, lookAt: { x: -5.65, y: 1.58, z: -6.05 }, duration: 4.6, label: "Penny's Seafoam Bedroom & Lanterns" }
  );

  const applyMood = (mood: LightingMood) => {
    skylineMat.map = getSkylineTexture('pasadena', mood);
    skylineMat.needsUpdate = true;
    hemi.intensity = mood === 'day' ? 0.96 : mood === 'golden' ? 0.78 : 0.48;
    sunKey.intensity = mood === 'day' ? 1.48 : mood === 'golden' ? 1.38 : 0.42;
    win4B.intensity = win4A.intensity = (mood === 'day' ? 2.8 : mood === 'golden' ? 2.4 : 0.9) * 0.44;
    for (const l of lights) l.intensity = mood === 'day' ? 4.4 : mood === 'golden' ? 5.0 : 5.6;
  };
  applyMood(ctx.initialMood);

  const beacons = [elevBeacon, pennyBeacon, spotBeacon, lanternBeacon];
  const beaconBaseYs = beacons.map((o) => o.position.y);

  return {
    id: 'tbbt',
    title: 'Apt 4A, 4B & Elevator Hall',
    showBadge: 'THE BIG BANG THEORY · STAGE 25',
    accent: '#f59e0b',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -12.0, maxX: 17.8, minZ: -11.4, maxZ: 6.4 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 0.96,
      saturation: 1.12,
      contrast: 1.06,
      tint: [1.02, 1.0, 0.96],
      vignette: 0.2,
      bloomStrength: 0.14,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0xcabca5, golden: 0x8f6b50, night: 0x101522 },
    fogDensity: 0.004,
    backgroundColor: { day: 0xbfdcf5, golden: 0x99694f, night: 0x0b0f1b },
    envIntensity: { day: 0.72, golden: 0.64, night: 0.52 },
    applyMood,
    update(dt: number, elapsed: number) {
      b.updateCommon(dt, elapsed);
      dnaModel.rotation.y += dt * 0.75;
      callBtnMat.emissiveIntensity = Math.sin(elapsed * 10.5) > 0.85 ? 0.3 : 1.75;
      if (sparkTimer > 0) {
        sparkTimer = Math.max(0, sparkTimer - dt);
        sparkLight.intensity = sparkTimer * 18.0;
        (sparkPoints.material as THREE.PointsMaterial).opacity = Math.min(1, sparkTimer * 2.0);
        const attr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < sparkCount; i++) {
          const [vx, vy, vz] = sparkVel[i];
          attr.setXYZ(i, attr.getX(i) + vx * dt, attr.getY(i) + (vy - (0.6 - sparkTimer) * 5.0) * dt, attr.getZ(i) + vz * dt);
        }
        attr.needsUpdate = true;
      } else {
        sparkLight.intensity = 0;
        (sparkPoints.material as THREE.PointsMaterial).opacity = 0;
      }
      for (let i = 0; i < beacons.length; i++) {
        beacons[i].rotation.y = elapsed * 1.5 + i;
        beacons[i].position.y = beaconBaseYs[i] + Math.sin(elapsed * 2.2 + i) * 0.04;
      }
    },
  };
}
