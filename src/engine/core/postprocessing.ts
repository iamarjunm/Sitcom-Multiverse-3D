import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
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

      col *= uTint;

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      col = (col - 0.5) * uContrast + 0.5;
      col = clamp(col, vec3(0.0), vec3(1.0));

      vec2 centered = vUv * 2.0 - 1.0;
      float vig = 1.0 - dot(centered, centered) * uVignette * 0.42;
      col *= clamp(vig, 0.72, 1.0);

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

/**
 * High / Performance modes render directly via WebGLRenderer in 1 hardware-MSAA pass
 * (eliminates 6-8 offscreen HalfFloat render passes per frame for massive FPS gains).
 * Ultra mode lazily allocates EffectComposer + GTAO + half-res Bloom + ColorGrade.
 */
export class PostProcessPipeline {
  private readonly renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private gtaoPass: GTAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private lastGrade: SetColorGrade | null = null;
  private quality: QualityLevel;
  private sceneRef: THREE.Scene;
  private cameraRef: THREE.PerspectiveCamera;
  private width: number;
  private height: number;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    quality: QualityLevel
  ) {
    this.renderer = renderer;
    this.quality = quality;
    this.sceneRef = scene;
    this.cameraRef = camera;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    if (quality === 'ultra') {
      this.ensureComposer();
    }
  }

  private ensureComposer(): void {
    if (this.composer) return;
    const rt = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType,
      samples: 2,
    });
    const composer = new EffectComposer(this.renderer, rt);
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    composer.setSize(this.width, this.height);

    const renderPass = new RenderPass(this.sceneRef, this.cameraRef);
    composer.addPass(renderPass);

    let gtao: GTAOPass | null = null;
    try {
      gtao = new GTAOPass(this.sceneRef, this.cameraRef, this.width, this.height);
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
      composer.addPass(gtao);
    } catch {
      gtao = null;
    }

    const bw = Math.max(1, Math.round(this.width / 2));
    const bh = Math.max(1, Math.round(this.height / 2));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 0.28, 0.5, 0.94);
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const gradePass = new ShaderPass(CinematicGradeShader);
    composer.addPass(gradePass);

    this.composer = composer;
    this.renderPass = renderPass;
    this.gtaoPass = gtao;
    this.bloomPass = bloomPass;
    this.outputPass = outputPass;
    this.gradePass = gradePass;

    if (this.lastGrade) {
      this.applyGradeToComposer(this.lastGrade);
    }
  }

  private applyGradeToComposer(grade: SetColorGrade): void {
    if (!this.gradePass || !this.bloomPass) return;
    this.gradePass.uniforms.uSaturation.value = grade.saturation;
    this.gradePass.uniforms.uContrast.value = grade.contrast;
    this.gradePass.uniforms.uTint.value.set(grade.tint[0], grade.tint[1], grade.tint[2]);
    this.gradePass.uniforms.uVignette.value = grade.vignette;
    this.bloomPass.strength = Math.min(0.18, grade.bloomStrength);
    this.bloomPass.threshold = Math.max(1.32, grade.bloomThreshold);
  }

  public setScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.sceneRef = scene;
    this.cameraRef = camera;
    if (this.renderPass) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
    }
    if (this.gtaoPass) {
      this.gtaoPass.scene = scene;
      this.gtaoPass.camera = camera;
    }
  }

  public setColorGrade(grade: SetColorGrade): void {
    this.lastGrade = grade;
    if (this.composer) {
      this.applyGradeToComposer(grade);
    }
  }

  public setQuality(quality: QualityLevel): void {
    this.quality = quality;
    if (quality === 'ultra') {
      this.ensureComposer();
      this.composer?.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      if (this.gtaoPass) this.gtaoPass.enabled = true;
      if (this.bloomPass) this.bloomPass.enabled = true;
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.composer) {
      this.composer.setSize(this.width, this.height);
      const bw = Math.max(1, Math.round(this.width / 2));
      const bh = Math.max(1, Math.round(this.height / 2));
      this.bloomPass?.setSize(bw, bh);
      if (this.gtaoPass) this.gtaoPass.setSize(this.width, this.height);
    }
  }

  public render(): void {
    if (this.quality === 'ultra' && this.composer) {
      this.composer.render();
      return;
    }
    this.renderer.render(this.sceneRef, this.cameraRef);
  }

  public dispose(): void {
    this.gtaoPass?.dispose();
    this.bloomPass?.dispose();
    this.outputPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
  }
}
