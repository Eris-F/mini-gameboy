import type { DrumType } from './types.ts';
import { createNoiseBuffer } from './oscillators.ts';

export function playDrum(ctx: AudioContext, destination: AudioNode, type: DrumType): void {
  const now = ctx.currentTime;

  switch (type) {
    case 'kick':
      playKick(ctx, destination, now);
      break;
    case 'snare':
      playSnare(ctx, destination, now);
      break;
    case 'hihat':
      playHihat(ctx, destination, now);
      break;
  }
}

function playKick(ctx: AudioContext, destination: AudioNode, now: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);

  gain.gain.setValueAtTime(0.8, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(now);
  osc.stop(now + 0.15);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

function playSnare(ctx: AudioContext, destination: AudioNode, now: number): void {
  // Noise component
  const noiseBuffer = createNoiseBuffer(ctx, 0.1);
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noiseBuffer;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.setValueAtTime(1000, now);
  noiseFilter.Q.setValueAtTime(1, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.6, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

  noiseSrc.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(destination);

  noiseSrc.start(now);
  noiseSrc.stop(now + 0.1);
  noiseSrc.onended = () => {
    noiseSrc.disconnect();
    noiseFilter.disconnect();
    noiseGain.disconnect();
  };

  // Tone component
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(200, now);

  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.4, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(oscGain);
  oscGain.connect(destination);

  osc.start(now);
  osc.stop(now + 0.05);
  osc.onended = () => {
    osc.disconnect();
    oscGain.disconnect();
  };
}

function playHihat(ctx: AudioContext, destination: AudioNode, now: number): void {
  const noiseBuffer = createNoiseBuffer(ctx, 0.05);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(7000, now);
  filter.Q.setValueAtTime(1, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  src.start(now);
  src.stop(now + 0.05);
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
}
