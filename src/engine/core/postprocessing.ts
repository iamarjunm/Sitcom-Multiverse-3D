import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import type { QualityLevel, SetColorGrade } from '@/types/sitcom';

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.04 },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform vec3 uTint;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // Subtle filmic tint
      col *= uTint;

      // Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Gentle contrast in display sRGB space (never crushes linear HDR shadows!)
      col = (col - 0.5) * uContrast + 0.5;
      col = clamp(col, vec3(0.0), vec3(1.0));

      // Subtle cinema vignette
      vec2 centered = vUv * 2.0 - 1.0;
      float vig = 1.0 - dot(centered, centered) * uVignette * 0.42;
      col *= clamp(vig, 0.72, 1.0);

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

export class PostProcessPipeline {
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly gtaoPass: GTAOPass | null;
  private readonly bloomPass: UnrealBloomPass;
  private readonly gradePass: ShaderPass;
  private readonly outputPass: OutputPass;
  private readonly smaaPass: SMAAPass;
  private quality: QualityLevel;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    quality: QualityLevel
  ) {
    this.quality = quality;
    const rt = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      type: THREE.HalfFloatType,
      samples: quality === 'ultra' ? 2 : 0,
    });
    this.composer = new EffectComposer(renderer, rt);
    const pr = quality === 'ultra' ? 1.35 : quality === 'high' ? 1.0 : 0.85;
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr));
    this.composer.setSize(width, height);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    // Ground-Truth Ambient Occlusion (enabled on Ultra)
    let gtao: GTAOPass | null = null;
    try {
      gtao = new GTAOPass(scene, camera, width, height);
      gtao.output = GTAOPass.OUTPUT.Default;
      gtao.updateGtaoMaterial({
        radius: 0.42,
        distanceExponent: 1.8,
        thickness: 0.85,
        scale: 1.0,
        samples: 12,
        distanceFallOff: 1.0,
        screenSpaceRadius: false,
      });
      gtao.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 4,
        radiusExponent: 1,
        rings: 2,
        samples: 8,
      });
      gtao.enabled = quality === 'ultra';
      this.composer.addPass(gtao);
    } catch {
      gtao = null;
    }
    this.gtaoPass = gtao;

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.28, 0.5, 0.94);
    this.bloomPass.enabled = quality !== 'performance';
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    // Run display grading AFTER OutputPass so contrast pivots around true sRGB mid-gray
    this.gradePass = new ShaderPass(CinematicGradeShader);
    this.composer.addPass(this.gradePass);

    this.smaaPass = new SMAAPass(width, height);
    this.smaaPass.enabled = quality !== 'performance';
    this.composer.addPass(this.smaaPass);
  }

  public setScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.renderPass.scene = scene;
    this.renderPass.camera = camera;
    if (this.gtaoPass) {
      this.gtaoPass.scene = scene;
      this.gtaoPass.camera = camera;
    }
  }

  public setColorGrade(grade: SetColorGrade): void {
    this.gradePass.uniforms.uSaturation.value = grade.saturation;
    this.gradePass.uniforms.uContrast.value = grade.contrast;
    this.gradePass.uniforms.uTint.value.set(grade.tint[0], grade.tint[1], grade.tint[2]);
    this.gradePass.uniforms.uVignette.value = grade.vignette;
    this.bloomPass.strength = this.quality === 'performance' ? 0 : Math.min(0.18, grade.bloomStrength);
    this.bloomPass.threshold = Math.max(1.32, grade.bloomThreshold);
  }

  public setQuality(quality: QualityLevel): void {
    this.quality = quality;
    const pr = quality === 'ultra' ? 1.35 : quality === 'high' ? 1.0 : 0.85;
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr));
    if (this.gtaoPass) this.gtaoPass.enabled = quality === 'ultra';
    this.bloomPass.enabled = quality !== 'performance';
    this.smaaPass.enabled = quality !== 'performance';
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
    if (this.gtaoPass) this.gtaoPass.setSize(w, h);
    this.smaaPass.setSize(w, h);
  }

  public render(): void {
    this.composer.render();
  }

  public dispose(): void {
    this.composer.dispose();
  }
}
