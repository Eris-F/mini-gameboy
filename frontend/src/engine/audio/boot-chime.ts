import type { Note, SoundEngine } from './types.ts';

// G5 → C5 descending two-note sequence
const G5 = 783.99;
const C5 = 523.25;

export const BOOT_CHIME_NOTES: readonly Note[] = [
  { freq: G5, duration: 0.25, type: 'square' },  // 0.1s at tempo
  { freq: 0, duration: 0.125 },                   // 0.05s gap (rest)
  { freq: C5, duration: 0.5, type: 'square' },    // 0.2s at tempo
] as const;

// At 150 BPM, beat = 0.4s → 0.25 beats = 0.1s, 0.125 beats = 0.05s, 0.5 beats = 0.2s
const CHIME_TEMPO = 150;

export const BOOT_CHIME_DURATION = 0.35; // seconds total

export function playBootChime(engine: SoundEngine): void {
  engine.playSequence(BOOT_CHIME_NOTES, CHIME_TEMPO, false);
}
