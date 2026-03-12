import { describe, it, expect, beforeEach } from 'vitest';
import { createInputManager } from '../InputManager.ts';

describe('InputManager', () => {
  let target: EventTarget;

  beforeEach(() => {
    target = new EventTarget();
  });

  function press(key: string): void {
    target.dispatchEvent(new KeyboardEvent('keydown', { key }));
  }

  function release(key: string): void {
    target.dispatchEvent(new KeyboardEvent('keyup', { key }));
  }

  it('returns all-false state initially', () => {
    const im = createInputManager();
    const state = im.getState();
    expect(state.LEFT).toBe(false);
    expect(state.RIGHT).toBe(false);
    expect(state.UP).toBe(false);
    expect(state.DOWN).toBe(false);
    expect(state.ACTION_A).toBe(false);
    expect(state.ACTION_B).toBe(false);
    expect(state.START).toBe(false);
    expect(state.justPressed.size).toBe(0);
  });

  it('sets LEFT on ArrowLeft press', () => {
    const im = createInputManager();
    im.attach(target);
    press('ArrowLeft');
    expect(im.getState().LEFT).toBe(true);
    im.detach();
  });

  it('clears LEFT on ArrowLeft release', () => {
    const im = createInputManager();
    im.attach(target);
    press('ArrowLeft');
    release('ArrowLeft');
    expect(im.getState().LEFT).toBe(false);
    im.detach();
  });

  it('maps WASD keys correctly', () => {
    const im = createInputManager();
    im.attach(target);

    press('a');
    expect(im.getState().LEFT).toBe(true);
    release('a');

    press('d');
    expect(im.getState().RIGHT).toBe(true);
    release('d');

    press('w');
    expect(im.getState().UP).toBe(true);
    release('w');

    press('s');
    expect(im.getState().DOWN).toBe(true);
    release('s');

    im.detach();
  });

  it('maps z and Space to ACTION_A', () => {
    const im = createInputManager();
    im.attach(target);

    press('z');
    expect(im.getState().ACTION_A).toBe(true);
    release('z');

    press(' ');
    expect(im.getState().ACTION_A).toBe(true);
    release(' ');

    im.detach();
  });

  it('maps x to ACTION_B', () => {
    const im = createInputManager();
    im.attach(target);
    press('x');
    expect(im.getState().ACTION_B).toBe(true);
    im.detach();
  });

  it('maps Enter to START', () => {
    const im = createInputManager();
    im.attach(target);
    press('Enter');
    expect(im.getState().START).toBe(true);
    im.detach();
  });

  it('tracks justPressed for actions pressed this frame', () => {
    const im = createInputManager();
    im.attach(target);
    press('ArrowLeft');
    press('z');
    const state = im.getState();
    expect(state.justPressed.has('LEFT')).toBe(true);
    expect(state.justPressed.has('ACTION_A')).toBe(true);
    im.detach();
  });

  it('clears justPressed after consumeFrame', () => {
    const im = createInputManager();
    im.attach(target);
    press('ArrowLeft');
    expect(im.getState().justPressed.has('LEFT')).toBe(true);
    im.consumeFrame();
    expect(im.getState().justPressed.size).toBe(0);
    // Key is still held
    expect(im.getState().LEFT).toBe(true);
    im.detach();
  });

  it('handles multiple simultaneous keys', () => {
    const im = createInputManager();
    im.attach(target);
    press('ArrowLeft');
    press('ArrowUp');
    press('z');
    const state = im.getState();
    expect(state.LEFT).toBe(true);
    expect(state.UP).toBe(true);
    expect(state.ACTION_A).toBe(true);
    expect(state.RIGHT).toBe(false);
    im.detach();
  });

  it('ignores unknown keys', () => {
    const im = createInputManager();
    im.attach(target);
    press('q');
    const state = im.getState();
    expect(state.LEFT).toBe(false);
    expect(state.justPressed.size).toBe(0);
    im.detach();
  });

  it('detach removes event listeners', () => {
    const im = createInputManager();
    im.attach(target);
    im.detach();
    press('ArrowLeft');
    expect(im.getState().LEFT).toBe(false);
  });

  it('does not add justPressed on repeated keydown (key held)', () => {
    const im = createInputManager();
    im.attach(target);
    press('ArrowLeft');
    im.consumeFrame();
    // Simulate repeat keydown (held key fires keydown again)
    press('ArrowLeft');
    // Should NOT re-add to justPressed since the key is already held
    expect(im.getState().justPressed.size).toBe(0);
    im.detach();
  });
});
