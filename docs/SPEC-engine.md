# SPEC-engine.md — Game Engine Specification

## Overview

Shared game engine at `frontend/src/engine/` powering all 7 arcade games. Pure Canvas 2D, no framework dependencies. NES resolution (256x224), fixed 60Hz timestep with variable render.

---

## Module Map

| Module | Purpose |
|---|---|
| `types.ts` | All shared interfaces and type definitions |
| `constants.ts` | Engine-wide constants |
| `Collision.ts` | AABB intersection + collision layer filtering |
| `StateMachine.ts` | Game phase transitions with validation |
| `InputManager.ts` | Keyboard + touch input normalization |
| `Particles.ts` | Pool-based particle system with presets |
| `SpriteSheet.ts` | Atlas loading, frame-based animation |
| `Renderer.ts` | Offscreen canvas, camera effects, drawing helpers |
| `Engine.ts` | Game loop orchestrator, mount/unmount lifecycle |
| `index.ts` | Barrel export |

---

## 1. Types (`types.ts`)

### Input

```typescript
type Action = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'ACTION_A' | 'ACTION_B' | 'START';

interface InputState {
  readonly LEFT: boolean;
  readonly RIGHT: boolean;
  readonly UP: boolean;
  readonly DOWN: boolean;
  readonly ACTION_A: boolean;
  readonly ACTION_B: boolean;
  readonly START: boolean;
  readonly justPressed: ReadonlySet<Action>;
}
```

### Game States

```typescript
type GamePhase = 'TITLE' | 'READY' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'COMPLETE';

interface GameState {
  readonly score: number;
  readonly level: number;
  readonly lives: number;
  readonly phase: GamePhase;
}
```

### Game Interface (Core Contract)

```typescript
interface GameMetadata {
  readonly id: number;          // 1-7
  readonly name: string;
  readonly color: string;       // hex color for cartridge
  readonly tagline: string;
  readonly controls: string;    // display string
  readonly maxScore: number;
  readonly minDurationS: number;
}

interface Game {
  readonly metadata: GameMetadata;
  init(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  update(dt: number, input: InputState): void;
  render(ctx: CanvasRenderingContext2D): void;
  reset(): void;
  getState(): GameState;
  destroy(): void;
}
```

**Rules:**
- Games never import React, never call fetch, never touch DOM directly
- Games receive `dt` in seconds (fixed at 1/60)
- Games render to the provided `ctx` (offscreen canvas owned by Renderer)
- `getState()` must be pure — no side effects
- `destroy()` releases any resources (timers, audio refs)

### Collision

```typescript
interface AABB {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

type CollisionLayer = 'PLAYER' | 'PLAYER_PROJECTILE' | 'ENEMY' | 'ENEMY_PROJECTILE' | 'PICKUP';

interface Collidable {
  readonly bounds: AABB;
  readonly layer: CollisionLayer;
}
```

### Particles

```typescript
interface Particle {
  x: number;  // Mutable — pool recycling, zero-GC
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

type ParticlePreset = 'EXPLOSION' | 'SPARKLE' | 'TRAIL' | 'SCREEN_CLEAR' | 'HIT_FLASH';

interface ParticleConfig {
  readonly count: number;
  readonly speed: readonly [number, number];     // [min, max]
  readonly life: readonly [number, number];       // [min, max] in ticks
  readonly size: readonly [number, number];       // [min, max] in px
  readonly colors: readonly string[];
  readonly gravity: number;
  readonly spread: number;                        // radians, 0 = directional, PI*2 = radial
  readonly angle: number;                         // base angle in radians
}
```

### Sprites

```typescript
interface SpriteRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface SpriteAtlasEntry {
  readonly name: string;
  readonly rect: SpriteRect;
}

interface SpriteAtlas {
  readonly sprites: readonly SpriteAtlasEntry[];
  readonly animations: Readonly<Record<string, SpriteAnimationDef>>;
}

interface SpriteAnimationDef {
  readonly frames: readonly string[];    // sprite names
  readonly frameDuration: number;        // ticks at 60fps
  readonly loop: boolean;
}

interface SpriteAnimation {
  readonly frames: readonly SpriteRect[];
  readonly frameDuration: number;
  readonly loop: boolean;
}
```

### Engine Callbacks

```typescript
interface EngineCallbacks {
  onScoreUpdate?(score: number, level: number, lives: number): void;
  onGameOver?(finalScore: number, levelReached: number): void;
  onComplete?(gameId: number, finalScore: number): void;
  onPause?(): void;
  onResume?(): void;
}
```

### Camera

```typescript
interface CameraState {
  readonly shakeIntensity: number;
  readonly shakeDuration: number;
  readonly shakeElapsed: number;
  readonly flashColor: string | null;
  readonly flashDuration: number;
  readonly flashElapsed: number;
}
```

---

## 2. Constants (`constants.ts`)

```typescript
SCREEN_WIDTH = 256
SCREEN_HEIGHT = 224
TICK_RATE = 1 / 60          // ~16.67ms
MAX_FRAME_TIME = 0.25       // spiral-of-death guard (caps at 15 ticks/frame)
PARTICLE_POOL_SIZE = 200
```

---

## 3. Input Mapping Table

| Key(s) | Action |
|---|---|
| ArrowLeft, a | LEFT |
| ArrowRight, d | RIGHT |
| ArrowUp, w | UP |
| ArrowDown, s | DOWN |
| z, Space | ACTION_A |
| x | ACTION_B |
| Enter | START |

