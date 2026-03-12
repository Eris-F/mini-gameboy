// ── Input ──

export type Action = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'ACTION_A' | 'ACTION_B' | 'START';

export interface InputState {
  readonly LEFT: boolean;
  readonly RIGHT: boolean;
  readonly UP: boolean;
  readonly DOWN: boolean;
  readonly ACTION_A: boolean;
  readonly ACTION_B: boolean;
  readonly START: boolean;
  readonly justPressed: ReadonlySet<Action>;
}

// ── Game States ──

export type GamePhase = 'TITLE' | 'READY' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'COMPLETE';

export interface GameState {
  readonly score: number;
  readonly level: number;
  readonly lives: number;
  readonly phase: GamePhase;
}

// ── Game Interface (Core Contract) ──

export interface GameMetadata {
  readonly id: number;
  readonly name: string;
  readonly color: string;
  readonly tagline: string;
  readonly controls: string;
  readonly maxScore: number;
  readonly minDurationS: number;
}

export interface Game {
  readonly metadata: GameMetadata;
  init(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  update(dt: number, input: InputState): void;
  render(ctx: CanvasRenderingContext2D): void;
  reset(): void;
  getState(): GameState;
  destroy(): void;
  setSoundEngine?(engine: import('./audio/types.ts').SoundEngine): void;
}

// ── Collision ──

export interface AABB {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type CollisionLayer = 'PLAYER' | 'PLAYER_PROJECTILE' | 'ENEMY' | 'ENEMY_PROJECTILE' | 'PICKUP';

export interface Collidable {
  readonly bounds: AABB;
  readonly layer: CollisionLayer;
}

// ── Particles ──

export interface Particle {
  x: number;   // Mutable: pool recycling for zero-GC in hot loop
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
  active: boolean;
}

export type ParticlePreset = 'EXPLOSION' | 'SPARKLE' | 'TRAIL' | 'SCREEN_CLEAR' | 'HIT_FLASH';

export interface ParticleConfig {
  readonly count: number;
  readonly speed: readonly [number, number];
  readonly life: readonly [number, number];
  readonly size: readonly [number, number];
  readonly colors: readonly string[];
  readonly gravity: number;
  readonly spread: number;
  readonly angle: number;
}

// ── Sprites ──

export interface SpriteRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface SpriteAtlasEntry {
  readonly name: string;
  readonly rect: SpriteRect;
}

export interface SpriteAtlas {
  readonly sprites: readonly SpriteAtlasEntry[];
  readonly animations: Readonly<Record<string, SpriteAnimationDef>>;
}

export interface SpriteAnimationDef {
  readonly frames: readonly string[];
  readonly frameDuration: number;
  readonly loop: boolean;
}

export interface SpriteAnimation {
  readonly frames: readonly SpriteRect[];
  readonly frameDuration: number;
  readonly loop: boolean;
}

// ── Engine Callbacks ──

export interface EngineCallbacks {
  onScoreUpdate?(score: number, level: number, lives: number): void;
  onGameOver?(finalScore: number, levelReached: number): void;
  onComplete?(gameId: number, finalScore: number): void;
  onPause?(): void;
  onResume?(): void;
}

// ── Camera ──

export interface CameraState {
  readonly shakeIntensity: number;
  readonly shakeDuration: number;
  readonly shakeElapsed: number;
  readonly flashColor: string | null;
  readonly flashDuration: number;
  readonly flashElapsed: number;
}
