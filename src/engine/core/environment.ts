import * as THREE from 'three';
import type { LightingMood, SceneId } from '@/types/sitcom';

/**
 * Generates crisp per-show, per-mood HDR PMREM studio reflection maps
 * so leather, polished walnut, dark marble, brass, and glass partitions reflect realistic light.
 */
export class EnvironmentStudio {
  private readonly pmrem: THREE.PMREMGenerator;
  private readonly cache = new Map<string, THREE.WebGLRenderTarget>();

  constructor(renderer: THREE.WebGLRenderer) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
  }

  public getEnvironment(sceneId: SceneId, mood: LightingMood): THREE.Texture {
    const key = `${sceneId}_${mood}`;
    const cached = this.cache.get(key);
    if (cached) return cached.texture;

    const envScene = new THREE.Scene();

    const basePresets: Record<SceneId, { sky: number; floor: number; key: number; fill: number }> = {
      hub: { sky: 0x262936, floor: 0x1e1812, key: 0xffd58f, fill: 0x89b4ff },
      office: { sky: 0xebf2f7, floor: 0x626b75, key: 0xf4f9ff, fill: 0xffe4b8 },
      friends: { sky: 0xffe9c7, floor: 0x7e644b, key: 0xfff0d4, fill: 0xc29bf0 },
      newgirl: { sky: 0xfff1d6, floor: 0x8b6748, key: 0xffde9e, fill: 0xb7d9e8 },
      b99: { sky: 0xdce6f0, floor: 0x5c626c, key: 0xfff0d8, fill: 0x9ec5f5 },
      tbbt: { sky: 0xfff0d2, floor: 0x745842, key: 0xffe0ad, fill: 0x9cc7f2 },
      himym: { sky: 0x2a2433, floor: 0x3b2c22, key: 0xffd088, fill: 0x6e8cff },
      himym_bar: { sky: 0x2c1b15, floor: 0x261810, key: 0xffad5c, fill: 0x3cb371 },
      himym_ted: { sky: 0xffdfbc, floor: 0x5c4230, key: 0xffe4bd, fill: 0x99b8e6 },
      himym_barney: { sky: 0x161f38, floor: 0x181c26, key: 0x8bb6ff, fill: 0xffc070 },
      psych: { sky: 0xdff6ff, floor: 0x7e6b4f, key: 0xfff3c8, fill: 0x7be0a5 },
    };

    const preset = basePresets[sceneId];
    const moodTint = mood === 'day' ? 1.0 : mood === 'golden' ? 0.85 : 0.48;
    const bgCol = new THREE.Color(preset.sky).multiplyScalar(moodTint);
    envScene.background = bgCol;

    // Soft dome floor bounce
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(preset.floor).multiplyScalar(mood === 'night' ? 0.55 : 0.9) })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5;
    envScene.add(floor);

    // Overhead softbox panels mimicking studio ceiling lights & windows
    const softboxPositions: Array<[number, number, number, number, number, number, number]> = [
      [0, 8, 0, 14, 10, preset.key, mood === 'night' ? 2.4 : 3.2],
      [10, 3, -6, 8, 6, preset.key, mood === 'golden' ? 4.2 : mood === 'night' ? 1.4 : 3.6],
      [-10, 3, 6, 8, 6, preset.fill, mood === 'night' ? 2.2 : 2.6],
      [0, 2.5, -12, 16, 4, mood === 'night' ? 0x5a8bff : preset.key, mood === 'night' ? 2.0 : 2.4],
    ];
    for (const [x, y, z, w, h, col, mult] of softboxPositions) {
      const m = new THREE.MeshBasicMaterial({
        color: new THREE.Color(col).multiplyScalar(mult),
        side: THREE.DoubleSide,
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      envScene.add(panel);
    }

    const rt = this.pmrem.fromScene(envScene, 0.035);
    this.cache.set(key, rt);
    return rt.texture;
  }

  public dispose(): void {
    for (const rt of this.cache.values()) rt.dispose();
    this.cache.clear();
    this.pmrem.dispose();
  }
}
