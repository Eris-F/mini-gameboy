export type {
  Action,
  InputState,
  GamePhase,
  GameState,
  GameMetadata,
  Game,
  AABB,
  CollisionLayer,
  Collidable,
  Particle,
  ParticlePreset,
  ParticleConfig,
  SpriteRect,
  SpriteAtlasEntry,
  SpriteAtlas,
  SpriteAnimationDef,
  SpriteAnimation,
  EngineCallbacks,
  CameraState,
} from './types.ts';

export {
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  TICK_RATE,
  MAX_FRAME_TIME,
  PARTICLE_POOL_SIZE,
  shouldCheckLayers,
  PARTICLE_PRESETS,
} from './constants.ts';

export { intersects, shouldCheck, checkCollisions } from './Collision.ts';
export { createStateMachine } from './StateMachine.ts';
export type { StateMachine } from './StateMachine.ts';
export { createInputManager } from './InputManager.ts';
export type { InputManager } from './InputManager.ts';
export { createParticleSystem } from './Particles.ts';
export type { ParticleSystem } from './Particles.ts';
export { createSpriteSheet, createAnimationPlayer } from './SpriteSheet.ts';
export type { SpriteSheet, AnimationPlayer } from './SpriteSheet.ts';
export { createRenderer } from './Renderer.ts';
export type { Renderer, RendererOptions } from './Renderer.ts';
export { createEngine } from './Engine.ts';
export type { Engine } from './Engine.ts';

// Audio
export {
  createSoundEngine,
  playBootChime,
  BOOT_CHIME_DURATION,
  BANTHA_BAKER_PALETTE,
} from './audio/index.ts';
export type {
  SoundEngine,
  Note,
  SoundDef,
  GameSoundPalette,
  SequenceHandle,
  DrumType,
} from './audio/index.ts';
