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
  private gtaoPass: GTAOPass | null = null;
  private readonly bloomPass: UnrealBloomPass;
  private readonly gradePass: ShaderPass;
  private readonly outputPass: OutputPass;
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
    this.quality = quality;
    this.sceneRef = scene;
    this.cameraRef = camera;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    // Hardware MSAA on the WebGL2 composer target replaces the costly 3-pass SMAAPass
    const rt = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType,
      samples: quality === 'performance' ? 0 : 4,
    });
    this.composer = new EffectComposer(renderer, rt);
    const pr = quality === 'ultra' ? 1.35 : quality === 'high' ? 1.0 : 0.85;
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr));
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    // Lazy-allocate GTAOPass only when Ultra is active (saves boot shaders & GPU targets on High/Perf)
    if (quality === 'ultra') {
      this.ensureGtao();
    }

    // Half-resolution bloom delivers the same glow at ~4x lower GPU fill cost
    const bw = Math.max(1, Math.round(this.width / 2));
    const bh = Math.max(1, Math.round(this.height / 2));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 0.28, 0.5, 0.94);
    this.bloomPass.enabled = quality !== 'performance';
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    // Run display grading AFTER OutputPass so contrast pivots around true sRGB mid-gray
    this.gradePass = new ShaderPass(CinematicGradeShader);
    this.composer.addPass(this.gradePass);
  }

  private ensureGtao(): void {
    if (this.gtaoPass) return;
    try {
      const gtao = new GTAOPass(this.sceneRef, this.cameraRef, this.width, this.height);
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
      gtao.enabled = this.quality === 'ultra';
      this.composer.insertPass(gtao, 1);
      this.gtaoPass = gtao;
    } catch {
      this.gtaoPass = null;
    }
  }

  public setScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.sceneRef = scene;
    this.cameraRef = camera;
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
    if (quality === 'ultra') {
      this.ensureGtao();
    }
    if (this.gtaoPass) this.gtaoPass.enabled = quality === 'ultra';
    this.bloomPass.enabled = quality !== 'performance';
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.composer.setSize(this.width, this.height);
    const bw = Math.max(1, Math.round(this.width / 2));
    const bh = Math.max(1, Math.round(this.height / 2));
    this.bloomPass.setSize(bw, bh);
    if (this.gtaoPass) this.gtaoPass.setSize(this.width, this.height);
  }

  public render(): void {
    this.composer.render();
  }

  public dispose(): void {
    this.gtaoPass?.dispose();
    this.bloomPass.dispose();
    this.composer.dispose();
  }
}
