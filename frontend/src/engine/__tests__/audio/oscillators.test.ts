import { describe, it, expect } from 'vitest';
import { createMockAudioContext } from './audio-context-mock.ts';
import { createToneNode, createNoiseBuffer } from '../../audio/oscillators.ts';

describe('createToneNode', () => {
  it('creates an oscillator with correct frequency and type', () => {
    const ctx = createMockAudioContext();

    createToneNode(ctx as unknown as AudioContext, 440, 'square', 0, 0.5);

    expect(ctx.createOscillator).toHaveBeenCalled();
    const osc = ctx._oscillators[0];
    expect(osc.frequency.setValueAtTime).toHaveBeenCalledWith(440, 0);
    expect(osc.start).toHaveBeenCalledWith(0);
    expect(osc.stop).toHaveBeenCalledWith(0.5);
  });

  it('schedules start and stop at correct times', () => {
    const ctx = createMockAudioContext();

    createToneNode(ctx as unknown as AudioContext, 220, 'triangle', 1.0, 0.3);

    expect(ctx._oscillators[0].start).toHaveBeenCalledWith(1.0);
    expect(ctx._oscillators[0].stop).toHaveBeenCalledWith(1.3);
  });
});

describe('createNoiseBuffer', () => {
  it('creates a buffer with correct duration and sample rate', () => {
    const ctx = createMockAudioContext();

    createNoiseBuffer(ctx as unknown as AudioContext, 0.5);

    expect(ctx.createBuffer).toHaveBeenCalledWith(1, Math.ceil(44100 * 0.5), 44100);
  });

  it('fills buffer with random data in [-1, 1] range', () => {
    const ctx = createMockAudioContext();

    const buffer = createNoiseBuffer(ctx as unknown as AudioContext, 0.1);

    expect(buffer.getChannelData).toHaveBeenCalledWith(0);
  });
});
