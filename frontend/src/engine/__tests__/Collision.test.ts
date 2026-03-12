import { describe, it, expect } from 'vitest';
import { intersects, shouldCheck, checkCollisions } from '../Collision.ts';
import type { AABB, Collidable, CollisionLayer } from '../types.ts';

describe('intersects', () => {
  it('returns true for overlapping AABBs', () => {
    const a: AABB = { x: 0, y: 0, w: 10, h: 10 };
    const b: AABB = { x: 5, y: 5, w: 10, h: 10 };
    expect(intersects(a, b)).toBe(true);
  });

  it('returns true for fully contained AABB', () => {
    const a: AABB = { x: 0, y: 0, w: 20, h: 20 };
    const b: AABB = { x: 5, y: 5, w: 5, h: 5 };
    expect(intersects(a, b)).toBe(true);
  });

  it('returns false for non-overlapping AABBs', () => {
    const a: AABB = { x: 0, y: 0, w: 10, h: 10 };
    const b: AABB = { x: 20, y: 20, w: 10, h: 10 };
    expect(intersects(a, b)).toBe(false);
  });

  it('returns false for edge-touching AABBs (not overlapping)', () => {
    const a: AABB = { x: 0, y: 0, w: 10, h: 10 };
    const b: AABB = { x: 10, y: 0, w: 10, h: 10 };
    expect(intersects(a, b)).toBe(false);
  });

  it('returns false for zero-width AABB', () => {
    const a: AABB = { x: 5, y: 5, w: 0, h: 10 };
    const b: AABB = { x: 0, y: 0, w: 10, h: 10 };
    expect(intersects(a, b)).toBe(false);
  });

  it('returns false for zero-height AABB', () => {
    const a: AABB = { x: 0, y: 0, w: 10, h: 0 };
    const b: AABB = { x: 0, y: 0, w: 10, h: 10 };
    expect(intersects(a, b)).toBe(false);
  });

  it('handles negative coordinates', () => {
    const a: AABB = { x: -5, y: -5, w: 10, h: 10 };
    const b: AABB = { x: 0, y: 0, w: 10, h: 10 };
    expect(intersects(a, b)).toBe(true);
  });
});

describe('shouldCheck', () => {
  it('returns true for PLAYER vs ENEMY', () => {
    expect(shouldCheck('PLAYER', 'ENEMY')).toBe(true);
  });

  it('returns true for ENEMY vs PLAYER (symmetric)', () => {
    expect(shouldCheck('ENEMY', 'PLAYER')).toBe(true);
  });

  it('returns true for PLAYER vs ENEMY_PROJECTILE', () => {
    expect(shouldCheck('PLAYER', 'ENEMY_PROJECTILE')).toBe(true);
  });

  it('returns true for PLAYER vs PICKUP', () => {
    expect(shouldCheck('PLAYER', 'PICKUP')).toBe(true);
  });

  it('returns true for PLAYER_PROJECTILE vs ENEMY', () => {
    expect(shouldCheck('PLAYER_PROJECTILE', 'ENEMY')).toBe(true);
  });

  it('returns false for PLAYER vs PLAYER_PROJECTILE', () => {
    expect(shouldCheck('PLAYER', 'PLAYER_PROJECTILE')).toBe(false);
  });

  it('returns false for ENEMY vs ENEMY_PROJECTILE', () => {
    expect(shouldCheck('ENEMY', 'ENEMY_PROJECTILE')).toBe(false);
  });

  it('returns false for same layer', () => {
    expect(shouldCheck('PLAYER', 'PLAYER')).toBe(false);
  });
});

describe('checkCollisions', () => {
  const makeCollidable = (
    x: number, y: number, w: number, h: number, layer: CollisionLayer,
  ): Collidable => ({ bounds: { x, y, w, h }, layer });

  it('returns colliding pairs that should be checked', () => {
    const player = makeCollidable(0, 0, 10, 10, 'PLAYER');
    const enemy = makeCollidable(5, 5, 10, 10, 'ENEMY');
    const result = checkCollisions([player, enemy]);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual([player, enemy]);
  });

  it('returns empty for non-overlapping entities', () => {
    const player = makeCollidable(0, 0, 10, 10, 'PLAYER');
    const enemy = makeCollidable(50, 50, 10, 10, 'ENEMY');
    expect(checkCollisions([player, enemy])).toHaveLength(0);
  });

  it('skips pairs that should not be checked', () => {
    const player = makeCollidable(0, 0, 10, 10, 'PLAYER');
    const bullet = makeCollidable(5, 5, 2, 2, 'PLAYER_PROJECTILE');
    expect(checkCollisions([player, bullet])).toHaveLength(0);
  });

  it('handles multiple collision pairs', () => {
    const player = makeCollidable(5, 5, 10, 10, 'PLAYER');
    const enemy1 = makeCollidable(0, 0, 10, 10, 'ENEMY');
    const enemy2 = makeCollidable(10, 10, 10, 10, 'ENEMY');
    const result = checkCollisions([player, enemy1, enemy2]);
    expect(result).toHaveLength(2);
  });

  it('returns empty for empty input', () => {
    expect(checkCollisions([])).toHaveLength(0);
  });

  it('returns empty for single entity', () => {
    const player = makeCollidable(0, 0, 10, 10, 'PLAYER');
    expect(checkCollisions([player])).toHaveLength(0);
  });
});
