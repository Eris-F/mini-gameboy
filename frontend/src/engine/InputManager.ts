import type { Action, InputState } from './types.ts';

const KEY_MAP: Readonly<Record<string, Action>> = {
  ArrowLeft: 'LEFT',
  a: 'LEFT',
  ArrowRight: 'RIGHT',
  d: 'RIGHT',
  ArrowUp: 'UP',
  w: 'UP',
  ArrowDown: 'DOWN',
  s: 'DOWN',
  z: 'ACTION_A',
  ' ': 'ACTION_A',
  x: 'ACTION_B',
  Enter: 'START',
};

export interface InputManager {
  attach(target: EventTarget): void;
  detach(): void;
  getState(): InputState;
  consumeFrame(): void;
}

export function createInputManager(): InputManager {
  const held = new Set<Action>();
  const justPressedSet = new Set<Action>();
  let target: EventTarget | null = null;

  function onKeyDown(e: Event): void {
    const key = (e as KeyboardEvent).key;
    const action = KEY_MAP[key];
    if (action === undefined) return;

    if (!held.has(action)) {
      held.add(action);
      justPressedSet.add(action);
    }
  }

  function onKeyUp(e: Event): void {
    const key = (e as KeyboardEvent).key;
    const action = KEY_MAP[key];
    if (action === undefined) return;
    held.delete(action);
  }

  return {
    attach(t: EventTarget): void {
      target = t;
      target.addEventListener('keydown', onKeyDown);
      target.addEventListener('keyup', onKeyUp);
    },

    detach(): void {
      if (target) {
        target.removeEventListener('keydown', onKeyDown);
        target.removeEventListener('keyup', onKeyUp);
        target = null;
      }
    },

    getState(): InputState {
      return {
        LEFT: held.has('LEFT'),
        RIGHT: held.has('RIGHT'),
        UP: held.has('UP'),
        DOWN: held.has('DOWN'),
        ACTION_A: held.has('ACTION_A'),
        ACTION_B: held.has('ACTION_B'),
        START: held.has('START'),
        justPressed: new Set(justPressedSet),
      };
    },

    consumeFrame(): void {
      justPressedSet.clear();
    },
  };
}
