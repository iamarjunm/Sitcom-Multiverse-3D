import * as THREE from 'three';
import {
  getBrickPBR,
  getCarpetPBR,
  getCeilingTilePBR,
  getConcretePBR,
  getFineWoodPBR,
  getMarblePBR,
  getPlasterPBR,
  getTilePBR,
  getWoodFloorPBR,
} from './pbrTextures';

const metalCache = new Map<string, THREE.MeshStandardMaterial>();
const fabricCache = new Map<string, THREE.MeshStandardMaterial>();
const glassCache = new Map<string, THREE.MeshStandardMaterial>();
const emissiveCache = new Map<string, THREE.MeshStandardMaterial>();

export function makeWoodMat(
  style: 'oak' | 'walnut' | 'herringbone' | 'dark',
  rx = 3,
  ry = 3,
  roughness = 0.66,
  _clearcoat = 0.08
): THREE.MeshStandardMaterial {
  const isFurniture = rx <= 2.5 && ry <= 2.5 && style !== 'herringbone';
  const pbr = isFurniture ? getFineWoodPBR(style, rx, ry) : getWoodFloorPBR(style, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(isFurniture ? 0.25 : 0.35, isFurniture ? 0.25 : 0.35),
    roughnessMap: pbr.roughnessMap,
    roughness: Math.max(0.56, roughness),
    metalness: 0.04,
  });
}

export function makeBrickMat(
  style: 'red' | 'warm' | 'dark' = 'red',
  rx = 3,
  ry = 2
): THREE.MeshStandardMaterial {
  const pbr = getBrickPBR(style, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.88,
    metalness: 0.02,
  });
}

export function makePlasterMat(hex: string, rx = 2, ry = 2, roughness = 0.9): THREE.MeshStandardMaterial {
  const pbr = getPlasterPBR(hex, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughnessMap: pbr.roughnessMap,
    roughness,
    metalness: 0.01,
  });
}

export function makeCarpetMat(hexBase: string, hexAlt: string, rx = 6, ry = 6): THREE.MeshStandardMaterial {
  const pbr = getCarpetPBR(hexBase, hexAlt, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
  });
}

export function makeMarbleMat(dark = true, rx = 3, ry = 3): THREE.MeshStandardMaterial {
  const pbr = getMarblePBR(dark, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughnessMap: pbr.roughnessMap,
    roughness: dark ? 0.26 : 0.28,
    metalness: 0.12,
  });
}

export function makeConcreteMat(dark = false, rx = 3, ry = 3): THREE.MeshStandardMaterial {
  const pbr = getConcretePBR(dark, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.03,
  });
}

export function makeTileMat(hex: string, grout = '#d4d0c7', rx = 4, ry = 3): THREE.MeshStandardMaterial {
  const pbr = getTilePBR(hex, grout, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.24,
    metalness: 0.06,
  });
}

export function makeCeilingTileMat(rx = 6, ry = 6): THREE.MeshStandardMaterial {
  const pbr = getCeilingTilePBR(rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.02,
  });
}

export function makeMetalMat(color: number, roughness = 0.28, metalness = 0.88): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness.toFixed(2)}_${metalness.toFixed(2)}`;
  let mat = metalCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
    });
    metalCache.set(key, mat);
  }
  return mat;
}

export function makeGlassMat(tint = 0xdbeeff, opacity = 0.26): THREE.MeshStandardMaterial {
  const key = `${tint}_${opacity.toFixed(2)}`;
  let mat = glassCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: tint,
      transparent: true,
      opacity,
      roughness: 0.08,
      metalness: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    glassCache.set(key, mat);
  }
  return mat;
}

export function makeFabricMat(color: number, _sheenColor = 0xffffff, roughness = 0.86): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness.toFixed(2)}`;
  let mat = fabricCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.0,
    });
    fabricCache.set(key, mat);
  }
  return mat;
}

export function makeEmissiveMat(color: number, intensity = 1.8): THREE.MeshStandardMaterial {
  const key = `${color}_${intensity.toFixed(2)}`;
  let mat = emissiveCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: intensity,
      roughness: 0.25,
      metalness: 0.05,
      toneMapped: false,
    });
    emissiveCache.set(key, mat);
  }
  return mat;
}
