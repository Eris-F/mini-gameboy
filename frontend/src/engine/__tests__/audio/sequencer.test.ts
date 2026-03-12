import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createMockAudioContext, type MockAudioContext } from './audio-context-mock.ts';
import { createSequencer } from '../../audio/sequencer.ts';
import type { Note } from '../../audio/types.ts';

let ctx: MockAudioContext;

beforeEach(() => {
  vi.useFakeTimers();
  ctx = createMockAudioContext();
  ctx.currentTime = 0;
});

afterEach(() => {
  vi.useRealTimers();
});

const testNotes: readonly Note[] = [
  { freq: 440, duration: 1 },
  { freq: 0, duration: 1 },   // rest
  { freq: 523, duration: 1 },
];

describe('createSequencer', () => {
  it('starts playing immediately', () => {
    const handle = createSequencer(
      ctx as unknown as AudioContext,
      ctx.destination as unknown as AudioNode,
      testNotes,
      120,
      false,
    );

    expect(handle.isPlaying).toBe(true);
    // Should have scheduled the first note
    expect(ctx.createOscillator).toHaveBeenCalled();
  });

  it('skips rests (freq=0)', () => {
    createSequencer(
      ctx as unknown as AudioContext,
      ctx.destination as unknown as AudioNode,
      [{ freq: 0, duration: 1 }],
      120,
      false,
    );

    // Rest should not create an oscillator
    expect(ctx.createOscillator).not.toHaveBeenCalled();
  });

  it('stop cancels playback', () => {
    const handle = createSequencer(
      ctx as unknown as AudioContext,
      ctx.destination as unknown as AudioNode,
      testNotes,
      120,
      true,
    );

    handle.stop();
    expect(handle.isPlaying).toBe(false);
  });

  it('pause and resume work', () => {
    const handle = createSequencer(
      ctx as unknown as AudioContext,
      ctx.destination as unknown as AudioNode,
      testNotes,
      120,
      true,
    );

    handle.pause();
    expect(handle.isPlaying).toBe(false);

    handle.resume();
    expect(handle.isPlaying).toBe(true);
  });

  it('non-looping sequence stops after last note', () => {
    const shortNotes: readonly Note[] = [{ freq: 440, duration: 0.1 }];

    const handle = createSequencer(
      ctx as unknown as AudioContext,
      ctx.destination as unknown as AudioNode,
      shortNotes,
      120,
      false,
    );

    // Advance time past all notes
    ctx.currentTime = 10;
    vi.advanceTimersByTime(100);

    expect(handle.isPlaying).toBe(false);
  });

  it('looping sequence wraps around', () => {
    const shortNotes: readonly Note[] = [{ freq: 440, duration: 1 }];
    const oscCountBefore = ctx._oscillators.length;

    createSequencer(
      ctx as unknown as AudioContext,
      ctx.destination as unknown as AudioNode,
      shortNotes,
      120,
      true,
    );

    // Advance time to trigger loop
    ctx.currentTime = 2;
    vi.advanceTimersByTime(50);

    // Should have created more oscillators from the loop
    expect(ctx._oscillators.length).toBeGreaterThan(oscCountBefore + 1);
  });
});
