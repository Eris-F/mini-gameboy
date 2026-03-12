import type { CollisionLayer, ParticleConfig } from './types.ts';

// ── Screen ──

export const SCREEN_WIDTH = 256;
export const SCREEN_HEIGHT = 224;

// ── Timing ──

export const TICK_RATE = 1 / 60;
export const MAX_FRAME_TIME = 0.25;

// ── Particles ──

export const PARTICLE_POOL_SIZE = 200;

// ── Collision layer pairs that should be checked ──

const COLLISION_PAIRS: readonly (readonly [CollisionLayer, CollisionLayer])[] = [
  ['PLAYER', 'ENEMY'],
  ['PLAYER', 'ENEMY_PROJECTILE'],
  ['PLAYER', 'PICKUP'],
  ['PLAYER_PROJECTILE', 'ENEMY'],
] as const;

const collisionPairSet = new Set<string>(
  COLLISION_PAIRS.flatMap(([a, b]) => [`${a}:${b}`, `${b}:${a}`]),
);

export function shouldCheckLayers(a: CollisionLayer, b: CollisionLayer): boolean {
  return collisionPairSet.has(`${a}:${b}`);
}

// ── Particle Presets ──

export const PARTICLE_PRESETS: Readonly<Record<string, ParticleConfig>> = {
  EXPLOSION: {
    count: 25,
    speed: [20, 60],
    life: [15, 30],
    size: [2, 4],
    colors: ['#ff4444', '#ff8800', '#ffcc00'],
    gravity: 0.5,
    spread: Math.PI * 2,
    angle: 0,
  },
  SPARKLE: {
    count: 7,
    speed: [5, 15],
    life: [10, 20],
    size: [1, 3],
    colors: ['#ffffff', '#ffff88'],
    gravity: 0,
    spread: Math.PI * 2,
    angle: 0,
  },
  TRAIL: {
    count: 2,
    speed: [10, 20],
    life: [5, 10],
    size: [1, 2],
    colors: ['#aaaaaa'],
    gravity: 0,
    spread: Math.PI / 4,
    angle: Math.PI,
  },
  SCREEN_CLEAR: {
    count: 65,
    speed: [30, 80],
    life: [30, 60],
    size: [2, 5],
    colors: ['#ff4444', '#44ff44', '#4444ff', '#ffff44', '#ff44ff'],
    gravity: 0.3,
    spread: Math.PI * 2,
    angle: 0,
  },
  HIT_FLASH: {
    count: 4,
    speed: [40, 80],
    life: [3, 5],
    size: [2, 3],
    colors: ['#ffffff'],
    gravity: 0,
    spread: Math.PI * 2,
    angle: 0,
  },
} as const;
