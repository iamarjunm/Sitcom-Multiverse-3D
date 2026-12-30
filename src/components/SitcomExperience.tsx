'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Music, Square, Trophy, X } from 'lucide-react';
import { SitcomEngine } from '@/engine/SitcomEngine';
import {
  SCENE_META,
  SITCOM_TRACKS,
  TOTAL_EASTER_EGGS,
  type HudSnapshot,
  type QualityLevel,
} from '@/types/sitcom';
import { WelcomeOverlay } from './WelcomeOverlay';
import { StageMapDrawer } from './StageMapDrawer';
import { Minimap } from './Minimap';
import { ControlBar } from './ControlBar';
import { UniverseLoader } from './UniverseLoader';

const INITIAL_HUD: HudSnapshot = {
  ready: false,
  started: false,
  loadProgress: 0,
  loadStage: 'Booting Stage 99 Engine…',
  activeScene: 'hub',
  setTitle: SCENE_META.hub.title,
  showBadge: SCENE_META.hub.badge,
  accent: SCENE_META.hub.accent,
  zoneName: 'Stage 99 Main Concourse',
  floorLabel: 'FLOOR 1',
  mood: 'day',
  quality: 'high',
  pointerLocked: false,
  tourActive: false,
  tourLabel: '',
  photoMode: false,
  muted: false,
  drawerOpen: false,
  fps: 60,
  playerPos: { x: 0, y: 0, z: 6.2 },
  playerYaw: 0,
  mapBounds: { minX: -13, maxX: 13, minZ: -8, maxZ: 8 },
  mapWalls: [],
  activePrompt: null,
  inspectCard: null,
  eggsFound: 0,
  eggsTotal: TOTAL_EASTER_EGGS,
  eggIdsFound: [],
  transitioning: false,
  transitionScene: 'hub',
  transitionTitle: '',
  transitionTag: '',
  toast: null,
  miniScoreBanner: null,
  musicTrack: null,
  musicAutoCorner: true,
  onMemorabiliaFloor: false,
};

