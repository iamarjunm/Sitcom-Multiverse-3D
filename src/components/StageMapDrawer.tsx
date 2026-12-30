'use client';

import { Compass, Trophy, X } from 'lucide-react';
import { SPAWN_LOCATIONS, type SceneId, type SpawnLocationId } from '@/types/sitcom';

interface StageMapDrawerProps {
  activeScene: SceneId;
  eggsFound: number;
  eggsTotal: number;
  onSelect: (target: SpawnLocationId) => void;
  onClose: () => void;
}

const ORDERED_DESTINATIONS: SpawnLocationId[] = [
  'hub',
  'office',
  'friends',
  'newgirl',
  'b99',
  'b99_jail',
  'b99_mezzanine',
  'tbbt',
  'himym',
  'himym_bar',
  'himym_ted',
  'himym_barney',
  'psych',
];

export function StageMapDrawer({
  activeScene,
  eggsFound,
  eggsTotal,
  onSelect,
  onClose,
}: StageMapDrawerProps) {
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="glass-panel drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontFamily: 'var(--font-code)',
                fontSize: 11,
                letterSpacing: '0.2em',
                color: '#f6b73c',
                textTransform: 'uppercase',
              }}
            >
              <Compass size={14} />
              <span>Stage 99 Fast-Travel Directory</span>
            </div>
            <h2 style={{ fontFamily: 'var(--font-head)', fontSize: 34, letterSpacing: '0.04em', lineHeight: 1 }}>
              Jump to Any Sitcom Set
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="hud-stat-chip" style={{ padding: '7px 14px', fontSize: 12, borderColor: 'rgba(246,183,60,0.45)' }}>
              <Trophy size={14} color="#f6b73c" />
              <span>{eggsFound} / {eggsTotal} Easter Eggs</span>
            </div>
            <button className="ctrl-btn" onClick={onClose} aria-label="Close Stage Map">
              <X size={16} />
              <span>Esc</span>
            </button>
          </div>
        </div>

        <div className="drawer-grid">
          {ORDERED_DESTINATIONS.map((id) => {
            const loc = SPAWN_LOCATIONS[id];
            const isCurr = loc.sceneId === activeScene && (id === loc.sceneId || id === 'hub');
            return (
              <button
                key={id}
                className={`dest-card ${isCurr ? 'current' : ''}`}
                onClick={() => onSelect(id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-code)',
                      fontSize: 9.5,
                      letterSpacing: '0.16em',
                      color: loc.accent,
                      textTransform: 'uppercase',
                    }}
                  >
                    {loc.badge}
                  </span>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: loc.accent,
                      boxShadow: `0 0 10px ${loc.accent}`,
                    }}
                  />
                </div>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, letterSpacing: '0.03em' }}>
                  {loc.label}
                </div>
                <div style={{ fontSize: 11.5, color: 'rgba(235,237,245,0.68)', lineHeight: 1.35 }}>
                  {loc.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
