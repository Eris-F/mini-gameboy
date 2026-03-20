# Sofia's Arcade — Project Context

## What This Is
A browser-based birthday gift arcade for Sofia. A single classic upright arcade cabinet on a Japanese side street at night. 12 mini-games playable on the cabinet's CRT screen. Scene built in Blender with baked lighting, exported as GLB, loaded in React Three Fiber.

## Current Phase: 3D Scene Build (Blender)

### Blender File
- **Path:** `scene/arcade_scene.blend`
- **Save after every change** — Blender crashed and lost work once already
- **Logs:** `scene/logs/` — one log file per task batch

### What's Built So Far
- Cabinet body profile mesh (proper arcade silhouette from researched dimensions)
- Collections: Cabinet, Environment, Props, Smiskis, Lights

### What Needs Building
See `scene/logs/00-task-plan.md` for the full 70-task breakdown.

### Build Rules
1. **One component at a time** — do not one-shot multiple components
2. **Research before building** — web search for reference images/dimensions before each component
3. **Multi-angle verification** — screenshot from front, side, 3/4, and camera view after each component
4. **Save after every change** — `bpy.ops.wm.save_mainfile()`
5. **Log everything** — write findings and decisions to `scene/logs/`
6. **No joystick** — controls will be on-screen web buttons. Cabinet has D-pad + arcade buttons
7. **CRT as unified piece** — the monitor should look like one integrated recessed unit, not stacked planes

### Cabinet Dimensions (researched)
- Height: 1.73m (68"), Width: 0.61m (24"), Depth: 0.84m (33")
- Control panel: 0.94m from floor, ~7 degree angle
- Monitor center: 1.22m from floor, ~12 degree tilt back
- Marquee: ~0.23m tall at top

### Scene Design Decisions
- **Setting:** Japanese side street at night, medium depth
- **Cabinet:** Classic upright, dark navy body, lovingly maintained with character
- **Camera:** Subtle idle drift, push-in on tap
- **Weather:** Puddles but no rain
- **Lighting:** Cabinet is brightest, warm/cool contrast, vibrant photorealistic
- **Target:** iPhone 15 Pro 60fps (baked lighting, < 50k triangles)
- **Games on screen:** 12 games in 3x4 grid, all selection happens on CRT
- **Smiski easter eggs:** 5 hidden in scene, tap to find
- **Birthday reveal:** Darth Vader holding flowers with Smiski on shoulder

## Stack
- **3D Scene:** Blender → GLB export
- **Frontend:** React 18 + Vite + TypeScript + React Three Fiber + drei + zustand
- **Games:** Canvas 2D at 256x224 rendered onto CRT_Screen mesh
- **Backend:** FastAPI + SQLAlchemy 2.0 + PostgreSQL 16
- **Infra:** Docker Compose + Caddy

## Key Files
- `docs/PLAN-overview.md` — master context document
- `docs/PLAN-3d-scene.md` — full 3D scene spec
- `docs/PLAN-games-stack.md` — games + tech implementation
- `docs/old/info.md` — previous implementation summary
- `scene/logs/00-task-plan.md` — 70-task build plan

## The 12 Games
| # | Name | Base | Blend |
|---|------|------|-------|
| 1 | Smiski Pac-Man | Pac-Man | Smiski + Bread + Star Wars |
| 2 | Bantha Baker | Space Invaders | Bread + Tequila + Star Wars |
| 3 | Flower Breaker | Breakout | Jelly Cats + Flowers + Cats |
| 4 | Bloom Tetris | Tetris | Flowers + Photography |
| 5 | Cat Crossing | Frogger | Cats + Skiing |
| 6 | Bread Snake | Snake | Cats + Bread + Tequila |
| 7 | Cantina Tapper | Tapper | Tequila + Star Wars + Bread |
| 8 | Smiski Snap | Duck Hunt | Photography + Smiski + Guns |
| 9 | Smiski Whack | Whack-a-Mole | Smiski + Photography |
| 10 | Synth Simon | Simon Says | Music + Flowers |
| 11 | Sofia's Cards | Memory Match | Cards + Cats + Smiski + Jelly Cats |
| 12 | Vader Ski | Ski Free | Skiing + Cats + Star Wars |

## Agents
- Research web before building any component
- Use planner for multi-step features
- Use code-reviewer before commits
- Save Blender file after every change