export function SitcomExperience() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SitcomEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [jukeboxOpen, setJukeboxOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SitcomEngine(canvas, (snap) => setHud(snap));
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const cycleQuality = () => {
    const next: QualityLevel =
      hud.quality === 'high' ? 'ultra' : hud.quality === 'ultra' ? 'performance' : 'high';
    engineRef.current?.setQuality(next);
  };

  return (
    <div className="studio-root">
      <canvas
        ref={canvasRef}
        className={`studio-canvas ${hud.pointerLocked ? 'locked' : ''}`}
      />

      {/* Bespoke Per-Show Universe Loader Curtain */}
      <UniverseLoader
        active={hud.transitioning}
        sceneId={hud.transitionScene}
        title={hud.transitionTitle || hud.setTitle}
        tagline={hud.transitionTag}
      />

      {/* Opening Website Boot Loader & Start Menu */}
      {!hud.started && (
        <WelcomeOverlay
          ready={hud.ready}
          loadProgress={hud.loadProgress}
          loadStage={hud.loadStage}
          onLaunch={(target) => engineRef.current?.startExperience(target)}
        />
      )}

      {/* Active Studio HUD */}
      {hud.started && !hud.photoMode && (
        <>
          <div className="glass-panel hud-top-left">
            <div className="hud-set-badge" style={{ color: hud.accent }}>
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: hud.accent,
                  boxShadow: `0 0 8px ${hud.accent}`,
                }}
              />
              <span>{hud.showBadge}</span>
            </div>
            <div className="hud-set-title">{hud.setTitle}</div>
            <div className="hud-zone-row">
              <span>{hud.tourActive ? `TOUR · ${hud.tourLabel}` : hud.zoneName}</span>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: 10 }}>{hud.floorLabel}</span>
            </div>
            <div className="hud-pill-row">
              <div className="hud-stat-chip">
                <Trophy size={12} color="#f6b73c" />
                <span>{hud.eggsFound}/{hud.eggsTotal}</span>
              </div>
              <div className="hud-stat-chip">
                <span>{hud.fps} FPS</span>
              </div>
              {hud.miniScoreBanner && (
                <div className="hud-stat-chip" style={{ borderColor: 'rgba(246,183,60,0.65)', color: '#fde68a' }}>
                  <span>{hud.miniScoreBanner.label}: {hud.miniScoreBanner.value}</span>
                </div>
              )}
            </div>
          </div>

          <Minimap
            bounds={hud.mapBounds}
            walls={hud.mapWalls}
            playerPos={hud.playerPos}
            playerYaw={hud.playerYaw}
            floorLabel={hud.floorLabel}
            accent={hud.accent}
          />

          {/* Compact Jukebox Toggle / Automatic Floor 2 Theme Playlist */}
          {(hud.onMemorabiliaFloor || jukeboxOpen) && (
            <div className="glass-panel jukebox-panel">
              <div className="jukebox-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Music size={12} color="#f6b73c" />
                  <span>THEME JUKEBOX</span>
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <button
                    className={`jukebox-chip ${hud.musicAutoCorner ? 'on' : ''}`}
                    onClick={() => engineRef.current?.toggleAutoCornerMusic()}
                    title="Auto-play each sitcom theme when stepping into its Floor 2 corner"
                  >
                    AUTO {hud.musicAutoCorner ? 'ON' : 'OFF'}
                  </button>
                  <button
                    className="jukebox-chip"
                    onClick={() => engineRef.current?.stopMusic()}
                    title="Stop theme music"
                  >
                    <Square size={9} fill="currentColor" />
                  </button>
                  {!hud.onMemorabiliaFloor && (
                    <button className="jukebox-chip" onClick={() => setJukeboxOpen(false)} title="Collapse">
                      <X size={10} />
                    </button>
                  )}
                </div>
              </div>
              <div className="jukebox-list">
                {SITCOM_TRACKS.map((tr) => {
                  const active = hud.musicTrack === tr.id;
                  return (
                    <button
                      key={tr.id}
                      className={`jukebox-track ${active ? 'playing' : ''}`}
                      style={{ '--track-accent': tr.accent } as React.CSSProperties}
                      onClick={() =>
                        active
                          ? engineRef.current?.stopMusic()
                          : engineRef.current?.selectMusicTrack(tr.id)
                      }
                    >
                      <span className="jukebox-dot" style={{ background: tr.accent }} />
                      <span className="jukebox-copy">
                        <span className="jukebox-show">{tr.show}</span>
                        <span className="jukebox-sub">{tr.title}</span>
                      </span>
                      <span className="jukebox-state">{active ? 'PLAY' : ''}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!hud.onMemorabiliaFloor && !jukeboxOpen && hud.activeScene === 'hub' && (
            <button
              className="glass-panel jukebox-fab"
              onClick={() => setJukeboxOpen(true)}
            >
              <Music size={12} color="#f6b73c" />
              <span>Theme Playlist</span>
            </button>
          )}

          <div className={`reticle ${hud.activePrompt ? 'active' : ''}`} />

          {hud.activePrompt && !hud.drawerOpen && !hud.inspectCard && (
            <button
              className="glass-panel interact-prompt"
              onClick={() => engineRef.current?.interactCurrent()}
            >
              <span className="key-cap">E</span>
              <span>{hud.activePrompt.label}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)' }}>
                · {hud.activePrompt.actionHint}
              </span>
            </button>
          )}

          <div className="glass-panel controls-hint">
            <span><kbd>WASD</kbd> Walk</span>
            <span><kbd>Shift</kbd> Sprint</span>
            <span><kbd>Drag</kbd> / Click Look</span>
            <span><kbd>E</kbd> Interact</span>
            <span><kbd>M</kbd> Sets</span>
            <span><kbd>X</kbd> Crouch</span>
          </div>

          <ControlBar
            mood={hud.mood}
            quality={hud.quality}
            tourActive={hud.tourActive}
            muted={hud.muted}
            onCycleMood={() => engineRef.current?.cycleMood()}
            onCycleQuality={cycleQuality}
            onToggleTour={() => engineRef.current?.toggleTour()}
            onPrevTour={() => engineRef.current?.stepTour(-1)}
            onNextTour={() => engineRef.current?.stepTour(1)}
            onTogglePhoto={() => engineRef.current?.togglePhotoMode()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onOpenMap={() => engineRef.current?.toggleDrawer()}
            onGoHub={() => void engineRef.current?.portalTo('hub')}
          />
        </>
      )}

      {/* Photo Mode Frame */}
      {hud.started && hud.photoMode && (
        <>
          <div className="photo-frame" />
          <div className="glass-panel photo-bar">
            <button className="ctrl-btn active" onClick={() => engineRef.current?.takePhoto()}>
              <Camera size={15} />
              <span>Save PNG Snapshot</span>
            </button>
            <button className="ctrl-btn" onClick={() => engineRef.current?.cycleMood()}>
              <span>Lighting: {hud.mood}</span>
            </button>
            <button className="ctrl-btn" onClick={() => engineRef.current?.togglePhotoMode()}>
              <X size={15} />
              <span>Exit Photo</span>
            </button>
          </div>
        </>
      )}

      {/* Toast Notification */}
      {hud.toast && (
        <div key={hud.toast.id} className="glass-panel hud-toast">
          <div className="hud-toast-title">{hud.toast.title}</div>
          <div className="hud-toast-body">{hud.toast.body}</div>
        </div>
      )}

      {/* Inspect Easter Egg Card */}
      {hud.inspectCard && (
        <div className="inspect-backdrop" onClick={() => engineRef.current?.closeInspect()}>
          <div className="glass-panel inspect-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontFamily: 'var(--font-code)',
                  fontSize: 10.5,
                  letterSpacing: '0.2em',
                  color: hud.inspectCard.accent,
                  textTransform: 'uppercase',
                }}
              >
                {hud.inspectCard.showTitle}
              </span>
              <button className="ctrl-btn" onClick={() => engineRef.current?.closeInspect()}>
                <X size={14} />
              </button>
            </div>
            <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 32, letterSpacing: '0.04em', lineHeight: 1.05 }}>
              {hud.inspectCard.title}
            </h3>
            {hud.inspectCard.quote && (
              <p
                style={{
                  fontStyle: 'italic',
                  color: '#fde68a',
                  borderLeft: `3px solid ${hud.inspectCard.accent}`,
                  paddingLeft: 12,
                  fontSize: 14,
                }}
              >
                {hud.inspectCard.quote}
              </p>
            )}
            <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'rgba(241,245,249,0.85)' }}>
              {hud.inspectCard.description}
            </p>
          </div>
        </div>
      )}

      {/* Stage Map Drawer */}
      {hud.drawerOpen && (
        <StageMapDrawer
          activeScene={hud.activeScene}
          eggsFound={hud.eggsFound}
          eggsTotal={hud.eggsTotal}
          onSelect={(target) => void engineRef.current?.portalTo(target)}
          onClose={() => engineRef.current?.toggleDrawer()}
        />
      )}
    </div>
  );
}
