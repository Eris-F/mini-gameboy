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
- NES resolution (256x224), upscaled with pixelated rendering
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
3. Plan -> TDD -> Implement -> Review -> Ship
4. Compact at phase boundaries using /compact with session summary
5. Git checkpoint after each completed phase
