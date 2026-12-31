'use client';

import { Clapperboard, Globe, Play, Sparkles, User } from 'lucide-react';
import type { SpawnLocationId } from '@/types/sitcom';

interface WelcomeOverlayProps {
  ready: boolean;
  loadProgress: number;
  loadStage: string;
  onLaunch: (target: SpawnLocationId) => void;
  onOpenOnline: () => void;
  onOpenCustomizer: () => void;
}

const SHOW_CARDS: Array<{
  id: SpawnLocationId;
  title: string;
  sub: string;
  accent: string;
}> = [
  { id: 'office', title: 'The Office', sub: 'Dunder Mifflin · Suite 200', accent: '#3b82f6' },
  { id: 'friends', title: 'Friends', sub: 'Monica & Rachel · Apt #20', accent: '#a855f7' },
  { id: 'newgirl', title: 'New Girl', sub: 'Loft 4D · LA Arts Dist', accent: '#10b981' },
  { id: 'b99', title: 'Brooklyn 99', sub: '2-Floor Precinct & Jail', accent: '#38bdf8' },
  { id: 'tbbt', title: 'Big Bang Theory', sub: 'Apt 4A & Broken Elevator', accent: '#f59e0b' },
  { id: 'himym', title: 'HIMYM', sub: "3 Doors: Pub, 4C & Fortress", accent: '#ef4444' },
  { id: 'psych', title: 'Psych', sub: 'Santa Barbara Office', accent: '#22c55e' },
];

export function WelcomeOverlay({
  ready,
  loadProgress,
  loadStage,
  onLaunch,
  onOpenOnline,
  onOpenCustomizer,
}: WelcomeOverlayProps) {
  return (
    <div className="welcome-overlay">
      <div className="welcome-top">
        <div className="on-air-badge">
          <span className="on-air-dot" />
          <span>{ready ? 'STAGE 99 · LIVE' : 'STUDIO BOOTING'}</span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontFamily: 'var(--font-code)',
            fontSize: 11,
            color: 'rgba(255,255,255,0.62)',
            letterSpacing: '0.14em',
          }}
        >
          <Clapperboard size={14} color="#f6b73c" />
          <span>BLENDER 5.3 · THREE.JS PBR</span>
        </div>
      </div>

      <div className="welcome-center">
        <span className="welcome-eyebrow">Interactive 3D Soundstage Building</span>
        <h1 className="welcome-title">STAGE 99<br />SITCOM MULTIVERSE</h1>
        <p className="welcome-subtitle">
          Walk through a real-scale studio hallway and open 7 iconic doors into photorealistic,
          interactive multi-room replicas — complete with Blender-sculpted hero props, multi-floor
          precinct jail, 29 hidden Easter eggs, and live mini-games.
        </p>

        {!ready ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginTop: 10 }}>
            <div className="load-track">
              <div className="load-fill" style={{ width: `${Math.max(4, loadProgress)}%` }} />
            </div>
            <div
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: 11.5,
                letterSpacing: '0.08em',
                color: 'rgba(255,255,255,0.75)',
              }}
            >
              {loadProgress}% · {loadStage}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 6 }}>
            <button className="launch-btn" onClick={() => onLaunch('hub')}>
              <Play size={16} fill="currentColor" />
              <span>Enter Stage 99 (Solo)</span>
            </button>
            <button className="secondary-hero-btn online" onClick={onOpenOnline}>
              <Globe size={15} />
              <span>Play Online</span>
            </button>
            <button className="secondary-hero-btn" onClick={onOpenCustomizer}>
              <User size={15} />
              <span>Customize Avatar</span>
            </button>
          </div>
        )}
      </div>

      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginBottom: 10,
            fontFamily: 'var(--font-code)',
            fontSize: 10.5,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.55)',
          }}
        >
          <Sparkles size={12} color="#f6b73c" />
          <span>Or Jump Directly Into Any Set</span>
        </div>
        <div className="welcome-shows">
          {SHOW_CARDS.map((card) => (
            <button
              key={card.id}
              className="show-quick-card"
              disabled={!ready}
              style={{ ['--card-accent' as string]: card.accent }}
              onClick={() => onLaunch(card.id)}
            >
              <span className="show-quick-accent" />
              <span className="show-quick-title">{card.title}</span>
              <span className="show-quick-sub">{card.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
