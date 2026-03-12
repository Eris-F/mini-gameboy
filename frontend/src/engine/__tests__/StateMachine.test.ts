import { describe, it, expect, vi } from 'vitest';
import { createStateMachine } from '../StateMachine.ts';

describe('StateMachine', () => {
  it('starts in TITLE by default', () => {
    const sm = createStateMachine();
    expect(sm.current).toBe('TITLE');
  });

  it('accepts custom initial state', () => {
    const sm = createStateMachine('PLAYING');
    expect(sm.current).toBe('PLAYING');
  });

  describe('valid transitions', () => {
    it('TITLE -> READY', () => {
      const sm = createStateMachine();
      expect(sm.transition('READY')).toBe(true);
      expect(sm.current).toBe('READY');
    });

    it('READY -> PLAYING', () => {
      const sm = createStateMachine('READY');
      expect(sm.transition('PLAYING')).toBe(true);
      expect(sm.current).toBe('PLAYING');
    });

    it('PLAYING -> PAUSED', () => {
      const sm = createStateMachine('PLAYING');
      expect(sm.transition('PAUSED')).toBe(true);
      expect(sm.current).toBe('PAUSED');
    });

    it('PAUSED -> PLAYING', () => {
      const sm = createStateMachine('PAUSED');
      expect(sm.transition('PLAYING')).toBe(true);
      expect(sm.current).toBe('PLAYING');
    });

    it('PLAYING -> GAME_OVER', () => {
      const sm = createStateMachine('PLAYING');
      expect(sm.transition('GAME_OVER')).toBe(true);
      expect(sm.current).toBe('GAME_OVER');
    });

    it('PLAYING -> COMPLETE', () => {
      const sm = createStateMachine('PLAYING');
      expect(sm.transition('COMPLETE')).toBe(true);
      expect(sm.current).toBe('COMPLETE');
    });

    it('GAME_OVER -> TITLE', () => {
      const sm = createStateMachine('GAME_OVER');
      expect(sm.transition('TITLE')).toBe(true);
      expect(sm.current).toBe('TITLE');
    });

    it('COMPLETE -> TITLE', () => {
      const sm = createStateMachine('COMPLETE');
      expect(sm.transition('TITLE')).toBe(true);
      expect(sm.current).toBe('TITLE');
    });
  });

  describe('invalid transitions', () => {
    it('rejects TITLE -> PLAYING', () => {
      const sm = createStateMachine();
      expect(sm.transition('PLAYING')).toBe(false);
      expect(sm.current).toBe('TITLE');
    });

    it('rejects TITLE -> GAME_OVER', () => {
      const sm = createStateMachine();
      expect(sm.transition('GAME_OVER')).toBe(false);
      expect(sm.current).toBe('TITLE');
    });

    it('rejects PAUSED -> TITLE', () => {
      const sm = createStateMachine('PAUSED');
      expect(sm.transition('TITLE')).toBe(false);
      expect(sm.current).toBe('PAUSED');
    });

    it('rejects same-state transition', () => {
      const sm = createStateMachine();
      expect(sm.transition('TITLE')).toBe(false);
    });
  });

  describe('canTransition', () => {
    it('returns true for valid transition', () => {
      const sm = createStateMachine();
      expect(sm.canTransition('READY')).toBe(true);
    });

    it('returns false for invalid transition', () => {
      const sm = createStateMachine();
      expect(sm.canTransition('PLAYING')).toBe(false);
    });
  });

  describe('callbacks', () => {
    it('fires onEnter when entering a state', () => {
      const sm = createStateMachine();
      const cb = vi.fn();
      sm.onEnter('READY', cb);
      sm.transition('READY');
      expect(cb).toHaveBeenCalledOnce();
    });

    it('fires onExit when leaving a state', () => {
      const sm = createStateMachine();
      const cb = vi.fn();
      sm.onExit('TITLE', cb);
      sm.transition('READY');
      expect(cb).toHaveBeenCalledOnce();
    });

    it('does not fire callbacks on invalid transition', () => {
      const sm = createStateMachine();
      const enterCb = vi.fn();
      const exitCb = vi.fn();
      sm.onEnter('PLAYING', enterCb);
      sm.onExit('TITLE', exitCb);
      sm.transition('PLAYING'); // invalid
      expect(enterCb).not.toHaveBeenCalled();
      expect(exitCb).not.toHaveBeenCalled();
    });

    it('supports multiple callbacks per state', () => {
      const sm = createStateMachine();
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      sm.onEnter('READY', cb1);
      sm.onEnter('READY', cb2);
      sm.transition('READY');
      expect(cb1).toHaveBeenCalledOnce();
      expect(cb2).toHaveBeenCalledOnce();
    });
  });

  describe('reset', () => {
    it('resets to TITLE', () => {
      const sm = createStateMachine();
      sm.transition('READY');
      sm.transition('PLAYING');
      sm.reset();
      expect(sm.current).toBe('TITLE');
    });
  });
});
