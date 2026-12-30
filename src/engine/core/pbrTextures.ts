import * as THREE from 'three';

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
}

const textureCache = new Map<string, THREE.Texture>();
const pbrCache = new Map<string, PBRMapSet>();

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureTexture<T extends THREE.Texture>(
  tex: T,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): T {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.4): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const l = sample(x - 1, y);
      const bl = sample(x - 1, y + 1);
      const t = sample(x, y - 1);
      const b = sample(x, y + 1);
      const tr = sample(x + 1, y - 1);
      const r = sample(x + 1, y);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const nx = -dX * strength;
      const ny = dY * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const normalTex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.anisotropy = 8;
  normalTex.colorSpace = THREE.NoColorSpace;
  normalTex.needsUpdate = true;
  return normalTex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function cloneRepeatSet(base: PBRMapSet, repeatX: number, repeatY: number): PBRMapSet {
  const map = base.map.clone();
  map.repeat.set(repeatX, repeatY);
  map.needsUpdate = true;

  const normalMap = base.normalMap.clone();
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.needsUpdate = true;

  const roughnessMap = base.roughnessMap.clone();
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

function getOrBuildPBR(key: string, rx: number, ry: number, builder: () => PBRMapSet): PBRMapSet {
  let base = pbrCache.get(key);
  if (!base) {
    base = builder();
    pbrCache.set(key, base);
  }
  if (rx === 1 && ry === 1) return base;
  return cloneRepeatSet(base, rx, ry);
}

export function getFineWoodPBR(
  style: 'oak' | 'walnut' | 'herringbone' | 'dark',
  rx = 1,
  ry = 1
): PBRMapSet {
  return getOrBuildPBR(`finewood_${style}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(style === 'oak' ? 511 : style === 'walnut' ? 522 : style === 'herringbone' ? 533 : 544);
    const baseColors: Record<typeof style, string> = {
      oak: '#ab7f55',
      walnut: '#63432e',
      herringbone: '#7a5235',
      dark: '#35251c',
    };
    ctx.fillStyle = baseColors[style];
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = style === 'dark' ? '#9a9a9a' : '#b2b2b2';
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 64; i++) {
      const y = rand() * size;
      const dark = rand() > 0.35;
      ctx.strokeStyle = dark ? 'rgba(28,14,6,0.12)' : 'rgba(255,232,200,0.06)';
      ctx.lineWidth = 0.8 + rand() * 2.0;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + (rand() - 0.5) * 6, size * 0.7, y + (rand() - 0.5) * 6, size, y);
      ctx.stroke();
      hctx.strokeStyle = dark ? 'rgba(115,115,115,0.2)' : 'rgba(142,142,142,0.16)';
      hctx.beginPath();
      hctx.moveTo(0, y);
      hctx.lineTo(size, y);
      hctx.stroke();
    }
    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 0.38),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Wide-plank oak / walnut hardwood flooring */
export function getWoodFloorPBR(
  style: 'oak' | 'walnut' | 'herringbone' | 'dark',
  rx = 3,
  ry = 3
): PBRMapSet {
  return getOrBuildPBR(`woodfloor_${style}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(style === 'oak' ? 101 : style === 'walnut' ? 202 : style === 'herringbone' ? 303 : 404);
    const palettes: Record<typeof style, string[]> = {
      oak: ['#b28458', '#a7794e', '#ba8d62', '#9e7248'],
      walnut: ['#694731', '#5d3e2a', '#734f37', '#533725'],
      herringbone: ['#885a38', '#784d2e', '#93643f', '#6b4328'],
      dark: ['#3d2a1f', '#463024', '#352319', '#4f3728'],
    };
    const pal = palettes[style];
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#9c9c9c';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#a8a8a8';
    rctx.fillRect(0, 0, size, size);
    if (style === 'herringbone') {
      const pw = 32;
      const pl = 64;
      for (let row = -2; row < size / pw + 4; row++) {
        for (let col = -2; col < size / pw + 4; col++) {
          const isHoriz = (row + col) % 2 === 0;
          const x = col * pw;
          const y = row * pw;
          const w = isHoriz ? pl : pw;
          const h = isHoriz ? pw : pl;
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = 'rgba(20,10,4,0.12)';
          ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
          const hv = 148 + Math.floor(rand() * 14);
          hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
          hctx.fillRect(x + 1, y + 1, w - 2, h - 2);
          const rv = 115 + Math.floor(rand() * 26);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        }
      }
    } else {
      const planks = 6;
      const ph = size / planks;
      for (let i = 0; i < planks; i++) {
        const split = Math.floor(rand() * size);
        for (const [sx, ex] of [[0, split], [split, size]]) {
          const w = ex - sx;
          if (w < 8) continue;
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(sx, i * ph, w, ph);
          const hv = 145 + Math.floor(rand() * 14);
          hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
          hctx.fillRect(sx, i * ph + 1, w, ph - 2);
          const rv = style === 'dark' ? 112 + Math.floor(rand() * 24) : 128 + Math.floor(rand() * 26);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(sx, i * ph + 1, w, ph - 2);
          for (let g = 0; g < 8; g++) {
            const gy = i * ph + 2 + rand() * (ph - 4);
            ctx.strokeStyle = rand() > 0.4 ? 'rgba(28,14,6,0.08)' : 'rgba(255,228,185,0.04)';
            ctx.lineWidth = 0.8 + rand() * 1.0;
            ctx.beginPath();
            ctx.moveTo(sx, gy);
            ctx.lineTo(ex, gy + (rand() - 0.5) * 2);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(20,10,4,0.12)';
          ctx.fillRect(sx, i * ph, w, 1);
          ctx.fillRect(sx, i * ph, 1, ph);
        }
      }
    }
    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 0.52),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Weathered red/brown exposed loft & brownstone brick */
export function getBrickPBR(style: 'red' | 'warm' | 'dark' = 'red', rx = 3, ry = 2): PBRMapSet {
  return getOrBuildPBR(`brick_${style}`, rx, ry, () => {
    const size = 512;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(style === 'red' ? 77 : style === 'warm' ? 88 : 99);

    ctx.fillStyle = style === 'dark' ? '#3d3834' : '#9c9286';
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#383838';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#e0e0e0';
    rctx.fillRect(0, 0, size, size);

    const rows = 16;
    const cols = 6;
    const bh = size / rows;
    const bw = size / cols;
    const pal =
      style === 'red'
        ? ['#913f32', '#7e3328', '#a34c3a', '#6e2e25', '#8a4534']
        : style === 'warm'
          ? ['#a95941', '#954935', '#bd6d4f', '#8a4332']
          : ['#56413b', '#493530', '#674b42', '#3f2e2a'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + offset;
        const y = r * bh;
        ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);

        const hv = 185 + Math.floor(rand() * 55);
        hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hctx.fillRect(x + 3.5, y + 3.5, bw - 7, bh - 7);

        const rv = 185 + Math.floor(rand() * 50);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);

        // Speckle weathering
        for (let s = 0; s < 16; s++) {
          ctx.fillStyle = rand() > 0.5 ? 'rgba(20,10,8,0.16)' : 'rgba(230,200,175,0.09)';
          ctx.fillRect(x + 4 + rand() * (bw - 8), y + 4 + rand() * (bh - 8), 2 + rand() * 5, 2 + rand() * 3);
        }
      }
    }

    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 3.8),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Painted plaster / drywall with micro-stipple normal */
export function getPlasterPBR(hex: string, rx = 2, ry = 2): PBRMapSet {
  return getOrBuildPBR(`plaster_${hex}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(hex.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 17));

    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.018)';
      ctx.fillRect(x, y, 2, 2);
      const hv = 124 + Math.floor(rand() * 8);
      hctx.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
      hctx.fillRect(x, y, 2, 2);
    }
    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 0.22),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Office / Precinct carpet tiles */
export function getCarpetPBR(hexBase: string, hexAlt: string, rx = 6, ry = 6): PBRMapSet {
  return getOrBuildPBR(`carpet_${hexBase}_${hexAlt}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(551);

    ctx.fillStyle = hexBase;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = hexAlt;
    ctx.fillRect(0, 0, size / 2, size / 2);
    ctx.fillRect(size / 2, size / 2, size / 2, size / 2);

    hctx.fillStyle = '#888888';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#e8e8e8';
    rctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const n = rand();
        if (n > 0.65) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x, y, 2, 2);
        } else if (n < 0.3) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(x, y, 2, 2);
        }
        const hv = 100 + Math.floor(n * 80);
        hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hctx.fillRect(x, y, 2, 2);
      }
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.stroke();

    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 1.5),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Marble / polished luxury stone (Barney's Fortress, lobbies, bathrooms) */
export function getMarblePBR(dark = true, rx = 3, ry = 3): PBRMapSet {
  return getOrBuildPBR(`marble_${dark ? 'dark' : 'light'}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(dark ? 812 : 819);

    ctx.fillStyle = dark ? '#1a1e26' : '#e6e2da';
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#c8c8c8';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = dark ? '#2c2c2c' : '#404040';
    rctx.fillRect(0, 0, size, size);

    // Subtle tile grid
    const cells = 2;
    const step = size / cells;
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(90,85,78,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= cells; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();

      hctx.strokeStyle = '#606060';
      hctx.beginPath();
      hctx.moveTo(i * step, 0);
      hctx.lineTo(i * step, size);
      hctx.moveTo(0, i * step);
      hctx.lineTo(size, i * step);
      hctx.stroke();
    }

    // Organic veining
    for (let v = 0; v < 22; v++) {
      ctx.strokeStyle = dark
        ? rand() > 0.35 ? 'rgba(210,220,235,0.13)' : 'rgba(222,184,110,0.10)'
        : 'rgba(110,104,95,0.16)';
      ctx.lineWidth = 0.8 + rand() * 3.2;
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += (rand() - 0.25) * 90;
        y += (rand() - 0.5) * 70;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 1.0),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Raw industrial concrete (Loft 4D, B99 Jail, columns) */
export function getConcretePBR(dark = false, rx = 3, ry = 3): PBRMapSet {
  return getOrBuildPBR(`concrete_${dark ? 'dark' : 'light'}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(dark ? 661 : 662);

    ctx.fillStyle = dark ? '#585c62' : '#96989b';
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#d0d0d0';
    rctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 800; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const s = 1 + rand() * 3.5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.026)';
      ctx.fillRect(x, y, s, s);
      const hv = 118 + Math.floor(rand() * 20);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x, y, 2, 2);
    }
    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 0.55),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Subway / ceramic kitchen & bathroom tile */
