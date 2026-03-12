import { describe, it, expect } from 'vitest';
import { createMockAudioContext } from './audio-context-mock.ts';
import { playDrum } from '../../audio/drums.ts';

describe('playDrum', () => {
  it('kick creates an oscillator with pitch sweep', () => {
    const ctx = createMockAudioContext();

    playDrum(ctx as unknown as AudioContext, ctx.destination as unknown as AudioNode, 'kick');

    expect(ctx.createOscillator).toHaveBeenCalled();
    expect(ctx.createGain).toHaveBeenCalled();
    const osc = ctx._oscillators[0];
    expect(osc.frequency.setValueAtTime).toHaveBeenCalled();
    expect(osc.frequency.exponentialRampToValueAtTime).toHaveBeenCalled();
    expect(osc.start).toHaveBeenCalled();
    expect(osc.stop).toHaveBeenCalled();
  });

  it('snare creates noise and tone components', () => {
    const ctx = createMockAudioContext();

    playDrum(ctx as unknown as AudioContext, ctx.destination as unknown as AudioNode, 'snare');

    // Noise component + tone component
    expect(ctx.createBufferSource).toHaveBeenCalled();
    expect(ctx.createOscillator).toHaveBeenCalled();
    expect(ctx.createBiquadFilter).toHaveBeenCalled();
  });

  it('hihat creates filtered noise', () => {
    const ctx = createMockAudioContext();

    playDrum(ctx as unknown as AudioContext, ctx.destination as unknown as AudioNode, 'hihat');

    expect(ctx.createBufferSource).toHaveBeenCalled();
    expect(ctx.createBiquadFilter).toHaveBeenCalled();
    // Should use highpass filter
    const filter = ctx._filters[0];
    expect(filter.frequency.setValueAtTime).toHaveBeenCalled();
  });
});
