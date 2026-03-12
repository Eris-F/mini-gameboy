import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BouncingBallGame } from './BouncingBallGame.ts';
import { createEngine } from '../Engine.ts';
import { createMockCanvasContext } from './canvas-mock.ts';
import type { EngineCallbacks } from '../types.ts';

describe('Engine Integration', () => {
  let rafCallbacks: Map<number, FrameRequestCallback>;
  let rafId: number;

  beforeEach(() => {
    rafCallbacks = new Map();
    rafId = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      const id = ++rafId;
      rafCallbacks.set(id, cb);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      rafCallbacks.delete(id);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function stepFrame(timestamp: number): void {
    const entries = Array.from(rafCallbacks.entries());
    if (entries.length === 0) return;
    const [id, cb] = entries[entries.length - 1]!;
    rafCallbacks.delete(id);
    cb(timestamp);
  }

  function createMockCanvas(): HTMLCanvasElement {
    const mock = createMockCanvasContext();
    return {
      getContext: () => mock.ctx,
      width: 256,
      height: 224,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLCanvasElement;
  }

  it('BouncingBallGame implements the full Game interface', () => {
    const game = new BouncingBallGame();
    expect(game.metadata).toBeDefined();
    expect(game.metadata.name).toBe('Bouncing Ball');
    expect(typeof game.init).toBe('function');
    expect(typeof game.update).toBe('function');
    expect(typeof game.render).toBe('function');
    expect(typeof game.reset).toBe('function');
    expect(typeof game.getState).toBe('function');
    expect(typeof game.destroy).toBe('function');
  });

  it('game starts in TITLE phase', () => {
    const game = new BouncingBallGame();
    expect(game.getState().phase).toBe('TITLE');
  });

  it('engine mounts and runs the game', () => {
    const engine = createEngine();
    const game = new BouncingBallGame();
    const canvas = createMockCanvas();

    engine.mount(canvas, game);
    expect(engine.isRunning).toBe(true);

    stepFrame(0);
    stepFrame(16.67);

    // Game should have rendered (no crash)
    expect(engine.isRunning).toBe(true);

    engine.unmount();
  });

  it('full lifecycle: mount, run frames, unmount', () => {
    const engine = createEngine();
    const game = new BouncingBallGame();
    const canvas = createMockCanvas();
    const callbacks: EngineCallbacks = {
      onScoreUpdate: vi.fn(),
    };

    engine.mount(canvas, game, callbacks);
    expect(game.getState().phase).toBe('TITLE');

    // Simulate several frames
    let t = 0;
    for (let i = 0; i < 10; i++) {
      stepFrame(t);
      t += 16.67;
    }

    engine.unmount();
    expect(engine.isRunning).toBe(false);
  });

  it('getState returns valid state throughout lifecycle', () => {
    const game = new BouncingBallGame();
    const mock = createMockCanvasContext();
    game.init(mock.ctx, 256, 224);

    const state = game.getState();
    expect(state.score).toBe(0);
    expect(state.lives).toBe(3);
    expect(state.level).toBe(1);
    expect(state.phase).toBe('TITLE');
  });

  it('reset returns game to initial state', () => {
    const game = new BouncingBallGame();
    const mock = createMockCanvasContext();
    game.init(mock.ctx, 256, 224);

    // Simulate some state change by transitioning to PLAYING
    game.update(1 / 60, {
      LEFT: false, RIGHT: false, UP: false, DOWN: false,
      ACTION_A: false, ACTION_B: false, START: false,
      justPressed: new Set(['START']),
    });
    expect(game.getState().phase).toBe('PLAYING');

    game.reset();
    expect(game.getState().phase).toBe('TITLE');
    expect(game.getState().score).toBe(0);
    expect(game.getState().lives).toBe(3);
  });
});