### Touch Zones (Phase 4)

D-pad on bottom-left, A/B buttons on bottom-right. START centered. Exact zones defined in Hub UI phase.

---

## 4. Collision Layer Matrix

Checked pairs (symmetric):

| Layer A | Layer B |
|---|---|
| PLAYER | ENEMY |
| PLAYER | ENEMY_PROJECTILE |
| PLAYER | PICKUP |
| PLAYER_PROJECTILE | ENEMY |

All other combinations are NOT checked.

---

## 5. State Machine Transitions

| From | To | Trigger |
|---|---|---|
| TITLE | READY | START pressed |
| READY | PLAYING | After countdown (game-managed) |
| PLAYING | PAUSED | START pressed |
| PAUSED | PLAYING | START pressed |
| PLAYING | GAME_OVER | lives === 0 |
| PLAYING | COMPLETE | game-specific condition |
| GAME_OVER | TITLE | START pressed (after delay) |
| COMPLETE | TITLE | START pressed (after delay) |

Invalid transitions are rejected (return false).

---

## 6. Particle Presets

| Preset | Count | Speed | Life (ticks) | Colors | Gravity | Spread |
|---|---|---|---|---|---|---|
| EXPLOSION | 20-30 | 20-60 | 15-30 | warm (red/orange/yellow) | 0.5 | 2π (radial) |
| SPARKLE | 5-10 | 5-15 | 10-20 | white/yellow | 0 | 2π |
| TRAIL | 1-3 | 10-20 | 5-10 | game-specific | 0 | π/4 |
| SCREEN_CLEAR | 50-80 | 30-80 | 30-60 | mixed bright | 0.3 | 2π |
| HIT_FLASH | 3-5 | 40-80 | 3-5 | white | 0 | 2π |

---

## 7. Module APIs

### Collision

```
intersects(a: AABB, b: AABB): boolean
shouldCheck(layerA: CollisionLayer, layerB: CollisionLayer): boolean
checkCollisions(entities: readonly Collidable[]): ReadonlyArray<readonly [Collidable, Collidable]>
```

### StateMachine

```
createStateMachine(initial?: GamePhase): StateMachine
  .current: GamePhase
  .transition(to: GamePhase): boolean
  .canTransition(to: GamePhase): boolean
  .onEnter(phase: GamePhase, cb: () => void): void
  .onExit(phase: GamePhase, cb: () => void): void
  .reset(): void
```

### InputManager

```
createInputManager(): InputManager
  .attach(target: EventTarget): void
  .detach(): void
  .getState(): InputState
  .consumeFrame(): void
```

### ParticleSystem

```
createParticleSystem(poolSize?: number): ParticleSystem
  .emit(x, y, preset: ParticlePreset, count?: number): void
  .emitCustom(x, y, config: ParticleConfig): void
  .update(dt: number): void
  .render(ctx: CanvasRenderingContext2D): void
  .clear(): void
  .activeCount: number
```

### SpriteSheet

```
createSpriteSheet(image: HTMLImageElement, atlas: SpriteAtlas): SpriteSheet
  .getSprite(name: string): SpriteRect
  .getAnimation(name: string): SpriteAnimation
  .drawSprite(ctx, name, dx, dy, flip?): void

createAnimationPlayer(animation: SpriteAnimation): AnimationPlayer
  .tick(): void
  .reset(): void
  .currentFrame: SpriteRect
```

### Renderer

```
createRenderer(width?: number, height?: number): Renderer
  .attachCanvas(canvas: HTMLCanvasElement): void
  .beginFrame(): void
  .endFrame(): void
  .clear(color: string): void
  .drawRect(x, y, w, h, color): void
  .drawSprite(sheet, name, x, y, flip?): void
  .drawText(text, x, y, color, size?): void
  .shake(intensity, duration): void
  .flash(color, duration): void
  .updateCamera(dt: number): void
  .ctx: CanvasRenderingContext2D
```

### Engine

```
createEngine(): Engine
  .mount(canvas: HTMLCanvasElement, game: Game, callbacks?: EngineCallbacks): void
  .unmount(): void
  .pause(): void
  .resume(): void
  .isRunning: boolean
```

---

## 8. Fixed Timestep Implementation

```
accumulator = 0

onFrame(timestamp):
  frameTime = min(timestamp - lastTime, MAX_FRAME_TIME)
  lastTime = timestamp
  accumulator += frameTime

  while accumulator >= TICK_RATE:
    input = inputManager.getState()
    game.update(TICK_RATE, input)
    inputManager.consumeFrame()
    accumulator -= TICK_RATE
    pollState()  // check for phase changes, fire callbacks

  renderer.beginFrame()
  game.render(renderer.ctx)
  renderer.endFrame()
  rafId = requestAnimationFrame(onFrame)
```

---

## 9. Design Constraints

- **No audio in engine** — Audio engine is Phase 2, separate module
- **No React imports** — engine is pure TypeScript + Canvas
- **No fetch/DOM** — except InputManager event listeners and Renderer canvas ops
- **Particle mutation** — deliberate exception to immutability for zero-GC pool
- **Touch input** — stubbed in Phase 1, implemented in Phase 4
- **Bitmap font** — use `ctx.fillText()` placeholder, spritesheet font added later
