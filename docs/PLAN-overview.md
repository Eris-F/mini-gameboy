# Sofia's Arcade — Master Plan

## Project Summary

A browser-based birthday gift for Sofia. A single classic upright arcade cabinet sits on a Japanese side street at night. The scene is modeled in Blender with baked lighting, exported as GLB, and rendered in React Three Fiber. The cabinet's CRT screen displays 12 playable mini-games rendered via Canvas 2D at NES resolution (256x224). Each game blends 2-3 of Sofia's personal interests. Beating all 12 games triggers a birthday reveal: Darth Vader holding flowers with a Smiski on his shoulder, plus "Happy Birthday" text.

Hidden Smiski figurines are scattered throughout the 3D scene as tap-to-find easter eggs.

**Deadline:** 2 days from now (March 22, 2026).
**Primary target device:** iPhone 15 Pro (must run 60fps). Also desktop.

---

## Who Is Sofia?

The recipient. Her interests drive every game theme and scene detail:

| Category | Specifics |
|----------|-----------|
| Photography | Photo booths, instant film aesthetic |
| Food & Drink | Bread (all types), tequila |
| Music | Fred Again.. |
| Star Wars | Darth Vader, Cantina, Banthas, TIE Fighters |
| Animals | Cats, Jelly Cats (plush toys) |
| Flowers | Tulips, lilies |
| Collectibles | Smiski (glow-in-dark figurines) |
| Activities | Skiing, diving, board games, card games |
| Weapons | Guns (shooting games) |

Games blend multiple interests rather than mapping 1:1.

---

## The 12 Games

| # | Name | Classic Base | Interests Blended | Est. Build |
|---|------|-------------|-------------------|------------|
| 1 | Smiski Pac-Man | Pac-Man | Smiski + Bread + Star Wars | 90 min |
| 2 | Bantha Baker | Space Invaders | Bread + Tequila + Star Wars | 90 min |
| 3 | Flower Breaker | Breakout | Jelly Cats + Flowers + Cats | 60 min |
| 4 | Bloom Tetris | Tetris | Flowers + Photography | 120 min |
| 5 | Cat Crossing | Frogger | Cats + Skiing | 90 min |
| 6 | Bread Snake | Snake | Cats + Bread + Tequila | 45 min |
| 7 | Cantina Tapper | Tapper | Tequila + Star Wars + Bread | 90 min |
| 8 | Smiski Snap | Duck Hunt | Photography + Smiski + Guns | 60 min |
| 9 | Smiski Whack | Whack-a-Mole | Smiski + Photography | 45 min |
| 10 | Synth Simon | Simon Says | Music + Flowers | 45 min |
| 11 | Sofia's Cards | Memory Match | Cards + Cats + Smiski + Jelly Cats | 45 min |
| 12 | Vader Ski | Ski Free | Skiing + Cats + Star Wars | 90 min |

**Total estimated game implementation: ~14 hours** (parallelizable across agents).

---

## Scene Description

**Setting:** A short stretch of Japanese side street at night. Medium depth — enough to feel like a real place (2-3 storefronts, some props, an alley feel). Not a full city block, not a single wall.

