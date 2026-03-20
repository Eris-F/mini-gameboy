# Games & Tech Stack Implementation Plan

## Overview

This document specifies the complete technical implementation for the 12 mini-games, the shared game engine, the CRT rendering pipeline, the backend API, the audio system, and the build order. Every game runs as pure Canvas 2D at 256x224, managed by a shared engine, rendered onto the 3D cabinet's screen mesh.

---

## Tech Stack — Complete Dependency List

### Frontend (`frontend/package.json`)

| Package | Version | Purpose |
|---------|---------|---------|
| react | ^18.3.1 | UI framework |
| react-dom | ^18.3.1 | DOM rendering |
| @react-three/fiber | ^8.17.0 | Three.js React renderer |
| @react-three/drei | ^9.114.0 | R3F helpers (useGLTF, OrbitControls, etc.) |
| three | ^0.170.0 | 3D engine |
| zustand | ^5.0.0 | State management |
| typescript | ^5.7.0 | Type checking |
| vite | ^6.0.0 | Build tool |
| vitest | ^2.1.0 | Testing |
| @testing-library/react | ^16.0.0 | Component testing |
| jsdom | ^25.0.0 | DOM environment for tests |
| eslint | ^9.0.0 | Linting |

### Backend (`backend/requirements.txt`)

| Package | Version | Purpose |
|---------|---------|---------|
| fastapi | >=0.115.0 | API framework |
| uvicorn[standard] | >=0.34.0 | ASGI server |
| sqlalchemy[asyncio] | >=2.0.36 | Async ORM |
| asyncpg | >=0.30.0 | PostgreSQL async driver |
| alembic | >=1.14.0 | Migrations |
| pydantic | >=2.10.0 | Schema validation |
| pydantic-settings | >=2.6.0 | Config from env |
| python-dotenv | >=1.0.0 | .env loading |
| httpx | >=0.28.0 | Testing HTTP client |
| pytest | >=8.3.0 | Testing |
| pytest-asyncio | >=0.24.0 | Async test support |

### Infrastructure

| Component | Version | Config File |
|-----------|---------|-------------|
| Docker Compose | v2 | docker-compose.yml |
| PostgreSQL | 16 | docker-compose.yml |
| Caddy | 2.8 | Caddyfile |
| Node | 22 LTS | frontend Dockerfile |
| Python | 3.12 | backend Dockerfile |

---

## Shared Game Engine Architecture

### Core Interfaces

```typescript
// Resolution constant
const SCREEN_WIDTH = 256;
const SCREEN_HEIGHT = 224;
const FPS = 60;
const FRAME_TIME = 1000 / FPS; // 16.667ms

// Every game implements this interface
interface Game {
  readonly id: string;
  readonly name: string;
  init(engine: Engine): void;
  update(dt: number): void;       // dt in seconds (fixed: 1/60)
  render(renderer: Renderer): void;
  destroy(): void;
  onInput(input: InputEvent): void;
}

// Engine provided to games
interface Engine {
  readonly renderer: Renderer;
  readonly input: InputManager;
  readonly audio: SoundEngine;
  readonly particles: ParticleSystem;
  readonly collision: CollisionSystem;
  readonly stateMachine: StateMachine;
}

// Input events
type InputAction = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start';
interface InputEvent {
  readonly action: InputAction;
  readonly type: 'press' | 'release';
}

// Entity base
interface Entity {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly active: boolean;
}

// Sprite definition
interface Sprite {
  readonly sx: number;  // source X in spritesheet
  readonly sy: number;  // source Y in spritesheet
  readonly sw: number;  // source width
  readonly sh: number;  // source height
}
```

### Game Loop (Fixed Timestep)

```
Every frame:
  1. accumulator += realDeltaTime
  2. While accumulator >= FRAME_TIME:
     a. Process input queue
     b. game.update(1/60)
     c. particles.update(1/60)
     d. accumulator -= FRAME_TIME
  3. game.render(renderer)
  4. particles.render(renderer)
  5. Mark canvas texture dirty
```

Maximum 3 catch-up frames per real frame to prevent spiral of death.

### Input Manager

Maps both keyboard and touch to the 7 `InputAction` values.

**Keyboard Mapping:**
| Key | Action |
|-----|--------|
| ArrowUp / W | up |
| ArrowDown / S | down |
| ArrowLeft / A | left |
| ArrowRight / D | right |
| Z / Space | a |
| X / Shift | b |
| Enter | start |

