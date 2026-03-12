import type { SpriteAtlas, SpriteRect, SpriteAnimation } from './types.ts';

export interface SpriteSheet {
  readonly image: HTMLImageElement;
  getSprite(name: string): SpriteRect;
  getAnimation(name: string): SpriteAnimation;
  drawSprite(
    ctx: CanvasRenderingContext2D,
    name: string,
    dx: number,
    dy: number,
    flip?: boolean,
  ): void;
}

export interface AnimationPlayer {
  tick(): void;
  reset(): void;
  readonly currentFrame: SpriteRect;
}

export function createSpriteSheet(image: HTMLImageElement, atlas: SpriteAtlas): SpriteSheet {
  const spriteMap = new Map<string, SpriteRect>();
  for (const entry of atlas.sprites) {
    spriteMap.set(entry.name, entry.rect);
  }

  function resolveSprite(name: string): SpriteRect {
    const rect = spriteMap.get(name);
    if (!rect) throw new Error(`Sprite not found: ${name}`);
    return rect;
  }

  return {
    image,

    getSprite(name: string): SpriteRect {
      return resolveSprite(name);
    },

    getAnimation(name: string): SpriteAnimation {
      const def = atlas.animations[name];
      if (!def) throw new Error(`Animation not found: ${name}`);
      return {
        frames: def.frames.map(resolveSprite),
        frameDuration: def.frameDuration,
        loop: def.loop,
      };
    },

    drawSprite(
      ctx: CanvasRenderingContext2D,
      name: string,
      dx: number,
      dy: number,
      flip = false,
    ): void {
      const rect = resolveSprite(name);
      if (flip) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h, -dx - rect.w, dy, rect.w, rect.h);
        ctx.restore();
      } else {
        ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h, dx, dy, rect.w, rect.h);
      }
    },
  };
}

export function createAnimationPlayer(animation: SpriteAnimation): AnimationPlayer {
  let frameIndex = 0;
  let tickCount = 0;

  return {
    get currentFrame(): SpriteRect {
      return animation.frames[frameIndex]!;
    },

    tick(): void {
      tickCount++;
      if (tickCount >= animation.frameDuration) {
        tickCount = 0;
        if (frameIndex < animation.frames.length - 1) {
          frameIndex++;
        } else if (animation.loop) {
          frameIndex = 0;
        }
      }
    },

    reset(): void {
      frameIndex = 0;
      tickCount = 0;
    },
  };
}
