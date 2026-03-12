import type { GamePhase } from './types.ts';

const VALID_TRANSITIONS: Readonly<Record<GamePhase, readonly GamePhase[]>> = {
  TITLE: ['READY'],
  READY: ['PLAYING'],
  PLAYING: ['PAUSED', 'GAME_OVER', 'COMPLETE'],
  PAUSED: ['PLAYING'],
  GAME_OVER: ['TITLE'],
  COMPLETE: ['TITLE'],
} as const;

export interface StateMachine {
  readonly current: GamePhase;
  transition(to: GamePhase): boolean;
  canTransition(to: GamePhase): boolean;
  onEnter(phase: GamePhase, cb: () => void): void;
  onExit(phase: GamePhase, cb: () => void): void;
  reset(): void;
}

export function createStateMachine(initial: GamePhase = 'TITLE'): StateMachine {
  let state = initial;
  const enterCallbacks = new Map<GamePhase, (() => void)[]>();
  const exitCallbacks = new Map<GamePhase, (() => void)[]>();

  return {
    get current(): GamePhase {
      return state;
    },

    canTransition(to: GamePhase): boolean {
      return VALID_TRANSITIONS[state].includes(to);
    },

    transition(to: GamePhase): boolean {
      if (!this.canTransition(to)) return false;

      const from = state;
      exitCallbacks.get(from)?.forEach((cb) => cb());
      state = to;
      enterCallbacks.get(to)?.forEach((cb) => cb());
      return true;
    },

    onEnter(phase: GamePhase, cb: () => void): void {
      const cbs = enterCallbacks.get(phase) ?? [];
      cbs.push(cb);
      enterCallbacks.set(phase, cbs);
    },

    onExit(phase: GamePhase, cb: () => void): void {
      const cbs = exitCallbacks.get(phase) ?? [];
      cbs.push(cb);
      exitCallbacks.set(phase, cbs);
    },

    reset(): void {
      state = initial;
    },
  };
}
