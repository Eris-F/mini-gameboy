import type { EnvelopeConfig } from './types.ts';

const MIN_VALUE = 0.001;

export function applyEnvelope(
  param: AudioParam,
  config: EnvelopeConfig,
  startTime: number,
  duration: number,
): void {
  const { attack, decay, sustain, release } = config;
  const clampedSustain = Math.max(sustain, MIN_VALUE);

  param.setValueAtTime(MIN_VALUE, startTime);
  param.linearRampToValueAtTime(1.0, startTime + attack);
  param.exponentialRampToValueAtTime(clampedSustain, startTime + attack + decay);
  param.exponentialRampToValueAtTime(MIN_VALUE, startTime + duration + release);
}
