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
import { createSignTexture, getRugTexture } from '@/engine/core/pbrTextures';

function getSantaBarbaraPanorama(mood: LightingMood): THREE.CanvasTexture {
  return createSignTexture(`psych_sb_wharf_v2_${mood}`, 1024, 512, (ctx, w, h) => {
    // 1. Balanced Coastal California Sky (vivid, never blinding white)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    if (mood === 'day') {
      sky.addColorStop(0, '#1f78c8');
      sky.addColorStop(0.55, '#5daee8');
      sky.addColorStop(1, '#b7def5');
    } else if (mood === 'golden') {
      sky.addColorStop(0, '#2a3966');
      sky.addColorStop(0.36, '#c45b47');
      sky.addColorStop(0.72, '#ec9844');
      sky.addColorStop(1, '#f7d58b');
    } else {
      sky.addColorStop(0, '#050b1c');
      sky.addColorStop(0.5, '#0f1f3d');
      sky.addColorStop(1, '#1d365c');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);

    // Sun / Moon / Soft Clouds
    if (mood === 'day') {
      const sunG = ctx.createRadialGradient(w * 0.74, h * 0.2, 8, w * 0.74, h * 0.2, 95);
      sunG.addColorStop(0, 'rgba(255,244,205,0.82)');
      sunG.addColorStop(0.4, 'rgba(255,232,175,0.32)');
      sunG.addColorStop(1, 'rgba(255,232,175,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(w * 0.58, 0, 320, 220);

      ctx.fillStyle = 'rgba(242,248,252,0.58)';
      const clouds: Array<[number, number, number, number]> = [
        [150, 88, 72, 20],
        [198, 82, 54, 17],
        [440, 70, 88, 22],
        [492, 76, 58, 16],
        [860, 118, 76, 18],
      ];
      for (const [cx, cy, rx, ry] of clouds) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mood === 'golden') {
      const sunG = ctx.createRadialGradient(w * 0.52, h * 0.52, 12, w * 0.52, h * 0.52, 165);
      sunG.addColorStop(0, 'rgba(255,242,188,0.92)');
      sunG.addColorStop(0.35, 'rgba(248,176,82,0.62)');
      sunG.addColorStop(1, 'rgba(235,120,58,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(w * 0.25, h * 0.14, 520, 300);

      ctx.fillStyle = '#ffeaa0';
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.52, 34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let i = 0; i < 110; i++) {
        const sx = (i * 197 + 43) % w;
        const sy = (i * 89 + 17) % Math.floor(h * 0.46);
        ctx.fillStyle = `rgba(235,244,255,${0.32 + (i % 5) * 0.13})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.fillStyle = '#f5e7b5';
      ctx.beginPath();
      ctx.arc(w * 0.76, h * 0.2, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Distant Santa Ynez Foothills / Channel Islands
    ctx.fillStyle = mood === 'day' ? '#5889a8' : mood === 'golden' ? '#6b4352' : '#10203a';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.55);
    ctx.quadraticCurveTo(w * 0.18, h * 0.43, w * 0.36, h * 0.54);
    ctx.lineTo(w * 0.62, h * 0.55);
    ctx.quadraticCurveTo(w * 0.84, h * 0.45, w, h * 0.54);
    ctx.lineTo(w, h * 0.57);
    ctx.lineTo(0, h * 0.57);
    ctx.closePath();
    ctx.fill();

    // 3. Rich Pacific Ocean
    const ocean = ctx.createLinearGradient(0, h * 0.54, 0, h * 0.81);
    if (mood === 'day') {
      ocean.addColorStop(0, '#0b7fa3');
      ocean.addColorStop(0.55, '#169eb5');
      ocean.addColorStop(1, '#4dc0c4');
    } else if (mood === 'golden') {
      ocean.addColorStop(0, '#2e4169');
      ocean.addColorStop(0.46, '#9c5a50');
      ocean.addColorStop(1, '#d89b55');
    } else {
      ocean.addColorStop(0, '#07172d');
      ocean.addColorStop(0.6, '#0d2647');
      ocean.addColorStop(1, '#16385a');
    }
    ctx.fillStyle = ocean;
    ctx.fillRect(0, h * 0.54, w, h * 0.28);

    // Water shimmer
    if (mood === 'golden') {
      ctx.fillStyle = 'rgba(255,224,132,0.42)';
      for (let r = 0; r < 12; r++) {
        const ry = h * 0.56 + r * 9;
        const rw = 112 - r * 4;
        ctx.fillRect(w * 0.52 - rw / 2 + Math.sin(r * 1.8) * 12, ry, rw, 3);
      }
    } else if (mood === 'night') {
      ctx.fillStyle = 'rgba(215,232,250,0.28)';
      for (let r = 0; r < 11; r++) {
        const ry = h * 0.56 + r * 10;
        const rw = 64 - r * 3;
        ctx.fillRect(w * 0.76 - rw / 2 + Math.sin(r * 2.0) * 9, ry, rw, 2.5);
      }
    }

    // Surf foam waves
    ctx.strokeStyle = mood === 'night' ? 'rgba(170,210,245,0.24)' : 'rgba(240,248,250,0.58)';
    ctx.lineWidth = 3;
    for (let wv = 0; wv < 3; wv++) {
      const wy = h * 0.73 + wv * 13;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 28) {
        const y = wy + Math.sin(x * 0.045 + wv * 1.5) * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 4. Warm Golden Santa Barbara Sand
    const sand = ctx.createLinearGradient(0, h * 0.79, 0, h);
    if (mood === 'day') {
      sand.addColorStop(0, '#d9ba80');
      sand.addColorStop(1, '#b8945c');
    } else if (mood === 'golden') {
      sand.addColorStop(0, '#c89258');
      sand.addColorStop(1, '#9c683c');
    } else {
      sand.addColorStop(0, '#323540');
      sand.addColorStop(1, '#1f232c');
    }
    ctx.fillStyle = sand;
    ctx.fillRect(0, h * 0.79, w, h * 0.21);

    // 5. Stearns Wharf Wooden Pier
    const pierY = h * 0.64;
    const pierColor = mood === 'night' ? '#1a2230' : mood === 'golden' ? '#422c23' : '#5e422c';
    const deckColor = mood === 'night' ? '#273142' : mood === 'golden' ? '#5e3f30' : '#8a6443';
    ctx.fillStyle = pierColor;
    for (let px = 38; px < w * 0.68; px += 46) {
      ctx.fillRect(px, pierY + 12, 10, 62);
    }
    ctx.fillStyle = deckColor;
    ctx.fillRect(0, pierY, w * 0.7, 16);
    ctx.strokeStyle = pierColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, pierY - 10);
    ctx.lineTo(w * 0.7, pierY - 10);
    ctx.stroke();

    // Pier bait shop & seafood shacks
    const shackColor = mood === 'night' ? '#1c2f45' : mood === 'golden' ? '#523430' : '#cfc4ae';
    const roofColor = mood === 'night' ? '#14212e' : '#2d4d3e';
    ctx.fillStyle = shackColor;
    ctx.fillRect(108, pierY - 46, 88, 46);
    ctx.fillRect(232, pierY - 38, 66, 38);
    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(98, pierY - 46);
    ctx.lineTo(152, pierY - 70);
    ctx.lineTo(206, pierY - 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(226, pierY - 44, 78, 8);

    // Subtle pier sign ("STEARNS WHARF")
    ctx.fillStyle = mood === 'night' ? '#2b5944' : '#355243';
    ctx.fillRect(118, pierY - 62, 68, 13);
    ctx.fillStyle = '#e8dfc9';
    ctx.font = 'bold 8px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WHARF', 152, pierY - 53);

    // Warm string lamp globes along pier
    for (let lx = 36; lx < w * 0.68; lx += 56) {
      ctx.fillStyle = pierColor;
      ctx.fillRect(lx, pierY - 32, 3, 32);
      ctx.fillStyle = mood === 'day' ? '#ffeab0' : '#ffc94d';
      ctx.beginPath();
      ctx.arc(lx + 1.5, pierY - 34, mood === 'night' ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (mood !== 'day') {
        ctx.fillStyle = 'rgba(255,204,88,0.34)';
        ctx.beginPath();
        ctx.arc(lx + 1.5, pierY - 34, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (mood !== 'day') {
      ctx.fillStyle = '#ffda78';
      ctx.fillRect(126, pierY - 30, 18, 16);
      ctx.fillRect(160, pierY - 30, 18, 16);
      ctx.fillRect(248, pierY - 24, 24, 14);
    }

    // Sailboats
    const drawSail = (sx: number, sy: number, sc: number) => {
      ctx.fillStyle = mood === 'night' ? '#7a94b0' : '#e8eaed';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 32 * sc);
      ctx.lineTo(sx + 18 * sc, sy - 4 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mood === 'night' ? '#203048' : '#2f5747';
      ctx.fillRect(sx - 10 * sc, sy, 30 * sc, 6 * sc);
    };
    drawSail(w * 0.77, h * 0.65, 1.0);
    drawSail(w * 0.88, h * 0.61, 0.72);

    // 6. Silhouetted California Palms
    const drawPalm = (px: number, baseY: number, height: number, lean: number) => {
      const topX = px + lean;
      const topY = baseY - height;
      ctx.strokeStyle = mood === 'night' ? '#111a26' : mood === 'golden' ? '#3d2822' : '#5e422a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(px, baseY);
      ctx.quadraticCurveTo(px + lean * 0.35, baseY - height * 0.55, topX, topY);
      ctx.stroke();

      ctx.fillStyle = mood === 'night' ? '#0b211c' : mood === 'golden' ? '#283825' : '#27613d';
      for (let f = 0; f < 7; f++) {
        const ang = -Math.PI + (f / 6) * Math.PI * 1.45 - 0.2;
        const len = 46 + (f % 2) * 12;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(
          topX + Math.cos(ang) * len * 0.6,
          topY + Math.sin(ang) * len * 0.45 - 12,
          topX + Math.cos(ang) * len,
          topY + Math.sin(ang) * len + 18
        );
        ctx.quadraticCurveTo(
          topX + Math.cos(ang) * len * 0.55,
          topY + Math.sin(ang) * len * 0.55,
          topX,
          topY
        );
        ctx.fill();
      }
    };
    drawPalm(68, h * 0.94, 224, 24);
    drawPalm(142, h * 0.96, 178, -16);
    drawPalm(w - 158, h * 0.95, 204, 22);
    drawPalm(w - 78, h * 0.94, 240, -20);
  });
}

function buildSculptedPineapple(): THREE.Group {
  const grp = new THREE.Group();

  const skinTex = createSignTexture('psych_pineapple_skin_v2', 256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#d98a12');
    grad.addColorStop(0.48, '#ebb226');
    grad.addColorStop(1, '#b86c0a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    const step = 32;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }

    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        ctx.fillStyle = '#6b310c';
        ctx.beginPath();
        ctx.arc(x, y, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8d66b';
        ctx.beginPath();
        ctx.arc(x - 3, y - 4, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  skinTex.wrapS = THREE.RepeatWrapping;
  skinTex.wrapT = THREE.RepeatWrapping;
  skinTex.repeat.set(2, 2);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: skinTex,
    roughness: 0.42,
    metalness: 0.1,
    clearcoat: 0.3,
    clearcoatRoughness: 0.32,
    emissive: new THREE.Color(0xc9820e),
    emissiveIntensity: 0.12,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.104, 22, 18), bodyMat);
  body.scale.set(0.95, 1.38, 0.95);
  body.position.y = 0.145;
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);

  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.116, 0.014, 18),
    makeMetalMat(0xc49532, 0.32, 0.85)
  );
  basePlate.position.y = 0.007;
  grp.add(basePlate);

  const leafPalette = [0x1c5e35, 0x247a43, 0x2c9650];
  const tiers: Array<{ count: number; y: number; tilt: number; h: number; r: number }> = [
    { count: 8, y: 0.272, tilt: 0.72, h: 0.145, r: 0.022 },
    { count: 7, y: 0.292, tilt: 0.42, h: 0.175, r: 0.02 },
    { count: 5, y: 0.312, tilt: 0.16, h: 0.16, r: 0.016 },
  ];
  tiers.forEach((tier, tIdx) => {
    const leafMat = new THREE.MeshStandardMaterial({
      color: leafPalette[tIdx],
      roughness: 0.54,
      metalness: 0.02,
    });
    for (let i = 0; i < tier.count; i++) {
      const ang = (i / tier.count) * Math.PI * 2 + tIdx * 0.45;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(ang) * 0.024, tier.y, Math.sin(ang) * 0.024);
      pivot.rotation.y = -ang;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 5), leafMat);
      blade.scale.set(1.0, 1.0, 0.34);
      blade.position.y = tier.h * 0.46;
      blade.rotation.z = -tier.tilt;
      blade.castShadow = true;
      pivot.add(blade);
      grp.add(pivot);
    }
  });

  return grp;
}

function buildCoastalPalmTree(trunkH: number): THREE.Group {
  const grp = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4d34, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x2a663d,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const segs = 6;
  const segH = trunkH / segs;
  for (let i = 0; i < segs; i++) {
    const rBot = 0.17 - i * 0.014;
    const rTop = 0.155 - i * 0.014;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.04, 10), trunkMat);
    const lean = Math.pow(i / segs, 1.6) * 0.32;
    seg.position.set(lean, i * segH + segH / 2, 0);
    seg.rotation.z = -0.08 * (i / segs);
    seg.castShadow = true;
    grp.add(seg);
  }

  const crown = new THREE.Group();
  crown.position.set(0.32, trunkH, 0);
  const fronds = 8;
  for (let i = 0; i < fronds; i++) {
    const ang = (i / fronds) * Math.PI * 2;
    const fPivot = new THREE.Group();
    fPivot.rotation.y = ang;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.36), frondMat);
    frond.position.set(0.7, -0.08, 0);
    frond.rotation.z = -0.32;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.22), frondMat);
    tip.position.set(1.68, -0.5, 0);
    tip.rotation.z = -0.68;
    fPivot.add(frond, tip);
    crown.add(fPivot);
  }
  grp.add(crown);
  return grp;
}

export function buildPsychSet(ctx: SetBuildContext): BuiltSet {
  const b = new SetBuilder(ctx);
  const H = 3.25;
  const WT = 0.22;

  // Storefront & outer shell bounds: x: -7.6..7.6 (15.2m wide), z: -7.0..6.5 (13.5m deep)
  const MIN_X = -7.6;
  const MAX_X = 7.6;
  const MIN_Z = -7.0;
  const GLASS_Z = 6.4;
  const INNER_W = MIN_X + WT / 2; // -7.49
  const INNER_E = MAX_X - WT / 2; // +7.49
  const INNER_N = MIN_Z + WT / 2; // -6.89

  // ── AUTHENTIC WHITE ROCK / SANTA BARBARA PSYCH MATERIALS ──
  const oakFloor = makeWoodMat('oak', 5, 4, 0.66, 0.08);
  const oakFurniture = makeWoodMat('oak', 2, 1, 0.6, 0.08);
  const walnutWood = makeWoodMat('walnut', 2, 2, 0.62, 0.08);
  const cedarRafterMat = makeWoodMat('dark', 4, 1, 0.72, 0.04);
  const sandyPlaster = makePlasterMat('#ddd2be', 4, 2, 0.92);
  const ceilingPlaster = makePlasterMat('#d8ceba', 4, 4, 0.94);
  const weatheredBrick = makeBrickMat('red', 2, 3);
  const storageConcrete = makeConcreteMat(false, 3, 3);

  const kitchenFloorTile = makeTileMat('#c8bfb0', '#94897a', 5, 4);
  kitchenFloorTile.roughness = 0.56;
  kitchenFloorTile.clearcoat = 0.14;
  const kitchenBacksplash = makeTileMat('#8ca698', '#d6cec0', 6, 3);
  kitchenBacksplash.roughness = 0.52;
  kitchenBacksplash.clearcoat = 0.18;
  const bathFloorTile = makeTileMat('#c6d1cc', '#8d9b95', 4, 4);
  bathFloorTile.roughness = 0.5;
  bathFloorTile.clearcoat = 0.16;

  // Classic coastal olive-sage lower wood & dark walnut trim (NO neon-mint walls!)
  const oliveSageTrim = new THREE.MeshStandardMaterial({
    color: 0x3b5346,
    roughness: 0.64,
    metalness: 0.04,
  });
  const darkWalnutTrim = new THREE.MeshStandardMaterial({
    color: 0x543c29,
    roughness: 0.58,
    metalness: 0.05,
  });
  const mutedCream = new THREE.MeshStandardMaterial({
    color: 0xd9cfc0,
    roughness: 0.56,
    metalness: 0.03,
  });
  const chromeMat = makeMetalMat(0xcfd6de, 0.22, 0.92);
  const brassMat = makeMetalMat(0xcba34c, 0.28, 0.88);
  const darkMetal = makeMetalMat(0x23262b, 0.44, 0.78);
  const ceramicCream = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.3, metalness: 0.03 });
  const glassMat = makeGlassMat(0xd6ebfa, 0.2);

  // Helper: classic coastal olive-sage wainscoting + dark walnut chair rail & stiles
  const addWainscoting = (x1: number, z1: number, x2: number, z2: number, normalSign: 1 | -1 = 1) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const angle = Math.atan2(dz, dx);

    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    grp.rotation.y = -angle;

    // Olive-sage recessed lower paneling (y: 0.12..0.94)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(len, 0.82, 0.03), oliveSageTrim);
    panel.position.set(0, 0.53, normalSign * 0.015);
    panel.receiveShadow = true;
    grp.add(panel);

    // Dark walnut baseboard (y: 0..0.13) & chair rail cap (y: 0.94..1.01)
    const base = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.13, 0.055), darkWalnutTrim);
    base.position.set(0, 0.065, normalSign * 0.028);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.07, 0.07), darkWalnutTrim);
    rail.position.set(0, 0.975, normalSign * 0.035);
    grp.add(base, rail);

    // Vertical dark walnut stiles dividing wainscot into cozy framed bays
    const bays = Math.max(2, Math.round(len / 0.95));
    for (let i = 0; i <= bays; i++) {
      const sx = -len / 2 + (len * i) / bays;
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.048), darkWalnutTrim);
      stile.position.set(sx, 0.53, normalSign * 0.024);
      grp.add(stile);
    }

    b.group.add(grp);
  };

  // ── FLOORS, TILE INLAYS & FLUSH CEDAR-RAFTER CEILING (H = 3.25m) ──
  b.addFloor(15.4, 13.8, 0, 0, -0.25, oakFloor);
  // Kitchenette muted stone-cream tile inlay (x: 3.3..7.55, z: -1.95..2.9)
  b.addBox(4.25, 0.012, 4.85, 5.425, 0.006, 0.475, kitchenFloorTile, { castShadow: false });
  // Back Storage Closet concrete floor inlay (x: 3.25..7.55, z: -6.95..-2.0)
  b.addBox(4.3, 0.012, 4.95, 5.4, 0.006, -4.475, storageConcrete, { castShadow: false });
  // Private Bathroom muted coastal slate-cream tile (x: 5.32..7.55, z: -6.95..-4.42)
  b.addBox(2.23, 0.014, 2.53, 6.435, 0.007, -5.685, bathFloorTile, { castShadow: false });

  // Ceiling slab (bottom face sits flush at y = H = 3.25)
  b.addCeiling(15.4, 13.8, 0, H, -0.25, ceilingPlaster);

  // Warm cedar rafters flush against ceiling (h = 0.16, center y = H - 0.08 = 3.17 -> top exactly 3.25!)
  for (const bz of [-5.6, -3.2, -0.8, 1.6, 4.0, 5.75]) {
    b.addBox(14.96, 0.16, 0.18, 0, H - 0.08, bz, cedarRafterMat, { castShadow: false });
  }

  // Two cozy ceiling fans with downrods anchored FLUSH to ceiling y = 3.25 (ZERO gap!)
  const ceilingFans: THREE.Group[] = [];
  for (const [fx, fz] of [[-1.0, 0.4], [-2.6, -4.4]] as Array<[number, number]>) {
    const fanMount = new THREE.Group();
    fanMount.position.set(fx, H, fz); // exact ceiling anchor!

    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.05, 16), darkWalnutTrim);
    canopy.position.y = -0.025; // top face sits at exact y = 3.25!
    const downrod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 10), brassMat);
    downrod.position.y = -0.2; // spans from -0.03 to -0.37 seamlessly into canopy & hub
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.09, 16), brassMat);
    hub.position.y = -0.39;
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: new THREE.Color(0xffc970),
      emissiveIntensity: 0.72,
      roughness: 0.38,
    });
    const bulbGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), shadeMat);
    bulbGlobe.position.y = -0.47;
    fanMount.add(canopy, downrod, hub, bulbGlobe);

    const spinner = new THREE.Group();
    spinner.position.y = -0.39;
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.y = ang;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.016, 0.125), walnutWood);
      blade.position.set(0.42, 0, 0);
      blade.rotation.x = 0.14;
      bladeWrap.add(blade);
      spinner.add(bladeWrap);
    }
    fanMount.add(spinner);
    b.group.add(fanMount);
    ceilingFans.push(spinner);
  }

  // ── OUTER SHELL WALLS ──
  // West Wall (x = -7.6):
  // Back Clubhouse section (z: -7.0..-2.35): warm sandy plaster + olive-sage wainscoting
  b.addWall(MIN_X, MIN_Z, MIN_X, -2.35, H, WT, sandyPlaster, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  addWainscoting(INNER_W, MIN_Z + 0.11, INNER_W, -2.35, -1);

  // Main Bullpen & Entrance section (z: -2.35..6.4): authentic weathered red-brick wall!
  b.addWall(MIN_X, -2.35, MIN_X, GLASS_Z, H, WT, weatheredBrick, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  // Weathered red-brick feature pilaster column framing the storefront entrance
  b.addBox(0.32, H, 0.56, INNER_W + 0.16, H / 2, 5.28, weatheredBrick, { collide: true });
  b.addBox(0.36, 0.12, 0.6, INNER_W + 0.16, 0.06, 5.28, darkWalnutTrim);
  b.addBox(0.36, 0.1, 0.6, INNER_W + 0.16, H - 0.05, 5.28, darkWalnutTrim);

  // North Wall (z = -7.0): warm sandy plaster + olive-sage wainscoting (NO neon-mint wall!)
  b.addWall(MIN_X, MIN_Z, MAX_X, MIN_Z, H, WT, sandyPlaster, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  addWainscoting(INNER_W, INNER_N, 3.1, INNER_N, 1);

  // East Wall (x = 7.6):
  // Storage, Bathroom & Kitchenette (z: -7.0..3.6)
  b.addWall(MAX_X, MIN_Z, MAX_X, 3.6, H, WT, sandyPlaster, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  // East Storefront Side Window (z: 3.6..5.8) with classic dark-walnut multi-pane muntins
  b.addWall(MAX_X, 5.8, MAX_X, GLASS_Z, H, WT, sandyPlaster, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  b.addBox(WT, 0.58, 2.2, MAX_X, 0.29, 4.7, sandyPlaster, { collide: true });
  b.addBox(0.04, 0.44, 2.1, INNER_E, 0.28, 4.7, oliveSageTrim);
  b.addBox(WT, 0.48, 2.2, MAX_X, H - 0.24, 4.7, sandyPlaster);
  b.addBox(0.03, 2.19, 2.2, MAX_X, 1.675, 4.7, glassMat, { castShadow: false });
  b.addBox(0.28, 0.08, 2.3, MAX_X - 0.04, 0.6, 4.7, darkWalnutTrim);
  b.addBox(0.09, 2.2, 0.065, MAX_X, 1.675, 4.7, darkWalnutTrim);
  b.addBox(0.09, 2.2, 0.065, MAX_X, 1.675, 3.63, darkWalnutTrim);
  b.addBox(0.09, 2.2, 0.065, MAX_X, 1.675, 5.77, darkWalnutTrim);
  b.addBox(0.09, 0.055, 2.2, MAX_X, 2.22, 4.7, darkWalnutTrim);
  b.addBox(0.09, 0.04, 2.2, MAX_X, 1.42, 4.7, darkWalnutTrim);
  b.mapWalls.push({ x1: MAX_X, z1: 3.6, x2: MAX_X, z2: 5.8, color: '#60a5fa', floor: 0 });

  // ── ZONE 1: BOARDWALK STOREFRONT MULTI-PANE GLASS WALL (z = 6.4) ──
  // Brick & plaster entry return pier behind the Stage 99 Return Portal (x: -7.6..-5.2)
  b.addWall(MIN_X, GLASS_Z, -5.2, GLASS_Z, H, WT, weatheredBrick, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  // East corner pier (x: 6.7..7.6)
  b.addWall(6.7, GLASS_Z, MAX_X, GLASS_Z, H, WT, sandyPlaster, {
    addBaseboard: true,
    baseboardColor: 0x543c29,
    crownColor: 0x543c29,
  });
  // Multi-pane dark-wood boardwalk storefront facade (x: -5.2..6.7, z = 6.4)
  b.addGlassPartition(-5.2, GLASS_Z, 6.7, GLASS_Z, H, {
    frameColor: 0x543c29,
    glassTint: 0xd8eef8,
    glassOpacity: 0.14,
    kneeWallHeight: 0.52,
    kneeWallMat: oliveSageTrim,
    mullionCount: 6,
  });
  // Dark walnut sill, transom bar & horizontal multi-pane muntin bars
  b.addBox(11.96, 0.075, 0.24, 0.75, 0.54, GLASS_Z - 0.02, darkWalnutTrim);
  b.addBox(11.96, 0.085, 0.14, 0.75, 2.46, GLASS_Z, darkWalnutTrim);
  b.addBox(11.96, 0.04, 0.07, 0.75, 1.5, GLASS_Z, darkWalnutTrim);
  // Subtle decorative storefront wood-frame double glass entry door accent at x = 0.75 (flush in glass!)
  const entryGlassDoorFrame = new THREE.Group();
  entryGlassDoorFrame.position.set(0.75, 0, GLASS_Z - 0.02);
  entryGlassDoorFrame.add(
    (() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.08), brassMat);
      m.position.set(0, 1.06, -0.05);
      return m;
    })()
  );
  // Classic "OPEN" hanging sign card facing storefront
  const openTex = createSignTexture('psych_open_sign', 256, 128, (c, cw, ch) => {
    c.fillStyle = '#243c32';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#cba34c';
    c.lineWidth = 8;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#f2e8cf';
    c.font = 'bold 46px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('OPEN', cw / 2, ch * 0.44);
    c.fillStyle = '#9fe0b0';
    c.font = 'bold 18px monospace';
    c.fillText('WALK-INS WELCOME', cw / 2, ch * 0.78);
  });
  const openCard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.21),
    new THREE.MeshStandardMaterial({ map: openTex, roughness: 0.42 })
  );
  openCard.position.set(0, 1.62, -0.036);
  const openCardIn = openCard.clone();
  openCardIn.position.z = -0.044;
  openCardIn.rotation.y = Math.PI;
  entryGlassDoorFrame.add(openCard, openCardIn);
  b.group.add(entryGlassDoorFrame);

  // Subtle striped boardwalk awning outside top of window (deep olive & warm cream)
  const awningTex = createSignTexture('psych_awning_v2', 256, 128, (c, cw, ch) => {
    for (let x = 0; x < cw; x += 32) {
      c.fillStyle = (x / 32) % 2 === 0 ? '#2b4a3c' : '#ded4be';
      c.fillRect(x, 0, 32, ch);
    }
  });
  awningTex.wrapS = THREE.RepeatWrapping;
  awningTex.repeat.set(5, 1);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.08, 1.25),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.86 })
  );
  awning.position.set(0.75, H - 0.14, GLASS_Z + 0.68);
  awning.rotation.x = 0.24;
  b.group.add(awning);

  // Outdoor Santa Barbara Wooden Boardwalk Deck & Railings
  const boardwalkFloor = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.14, 3.2),
    makeWoodMat('walnut', 7, 2, 0.72, 0.06)
  );
  boardwalkFloor.position.set(0, -0.07, 8.15);
  boardwalkFloor.receiveShadow = true;
  b.group.add(boardwalkFloor);

  const railBar = new THREE.Mesh(new THREE.BoxGeometry(19, 0.07, 0.09), darkWalnutTrim);
  railBar.position.set(0, 1.0, 9.6);
  b.group.add(railBar);
  for (let rx = -8; rx <= 8; rx += 2.0) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.08, 0.1), darkWalnutTrim);
    post.position.set(rx, 0.54, 9.6);
    b.group.add(post);
  }
  const boardwalkLampMats: THREE.MeshStandardMaterial[] = [];
  for (const lx of [-3.6, 4.4]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.55, 10), darkMetal);
    pole.position.set(lx, 1.275, 9.35);
    const globeMat = makeEmissiveMat(0xffd584, 0.45);
    boardwalkLampMats.push(globeMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), globeMat);
    globe.position.set(lx, 2.66, 9.35);
    b.group.add(pole, globe);
  }

  // Swaying 3D outdoor California palms for parallax depth
  const outdoorPalms: THREE.Group[] = [];
  for (const [px, pz, ph, rot] of [
    [-5.8, 8.75, 3.55, 0.35],
    [2.6, 8.95, 3.8, 1.7],
    [6.6, 8.65, 3.4, 2.9],
    [9.4, 4.8, 3.65, 2.1],
  ] as Array<[number, number, number, number]>) {
    const palm = buildCoastalPalmTree(ph);
    palm.position.set(px, 0, pz);
    palm.rotation.y = rot;
    b.group.add(palm);
    outdoorPalms.push(palm);
  }

  // Vivid Santa Barbara Beach, Palms & Stearns Wharf Pier Panorama
  const initialPano = getSantaBarbaraPanorama(ctx.initialMood);
  const panoMat = new THREE.MeshStandardMaterial({
    map: initialPano,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: initialPano,
    emissiveIntensity: 0.52,
    roughness: 1.0,
    metalness: 0.0,
  });
  const southPanorama = new THREE.Mesh(new THREE.PlaneGeometry(28, 10.5), panoMat);
  southPanorama.position.set(0, 3.1, 11.9);
  southPanorama.rotation.y = Math.PI;
  b.group.add(southPanorama);

  const eastPanorama = new THREE.Mesh(new THREE.PlaneGeometry(12, 8.5), panoMat);
  eastPanorama.position.set(11.4, 2.75, 4.7);
  eastPanorama.rotation.y = -Math.PI / 2;
  b.group.add(eastPanorama);

  // Return Portal Door "EXIT · STAGE 99" at exact x: -6.2, z: 6.22, rotationY: Math.PI
  b.addPortalDoor({
    id: 'psych_to_hub',
    target: 'hub',
    label: 'Exit to Stage 99 Lobby',
    x: -6.2,
    z: 6.22,
    rotationY: Math.PI,
    width: 1.32,
    height: 2.34,
    doorColor: 0x2d483b,
    accentColor: 0x22c55e,
    plaqueText: 'EXIT · STAGE 99',
    plaqueSub: 'RETURN TO SOUNDSTAGE HUB',
  });

  // ── UNMISTAKABLE GLOWING NEON GREEN "PSYCH" SCRIPT WINDOW SIGN ──
  const neonSignGrp = new THREE.Group();
  neonSignGrp.position.set(-1.75, 1.98, 6.08);

  // Thin dark hanging chains anchored straight up to ceiling (y = 3.25 -> local +1.27)
  for (const cx of [-0.95, 0.95]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.86, 8), darkMetal);
    chain.position.set(cx, 0.84, 0);
    neonSignGrp.add(chain);
  }

  const psychNeonTex = createSignTexture('psych_neon_script_v2', 1024, 384, (c, cw, ch) => {
    // Rich dark forest-black acrylic backing so green neon pops clearly in Day, Golden & Night!
    c.fillStyle = '#07140d';
    c.fillRect(0, 0, cw, ch);

    // Outer double neon border
    c.strokeStyle = '#1fe067';
    c.lineWidth = 14;
    c.shadowColor = '#22c55e';
    c.shadowBlur = 22;
    c.strokeRect(22, 22, cw - 44, ch - 44);

    c.strokeStyle = '#b4ffd0';
    c.lineWidth = 4;
    c.strokeRect(36, 36, cw - 72, ch - 72);

    // Bold expressive cursive/script "Psych" neon lettering with hot tube core
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic 900 184px Georgia, "Times New Roman", serif';
    c.strokeStyle = '#16a34a';
    c.lineWidth = 18;
    c.shadowColor = '#22c55e';
    c.shadowBlur = 32;
    c.strokeText('Psych', cw / 2, ch * 0.45);

    c.fillStyle = '#4ade80';
    c.shadowBlur = 18;
    c.fillText('Psych', cw / 2, ch * 0.45);

    c.lineWidth = 4.5;
    c.strokeStyle = '#e8fff0';
    c.shadowBlur = 6;
    c.strokeText('Psych', cw / 2, ch * 0.45);

    // Decorative script underline swoosh
    c.strokeStyle = '#4ade80';
    c.lineWidth = 8;
    c.shadowColor = '#22c55e';
    c.shadowBlur = 16;
    c.beginPath();
    c.moveTo(cw * 0.2, ch * 0.72);
    c.quadraticCurveTo(cw * 0.5, ch * 0.67, cw * 0.8, ch * 0.71);
    c.stroke();

    c.shadowBlur = 10;
    c.fillStyle = '#b4ffd0';
    c.font = 'bold 26px monospace';
    c.fillText('DETECTIVE AGENCY · SANTA BARBARA', cw / 2, ch * 0.84);
  });

  const neonFaceMat = new THREE.MeshStandardMaterial({
    map: psychNeonTex,
    emissive: new THREE.Color(0x28e06c),
    emissiveMap: psychNeonTex,
    emissiveIntensity: 1.85,
    roughness: 0.22,
    metalness: 0.08,
    toneMapped: false,
  });
  const neonBacking = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.84, 0.075), darkMetal);
  const neonFaceIn = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 0.78), neonFaceMat);
  neonFaceIn.position.z = -0.04;
  neonFaceIn.rotation.y = Math.PI;
  const neonFaceOut = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 0.78), neonFaceMat);
  neonFaceOut.position.z = 0.04;

  // Actual 3D glowing green neon glass border tubes wrapping the frame
  const neonTubeMat = makeEmissiveMat(0x26e86c, 2.0);
  const tubeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 2.28, 10), neonTubeMat);
  tubeTop.rotation.z = Math.PI / 2;
  tubeTop.position.set(0, 0.43, -0.042);
  const tubeBot = tubeTop.clone();
  tubeBot.position.y = -0.43;
  const tubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.86, 10), neonTubeMat);
  tubeL.position.set(-1.14, 0, -0.042);
  const tubeR = tubeL.clone();
  tubeR.position.x = 1.14;
  // Front-side subtle border tubes too so exterior silhouettes read crisply
  const tubeTopOut = tubeTop.clone();
  tubeTopOut.position.z = 0.042;
  const tubeBotOut = tubeBot.clone();
  tubeBotOut.position.z = 0.042;

  neonSignGrp.add(neonBacking, neonFaceIn, neonFaceOut, tubeTop, tubeBot, tubeL, tubeR, tubeTopOut, tubeBotOut);
  b.group.add(neonSignGrp);

  let neonBuzzMode = false;
  b.addInteractable({
    id: 'psych_neon_sign',
    label: 'Glowing Neon "Psych" Script Sign',
    actionHint: 'Toggle Neon Buzz',
    object: neonBacking,
    maxDistance: 5.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('spark');
      neonBuzzMode = !neonBuzzMode;
      ic.showToast(
        'Psych Neon Window Sign',
        neonBuzzMode
          ? 'Neon transformer overdrive! “I know, you know, that I’m not telling the truth!”'
          : 'Steady Santa Barbara emerald glow restored.',
        2.6
      );
    },
  });

  // ── SHAWN'S SURFBOARD & RED MOTORCYCLE HELMET ──
  const surfboardTex = createSignTexture('psych_shawn_surfboard_v2', 256, 768, (c, cw, ch) => {
    c.fillStyle = '#e8dfd0';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#6d4728';
    c.fillRect(cw / 2 - 4, 0, 8, ch);
    c.fillStyle = '#1e767c';
    c.fillRect(cw * 0.2, 0, 32, ch);
    c.fillRect(cw * 0.8 - 32, 0, 32, ch);
    c.fillStyle = '#d8a632';
    c.fillRect(cw * 0.2 + 34, 0, 12, ch);
    c.fillRect(cw * 0.8 - 46, 0, 12, ch);
    c.fillStyle = '#1e767c';
    c.beginPath();
    c.arc(cw / 2, ch * 0.34, 46, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f3d16c';
    c.font = 'bold 28px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('805', cw / 2, ch * 0.33);
    c.fillStyle = '#f5eee0';
    c.font = 'bold 15px monospace';
    c.fillText('SANTA BARBARA', cw / 2, ch * 0.37);
  });
  const surfboardGrp = new THREE.Group();
  surfboardGrp.position.set(-4.82, 1.0, 5.88);
  surfboardGrp.rotation.set(0.18, 0.38, -0.08);
  const boardMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 24, 24),
    new THREE.MeshPhysicalMaterial({
      map: surfboardTex,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    })
  );
  boardMesh.scale.set(0.84, 3.3, 0.15);
  boardMesh.castShadow = true;
  boardMesh.receiveShadow = true;
  surfboardGrp.add(boardMesh);
  for (const [fx, fy] of [[0, -0.74], [-0.12, -0.62], [0.12, -0.62]] as Array<[number, number]>) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.13, 0.1), oliveSageTrim);
    fin.position.set(fx, fy, -0.06);
    surfboardGrp.add(fin);
  }
  b.group.add(surfboardGrp);
  b.addCollider(-5.15, -4.48, 5.58, 6.2, 0, 2.05);

  // Side rack/table holding Shawn's glossy Red Motorcycle Helmet
  const helmetRack = new THREE.Group();
  helmetRack.position.set(-3.75, 0, 5.82);
  const hrTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 20), oakFurniture);
  hrTop.position.y = 0.62;
  hrTop.castShadow = true;
  hrTop.receiveShadow = true;
  const hrPed = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.6, 12), walnutWood);
  hrPed.position.y = 0.31;
  const hrBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.036, 16), walnutWood);
  hrBase.position.y = 0.018;
  helmetRack.add(hrTop, hrPed, hrBase);

  const helmetGrp = new THREE.Group();
  helmetGrp.position.set(0, 0.77, 0);
  helmetGrp.rotation.y = 2.65;
  const helmetShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xb32020,
      roughness: 0.18,
      metalness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    })
  );
  helmetShell.scale.set(0.95, 0.96, 1.08);
  helmetShell.castShadow = true;
  const helmetStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.147, 0.013, 8, 22, Math.PI * 1.15),
    ceramicCream
  );
  helmetStripe.rotation.y = Math.PI / 2;
  helmetStripe.rotation.z = -0.15;
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.09, 16, 1, true, -0.85, 1.7),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.4,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    })
  );
  visor.position.set(0, 0.01, 0.018);
  helmetGrp.add(helmetShell, helmetStripe, visor);
  helmetRack.add(helmetGrp);
  b.group.add(helmetRack);
  b.addCollider(-4.1, -3.4, 5.46, 6.18, 0, 1.0);

  b.addInteractable({
    id: 'psych_helmet',
    label: "Shawn's Red Motorcycle Helmet",
    actionHint: 'Inspect',
    object: helmetShell,
    maxDistance: 4.0,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('clink');
      ic.openInspect({
        id: 'psych_helmet_card',
        showTitle: 'PSYCH · SANTA BARBARA',
        title: "Shawn's Norton Motorcycle Helmet",
        quote: '“Gus, why take the Echo when we can feel the Pacific wind in our hair? Okay, fine, you drive.”',
        description:
          'Worn on Shawn’s classic Norton Commando whenever Gus refuses to surrender the keys to The Blueberry.',
        accent: '#ef4444',
      });
    },
  });

  // East Storefront Waiting Bench & Indoor Coastal Palms
  const benchGrp = new THREE.Group();
  benchGrp.position.set(5.2, 0, 5.72);
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.075, 0.5), oakFurniture);
  bSeat.position.y = 0.44;
  bSeat.castShadow = true;
  const bCush = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.065, 0.44), makeFabricMat(0x3b5346, 0x8ea898, 0.88));
  bCush.position.y = 0.5;
  benchGrp.add(bSeat, bCush);
  for (const bx of [-0.8, 0.8]) {
    for (const bz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.055), walnutWood);
      leg.position.set(bx, 0.22, bz);
      benchGrp.add(leg);
    }
  }
  b.group.add(benchGrp);
  b.addCollider(4.24, 6.16, 5.44, 6.0, 0, 0.65);

  b.group.add(
    b.models.spawnModel('potted_plant', { position: [-7.05, 0, 5.7], scale: 1.15 }),
    b.models.spawnModel('potted_plant', { position: [1.95, 0, 5.82], scale: 1.05 }),
    b.models.spawnModel('potted_plant', { position: [6.85, 0, 5.72], scale: 1.18 })
  );

  // ── INTERIOR PARTITION WALLS (EAST WING: KITCHENETTE, STORAGE CLOSET & BATHROOM) ──
  // West wall of Back Storage Closet (x = 3.2, z = -7.0..-2.0) — 1.32m doorway centered at z = -3.70
  b.addDoorwayWall(3.2, MIN_Z, 3.2, -2.0, H, WT, sandyPlaster, 0.66, 1.32, 2.3, {
    trimColor: 0x543c29,
    addBaseboard: true,
    baseboardColor: 0x543c29,
  });
  b.addSwingingDoor({
    id: 'psych_storage_west',
    label: 'Back Storage Closet Door',
    x: 3.2,
    z: -3.7,
    rotationY: Math.PI / 2,
    width: 1.28,
    height: 2.26,
    color: 0x543c29,
    openAngle: -Math.PI * 0.52,
    startOpen: false,
  });

  // Open Coastal Wood-Trimmed Archway separating Bullpen & Kitchenette along x = 3.2 (z: -2.0..2.8)
  b.addWall(3.2, -2.0, 3.2, -1.25, H, WT, sandyPlaster, { addBaseboard: true, baseboardColor: 0x543c29 });
  b.addWall(3.2, 2.05, 3.2, 2.8, H, WT, sandyPlaster, { addBaseboard: true, baseboardColor: 0x543c29 });
  // Overhead soffit header & walnut casing (3.3m wide clear archway!)
  b.addBox(WT, 0.72, 3.3, 3.2, H - 0.36, 0.4, sandyPlaster);
  b.addBox(0.28, 0.1, 3.44, 3.2, 2.52, 0.4, darkWalnutTrim);
  b.addBox(0.28, 2.52, 0.09, 3.2, 1.26, -1.25, darkWalnutTrim);
  b.addBox(0.28, 2.52, 0.09, 3.2, 1.26, 2.05, darkWalnutTrim);

  // Divider wall between Kitchenette & Back Storage Closet along z = -2.0 (x: 3.2..7.6)
  // Doorway centered at frac 0.34 -> x = 4.70, width 1.32m (x: 4.04..5.36)
  b.addDoorwayWall(3.2, -2.0, MAX_X, -2.0, H, WT, sandyPlaster, 0.34, 1.32, 2.3, {
    trimColor: 0x543c29,
    addBaseboard: true,
    baseboardColor: 0x543c29,
  });
  b.addSwingingDoor({
    id: 'psych_kitchen_storage',
    label: 'Kitchenette-to-Storage Door',
    x: 4.7,
    z: -2.0,
    rotationY: 0,
    width: 1.28,
    height: 2.26,
    color: 0x6b4e35,
    openAngle: Math.PI * 0.52,
    startOpen: true,
  });

  // Private Bathroom Enclosure (NE corner: x: 5.3..7.6, z: -7.0..-4.4)
  b.addWall(5.3, MIN_Z, 5.3, -4.4, H, WT, sandyPlaster, { addBaseboard: true, baseboardColor: 0x543c29 });
  b.addDoorwayWall(5.3, -4.4, MAX_X, -4.4, H, WT, sandyPlaster, 0.5, 1.3, 2.28, {
    trimColor: 0x543c29,
    addBaseboard: true,
    baseboardColor: 0x543c29,
  });
  b.addSwingingDoor({
    id: 'psych_bathroom_door',
    label: 'Private Bathroom Door',
    x: 6.45,
    z: -4.4,
    rotationY: 0,
    width: 1.26,
    height: 2.24,
    color: 0x3b5346,
    openAngle: Math.PI * 0.52,
    startOpen: false,
  });

  // ── ZONE 2: MAIN OFFICE BULLPEN (x: -7.4..3.0, z: -2.2..4.5) ──
  // Subtle cozy woven area rug tying Shawn & Gus's desks together
  const bullpenRug = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.8),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('psych_bullpen_rug', '#5c4b3b', '#3b5346', '#c9a14c'),
      roughness: 0.94,
    })
  );
  bullpenRug.rotation.x = -Math.PI / 2;
  bullpenRug.position.set(-0.9, 0.012, 0.2);
  bullpenRug.receiveShadow = true;
  b.group.add(bullpenRug);

  // Classic L-shaped Oak Front Entry Table / Low Glass Divider (framed to right of doorway so spawn sightline stays clear!)
  const entryGrp = new THREE.Group();
  // Front leg along z = 3.52 (x: 1.25..2.85)
  const frontCab = b.addBox(1.6, 0.86, 0.44, 2.05, 0.43, 3.52, oakFurniture, { collide: true });
  b.addBox(1.66, 0.045, 0.5, 2.05, 0.882, 3.52, walnutWood);
  // Subtle olive-sage panel facing South toward visitors
  b.addBox(1.48, 0.66, 0.025, 2.05, 0.43, 3.74, oliveSageTrim, { castShadow: false });
  // Low glass divider with dark walnut mullions on top of front table
  b.addGlassPartition(1.26, 3.52, 2.84, 3.52, 0.52, {
    baseY: 0.905,
    frameColor: 0x543c29,
    glassTint: 0xdcf0f5,
    glassOpacity: 0.22,
    mullionCount: 2,
    collide: false,
  });
  // Return leg running north along x = 2.66 (z: 2.35..3.32)
  b.addBox(0.44, 0.86, 1.0, 2.66, 0.43, 2.85, oakFurniture, { collide: true });
  b.addBox(0.48, 0.045, 1.04, 2.66, 0.882, 2.85, walnutWood);
  // Stack of magazines on entry counter
  const magColors = [0x2f5747, 0x3b6e8c, 0xc77d32];
  for (let i = 0; i < 3; i++) {
    const mag = b.addBox(0.22, 0.014, 0.28, 1.62 + i * 0.03, 0.912 + i * 0.015, 3.52, new THREE.MeshStandardMaterial({ color: magColors[i], roughness: 0.65 }));
    mag.rotation.y = (i - 1) * 0.22;
  }
  // Glass candy jar filled with colorful treats!
  const jarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.17, 16), glassMat);
  jarBase.position.set(2.18, 0.99, 3.52);
  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.025, 16), brassMat);
  jarLid.position.set(2.18, 1.085, 3.52);
  const candyCols = [0xc9352b, 0x22c55e, 0xf59e0b, 0x3b82f6];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const candy = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshStandardMaterial({ color: candyCols[i % candyCols.length], roughness: 0.35 })
    );
    candy.position.set(2.18 + Math.cos(ang) * 0.038, 0.935 + (i % 2) * 0.036, 3.52 + Math.sin(ang) * 0.038);
    entryGrp.add(candy);
  }
  // Brass reception bell
  const bellDome = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), brassMat);
  bellDome.position.set(2.58, 0.905, 3.52);
  const bellBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), chromeMat);
  bellBtn.position.set(2.58, 0.958, 3.52);
  entryGrp.add(jarBase, jarLid, bellDome, bellBtn);
  b.group.add(entryGrp);

  b.addInteractable({
    id: 'psych_entry_bell',
    label: 'Front Counter Brass Bell & Candy Jar',
    actionHint: 'Ring Bell',
    object: frontCab,
    maxDistance: 4.0,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('chime');
      ic.showToast('DING! Welcome to Psych!', '“Grab a butterscotch and hang tight — Shawn’s pretending to have a vision.”', 2.6);
    },
  });

  // Helper to build a warm vintage wood detective desk (top surface sits at exact y = 0.775!)
  const DESK_TOP_Y = 0.775;
  const buildDesk = (cx: number, cz: number, w: number, d: number, topMat: THREE.Material, bodyMat: THREE.Material) => {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), topMat);
    top.position.y = DESK_TOP_Y - 0.025; // top face exact 0.775!
    top.castShadow = true;
    top.receiveShadow = true;
    const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.725, d - 0.08), bodyMat);
    pedL.position.set(-w / 2 + 0.22, 0.3625, 0);
    pedL.castShadow = true;
    pedL.receiveShadow = true;
    const pedR = pedL.clone();
    pedR.position.x = w / 2 - 0.22;
    const modesty = new THREE.Mesh(new THREE.BoxGeometry(w - 0.84, 0.56, 0.04), bodyMat);
    modesty.position.set(0, 0.42, d / 2 - 0.08);
    grp.add(top, pedL, pedR, modesty);
    for (const px of [-w / 2 + 0.22, w / 2 - 0.22]) {
      for (const py of [0.22, 0.44, 0.62]) {
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.024), brassMat);
        pull.position.set(px, py, -d / 2 + 0.03);
        grp.add(pull);
      }
    }
    b.group.add(grp);
    b.addCollider(cx - w / 2 - 0.04, cx + w / 2 + 0.04, cz - d / 2 - 0.04, cz + d / 2 + 0.04, 0, 0.86);
  };

  // 1. SHAWN SPENCER'S CLUTTERED DESK (exact x: -3.2, z: 0.2)
  buildDesk(-3.2, 0.2, 1.76, 0.86, oakFurniture, walnutWood);
  b.group.add(
    b.models.spawnModel('office_chair', { position: [-3.2, 0, -0.58], rotationY: 0.14, tint: 0x3b5346, tintOnlyLight: true }),
    b.models.spawnModel('dining_chair', { position: [-3.46, 0, 1.18], rotationY: Math.PI - 0.18, tint: 0x543c29, tintOnlyLight: true }),
    // CRITICAL ORIENTATION FIX: screen faces -Z (toward Shawn's chair at z = -0.58!)
    b.models.spawnModel('monitor_pc', { position: [-3.32, DESK_TOP_Y, 0.18], rotationY: Math.PI + 0.14 }),
    // CRITICAL ORIENTATION FIX: desk lamp rotated Math.PI - 0.6 to shine onto Shawn's desk!
    b.models.spawnModel('desk_lamp', { position: [-3.84, DESK_TOP_Y, 0.1], rotationY: Math.PI - 0.6, tint: 0x2d6b47, tintOnlyLight: true }),
    b.models.spawnModel('coffee_mug', { position: [-2.94, DESK_TOP_Y, -0.02], rotationY: 1.2, tint: 0x2d7d4d, tintOnlyLight: true })
  );
  b.addCollider(-3.76, -3.16, 0.9, 1.48, 0, 0.88);

  // Red & manila case folders on Shawn's desk
  const redFolderMat = new THREE.MeshStandardMaterial({ color: 0xa63128, roughness: 0.72 });
  const manilaMat = new THREE.MeshStandardMaterial({ color: 0xd9c28c, roughness: 0.76 });
  for (let i = 0; i < 4; i++) {
    const fl = b.addBox(0.26, 0.014, 0.34, -3.56 + i * 0.045, DESK_TOP_Y + 0.007 + i * 0.015, 0.4 + (i % 2) * 0.03, i % 2 === 0 ? redFolderMat : manilaMat);
    fl.rotation.y = (i - 1.5) * 0.25;
  }
  // 80s VHS tape stack
  const vhsColors = [0x1e252e, 0x236480, 0x992638, 0xb88424];
  for (let i = 0; i < 4; i++) {
    const vhs = b.addBox(0.2, 0.026, 0.115, -2.54, DESK_TOP_Y + 0.013 + i * 0.027, -0.04, new THREE.MeshStandardMaterial({ color: vhsColors[i], roughness: 0.62 }));
    vhs.rotation.y = (i - 1.5) * 0.1;
  }
  // Two miniature 80s action figures near monitor
  for (const [ax, az, col] of [[-2.94, 0.34, 0xa82a2a], [-2.8, 0.36, 0x2a5696]] as Array<[number, number, number]>) {
    const fMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 });
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.05, 0.026), darkMetal);
    legs.position.set(ax, DESK_TOP_Y + 0.025, az);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.075, 0.028), fMat);
    torso.position.set(ax, DESK_TOP_Y + 0.088, az);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe8bc92, roughness: 0.58 }));
    head.position.set(ax, DESK_TOP_Y + 0.142, az);
    b.group.add(legs, torso, head);
  }
  // Grounded Snyder's Pretzels bag (height 0.24 -> center y = 0.895 puts bottom flush at 0.775!)
  const pretzelTex = createSignTexture('psych_pretzel_bag', 128, 192, (c, cw, ch) => {
    c.fillStyle = '#c4741a';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#782e0a';
    c.fillRect(10, 22, cw - 20, 44);
    c.fillStyle = '#fce7b0';
    c.font = 'bold 20px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('PRETZELS', cw / 2, 52);
    c.fillStyle = '#fef3c7';
    c.font = 'bold 14px monospace';
    c.fillText('SHAWN’S', cw / 2, 104);
    c.fillText('STASH', cw / 2, 126);
  });
  const snackBag = b.addBox(0.15, 0.24, 0.08, -3.86, 0.895, 0.42, new THREE.MeshStandardMaterial({ map: pretzelTex, roughness: 0.65 }));
  snackBag.rotation.set(0, 0.42, 0);

  // ★ EASTER EGG #1: SCULPTED 3D GOLDEN PINEAPPLE ON SHAWN'S DESK ★
  const heroPineapple = buildSculptedPineapple();
  heroPineapple.position.set(-2.58, DESK_TOP_Y, 0.34);
  b.group.add(heroPineapple);
  const pineappleBeacon = b.addEggBeacon(-2.58, 1.24, 0.34, 0xe8b931);

  let pineappleSpinBoost = 0;
  b.addInteractable({
    id: 'egg_psych_pineapple',
    label: 'The Hidden Golden Pineapple',
    actionHint: 'Inspect Easter Egg',
    object: heroPineapple,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('chime');
      pineappleSpinBoost = 2.4;
      ic.collectEasterEgg('psych_pineapple', 'The Hidden Golden Pineapple', 'Psych');
      const totalFound = ic.incrementMiniScore('Pineapple Hunt', 1);
      ic.showToast('Pineapple Hunt!', `Pineapples spotted: ${totalFound} — “Are you a fan of delicious flavor?”`, 2.8);
      ic.openInspect({
        id: 'psych_pineapple',
        showTitle: 'PSYCH · PINEAPPLE HUNT',
        title: 'The Hidden Golden Pineapple',
        quote: '“Should I slice this up for the road? Are you a fan of delicious flavor?”',
        description:
          'Ever since Shawn improvised bringing a pineapple to a stakeout in the pilot episode, a hidden pineapple has appeared in nearly every Psych episode.',
        accent: '#facc15',
      });
    },
  });

  // 2. BURTON GUSTER'S METICULOUS DESK (exact x: 1.4, z: 0.2)
  buildDesk(1.4, 0.2, 1.72, 0.84, walnutWood, mutedCream);
  b.group.add(
    b.models.spawnModel('office_chair', { position: [1.4, 0, -0.58], rotationY: -0.06, tint: 0x2f435a, tintOnlyLight: true }),
    // CRITICAL ORIENTATION FIX: screen faces -Z (toward Gus's chair at z = -0.58!)
    b.models.spawnModel('monitor_pc', { position: [1.36, DESK_TOP_Y, 0.16], rotationY: Math.PI }),
    // CRITICAL ORIENTATION FIX: desk lamp rotated Math.PI - 0.45!
    b.models.spawnModel('desk_lamp', { position: [0.84, DESK_TOP_Y, 0.08], rotationY: Math.PI - 0.45, tint: 0x3b6078, tintOnlyLight: true }),
    b.models.spawnModel('coffee_mug', { position: [1.06, DESK_TOP_Y, -0.04], rotationY: 0.15, tint: 0x3b6078, tintOnlyLight: true })
  );

  // Neatly aligned color-coded binders between brass bookends
  const binderCols = [0x1e3a6e, 0x275a3d, 0x1e5c5c, 0x2b4e7c, 0x363e4a];
  for (let i = 0; i < binderCols.length; i++) {
    b.addBox(0.052, 0.28, 0.23, 0.72 + i * 0.058, DESK_TOP_Y + 0.14, 0.36, new THREE.MeshStandardMaterial({ color: binderCols[i], roughness: 0.56 }));
  }
  b.addBox(0.016, 0.2, 0.17, 0.67, DESK_TOP_Y + 0.1, 0.36, brassMat);
  b.addBox(0.016, 0.2, 0.17, 1.03, DESK_TOP_Y + 0.1, 0.36, brassMat);

  // Central Coast Pharmaceuticals Silver Sample Case
  const pharmTex = createSignTexture('psych_pharm_case_v2', 512, 256, (c, cw, ch) => {
    c.fillStyle = '#bcc5cf';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#1e3a6e';
    c.lineWidth = 10;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    c.fillStyle = '#1e3a6e';
    c.font = 'bold 34px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('CENTRAL COAST', cw / 2, 92);
    c.fillText('PHARMACEUTICALS', cw / 2, 136);
    c.fillStyle = '#1e5c5c';
    c.font = 'bold 22px monospace';
    c.fillText('B. GUSTER · MEDICAL SAMPLES', cw / 2, 194);
  });
  const pharmCase = b.addBox(0.4, 0.13, 0.28, 1.9, DESK_TOP_Y + 0.065, 0.36, makeMetalMat(0xbac3ce, 0.32, 0.68));
  const pharmLid = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.24),
    new THREE.MeshStandardMaterial({ map: pharmTex, roughness: 0.42 })
  );
  pharmLid.rotation.x = -Math.PI / 2;
  pharmLid.position.set(1.9, DESK_TOP_Y + 0.132, 0.36);
  const pharmHandle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.036), darkMetal);
  pharmHandle.position.set(1.9, DESK_TOP_Y + 0.065, 0.515);
  b.group.add(pharmLid, pharmHandle);

  // Crisp "BURTON GUSTER" Brass Nameplate facing visitors
  const gusPlateTex = createSignTexture('psych_gus_nameplate_v2', 256, 96, (c, cw, ch) => {
    c.fillStyle = '#1e242c';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#cba34c';
    c.lineWidth = 6;
    c.strokeRect(6, 6, cw - 12, ch - 12);
    c.fillStyle = '#f5dea2';
    c.font = 'bold 24px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('BURTON GUSTER', cw / 2, 42);
    c.fillStyle = '#9aa6b5';
    c.font = '14px monospace';
    c.fillText('SENIOR PARTNER', cw / 2, 72);
  });
  const gusPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.075, 0.045),
    new THREE.MeshStandardMaterial({ map: gusPlateTex, roughness: 0.38 })
  );
  gusPlate.position.set(1.4, DESK_TOP_Y + 0.038, 0.54);
  b.group.add(gusPlate);

  b.addInteractable({
    id: 'psych_pharm_case_prop',
    label: 'Central Coast Pharmaceuticals Case',
    actionHint: 'Inspect',
    object: pharmCase,
    maxDistance: 4.0,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('click');
      ic.showToast('Super Sniffer!', 'Gus keeps 42 FDA-approved sample vials alphabetized — and cracks half their cases with his nose.', 2.8);
    },
  });

  // ★ EASTER EGG #2: BLUEBERRY CAR KEYS ON GUS'S DESK ★
  const keyStandGrp = new THREE.Group();
  keyStandGrp.position.set(2.04, DESK_TOP_Y, -0.02);
  keyStandGrp.rotation.y = -0.35;
  const keyBoardTex = createSignTexture('psych_blueberry_plaque_v2', 256, 192, (c, cw, ch) => {
    c.fillStyle = '#1e3c72';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#5bb8eb';
    c.lineWidth = 10;
    c.strokeRect(10, 10, cw - 20, ch - 20);
    c.fillStyle = '#f2f5f8';
    c.font = 'bold 28px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('THE BLUEBERRY', cw / 2, 60);
    c.fillStyle = '#bce6fc';
    c.font = 'bold 22px monospace';
    c.fillText('2002 ECHO', cw / 2, 96);
    c.fillStyle = '#f5d26a';
    c.font = 'bold 16px Arial, sans-serif';
    c.fillText('COMPANY CAR KEYS', cw / 2, 134);
  });
  const keyRackStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.26, 0.036),
    new THREE.MeshStandardMaterial({
      map: keyBoardTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap: keyBoardTex,
      emissiveIntensity: 0.28,
      roughness: 0.35,
    })
  );
  keyRackStand.position.y = 0.2;
  const keyRackBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.11), walnutWood);
  keyRackBase.position.y = 0.014;
  const keyRackPost = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.1, 0.036), walnutWood);
  keyRackPost.position.y = 0.05;
  const keyHook = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.005, 8, 14, Math.PI * 1.4), brassMat);
  keyHook.position.set(0, 0.145, 0.03);
  keyHook.rotation.x = Math.PI / 2;

  const blueberryKeyPivot = new THREE.Group();
  blueberryKeyPivot.position.set(0, 0.14, 0.042);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 8, 14), chromeMat);
  keyRing.position.y = -0.018;
  const blueFob = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.06, 0.016), makeEmissiveMat(0x2b6cb0, 0.72));
  blueFob.position.set(-0.015, -0.06, 0);
  const keyBlade = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.068, 0.006), brassMat);
  keyBlade.position.set(0.019, -0.065, 0.004);
  keyBlade.rotation.z = 0.22;
  const miniPineCharm = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), makeEmissiveMat(0xeab308, 0.8));
  miniPineCharm.scale.set(0.9, 1.3, 0.9);
  miniPineCharm.position.set(0, -0.085, 0.013);
  blueberryKeyPivot.add(keyRing, blueFob, keyBlade, miniPineCharm);
  keyStandGrp.add(keyRackStand, keyRackBase, keyRackPost, keyHook, blueberryKeyPivot);
  b.group.add(keyStandGrp);
  const blueberryBeacon = b.addEggBeacon(2.04, 1.24, -0.02, 0x38bdf8);

  let keySwingTimer = 0;
  b.addInteractable({
    id: 'egg_psych_blueberry',
    label: 'Keys to The Blueberry (2002 Echo)',
    actionHint: 'Inspect Easter Egg',
    object: keyStandGrp,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('coin');
      keySwingTimer = 2.4;
      ic.collectEasterEgg('psych_blueberry', 'Keys to The Blueberry (2002 Toyota Echo)', 'Psych');
      ic.openInspect({
        id: 'psych_blueberry',
        showTitle: 'PSYCH · COMPANY CAR',
        title: 'Keys to The Blueberry (2002 Toyota Echo)',
        quote: '“You know that’s right. Shawn, if you do another 11-point turn in my Echo, you’re walking back from the pier.”',
        description:
          'Burton Guster’s pride, joy, and Central Coast Pharmaceuticals hatchback — survivor of countless Santa Barbara chases.',
        accent: '#38bdf8',
      });
    },
  });

  // ── WEST BRICK WALL: FILING CABINETS, CORKBOARD, "SPELLINGG BEE" & VINTAGE SODA MACHINE ──
  // Wooden filing cabinet & archive crates under corkboard (x: -7.1, z: -0.05)
  b.addBox(0.56, 0.82, 2.55, -7.1, 0.41, -0.05, walnutWood, { collide: true });
  b.addBox(0.6, 0.04, 2.62, -7.1, 0.83, -0.05, oakFurniture);
  for (let d = 0; d < 4; d++) {
    const cz = -0.98 + d * 0.62;
    b.addBox(0.028, 0.27, 0.56, -6.81, 0.61, cz, oliveSageTrim);
    b.addBox(0.028, 0.27, 0.56, -6.81, 0.25, cz, oliveSageTrim);
    b.addBox(0.036, 0.02, 0.13, -6.79, 0.61, cz, brassMat);
    b.addBox(0.036, 0.02, 0.13, -6.79, 0.25, cz, brassMat);
  }
  // Wooden storage crates sitting beside filing cabinet
  const crateMat = makeWoodMat('oak', 1, 1, 0.78, 0.04);
  b.addBox(0.46, 0.32, 0.42, -7.12, 0.16, -1.78, crateMat, { collide: true });
  b.addBox(0.42, 0.28, 0.38, -7.12, 0.46, -1.78, crateMat);

  // Red-string Case Corkboard mounted on West brick wall
  const caseBoardArt = b.addFramedArt({
    key: 'psych_case_corkboard_v2',
    x: -7.45,
    y: 1.72,
    z: 0.72,
    w: 1.98,
    h: 1.24,
    resW: 1024,
    resH: 640,
    rotationY: Math.PI / 2,
    frameColor: 0x543c29,
    emissive: 0.05,
    draw: (c, cw, ch) => {
      c.fillStyle = '#a87d4f';
      c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 400; i++) {
        c.fillStyle = i % 2 === 0 ? 'rgba(72,40,16,0.18)' : 'rgba(240,210,165,0.12)';
        c.fillRect((i * 73) % cw, (i * 139) % ch, 4, 4);
      }
      c.fillStyle = '#244234';
      c.fillRect(cw / 2 - 210, 22, 420, 56);
      c.fillStyle = '#9fe0b0';
      c.font = 'bold 30px monospace';
      c.textAlign = 'center';
      c.fillText('ACTIVE SBPD CASE BOARD', cw / 2, 58);

      const cards: Array<[number, number, number, number, string, string, string]> = [
        [68, 118, 184, 146, '#f5ecc2', 'MR. YIN / YANG', 'CHECK PIER CLOCK'],
        [312, 134, 198, 152, '#ede9de', 'DESPEREAUX', 'ART THIEF? FRIEND?'],
        [568, 116, 188, 142, '#d5e6d8', 'PINEAPPLE CLUE', 'SLICED FOR ROAD'],
        [790, 140, 174, 154, '#edd5d2', 'LASSITER', 'STERN BUSH ALERT'],
        [130, 354, 196, 148, '#d4e2ea', 'T-REX FOSSIL', 'SANTA BARBARA BAY'],
        [418, 368, 210, 150, '#f3e5aa', 'WAIT FOR IIIIT', 'PSYCHIC VISION #42'],
        [706, 356, 218, 156, '#ede9de', 'SHAWN + GUS', 'SOLVED: 121 CASES'],
      ];
      for (const [x, y, bw, bh, col, title, sub] of cards) {
        c.fillStyle = 'rgba(0,0,0,0.22)';
        c.fillRect(x + 6, y + 6, bw, bh);
        c.fillStyle = col;
        c.fillRect(x, y, bw, bh);
        c.fillStyle = '#1f2329';
        c.font = 'bold 20px Arial, sans-serif';
        c.textAlign = 'center';
        c.fillText(title, x + bw / 2, y + 52);
        c.fillStyle = '#3d4550';
        c.font = '15px monospace';
        c.fillText(sub, x + bw / 2, y + 92);
        c.fillStyle = '#b9c0c8';
        c.fillRect(x + 26, y + 106, bw - 52, 24);
      }

      c.strokeStyle = '#b82525';
      c.lineWidth = 5;
      const links: Array<[number, number, number, number]> = [
        [160, 138, 410, 154],
        [410, 154, 660, 136],
        [660, 136, 876, 160],
        [160, 138, 228, 374],
        [410, 154, 522, 388],
        [660, 136, 522, 388],
        [522, 388, 814, 376],
        [228, 374, 522, 388],
      ];
      for (const [x1, y1, x2, y2] of links) {
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      }
      for (const [x, y, bw] of cards) {
        c.fillStyle = '#c92a2a';
        c.beginPath();
        c.arc(x + bw / 2, y + 16, 9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#f8ebe8';
        c.beginPath();
        c.arc(x + bw / 2 - 2, y + 14, 3, 0, Math.PI * 2);
        c.fill();
      }
    },
  });

  // Psychic Flash emerald glow halo framing case board (hidden until triggered!)
  const psychicAuraMat = makeEmissiveMat(0x22c55e, 0.0);
  psychicAuraMat.transparent = true;
  psychicAuraMat.opacity = 0.0;
  const psychicAura = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.38, 2.12), psychicAuraMat);
  psychicAura.position.set(-7.47, 1.72, 0.72);
  b.group.add(psychicAura);

  // ★ EASTER EGG #3: FRAMED "THE SPELLINGG BEE" NEWSPAPER CLIPPING ON WEST BRICK WALL ★
  const spellingArt = b.addFramedArt({
    key: 'psych_spellingg_bee_v2',
    x: -7.45,
    y: 1.68,
    z: -1.05,
    w: 0.82,
    h: 1.1,
    resW: 512,
    resH: 680,
    rotationY: Math.PI / 2,
    frameColor: 0x26211c,
    emissive: 0.04,
    draw: (c, cw, ch) => {
      c.fillStyle = '#dfd5bc';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#3f362b';
      c.lineWidth = 6;
      c.strokeRect(18, 18, cw - 36, ch - 36);

      c.fillStyle = '#1f1b16';
      c.font = 'bold 28px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('THE SANTA BARBARA CHRONICLE', cw / 2, 66);
      c.fillRect(34, 80, cw - 68, 4);
      c.font = '16px monospace';
      c.fillText('VOL. 89 · SPECIAL EDITION · 25¢', cw / 2, 104);
      c.fillRect(34, 114, cw - 68, 2);

      c.font = '900 54px Georgia, serif';
      c.fillText('THE SPELLINGG', cw / 2, 178);
      c.fillText('BEE SHOCKER!', cw / 2, 236);

      c.fillStyle = '#8a1e1e';
      c.font = 'bold 22px Arial, sans-serif';
      c.fillText('LOCAL PRODIGY B. GUSTER STUNNED', cw / 2, 276);

      c.fillStyle = '#625646';
      c.fillRect(58, 298, cw - 116, 200);
      c.fillStyle = '#b9aa90';
      c.fillRect(66, 306, cw - 132, 184);
      c.fillStyle = '#362d24';
      c.beginPath();
      c.arc(180, 368, 24, 0, Math.PI * 2);
      c.fill();
      c.fillRect(156, 396, 48, 80);
      c.beginPath();
      c.arc(330, 368, 24, 0, Math.PI * 2);
      c.fill();
      c.fillRect(306, 396, 48, 80);
      c.fillStyle = '#d4a020';
      c.fillRect(244, 408, 24, 54);
      c.beginPath();
      c.arc(256, 396, 22, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#292524';
      c.font = '16px Georgia, serif';
      c.textAlign = 'left';
      const lines = [
        'Spellingmaster shock as star contestant',
        'stumbled on “aggrocrag” while best pal',
        'waved frantically from front row.',
        '“Banana. Use it in a sentence? Anna',
        'Banana would like to hear Venus by',
        'Bananarama. Banana.”',
      ];
      lines.forEach((ln, idx) => c.fillText(ln, 52, 532 + idx * 22));
    },
  });
  const spellingBeacon = b.addEggBeacon(-7.18, 1.04, -1.05, 0x22c55e);

  let psychicFlashTimer = 0;
  let deductionIdx = 0;
  const psychicDeductions = [
    'Wait for iiiit... I’m getting a psychic flash! The culprit left pineapple juice on the case file!',
    'Wait for iiiit... the spirits say Gus spelled “aggrocrag” right and the judges were rigged!',
    'Hold everything! My temples are tingling — Despereaux swapped the painting with a replica!',
    'Wait for iiiit... the shoeprint matches Lassiter’s 1998 Santa Barbara softball cleat!',
  ];
  const triggerPsychicFlash = (ic: InteractableContext) => {
    psychicFlashTimer = 2.6;
    ic.playSfx('spark');
    const msg = psychicDeductions[deductionIdx % psychicDeductions.length];
    deductionIdx += 1;
    ic.showToast('PSYCHIC FLASH!', msg, 3.4);
  };
  b.addInteractable({
    id: 'psych_case_board_vision',
    label: 'Case Corkboard · Psychic Flash',
    actionHint: 'Trigger Psychic Flash',
    object: caseBoardArt,
    maxDistance: 5.0,
    onInteract: (ic: InteractableContext) => {
      triggerPsychicFlash(ic);
      ic.collectEasterEgg('psych_spelling', 'Framed "Spellingg Bee" & Case Board', 'Psych');
    },
  });
  b.addInteractable({
    id: 'egg_psych_spelling',
    label: 'Framed "The Spellingg Bee" Clipping',
    actionHint: 'Inspect Easter Egg',
    object: spellingArt,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      triggerPsychicFlash(ic);
      ic.collectEasterEgg('psych_spelling', 'Framed "Spellingg Bee" & Case Board', 'Psych');
      ic.openInspect({
        id: 'psych_spelling',
        showTitle: 'PSYCH · SEASON 1 CLASSIC',
        title: 'Framed “The Spellingg Bee” Newspaper Clipping',
        quote: '“Spell ‘banana.’ ... Anna Banana would like to hear Venus by Bananarama. Banana.”',
        description:
          'Mounted on the West brick wall beside Shawn & Gus’s red-string case board: the unforgettable 1989 newspaper clipping complete with the double-G typo.',
        accent: '#22c55e',
      });
    },
  });

  // Retro Red-and-Cream Vintage Soda Vending Machine tucked neatly against West brick wall!
  const vendGrp = new THREE.Group();
  vendGrp.position.set(-7.1, 0, 3.15); // back at -7.49, flush against brick wall!
  const vendRed = new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.34, metalness: 0.14 });
  const vendCream = new THREE.MeshStandardMaterial({ color: 0xe6dcc5, roughness: 0.44, metalness: 0.08 });
  const vendBody = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.88, 0.94), vendRed);
  vendBody.position.y = 0.94;
  vendBody.castShadow = true;
  vendBody.receiveShadow = true;
  const vendCreamBand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.18, 0.84), vendCream);
  vendCreamBand.position.set(0.36, 0.72, 0);
  // Warm backlit header sign
  const vendHeaderTex = createSignTexture('psych_soda_header', 384, 160, (c, cw, ch) => {
    c.fillStyle = '#8e1e1e';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#e6dcc5';
    c.lineWidth = 10;
    c.strokeRect(10, 10, cw - 20, ch - 20);
    c.fillStyle = '#f5e9ce';
    c.font = 'italic bold 48px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('Ice Cold', cw / 2, 66);
    c.fillStyle = '#fde68a';
    c.font = 'bold 34px Arial, sans-serif';
    c.fillText('SODA · 50¢', cw / 2, 118);
  });
  const vendHeader = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.34),
    new THREE.MeshStandardMaterial({
      map: vendHeaderTex,
      emissive: new THREE.Color(0xffe0a8),
      emissiveMap: vendHeaderTex,
      emissiveIntensity: 0.42,
      roughness: 0.25,
    })
  );
  vendHeader.rotation.y = Math.PI / 2;
  vendHeader.position.set(0.376, 1.62, 0);
  // Bottle window alcove + colorful vintage glass bottles + dispenser chute + chrome coin box
  const vendSlot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.46), darkMetal);
  vendSlot.position.set(0.382, 1.06, -0.14);
  const bottleColors = [0xd97706, 0x22c55e, 0xdc2626, 0x0ea5e9];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const btl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.028, 0.14, 10),
        new THREE.MeshStandardMaterial({ color: bottleColors[(row + col) % bottleColors.length], roughness: 0.24 })
      );
      btl.position.set(0.39, 0.94 + row * 0.19, -0.29 + col * 0.1);
      vendGrp.add(btl);
    }
  }
  const vendGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.42), glassMat);
  vendGlass.rotation.y = Math.PI / 2;
  vendGlass.position.set(0.408, 1.06, -0.14);
  const coinPanel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.22), chromeMat);
  coinPanel.position.set(0.386, 1.06, 0.26);
  const pickupDoor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.56), darkMetal);
  pickupDoor.position.set(0.388, 0.36, -0.06);
  vendGrp.add(vendBody, vendCreamBand, vendHeader, vendSlot, vendGlass, coinPanel, pickupDoor);
  b.group.add(vendGrp);
  b.addCollider(-7.5, -6.68, 2.66, 3.64, 0, 1.92);

  b.addInteractable({
    id: 'psych_soda_machine',
    label: 'Vintage Red-and-Cream Soda Machine',
    actionHint: 'Buy Soda (50¢)',
    object: vendBody,
    maxDistance: 4.2,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('coin');
      ic.showToast('CLUNK! Ice Cold Soda', 'You grabbed a chilled Pineapple Crush — Gus says you owe him fifty cents.', 2.6);
    },
  });

  // Wooden filing cabinet beside the soda machine
  b.addBox(0.54, 1.06, 0.62, -7.12, 0.53, 4.18, walnutWood, { collide: true });
  for (const py of [0.22, 0.54, 0.86]) {
    b.addBox(0.03, 0.24, 0.54, -6.84, py, 4.18, oliveSageTrim);
    b.addBox(0.04, 0.02, 0.14, -6.82, py, 4.18, brassMat);
  }

  // Vintage California Skateboard Deck mounted cleanly on West brick wall above vending machine!
  const deckTex = createSignTexture('psych_skate_deck', 128, 384, (c, cw, ch) => {
    c.fillStyle = '#c49764';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#2d5a4b';
    c.fillRect(0, ch * 0.26, cw, ch * 0.2);
    c.fillStyle = '#d99e26';
    c.fillRect(0, ch * 0.46, cw, ch * 0.12);
    c.fillStyle = '#f2ead6';
    c.font = 'bold 28px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('SB', cw / 2, ch * 0.39);
  });
  const skateDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.22, 0.78),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.48 })
  );
  skateDeck.position.set(-7.44, 2.38, 3.15);
  b.group.add(skateDeck);
  for (const dz of [-0.24, 0.24]) {
    const truck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.14), chromeMat);
    truck.position.set(-7.4, 2.38, 3.15 + dz);
    b.group.add(truck);
    for (const dy of [-0.075, 0.075]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.035, 10), new THREE.MeshStandardMaterial({ color: 0xd99e26, roughness: 0.45 }));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(-7.36, 2.38 + dy, 3.15 + dz);
      b.group.add(wheel);
    }
  }

  // Small tasteful SBPD Honorary Consultant Certificate on West wall above crates
  b.addFramedArt({
    key: 'psych_sbpd_cert',
    x: -7.45,
    y: 1.56,
    z: -1.9,
    w: 0.56,
    h: 0.42,
    rotationY: Math.PI / 2,
    frameColor: 0x543c29,
    emissive: 0.02,
    draw: (c, cw, ch) => {
      c.fillStyle = '#e8dfd0';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#b89138';
      c.lineWidth = 10;
      c.strokeRect(14, 14, cw - 28, ch - 28);
      c.fillStyle = '#1f2937';
      c.font = 'bold 26px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('SBPD CONSULTANT', cw / 2, 118);
      c.font = '18px Georgia, serif';
      c.fillText('HONORARY CERTIFICATE', cw / 2, 168);
      c.fillStyle = '#2d5a4b';
      c.font = 'bold 24px monospace';
      c.fillText('SHAWN & GUS', cw / 2, 232);
    },
  });

  // ── ZONE 3: COZY BACK HANGOUT / CLUBHOUSE CORNER (x: -7.4..2.8, z: -6.8..-2.6) ──
  const loungeRug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.9),
    new THREE.MeshStandardMaterial({
      map: getRugTexture('psych_lounge_v2', '#26463b', '#e5b84b', '#3f7688'),
      roughness: 0.94,
    })
  );
  loungeRug.rotation.x = -Math.PI / 2;
  loungeRug.position.set(-2.8, 0.014, -4.85);
  loungeRug.receiveShadow = true;
  b.group.add(loungeRug);

  // Worn leather tufted_sofa flush near North wall (back z = -6.32 - 0.46 = -6.78, inner wall -6.89)
  b.group.add(
    b.models.spawnModel('tufted_sofa', {
      position: [-2.8, 0, -6.32],
      rotationY: 0,
      tint: 0x8e5630,
      tintOnlyLight: true,
      scale: 1.0,
    })
  );
  b.addCollider(-3.92, -1.68, -6.8, -5.84, 0, 0.88);

  // Vintage teal armchair angled toward coffee table
  b.group.add(
    b.models.spawnModel('armchair', {
      position: [-0.82, 0, -4.95],
      rotationY: -Math.PI * 0.62,
      tint: 0x2f6a6f,
      tintOnlyLight: true,
      scale: 0.98,
    })
  );
  b.addCollider(-1.28, -0.36, -5.4, -4.5, 0, 0.9);

  // Warm amber floor lamp & potted plants framing clubhouse
  b.group.add(
    b.models.spawnModel('floor_lamp', { position: [-4.65, 0, -6.35], scale: 1.04 }),
    b.models.spawnModel('potted_plant', { position: [-7.05, 0, -6.4], scale: 1.18 }),
    b.models.spawnModel('potted_plant', { position: [2.45, 0, -6.35], scale: 1.12 })
  );

  // Oak Coffee Table (x: -2.8, z: -4.72)
  const clubTable = new THREE.Group();
  clubTable.position.set(-2.8, 0, -4.72);
  const ctTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.78), oakFurniture);
  ctTop.position.y = 0.415; // top face exact 0.44
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  const ctShelf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.028, 0.6), walnutWood);
  ctShelf.position.y = 0.16;
  clubTable.add(ctTop, ctShelf);
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.31, 0.31]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.41, 0.052), walnutWood);
      leg.position.set(lx, 0.205, lz);
      leg.castShadow = true;
      clubTable.add(leg);
    }
  }
  b.group.add(clubTable);
  b.addCollider(-3.55, -2.05, -5.14, -4.3, 0, 0.48);

  // Clue board game on coffee table
  const boardTex = createSignTexture('psych_clue_v2', 256, 256, (c, cw, ch) => {
    c.fillStyle = '#e8d49c';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#244234';
    c.lineWidth = 10;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    const rooms: Array<[number, number, number, number, string]> = [
      [18, 18, 70, 66, '#d99898'],
      [168, 18, 70, 66, '#92b4d6'],
      [18, 172, 70, 66, '#92c49e'],
      [168, 172, 70, 66, '#bfa4d6'],
    ];
    for (const [rx, ry, rw, rh, col] of rooms) {
      c.fillStyle = col;
      c.fillRect(rx, ry, rw, rh);
    }
    c.fillStyle = '#1e293b';
    c.font = 'bold 28px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('CLUE', cw / 2, cw / 2 + 8);
  });
  const gameBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.015, 0.42),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.64 })
  );
  gameBoard.position.set(-3.16, 0.448, -4.72);
  gameBoard.rotation.y = 0.1;
  b.group.add(gameBoard);
  for (const [px, pz, pcol] of [
    [-3.24, -4.64, 0xc9352b],
    [-3.08, -4.78, 0x22a854],
    [-3.12, -4.62, 0x2f6bb0],
  ] as Array<[number, number, number]>) {
    const pawn = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.042, 8), new THREE.MeshStandardMaterial({ color: pcol, roughness: 0.4 }));
    pawn.position.set(px, 0.476, pz);
    b.group.add(pawn);
  }

  // ★ EASTER EGG #4: QUATRO QUESOS DOS FRITOS TAKEOUT BOX ★
  const takeoutGrp = new THREE.Group();
  takeoutGrp.position.set(-2.42, 0.44, -4.64);
  takeoutGrp.rotation.y = -0.24;
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.085, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8e0cf, roughness: 0.72 }));
  boxBase.position.y = 0.0425;
  boxBase.castShadow = true;
  const lidTex = createSignTexture('psych_quatro_quesos_v2', 256, 192, (c, cw, ch) => {
    c.fillStyle = '#efe7d2';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#a82a24';
    c.lineWidth = 10;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#991b1b';
    c.font = 'bold 26px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('QUATRO QUESOS', cw / 2, 62);
    c.fillText('DOS FRITOS', cw / 2, 96);
    c.fillStyle = '#24593a';
    c.font = 'bold 17px monospace';
    c.fillText('+ JAPADOG STAND', cw / 2, 134);
    c.fillStyle = '#6b3b18';
    c.font = 'italic 15px Arial, sans-serif';
    c.fillText('DO NOT TRAVEL WELL!', cw / 2, 164);
  });
  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.014, 0.2), new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.6 }));
  boxLid.position.set(0, 0.15, -0.13);
  boxLid.rotation.x = -1.15;
  const fryMat = new THREE.MeshStandardMaterial({ color: 0xd98a18, roughness: 0.48 });
  for (let i = 0; i < 6; i++) {
    const nug = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), fryMat);
    nug.scale.set(1.25, 0.85, 1.0);
    nug.position.set(-0.07 + (i % 3) * 0.07, 0.092 + (i % 2) * 0.01, -0.035 + Math.floor(i / 3) * 0.07);
    takeoutGrp.add(nug);
  }
  for (const [sx, sz, scol] of [[0.18, 0.05, 0x2f6c8a], [0.22, -0.06, 0x3b6e4c]] as Array<[number, number, number]>) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.13, 12), new THREE.MeshStandardMaterial({ color: scol, roughness: 0.48 }));
    cup.position.set(sx, 0.065, sz);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.075, 6), ceramicCream);
    straw.position.set(sx, 0.15, sz);
    straw.rotation.z = 0.18;
    takeoutGrp.add(cup, straw);
  }
  takeoutGrp.add(boxBase, boxLid);
  b.group.add(takeoutGrp);
  const clubhouseBeacon = b.addEggBeacon(-2.42, 0.84, -4.64, 0x38bdf8);

  b.addInteractable({
    id: 'egg_psych_clubhouse',
    label: 'Quatro Quesos Dos Fritos & Clubhouse',
    actionHint: 'Inspect Easter Egg',
    object: takeoutGrp,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('chime');
      ic.collectEasterEgg('psych_clubhouse', 'Retro 80s Clubhouse & Quatro Quesos Dos Fritos', 'Psych');
      ic.openInspect({
        id: 'psych_clubhouse',
        showTitle: 'PSYCH · BACK HANGOUT LOUNGE',
        title: 'Quatro Quesos Dos Fritos & Cozy Clubhouse',
        quote: '“They don’t travel well, Shawn! That’s why we eat them right here in front of Tears for Fears.”',
        description:
          'Half Santa Barbara detective office, half 1980s hangout: Clue board game, retro wood-console CRT TV, and legendary twice-fried four-cheese potatoes.',
        accent: '#38bdf8',
      });
    },
  });

  // Retro Wooden TV Stand & Glowing CRT TV (West clubhouse wall x: -7.14, z: -4.85)
  b.addBox(0.58, 0.68, 1.62, -7.14, 0.34, -4.85, walnutWood, { collide: true });
  b.addBox(0.62, 0.04, 1.68, -7.14, 0.695, -4.85, oakFurniture);
  const retroTvBody = b.addBox(0.46, 0.5, 0.66, -7.12, 0.965, -4.85, darkWalnutTrim, { collide: true });
  // Rabbit-ear antennas on CRT TV
  for (const ang of [-0.42, 0.42]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.34, 6), chromeMat);
    ant.position.set(-7.14, 1.36, -4.85 + ang * 0.16);
    ant.rotation.x = ang;
    b.group.add(ant);
  }
  const retroScreens: THREE.CanvasTexture[] = [
    createSignTexture('psych_crt_8bit_v2', 512, 384, (c, cw, ch) => {
      c.fillStyle = '#061c16';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = 'rgba(34,197,94,0.1)';
      for (let y = 0; y < ch; y += 8) c.fillRect(0, y, cw, 3);
      c.strokeStyle = '#22c55e';
      c.lineWidth = 8;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.fillStyle = '#4ade80';
      c.font = 'bold 50px monospace';
      c.textAlign = 'center';
      c.fillText('PSYCH 8-BIT', cw / 2, 122);
      c.fillStyle = '#5bb8eb';
      c.font = 'bold 26px monospace';
      c.fillText('PRESS START · 2 PLAYERS', cw / 2, 186);
      c.fillStyle = '#f2cc5a';
      c.font = 'bold 24px monospace';
      c.fillText('HI-SCORE: SHAWN 80500', cw / 2, 250);
      c.fillStyle = '#86efac';
      c.fillText('STAGE 1: STEARNS WHARF', cw / 2, 304);
    }),
    createSignTexture('psych_crt_outrun_v2', 512, 384, (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.55, '#4c1d95');
      g.addColorStop(1, '#0891b2');
      c.fillStyle = g;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f5c742';
      c.beginPath();
      c.arc(cw / 2, 165, 68, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#22d3ee';
      c.lineWidth = 3;
      for (let y = 210; y < ch; y += 22) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(cw, y);
        c.stroke();
      }
      c.fillStyle = '#f2f5f8';
      c.font = 'bold 36px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('BLUEBERRY TURBO 86', cw / 2, 74);
    }),
    createSignTexture('psych_crt_trivia_v2', 512, 384, (c, cw, ch) => {
      c.fillStyle = '#07241a';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f2cc5a';
      c.font = 'bold 42px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('80s TRIVIA QUIZ', cw / 2, 100);
      c.fillStyle = '#e5ece8';
      c.font = '24px monospace';
      c.fillText('Q: WHO PLAYED ICEMAN', cw / 2, 178);
      c.fillText('IN TOP GUN (1986)?', cw / 2, 218);
      c.fillStyle = '#4ade80';
      c.font = 'bold 28px monospace';
      c.fillText('> A: VAL KILMER <', cw / 2, 292);
    }),
  ];

  let retroChan = 0;
  const retroScreenMat = new THREE.MeshStandardMaterial({
    map: retroScreens[0],
    emissive: new THREE.Color(0x6ee7b7),
    emissiveMap: retroScreens[0],
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });
  const retroScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.39), retroScreenMat);
  retroScreenMesh.position.set(-6.885, 0.97, -4.85);
  retroScreenMesh.rotation.y = Math.PI / 2;
  b.group.add(retroScreenMesh);

  // Retro console + Bonus Mini-Pineapple #2
  b.addBox(0.24, 0.075, 0.3, -7.12, 0.752, -4.28, new THREE.MeshStandardMaterial({ color: 0xbcbcc2, roughness: 0.5 }));
  const bonusPineClub = buildSculptedPineapple();
  bonusPineClub.scale.setScalar(0.72);
  bonusPineClub.position.set(-7.12, 0.715, -5.42);
  b.group.add(bonusPineClub);

  b.addInteractable({
    id: 'psych_retro_tv',
    label: 'Retro Wood-Console CRT TV',
    actionHint: 'Change Channel',
    object: retroTvBody,
    maxDistance: 5.0,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('click');
      retroChan = (retroChan + 1) % retroScreens.length;
      retroScreenMat.map = retroScreens[retroChan];
      retroScreenMat.emissiveMap = retroScreens[retroChan];
      retroScreenMat.needsUpdate = true;
      ic.showToast(
        '80s Clubhouse TV',
        retroChan === 0 ? 'Channel 1: Psych 8-Bit Detective' : retroChan === 1 ? 'Channel 2: Blueberry Turbo 86' : 'Channel 3: 80s Val Kilmer Trivia',
        2.0
      );
    },
  });
  b.addInteractable({
    id: 'psych_bonus_pine_club',
    label: 'Hidden Clubhouse Mini-Pineapple',
    actionHint: 'Spot Pineapple',
    object: bonusPineClub,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('chime');
      const count = ic.incrementMiniScore('Pineapple Hunt', 1);
      ic.showToast('Bonus Pineapple Spotted!', `Pineapple Hunt score: ${count} — “You hear about Pluto? That’s messed up.”`, 2.6);
    },
  });

  // Tastefully Scaled Posters on North Sandy-Plaster Clubhouse Wall (z = -6.865)
  b.addFramedArt({
    key: 'psych_poster_tff_v2',
    x: -4.5,
    y: 1.9,
    z: -6.865,
    w: 0.72,
    h: 0.96,
    resW: 512,
    resH: 680,
    frameColor: 0x3b2c1e,
    emissive: 0.04,
    draw: (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, ch);
      g.addColorStop(0, '#121c2c');
      g.addColorStop(0.55, '#1e3a52');
      g.addColorStop(1, '#1e6e6a');
      c.fillStyle = g;
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#5bb8eb';
      c.lineWidth = 14;
      c.strokeRect(20, 20, cw - 40, ch - 40);
      c.fillStyle = '#cf3e58';
      c.beginPath();
      c.arc(cw / 2, ch * 0.48, 128, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#121c2c';
      for (let sy = ch * 0.46; sy < ch * 0.7; sy += 22) c.fillRect(cw * 0.18, sy, cw * 0.64, 9);
      c.fillStyle = '#f2dfa0';
      c.font = 'bold 58px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('TEARS FOR', cw / 2, 128);
      c.fillText('FEARS', cw / 2, 194);
      c.fillStyle = '#dcebf5';
      c.font = 'bold 26px monospace';
      c.fillText('BIG CHAIR TOUR · 1985', cw / 2, ch * 0.84);
    },
  });

  b.addFramedArt({
    key: 'psych_poster_val_v2',
    x: -2.8,
    y: 1.94,
    z: -6.865,
    w: 0.68,
    h: 0.88,
    resW: 512,
    resH: 640,
    frameColor: 0x543c29,
    emissive: 0.04,
    draw: (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, '#7c1f1f');
      g.addColorStop(0.58, '#c25420');
      g.addColorStop(1, '#dba432');
      c.fillStyle = g;
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#efe2c2';
      c.lineWidth = 14;
      c.strokeRect(18, 18, cw - 36, ch - 36);
      c.fillStyle = '#111824';
      c.beginPath();
      c.ellipse(cw * 0.34, ch * 0.48, 68, 48, 0.1, 0, Math.PI * 2);
      c.ellipse(cw * 0.66, ch * 0.48, 68, 48, -0.1, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ebd062';
      c.lineWidth = 8;
      c.stroke();
      c.fillStyle = '#f5eee0';
      c.font = '900 54px "Arial Black", sans-serif';
      c.textAlign = 'center';
      c.fillText('VAL KILMER', cw / 2, 118);
      c.fillStyle = '#f7e18f';
      c.font = 'bold 40px Arial, sans-serif';
      c.fillText('FAN CLUB', cw / 2, 174);
      c.fillStyle = '#1f232b';
      c.font = 'bold 22px monospace';
      c.fillText('SANTA BARBARA #1', cw / 2, ch * 0.84);
    },
  });

  b.addFramedArt({
    key: 'psych_poster_trivia_v2',
    x: -1.1,
    y: 1.9,
    z: -6.865,
    w: 0.72,
    h: 0.96,
    resW: 512,
    resH: 680,
    frameColor: 0x3b2c1e,
    emissive: 0.04,
    draw: (c, cw, ch) => {
      c.fillStyle = '#1e2040';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#d4a632';
      c.lineWidth = 14;
      c.strokeRect(20, 20, cw - 40, ch - 40);
      c.strokeStyle = '#48aec4';
      c.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(40, 230 + i * 24);
        c.lineTo(cw - 40, 230 + i * 24);
        c.stroke();
      }
      c.fillStyle = '#d9a82e';
      c.beginPath();
      c.arc(cw / 2, ch * 0.5, 80, 0, Math.PI);
      c.fill();
      c.fillRect(cw / 2 - 20, ch * 0.5 + 74, 40, 52);
      c.fillRect(cw / 2 - 64, ch * 0.5 + 120, 128, 24);
      c.fillStyle = '#7ed99b';
      c.font = '900 66px "Arial Black", sans-serif';
      c.textAlign = 'center';
      c.fillText('80s', cw / 2, 114);
      c.fillStyle = '#edeae1';
      c.font = 'bold 46px Arial, sans-serif';
      c.fillText('TRIVIA', cw / 2, 178);
      c.fillStyle = '#f2dfa0';
      c.font = 'bold 26px monospace';
      c.fillText('SPENCER & GUSTER', cw / 2, ch * 0.84);
    },
  });

  // Modest brass-and-forest Agency Seal plaque above boombox credenza
  b.addFramedArt({
    key: 'psych_agency_crest_v2',
    x: 1.15,
    y: 1.9,
    z: -6.865,
    w: 1.08,
    h: 0.58,
    resW: 640,
    resH: 344,
    frameColor: 0x543c29,
    emissive: 0.08,
    draw: (c, cw, ch) => {
      c.fillStyle = '#1e382b';
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#cba34c';
      c.lineWidth = 10;
      c.strokeRect(16, 16, cw - 32, ch - 32);
      c.fillStyle = '#5ee08b';
      c.font = 'italic 900 108px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('Psych', cw / 2, 152);
      c.fillStyle = '#ebd498';
      c.font = 'bold 26px Arial, sans-serif';
      c.fillText('DETECTIVE AGENCY · EST. 2006', cw / 2, 232);
      c.fillStyle = '#cbd5d0';
      c.font = '18px monospace';
      c.fillText('SANTA BARBARA, CALIFORNIA', cw / 2, 276);
    },
  });

  // Retro 80s Boombox & Credenza (x: 1.15, z: -6.46)
  b.addBox(1.4, 0.74, 0.48, 1.15, 0.37, -6.46, walnutWood, { collide: true });
  b.addBox(1.46, 0.04, 0.52, 1.15, 0.76, -6.46, oakFurniture);
  const boomboxGrp = new THREE.Group();
  boomboxGrp.position.set(1.15, 0.91, -6.46);
  const bbBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.16), darkMetal);
  bbBody.castShadow = true;
  const bbHandle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.028, 0.028), chromeMat);
  bbHandle.position.y = 0.165;
  for (const sx of [-0.17, 0.17]) {
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 16), chromeMat);
    spk.rotation.x = Math.PI / 2;
    spk.position.set(sx, -0.01, 0.084);
    boomboxGrp.add(spk);
  }
  const bbDeck = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.02), makeEmissiveMat(0x22c55e, 0.65));
  bbDeck.position.set(0, -0.02, 0.084);
  boomboxGrp.add(bbBody, bbHandle, bbDeck);
  b.group.add(boomboxGrp);

  b.addInteractable({
    id: 'psych_boombox',
    label: '80s Boombox · Theme Cassette',
    actionHint: 'Play Tape',
    object: bbBody,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('vinyl');
      ic.showToast('Now Playing — The Friendly Indians', '“I know, you know, that I’m not telling the truth... Embrace the deception!”', 3.0);
    },
  });

  // ── ZONE 4A: SMALL WOOD-CABINET KITCHENETTE (x: 3.3..7.49, z: -1.8..2.6) ──
  // Flush mint-green retro_fridge (dims 0.76W x 0.72D x 1.78H -> back flush at East wall x = 7.49!)
  b.group.add(
    b.models.spawnModel('retro_fridge', {
      position: [7.13, 0, -1.35],
      rotationY: -Math.PI / 2,
      tint: 0xc2e2c8,
      tintOnlyLight: true,
      scale: 1.0,
    })
  );
  b.addCollider(6.74, 7.51, -1.75, -0.95, 0, 1.82);

  // Warm wood-grain kitchenette lower cabinets & butcher-block counter (top exact y = 0.90!)
  const COUNTER_TOP = 0.9;
  b.addBox(0.68, 0.86, 3.1, 7.15, 0.43, 0.8, walnutWood, { collide: true });
  b.addBox(0.72, 0.04, 3.14, 7.13, COUNTER_TOP - 0.02, 0.8, oakFurniture);
  // Cabinet door trims & brass pulls facing West
  for (let i = 0; i < 4; i++) {
    const cz = -0.35 + i * 0.76;
    b.addBox(0.025, 0.68, 0.66, 6.8, 0.44, cz, darkWalnutTrim, { castShadow: false });
    b.addBox(0.03, 0.02, 0.12, 6.78, 0.68, cz, brassMat);
  }
  // Muted sage-cream subway tile backsplash
  b.addBox(0.035, 0.72, 3.12, 7.47, 1.26, 0.8, kitchenBacksplash, { castShadow: false });
  // Warm open wood wall shelves with iron brackets (NO blinding white boxes!)
  for (const sy of [1.62, 2.04]) {
    b.addBox(0.28, 0.035, 2.6, 7.35, sy, 0.82, oakFurniture);
    for (const bz of [-0.15, 0.82, 1.78]) {
      b.addBox(0.24, 0.14, 0.025, 7.36, sy - 0.085, bz, darkMetal);
    }
  }
  // Ceramic bowls & spice jars on open shelves
  for (let i = 0; i < 3; i++) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.065, 0.065, 14), ceramicCream);
    bowl.position.set(7.32, 1.67 + i * 0.03, 0.1 + i * 0.02);
    b.group.add(bowl);
  }
  const jarColors = [0x9e3a28, 0x3b6e4c, 0xc9932e, 0x4b6e87];
  for (let i = 0; i < 4; i++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.12, 10), new THREE.MeshStandardMaterial({ color: jarColors[i], roughness: 0.45 }));
    jar.position.set(7.33, 2.118, 0.52 + i * 0.16);
    b.group.add(jar);
  }
  // Stainless sink & chrome gooseneck faucet
  b.addBox(0.48, 0.028, 0.62, 7.12, COUNTER_TOP + 0.014, -0.25, chromeMat);
  const faucetPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.25, 10), chromeMat);
  faucetPole.position.set(7.38, COUNTER_TOP + 0.13, -0.25);
  const faucetArm = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.16, 10), chromeMat);
  faucetArm.rotation.z = Math.PI / 2;
  faucetArm.position.set(7.3, COUNTER_TOP + 0.25, -0.25);
  b.group.add(faucetPole, faucetArm);

  // Pineapple Slicer & Cutting Board + Bonus Mini-Pineapple #3
  const cuttingBoard = b.addBox(0.3, 0.022, 0.4, 7.08, COUNTER_TOP + 0.011, 0.35, oakFurniture);
  const bonusPineKitchen = buildSculptedPineapple();
  bonusPineKitchen.scale.setScalar(0.74);
  bonusPineKitchen.position.set(7.08, COUNTER_TOP + 0.022, 0.27);
  b.group.add(bonusPineKitchen);
  const slicerRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 16), chromeMat);
  slicerRing.rotation.x = Math.PI / 2;
  slicerRing.position.set(7.1, COUNTER_TOP + 0.03, 0.48);
  const slicerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.15, 8), chromeMat);
  slicerStem.position.set(7.1, COUNTER_TOP + 0.105, 0.48);
  const slicerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.13), oliveSageTrim);
  slicerHandle.position.set(7.1, COUNTER_TOP + 0.185, 0.48);
  b.group.add(slicerRing, slicerStem, slicerHandle);

  // Smoothie Blender (base grounded cleanly at COUNTER_TOP)
  const blenderGrp = new THREE.Group();
  blenderGrp.position.set(7.08, COUNTER_TOP, 0.88);
  const blBase = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.106, 0.13, 16), new THREE.MeshStandardMaterial({ color: 0x8db89d, roughness: 0.38 }));
  blBase.position.y = 0.065;
  const blPitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.26, 16), glassMat);
  blPitcher.position.y = 0.26;
  const smoothieLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.076, 0.062, 0.17, 16),
    new THREE.MeshStandardMaterial({ color: 0xe8b428, roughness: 0.32 })
  );
  smoothieLiquid.position.y = 0.215;
  const blLid = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.022, 16), darkMetal);
  blLid.position.y = 0.4;
  blenderGrp.add(blBase, blPitcher, smoothieLiquid, blLid);
  b.group.add(blenderGrp);

  let blenderSpinTimer = 0;
  b.addInteractable({
    id: 'psych_pineapple_blender',
    label: 'Pineapple Slicer & Smoothie Blender',
    actionHint: 'Blend Smoothie',
    object: blenderGrp,
    maxDistance: 4.2,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('pour');
      blenderSpinTimer = 2.2;
      const count = ic.incrementMiniScore('Pineapple Hunt', 1);
      ic.showToast('Pineapple Smoothie Blended!', `Pineapple Hunt score: ${count} — “Delicious flavor in 30 seconds flat!”`, 2.6);
    },
  });
  b.addInteractable({
    id: 'psych_kitchen_pineapple',
    label: 'Kitchenette Counter Pineapple',
    actionHint: 'Slice for the Road',
    object: cuttingBoard,
    maxDistance: 4.0,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('chime');
      const count = ic.incrementMiniScore('Pineapple Hunt', 1);
      ic.showToast('Sliced for the Road!', `Pineapple Hunt score: ${count} — Classic Psych kitchen snack.`, 2.4);
    },
  });

  // Shawn's Easy-Bake Oven nod
  const easyBakeGrp = new THREE.Group();
  easyBakeGrp.position.set(7.1, COUNTER_TOP, 1.44);
  const ebBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.38), new THREE.MeshStandardMaterial({ color: 0x3b7fa8, roughness: 0.42 }));
  ebBody.position.y = 0.11;
  ebBody.castShadow = true;
  const ebTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.036, 0.34), new THREE.MeshStandardMaterial({ color: 0x805a9c, roughness: 0.46 }));
  ebTop.position.y = 0.238;
  const ebWindow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.16), makeEmissiveMat(0xffbe55, 1.15));
  ebWindow.position.set(-0.135, 0.11, 0);
  const ebDial = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12), ceramicCream);
  ebDial.rotation.z = Math.PI / 2;
  ebDial.position.set(-0.14, 0.145, 0.125);
  easyBakeGrp.add(ebBody, ebTop, ebWindow, ebDial);
  b.group.add(easyBakeGrp);

  b.addInteractable({
    id: 'psych_easy_bake',
    label: "Shawn's Easy-Bake Oven",
    actionHint: 'Inspect',
    object: ebBody,
    maxDistance: 4.0,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('chime');
      ic.openInspect({
        id: 'psych_easy_bake_card',
        showTitle: 'PSYCH · OFFICE KITCHENETTE',
        title: "Shawn's Easy-Bake Oven",
        quote: '“Gus, why buy a real oven when a single 100-watt bulb makes a perfectly bite-sized cinnamon brownie?”',
        description: 'One of Shawn’s finest questionable office-budget purchases beside the pineapple slicer.',
        accent: '#38bdf8',
      });
    },
  });

  // Coffee Station — coffee carafe cleanly grounded at exact y = COUNTER_TOP + 0.08!
  b.addBox(0.22, 0.34, 0.22, 7.18, COUNTER_TOP + 0.17, 2.04, darkMetal);
  const carafe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.08, 0.16, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.26 })
  );
  carafe.position.set(7.06, COUNTER_TOP + 0.08, 2.04); // exact flush on countertop!
  b.group.add(carafe);
  b.group.add(
    b.models.spawnModel('coffee_mug', { position: [7.0, COUNTER_TOP, 1.82], rotationY: 0.3, tint: 0x2d6b47, tintOnlyLight: true }),
    b.models.spawnModel('coffee_mug', { position: [7.04, COUNTER_TOP, 2.24], rotationY: -0.5, tint: 0xd4a438, tintOnlyLight: true })
  );

  // Small Wood Breakfast Peninsula Bar & 2 Barstools
  b.addBox(0.58, 0.96, 1.82, 5.05, 0.48, 0.95, walnutWood, { collide: true });
  b.addBox(0.54, 0.78, 1.68, 4.77, 0.46, 0.95, oliveSageTrim, { castShadow: false });
  b.addBox(0.74, 0.045, 1.94, 4.97, 0.9825, 0.95, oakFurniture);
  for (const bz of [0.45, 1.45]) {
    b.group.add(
      b.models.spawnModel('barstool', {
        position: [4.44, 0, bz],
        rotationY: Math.PI / 2,
        tint: 0x3b5346,
        tintOnlyLight: true,
      })
    );
    b.addCollider(4.2, 4.68, bz - 0.22, bz + 0.22, 0, 0.78);
  }

  // ── ZONE 4B: BACK STORAGE CLOSET (x: 3.3..7.49, z: -6.89..-2.1) ──
  // Packed bookshelves on north wall (x: 3.38..5.12) & west wall north corner
  b.addBookshelf(4.25, 0, -6.7, 0, 1.72, 2.18, 0.34, 0x543c29);
  b.addCollider(3.38, 5.12, -6.89, -6.5, 0, 2.2);
  b.addBookshelf(3.49, 0, -5.68, Math.PI / 2, 1.38, 2.12, 0.34, 0x543c29);
  b.addCollider(3.31, 3.68, -6.38, -4.98, 0, 2.15);

  // Stacked banker archive boxes + glowing emergency crystal ball
  const boxCardboard = new THREE.MeshStandardMaterial({ color: 0xab895d, roughness: 0.88 });
  b.addBox(0.42, 0.32, 0.48, 4.86, 0.16, -5.75, boxCardboard, { collide: true });
  b.addBox(0.4, 0.3, 0.46, 4.86, 0.47, -5.75, boxCardboard);
  b.addBox(0.42, 0.32, 0.48, 4.86, 0.16, -5.2, boxCardboard, { collide: true });

  const crystalBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.055, 14), brassMat);
  crystalBase.position.set(4.86, 0.648, -5.75);
  const crystalOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 18, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fe0be,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 0.38,
      roughness: 0.1,
      metalness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.82,
    })
  );
  crystalOrb.position.set(4.86, 0.77, -5.75);
  b.group.add(crystalBase, crystalOrb);

  // Glowing Polar Bear Floor Tape Outline gag right in the Storage Closet vestibule!
  const polarBearTex = createSignTexture('psych_polar_bear_tape_v2', 512, 512, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.strokeStyle = '#efe9d8';
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = '#7cf0a8';
    c.shadowBlur = 12;
    c.beginPath();
    c.moveTo(256, 70);
    c.quadraticCurveTo(295, 70, 304, 108);
    c.arc(312, 114, 14, -Math.PI * 0.7, Math.PI * 0.4);
    c.lineTo(398, 178);
    c.quadraticCurveTo(426, 204, 392, 232);
    c.lineTo(334, 218);
    c.quadraticCurveTo(354, 305, 338, 355);
    c.lineTo(394, 424);
    c.quadraticCurveTo(374, 456, 330, 444);
    c.lineTo(286, 386);
    c.lineTo(226, 386);
    c.lineTo(182, 444);
    c.quadraticCurveTo(138, 456, 118, 424);
    c.lineTo(174, 355);
    c.quadraticCurveTo(158, 305, 178, 218);
    c.lineTo(120, 232);
    c.quadraticCurveTo(86, 204, 114, 178);
    c.lineTo(200, 114);
    c.arc(200, 114, 14, Math.PI * 0.6, Math.PI * 1.7);
    c.quadraticCurveTo(217, 70, 256, 70);
    c.closePath();
    c.stroke();

    c.shadowBlur = 8;
    c.fillStyle = '#f2d04e';
    c.font = 'bold 28px monospace';
    c.textAlign = 'center';
    c.fillText('POLAR BEAR', cw / 2, 276);
    c.font = 'bold 20px monospace';
    c.fillText('DO NOT DISTURB', cw / 2, 310);
  });
  const polarBearOutline = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshStandardMaterial({
      map: polarBearTex,
      emissive: new THREE.Color(0x6ee7a8),
      emissiveMap: polarBearTex,
      emissiveIntensity: 0.35,
      transparent: true,
      roughness: 0.78,
      depthWrite: false,
    })
  );
  polarBearOutline.rotation.x = -Math.PI / 2;
  polarBearOutline.position.set(5.4, 0.018, -3.26);
  b.group.add(polarBearOutline);

  for (const [ex, ez] of [[4.76, -2.78], [6.08, -3.65], [5.85, -2.62]] as Array<[number, number]>) {
    const marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.1, 4),
      new THREE.MeshStandardMaterial({ color: 0xe6b822, roughness: 0.48 })
    );
    marker.position.set(ex, 0.055, ez);
    b.group.add(marker);
  }

  b.addInteractable({
    id: 'psych_polar_bear_tape',
    label: 'Polar Bear Floor Tape Outline',
    actionHint: 'Inspect Evidence',
    object: polarBearOutline,
    maxDistance: 4.5,
    onInteract: (ic: InteractableContext) => {
      ic.playSfx('click');
      ic.openInspect({
        id: 'psych_polar_bear_card',
        showTitle: 'PSYCH · BACK STORAGE CLOSET',
        title: 'Polar Bear Crime-Scene Tape Outline',
        quote: '“Gus, if a polar bear ever wanders off the pier into our closet, we need to know its exact footprint!”',
        description: 'Masking-tape outline of a full-sized polar bear complete with miniature SBPD evidence cones.',
        accent: '#facc15',
      });
    },
  });

  // ── ZONE 4C: PRIVATE BATHROOM (x: 5.3..7.49, z: -6.89..-4.4) ──
  // Flush toilet_vanity against East wall (dims 0.48W x 0.72D x 0.80H -> back tank exact at x = 7.49!)
  b.group.add(
    b.models.spawnModel('toilet_vanity', {
      position: [7.13, 0, -6.12],
      rotationY: -Math.PI / 2,
    })
  );
  b.addCollider(6.76, 7.51, -6.42, -5.82, 0, 0.85);

  // Warm wood bathroom vanity sink & framed mirror on North wall
  b.addBox(0.86, 0.82, 0.5, 6.12, 0.41, -6.64, walnutWood, { collide: true });
  b.addBox(0.9, 0.045, 0.54, 6.12, 0.842, -6.64, ceramicCream);
  const sinkBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 18), makeMetalMat(0xadb5bd, 0.25, 0.85));
  sinkBasin.position.set(6.12, 0.865, -6.62);
  b.addBox(0.76, 0.88, 0.04, 6.12, 1.5, -6.87, darkWalnutTrim);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.78),
    makeMetalMat(0x9fb2bf, 0.12, 0.92)
  );
  mirrorGlass.position.set(6.12, 1.5, -6.846);
  b.group.add(sinkBasin, mirrorGlass);

  // Real chrome towel bar + folded plush sage towel draped OVER the rod on East wall!
  const towelBarGrp = new THREE.Group();
  towelBarGrp.position.set(INNER_E, 1.38, -5.18);
  for (const dz of [-0.24, 0.24]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.022, 12), chromeMat);
    flange.rotation.z = Math.PI / 2;
    flange.position.set(-0.011, 0, dz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 10), chromeMat);
    stem.rotation.z = Math.PI / 2;
    stem.position.set(-0.048, 0, dz);
    towelBarGrp.add(flange, stem);
  }
  const towelRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 12), chromeMat);
  towelRod.rotation.x = Math.PI / 2;
  towelRod.position.set(-0.085, 0, 0);
  const towelMat = makeFabricMat(0x3b5346, 0x8ea898, 0.92);
  // Top curved wrap hugging the chrome bar cleanly
  const towelWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 14), towelMat);
  towelWrap.rotation.x = Math.PI / 2;
  towelWrap.position.set(-0.085, 0.008, 0);
  // Front & back hanging towel drape sheets
  const towelFront = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.44, 0.34), towelMat);
  towelFront.position.set(-0.1, -0.22, 0);
  const towelBack = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.34), towelMat);
  towelBack.position.set(-0.068, -0.2, 0);
  towelBarGrp.add(towelRod, towelWrap, towelFront, towelBack);
  b.group.add(towelBarGrp);

  // Small TP holder beside toilet (with empty brown cardboard roll gag!)
  const tpBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), chromeMat);
  tpBar.rotation.x = Math.PI / 2;
  tpBar.position.set(INNER_E - 0.06, 0.68, -5.65);
  const tpTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10), boxCardboard);
  tpTube.rotation.x = Math.PI / 2;
  tpTube.position.set(INNER_E - 0.06, 0.68, -5.65);
  b.group.add(tpBar, tpTube);

  b.addFramedArt({
    key: 'psych_bath_note_v2',
    x: 5.44,
    y: 1.56,
    z: -5.65,
    w: 0.54,
    h: 0.38,
    rotationY: Math.PI / 2,
    frameColor: 0x543c29,
    emissive: 0.02,
    draw: (c, cw, ch) => {
      c.fillStyle = '#ede4c6';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1e293b';
      c.font = 'bold 28px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('SHAWN:', cw / 2, 110);
      c.font = '24px Arial, sans-serif';
      c.fillText('REPLACE THE ROLL.', cw / 2, 172);
      c.fillStyle = '#2d5a4b';
      c.font = 'bold 22px monospace';
      c.fillText('— GUS (SENIOR PARTNER)', cw / 2, 245);
    },
  });

  // ── BALANCED, WARM, NON-WASHED-OUT LIGHTING SYSTEM ──
  const hemi = new THREE.HemisphereLight(0xf3e8d2, 0x6f553c, 0.78);
  b.group.add(hemi);

  const key = new THREE.DirectionalLight(0xffe6bd, 1.25);
  key.position.set(2.8, 7.6, 12.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -9.5;
  key.shadow.camera.right = 9.5;
  key.shadow.camera.top = 8.5;
  key.shadow.camera.bottom = -8.5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  b.group.add(key);

  // Subtle RectAreaLights (1.2–1.6 range, zero blowout!)
  const frontGlassLeft = b.addRectLight(-2.2, 1.65, 5.95, 5.2, 2.1, 0xffe9c7, 1.5, [-2.2, 0.7, -1.0]);
  const frontGlassRight = b.addRectLight(3.2, 1.65, 5.95, 4.8, 2.1, 0xffe9c7, 1.3, [2.6, 0.7, -0.8]);
  const eastWindowLight = b.addRectLight(7.25, 1.65, 4.7, 2.0, 1.8, 0xffe3b8, 1.2, [3.0, 0.8, 4.4]);
  const kitchenOverhead = b.addRectLight(5.6, 3.05, 0.5, 2.6, 2.2, 0xffe8c2, 1.2, [5.6, 0, 0.5]);

  // 8 Gentle Warm Practical PointLights (2.5–4.0 range in Day!)
  const lightNeonSign = b.addPointLight(-1.75, 1.98, 5.75, 0x22c55e, 2.5, 8);
  const lightShawnDesk = b.addPointLight(-3.55, 1.48, 0.12, 0xffd28c, 3.2, 9);
  const lightGusDesk = b.addPointLight(1.15, 1.48, 0.12, 0xffe3b5, 3.0, 9);
  const lightClubhouse = b.addPointLight(-2.8, 2.42, -4.85, 0xffcb82, 3.4, 10);
  const lightWestBoard = b.addPointLight(-6.35, 1.95, 0.0, 0xffdfb0, 2.8, 8);
  const lightKitchen = b.addPointLight(5.8, 2.62, 0.65, 0xffe7c2, 3.8, 10);
  const lightStorage = b.addPointLight(4.85, 2.62, -3.95, 0xffd89e, 3.4, 9);
  const lightBathroom = b.addPointLight(6.45, 2.62, -5.65, 0xfff0d6, 3.6, 8);

  // Subtle volumetric coastal sunbeams + dust motes
  b.addVolumetricShaft(-1.8, 1.65, 4.1, 4.4, 4.8, -Math.PI * 0.34, 0.03, 0.04, 0xffe3ad, 0.038);
  b.addVolumetricShaft(3.2, 1.65, 4.1, 3.8, 4.6, -Math.PI * 0.34, -0.04, -0.03, 0xffe3ad, 0.034);
  b.addDustMotes(-1.0, 1.55, 1.2, 9.6, 2.3, 7.6, 90, 0xffdfab);

  // ── ZONES (most specific first) ──
  b.addZone('Private Bathroom', 5.3, 7.6, -7.0, -4.4);
  b.addZone('Back Storage Closet', 3.2, 7.6, -7.0, -2.0);
  b.addZone('Wood-Cabinet Kitchenette', 3.2, 7.6, -2.0, 2.8);
  b.addZone('Cozy Back Clubhouse', -7.6, 3.2, -7.0, -2.5);
  b.addZone('Boardwalk Storefront', -7.6, 7.6, 2.8, 6.5);
  b.addZone('Main Detective Bullpen', -7.6, 3.2, -2.5, 2.8);

  // ── TOUR KEYFRAMES ──
  b.tourKeyframes.push(
    { position: { x: 0, y: 1.6, z: 5.4 }, lookAt: { x: -0.9, y: 1.25, z: -1.8 }, duration: 4.8, label: 'Psych — Cozy Santa Barbara Storefront' },
    { position: { x: -1.3, y: 1.5, z: 2.0 }, lookAt: { x: -3.2, y: 0.95, z: 0.2 }, duration: 4.4, label: "Shawn's Desk & Golden Pineapple" },
    { position: { x: -0.4, y: 1.5, z: 2.0 }, lookAt: { x: 1.4, y: 0.95, z: 0.2 }, duration: 4.2, label: "Gus's Desk & Blueberry Car Keys" },
    { position: { x: -4.4, y: 1.6, z: 0.2 }, lookAt: { x: -7.45, y: 1.65, z: -0.1 }, duration: 4.2, label: 'West Brick Case Board & Spellingg Bee' },
    { position: { x: -0.4, y: 1.6, z: -2.5 }, lookAt: { x: -3.1, y: 1.2, z: -5.8 }, duration: 4.6, label: 'Cozy Back Clubhouse & CRT TV' },
    { position: { x: 4.0, y: 1.55, z: 3.0 }, lookAt: { x: 6.9, y: 1.15, z: 0.6 }, duration: 4.4, label: 'Wood-Cabinet Kitchenette & Mint Fridge' },
    { position: { x: -1.4, y: 1.62, z: 2.6 }, lookAt: { x: -1.75, y: 1.98, z: 6.4 }, duration: 4.4, label: 'Glowing Neon Psych Sign & Stearns Wharf' }
  );

  // ── MOOD CONTROLLER ('day' | 'golden' | 'night') ──
  let baseNeonIntensity = 1.85;
  let baseWestBoardIntensity = 2.8;

  const applyMood = (mood: LightingMood) => {
    const pano = getSantaBarbaraPanorama(mood);
    panoMat.map = pano;
    panoMat.emissiveMap = pano;
    panoMat.emissiveIntensity = mood === 'day' ? 0.52 : mood === 'golden' ? 0.78 : 0.88;
    panoMat.needsUpdate = true;

    if (mood === 'day') {
      hemi.color.setHex(0xf3e8d2);
      hemi.groundColor.setHex(0x6f553c);
      hemi.intensity = 0.78;
      key.color.setHex(0xffe6bd);
      key.intensity = 1.25;
      frontGlassLeft.color.setHex(0xffe9c7);
      frontGlassLeft.intensity = 1.5;
      frontGlassRight.color.setHex(0xffe9c7);
      frontGlassRight.intensity = 1.3;
      eastWindowLight.color.setHex(0xffe3b8);
      eastWindowLight.intensity = 1.2;
      kitchenOverhead.color.setHex(0xffe8c2);
      kitchenOverhead.intensity = 1.2;

      lightNeonSign.intensity = 2.5;
      lightShawnDesk.intensity = 3.2;
      lightGusDesk.intensity = 3.0;
      lightClubhouse.intensity = 3.4;
      baseWestBoardIntensity = 2.8;
      lightWestBoard.intensity = baseWestBoardIntensity;
      lightKitchen.intensity = 3.8;
      lightStorage.intensity = 3.4;
      lightBathroom.intensity = 3.6;

      baseNeonIntensity = 1.85;
      neonTubeMat.emissiveIntensity = 2.0;
      for (const bm of boardwalkLampMats) bm.emissiveIntensity = 0.45;
      for (const s of b.windowShafts) {
        const m = s.material as THREE.MeshBasicMaterial;
        m.color.setHex(0xffe3ad);
        m.opacity = 0.038;
      }
    } else if (mood === 'golden') {
      hemi.color.setHex(0xffd094);
      hemi.groundColor.setHex(0x5c422c);
      hemi.intensity = 0.68;
      key.color.setHex(0xffa954);
      key.intensity = 1.55;
      frontGlassLeft.color.setHex(0xffbe70);
      frontGlassLeft.intensity = 1.6;
      frontGlassRight.color.setHex(0xffb668);
      frontGlassRight.intensity = 1.4;
      eastWindowLight.color.setHex(0xffb668);
      eastWindowLight.intensity = 1.3;
      kitchenOverhead.color.setHex(0xffdba8);
      kitchenOverhead.intensity = 1.2;

      lightNeonSign.intensity = 4.2;
      lightShawnDesk.intensity = 4.8;
      lightGusDesk.intensity = 4.5;
      lightClubhouse.intensity = 5.2;
      baseWestBoardIntensity = 3.8;
      lightWestBoard.intensity = baseWestBoardIntensity;
      lightKitchen.intensity = 5.0;
      lightStorage.intensity = 4.2;
      lightBathroom.intensity = 4.2;

      baseNeonIntensity = 2.3;
      neonTubeMat.emissiveIntensity = 2.45;
      for (const bm of boardwalkLampMats) bm.emissiveIntensity = 1.9;
      for (const s of b.windowShafts) {
        const m = s.material as THREE.MeshBasicMaterial;
        m.color.setHex(0xffb860);
        m.opacity = 0.075;
      }
    } else {
      hemi.color.setHex(0x4f6d99);
      hemi.groundColor.setHex(0x282f2b);
      hemi.intensity = 0.48;
      key.color.setHex(0x7098dc);
      key.intensity = 0.62;
      frontGlassLeft.color.setHex(0x366c7a);
      frontGlassLeft.intensity = 1.1;
      frontGlassRight.color.setHex(0x355c8a);
      frontGlassRight.intensity = 1.0;
      eastWindowLight.color.setHex(0x3d5e94);
      eastWindowLight.intensity = 0.9;
      kitchenOverhead.color.setHex(0xffe0b0);
      kitchenOverhead.intensity = 1.4;

      lightNeonSign.intensity = 7.2;
      lightShawnDesk.intensity = 6.4;
      lightGusDesk.intensity = 6.0;
      lightClubhouse.intensity = 6.8;
      baseWestBoardIntensity = 5.0;
      lightWestBoard.intensity = baseWestBoardIntensity;
      lightKitchen.intensity = 6.0;
      lightStorage.intensity = 5.0;
      lightBathroom.intensity = 4.8;

      baseNeonIntensity = 2.8;
      neonTubeMat.emissiveIntensity = 3.1;
      for (const bm of boardwalkLampMats) bm.emissiveIntensity = 2.6;
      for (const s of b.windowShafts) {
        const m = s.material as THREE.MeshBasicMaterial;
        m.color.setHex(0x4cc98a);
        m.opacity = 0.015;
      }
    }
  };
  applyMood(ctx.initialMood);

  return {
    id: 'psych',
    title: 'Psych — Santa Barbara Detective Agency',
    showBadge: 'PSYCH · SANTA BARBARA BOARDWALK',
    accent: '#22c55e',
    group: b.group,
    colliders: b.colliders,
    platforms: b.platforms,
    stairs: b.stairs,
    zones: b.zones,
    interactables: b.interactables,
    doors: b.doors,
    tourKeyframes: b.tourKeyframes,
    mapBounds: { minX: -8.0, maxX: 8.0, minZ: -7.4, maxZ: 7.0 },
    mapWalls: b.mapWalls,
    colorGrade: {
      exposure: 0.94,
      saturation: 1.08,
      contrast: 1.05,
      tint: [1.01, 1.0, 0.97],
      vignette: 0.2,
      bloomStrength: 0.14,
      bloomThreshold: 1.45,
    },
    fogColor: { day: 0xc8d9df, golden: 0xdca873, night: 0x0d171c },
    fogDensity: 0.0048,
    backgroundColor: { day: 0x5daee8, golden: 0xd88d4e, night: 0x07111e },
    envIntensity: { day: 0.62, golden: 0.56, night: 0.42 },
    applyMood,
    update(dt, elapsed, mood) {
      b.updateCommon(dt, elapsed);

      for (let i = 0; i < ceilingFans.length; i++) {
        ceilingFans[i].rotation.y += dt * (1.2 + i * 0.22);
      }

      for (let i = 0; i < outdoorPalms.length; i++) {
        outdoorPalms[i].rotation.z = Math.sin(elapsed * 0.9 + i * 1.4) * 0.028;
      }

      pineappleBeacon.position.y = 1.24 + Math.sin(elapsed * 2.5) * 0.036;
      pineappleBeacon.rotation.y = elapsed * 1.5;
      blueberryBeacon.position.y = 1.24 + Math.sin(elapsed * 2.3 + 1.1) * 0.036;
      blueberryBeacon.rotation.y = elapsed * 1.4;
      spellingBeacon.position.y = 1.04 + Math.sin(elapsed * 2.2 + 2.2) * 0.036;
      spellingBeacon.rotation.y = elapsed * 1.3;
      clubhouseBeacon.position.y = 0.84 + Math.sin(elapsed * 2.4 + 3.3) * 0.036;
      clubhouseBeacon.rotation.y = elapsed * 1.45;

      if (pineappleSpinBoost > 0) {
        pineappleSpinBoost = Math.max(0, pineappleSpinBoost - dt);
        heroPineapple.rotation.y += dt * (2.5 + pineappleSpinBoost * 3.0);
      } else {
        heroPineapple.rotation.y += dt * 0.35;
      }

      if (keySwingTimer > 0) {
        keySwingTimer = Math.max(0, keySwingTimer - dt);
        blueberryKeyPivot.rotation.z = Math.sin(elapsed * 18) * 0.34 * (keySwingTimer / 2.4);
      } else {
        blueberryKeyPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.025;
      }

      const buzzFlicker = neonBuzzMode
        ? (Math.sin(elapsed * 28) > -0.7 ? 0.5 : -0.6) + Math.sin(elapsed * 7) * 0.3
        : Math.sin(elapsed * 3.0) * 0.1;
      neonFaceMat.emissiveIntensity = Math.max(1.2, baseNeonIntensity + buzzFlicker);
      const neonLightBase = mood === 'night' ? 7.2 : mood === 'golden' ? 4.2 : 2.5;
      lightNeonSign.intensity = Math.max(1.4, neonLightBase + buzzFlicker * 1.6);

      if (psychicFlashTimer > 0) {
        psychicFlashTimer = Math.max(0, psychicFlashTimer - dt);
        const pulse = Math.sin((psychicFlashTimer / 2.6) * Math.PI);
        const shimmer = 0.72 + Math.sin(elapsed * 22) * 0.28;
        lightWestBoard.color.setHex(0x22c55e);
        lightWestBoard.intensity = baseWestBoardIntensity + pulse * 10.5 * shimmer;
        psychicAuraMat.emissiveIntensity = pulse * 3.0 * shimmer;
        psychicAuraMat.opacity = pulse * 0.5;
      } else {
        lightWestBoard.color.setHex(0xffdfb0);
        lightWestBoard.intensity = baseWestBoardIntensity;
        psychicAuraMat.emissiveIntensity = 0;
        psychicAuraMat.opacity = 0;
      }

      retroScreenMat.emissiveIntensity = (mood === 'night' ? 0.96 : 0.72) + Math.sin(elapsed * 6.5) * 0.04;

      if (blenderSpinTimer > 0) {
        blenderSpinTimer = Math.max(0, blenderSpinTimer - dt);
        smoothieLiquid.rotation.y += dt * 18;
        smoothieLiquid.position.y = 0.215 + Math.sin(elapsed * 30) * 0.014;
      } else {
        smoothieLiquid.position.y = 0.215;
      }
    },
  };
}