**Cabinet:** Classic upright arcade cabinet. Clean dark body (#1a1a2e), brandless. All game identity comes from the screen. The cabinet looks lovingly maintained — not pristine, not beaten up. Subtle wear on edges, maybe a sticker or two.

**Weather:** Post-rain. Puddles on the ground with wet reflections. No active rain. Clear sky.

**Lighting:** The cabinet is the brightest element but not the only light source. Shop fronts glow warm. A streetlight casts a pool. Neon signs add color. The vibe is vibrant and almost photorealistic, not dark and moody.

**Camera:** Locked on the cabinet with subtle idle drift (gentle sway, slight breathing). No user orbit control. On tap, the camera smoothly pushes in from the street-level establishing shot to a close-up on the screen.

**Sound:** Ambient street sounds only — distant traffic, hum of neon signs, subtle wind. No background music. Music comes only from games when playing.

**Smiski Easter Eggs:** 5 hidden Smiski figurines placed around the scene. Tap/click to discover. Finding all 5 triggers a celebration animation (they all glow brighter simultaneously).

**Birthday Reveal:** After all 12 games are beaten, the screen shows Darth Vader holding a bouquet of tulips and lilies. A Smiski sits on his shoulder. Text reads "Happy Birthday Sofia!" in a Star Wars crawl font. The 3D scene may also react (lights pulse, subtle fireworks particles).

---

## Tech Stack

### Frontend
| Dependency | Version | Purpose |
|-----------|---------|---------|
| React | 18.3.x | UI framework |
| Vite | 6.x | Build tool, dev server |
| TypeScript | 5.7.x | Type safety |
| @react-three/fiber | 8.x | Three.js React renderer |
| @react-three/drei | 9.x | R3F helpers (useGLTF, etc.) |
| three | 0.170.x | 3D engine |
| zustand | 5.x | State management |

### Games
| Technology | Detail |
|-----------|--------|
| Canvas 2D | All games render to an offscreen canvas |
| Resolution | 256x224 (NES standard) |
| Frame rate | Fixed timestep 60Hz |
| Rendering | Canvas texture applied to 3D screen mesh |

### Backend
| Dependency | Version | Purpose |
|-----------|---------|---------|
| FastAPI | 0.115.x | API framework |
| SQLAlchemy | 2.0.x | Async ORM |
| PostgreSQL | 16 | Database |
| Alembic | 1.14.x | Migrations |
| uvicorn | 0.34.x | ASGI server |

### Infrastructure
| Component | Detail |
|-----------|--------|
| Docker Compose | Orchestration (frontend, backend, postgres) |
| Caddy | Reverse proxy, auto-TLS |
| Netcup VPS | Hosting |

### Audio
| Technology | Detail |
|-----------|--------|
| Web Audio API | Procedural synthesis, zero audio files |
| Oscillators | Square, triangle, sawtooth, noise |
| Effects | Envelope (ADSR), delay, filter |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                               │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                   React App                           │   │
│  │                                                       │   │
│  │  ┌─────────────┐    ┌──────────────────────────────┐ │   │
│  │  │  React Three │    │      Game Manager            │ │   │
│  │  │  Fiber Scene │    │  (bridges React ↔ Canvas)    │ │   │
│  │  │              │    │                              │ │   │
│  │  │  - GLB Model │    │  Events:                     │ │   │
│  │  │  - Camera    │◄──►│  - onScoreUpdate             │ │   │
│  │  │  - CRT Shader│    │  - onGameOver                │ │   │
│  │  │  - Screen    │    │  - onComplete                │ │   │
│  │  │    Mesh      │    │  - onStateChange             │ │   │
│  │  └──────┬───────┘    └──────────┬───────────────────┘ │   │
│  │         │                       │                      │   │
│  │         │  Canvas Texture       │                      │   │
│  │         │◄──────────────────────┤                      │   │
│  │         │                       │                      │   │
│  │         │              ┌────────▼────────┐            │   │
│  │         │              │  Game Engine     │            │   │
│  │         │              │                  │            │   │
│  │         │              │  - Game Loop     │            │   │
│  │         │              │  - Input Manager │            │   │
│  │         │              │  - Renderer      │            │   │
│  │         │              │  - Collision     │            │   │
│  │         │              │  - Particles     │            │   │
│  │         │              │  - State Machine │            │   │
│  │         │              │  - Sound Engine  │            │   │
│  │         │              └────────┬─────────┘            │   │
│  │         │                       │                      │   │
│  │         │              ┌────────▼────────┐            │   │
│  │         │              │  12 Game Modules │            │   │
│  │         │              │  (pure Canvas 2D)│            │   │
│  │         │              └─────────────────┘            │   │
│  │         │                                              │   │
│  │  ┌──────▼───────┐                                     │   │
│  │  │  Zustand      │                                     │   │
│  │  │  Store        │  State: currentGame, scores,        │   │
│  │  │               │  completions, smiskiFound,          │   │
│  │  │               │  playerName, cameraState            │   │
│  │  └───────────────┘                                     │   │
│  └──────────────────────────────────────────────────────┘   │
│                              │                               │
│                              │ REST API                      │
│                              ▼                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              FastAPI Backend                           │   │
│  │                                                       │   │
│  │  POST /api/scores        — Submit score               │   │
│  │  GET  /api/scores/:game  — Leaderboard for game       │   │
│  │  GET  /api/scores        — Global leaderboard         │   │
│  │  POST /api/progress      — Mark game complete         │   │
│  │  GET  /api/progress/:id  — Get completion status      │   │
│  │                                                       │   │
│  │  PostgreSQL 16 (scores, completions)                  │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## User Flow

1. **Page loads.** Street scene renders. Ambient sounds begin. Camera shows establishing shot of the side street with the arcade cabinet.
2. **Idle state.** Camera gently drifts. User can tap Smiskis hidden in the scene.
3. **Tap cabinet.** Camera smoothly pushes in. If first time, a name entry prompt appears (optional — skip to play anonymously).
4. **Screen boots up.** CRT flicker effect. Boot chime plays. Game select screen appears: 3x4 grid of games.
5. **Select a game.** Virtual joystick/d-pad to navigate, A button to select. Game loads with a brief title card.
6. **Play.** Touch controls overlay on mobile (d-pad + buttons). Keyboard on desktop. Games run at 256x224 on the CRT.
7. **Game over / win.** Score shown. If new high score, submitted to leaderboard. Option to retry or return to select.
8. **Completion tracking.** Completed games get a star/checkmark on the select screen.
9. **All 12 complete.** Birthday reveal sequence triggers automatically.

---

## Timeline / Phases

### Phase 1: Foundation (Hours 0-4)
- Project scaffold (Vite + React + R3F + FastAPI + Docker)
- Game engine core (loop, input, renderer, collision, particles, state machine)
- Audio engine (Web Audio synth, boot chime)
- Backend API (scores, progress — no auth)
- CRT shader + canvas-to-texture pipeline

### Phase 2: 3D Scene (Hours 4-8)
- Blender scene (cabinet, street, storefronts, props, lighting)
- Bake textures, export GLB
- R3F scene loading + camera system (idle drift, push-in)
- Smiski placement + tap detection
- Ambient sound system

### Phase 3: Games — Batch 1 (Hours 8-16)
- Bread Snake (simplest — validate pipeline)
- Smiski Whack
- Synth Simon
- Sofia's Cards
- Smiski Snap
- Flower Breaker

### Phase 4: Games — Batch 2 (Hours 16-24)
- Smiski Pac-Man
- Bantha Baker
- Cat Crossing
- Cantina Tapper
- Bloom Tetris
- Vader Ski

### Phase 5: Polish & Deploy (Hours 24-32)
- Game select screen
- Leaderboard UI
- Birthday reveal sequence
- Mobile touch controls polish
- Performance optimization
- Deploy to VPS

### Phase 6: Testing & Buffer (Hours 32-40)
- Play through all games on iPhone
- Fix performance issues
- Fix bugs
- Final polish

---

## Key Decisions (Locked)

1. **No user authentication.** Anyone can visit. Name entry is optional, for leaderboard only.
2. **No background music in the scene.** Ambient sounds only. Music only from games.
3. **Baked lighting.** No runtime lights. Everything baked in Blender for mobile performance.
4. **Canvas 2D for games, not WebGL.** Simpler, faster to develop, proven pattern.
5. **Fixed 256x224 resolution.** All games share this. CRT shader handles the upscale.
6. **No user camera control.** Camera is scripted (idle drift + push-in). No orbit.
7. **12 games, not 7.** Expanded from original spec. Simpler games to compensate.
8. **Single GLB for scene.** One file, one load, one draw call batch.
9. **Procedural audio only.** Zero audio files to load. Everything synthesized.
10. **Completion is local + server.** LocalStorage for immediate feedback. Server for persistence.

---

## File Structure

```
mini-gameboy/
├── docs/
│   ├── PLAN-overview.md          # This file
│   ├── PLAN-3d-scene.md          # 3D scene design doc
│   └── PLAN-games-stack.md       # Games + tech implementation doc
├── frontend/
│   ├── public/
│   │   └── scene.glb             # Blender export
│   ├── src/
│   │   ├── App.tsx               # Root component
│   │   ├── main.tsx              # Entry point
│   │   ├── store/                # Zustand stores
│   │   │   └── gameStore.ts
│   │   ├── scene/                # R3F scene components
│   │   │   ├── Scene.tsx         # Main scene loader
│   │   │   ├── Cabinet.tsx       # Arcade cabinet + screen
│   │   │   ├── CRTShader.tsx     # Scanlines, curvature, glow
│   │   │   ├── Camera.tsx        # Idle drift + push-in
│   │   │   ├── Smiski.tsx        # Clickable Smiski figurines
│   │   │   └── AmbientAudio.tsx  # Street sounds
│   │   ├── engine/               # Shared game engine
│   │   │   ├── Engine.ts         # Game loop
│   │   │   ├── InputManager.ts   # Keyboard + touch
│   │   │   ├── Renderer.ts       # Canvas 2D wrapper
│   │   │   ├── Collision.ts      # AABB
│   │   │   ├── Particles.ts      # Object pool particles
│   │   │   ├── StateMachine.ts   # Game state FSM
│   │   │   ├── SpriteSheet.ts    # Sprite atlas
│   │   │   ├── types.ts          # Shared interfaces
│   │   │   ├── constants.ts      # Resolution, colors, etc.
│   │   │   └── index.ts          # Barrel export
│   │   ├── engine/audio/         # Sound engine
│   │   │   ├── SoundEngine.ts
│   │   │   ├── oscillators.ts
│   │   │   ├── envelope.ts
│   │   │   ├── drums.ts
│   │   │   ├── sequencer.ts
│   │   │   ├── boot-chime.ts
│   │   │   ├── types.ts
│   │   │   └── palettes/         # Per-game sound palettes
│   │   ├── games/                # 12 game modules
│   │   │   ├── GameManager.ts    # React ↔ Canvas bridge
│   │   │   ├── GameSelect.ts     # 3x4 grid select screen
│   │   │   ├── smiski-pacman/
│   │   │   ├── bantha-baker/
│   │   │   ├── flower-breaker/
│   │   │   ├── bloom-tetris/
│   │   │   ├── cat-crossing/
│   │   │   ├── bread-snake/
│   │   │   ├── cantina-tapper/
│   │   │   ├── smiski-snap/
│   │   │   ├── smiski-whack/
│   │   │   ├── synth-simon/
│   │   │   ├── sofias-cards/
│   │   │   └── vader-ski/
│   │   ├── ui/                   # React overlay UI
│   │   │   ├── TouchControls.tsx
│   │   │   ├── NameEntry.tsx
│   │   │   ├── Leaderboard.tsx
│   │   │   └── BirthdayReveal.tsx
│   │   └── api/                  # API client
│   │       └── client.ts
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── services/
│   ├── alembic/
│   ├── requirements.txt
│   └── Dockerfile
├── blender/
│   └── arcade-scene.blend        # Source Blender file
├── docker-compose.yml
├── Caddyfile
├── .env.example
└── CLAUDE.md
```

---

## Success Criteria

- [ ] Scene loads in < 3 seconds on iPhone 15 Pro
- [ ] Steady 60fps on iPhone 15 Pro
- [ ] All 12 games playable with touch controls
- [ ] Each game takes 1-3 minutes to beat
- [ ] Birthday reveal triggers on all 12 completions
- [ ] Leaderboard works (submit + view)
- [ ] 5 Smiskis findable in scene
- [ ] CRT effect looks convincing
- [ ] Ambient audio plays without lag
- [ ] Deployed and accessible via HTTPS on VPS
```

Now Document 2:

```markdown
