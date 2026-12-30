'use client';

import { memo, useMemo } from 'react';
import type { MapBounds, MapWallSeg, Vec3 } from '@/types/sitcom';

interface MinimapProps {
  bounds: MapBounds;
  walls: MapWallSeg[];
  playerPos: Vec3;
  playerYaw: number;
  floorLabel: string;
  accent: string;
}

export const Minimap = memo(function Minimap({
  bounds,
  walls,
  playerPos,
  playerYaw,
  floorLabel,
  accent,
}: MinimapProps) {
  const w = 152;
  const h = 112;
  const pad = 10;
  const bw = Math.max(1, bounds.maxX - bounds.minX);
  const bh = Math.max(1, bounds.maxZ - bounds.minZ);
  const scale = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
  const ox = (w - bw * scale) / 2 - bounds.minX * scale;
  const oz = (h - bh * scale) / 2 - bounds.minZ * scale;

  const px = playerPos.x * scale + ox;
  const pz = playerPos.z * scale + oz;
  const activeFloorNum = floorLabel === 'FLOOR 2' || playerPos.y > 2.2 ? 1 : 0;
  const angleDeg = (-playerYaw * 180) / Math.PI;

  const wallElements = useMemo(
    () =>
      walls.map((seg, i) => {
        const sameFloor = seg.floor === undefined || seg.floor === activeFloorNum;
        return (
          <line
            key={i}
            x1={seg.x1 * scale + ox}
            y1={seg.z1 * scale + oz}
            x2={seg.x2 * scale + ox}
            y2={seg.z2 * scale + oz}
            stroke={seg.color ?? (sameFloor ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.18)')}
            strokeWidth={sameFloor ? 2 : 1}
            strokeLinecap="round"
          />
        );
      }),
    [walls, scale, ox, oz, activeFloorNum]
  );

  return (
    <div className="glass-panel minimap-wrap">
      <div className="minimap-head">
        <span>Blueprint</span>
        <span style={{ color: accent }}>{floorLabel}</span>
      </div>
      <svg
        width={w}
        height={h}
        style={{
          borderRadius: 8,
          background: 'rgba(8, 10, 16, 0.72)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {wallElements}
        <g transform={`translate(${px}, ${pz}) rotate(${angleDeg})`}>
          <polygon points="0,-11 -6,0 6,0" fill={accent} opacity="0.28" />
          <circle r="3.8" fill={accent} stroke="#ffffff" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
});