export function getTilePBR(hex: string, grout = '#d4d0c7', rx = 4, ry = 3): PBRMapSet {
  return getOrBuildPBR(`tile_${hex}_${grout}`, rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);

    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#383838';
    hctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#d0d0d0';
    rctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const tw = size / cols;
    const th = size / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (tw * 0.5);
      for (let col = -1; col <= cols; col++) {
        ctx.fillStyle = hex;
        ctx.fillRect(col * tw + off + 2, r * th + 2, tw - 4, th - 4);
        hctx.fillStyle = '#dadada';
        hctx.fillRect(col * tw + off + 2.5, r * th + 2.5, tw - 5, th - 5);
        rctx.fillStyle = '#3c3c3c';
        rctx.fillRect(col * tw + off + 2, r * th + 2, tw - 4, th - 4);
      }
    }

    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 2.5),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** Acoustic office ceiling tile grid */
export function getCeilingTilePBR(rx = 6, ry = 6): PBRMapSet {
  return getOrBuildPBR('ceiling_grid', rx, ry, () => {
    const size = 256;
    const [c, ctx] = makeCanvas(size, size);
    const [hc, hctx] = makeCanvas(size, size);
    const [rc, rctx] = makeCanvas(size, size);
    const rand = mulberry32(991);

    ctx.fillStyle = '#9ea1a5';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#e7e5df';
    ctx.fillRect(4, 4, size - 8, size - 8);
    hctx.fillStyle = '#606060';
    hctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#c8c8c8';
    hctx.fillRect(5, 5, size - 10, size - 10);
    rctx.fillStyle = '#d8d8d8';
    rctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = 'rgba(110,106,100,0.22)';
      ctx.fillRect(8 + rand() * (size - 16), 8 + rand() * (size - 16), 2, 2);
    }

    return {
      map: configureTexture(new THREE.CanvasTexture(c), 1, 1, true),
      normalMap: heightCanvasToNormal(hc, 1.4),
      roughnessMap: configureTexture(new THREE.CanvasTexture(rc), 1, 1, false),
    };
  });
}

