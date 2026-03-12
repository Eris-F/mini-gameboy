import type { Game, GameState, EngineCallbacks } from './types.ts';
import { createInputManager } from './InputManager.ts';
import { createRenderer } from './Renderer.ts';
import { TICK_RATE, MAX_FRAME_TIME } from './constants.ts';

export interface Engine {
  mount(canvas: HTMLCanvasElement, game: Game, callbacks?: EngineCallbacks): void;
  unmount(): void;
  pause(): void;
  resume(): void;
  readonly isRunning: boolean;
}

export function createEngine(): Engine {
  const input = createInputManager();
  let renderer: ReturnType<typeof createRenderer> | null = null;
  let currentGame: Game | null = null;
  let callbacks: EngineCallbacks = {};
  let rafId: number | null = null;
  let running = false;
  let paused = false;
  let lastTime = -1;
  let accumulator = 0;
  let lastState: GameState | null = null;
  let gameOverFired = false;
  let completeFired = false;

  function pollState(): void {
    if (!currentGame) return;
    const state = currentGame.getState();

    if (lastState) {
      if (
        state.score !== lastState.score ||
        state.level !== lastState.level ||
        state.lives !== lastState.lives
      ) {
        callbacks.onScoreUpdate?.(state.score, state.level, state.lives);
      }

      if (state.phase === 'GAME_OVER' && !gameOverFired) {
        gameOverFired = true;
        callbacks.onGameOver?.(state.score, state.level);
      }

      if (state.phase === 'COMPLETE' && !completeFired) {
        completeFired = true;
        callbacks.onComplete?.(currentGame.metadata.id, state.score);
      }
    }

    lastState = state;
  }

  function onFrame(timestamp: number): void {
    if (!running || !currentGame || !renderer) return;

    if (lastTime < 0) {
      lastTime = timestamp;
      rafId = requestAnimationFrame(onFrame);
      return;
    }

    const frameTime = Math.min((timestamp - lastTime) / 1000, MAX_FRAME_TIME);
    lastTime = timestamp;

    if (!paused) {
      accumulator += frameTime;

      while (accumulator >= TICK_RATE) {
        const inputState = input.getState();
        currentGame.update(TICK_RATE, inputState);
        input.consumeFrame();
        accumulator -= TICK_RATE;
        pollState();
      }

      renderer.updateCamera(frameTime);
    }

    renderer.beginFrame();
    try {
      currentGame.render(renderer.ctx);
    } finally {
      renderer.endFrame();
    }

    rafId = requestAnimationFrame(onFrame);
  }

  return {
    get isRunning(): boolean {
      return running;
    },

    mount(canvas: HTMLCanvasElement, game: Game, cbs?: EngineCallbacks): void {
      if (running) this.unmount();

      currentGame = game;
      callbacks = cbs ?? {};
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) throw new Error('Failed to acquire 2D canvas context');
      renderer = createRenderer({ ctx: ctx2d });
      renderer.attachCanvas(canvas);
      input.attach(canvas);

      game.init(renderer.ctx, canvas.width, canvas.height);

      running = true;
      paused = false;
      lastTime = -1;
      accumulator = 0;
      lastState = null;
      gameOverFired = false;
      completeFired = false;

      rafId = requestAnimationFrame(onFrame);
    },

    unmount(): void {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      input.detach();
      currentGame?.destroy();
      currentGame = null;
      renderer = null;
      running = false;
      paused = false;
    },

    pause(): void {
      if (!running || paused) return;
      paused = true;
      callbacks.onPause?.();
    },

    resume(): void {
      if (!running || !paused) return;
      paused = false;
      lastTime = -1; // Reset timing to avoid accumulator spike
      accumulator = 0;
      callbacks.onResume?.();
    },
  };
}
