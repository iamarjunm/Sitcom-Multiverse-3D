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

export function makeWoodMat(
  style: 'oak' | 'walnut' | 'herringbone' | 'dark',
  rx = 3,
  ry = 3,
  roughness = 0.66,
  clearcoat = 0.08
): THREE.MeshPhysicalMaterial {
  // Use smooth plank-free fine grain for furniture/desks/bars/beams (rx <= 2 && ry <= 2)
  const isFurniture = rx <= 2.5 && ry <= 2.5 && style !== 'herringbone';
  const pbr = isFurniture ? getFineWoodPBR(style, rx, ry) : getWoodFloorPBR(style, rx, ry);
  return new THREE.MeshPhysicalMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(isFurniture ? 0.25 : 0.35, isFurniture ? 0.25 : 0.35),
    roughnessMap: pbr.roughnessMap,
    roughness: Math.max(0.58, roughness),
    metalness: 0.03,
    clearcoat: Math.min(0.12, clearcoat),
    clearcoatRoughness: 0.42,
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
    normalScale: new THREE.Vector2(1.1, 1.1),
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
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
  });
}

export function makeMarbleMat(dark = true, rx = 3, ry = 3): THREE.MeshPhysicalMaterial {
  const pbr = getMarblePBR(dark, rx, ry);
  return new THREE.MeshPhysicalMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughnessMap: pbr.roughnessMap,
    roughness: dark ? 0.3 : 0.32,
    metalness: 0.06,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
  });
}

export function makeConcreteMat(dark = false, rx = 3, ry = 3): THREE.MeshStandardMaterial {
  const pbr = getConcretePBR(dark, rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.03,
  });
}

export function makeTileMat(hex: string, grout = '#d4d0c7', rx = 4, ry = 3): THREE.MeshPhysicalMaterial {
  const pbr = getTilePBR(hex, grout, rx, ry);
  return new THREE.MeshPhysicalMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
}

export function makeCeilingTileMat(rx = 6, ry = 6): THREE.MeshStandardMaterial {
  const pbr = getCeilingTilePBR(rx, ry);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.02,
  });
}

export function makeMetalMat(color: number, roughness = 0.28, metalness = 0.88): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

export function makeGlassMat(tint = 0xdbeeff, opacity = 0.26): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    opacity,
    roughness: 0.06,
    metalness: 0.1,
    ior: 1.5,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function makeFabricMat(color: number, sheenColor = 0xffffff, roughness = 0.84): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.0,
    sheen: 0.75,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(sheenColor),
  });
}

export function makeEmissiveMat(color: number, intensity = 1.8): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.05,
    toneMapped: false,
  });
}
