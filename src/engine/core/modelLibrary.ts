import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type ModelName =
  | 'tufted_sofa'
  | 'armchair'
  | 'office_chair'
  | 'exec_chair'
  | 'dining_chair'
  | 'barstool'
  | 'desk_lamp'
  | 'floor_lamp'
  | 'tiffany_lamp'
  | 'coffee_mug'
  | 'potted_plant'
  | 'monitor_pc'
  | 'retro_fridge'
  | 'gas_stove'
  | 'bed_frame'
  | 'toilet_vanity'
  | 'peephole_frame'
  | 'dundie_trophy'
  | 'basketball_hoop'
  | 'dna_helix'
  | 'green_lantern'
  | 'trooper_statue'
  | 'french_horn'
  | 'crossed_swords'
  | 'pub_tap_tower'
  | 'jukebox'
  | 'ng_douchebag_jar'
  | 'ng_ferguson_cat'
  | 'ng_urinal'
  | 'ng_ukulele'
  | 'ng_cookie_box'
  | 'ng_swuit_rack'
  | 'tbbt_glass_coffee_table'
  | 'tbbt_penny_sofa'
  | 'tbbt_penny_dresser'
  | 'tbbt_paper_lanterns'
  | 'tbbt_rubiks_cube'
  | 'museum_vitrine'
  | 'museum_jello_stapler'
  | 'museum_central_perk_couch'
  | 'museum_heist_crown'
  | 'museum_yellow_umbrella'
  | 'museum_golden_pineapple';

export const ALL_MODEL_NAMES: ModelName[] = [
  'tufted_sofa',
  'armchair',
  'office_chair',
  'exec_chair',
  'dining_chair',
  'barstool',
  'desk_lamp',
  'floor_lamp',
  'tiffany_lamp',
  'coffee_mug',
  'potted_plant',
  'monitor_pc',
  'retro_fridge',
  'gas_stove',
  'bed_frame',
  'toilet_vanity',
  'peephole_frame',
  'dundie_trophy',
  'basketball_hoop',
  'dna_helix',
  'green_lantern',
  'trooper_statue',
  'french_horn',
  'crossed_swords',
  'pub_tap_tower',
  'jukebox',
  'ng_douchebag_jar',
  'ng_ferguson_cat',
  'ng_urinal',
  'ng_ukulele',
  'ng_cookie_box',
  'ng_swuit_rack',
  'tbbt_glass_coffee_table',
  'tbbt_penny_sofa',
  'tbbt_penny_dresser',
  'tbbt_paper_lanterns',
  'tbbt_rubiks_cube',
  'museum_vitrine',
  'museum_jello_stapler',
  'museum_central_perk_couch',
  'museum_heist_crown',
  'museum_yellow_umbrella',
  'museum_golden_pineapple',
];

export interface SpawnModelOptions {
  position?: [number, number, number];
  rotationY?: number;
  rotationX?: number;
  rotationZ?: number;
  scale?: number | [number, number, number];
  tint?: number;
  tintOnlyLight?: boolean;
  emissiveTint?: number;
  emissiveIntensity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export class ModelLibrary {
  private readonly loader = new GLTFLoader();
  private readonly templates = new Map<ModelName, THREE.Group>();
  private loaded = false;

  public async preloadAll(onProgress?: (loaded: number, total: number, name: string) => void): Promise<void> {
    if (this.loaded) return;
    let done = 0;
    const total = ALL_MODEL_NAMES.length;

    await Promise.all(
      ALL_MODEL_NAMES.map(async (name) => {
        try {
          const gltf = await this.loader.loadAsync(`/models/${name}.glb`);
          const root = gltf.scene;
          // Normalize so local bottom center sits cleanly at y = 0
          const box = new THREE.Box3().setFromObject(root);
          const center = box.getCenter(new THREE.Vector3());
          root.position.set(-center.x, -box.min.y, -center.z);
          const wrapper = new THREE.Group();
          wrapper.add(root);
          wrapper.updateMatrixWorld(true);
          this.templates.set(name, wrapper);
        } catch (err) {
          console.warn(`[ModelLibrary] Failed to load /models/${name}.glb, using fallback:`, err);
        } finally {
          done += 1;
          onProgress?.(done, total, name);
        }
      })
    );
    this.loaded = true;
  }

  public hasModel(name: ModelName): boolean {
    return this.templates.has(name);
  }

  public spawnModel(name: ModelName, opts: SpawnModelOptions = {}): THREE.Group {
    const template = this.templates.get(name);
    const out = new THREE.Group();
    out.name = `model_${name}`;

    if (template) {
      const clone = template.clone(true);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = opts.castShadow ?? true;
          child.receiveShadow = opts.receiveShadow ?? true;
          if (opts.tint !== undefined || opts.emissiveTint !== undefined) {
            const orig = child.material;
            if (orig instanceof THREE.MeshStandardMaterial) {
              const lum =
                orig.color.r * 0.299 + orig.color.g * 0.587 + orig.color.b * 0.114;
              const shouldTint = opts.tint !== undefined && (!opts.tintOnlyLight || lum > 0.36);
              if (shouldTint || opts.emissiveTint !== undefined) {
                const mat = orig.clone();
                if (shouldTint && opts.tint !== undefined) {
                  mat.color.setHex(opts.tint);
                }
                if (opts.emissiveTint !== undefined) {
                  mat.emissive.setHex(opts.emissiveTint);
                  mat.emissiveIntensity = opts.emissiveIntensity ?? 1.2;
                }
                child.material = mat;
              }
            }
          }
        }
      });
      out.add(clone);
    } else {
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.6, 0.6),
        new THREE.MeshStandardMaterial({ color: opts.tint ?? 0x8b95a5, roughness: 0.7 })
      );
      fallback.position.y = 0.3;
      fallback.castShadow = true;
      fallback.receiveShadow = true;
      out.add(fallback);
    }

    if (opts.position) out.position.set(opts.position[0], opts.position[1], opts.position[2]);
    if (opts.rotationY) out.rotation.y = opts.rotationY;
    if (opts.rotationX) out.rotation.x = opts.rotationX;
    if (opts.rotationZ) out.rotation.z = opts.rotationZ;
    if (typeof opts.scale === 'number') out.scale.setScalar(opts.scale);
    else if (Array.isArray(opts.scale)) out.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);

    return out;
  }

  public dispose(): void {
    this.templates.clear();
    this.loaded = false;
  }
}
