import type { ColliderBox, FloorPlatform, StairZone, Vec3 } from '@/types/sitcom';

export const PLAYER_RADIUS = 0.34;
export const PLAYER_EYE_STAND = 1.66;
export const PLAYER_EYE_CROUCH = 1.08;
export const PLAYER_HEIGHT = 1.72;
export const WALK_SPEED = 4.6;
export const SPRINT_SPEED = 7.4;
export const GRAVITY = 20;
export const JUMP_SPEED = 6.2;

export function getFloorHeightAt(
  x: number,
  z: number,
  currentY: number,
  platforms: FloorPlatform[],
  stairs: StairZone[]
): number {
  let best = 0;

  // Check stair ramps first — smooth interpolation across axis
  for (const s of stairs) {
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      const coord = s.axis === 'x' ? x : z;
      const denom = s.endCoord - s.startCoord;
      const t = denom === 0 ? 0 : Math.max(0, Math.min(1, (coord - s.startCoord) / denom));
      const stairY = s.startY + (s.endY - s.startY) * t;
      if (stairY <= currentY + 0.95 && stairY >= best) {
        best = stairY;
      }
    }
  }

  // Check elevated platforms (mezzanines, balconies, beds/lofts)
  for (const p of platforms) {
    if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
      if (p.y <= currentY + 0.65 && p.y >= best) {
        best = p.y;
      }
    }
  }

  return best;
}

export function resolveHorizontalCollisions(
  pos: Vec3,
  colliders: ColliderBox[],
  radius = PLAYER_RADIUS
): void {
  const feetY = pos.y + 0.18;
  const headY = pos.y + PLAYER_HEIGHT;

  for (let pass = 0; pass < 4; pass++) {
    for (const c of colliders) {
      if (c.disabled) continue;
      if (headY <= c.minY || feetY >= c.maxY) continue;

      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // Center inside AABB — push out along shallowest axis
          const dl = Math.abs(pos.x - c.minX);
          const dr = Math.abs(c.maxX - pos.x);
          const dt = Math.abs(pos.z - c.minZ);
          const db = Math.abs(c.maxZ - pos.z);
          const minD = Math.min(dl, dr, dt, db);
          if (minD === dl) pos.x = c.minX - radius;
          else if (minD === dr) pos.x = c.maxX + radius;
          else if (minD === dt) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }
}
