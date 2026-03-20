# Sofia Arcade — Previous Implementation Summary

## What It Was

A browser-based retro arcade platform — **Star Wars Cantina Arcade** — built as a birthday gift for Sofia. 7 playable arcade games housed inside a virtual vending machine / GameBoy interface with invite-code multiplayer leaderboards and a hidden birthday reveal on full completion.

## The Games (7 total)

1. **Bantha Baker** — Space Invaders/Galaga. Pilot a bread oven, fire baguettes at TIE Fighters. Weapon upgrade chain (baguette → croissant → sourdough → pretzel). 15 waves + 3 bosses.
2. **Cantina Run** — Side-scrolling run & gun (Metal Slug lite). Cantina bartender vs Imperial raid. 4 stages with bosses.
3. **Duel of the Loaves** — Beat-em-up (Streets of Rage). Jedi with a baguette lightsaber. Rage meter, weapon pickups, 4 stages.
4. **Kessel Rum Run** — Frogger. Smuggling bread/tequila through the Kessel Run. Grid-based movement, 10 rounds.
5. **Cantina Tapper** — Tapper (1983). Serving tequila shots to aliens at the Mos Eisley bar. 4 lanes, 12 waves.
6. **Death Star Pac-Man** — Maze chase. Collecting bread crumbs in Death Star corridors. 4 Stormtrooper ghosts with Pac-Man AI. 9 levels.
7. **Baguette Breakout** — Arkanoid. Baguette paddle, bread ball, TIE Fighter brick formations. 20 levels.

All games were Star Wars + bread + tequila themed.

## Hub UI (Pivoted Design)

Originally a GameBoy Color shell with cartridge shelf. **Pivoted** to a **3D Japanese vending machine on a rooftop at dusk** using React Three Fiber:

- Rooftop setting with twilight sky, light rain, city skyline
- Weathered Dydo/Suntory-style vending machine (procedural Three.js geometry)
- Insert-coin ritual to buy game cartridges
- Games play on the machine's built-in screen
- Companion elements: pixel cat, cigarette machine
- Pixelated retro aesthetic via postprocessing (bloom, vignette, scanlines, pixelation)
- Lo-fi chill atmosphere

## Stack

- **Frontend**: React 18 + Vite + TypeScript
  - Games: Canvas 2D (NES resolution 256x224, pixelated upscale)
  - Hub: React Three Fiber + drei + postprocessing + zustand
- **Backend**: FastAPI + SQLAlchemy 2.0 (async) + PostgreSQL 16
- **Audio**: Web Audio API procedural synthesis (zero audio files)
- **Auth**: JWT via invite codes (no passwords)
- **Infra**: Docker Compose + Caddy on Netcup VPS

## Key Architecture

- Games are pure Canvas 2D, never import React, never touch DOM
- Shared game engine: fixed timestep 60Hz, AABB collision, pool-based particles, state machine
- Single shared spritesheet for all games
- GameManager bridges React ↔ Canvas (events: onScoreUpdate, onGameOver, onComplete, etc.)
- Backend: REST API with auth, scores, progress tracking, admin analytics
- Birthday reveal: glitch → blackout → Star Wars crawl → pixel art scene (triggers on all 7 completions)
- Golden 8th cartridge appears after birthday unlock

## What Was Implemented

Based on git history (5 commits):
1. `docs:master spec` — Full master specification (docs/prompt-sofia.md)
2. `feat: project scaffold` — Monorepo structure, Vite + FastAPI setup, Docker Compose
3. `feat: game engine core` — Shared engine (loop, input, renderer, sprites, particles, collision, state machine)
4. `feat: audio engine` — Web Audio synth, boot chime, sound palettes
5. `feat: backend api` — FastAPI routes (auth, scores, progress, admin), SQLAlchemy models, Alembic migrations

Hub UI (3D vending machine) was in progress but not committed.

## What Was Planned But Not Built

- All 7 games (none implemented)
- Hub UI finalization (3D vending machine partially implemented)
- Leaderboard + progress UI
- Birthday reveal sequence
- Admin dashboard
- Mobile touch controls
- Deployment to VPS
- Spritesheet/art assets
- E2E tests
