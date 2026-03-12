import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createEngine } from '../Engine.ts';
import type { Game, GameState, EngineCallbacks } from '../types.ts';
import { createMockCanvasContext } from './canvas-mock.ts';

function createMockGame(overrides: Partial<{
  getState: () => GameState;
}> = {}): Game {
  const defaultState: GameState = { score: 0, level: 1, lives: 3, phase: 'TITLE' };
  return {
    metadata: {
      id: 1, name: 'Test', color: '#fff', tagline: 'test',
      controls: 'arrows', maxScore: 9999, minDurationS: 60,
    },
    init: vi.fn(),
    update: vi.fn(),
    render: vi.fn(),
    reset: vi.fn(),
    getState: overrides.getState ?? vi.fn(() => defaultState),
    destroy: vi.fn(),
  };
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

describe('Engine', () => {
  let rafCallbacks: Map<number, FrameRequestCallback>;
  let rafId: number;
  let originalRaf: typeof globalThis.requestAnimationFrame;
  let originalCaf: typeof globalThis.cancelAnimationFrame;

  beforeEach(() => {
    rafCallbacks = new Map();
    rafId = 0;
    originalRaf = globalThis.requestAnimationFrame;
    originalCaf = globalThis.cancelAnimationFrame;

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
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCaf;
  });

  function stepFrame(timestamp: number): void {
    // Run the most recently scheduled rAF callback
    const entries = Array.from(rafCallbacks.entries());
    if (entries.length === 0) return;
    const [id, cb] = entries[entries.length - 1]!;
    rafCallbacks.delete(id);
    cb(timestamp);
  }

  it('creates an engine instance', () => {
    const engine = createEngine();
    expect(engine).toBeDefined();
    expect(engine.isRunning).toBe(false);
  });

  it('mount initializes game and starts loop', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();

    engine.mount(canvas, game);
    expect(game.init).toHaveBeenCalledOnce();
    expect(engine.isRunning).toBe(true);
  });

  it('unmount stops the loop and destroys the game', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();

    engine.mount(canvas, game);
    engine.unmount();
    expect(game.destroy).toHaveBeenCalledOnce();
    expect(engine.isRunning).toBe(false);
  });

  it('calls game.update with fixed timestep', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();

    engine.mount(canvas, game);

    // First frame at t=0 (baseline, sets lastTime)
    stepFrame(0);
    // Second frame at t=50ms (~3 ticks worth at 60fps: 50/16.67 ≈ 3)
    stepFrame(50);

    // Should have called update at least 2 times
    expect((game.update as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(2);

    engine.unmount();
  });

  it('clamps frame time to prevent spiral of death', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();

    engine.mount(canvas, game);

    stepFrame(0);
    // Simulate a huge frame gap (1 second)
    stepFrame(1000);

    // MAX_FRAME_TIME = 0.25s = 15 ticks max
    const updateCount = (game.update as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(updateCount).toBeLessThanOrEqual(15);

    engine.unmount();
  });

  it('calls game.render once per frame', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();

    engine.mount(canvas, game);

    stepFrame(0);
    stepFrame(16.67);
    stepFrame(33.33);

    // render called once per stepFrame (after the first)
    const renderCount = (game.render as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(renderCount).toBe(2); // frames 2 and 3 render (frame 1 is baseline)

    engine.unmount();
  });

  it('pause stops update calls', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();
    const callbacks: EngineCallbacks = { onPause: vi.fn() };

    engine.mount(canvas, game, callbacks);
    stepFrame(0);

    engine.pause();
    expect(callbacks.onPause).toHaveBeenCalledOnce();

    const countBefore = (game.update as ReturnType<typeof vi.fn>).mock.calls.length;
    stepFrame(16.67);
    stepFrame(33.33);
    const countAfter = (game.update as ReturnType<typeof vi.fn>).mock.calls.length;

    expect(countAfter).toBe(countBefore);

    engine.unmount();
  });

  it('resume resumes update calls', () => {
    const engine = createEngine();
    const game = createMockGame();
    const canvas = createMockCanvas();
    const callbacks: EngineCallbacks = { onResume: vi.fn() };

    engine.mount(canvas, game, callbacks);
    stepFrame(0);

    engine.pause();
    engine.resume();
    expect(callbacks.onResume).toHaveBeenCalledOnce();

    const countBefore = (game.update as ReturnType<typeof vi.fn>).mock.calls.length;
    stepFrame(100); // re-init lastTime after resume
    stepFrame(133.33); // 33ms later = 2 ticks
    const countAfter = (game.update as ReturnType<typeof vi.fn>).mock.calls.length;

    expect(countAfter).toBeGreaterThan(countBefore);

    engine.unmount();
  });

  it('fires onGameOver when game phase becomes GAME_OVER', () => {
    let callCount = 0;
    const game = createMockGame({
      getState: () => {
        callCount++;
        // After a few updates, transition to GAME_OVER
        if (callCount > 3) {
          return { score: 100, level: 2, lives: 0, phase: 'GAME_OVER' };
        }
        return { score: 50, level: 2, lives: 1, phase: 'PLAYING' };
      },
    });

    const callbacks: EngineCallbacks = { onGameOver: vi.fn() };
    const engine = createEngine();
    const canvas = createMockCanvas();

    engine.mount(canvas, game, callbacks);
    stepFrame(0);
    stepFrame(100); // enough time for several ticks

    expect(callbacks.onGameOver).toHaveBeenCalledWith(100, 2);

    engine.unmount();
  });

  it('fires onComplete when game phase becomes COMPLETE', () => {
    let callCount = 0;
    const game = createMockGame({
      getState: () => {
        callCount++;
        if (callCount > 3) {
          return { score: 500, level: 5, lives: 2, phase: 'COMPLETE' };
        }
        return { score: 200, level: 3, lives: 2, phase: 'PLAYING' };
      },
    });

    const callbacks: EngineCallbacks = { onComplete: vi.fn() };
    const engine = createEngine();
    const canvas = createMockCanvas();

    engine.mount(canvas, game, callbacks);
    stepFrame(0);
    stepFrame(100);

    expect(callbacks.onComplete).toHaveBeenCalledWith(1, 500);

    engine.unmount();
  });

  it('fires onScoreUpdate when score changes', () => {
    let callCount = 0;
    const game = createMockGame({
      getState: () => {
        callCount++;
        if (callCount > 2) {
          return { score: 100, level: 1, lives: 3, phase: 'PLAYING' };
        }
        return { score: 0, level: 1, lives: 3, phase: 'PLAYING' };
      },
    });

    const callbacks: EngineCallbacks = { onScoreUpdate: vi.fn() };
    const engine = createEngine();
    const canvas = createMockCanvas();

    engine.mount(canvas, game, callbacks);
    stepFrame(0);
    stepFrame(50);

    expect(callbacks.onScoreUpdate).toHaveBeenCalledWith(100, 1, 3);

    engine.unmount();
  });

  it('multiple mount/unmount cycles work', () => {
    const engine = createEngine();
    const canvas = createMockCanvas();

    const game1 = createMockGame();
    engine.mount(canvas, game1);
    engine.unmount();

    const game2 = createMockGame();
    engine.mount(canvas, game2);
    stepFrame(0);
    stepFrame(16.67);
    expect(game2.init).toHaveBeenCalledOnce();
    engine.unmount();
    expect(game2.destroy).toHaveBeenCalledOnce();
  });
});
