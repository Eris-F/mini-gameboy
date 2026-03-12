import type { GameSoundPalette } from '../types.ts';

// Frequencies
const C4 = 261.63;
const Eb4 = 311.13;
const G4 = 392.00;
const Bb3 = 233.08;
const C5 = 523.25;

export const BANTHA_BAKER_PALETTE: GameSoundPalette = {
  fire: {
    freq: 440,
    duration: 0.08,
    type: 'square',
    envelope: { attack: 0.005, decay: 0.02, sustain: 0.3, release: 0.02 },
    volume: 0.4,
  },

  hit: {
    freq: 200,
    duration: 0.1,
    type: 'square',
    envelope: { attack: 0.005, decay: 0.05, sustain: 0.2, release: 0.03 },
    volume: 0.5,
  },

  enemyDeath: {
    freq: 600,
    duration: 0.15,
    type: 'square',
    envelope: { attack: 0.005, decay: 0.1, sustain: 0.001, release: 0.03 },
    volume: 0.5,
  },

  playerDeath: {
    freq: 800,
    duration: 0.4,
    type: 'sawtooth',
    envelope: { attack: 0.01, decay: 0.3, sustain: 0.001, release: 0.1 },
    volume: 0.6,
  },

  powerUp: {
    freq: C5,
    duration: 0.3,
    type: 'square',
    envelope: { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.02 },
    volume: 0.4,
  },

  bossAppear: {
    freq: 80,
    duration: 0.6,
    type: 'triangle',
    envelope: { attack: 0.05, decay: 0.3, sustain: 0.3, release: 0.2 },
    volume: 0.6,
  },

  levelComplete: {
    freq: C5,
    duration: 0.8,
    type: 'square',
    envelope: { attack: 0.005, decay: 0.05, sustain: 0.4, release: 0.02 },
    volume: 0.5,
  },

  // 4-bar loop in C minor: C4 Eb4 G4 Eb4 | C4 Bb3 C4 rest | repeat
  backgroundLoop: [
    { freq: C4, duration: 1 },
    { freq: Eb4, duration: 1 },
    { freq: G4, duration: 1 },
    { freq: Eb4, duration: 1 },
    { freq: C4, duration: 1 },
    { freq: Bb3, duration: 1 },
    { freq: C4, duration: 1 },
    { freq: 0, duration: 1 },  // rest
    { freq: G4, duration: 0.5 },
    { freq: Eb4, duration: 0.5 },
    { freq: C4, duration: 1 },
    { freq: Bb3, duration: 0.5 },
    { freq: C4, duration: 0.5 },
    { freq: Eb4, duration: 1 },
    { freq: G4, duration: 1 },
    { freq: 0, duration: 1 },  // rest
  ],

  backgroundTempo: 140,
} as const;