/** High-resolution custom signage, poster, or whiteboard canvas texture */
export function createSignTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const existing = textureCache.get(key) as THREE.CanvasTexture | undefined;
  if (existing) return existing;
  const [c, ctx] = makeCanvas(width, height);
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** Generates a panoramic city skyline backdrop tailored to day / golden / night */
export function getSkylineTexture(city: 'nyc' | 'la' | 'scranton' | 'pasadena', mood: 'day' | 'golden' | 'night'): THREE.CanvasTexture {
  const key = `skyline_${city}_${mood}`;
  return createSignTexture(key, 1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (mood === 'day') {
      grad.addColorStop(0, city === 'la' ? '#4a98e6' : '#589be0');
      grad.addColorStop(0.55, city === 'la' ? '#a6d2f8' : '#b7d7f4');
      grad.addColorStop(1, city === 'la' ? '#f3e7d2' : '#dde6ee');
    } else if (mood === 'golden') {
      grad.addColorStop(0, '#2a3763');
      grad.addColorStop(0.38, '#b85c4f');
      grad.addColorStop(0.72, '#f59e42');
      grad.addColorStop(1, '#ffe29f');
    } else {
      grad.addColorStop(0, '#070b18');
      grad.addColorStop(0.55, '#121d38');
      grad.addColorStop(1, '#263354');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const rand = mulberry32(city.length * 113 + (mood === 'night' ? 7 : 3));

    if (mood === 'night') {
      for (let s = 0; s < 140; s++) {
        ctx.fillStyle = `rgba(255,250,235,${0.25 + rand() * 0.7})`;
        ctx.fillRect(rand() * w, rand() * h * 0.45, 1.5 + rand() * 1.5, 1.5);
      }
      // Subtle moon
      ctx.fillStyle = 'rgba(255,248,220,0.88)';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.2, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'golden') {
      ctx.fillStyle = 'rgba(255,214,120,0.55)';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.62, 68, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Soft clouds
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let cl = 0; cl < 9; cl++) {
        const cx = rand() * w;
        const cy = 50 + rand() * 150;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 48 + rand() * 64, 14 + rand() * 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Skyline silhouette
    const isDense = city === 'nyc';
    const isSuburban = city === 'scranton' || city === 'pasadena';
    const count = isDense ? 46 : city === 'la' ? 28 : 16;
    const baseColor =
      mood === 'night'
        ? '#0d1426'
        : mood === 'golden'
          ? '#3b2b34'
          : isSuburban
            ? '#708394'
            : '#5f738a';

    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer === 0
        ? mood === 'night' ? '#17223d' : mood === 'golden' ? '#5e3c43' : '#8fa3b8'
        : baseColor;
      const num = layer === 0 ? count : Math.floor(count * 0.8);
      for (let i = 0; i < num; i++) {
        const bw = isDense ? 18 + rand() * 44 : 28 + rand() * 62;
        const bx = (i / num) * w + (rand() - 0.5) * 20;
        const maxH = isSuburban ? 95 : city === 'la' ? 190 : 300;
        const bh = 42 + rand() * (layer === 0 ? maxH * 0.85 : maxH);
        ctx.fillRect(bx, h - bh, bw, bh);

        if (isDense && rand() > 0.72) {
          ctx.fillRect(bx + bw * 0.35, h - bh - 36, 4, 36);
        }

        if (layer === 1 && (mood === 'night' || mood === 'golden')) {
          const litChance = mood === 'night' ? 0.55 : 0.25;
          for (let wy = h - bh + 10; wy < h - 10; wy += 12) {
            for (let wx = bx + 6; wx < bx + bw - 8; wx += 10) {
              if (rand() < litChance) {
                ctx.fillStyle = rand() > 0.22 ? '#ffd98a' : '#8be0ff';
                ctx.fillRect(wx, wy, 5, 6);
              }
            }
          }
          ctx.fillStyle = baseColor;
        }
      }
    }

    if (isSuburban) {
      // Tree line hills for Scranton / Pasadena
      ctx.fillStyle = mood === 'night' ? '#0e1f19' : mood === 'golden' ? '#3f4531' : '#4a7048';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 48) {
        ctx.lineTo(x, h - 55 - Math.sin(x * 0.015) * 18 - rand() * 14);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
  });
}

/** Bohemian / Moroccan area rug texture */
export function getRugTexture(
  key: string,
  bg: string,
  accentA: string,
  accentB: string
): THREE.CanvasTexture {
  return createSignTexture(`rug_${key}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accentA;
    ctx.lineWidth = 22;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.strokeStyle = accentB;
    ctx.lineWidth = 8;
    ctx.strokeRect(54, 54, w - 108, h - 108);

    // Central diamond motif
    ctx.fillStyle = accentA;
    ctx.beginPath();
    ctx.moveTo(w / 2, 108);
    ctx.lineTo(w - 108, h / 2);
    ctx.lineTo(w / 2, h - 108);
    ctx.lineTo(108, h / 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentB;
    ctx.beginPath();
    ctx.moveTo(w / 2, 178);
    ctx.lineTo(w - 178, h / 2);
    ctx.lineTo(w / 2, h - 178);
    ctx.lineTo(178, h / 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(w / 2, 224);
    ctx.lineTo(w - 224, h / 2);
    ctx.lineTo(w / 2, h - 224);
    ctx.lineTo(224, h / 2);
    ctx.closePath();
    ctx.fill();
  });
}

/** Live bouncing DVD logo texture controller (for The Office Conference Room TV!) */
export interface BouncingDvdController {
  texture: THREE.CanvasTexture;
  update: (dt: number) => boolean;
}

export function createBouncingDvdTexture(): BouncingDvdController {
  const [c, ctx] = makeCanvas(512, 288);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const colors = ['#ff3b6b', '#38bdf8', '#facc15', '#4ade80', '#c084fc', '#fb923c'];
  let x = 140;
  let y = 90;
  let vx = 104;
  let vy = 72;
  let colorIdx = 0;
  let flash = 0;
  const bw = 112;
  const bh = 54;

  const draw = () => {
    ctx.fillStyle = flash > 0 ? '#1e293b' : '#05080f';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = colors[colorIdx % colors.length];
    ctx.font = 'italic bold 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DVD', x + bw / 2, y + bh * 0.4);
    ctx.beginPath();
    ctx.ellipse(x + bw / 2, y + bh * 0.78, bw * 0.44, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#05080f';
    ctx.beginPath();
    ctx.ellipse(x + bw / 2, y + bh * 0.78, 12, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    tex.needsUpdate = true;
  };

  draw();

  return {
    texture: tex,
    update(dt: number): boolean {
      x += vx * dt;
      y += vy * dt;
      let hitX = false;
      let hitY = false;
      if (x <= 4) {
        x = 4;
        vx = Math.abs(vx);
        hitX = true;
      } else if (x + bw >= c.width - 4) {
        x = c.width - 4 - bw;
        vx = -Math.abs(vx);
        hitX = true;
      }
      if (y <= 4) {
        y = 4;
        vy = Math.abs(vy);
        hitY = true;
      } else if (y + bh >= c.height - 4) {
        y = c.height - 4 - bh;
        vy = -Math.abs(vy);
        hitY = true;
      }
      if (hitX || hitY) {
        colorIdx = (colorIdx + 1) % colors.length;
      }
      const cornerHit = hitX && hitY;
      if (cornerHit) flash = 0.8;
      else if (flash > 0) flash = Math.max(0, flash - dt);
      draw();
      return cornerHit;
    },
  };
}

export function clearTextureForge(): void {
  for (const t of textureCache.values()) t.dispose();
  textureCache.clear();
  for (const p of pbrCache.values()) {
    p.map.dispose();
    p.normalMap.dispose();
    p.roughnessMap.dispose();
  }
  pbrCache.clear();
}
