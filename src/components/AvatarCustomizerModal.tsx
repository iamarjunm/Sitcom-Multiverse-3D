'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, Sparkles, User, X } from 'lucide-react';
import {
  ACCESSORY_OPTIONS,
  AVATAR_PRESETS,
  CLOTHING_SWATCHES,
  DEFAULT_AVATAR_FEMALE,
  DEFAULT_AVATAR_MALE,
  EYE_SWATCHES,
  HAIR_OPTIONS,
  HAIR_SWATCHES,
  PROP_OPTIONS,
  SKIN_SWATCHES,
  type AvatarConfig,
  type AvatarGender,
  type EmoteId,
} from '@/types/multiplayer';
import { animateAvatarRig, buildAvatarRig, type AvatarRig } from '@/engine/multiplayer/AvatarBuilder';

interface AvatarCustomizerModalProps {
  initial: AvatarConfig;
  onSave: (config: AvatarConfig) => void;
  onClose: () => void;
}

export function AvatarCustomizerModal({
  initial,
  onSave,
  onClose,
}: AvatarCustomizerModalProps) {
  const [draft, setDraft] = useState<AvatarConfig>({ ...initial });
  const [previewEmote, setPreviewEmote] = useState<EmoteId>('none');
  const [loading, setLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const emoteRef = useRef<EmoteId>('none');
  const yawRef = useRef(0.18);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const rigRef = useRef<AvatarRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const buildGenRef = useRef(0);

  useEffect(() => {
    emoteRef.current = previewEmote;
  }, [previewEmote]);

  // Mount lightweight isolated turntable WebGLRenderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const w = Math.max(1, canvas.clientWidth || 380);
    const h = Math.max(1, canvas.clientHeight || 460);
    renderer.setSize(w, h, false);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 20);
    camera.position.set(0, 1.24, 3.35);
    camera.lookAt(0, 0.96, 0);

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(2.4, 3.8, 2.8);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc7dfff, 1.0);
    fill.position.set(-2.5, 2.0, 1.5);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xf6b73c, 1.15);
    rim.position.set(0, 2.8, -3.2);
    scene.add(rim);

    // Pedestal disc
    const pedGeo = new THREE.CylinderGeometry(0.66, 0.72, 0.08, 36);
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x1e2433, metalness: 0.45, roughness: 0.35 });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.04;
    scene.add(ped);

    const ringGeo = new THREE.RingGeometry(0.60, 0.63, 40);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf6b73c, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;
      if (!draggingRef.current) {
        yawRef.current += dt * 0.22;
      }
      if (rigRef.current) {
        rigRef.current.root.rotation.y = yawRef.current;
        animateAvatarRig(rigRef.current, dt, elapsed, 0, emoteRef.current);
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      sceneRef.current = null;
      pedGeo.dispose();
      pedMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild sculpted Blender avatar whenever modular config changes
  useEffect(() => {
    const gen = ++buildGenRef.current;
    setLoading(true);
    void buildAvatarRig(draft, { showNameplate: false })
      .then((rig) => {
        if (gen !== buildGenRef.current || !sceneRef.current) {
          rig.dispose();
          return;
        }
        if (rigRef.current) {
          sceneRef.current.remove(rigRef.current.root);
          rigRef.current.dispose();
        }
        rig.root.rotation.y = yawRef.current;
        rigRef.current = rig;
        sceneRef.current.add(rig.root);
        setLoading(false);
      })
      .catch((err) => {
        console.warn('[AvatarCustomizer] Failed to build preview:', err);
        setLoading(false);
      });
  }, [
    draft.gender,
    draft.skinColor,
    draft.hairStyle,
    draft.hairColor,
    draft.eyeColor,
    draft.shirtColor,
    draft.jacketColor,
    draft.pantsColor,
    draft.shoeColor,
    draft.accessory,
    draft.handProp,
  ]);

  const setGender = (gender: AvatarGender) => {
    if (draft.gender === gender) return;
    const base = gender === 'female' ? DEFAULT_AVATAR_FEMALE : DEFAULT_AVATAR_MALE;
    setDraft({
      ...base,
      displayName: draft.displayName,
      skinColor: draft.skinColor,
      eyeColor: draft.eyeColor,
      accessory: draft.accessory,
      handProp: draft.handProp,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-panel avatar-modal" onClick={(e) => e.stopPropagation()}>
        <div className="avatar-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <User size={18} color="#f6b73c" />
            <div>
              <div className="avatar-eyebrow">BLENDER 5.3 SCULPTED STUDIO</div>
              <h2 className="avatar-title">Customize Your Avatar</h2>
            </div>
          </div>
          <button className="ctrl-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="avatar-modal-body">
          {/* Left: Live 3D Turntable */}
          <div className="avatar-preview-col">
            <div className="avatar-gender-row">
              <button
                className={`pill-choice ${draft.gender === 'male' ? 'active' : ''}`}
                onClick={() => setGender('male')}
              >
                Male
              </button>
              <button
                className={`pill-choice ${draft.gender === 'female' ? 'active' : ''}`}
                onClick={() => setGender('female')}
              >
                Female
              </button>
            </div>

            <div
              className="avatar-canvas-wrap"
              onPointerDown={(e) => {
                draggingRef.current = true;
                lastXRef.current = e.clientX;
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                yawRef.current += (e.clientX - lastXRef.current) * 0.012;
                lastXRef.current = e.clientX;
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              onPointerLeave={() => {
                draggingRef.current = false;
              }}
            >
              <canvas ref={canvasRef} className="avatar-preview-canvas" />
              {loading && <div className="avatar-loading-badge">Sculpting…</div>}
              <div className="avatar-drag-hint">Drag to rotate</div>
            </div>

            <div className="avatar-emote-row">
              {(['none', 'wave', 'dance', 'cheer'] as EmoteId[]).map((em) => (
                <button
                  key={em}
                  className={`chip-btn ${previewEmote === em ? 'active' : ''}`}
                  onClick={() => setPreviewEmote(em)}
                >
                  {em === 'none' ? 'Idle' : em.charAt(0).toUpperCase() + em.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Customization Controls */}
          <div className="avatar-controls-col">
            <div className="cust-group">
              <label className="cust-label">Display Name</label>
              <input
                className="studio-input"
                maxLength={24}
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                placeholder="Your online name…"
              />
            </div>

            <div className="cust-group">
              <label className="cust-label">
                <Sparkles size={11} /> Sitcom Presets
              </label>
              <div className="preset-grid">
                {AVATAR_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    className="preset-card"
                    onClick={() => setDraft({ ...draft, ...p.config })}
                  >
                    <span className="preset-name">{p.label}</span>
                    <span className="preset-tag">{p.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="cust-group">
              <label className="cust-label">Skin Tone</label>
              <div className="swatch-row">
                {SKIN_SWATCHES.map((c) => (
                  <button
                    key={c}
                    className={`swatch-dot ${draft.skinColor === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setDraft({ ...draft, skinColor: c })}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>

            <div className="cust-group">
              <label className="cust-label">Hair Style</label>
              <div className="chip-grid">
                {HAIR_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    className={`chip-btn ${draft.hairStyle === h.id ? 'active' : ''}`}
                    onClick={() => setDraft({ ...draft, hairStyle: h.id })}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <div className="swatch-row" style={{ marginTop: 8 }}>
                {HAIR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    className={`swatch-dot ${draft.hairColor === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setDraft({ ...draft, hairColor: c })}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>

            <div className="cust-group">
              <label className="cust-label">Eye Color</label>
              <div className="swatch-row">
                {EYE_SWATCHES.map((c) => (
                  <button
                    key={c}
                    className={`swatch-dot ${draft.eyeColor === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setDraft({ ...draft, eyeColor: c })}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>

            <div className="cust-row-2">
              <div className="cust-group">
                <label className="cust-label">Jacket / Blazer</label>
                <div className="swatch-row">
                  {CLOTHING_SWATCHES.map((c) => (
                    <button
                      key={`j-${c}`}
                      className={`swatch-dot sm ${draft.jacketColor === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setDraft({ ...draft, jacketColor: c })}
                    />
                  ))}
                </div>
              </div>
              <div className="cust-group">
                <label className="cust-label">Shirt / Top</label>
                <div className="swatch-row">
                  {CLOTHING_SWATCHES.map((c) => (
                    <button
                      key={`s-${c}`}
                      className={`swatch-dot sm ${draft.shirtColor === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setDraft({ ...draft, shirtColor: c })}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="cust-row-2">
              <div className="cust-group">
                <label className="cust-label">Pants</label>
                <div className="swatch-row">
                  {CLOTHING_SWATCHES.map((c) => (
                    <button
                      key={`p-${c}`}
                      className={`swatch-dot sm ${draft.pantsColor === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setDraft({ ...draft, pantsColor: c })}
                    />
                  ))}
                </div>
              </div>
              <div className="cust-group">
                <label className="cust-label">Shoes</label>
                <div className="swatch-row">
                  {CLOTHING_SWATCHES.map((c) => (
                    <button
                      key={`sh-${c}`}
                      className={`swatch-dot sm ${draft.shoeColor === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setDraft({ ...draft, shoeColor: c })}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="cust-group">
              <label className="cust-label">Accessory</label>
              <div className="chip-grid">
                {ACCESSORY_OPTIONS.map((a) => (
                  <button
                    key={a.id}
                    className={`chip-btn ${draft.accessory === a.id ? 'active' : ''}`}
                    onClick={() => setDraft({ ...draft, accessory: a.id })}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="cust-group">
              <label className="cust-label">Sitcom Hand Prop</label>
              <div className="chip-grid">
                {PROP_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    className={`chip-btn ${draft.handProp === p.id ? 'active' : ''}`}
                    onClick={() => setDraft({ ...draft, handProp: p.id })}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="avatar-modal-foot">
          <button className="ctrl-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="launch-btn sm"
            onClick={() =>
              onSave({
                ...draft,
                displayName: draft.displayName.trim().slice(0, 24) || 'Guest',
              })
            }
          >
            <Check size={15} />
            <span>Save Avatar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
