// ── Audio Types ──

export interface Note {
  readonly freq: number;       // Hz, 0 = rest
  readonly duration: number;   // in beats (1 = quarter note)
  readonly type?: OscillatorType;
}

export interface EnvelopeConfig {
  readonly attack: number;   // seconds
  readonly decay: number;    // seconds
  readonly sustain: number;  // level 0.0–1.0
  readonly release: number;  // seconds
}

export const DEFAULT_ENVELOPE: EnvelopeConfig = {
  attack: 0.01,
  decay: 0.1,
  sustain: 0.5,
  release: 0.1,
} as const;

export interface SoundDef {
  readonly freq: number;
  readonly duration: number;     // seconds
  readonly type: OscillatorType;
  readonly envelope?: EnvelopeConfig;
  readonly volume?: number;      // 0.0–1.0, default 0.5
}

export type DrumType = 'kick' | 'snare' | 'hihat';

export interface GameSoundPalette {
  readonly fire: SoundDef;
  readonly hit: SoundDef;
  readonly enemyDeath: SoundDef;
  readonly playerDeath: SoundDef;
  readonly powerUp: SoundDef;
  readonly bossAppear: SoundDef;
  readonly levelComplete: SoundDef;
  readonly backgroundLoop: readonly Note[];
  readonly backgroundTempo: number; // BPM
}

export interface SequenceHandle {
  stop(): void;
  pause(): void;
  resume(): void;
  readonly isPlaying: boolean;
}

export interface SoundEngine {
  playTone(freq: number, duration: number, type?: OscillatorType, volume?: number): void;
  playNoise(duration: number, volume?: number): void;
  playSequence(notes: readonly Note[], tempo: number, loop?: boolean): SequenceHandle;
  playDrum(type: DrumType): void;
  playSfx(def: SoundDef): void;
  setMasterVolume(v: number): void;
  mute(): void;
  unmute(): void;
  readonly isMuted: boolean;
  dispose(): void;
}
