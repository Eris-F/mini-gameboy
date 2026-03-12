import type { AABB, Collidable } from './types.ts';
import { shouldCheckLayers } from './constants.ts';
import type { CollisionLayer } from './types.ts';

export function intersects(a: AABB, b: AABB): boolean {
  if (a.w <= 0 || a.h <= 0 || b.w <= 0 || b.h <= 0) return false;
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function shouldCheck(layerA: CollisionLayer, layerB: CollisionLayer): boolean {
  return shouldCheckLayers(layerA, layerB);
}

export function checkCollisions(
  entities: readonly Collidable[],
): ReadonlyArray<readonly [Collidable, Collidable]> {
  const pairs: (readonly [Collidable, Collidable])[] = [];

  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const a = entities[i]!;
      const b = entities[j]!;
      if (shouldCheck(a.layer, b.layer) && intersects(a.bounds, b.bounds)) {
        pairs.push([a, b] as const);
      }
    }
  }

  return pairs;
}
