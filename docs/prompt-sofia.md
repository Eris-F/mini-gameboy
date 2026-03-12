# PROMPT-SOFIA.md — Master Specification & Agentic Development Plan

## Project: Star Wars Cantina Arcade

> A browser-based retro arcade platform — 7 playable games housed inside a virtual GameBoy interface. Star Wars themed, bread-weaponed, tequila-powered. Built as a birthday gift. Invite-code multiplayer leaderboards. Hidden birthday reveal on full completion.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Architecture Overview](#3-architecture-overview)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Game Engine Specification](#5-game-engine-specification)
6. [The 7 Games](#6-the-7-games)
7. [Hub — Cartridge Shelf & GameBoy Frame](#7-hub--cartridge-shelf--gameboy-frame)
8. [Backend Architecture](#8-backend-architecture)
9. [Database Schema](#9-database-schema)
10. [Birthday Reveal System](#10-birthday-reveal-system)
11. [Audio Engine](#11-audio-engine)
12. [Sprite & Art Strategy](#12-sprite--art-strategy)
13. [Infrastructure & Deployment](#13-infrastructure--deployment)
14. [Project Structure](#14-project-structure)
15. [Agentic Development Plan](#15-agentic-development-plan)
16. [ECC Integration & Commands](#16-ecc-integration--commands)
17. [Phase Execution Playbook](#17-phase-execution-playbook)
18. [Spec File Manifest](#18-spec-file-manifest)
19. [Quality Gates](#19-quality-gates)
20. [Risk Register](#20-risk-register)

---

## 1. Project Overview

### What We're Building

A browser-based retro arcade platform themed around Star Wars, bread, and tequila — delivered as a birthday gift for Sofia. Seven playable arcade games housed inside a virtual GameBoy Color interface. Invite-code-based multiplayer leaderboards so her friends can compete. A hidden birthday reveal sequence that triggers when all 7 games are beaten. An admin dashboard for analytics and content management.

### Core Requirements

- **7 fully playable arcade games** — each a different classic genre, all Star Wars + bread + tequila themed
- **GameBoy Color shell UI** — cartridge shelf hub, insertion/boot/eject animations, authentic feel
- **Invite-code multiplayer** — she gets a code, can share with friends, competitive leaderboards
- **Hidden birthday unlock** — beat all 7 games → cinematic birthday reveal sequence (Star Wars crawl + pixel art)
- **Play analytics** — admin dashboard showing which games she plays, score curves, session data
- **Full arcade experience** — lives, score systems, bosses, sound, screen shake, particles, juice
- **Retro pixel-art aesthetic** — full color but pixel art style, NES-resolution internal canvas
- **Mobile-friendly** — touch controls overlay, responsive GameBoy frame
- **Self-hosted** — Docker Compose on Netcup VPS, custom subdomain via Caddy

### Non-Goals

- No multiplayer real-time sync / WebSocket
- No user accounts / passwords — invite codes + display names only
- No app store / PWA packaging (browser-only)
- No procedural level generation (all levels are hand-designed)

---

## 2. Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend Framework | React 18 + Vite | Component composition for complex UI shell; Vite for HMR + fast builds |
| Game Rendering | Canvas 2D API (vanilla) | Pure imperative rendering, no framework overhead in the hot loop |
| Styling | Vanilla CSS (custom) | Pixel-art aesthetic is fully bespoke; no utility framework adds value |
| Backend | FastAPI (Python 3.12+) | Async, Pydantic v2 validation, thin REST layer — matches your stack |
| ORM | SQLAlchemy 2.0 (async) | Type-safe models, Alembic migrations |
| Database | PostgreSQL 16 | Proven, performant for leaderboard queries |
| Auth | JWT (long-lived, 30-day) | Lightweight — not security-critical, just identity |
| Infra | Docker Compose | 3 services: frontend (Caddy), api (uvicorn), db (postgres) |
| Reverse Proxy | Caddy | Auto-HTTPS, already on your VPS |
| Build | Vite (esbuild) | Single bundle output, static files served by Caddy |
| Linting (FE) | ESLint + Prettier | Code quality |
| Linting (BE) | Ruff + Pyright | Your standard Python toolchain |
| Testing (FE) | Vitest | Fast, Vite-native |
| Testing (BE) | pytest + pytest-asyncio | Your standard |

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    Browser Client                     │
│                                                       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐│
│  │  React DOM   │  │ Canvas Engine│  │  Audio Engine ││
│  │  (Hub, UI,   │  │ (Game Loop,  │  │  (Web Audio   ││
│  │  Menus,      │←→│  Renderer,   │  │   Synth,      ││
│  │  Leaderboard,│  │  Input, etc) │  │   SFX/Music)  ││
│  │  Admin)      │  │              │  │               ││
│  └──────┬───────┘  └──────────────┘  └──────────────┘│
│         │                                             │
│         │ fetch() ← JWT in Authorization header       │
└─────────┼─────────────────────────────────────────────┘
          │
          │ HTTPS (Caddy terminates TLS)
          ▼
┌─────────────────────────────────────────────────────┐
│                 Caddy Reverse Proxy                   │
│  cantina.{domain}.com                                │
│  /api/*  → fastapi:8000                              │
│  /*      → static files (Vite build output)          │
└─────────┬───────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────┐
│                   FastAPI Backend                      │
│                                                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────┐│
│  │ /api/auth│ │/api/score│ │/api/prog │ │/api/admn││
│  │          │ │          │ │          │ │         ││
│  │ join()   │ │ submit() │ │complete()│ │analytic││
│  │ me()     │ │ leader() │ │ status() │ │message()││
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬────┘│
│       │            │            │             │      │
│       └────────────┴────────────┴─────────────┘      │
│                         │                             │
│                    SQLAlchemy 2.0 (async)              │
└─────────────────────────┬───────────────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │   PostgreSQL 16        │
              │                       │
              │  players              │
              │  invite_codes         │
              │  scores               │
              │  completions          │
              │  config               │
              └───────────────────────┘
```

---

## 4. Frontend Architecture

### Two Rendering Worlds

The frontend has two completely separate rendering systems that never overlap.

**World 1: React DOM** — Owns everything outside active gameplay:
- Hub screen (cartridge shelf)
- Player identity flow (invite code entry, display name picker)
- GameBoy frame chrome (the physical shell, decorative buttons)
- Boot / eject animations (CSS + JS transitions)
- Pause overlay
- Game-over screen with score submission
- Leaderboard views (per-game + aggregate)
- Birthday reveal sequence trigger
- Admin analytics dashboard

**World 2: Canvas Engine** — Owns everything inside the GameBoy screen during active play:
- Pure imperative rendering (`ctx.fillRect`, `ctx.drawImage`, etc.)
- React doesn't know or care what's happening on the canvas
- Engine runs its own `requestAnimationFrame` loop
- React just mounts a `<canvas>` element via ref and the engine attaches to it

### The Bridge: GameManager

React calls `gameManager.start(gameId)` when a cartridge is clicked. The engine emits events back to React:

```
GameManager events:
  onScoreUpdate(score, level, lives)  → React updates HUD overlay
  onGameOver(finalScore, levelReached) → React shows game-over screen, triggers API call
  onComplete(gameId, finalScore)       → React calls POST /api/progress/complete
  onPause()                            → React renders pause overlay
  onResume()                           → React hides pause overlay
```

Games never touch the DOM, never call the API, never manage their own loop.

### React Component Tree

```
<App>
  <AuthProvider>           ← JWT state, player identity
    <Router>
      <Route "/" → <HubScreen>>
        <GameBoyFrame>     ← The physical shell (always rendered)
          <ScreenArea>     ← Where canvas or menus render
            {gameActive ? <GameCanvas /> : <TitleScreen />}
          </ScreenArea>
          <FrameControls>  ← Decorative D-pad, A/B buttons (cosmetic on desktop, functional on mobile)
        </GameBoyFrame>
        <CartridgeShelf>   ← 7 cartridges below/beside the GameBoy
          <Cartridge game={1..7} />
        </CartridgeShelf>
        <PlayerInfo>       ← Display name, invite code, aggregate score
      </Route>
      <Route "/leaderboard" → <LeaderboardScreen>>
      <Route "/admin" → <AdminDashboard>>    ← Protected by is_admin JWT claim
    </Router>
  </AuthProvider>
</App>
```

### State Management

`useReducer` + React Context for global state. No Redux, no Zustand — the state surface is small enough:

```typescript
interface AppState {
  player: { id: string; name: string; isAdmin: boolean } | null;
  token: string | null;
  completions: Record<GameId, boolean>;    // which games beaten
  activeGame: GameId | null;
  birthdayUnlocked: boolean;
}
```

JWT stored in memory (not localStorage). On page refresh, the token is lost and she re-enters her invite code. This is fine — it's a gift, not a banking app. Alternatively, store in a cookie with `httpOnly` + `SameSite=Strict` if persistence matters.

---

## 5. Game Engine Specification

Every game is built on a shared engine. This avoids rewriting collision detection, input handling, and particle effects 7 times.

### 5.1 Game Loop

`requestAnimationFrame` with **fixed-timestep update** (60 ticks/sec) and variable render.

```
const TICK_RATE = 1/60;
let accumulator = 0;

function frame(timestamp) {
  const dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  accumulator += dt;

  while (accumulator >= TICK_RATE) {
    game.update(TICK_RATE, inputManager.getState());
    accumulator -= TICK_RATE;
  }

  game.render(ctx);
  requestAnimationFrame(frame);
}
```

Physics/logic are deterministic regardless of frame rate.

### 5.2 Input Manager

Listens to `keydown`/`keyup` globally. Normalizes into an action map:

```typescript
interface InputState {
  LEFT: boolean;
  RIGHT: boolean;
  UP: boolean;
  DOWN: boolean;
  ACTION_A: boolean;     // Primary action (fire, attack, serve)
  ACTION_B: boolean;     // Secondary action (bomb, special, alt)
  START: boolean;        // Pause
  justPressed: Set<Action>;  // One-shot actions this frame
}
```

Default keyboard mapping:
- Arrow keys → directional
- Z / Space → ACTION_A
- X → ACTION_B
- Enter → START (pause)

Touch input layer: virtual D-pad and buttons overlaid on the GameBoy frame below the screen. Maps to the same `InputState`. Games never read raw keyboard events.

### 5.3 Renderer

All games render to an **offscreen canvas at 256×224** (NES resolution). This is then drawn to the visible canvas with `imageSmoothingEnabled = false`. CSS `image-rendering: pixelated` handles the upscale. The visible canvas fills the GameBoy screen cutout area.

Helper utilities:
- `drawSprite(spriteSheet, sx, sy, sw, sh, dx, dy, dw, dh)` — blit from spritesheet
- `drawText(text, x, y, color, size)` — pixel font rendering (built-in bitmap font)
- `drawRect(x, y, w, h, color)` — filled rectangle
- `camera.shake(intensity, duration)` — screen shake offset applied before render
- `camera.flash(color, duration)` — full-screen flash effect

### 5.4 Sprite System

Single shared spritesheet PNG loaded once. Each sprite referenced by source rectangle `{x, y, w, h}` in a sprite atlas JSON.

```typescript
interface SpriteAnimation {
  frames: Array<{ sx, sy, sw, sh }>;
  frameDuration: number;   // in ticks (at 60fps)
  loop: boolean;
}
```

The sprite system handles frame-based animation. Each entity holds a reference to its current animation and frame index.

### 5.5 Particle System

Pool-based: pre-allocate ~200 particles, recycle dead ones. No GC pressure.

```typescript
interface Particle {
  x, y: number;
  vx, vy: number;
  life: number;        // remaining ticks
  maxLife: number;
  color: string;
  size: number;
  gravity: number;     // optional downward acceleration
}
```

Presets per game event: `EXPLOSION`, `SPARKLE`, `TRAIL`, `SCREEN_CLEAR`, `HIT_FLASH`.

### 5.6 Collision System

AABB (Axis-Aligned Bounding Box) only. Every game entity has a bounding box. The play area is small enough that a flat array check suffices (no spatial partitioning needed for <100 entities).

```typescript
function intersects(a: AABB, b: AABB): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}
```

Collision layers: `PLAYER`, `PLAYER_PROJECTILE`, `ENEMY`, `ENEMY_PROJECTILE`, `PICKUP`. Only relevant pairs are checked.

### 5.7 State Machine

Each game progresses through states:

```
TITLE → READY → PLAYING → PAUSED → GAME_OVER
                                  → COMPLETE
```

`COMPLETE` is distinct from `GAME_OVER` — it means she beat the final wave/level/boss. This triggers the completion flag for the birthday unlock. The engine enforces valid transitions and prevents, e.g., pausing during `GAME_OVER`.

### 5.8 Game Interface Contract

Every game implements this interface:

```typescript
interface Game {
  metadata: {
    id: number;           // 1-7
    name: string;
    color: string;        // hex, for UI theming
    tagline: string;
    controls: string;     // human-readable control description
    maxScore: number;     // plausible ceiling for server validation
    minDurationS: number; // minimum play time for a valid score
  };

  init(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  update(dt: number, input: InputState): void;
  render(ctx: CanvasRenderingContext2D): void;
  reset(): void;
  getState(): GameState;
  destroy(): void;
}

interface GameState {
  score: number;
  level: number;
  lives: number;
  isComplete: boolean;
  isGameOver: boolean;
}
```

The engine instantiates the game, runs the loop, and reads `getState()` each frame.

---

## 6. The 7 Games

Each game gets its own detailed spec file (see [Spec File Manifest](#18-spec-file-manifest)). Below is the consolidated design for each.

### Game 1: Bantha Baker (Space Invaders / Galaga)

**Genre:** Fixed shooter
**Premise:** Pilot a Millennium Falcon-shaped bread oven. Fire baguettes upward at descending TIE Fighter formations.
**Mechanics:**
- TIE formations descend in grid, some break formation for Galaga-style dive attacks
- Bread projectiles fired upward (1 or 2 on screen at a time, upgradeable)
- Tequila bottle drops from destroyed TIEs → weapon upgrade chain:
  - Baguette (default, single shot) → Croissant (3-way spread) → Sourdough (homing) → Pretzel (piercing, goes through enemies)
- Getting hit downgrades weapon by one tier (not instant death)
- 3 lives, lose a life when hit at base tier
- Boss every 5 waves: AT-AT (wave 5), Star Destroyer (wave 10), Death Star (wave 15 / final)
- **Completion condition:** Beat wave 15 (Death Star boss)
- Score multiplier builds with consecutive hits without missing

### Game 2: Cantina Run (Side-scrolling Run & Gun)

**Genre:** Auto-scrolling side-scroller (Metal Slug lite)
**Premise:** Cantina bartender defending the bar from an Imperial raid.
**Mechanics:**
- Auto-scrolling left-to-right through environments: cantina interior → alley → hangar → docking bay
- Jump + throw bread rolls (arc trajectory, affected by gravity)
- Tequila bombs: screen-clear, 3 per life, replenished between stages
- Enemies: Stormtroopers (walk + shoot), Probe Droids (fly + dive), Scout Troopers (fast)
- Environmental hazards: exploding barrels, collapsing shelves, steam vents
- Boss at end of each stage (4 stages):
  - Stage 1: Scout Walker (AT-ST)
  - Stage 2: Boba Fett (jetpack, bounces around)
  - Stage 3: Imperial Tank
  - Stage 4: Darth Vader
- **Completion condition:** Beat Stage 4 boss (Vader)
- 3 lives, health bar per life (3 hits per life)

### Game 3: Duel of the Loaves (Beat-em-up)

**Genre:** Side-scrolling brawler (Streets of Rage / Final Fight)
**Premise:** Rogue Jedi wielding a glowing neon baguette lightsaber.
**Mechanics:**
- Walk right through scrolling stages, enemies spawn in waves
- Light attack (Z): bread slap, fast, low damage
- Heavy attack (X): baguette uppercut, slow, high damage, small AOE
- Tequila rage mode (hold ACTION_B when rage meter full): 8 seconds of double damage + fire trail effects
- Rage meter fills from landing hits
- Destructible crates drop: tequila (health restore), bread weapons (temporary):
  - Pretzel nunchucks (fast, low range)
  - Sourdough hammer (slow, devastating, AOE)
  - Croissant boomerang (ranged, returns)
- 4 stages, each with distinct tileset:
  - Stage 1: Cantina brawl (Gamorrean guards)
  - Stage 2: Death Star corridors (Stormtroopers + droids)
  - Stage 3: Jabba's Palace (Weequay + Rancor mini-boss)
  - Stage 4: Sith Temple (Dark Jedi + final Sith Lord boss)
- **Completion condition:** Beat Stage 4 Sith Lord
- 3 lives, health bar per life (5 hits)

### Game 4: Kessel Rum Run (Frogger)

**Genre:** Top-down lane-based obstacle dodge (Frogger)
**Premise:** Smuggling bread and tequila through the Kessel Run.
**Mechanics:**
- Top-down view, grid-based movement with smooth interpolation
- Lanes scroll horizontally at different speeds with hazards: asteroids, TIE patrols, space debris
- Goal: reach rebel outpost on the opposite side of the screen
- Carrying bread cargo: +100 points per delivery
- Carrying tequila cargo: +300 points per delivery, but tequila glows → attracts Imperial attention (some lanes speed up or add extra hazards)
- Can only carry one cargo type at a time, pick up at bottom, deliver at top
- Time-limited rounds (30 seconds), decreasing by 2s each round
- Bonus rounds every 5th round: hyperspace tunnel dodge sequence (pure reaction, no grid)
- **Completion condition:** Complete round 10
- 3 lives, die on collision with any hazard

### Game 5: Cantina Tapper (Tapper)

**Genre:** Service sim (Tapper 1983)
**Premise:** Behind the Mos Eisley Cantina bar, serving aliens.
**Mechanics:**
- 4 horizontal bar lanes
- Aliens approach from the right at varying speeds
- Press SPACE to slide a tequila shot down the current lane — pushes aliens back
- If an alien reaches you (left edge): lose a life
- If a glass falls off the right edge (no alien to catch it): lose a life
- ↑↓ to switch between lanes
- ACTION_B to throw a bread platter: slows all aliens in a lane for 3 seconds
- Bread platters: 2 per wave, replenished each wave
- Special customers:
  - Darth Vader: takes 3 drinks to push back, worth 500 points
  - Han Solo: tips double points, drinks fast
  - Greedo: approaches at 2× speed
  - Wookiee: takes 2 drinks, leaves a big tip
- Bonus rounds between waves: catch bread loaves falling from cantina shelves (left/right movement, catch on head)
- **Completion condition:** Survive wave 12
- 3 lives

### Game 6: Death Star Pac-Man (Maze Chase)

**Genre:** Maze chase (Pac-Man)
**Premise:** Navigate Death Star corridors collecting bread crumbs.
**Mechanics:**
- Top-down maze viewed from above, Death Star corridor aesthetic
- Bread crumbs = dots (240 per maze, 10 points each)
- 4 tequila bottles in corners = power pellets
- Drinking tequila: 8-second power mode, can force-push Stormtroopers back to detention block (200→400→800→1600 chain points)
- 4 Stormtrooper "ghosts" with distinct AI:
  - Red (Blinky equivalent): direct chase, targets player position
  - Pink (Pinky equivalent): ambush, targets 4 tiles ahead of player
  - Blue (Inky equivalent): flanker, uses red's position as reference
  - Orange (Clyde equivalent): random patrol, flees when close
- Warp tunnels = blast doors (sides of maze)
- Bonus items appear in center: lightsaber (100), thermal detonator (300), holocron (500), golden dice (700)
- Maze layout changes every 3 levels (3 unique mazes × 3 cycles = 9 total levels)
- Speed increases each cycle
- **Completion condition:** Clear all 9 levels (3 mazes × 3 speed cycles)
- 3 lives, die on Stormtrooper contact (when not powered up)
- Cutscene intermissions every 3 levels (simple pixel art Star Wars scenes)

### Game 7: Baguette Breakout (Arkanoid)

**Genre:** Brick breaker (Arkanoid / Breakout)
**Premise:** Baguette paddle, bread roll ball, shatter TIE Fighter formations.
**Mechanics:**
- Baguette paddle at bottom, bread roll bounces off it
- Brick formations arranged in Star Wars shapes:
  - Levels 1-4: Imperial logo
  - Levels 5-8: TIE Fighter silhouette
  - Levels 9-12: Star Destroyer outline
  - Levels 13-16: Death Star
  - Levels 17-20: Vader's helmet
- Brick types: normal (1 hit), reinforced/shielded (2 hits, silver), indestructible (gold, walls)
- Tequila power-up drops from broken bricks:
  - Multi-ball (3 balls)
  - Wide baguette (paddle 2× width)
  - Sticky dough (ball sticks to paddle, aim and release)
  - Fire bread (pierces through bricks without bouncing)
  - Laser baguette (paddle shoots upward, 2 shots at a time)
  - Extra life (rare)
- Boss patterns every 5 levels: formation shoots bread rolls back at you, must dodge while keeping ball in play
- **Completion condition:** Clear all 20 levels
- 3 lives, lose a life when ball falls below paddle
- Score multiplier for consecutive brick hits without paddle contact

---

## 7. Hub — Cartridge Shelf & GameBoy Frame

### GameBoy Frame

Always on screen. A styled `div` mimicking a GameBoy Color shell:
- Dark purple/grey body with rounded corners
- Screen cutout in center (where canvas / menus render)
- "STAR WARS ARCADE" printed above screen (where "GAME BOY" normally sits)
- Decorative D-pad (left side below screen) and A/B buttons (right side)
  - Cosmetic on desktop, **functional touch targets on mobile**
- Speaker grille dots (bottom-right, cosmetic)
- Power LED indicator (glows green when a game is active)
- Cartridge slot at top (visible — cartridges insert here during animation)

### Cartridge Shelf

Below the GameBoy on mobile, beside it on wider screens.

- Wooden shelf visual with slight perspective
- 7 cartridges standing upright, each color-coded to its game
- Each cartridge has:
  - Game name printed on the label (pixel font)
  - Tiny genre icon (joystick, sword, ship, etc.)
  - Completion star (gold star overlaid when game is beaten)
- Hover → cartridge tilts slightly + name glows
- Click → **insertion animation sequence**:
  1. Cartridge lifts off shelf (0.3s ease-out)
  2. Floats up to GameBoy cartridge slot (0.4s)
  3. Slides down into slot with a satisfying click sound (0.2s)
  4. Screen brightens from black
  5. Boot sequence: pixel logo drops down (like real GameBoy boot), chime plays (1.5s)
  6. Game title screen loads → "PRESS START"

During gameplay, cartridge is visually "in" the GameBoy.

On quit / game over:
1. **Eject animation**: cartridge pops up out of slot (0.2s)
2. Floats back to shelf position (0.4s)
3. Settles with a slight bounce

### First Visit Flow

1. **Splash screen**: Star Wars-style logo + "A long time ago in an arcade far, far away..."
2. **Invite code entry**: Text input, pixel font, validates against server
3. **Name entry**: Arcade-style character picker (3-letter initials or full name — configurable)
4. **Hub loads**: Cartridge shelf appears with all 7 games

### Birthday Cartridge (8th)

After all 7 completions, a **golden cartridge** appears on the shelf. It replays the birthday reveal sequence. Always accessible after first unlock.

---

## 8. Backend Architecture

### Route Groups

#### `/api/auth`

| Method | Path | Body | Returns | Notes |
|--------|------|------|---------|-------|
| POST | `/join` | `{ invite_code, display_name }` | `{ token, player }` | Validates code, creates player, returns JWT |
| GET | `/me` | — | `{ player, completions, stats }` | Current player info + completion map |

JWT payload: `{ player_id, display_name, is_admin, exp }`. Long-lived (30 days).

#### `/api/scores`

| Method | Path | Body | Returns | Notes |
|--------|------|------|---------|-------|
| POST | `/submit` | `{ game_id, score, level_reached, play_duration_s }` | `{ score_id, is_personal_best }` | Validates plausibility, rate-limited 1/game/10s |
| GET | `/leaderboard/{game_id}` | — | `[{ display_name, score, submitted_at }]` | Top 10 per game |
| GET | `/leaderboard/aggregate` | — | `[{ display_name, total_score, games_completed }]` | Sum of personal bests |

**Server-side validation:**
- `game_id` must be 1-7
- `score` must be ≤ game's `maxScore` (from config table)
- `play_duration_s` must be ≥ game's `minDurationS`
- Rate limit: 1 submission per game per 10 seconds per player
- Updates personal best if new score exceeds existing

#### `/api/progress`

| Method | Path | Body | Returns | Notes |
|--------|------|------|---------|-------|
| POST | `/complete` | `{ game_id }` | `{ success }` | Marks game complete for player. Server verifies player has submitted a score reaching final level for this game. Idempotent. |
| GET | `/status` | — | `{ completions: {1: bool, ...}, all_complete, birthday_message? }` | `birthday_message` only non-null when `all_complete` is true |

#### `/api/admin` (requires `is_admin` JWT)

| Method | Path | Body | Returns | Notes |
|--------|------|------|---------|-------|
| GET | `/analytics` | — | Full analytics payload | Per-game play counts, score distributions (min/avg/max/p50/p90), per-player sessions, time-of-day histogram, completion rates |
| PUT | `/birthday-message` | `{ message }` | `{ success }` | Update the hidden birthday message without redeploy |
| POST | `/invite-codes` | `{ count, max_uses }` | `[{ code }]` | Generate new invite codes |
| GET | `/players` | — | `[{ player, stats }]` | All players with their stats |

---

## 9. Database Schema

### Tables

```sql
CREATE TABLE invite_codes (
    code VARCHAR(16) PRIMARY KEY,
    created_by INTEGER REFERENCES players(id),
    max_uses SMALLINT NOT NULL DEFAULT 5,
    current_uses SMALLINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE players (
    id SERIAL PRIMARY KEY,
    display_name VARCHAR(32) NOT NULL,
    invite_code_used VARCHAR(16) NOT NULL REFERENCES invite_codes(code),
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE scores (
    id SERIAL PRIMARY KEY,
    player_id INTEGER NOT NULL REFERENCES players(id),
    game_id SMALLINT NOT NULL CHECK (game_id BETWEEN 1 AND 7),
    score INTEGER NOT NULL CHECK (score >= 0),
    level_reached SMALLINT NOT NULL,
    play_duration_s INTEGER NOT NULL CHECK (play_duration_s > 0),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_scores_leaderboard ON scores(game_id, score DESC);
CREATE INDEX idx_scores_personal_best ON scores(player_id, game_id, score DESC);

CREATE TABLE completions (
    player_id INTEGER NOT NULL REFERENCES players(id),
    game_id SMALLINT NOT NULL CHECK (game_id BETWEEN 1 AND 7),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (player_id, game_id)
);

CREATE TABLE config (
    key VARCHAR(64) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed data
INSERT INTO config (key, value) VALUES
    ('birthday_message', '"Happy Birthday Sofia! 🎂"'),
    ('score_limits', '{"1": 999999, "2": 999999, "3": 999999, "4": 999999, "5": 999999, "6": 999999, "7": 999999}'),
    ('min_durations', '{"1": 30, "2": 60, "3": 60, "4": 20, "5": 30, "6": 30, "7": 30}');
```

### Circular Reference Note

`invite_codes.created_by` references `players.id`, but the first invite code must exist before any player. Solution: seed initial invite codes with `created_by = NULL` (admin bootstrap codes).

---

## 10. Birthday Reveal System

When `GET /api/progress/status` returns `all_complete: true` for the first time, the frontend triggers a cinematic sequence rendered on the same canvas engine:

1. **Glitch phase** (2s): Screen distortion — scanline displacement, RGB channel separation, fake error text flickering: `"CARTRIDGE ERROR 0xBDAY"`, `"SIGNAL LOST"`, random hex
2. **Blackout** (1s): Screen fades to pure black
3. **Alt-boot** (2s): A different, slower boot sequence. Quieter, more dramatic. Different chime — lower pitch, reverb
4. **Star Wars crawl** (15-20s): The birthday message scrolling in classic yellow-on-starfield perspective text. Message fetched from server config, so you can update it remotely.
5. **Pixel scene** (held until keypress): Birthday cake pixel art, her name in huge pixel letters, fireworks particle effects continuously spawning. The audio engine plays a celebratory chiptune melody.
6. **Return**: "PRESS ANY KEY" prompt → back to hub. A **golden 8th cartridge** is now permanently on the shelf to replay the sequence.

---

## 11. Audio Engine

Fully procedural synthesis via Web Audio API. Zero audio file dependencies.

### Sound Engine API

```typescript
class SoundEngine {
  playTone(freq: number, duration: number, type: OscillatorType, volume?: number): void;
  playNoise(duration: number, volume?: number): void;  // white noise burst for explosions
  playSequence(notes: Note[], tempo: number): void;     // melody playback
  playDrum(type: 'kick' | 'snare' | 'hihat'): void;    // percussive hits
  setMasterVolume(v: number): void;
  mute(): void;
  unmute(): void;
}

interface Note {
  freq: number;       // Hz, 0 = rest
  duration: number;   // in beats
  type?: OscillatorType;
}
```

### Per-Game Sound Palettes

Each game defines mappings from events to synthesis parameters:

```typescript
interface GameSoundPalette {
  fire: SoundDef;
  hit: SoundDef;
  enemyDeath: SoundDef;
  playerDeath: SoundDef;
  powerUp: SoundDef;
  bossAppear: SoundDef;
  levelComplete: SoundDef;
  backgroundLoop: Note[];     // repeating arpeggio/melody
  backgroundTempo: number;
}
```

Background music: simple 4-8 bar loops per game, different key and tempo. Built from `playSequence` on repeat. Music mutes on pause, resumes on unpause.

### Boot chime

The GameBoy boot chime is a descending two-note sequence: ~783Hz (G5) for 0.1s → ~523Hz (C5) for 0.2s with a slight decay envelope. Synthesized on demand.

---

## 12. Sprite & Art Strategy

### Hybrid Approach

One shared spritesheet for recurring characters + procedural rendering for everything structural.

### Shared Spritesheet Contents (~80-100 sprites total)

**Characters (each: idle 2-frame, walk 4-frame, hit 1-frame, death 2-frame)**
- Player: bartender, jedi, pilot (3 variants)
- Stormtrooper
- Darth Vader
- Boba Fett

**Aliens (idle + walk, 2-4 frames each)**
- Rodian, Jawa, Wookiee, Twi'lek, Gamorrean Guard, Battle Droid

**Objects**
- Bread types: baguette, croissant, sourdough, pretzel (projectile + pickup states)
- Tequila bottle (pickup + power-up indicator)
- TIE Fighter (3 variants: standard, interceptor, bomber)
- Explosion sequence (4 frames, shared)
- Power-up icons
- Heart / life indicator
- Star (completion indicator)
- Bread crumbs (Pac-Man dots)

**UI**
- Pixel font (glyphs for A-Z, 0-9, common punctuation)
- HUD elements (score frame, life bar segments)

### Procedural / Geometric

Everything else is drawn with `fillRect` / `strokeRect` / `arc`:
- Backgrounds (star fields, cantina walls, corridors, maze walls)
- Bar surfaces (Tapper)
- Brick formations (Breakout)
- Asteroids / debris (Kessel Run)
- Particles (all games)
- UI overlays, menus, pause screen
- Birthday cake (reveal scene)

### Sprite Dimensions

All sprites designed at native resolution (no sub-pixel). Character sprites: 8×12 or 12×16 pixels. Objects: 4×4 to 8×8 pixels. The 256×224 canvas gives plenty of space.

### Spritesheet Format

Single PNG file, power-of-two dimensions (512×512 or 256×256). Accompanying JSON atlas:

```json
{
  "stormtrooper_idle_0": { "x": 0, "y": 0, "w": 12, "h": 16 },
  "stormtrooper_idle_1": { "x": 12, "y": 0, "w": 12, "h": 16 },
  ...
}
```

---

## 13. Infrastructure & Deployment

### Docker Compose

```yaml
services:
  frontend:
    image: caddy:2-alpine
    ports:
      - "443:443"
      - "80:80"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - ./frontend/dist:/srv
      - caddy_data:/data
    depends_on:
      - api

  api:
    build: ./backend
    environment:
      - DATABASE_URL=postgresql+asyncpg://arcade:${DB_PASS}@db:5432/arcade
      - JWT_SECRET=${JWT_SECRET}
      - ADMIN_INVITE_CODE=${ADMIN_INVITE_CODE}
    depends_on:
      - db

  db:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=arcade
      - POSTGRES_USER=arcade
      - POSTGRES_PASSWORD=${DB_PASS}
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  caddy_data:
  pgdata:
```

### Caddyfile

```
cantina.{$DOMAIN} {
    handle /api/* {
        reverse_proxy api:8000
    }
    handle {
        root * /srv
        file_server
        try_files {path} /index.html
    }
}
```

### Deployment

1. Push to git
2. SSH into VPS
3. `git pull && docker compose build && docker compose up -d`
4. Caddy auto-provisions HTTPS

Future: GitHub Actions CI/CD pipeline (post-MVP).

---

## 14. Project Structure

```
sofia-arcade/
├── frontend/
│   ├── public/
│   │   └── sprites/              # Spritesheet PNG + atlas JSON
│   ├── src/
│   │   ├── engine/               # Shared game engine
│   │   │   ├── Engine.ts         # Game loop, mount/unmount
│   │   │   ├── InputManager.ts   # Keyboard + touch normalization
│   │   │   ├── Renderer.ts       # Canvas helpers, camera
│   │   │   ├── SpriteSheet.ts    # Atlas loading, frame animation
│   │   │   ├── Particles.ts      # Pool-based particle system
│   │   │   ├── Collision.ts      # AABB detection + layers
│   │   │   ├── StateMachine.ts   # Game state transitions
│   │   │   └── types.ts          # Shared interfaces (Game, InputState, etc.)
│   │   ├── audio/
│   │   │   ├── SoundEngine.ts    # Web Audio synth
│   │   │   └── palettes/         # Per-game sound definitions
│   │   │       ├── bantha-baker.ts
│   │   │       ├── cantina-run.ts
│   │   │       └── ...
│   │   ├── games/                # 7 game implementations
│   │   │   ├── bantha-baker/
│   │   │   │   ├── BanthaBaker.ts        # Main game class
│   │   │   │   ├── entities.ts           # TIEs, projectiles, power-ups
│   │   │   │   ├── formations.ts         # Wave patterns
│   │   │   │   └── bosses.ts             # Boss behaviors
│   │   │   ├── cantina-run/
│   │   │   ├── duel-of-loaves/
│   │   │   ├── kessel-rum-run/
│   │   │   ├── cantina-tapper/
│   │   │   ├── death-star-pacman/
│   │   │   └── baguette-breakout/
│   │   ├── hub/                  # GameBoy frame + cartridge shelf
│   │   │   ├── GameBoyFrame.tsx
│   │   │   ├── CartridgeShelf.tsx
│   │   │   ├── Cartridge.tsx
│   │   │   ├── BootSequence.tsx
│   │   │   └── animations.ts    # Insert/eject CSS keyframes
│   │   ├── screens/              # Full-page views
│   │   │   ├── HubScreen.tsx
│   │   │   ├── GameScreen.tsx
│   │   │   ├── LeaderboardScreen.tsx
│   │   │   ├── AuthScreen.tsx
│   │   │   ├── AdminDashboard.tsx
│   │   │   └── BirthdayReveal.tsx
│   │   ├── api/                  # Backend communication
│   │   │   ├── client.ts         # Fetch wrapper with JWT
│   │   │   └── types.ts          # API response types
│   │   ├── context/
│   │   │   └── AppContext.tsx     # Global state (useReducer)
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   └── vitest.config.ts
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app, CORS, lifespan
│   │   ├── config.py             # Settings via pydantic-settings
│   │   ├── database.py           # Async engine + session factory
│   │   ├── auth.py               # JWT encode/decode, dependency
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── scores.py
│   │   │   ├── progress.py
│   │   │   └── admin.py
│   │   ├── models/               # SQLAlchemy ORM models
│   │   │   ├── player.py
│   │   │   ├── invite_code.py
│   │   │   ├── score.py
│   │   │   ├── completion.py
│   │   │   └── config.py
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   │   ├── auth.py
│   │   │   ├── scores.py
│   │   │   ├── progress.py
│   │   │   └── admin.py
│   │   └── services/             # Business logic
│   │       ├── score_service.py
│   │       ├── progress_service.py
│   │       └── analytics_service.py
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── alembic.ini
│   ├── Dockerfile
│   ├── requirements.txt
│   └── pyproject.toml
├── docs/                         # Spec files (generated by planner agent)
│   ├── prompt-sofia.md           # THIS FILE — master spec
│   ├── SPEC-engine.md            # Game engine detailed spec
│   ├── SPEC-game-1-bantha-baker.md
│   ├── SPEC-game-2-cantina-run.md
│   ├── SPEC-game-3-duel-of-loaves.md
│   ├── SPEC-game-4-kessel-rum-run.md
│   ├── SPEC-game-5-cantina-tapper.md
│   ├── SPEC-game-6-death-star-pacman.md
│   ├── SPEC-game-7-baguette-breakout.md
│   ├── SPEC-hub.md               # GameBoy frame + cartridge shelf
│   ├── SPEC-backend.md           # API + DB + auth
│   ├── SPEC-audio.md             # Sound engine + palettes
│   ├── SPEC-sprites.md           # Sprite atlas + art pipeline
│   ├── SPEC-birthday.md          # Reveal sequence
│   └── SPEC-infra.md             # Docker, Caddy, deployment
├── .claude/
│   ├── commands/                 # Custom slash commands for this project
│   │   ├── plan-phase.md         # /plan-phase — plan next implementation phase
│   │   ├── implement-game.md     # /implement-game — implement a specific game
│   │   ├── review-game.md        # /review-game — playtest + review a game
│   │   ├── build-check.md        # /build-check — full build + lint + test
│   │   └── deploy.md             # /deploy — build + push + deploy
│   ├── settings.json
│   └── CLAUDE.md                 # Project-level instructions
├── docker-compose.yml
├── Caddyfile
├── .env.example
├── .gitignore
└── README.md
```

---

## 15. Agentic Development Plan

This section defines how Claude Code CLI (Opus 4.6) operates as the primary development agent, using the ECC (Everything-Claude-Code) plugin for structured multi-agent workflows.

### Prerequisites

ECC plugin is already installed and configured. Before starting Phase 0, verify project-level setup:

```bash
# Confirm ECC is active
/harness-audit

# Run from the project root after scaffold
# The CLAUDE.md and .claude/commands/ are created in Phase 0
```

### CLAUDE.md (Project Root)

The project `CLAUDE.md` should contain:

```markdown
# Sofia Arcade — Project Context

## What This Is
A browser-based retro arcade with 7 Star Wars-themed games, built as a birthday gift.
Master spec: docs/prompt-sofia.md

## Stack
- Frontend: React 18 + Vite + TypeScript, Canvas 2D for games
- Backend: FastAPI + SQLAlchemy 2.0 (async) + PostgreSQL 16
- Infra: Docker Compose + Caddy on Netcup VPS

## Key Decisions
- Games are pure Canvas 2D, React only for UI shell
- NES resolution (256×224), upscaled with pixelated rendering
- Web Audio API for all sound (zero audio files)
- JWT auth via invite codes (no passwords)
- Single shared spritesheet for all games

## Rules
- All game classes implement the Game interface in engine/types.ts
- Games never import React, never call fetch, never touch DOM
- Fixed timestep at 60Hz, variable render
- Ruff + pyright for backend, ESLint + prettier for frontend
- Conventional commits: feat/fix/refactor/docs/test/chore

## Agents
- Use planner for phase planning, architect for design decisions
- Use tdd-guide for all engine and backend code
- Use code-reviewer before any merge to main
- /plan-phase for phase-level planning
- /implement-game for individual game implementation
- /build-check for full CI pipeline

## Development Flow
1. Read prompt-sofia.md for full context
2. Read relevant SPEC-*.md for current task
3. Plan → TDD → Implement → Review → Ship
4. Compact at phase boundaries using /compact with session summary
5. Git checkpoint after each completed phase
```

### Agent Delegation Model

The orchestrating agent (Opus 4.6) delegates to specialized subagents:

| Task | Agent | ECC Command | Model |
|------|-------|-------------|-------|
| Phase planning | planner | `/plan` | opus |
| System design decisions | architect | — | opus |
| Writing tests first | tdd-guide | `/tdd` | sonnet |
| Game implementation | (direct) | `/implement-game` | opus (complex), sonnet (simple) |
| Code quality review | code-reviewer | `/code-review` | sonnet |
| Security audit | security-reviewer | `/security-scan` | sonnet |
| E2E testing | e2e-runner | `/e2e` | sonnet |
| Documentation sync | doc-updater | — | sonnet |
| Build error resolution | build-error-resolver | `/build-fix` | sonnet |

### Subagent Context Strategy

Each subagent gets a focused context window. The orchestrator does NOT dump the full prompt-sofia.md into every subagent call. Instead:

- **Planner** gets: prompt-sofia.md + current phase section + risk register
- **TDD subagent** gets: relevant SPEC file + engine/types.ts + existing test patterns
- **Game implementation** gets: relevant SPEC file + engine/ source + one reference game implementation
- **Code reviewer** gets: the diff + relevant SPEC file + coding standards
- **Build error resolver** gets: error output + relevant source files only

This is the **iterative retrieval pattern** from ECC: start narrow, widen only if the subagent asks for more.

---

## 16. ECC Integration & Commands

### ECC Commands Used in This Project

| Command | When | What It Does |
|---------|------|--------------|
| `/plan` | Start of each phase | Planner agent creates implementation blueprint, identifies risks, breaks into steps. BLOCKS until human confirms. |
| `/tdd` | All engine + backend code | TDD-guide enforces write-test-first, implements, refactors. |
| `/code-review` | Before merging any phase | Code-reviewer audits quality, security, patterns. |
| `/security-scan` | After backend routes are implemented | Security-reviewer does OWASP Top 10 audit on API. |
| `/e2e` | After hub + auth + leaderboard complete | E2E runner generates Playwright tests for critical flows. |
| `/build-fix` | When build breaks | Build-error-resolver analyzes and fixes. |
| `/learn` | End of each major phase | Extracts patterns from the session into reusable skills. |
| `/checkpoint` | After each phase completion | Saves verification state for continuity. |
| `/compact` | At phase boundaries | Strategic compaction to manage context window. |
| `/skill-create` | After phase 3 (enough patterns established) | Generates project-specific skills from git history. |
| `/harness-audit` | Once during setup | Validates ECC configuration is correct. |
| `/loop-start` | For extended implementation sessions | Starts a managed agentic loop with quality gates. |
| `/quality-gate` | Before phase sign-off | Runs quality gate checks (lint, test, coverage). |

### Custom Project Commands

These go in `.claude/commands/`:

#### `/plan-phase`
```markdown
Read docs/prompt-sofia.md section "Phase Execution Playbook" and identify the
current phase based on git log and project state. Then invoke the planner agent
to create a detailed implementation plan for the NEXT incomplete phase.

Include:
1. Prerequisites check (which previous phases must be complete)
2. Files to create/modify
3. Dependency installations needed
4. Test strategy
5. Estimated subagent calls
6. Risk factors

WAIT FOR CONFIRMATION before proceeding.
```

#### `/implement-game`
```markdown
Implement a specific game. Usage: /implement-game <game-number>

1. Read docs/SPEC-game-{n}-*.md for full game specification
2. Read src/engine/types.ts for the Game interface contract
3. Read one existing game implementation as reference pattern (if any exist)
4. Plan the entity hierarchy and game state
5. Write tests for core mechanics (collision, scoring, state transitions)
6. Implement the game class
7. Wire up the sound palette
8. Manual smoke test via dev server
9. /code-review the result

Each game should be completable in a single focused session.
```

#### `/review-game`
```markdown
Review and playtest a specific game implementation.

1. Read the game's SPEC file
2. Read the implementation
3. Verify: all mechanics from spec are implemented
4. Verify: Game interface contract is satisfied
5. Verify: No DOM access, no fetch calls, no React imports
6. Verify: Sound palette is defined and events are triggered
7. Verify: Completion condition works correctly
8. Run tests
9. List any deviations from spec
```

#### `/build-check`
```markdown
Run full CI pipeline locally:

1. Frontend: npm run lint && npm run typecheck && npm run test && npm run build
2. Backend: ruff check . && pyright . && pytest
3. Report any failures
4. If clean: "Ready to deploy"
```

---

## 17. Phase Execution Playbook

### Phase 0: Project Bootstrap (Session 1)

**Goal:** Scaffold everything, install deps, verify the skeleton builds.

**Steps:**
1. Create monorepo structure per Section 14
2. `npm create vite@latest frontend -- --template react-ts`
3. Install frontend deps: (none beyond Vite defaults initially)
4. Create `backend/` with FastAPI scaffold: `main.py`, `config.py`, `database.py`
5. Install backend deps: `fastapi`, `uvicorn`, `sqlalchemy[asyncio]`, `asyncpg`, `pyjwt`, `pydantic-settings`, `alembic`
6. Create `docker-compose.yml`, `Caddyfile`, `.env.example`
7. Write `CLAUDE.md` at project root
8. Write `.claude/commands/` custom commands
9. Verify: `npm run dev` serves React app, `uvicorn` starts, `docker compose up` runs all 3 services
10. **Git checkpoint:** `feat: project scaffold`

**ECC flow:** `/plan` → confirm → implement → `/build-check` → `/checkpoint`

### Phase 1: Game Engine (Session 2-3)

**Goal:** Build the shared engine that all 7 games depend on.

**Steps:**
1. `/plan` the engine phase using SPEC-engine.md
2. `/tdd` for each engine module:
   - `Engine.ts` — game loop with fixed timestep
   - `InputManager.ts` — keyboard + touch normalization
   - `Renderer.ts` — canvas helpers, camera, shake, flash
   - `SpriteSheet.ts` — atlas loading, animation frames
   - `Particles.ts` — pool-based particle system
   - `Collision.ts` — AABB + collision layers
   - `StateMachine.ts` — game state transitions
   - `types.ts` — all shared interfaces
3. `/code-review` the engine
4. Write a minimal test game (bouncing ball) to prove the engine works end-to-end
5. **Git checkpoint:** `feat: game engine core`

**ECC flow:** `/plan` → `/tdd` per module → `/code-review` → `/checkpoint` → `/compact`

### Phase 2: Audio Engine (Session 3)

**Goal:** Procedural Web Audio synth, boot chime, one test palette.

**Steps:**
1. Implement `SoundEngine.ts`
2. Implement boot chime
3. Implement one game's sound palette as reference
4. Test: sounds play correctly, mute/unmute works, no crackling
5. **Git checkpoint:** `feat: audio engine`

### Phase 3: Backend (Session 4)

**Goal:** Full REST API, database, auth, all endpoints working.

**Steps:**
1. `/plan` the backend phase using SPEC-backend.md
2. Alembic init + initial migration with all 5 tables
3. `/tdd` for each router:
   - `auth.py` — invite codes, JWT, join flow
   - `scores.py` — submission with validation, leaderboard queries
   - `progress.py` — completion tracking, birthday unlock logic
   - `admin.py` — analytics aggregations, message management
4. Seed initial invite codes (admin + one for Sofia)
5. `/security-scan` the API
6. `/code-review`
7. Test with `httpie` or `curl` against running server
8. **Git checkpoint:** `feat: backend api complete`

**ECC flow:** `/plan` → `/tdd` per router → `/security-scan` → `/code-review` → `/checkpoint` → `/compact`

### Phase 4: Hub UI (Session 5)

**Goal:** GameBoy frame, cartridge shelf, boot/eject animations, auth flow, all working.

**Steps:**
1. `/plan` using SPEC-hub.md
2. Implement `GameBoyFrame.tsx` — the physical shell
3. Implement `CartridgeShelf.tsx` + `Cartridge.tsx`
4. Implement insertion / boot / eject animations
5. Implement `AuthScreen.tsx` — invite code entry + name picker
6. Implement `AppContext.tsx` — global state
7. Implement `api/client.ts` — fetch wrapper with JWT
8. Wire hub to backend: auth flow works, player info displays
9. Implement touch controls overlay for mobile
10. **Git checkpoint:** `feat: hub ui complete`

### Phase 5: Games 1-3 (Sessions 6-8)

**Goal:** First 3 games playable, scoring works, completable.

**Steps (per game):**
1. `/implement-game <n>`
2. Implement the game class + entities + behaviors
3. Wire up sound palette
4. Test completion condition
5. Wire score submission to backend
6. `/review-game <n>`
7. **Git checkpoint per game:** `feat: game-{n} {name}`

Recommended order: Game 1 (Bantha Baker) first — simplest, proves the full pipeline. Then Game 5 (Cantina Tapper) — different genre, stress-tests the engine differently. Then Game 7 (Baguette Breakout) — another distinct genre.

### Phase 6: Games 4-7 (Sessions 9-12)

**Goal:** Remaining 4 games playable.

Same pattern as Phase 5. Recommended order: Game 4 (Kessel Rum Run), Game 6 (Death Star Pac-Man), Game 2 (Cantina Run), Game 3 (Duel of the Loaves). Last two are highest scope (multiple stages, boss fights, more complex state).

### Phase 7: Leaderboard + Progress UI (Session 13)

**Goal:** Leaderboard screens, completion tracking UI, aggregate scores.

**Steps:**
1. Implement `LeaderboardScreen.tsx` (per-game + aggregate views)
2. Add completion stars to cartridges on the shelf
3. Wire `GET /progress/status` polling after every game-over
4. Test the full flow: play → submit → leaderboard updates → completion tracks
5. **Git checkpoint:** `feat: leaderboard and progress ui`

### Phase 8: Birthday Reveal (Session 14)

**Goal:** The cinematic birthday sequence works end-to-end.

**Steps:**
1. Implement the glitch → blackout → alt-boot → crawl → scene → return sequence
2. Fetch birthday message from server
3. Add golden 8th cartridge to shelf post-unlock
4. Test: mock all 7 completions → verify reveal triggers
5. This is the emotional payload. Spend time making it feel special.
6. **Git checkpoint:** `feat: birthday reveal sequence`

### Phase 9: Admin Dashboard (Session 15)

**Goal:** Admin panel for analytics and content management.

**Steps:**
1. Implement `AdminDashboard.tsx` with charts (recharts or simple canvas)
2. Wire to `GET /admin/analytics`
3. Birthday message editor
4. Invite code generator
5. Player list
6. **Git checkpoint:** `feat: admin dashboard`

### Phase 10: Polish + Deploy (Session 16-17)

**Goal:** Bug fixes, juice, mobile testing, deployment.

**Steps:**
1. Playtest all 7 games, fix any gameplay issues
2. Add screen shake / particles where missing
3. Mobile responsiveness pass
4. Performance pass (consistent 60fps on mid-range device)
5. Docker compose build + test on VPS
6. DNS setup for custom subdomain
7. Generate Sofia's invite code + 5 friend codes
8. Final `/code-review` + `/quality-gate`
9. **Git tag:** `v1.0.0`
10. Deploy!

---

## 18. Spec File Manifest

The planner agent should expand this master spec into individual detail files. Each file lives in `docs/` and is the single source of truth for its domain.

| File | Contents | When to Write |
|------|----------|---------------|
| `SPEC-engine.md` | Engine module APIs, fixed timestep implementation detail, input mapping table, collision layer matrix, particle presets, state machine transition table | Before Phase 1 |
| `SPEC-game-1-bantha-baker.md` | Wave patterns (all 15), enemy types + stats, weapon upgrade chain values, boss behaviors (HP, patterns, phases), scoring table, difficulty curve | Before Phase 5 |
| `SPEC-game-2-cantina-run.md` | Level layouts (4 stages), enemy types + behaviors, boss patterns, environmental hazards, projectile physics (arc trajectory math) | Before Phase 6 |
| `SPEC-game-3-duel-of-loaves.md` | Combo system, enemy types + AI, weapon stats table, rage meter values, stage layouts, boss patterns | Before Phase 6 |
| `SPEC-game-4-kessel-rum-run.md` | Lane speeds per round, hazard types, cargo scoring, time limits, bonus round design | Before Phase 6 |
| `SPEC-game-5-cantina-tapper.md` | Customer types + speeds + points, wave composition, bread platter mechanics, bonus round design, difficulty ramp | Before Phase 5 |
| `SPEC-game-6-death-star-pacman.md` | 3 maze layouts (tile maps), ghost AI algorithms, power-up timing, bonus item cycle, speed values per level, intermission designs | Before Phase 6 |
| `SPEC-game-7-baguette-breakout.md` | 20 level brick layouts (tile maps), brick type stats, power-up probabilities + durations, ball physics (angle reflection, speed increase), boss pattern mechanics | Before Phase 5 |
| `SPEC-hub.md` | GameBoy frame CSS specs (exact dimensions, colors, border-radius), cartridge dimensions, animation timing curves, first-visit flow wireframes, mobile layout breakpoints | Before Phase 4 |
| `SPEC-backend.md` | Pydantic schema definitions (request/response), JWT implementation detail, rate limiting strategy, SQL queries for analytics aggregations, error codes | Before Phase 3 |
| `SPEC-audio.md` | Frequency tables for all sound effects, background loop note sequences (per game), boot chime spec, volume envelopes, WebAudio node graph | Before Phase 2 |
| `SPEC-sprites.md` | Spritesheet layout diagram, pixel dimensions per sprite, animation frame counts, color palette constraints, atlas JSON structure | Before Phase 5 |
| `SPEC-birthday.md` | Glitch effect parameters, crawl animation math (perspective transform), firework particle presets, scene composition, timing for entire sequence | Before Phase 8 |
| `SPEC-infra.md` | Dockerfile contents, compose networking, Caddy config, env vars, backup strategy, monitoring, DNS setup steps | Before Phase 10 |

### How the Planner Agent Uses These

When entering a new phase:

1. Orchestrator reads `prompt-sofia.md` to identify current phase
2. Orchestrator invokes `/plan` with the relevant SPEC file(s) as context
3. Planner agent produces a step-by-step implementation plan
4. Human confirms the plan
5. Orchestrator executes, delegating to subagents as needed
6. At phase end: `/checkpoint` + `/compact` + git commit

If a SPEC file doesn't exist yet, the planner agent writes it first (using Section 6 of this doc as the seed), then plans the implementation.

---

## 19. Quality Gates

### Per-Phase Gates (must pass before moving to next phase)

| Check | Tool | Threshold |
|-------|------|-----------|
| TypeScript compiles | `tsc --noEmit` | Zero errors |
| ESLint | `eslint .` | Zero errors, zero warnings |
| Prettier | `prettier --check .` | All files formatted |
| Frontend tests | `vitest run` | 100% pass, ≥80% coverage on engine/ |
| Python lint | `ruff check .` | Zero violations |
| Python types | `pyright .` | Zero errors |
| Backend tests | `pytest` | 100% pass, ≥90% coverage on routers/ |
| Build | `vite build` | Succeeds, bundle <2MB |
| Docker | `docker compose build` | All images build |

### Game-Specific Gates

Each game must:
- [ ] Implement the full `Game` interface
- [ ] Be completable (reach completion condition)
- [ ] Submit scores correctly to backend
- [ ] Have all sound events wired
- [ ] Run at 60fps without drops
- [ ] Not crash on any input sequence
- [ ] Match its SPEC file (all mechanics present)

### Pre-Deploy Gates

- [ ] All 7 games pass their gates
- [ ] Birthday reveal triggers correctly on 7/7 completions
- [ ] Leaderboard updates in real-time
- [ ] Auth flow works (new invite code → join → play → score → leaderboard)
- [ ] Admin dashboard loads analytics
- [ ] Mobile touch controls work
- [ ] HTTPS works on custom domain
- [ ] Performance: ≤100ms API response times, 60fps gameplay

---

## 20. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Scope creep on individual games | High | High | Strict adherence to SPEC files. If a mechanic isn't in the spec, it doesn't get built. |
| Context window exhaustion during game implementation | High | Medium | `/compact` at phase boundaries. Each game is a fresh session. Subagents get focused context only. |
| Canvas performance on mobile | Medium | Medium | Profile early (Phase 5). Particle count caps. Reduce entity count if needed. |
| Web Audio latency / crackling | Medium | Low | Use `AudioContext.resume()` on first user interaction. Pre-create oscillator nodes. Test on multiple browsers. |
| Spritesheet art quality | Medium | Medium | Start with procedural rendering. Add sprites incrementally. The game is playable without sprites. |
| Birthday reveal feels anticlimactic | Low | High | Invest real time in Phase 8. Test with someone who doesn't know the project. The crawl text matters — write it well. |
| JWT token loss on refresh | Low | Low | Acceptable for MVP. If annoying, add cookie-based persistence later. |
| Docker networking issues on VPS | Low | Medium | Test compose locally first. Caddy's auto-config handles most complexity. |

---

## Appendix A: Token Optimization Notes

Given the project's scope (7 games + engine + backend + hub), context management is critical.

**Session structure:**
- Each phase gets its own Claude Code session
- Start each session by reading `prompt-sofia.md` (this file) + the relevant SPEC file
- `/compact` at the end of each phase with a summary of what was built
- Git checkpoint as the recovery mechanism — if context rots, start a new session from the last commit

**Model routing:**
- Opus 4.6 for: planning, architecture decisions, complex game logic (Pac-Man ghost AI, beat-em-up combo system), birthday reveal sequence
- Sonnet for: routine implementation (API routes, CRUD, straightforward game entities), tests, code review, linting fixes

**Subagent context budget:**
- Planner: ~30k tokens (spec files are dense)
- TDD: ~15k tokens (one module at a time)
- Game implementation: ~20k tokens (spec + engine types + one reference)
- Code review: ~10k tokens (diff + spec)

**ECC settings:**
```json
{
  "model": "opus",
  "env": {
    "MAX_THINKING_TOKENS": "16000",
    "CLAUDE_AUTOCOMPACT_PCT_OVERRIDE": "50"
  }
}
```

Use `/loop-start` for extended game implementation sessions with automatic quality gates.

---

*This document is the single source of truth. All SPEC files expand on sections defined here. All implementation decisions defer to this document unless explicitly overridden in a SPEC file.*