**Touch Controls:**
A virtual gamepad overlay rendered as a React component on top of the R3F canvas:
- **D-pad:** Bottom-left, 120px, semi-transparent (#ffffff20)
- **A button:** Bottom-right, 56px, #ff336680
- **B button:** 56px, #33ccff80, to the left of A
- **Start:** Top-right corner, small text button

Touch controls only appear when in close-up camera mode (playing a game).

### Renderer (Canvas 2D Wrapper)

```typescript
interface Renderer {
  clear(color?: string): void;
  drawRect(x: number, y: number, w: number, h: number, color: string): void;
  drawSprite(sprite: Sprite, x: number, y: number, flipX?: boolean): void;
  drawText(text: string, x: number, y: number, color: string, size?: number): void;
  drawCircle(x: number, y: number, radius: number, color: string): void;
  drawLine(x1: number, y1: number, x2: number, y2: number, color: string): void;
  getCanvas(): HTMLCanvasElement;
  setPixelFont(font: string): void;
}
```

Font: Built-in pixel font rendered via Canvas 2D `fillText` with `image-rendering: pixelated`. Font family: monospace at 8px base size.

### Collision System (AABB)

```typescript
interface CollisionSystem {
  checkOverlap(a: Entity, b: Entity): boolean;
  checkOverlapGroup(entity: Entity, group: readonly Entity[]): Entity | null;
  checkBounds(entity: Entity, bounds: Rect): boolean;
}
```

Simple axis-aligned bounding box checks. No spatial partitioning needed at this scale (< 100 entities per game).

### Particle System (Object Pool)

Pool of 200 particles, pre-allocated. No GC pressure.

```typescript
interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string;
  size: number;
}

interface ParticleSystem {
  emit(config: ParticleConfig): void;  // Spawn N particles
  update(dt: number): void;
  render(renderer: Renderer): void;
  clear(): void;
}

interface ParticleConfig {
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly speed: number;
  readonly spread: number;       // Angle spread in radians
  readonly life: number;         // Seconds
  readonly color: string | readonly string[];
  readonly size: number;
  readonly gravity?: number;
}
```

### State Machine

```typescript
type StateId = string;

interface State {
  enter?(): void;
  update?(dt: number): void;
  render?(renderer: Renderer): void;
  exit?(): void;
  onInput?(input: InputEvent): void;
}

interface StateMachine {
  addState(id: StateId, state: State): void;
  transition(id: StateId): void;
  update(dt: number): void;
  render(renderer: Renderer): void;
  onInput(input: InputEvent): void;
  getCurrentState(): StateId;
}
```

Common states for all games: `title`, `playing`, `paused`, `gameOver`, `complete`.

---

## CRT Rendering Pipeline

### Data Flow

```
Game Canvas (256x224)
       │
       ▼
CanvasTexture (THREE.CanvasTexture)
       │
       ▼
CRT ShaderMaterial (on CRT_Screen mesh)
       │  uniforms: tDiffuse, scanlines, curvature, etc.
       │
       ▼
Rendered on 3D screen mesh
```

### Implementation Steps

1. Create an offscreen `<canvas>` element: `256 x 224`, not attached to DOM
2. Games render to this canvas via the `Renderer` wrapper
3. In the R3F component, create `new THREE.CanvasTexture(canvas)`
4. Set `texture.magFilter = THREE.NearestFilter` (pixelated upscale, no smoothing)
5. Set `texture.minFilter = THREE.NearestFilter`
6. Create a custom `ShaderMaterial` with the CRT shader (vertex + fragment)
7. Assign to the `CRT_Screen` mesh found in the GLB
8. In the R3F `useFrame` loop: set `texture.needsUpdate = true`

### CRT Shader GLSL (Fragment)

```glsl
uniform sampler2D tDiffuse;
uniform float uScanlineIntensity;  // 0.15
uniform float uScanlineCount;      // 224.0
uniform float uCurvature;          // 0.03
uniform float uVignette;           // 0.3
uniform float uBrightness;         // 1.2
uniform float uGlowStrength;       // 0.08
uniform float uFlicker;            // 0.0 - 1.0
uniform float uTime;

varying vec2 vUv;

vec2 curveUV(vec2 uv) {
    uv = uv * 2.0 - 1.0;
    uv *= 1.0 + pow(abs(uv.yx), vec2(2.0)) * uCurvature;
    uv = uv * 0.5 + 0.5;
    return uv;
}

void main() {
    vec2 uv = curveUV(vUv);

    // Out of bounds = black
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    // Chromatic aberration
    float offset = 0.002;
    float r = texture2D(tDiffuse, uv + vec2(offset, 0.0)).r;
    float g = texture2D(tDiffuse, uv).g;
    float b = texture2D(tDiffuse, uv - vec2(offset, 0.0)).b;
    vec3 color = vec3(r, g, b);

    // Scanlines
    float scanline = sin(uv.y * uScanlineCount * 3.14159) * 0.5 + 0.5;
    color *= 1.0 - uScanlineIntensity * (1.0 - scanline);

    // Vignette
    vec2 vigUv = uv * (1.0 - uv);
    float vig = vigUv.x * vigUv.y * 15.0;
    vig = pow(vig, uVignette);
    color *= vig;

    // Brightness
    color *= uBrightness;

    // Glow (simple bloom approximation)
    vec3 glow = texture2D(tDiffuse, uv).rgb;
    color += glow * uGlowStrength;

    // Flicker (for boot sequence)
    color *= mix(1.0, uFlicker, step(0.001, uFlicker));

    gl_FragColor = vec4(color, 1.0);
}
```

---

## Game Select Screen

Displayed on the CRT after boot-up. Rendered by the game engine (Canvas 2D), not React.

### Layout (256x224)

```
┌──────────────────────────────────┐
│  SOFIA'S ARCADE         ★ 3/12  │  ← Title + completion count
│──────────────────────────────────│
│                                  │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ │  Row 1 (y: 32-80)
│  │ PAC  │ │BAKER │ │BREAK │ │BLOOM │ │
│  │  MAN │ │      │ │  ER  │ │TETRI │ │
│  │  ★   │ │  ★   │ │      │ │  S   │ │
│  └──────┘ └──────┘ └──────┘ └──────┘ │
│                                  │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ │  Row 2 (y: 88-136)
│  │ CAT  │ │BREAD │ │ TAP  │ │SMISKI│ │
│  │CROSS │ │SNAKE │ │  PER │ │ SNAP │ │
│  │      │ │  ★   │ │      │ │      │ │
│  └──────┘ └──────┘ └──────┘ └──────┘ │
│                                  │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ │  Row 3 (y: 144-192)
│  │WHACK │ │SYNTH │ │SOFIA │ │VADER │ │
│  │      │ │SIMON │ │CARDS │ │ SKI  │ │
│  │      │ │      │ │      │ │      │ │
│  └──────┘ └──────┘ └──────┘ └──────┘ │
│                                  │
│  ← →  SELECT    A  PLAY         │  ← Controls hint
└──────────────────────────────────┘
```

### Tile Spec
- Each tile: 48x48px
- Spacing: 8px between tiles
- Margin: 16px left
- Each tile has: a 32x32 icon (pixel art) + 8px name text below
- Selected tile: 2px white border, slight scale pulse (48→50→48 over 0.5s)
- Completed tile: Small star (★) icon in corner, #ffcc00

### Navigation
- D-pad moves selection cursor
- A button selects (loads game)
- Wrapping: left/right wraps within row, up/down wraps between rows

### Attract Mode
If no input for 30 seconds on the select screen, cycle through game preview animations:
- Each game shows a 5-second demo loop (simple automated gameplay)
- "INSERT COIN" text blinks at the bottom
- Any input returns to select screen

---

## Boot Sequence

When the camera push-in completes and the screen "turns on":

1. **Frame 0-15 (0.25s):** Black screen
2. **Frame 15-30 (0.25s):** CRT flicker (random white flashes, shader flicker uniform)
3. **Frame 30-60 (0.5s):** Horizontal line scan (single bright scanline sweeps top to bottom)
4. **Frame 60-90 (0.5s):** Screen fills with dark blue (#0a0a2e)
5. **Frame 90-150 (1.0s):** Boot text appears line by line:
   ```
   SOFIA ARCADE SYSTEM v1.0
   (C) 2026 BIRTHDAY EDITION
   
   CHECKING GAMES... 12 FOUND
   LOADING MEMORIES... OK
   
   PRESS START
   ```
6. **Frame 150+:** "PRESS START" blinks. Boot chime plays at frame 90.
7. **On START press:** Transition to game select screen

### Boot Chime
Procedural Web Audio:
- Three ascending notes: C5 (523Hz) → E5 (659Hz) → G5 (784Hz)
- Square wave, 50ms each, 30ms gap between
- Quick ADSR: attack 5ms, decay 20ms, sustain 0.6, release 30ms
- Slight reverb (convolver or delay feedback)

---

## The 12 Games — Full Specs

### Game 1: Smiski Pac-Man

**Classic base:** Pac-Man
**Interests:** Smiski + Bread + Star Wars

**Concept:** A Smiski navigates Death Star corridors collecting bread crumbs. 4 Stormtrooper ghosts chase using classic Pac-Man AI (Blinky=chase, Pinky=ambush, Inky=unpredictable, Clyde=random).

**Entities:**
- Player (Smiski): 12x12px, green (#88ffaa), simple animation (2 frames: mouth open/closed)
- Ghosts (Stormtroopers): 12x12px, 4 colors: red (#ff3333), pink (#ff99cc), cyan (#33ccff), orange (#ffaa33)
- Dots (bread crumbs): 2x2px, #ddc080
- Power pellets (baguettes): 6x6px, #dda040, 4 per level
- Fruit bonus (tequila bottle): appears at center after 70 dots eaten

**Maze:** 28x31 tile grid (classic Pac-Man dimensions scaled to fit 256x224). Walls are dark grey (#333344) with blue-ish tint.

**Mechanics:**
- 4-directional movement, cornering (pre-turn input buffer)
- Ghost AI: scatter mode (10s) → chase mode (20s) → repeat, speeding up each cycle
- Power pellet: ghosts turn blue for 8s (decreases each level), can be eaten for 200/400/800/1600 points
- Bonus fruit at 70 and 170 dots

**Scoring:**
- Dot: 10 points
- Power pellet: 50 points
- Ghost: 200/400/800/1600 (doubles per ghost in one power)
- Fruit: 500 points

**Win condition:** Complete 3 levels (clear all dots). Each level increases ghost speed by 5%.
**Lose condition:** 3 lives lost. Ghost touch = lose life.
**Difficulty curve:** Level 1: ghosts at 75% player speed. Level 2: 85%. Level 3: 95%.
**Estimated build time:** 90 minutes

**Sound palette:**
- Waka waka: square wave alternating 200Hz/250Hz, 30ms each
- Ghost eat: descending sweep 800Hz→200Hz, 100ms
- Death: descending arpeggio, 500ms
- Power pellet: ascending arpeggio C4→E4→G4→C5
- Level complete: victory fanfare (short 3-note ascending)

---

### Game 2: Bantha Baker

**Classic base:** Space Invaders
**Interests:** Bread + Tequila + Star Wars

**Concept:** Pilot a Bantha (Star Wars beast of burden) that fires baguettes upward at descending rows of TIE Fighters. TIE Fighters drop tequila shot bombs.

**Entities:**
- Player (Bantha): 24x16px, brown (#8b6914), at bottom of screen, moves left/right
- Projectile (baguette): 4x10px, #dda040, fires upward
- Enemies (TIE Fighters): 16x12px, grey (#888899), 5 rows of 8 = 40 enemies
- Enemy bombs (tequila shots): 4x6px, amber (#cc8800), fall downward
- Shield bunkers: 3 bunkers made of destructible 2x2 blocks, #88ff88
- UFO (Death Star): 20x10px, appears randomly across top, 300 bonus points

**Mechanics:**
- Player moves horizontally only, fires upward (1 projectile at a time)
- Enemies march left→right→down→right→left→down pattern
- Enemy speed increases as fewer remain
- Random enemies fire bombs downward (max 3 on screen)
- Shields degrade when hit by either projectile or bomb

**Scoring:**
- Front row TIE: 10 points
- Middle rows: 20 points
- Back rows: 30 points
- Death Star UFO: 300 points

**Win condition:** Clear 3 waves of enemies.
**Lose condition:** 3 lives. Hit by bomb or enemies reach player level.
**Difficulty curve:** Wave 1: enemy fire rate 1/120 per frame per enemy. Wave 2: 1/90. Wave 3: 1/60. Enemy start position also moves 2 rows closer each wave.
**Estimated build time:** 90 minutes

**Sound palette:**
- Shoot: noise burst 50ms, bandpass 2kHz
- Enemy hit: noise + square wave down-sweep 400→100Hz, 80ms
- Player hit: low noise burst 200ms
- March: alternating low square tones (120Hz/90Hz), tempo increases with fewer enemies
- UFO: sine wave wobble 300-500Hz

---

### Game 3: Flower Breaker

**Classic base:** Breakout / Arkanoid
**Interests:** Jelly Cats + Flowers + Cats

**Concept:** A Jelly Cat plush (paddle) bounces a ball to break bricks arranged as flower patterns (tulips, lilies). Broken bricks release petals.

**Entities:**
- Paddle (Jelly Cat): 32x8px, soft pink (#ffbbcc), at bottom, moves left/right
- Ball: 4x4px, white (#ffffff)
- Bricks: 16x8px each, arranged in flower patterns
  - Tulip bricks: #ff3366 (pink), #ff6633 (orange), #ffcc33 (yellow)
  - Lily bricks: #ffffff (white), #ffeecc (cream)
  - Leaf bricks: #33cc66 (green), 2 hits to break
  - Stem bricks: #228844 (dark green), 3 hits to break
- Power-ups (fall from broken bricks, 10% chance):
  - Wide paddle (cat stretches): 8 seconds
  - Multi-ball (3 balls)
  - Slow ball: 6 seconds

**Mechanics:**
- Paddle moves left/right, ball bounces off paddle/walls/bricks
- Ball angle depends on where it hits the paddle (center = straight, edges = steep angle)
- Ball speed increases by 5% each level
- Bricks are arranged to form recognizable flower shapes

**Scoring:**
- Regular brick: 10 points
- Green brick: 20 points (2 hits)
- Stem brick: 30 points (3 hits)
- Power-up collected: 50 points
- Level clear bonus: 200 points

**Win condition:** Clear 5 levels.
**Lose condition:** 3 lives. Ball falls below paddle.
**Difficulty curve:** Level 1: ball speed 1.5px/frame. Level 2: 1.7. Level 3: 1.9. Level 4: 2.1. Level 5: 2.3. More multi-hit bricks in later levels.
**Estimated build time:** 60 minutes

**Sound palette:**
- Paddle hit: short triangle wave blip, pitch varies by hit position
- Brick break: noise burst + high sine 30ms
- Power-up: ascending arpeggio
- Wall bounce: soft click (very short noise burst)
- Life lost: descending tone

---

### Game 4: Bloom Tetris

**Classic base:** Tetris
**Interests:** Flowers + Photography

**Concept:** Tetris but the pieces are flower shapes. Completing a line triggers a camera flash effect and the line "photographs" (freezes, flashes white, disappears). The well (background) shows developing photographs of flowers as you progress.

**Entities:**
- Tetrominoes: Standard 7 pieces (I, O, T, S, Z, J, L) but colored as flowers:
  - I: #ff3366 (tulip red)
  - O: #ffcc33 (sunflower yellow)
  - T: #cc66ff (lavender)
  - S: #ff66aa (lily pink)
  - Z: #33cc99 (leaf green)
  - J: #3399ff (bluebell)
  - L: #ff8833 (marigold orange)
- Grid: 10 wide x 20 tall, each cell 12x12px (120x240 game area, centered in 256x224)
- Next piece preview: top-right corner
- Score display: top-left

**Mechanics:**
- Standard Tetris rules (SRS rotation, wall kicks)
- Gravity: starts at 1 row per 48 frames, increases each level
- Soft drop: 1 row per 2 frames
- Hard drop: instant
- Lock delay: 30 frames (0.5s)
- Line clear: camera flash effect (screen goes white for 2 frames), completed row sparkles, then disappears
- Level up every 10 lines

**Scoring:**
- Single: 100 x level
- Double: 300 x level
- Triple: 500 x level
- Tetris (4 lines): 800 x level
- Soft drop: 1 point per cell
- Hard drop: 2 points per cell

**Win condition:** Reach level 10 (clear 100 lines total). Or survive — game is endless, "complete" at level 10.
**Lose condition:** Pieces stack above the top of the grid.
**Difficulty curve:** Level 1: 48 frames/row. Level 5: 24 frames/row. Level 10: 6 frames/row.
**Estimated build time:** 120 minutes (Tetris is deceptively complex — rotation, wall kicks, lock delay)

**Sound palette:**
- Move: soft click
- Rotate: higher click
- Lock: thud (low noise burst)
- Line clear: camera shutter sound (noise with sharp attack, then echo)
- Tetris (4 lines): triumphant arpeggio + shutter
- Level up: ascending scale
- Game over: slow descending notes

---

### Game 5: Cat Crossing

**Classic base:** Frogger
**Interests:** Cats + Skiing

**Concept:** A cat must cross a busy ski slope. Bottom half: dodge ski traffic (skiers, snowboarders). Top half: ride ski lifts and dodge avalanche debris. Reach the lodge at the top.

**Entities:**
- Player (Cat): 12x12px, orange tabby (#ff8844)
- Skiers: 12x16px, various colors, move left or right at different speeds
- Snowboarders: 16x12px, faster than skiers
- Ski lift chairs: 20x12px, move right at constant speed, rideable
- Snow boulders: 12x12px, roll downhill (top section hazard)
- Lodge doors: 5 slots at top, each 20px wide — safe zones

**Mechanics:**
- Grid-based hop movement (1 hop = 12px), 4 directions
- Bottom 5 rows: ski traffic (like Frogger cars). Touch = death.
- Middle "safe" row: rest area with hot cocoa stand
- Top 5 rows: ski lifts (like Frogger logs). Must ride them. Fall off edges = death.
- Snow boulders in lift area — avoid while riding
- 5 lodge doors at top — fill all 5 to complete the round

**Scoring:**
- Each hop forward: 10 points
- Reach lodge: 200 points
- Time bonus: (60 - seconds_taken) x 10
- Round clear (all 5 lodges filled): 1000 points

**Win condition:** Complete 3 rounds (fill all lodges 3 times).
**Lose condition:** 3 lives. Hit by skier/boarder/boulder, or fall off lift, or time runs out (60s per round).
**Difficulty curve:** Round 1: moderate traffic, slow. Round 2: denser, faster. Round 3: very dense, very fast.
**Estimated build time:** 90 minutes

**Sound palette:**
- Hop: short blip
- Ski swoosh (ambient): filtered noise, panning left/right
- Death: comic splat + descending tone
- Lodge reach: ding
- Round clear: triumphant jingle

---

### Game 6: Bread Snake

**Classic base:** Snake
**Interests:** Cats + Bread + Tequila

**Concept:** A cat-snake grows by eating bread. Tequila bottles appear as power-ups that make the snake move faster temporarily. The snake's body is a chain of bread loaves.

**Entities:**
- Snake head (cat face): 8x8px, orange (#ff8844)
- Snake body segments (bread loaves): 8x8px, #ddc080
- Food (bread types): 8x8px, rotate between baguette, croissant, pretzel
- Power-up (tequila): 8x8px, amber (#cc8800), appears every 30 seconds
- Walls: Border of play area

**Mechanics:**
- Grid-based movement on 30x26 grid (240x208 play area, 8px cells)
- Snake moves 1 cell per 8 frames at start (7.5 cells/second)
- Eat bread = grow by 1 segment + 10 points
- Tequila power-up: speed doubles for 5 seconds (risky but fun), bonus 50 points
- Wall collision = death
- Self collision = death
- Every 5 bread eaten, a "special bread" appears worth 50 points but disappears after 5 seconds

**Scoring:**
- Normal bread: 10 points
- Special bread: 50 points
- Tequila collected: 50 points
- Length bonus on game over: length x 5

**Win condition:** Reach length 30 (eat 29 bread).
**Lose condition:** Hit wall or self.
**Difficulty curve:** Speed increases by 0.5 cells/second every 5 bread eaten. Tequila makes it double temporarily.
**Estimated build time:** 45 minutes

**Sound palette:**
- Eat: crunch (short noise burst, bandpass 1kHz)
- Tequila: mariachi-ish blip (quick ascending triplet)
- Death: sad descending tone
- Turn: very subtle click

---

### Game 7: Cantina Tapper

**Classic base:** Tapper (1983)
**Interests:** Tequila + Star Wars + Bread

**Concept:** Sofia is the bartender at the Mos Eisley Cantina. Serve tequila shots to aliens approaching from the right. Catch empty glasses sliding back. Bread baskets are bonus items.

**Entities:**
- Player (Sofia/bartender): 16x24px, at left end of each bar
- Tequila shots: 8x8px, amber (#cc8800), slide right along bar
- Aliens (customers): 12x20px, 4 types with different colors (green, blue, purple, grey)
- Empty glasses: 8x6px, transparent (#aaccff), slide back left
- Bread basket bonus: 8x8px, #ddc080, appears on bar randomly
- Bars: 4 horizontal bars, each 200px long

**Mechanics:**
- 4 bars (lanes), player moves between them with up/down
- Press A to serve a tequila shot (slides right along current bar)
- Aliens approach from right; tequila shot sends them back
- 3 shots needed for later aliens (they stop, drink, resume)
- Empty glasses slide back — must catch them (press A when at the tap end)
- Missing a glass (falls off left) = lose life
- Alien reaching the left end = lose life
- Bread basket on bar: collect for bonus points

**Scoring:**
- Alien served: 50 points
- Empty glass caught: 25 points
- Bread basket: 100 points
- Wave clear bonus: 200 points

**Win condition:** Survive 8 waves.
**Lose condition:** 3 lives.
**Difficulty curve:** Wave 1: 1 alien per bar, slow. Wave 4: 2-3 per bar. Wave 8: 4 per bar, fast, multi-drink aliens.
**Estimated build time:** 90 minutes

**Sound palette:**
- Serve shot: glass slide sound (noise sweep high→low, 60ms)
- Alien satisfied: burp-like low tone
- Glass catch: clink (high sine ping)
- Glass break: noise burst + descending
- Cantina theme: optional simplified 4-bar loop (square wave melody from the actual Star Wars cantina song, simplified to 8-bit)

---

### Game 8: Smiski Snap

**Classic base:** Duck Hunt
**Interests:** Photography + Smiski + Guns

**Concept:** Instead of a gun, Sofia has a camera. Smiskis pop up from hiding spots and she must photograph them (tap/click on them) before they hide again. Miss too many = game over.

**Entities:**
- Crosshair/camera viewfinder: 16x16px, follows touch/mouse position
- Smiskis: 16x20px, various poses, pop up from behind objects (furniture, plants, shelves)
- Hiding spots: 8 positions on screen, static background elements (bookshelf, plant pot, couch, curtain, box, lamp, basket, frame)
- Flash effect: full-screen white overlay, 3 frames
- Photo counter: UI element

**Mechanics:**
- Smiskis pop up 1-3 at a time from random hiding spots
- Each Smiski is visible for 1.5s (decreases with difficulty)
- Tap/click on a Smiski to "photograph" it — flash effect, Smiski freezes in a "pose", then disappears
- Miss (Smiski hides without being photographed) = miss counter +1
- 5 misses = game over
- Combo: photograph multiple Smiskis quickly for bonus multiplier (x2 for 2 in 1s, x3 for 3)
- Every 10 photos, a "rare Smiski" appears (golden, #ffdd44) worth triple points

**Scoring:**
- Normal photo: 100 points
- Combo x2: 200 each
- Combo x3: 300 each
- Rare Smiski: 300 points
- No misses in a round: 500 bonus

**Win condition:** Photograph 30 Smiskis.
**Lose condition:** 5 misses.
**Difficulty curve:** Round 1-10: 1.5s visibility, 1-2 Smiskis at a time. Round 11-20: 1.2s, 2-3. Round 21-30: 0.9s, 2-3.
**Estimated build time:** 60 minutes

**Sound palette:**
- Camera shutter: sharp noise attack + quick decay (classic SLR sound)
- Smiski pop-up: quick ascending blip
- Smiski hide (missed): descending sad tone
- Rare Smiski: sparkle arpeggio
- Flash: very brief white noise burst

---

### Game 9: Smiski Whack

**Classic base:** Whack-a-Mole
**Interests:** Smiski + Photography

**Concept:** Smiskis pop out of 9 holes in a 3x3 grid. Tap to whack (photograph) them. Some are shy (hide quickly), some wave (stay longer). Don't hit the decoy cats (penalty).

**Entities:**
- Holes: 9 circles in 3x3 grid, each 24px diameter
- Smiskis (good): green (#88ffaa), pop up and stay 0.8-1.5s
- Shy Smiskis: same green but peek quickly (0.4s) and are worth more
- Decoy cats: orange (#ff8844), pop up among Smiskis — hitting them costs points
- Mallet/hand cursor: 20x20px, follows input

**Mechanics:**
- 3x3 grid centered on screen
- Random Smiskis pop up from holes
- Tap/click a hole with a Smiski to score
- Cat decoys appear starting wave 3
- Speed increases each wave
- 60 second time limit

**Scoring:**
- Normal Smiski: 100 points
- Shy Smiski: 250 points
- Cat penalty: -150 points
- Wave clear (no misses): 300 bonus

**Win condition:** Score 3000+ points in 60 seconds. Or just survive the timer — "complete" at 3000+.
**Lose condition:** Timer runs out (always — it is a score-attack). But "beat" threshold is 3000.
**Difficulty curve:** Waves every 10 seconds. Wave 1: slow pops, no cats. Wave 3+: cats. Wave 5+: faster, more simultaneous.
**Estimated build time:** 45 minutes

**Sound palette:**
- Whack: satisfying thud (noise + low sine)
- Smiski hit: cheerful blip
- Cat hit: annoyed meow (descending pitch, square wave)
- Pop up: quick spring sound
- Timer warning (last 10s): ticking

---

### Game 10: Synth Simon

**Classic base:** Simon Says
**Interests:** Music + Flowers

**Concept:** 4 colored flower pads, each plays a different musical note (inspired by Fred Again.. style synth tones). Simon-style memory game — watch the sequence, repeat it.

**Entities:**
- 4 pads arranged in diamond pattern (not grid), centered on screen:
  - Top: Tulip red (#ff3366) — note: C4 (262Hz)
  - Right: Lily white (#ffffff with #ffcc88 outline) — note: E4 (330Hz)
  - Bottom: Sunflower yellow (#ffcc33) — note: G4 (392Hz)
  - Left: Lavender (#cc66ff) — note: C5 (523Hz)
- Each pad: 48x48px, lights up bright when active
- Sequence display: pattern plays with 0.5s per note
- Current input indicator: pad highlights on player press

**Mechanics:**
- Game shows a sequence by lighting pads + playing notes
- Player must repeat the sequence using d-pad (up/right/down/left maps to pads)
- Sequence grows by 1 each round
- Speed of playback increases every 5 rounds (0.5s → 0.45s → 0.4s → 0.35s → 0.3s)
- Wrong note = game over

**Scoring:**
- Each correct round: round_number x 100 points
- Perfect through 5 rounds: 500 bonus
- Perfect through 10 rounds: 1000 bonus

**Win condition:** Complete round 12 (remember a 12-note sequence).
**Lose condition:** Wrong note.
**Difficulty curve:** Pure memory — sequence length is the difficulty.
**Estimated build time:** 45 minutes

**Sound palette:**
- The 4 flower tones ARE the game. Use warm synth pads (triangle + sine waves):
  - C4: warm, full, 200ms sustain
  - E4: bright, clear
  - G4: mellow
  - C5: airy, light
- Wrong note: dissonant chord (all 4 at once with slight detuning)
- Round complete: ascending run of all 4 notes
- Game complete: 4-note chord, held for 2 seconds

---

### Game 11: Sofia's Cards

**Classic base:** Memory Match
**Interests:** Cards + Cats + Smiski + Jelly Cats

**Concept:** Classic card-flipping memory game. Cards feature pixel art of cats, Smiskis, Jelly Cat plushies, and other Sofia-themed items. Find all pairs to win.

**Entities:**
- Cards: 24x32px each, face-down is dark purple (#2a1a3e) with a star pattern
- Card faces (8 pairs = 16 cards for a 4x4 grid):
  1. Orange cat (#ff8844)
  2. Black cat (#333333)
  3. Smiski (#88ffaa)
  4. Jelly Cat bunny (#ffbbcc)
  5. Tulip (#ff3366)
  6. Tequila shot (#cc8800)
  7. Baguette (#dda040)
  8. Darth Vader (#333333 with red lightsaber dot)
- Grid: 4x4, centered, 8px gaps between cards

**Mechanics:**
- Tap to flip a card (reveals face)
- Flip a second card — if match, both stay face-up with a sparkle effect
- If no match, both flip back after 1 second
- Move counter tracks flips
- Timer counts up
- Optional: after all pairs found, display stats (moves, time)

**Scoring:**
- Pair found: 100 points
- Speed bonus: max(0, 120 - seconds_taken) x 10
- Efficiency bonus: max(0, 40 - moves) x 25
- Perfect game (16 moves for 8 pairs): 2000 bonus

**Win condition:** Find all 8 pairs.
**Lose condition:** None — this game always completes. But scoring incentivizes efficiency.
**Difficulty curve:** Level 1: 4x4 (8 pairs). Level 2: 4x4 but cards briefly show faces at start (1.5s peek). Level 3: 4x4, no peek, cards shuffle positions after every 3 non-matching attempts.
**Estimated build time:** 45 minutes

**Sound palette:**
- Card flip: paper flip sound (short noise, bandpass 3kHz)
- Match found: happy chime (ascending 2 notes)
- No match: soft thud
- All pairs found: celebration melody (ascending scale)
- Card shuffle: rapid series of flip sounds

---

### Game 12: Vader Ski

**Classic base:** SkiFree
**Interests:** Skiing + Cats + Star Wars

**Concept:** Darth Vader skis down an endless slope. Dodge trees, rocks, and cats lounging in the snow. Collect lightsaber power-ups to slash obstacles. The yeti from SkiFree is replaced by a Wampa.

**Entities:**
- Player (Darth Vader skiing): 16x20px, black (#1a1a1a) with red scarf (#ff3333)
- Trees: 12x16px, green (#33aa55), static obstacles
- Rocks: 12x8px, grey (#888888)
- Cats: 10x8px, orange (#ff8844), lounging (don't move, but hitting them is bad — cute "meow" and point penalty)
- Lightsaber power-up: 8x12px, red glow (#ff0000), grants 5 seconds of obstacle slashing
- Wampa (boss): 24x28px, white (#eeeeff), appears at distance 500m, chases from behind
- Snow: white (#f0f0ff) background with subtle dot pattern

**Mechanics:**
- Automatic downhill scrolling, speed increases over time
- Player moves left/right + can angle (3 directions: left-diagonal, straight, right-diagonal)
- Obstacles spawn randomly ahead, scrolling upward
- Hit obstacle: slow down significantly for 1 second + lose 100 points
- Lightsaber mode: obstacles hit are slashed (destroyed) for bonus points instead
- Cat collision: not fatal but -50 points and a meow
- Wampa: appears after 500m, chases from top of screen. If caught = game over. Lightsaber scares it away for 10 seconds.
- Distance counter in meters at top

**Scoring:**
- Distance: 1 point per meter
- Obstacle slashed (with lightsaber): 25 points
- Lightsaber collected: 50 points
- Surviving Wampa encounter: 200 bonus

**Win condition:** Reach 1000m distance.
**Lose condition:** Caught by Wampa. (Obstacle hits only slow you down, making Wampa more dangerous.)
**Difficulty curve:** 0-200m: sparse obstacles, slow. 200-500m: denser, faster. 500m+: Wampa appears, very dense, fast.
**Estimated build time:** 90 minutes

**Sound palette:**
- Ski swoosh: constant filtered noise, pitch/volume varies with speed
- Obstacle hit: thud + short slow-down sound
- Cat hit: meow (square wave, ~400Hz with vibrato)
- Lightsaber: classic hum (sawtooth 85Hz + 170Hz, subtle wobble)
- Lightsaber slash: noise sweep + sine
- Wampa roar: low noise burst with resonance
- Distance milestone (every 100m): ding

---

## Audio Engine Architecture

### SoundEngine Interface

```typescript
interface SoundEngine {
  init(): Promise<void>;  // Must call after user gesture
  playNote(frequency: number, duration: number, options?: NoteOptions): void;
  playNoise(duration: number, options?: NoiseOptions): void;
  playDrum(type: 'kick' | 'snare' | 'hihat'): void;
  playSfx(name: string): void;  // Pre-defined sound effects
  startLoop(id: string, bpm: number, pattern: SequencePattern): void;
  stopLoop(id: string): void;
  stopAll(): void;
  setMasterVolume(volume: number): void;  // 0-1
}

interface NoteOptions {
  readonly waveform?: OscillatorType;  // 'sine'|'square'|'triangle'|'sawtooth'
  readonly attack?: number;    // seconds
  readonly decay?: number;     // seconds
  readonly sustain?: number;   // 0-1
  readonly release?: number;   // seconds
  readonly volume?: number;    // 0-1
  readonly detune?: number;    // cents
}
```

### Pre-defined SFX Registry

Each game registers its SFX in a palette. Example:

```typescript
const BANTHA_BAKER_SFX: Record<string, SfxDefinition> = {
  shoot: { type: 'noise', duration: 0.05, filter: { type: 'bandpass', frequency: 2000 } },
  enemyHit: { type: 'sweep', startFreq: 400, endFreq: 100, duration: 0.08, waveform: 'square' },
  playerHit: { type: 'noise', duration: 0.2, filter: { type: 'lowpass', frequency: 500 } },
  march: { type: 'note', frequency: 120, duration: 0.1, waveform: 'square' },
  ufo: { type: 'wobble', baseFreq: 300, range: 200, rate: 8, duration: 2.0, waveform: 'sine' },
};
```

### Ambient Street Sounds

Layered procedural ambient audio for the 3D scene:
1. **Distant traffic:** Low-pass filtered noise (cutoff 200Hz), constant, very quiet (volume 0.03)
2. **Neon hum:** Sine wave at 120Hz (mains hum), very subtle (volume 0.02), slight wobble
3. **Occasional sounds (random interval 5-15s):**
   - Distant car horn: sine 350Hz, 200ms, volume 0.05
   - Wind gust: filtered noise sweep, 1s, volume 0.04

---

## Leaderboard / Name Entry Flow

### Flow
1. User taps cabinet → camera pushes in
2. First time: "Enter your name?" prompt on the CRT screen
3. On-screen keyboard (game engine rendered, not React):
   - 3 rows of letters: A-I, J-R, S-Z + DEL + OK
   - D-pad to navigate, A to select letter
   - Max 8 characters
   - Default: "PLAYER"
4. Name stored in localStorage + zustand
5. Skip option: press START to skip → plays as "ANON"
6. After each game completion: score auto-submitted to server with player name
7. Leaderboard viewable from game select screen (press B on select = toggle leaderboard overlay)

### Leaderboard Display (on CRT screen)
```
┌──────────────────────────────────┐
│  LEADERBOARD: BANTHA BAKER      │
│──────────────────────────────────│
│  1. SOFIA ....... 12,500        │
│  2. PLAYER .....  8,200        │
│  3. ANON .......  5,100        │
│  4. ...                         │
│  ...                            │
│  10. ...                        │
│──────────────────────────────────│
│  B: BACK    ← →: GAME          │
└──────────────────────────────────┘
```

---

## Backend API Routes

Simplified from the previous implementation. No auth, no invite codes, no admin.

### Endpoints

| Method | Path | Description | Request Body | Response |
|--------|------|-------------|-------------|----------|
| POST | /api/scores | Submit a score | `{ player_name, game_id, score }` | `{ id, rank }` |
| GET | /api/scores/{game_id} | Top 10 for a game | — | `[{ player_name, score, created_at }]` |
| GET | /api/scores | Global top 10 (sum of best per game) | — | `[{ player_name, total_score }]` |
| POST | /api/progress | Mark game complete | `{ player_id, game_id }` | `{ completions: [...] }` |
| GET | /api/progress/{player_id} | Get completions | — | `{ completions: [game_ids], all_complete: bool }` |
| GET | /api/health | Health check | — | `{ status: "ok" }` |

### Notes
- `player_id` is a UUID generated client-side on first visit, stored in localStorage
- `player_name` is the display name entered on the cabinet
- No authentication — anyone can submit. Rate limiting via Caddy (10 req/s per IP).
- Scores are immutable — no updating, no deleting from the API.

---

## Database Schema

```sql
CREATE TABLE scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL,
    player_name VARCHAR(8) NOT NULL DEFAULT 'ANON',
    game_id VARCHAR(32) NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_scores_game_id ON scores(game_id);
CREATE INDEX idx_scores_game_score ON scores(game_id, score DESC);
CREATE INDEX idx_scores_player ON scores(player_id);

CREATE TABLE completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL,
    game_id VARCHAR(32) NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(player_id, game_id)
);

CREATE INDEX idx_completions_player ON completions(player_id);
```

Two tables, minimal. `game_id` values are the kebab-case game names: `smiski-pacman`, `bantha-baker`, etc.

---

## Build Order (Priority Sequence)

The order maximizes validated pipeline early, then fills in games from simplest to hardest.

### Tier 1: Pipeline Validation (must be first)
1. **Project scaffold** — Vite, React, R3F, FastAPI, Docker Compose
2. **Game engine core** — Loop, input, renderer, collision, particles, state machine
3. **CRT pipeline** — Canvas → texture → CRT shader on a test mesh
4. **One game (Bread Snake)** — Simplest game, validates the full pipeline end-to-end

### Tier 2: Core Experience
5. **3D scene** — Blender → GLB → R3F (with placeholder cabinet if needed)
6. **Camera system** — Idle drift + push-in
7. **Game select screen** — 3x4 grid, navigation
8. **Boot sequence** — Flicker, text, chime
9. **Backend API** — Score submission + leaderboard
10. **Name entry** — On-screen keyboard

### Tier 3: Games — Simple (< 60 min each)
11. **Smiski Whack** — Whack-a-mole (simplest tap game)
12. **Synth Simon** — Simon Says (simple sequence)
13. **Sofia's Cards** — Memory match (no physics)
14. **Smiski Snap** — Duck Hunt (tap target)
15. **Flower Breaker** — Breakout (ball physics)
16. **Bread Snake** — already done in tier 1

### Tier 4: Games — Medium (90 min each)
17. **Bantha Baker** — Space Invaders
18. **Cat Crossing** — Frogger
19. **Cantina Tapper** — Tapper
20. **Smiski Pac-Man** — Pac-Man (ghost AI)
21. **Vader Ski** — SkiFree

### Tier 5: Games — Complex
22. **Bloom Tetris** — Tetris (rotation system, 120 min)

### Tier 6: Polish
23. **Birthday reveal** — Vader pixel art + text + scene effects
24. **Smiski easter eggs** — 5 clickable in scene
25. **Ambient audio** — Street sounds
26. **Touch controls** — Mobile overlay
27. **Leaderboard UI** — On-screen display
28. **Attract mode** — Demo loops
29. **Performance pass** — Profile on iPhone, optimize
30. **Deploy** — Docker, Caddy, VPS

---

## Game ID Registry

| Game | `game_id` | Slot (row, col) |
|------|-----------|-----------------|
| Smiski Pac-Man | `smiski-pacman` | (0, 0) |
| Bantha Baker | `bantha-baker` | (0, 1) |
| Flower Breaker | `flower-breaker` | (0, 2) |
| Bloom Tetris | `bloom-tetris` | (0, 3) |
| Cat Crossing | `cat-crossing` | (1, 0) |
| Bread Snake | `bread-snake` | (1, 1) |
| Cantina Tapper | `cantina-tapper` | (1, 2) |
| Smiski Snap | `smiski-snap` | (1, 3) |
| Smiski Whack | `smiski-whack` | (2, 0) |
| Synth Simon | `synth-simon` | (2, 1) |
| Sofia's Cards | `sofias-cards` | (2, 2) |
| Vader Ski | `vader-ski` | (2, 3) |

---

## Color Palette (Global Reference)

| Name | Hex | Usage |
|------|-----|-------|
| Cabinet Dark | #1a1a2e | Cabinet body |
| Cabinet Accent | #33ccff | T-molding, marquee glow |
| Button A | #ff3366 | A button, tulips |
| Button B | #33ccff | B button, cool accent |
| Start Button | #ffcc00 | Start button, gold |
| Smiski Green | #88ffaa | All Smiskis |
| Bread | #ddc080 | Bread items |
| Bread Dark | #dda040 | Darker bread/baguettes |
| Tequila | #cc8800 | Tequila items |
| Cat Orange | #ff8844 | Cats |
| Star Wars Dark | #1a1a1a | Vader, dark elements |
| Lightsaber Red | #ff0000 | Lightsaber |
| Flower Tulip | #ff3366 | Tulips |
| Flower Lily | #ffffff / #ffeecc | Lilies |
| Flower Lavender | #cc66ff | Lavender |
| Flower Yellow | #ffcc33 | Sunflowers |
| Leaf Green | #33cc66 | Leaves, stems |
| CRT Background | #0a0a2e | Default screen bg |
| UI Text | #ffffff | Default text |
| UI Text Dim | #888899 | Secondary text |
| Score Text | #ffcc00 | Score displays |

---

## Testing Strategy

### Unit Tests (vitest)
- Engine: game loop timing, collision detection, state machine transitions, particle lifecycle
- Each game: entity spawning, scoring, win/lose conditions
- Audio: note generation, envelope ADSR values
- API client: request/response formatting

### Integration Tests
- CRT pipeline: canvas renders → texture updates → shader output
- Game Manager: game lifecycle (init → play → game over → cleanup)
- Backend: score submission → leaderboard query

### E2E Tests (manual — time constraint)
- Full flow on iPhone 15 Pro: load → tap → boot → select → play → complete → reveal
- Performance: 60fps verification via Safari Web Inspector
- All 12 games playable start to finish
- Birthday reveal triggers correctly

### Coverage Target
- Engine: 80%+
- Games: 60%+ (gameplay logic is hard to unit test exhaustively)
- Backend: 80%+

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Blender scene not ready in time | High | Procedural fallback scene (2 hours) |
| Tetris rotation bugs | Medium | Use well-documented SRS spec, test extensively |
| Canvas texture performance on iPhone | High | Profile early (tier 1), reduce texture update frequency if needed |
| 12 games too many for deadline | High | Prioritize 8 best games, mark others as "Coming Soon" on select screen |
| WebAudio blocked by browser | Medium | Init on first user gesture, silent fallback |
| GLB too large | Medium | Draco compression, reduce texture resolution, target 3MB |
| Touch controls feel bad | Medium | Large hit areas, generous input buffering, test on real device early |
