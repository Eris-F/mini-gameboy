import { describe, it, expect } from 'vitest';
import { createSpriteSheet, createAnimationPlayer } from '../SpriteSheet.ts';
import type { SpriteAtlas, SpriteAnimation } from '../types.ts';

function makeMockImage(): HTMLImageElement {
  const img = new Image();
  Object.defineProperty(img, 'width', { value: 256 });
  Object.defineProperty(img, 'height', { value: 256 });
  return img;
}

const TEST_ATLAS: SpriteAtlas = {
  sprites: [
    { name: 'player_idle', rect: { x: 0, y: 0, w: 16, h: 16 } },
    { name: 'player_walk1', rect: { x: 16, y: 0, w: 16, h: 16 } },
    { name: 'player_walk2', rect: { x: 32, y: 0, w: 16, h: 16 } },
    { name: 'enemy', rect: { x: 48, y: 0, w: 16, h: 16 } },
  ],
  animations: {
    player_walk: {
      frames: ['player_walk1', 'player_walk2'],
      frameDuration: 6,
      loop: true,
    },
    player_die: {
      frames: ['player_idle', 'player_walk1'],
      frameDuration: 10,
      loop: false,
    },
  },
};

describe('SpriteSheet', () => {
  it('getSprite returns correct rect', () => {
    const sheet = createSpriteSheet(makeMockImage(), TEST_ATLAS);
    const rect = sheet.getSprite('player_idle');
    expect(rect).toEqual({ x: 0, y: 0, w: 16, h: 16 });
  });

  it('getSprite throws for unknown name', () => {
    const sheet = createSpriteSheet(makeMockImage(), TEST_ATLAS);
    expect(() => sheet.getSprite('nonexistent')).toThrow(/nonexistent/);
  });

  it('getAnimation returns resolved SpriteAnimation', () => {
    const sheet = createSpriteSheet(makeMockImage(), TEST_ATLAS);
    const anim = sheet.getAnimation('player_walk');
    expect(anim.frames).toHaveLength(2);
    expect(anim.frames[0]).toEqual({ x: 16, y: 0, w: 16, h: 16 });
    expect(anim.frames[1]).toEqual({ x: 32, y: 0, w: 16, h: 16 });
    expect(anim.frameDuration).toBe(6);
    expect(anim.loop).toBe(true);
  });

  it('getAnimation throws for unknown name', () => {
    const sheet = createSpriteSheet(makeMockImage(), TEST_ATLAS);
    expect(() => sheet.getAnimation('nonexistent')).toThrow(/nonexistent/);
  });
});

describe('AnimationPlayer', () => {
  function makeAnimation(loop: boolean): SpriteAnimation {
    return {
      frames: [
        { x: 0, y: 0, w: 16, h: 16 },
        { x: 16, y: 0, w: 16, h: 16 },
        { x: 32, y: 0, w: 16, h: 16 },
      ],
      frameDuration: 3,
      loop,
    };
  }

  it('starts at frame 0', () => {
    const player = createAnimationPlayer(makeAnimation(true));
    expect(player.currentFrame).toEqual({ x: 0, y: 0, w: 16, h: 16 });
  });

  it('advances frame after frameDuration ticks', () => {
    const player = createAnimationPlayer(makeAnimation(true));
    player.tick();
    player.tick();
    expect(player.currentFrame).toEqual({ x: 0, y: 0, w: 16, h: 16 }); // still frame 0
    player.tick(); // 3rd tick
    expect(player.currentFrame).toEqual({ x: 16, y: 0, w: 16, h: 16 }); // frame 1
  });

  it('loops when loop is true', () => {
    const player = createAnimationPlayer(makeAnimation(true));
    // Advance through all 3 frames (3 ticks each = 9 ticks)
    for (let i = 0; i < 9; i++) player.tick();
    // Should loop back to frame 0
    expect(player.currentFrame).toEqual({ x: 0, y: 0, w: 16, h: 16 });
  });

  it('stops at last frame when loop is false', () => {
    const player = createAnimationPlayer(makeAnimation(false));
    // Advance past all frames
    for (let i = 0; i < 20; i++) player.tick();
    // Should stay at last frame
    expect(player.currentFrame).toEqual({ x: 32, y: 0, w: 16, h: 16 });
  });

  it('reset returns to frame 0', () => {
    const player = createAnimationPlayer(makeAnimation(true));
    for (let i = 0; i < 5; i++) player.tick();
    player.reset();
    expect(player.currentFrame).toEqual({ x: 0, y: 0, w: 16, h: 16 });
  });
});
