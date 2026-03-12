import { describe, it, expect } from 'vitest';
import { createMockAudioContext } from './audio-context-mock.ts';
import { applyEnvelope } from '../../audio/envelope.ts';
import type { EnvelopeConfig } from '../../audio/types.ts';

describe('applyEnvelope', () => {
  it('applies ADSR ramps in correct order', () => {
    const ctx = createMockAudioContext();
    const gain = ctx.createGain();
    const env: EnvelopeConfig = { attack: 0.05, decay: 0.1, sustain: 0.6, release: 0.1 };
    const startTime = 1.0;
    const duration = 0.5;

    applyEnvelope(gain.gain as unknown as AudioParam, env, startTime, duration);

    // Initial value set to near-zero
    expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.001, startTime);
    // Attack ramp to 1.0
    expect(gain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(1.0, startTime + 0.05);
    // Decay ramp to sustain
    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.6, startTime + 0.05 + 0.1);
    // Release ramp to near-zero
    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.001,
      startTime + duration + 0.1,
    );
  });

  it('clamps sustain to minimum 0.001 for exponential ramp', () => {
    const ctx = createMockAudioContext();
    const gain = ctx.createGain();
    const env: EnvelopeConfig = { attack: 0.01, decay: 0.05, sustain: 0.0, release: 0.05 };

    applyEnvelope(gain.gain as unknown as AudioParam, env, 0, 0.2);

    // Sustain of 0 should be clamped to 0.001
    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.001, 0.01 + 0.05);
  });

  it('handles zero attack time', () => {
    const ctx = createMockAudioContext();
    const gain = ctx.createGain();
    const env: EnvelopeConfig = { attack: 0, decay: 0.05, sustain: 0.5, release: 0.05 };

    applyEnvelope(gain.gain as unknown as AudioParam, env, 0, 0.1);

    // Should still set initial value and ramp
    expect(gain.gain.setValueAtTime).toHaveBeenCalled();
    expect(gain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(1.0, 0);
  });
});
