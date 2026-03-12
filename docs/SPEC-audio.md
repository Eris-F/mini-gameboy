# SPEC-audio.md — Audio Engine Specification

## Overview

Fully procedural Web Audio API synthesis engine. Zero audio file dependencies. 8-bit retro aesthetic using square/triangle/sawtooth waves and noise.

---

## Module Map

| File | Purpose |
|------|---------|
| `engine/audio/types.ts` | Interfaces: Note, SoundDef, EnvelopeConfig, GameSoundPalette, DrumType |
| `engine/audio/envelope.ts` | ADSR envelope application to GainNodes |
| `engine/audio/oscillators.ts` | Tone and noise creation helpers |
| `engine/audio/drums.ts` | Kick, snare, hihat percussive synthesis |
| `engine/audio/SoundEngine.ts` | Core engine: AudioContext, volume, mute, user gesture |
| `engine/audio/sequencer.ts` | Lookahead note scheduler with loop/pause/resume |
| `engine/audio/boot-chime.ts` | GameBoy power-on chime |
| `engine/audio/palettes/bantha-baker.ts` | Reference game sound palette |
| `engine/audio/index.ts` | Barrel export |

---

## AudioContext Lifecycle

1. **Creation**: Lazy — created on first `playTone`/`playNoise`/`playDrum`/`playSequence` call
2. **Suspended state**: Browser blocks audio until user gesture. `ensureResumed()` calls `ctx.resume()` before every play operation
3. **Disposal**: `dispose()` closes the AudioContext and releases all resources

### Node Graph

```
OscillatorNode / AudioBufferSourceNode
        │
        ▼
  GainNode (per-sound ADSR envelope)
        │
        ▼
  GainNode (master volume)
        │
        ▼
  AudioContext.destination
```

---

## Type Definitions

### Note

```typescript
interface Note {
  readonly freq: number;       // Hz, 0 = rest
  readonly duration: number;   // in beats (1 = quarter note)
  readonly type?: OscillatorType; // default: 'square'
}
```

### EnvelopeConfig

```typescript
interface EnvelopeConfig {
  readonly attack: number;   // seconds (0.001–1.0)
  readonly decay: number;    // seconds (0.001–1.0)
  readonly sustain: number;  // level 0.0–1.0
  readonly release: number;  // seconds (0.001–1.0)
}
```

Default envelope: `{ attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.1 }`

### SoundDef

```typescript
interface SoundDef {
  readonly freq: number;
  readonly duration: number;     // seconds
  readonly type: OscillatorType; // 'square' | 'triangle' | 'sawtooth' | 'sine'
  readonly envelope?: EnvelopeConfig;
  readonly volume?: number;      // 0.0–1.0, default 0.5
}
```

### DrumType

```typescript
type DrumType = 'kick' | 'snare' | 'hihat';
```

### GameSoundPalette

```typescript
interface GameSoundPalette {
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
```

---

## ADSR Envelope

The envelope shapes every sound to prevent clicks/pops.

```
Level
  1 ┤    /\
    │   /  \
  S ┤  /    \────────\
    │ /               \
  0 ┤/                 \──
    └─┬──┬──────────┬──┬─ Time
      A  D  Sustain  R
```

- **Attack**: `linearRampToValueAtTime(1.0, startTime + attack)`
- **Decay**: `exponentialRampToValueAtTime(sustain, startTime + attack + decay)`
- **Sustain**: Held at `sustain` level (clamped to min 0.001 for exponential ramp)
- **Release**: `exponentialRampToValueAtTime(0.001, endTime + release)`

Minimum clamp: All values passed to `exponentialRampToValueAtTime` must be > 0, use 0.001.

---

## Drum Synthesis

### Kick
- Sine oscillator starting at 150Hz
- Pitch sweep to 40Hz over 0.1s via `exponentialRampToValueAtTime`
- Short envelope: attack=0.005, decay=0.1, sustain=0.0, release=0.05
- Duration: ~0.15s

### Snare
- White noise burst (0.1s) through bandpass filter at 1000Hz, Q=1
- Triangle oscillator at 200Hz (0.05s)
- Both mixed to destination
- Short envelope on both: attack=0.001, decay=0.08, sustain=0.0, release=0.02

### Hihat
- White noise burst (0.05s)
- Highpass filter at 7000Hz, Q=1
- Very short envelope: attack=0.001, decay=0.03, sustain=0.0, release=0.02

---

## Sequencer

### Lookahead Scheduling

The sequencer uses a lookahead pattern to avoid timing drift:

- **Schedule ahead**: 100ms (0.1s)
- **Check interval**: 25ms via `setInterval`
- All note start times computed from `AudioContext.currentTime`
- Beat duration: `60 / tempo` seconds per beat

### SequenceHandle

```typescript
interface SequenceHandle {
  stop(): void;
  pause(): void;
  resume(): void;
  readonly isPlaying: boolean;
}
```

- `stop()`: Cancels interval, stops all scheduled oscillators
- `pause()`: Records current beat position, cancels interval
- `resume()`: Restarts from stored position
- `loop`: When true, restarts from beat 0 after last note

---

## Boot Chime

GameBoy-style descending two-note power-on sound.

| Note | Freq | Duration | Wave | Envelope |
|------|------|----------|------|----------|
| G5 | 783.99 Hz | 0.1s | square | A=0.01, D=0.05, S=0.7, R=0.04 |
| C5 | 523.25 Hz | 0.2s | square | A=0.01, D=0.08, S=0.5, R=0.11 |

- Gap between notes: 0.05s
- Total duration: ~0.35s

---

## SoundEngine API

```typescript
interface SoundEngine {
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
```

### Volume Behavior
- `setMasterVolume(v)`: Clamps v to [0, 1], sets master GainNode value
- `mute()`: Stores current volume, sets master gain to 0
- `unmute()`: Restores stored volume
- All play operations no-op silently when context is unavailable

---

## Bantha Baker Sound Palette (Reference)

Chosen as reference because it has the broadest SFX set (Space Invaders clone).

| Event | Freq | Duration | Wave | Envelope |
|-------|------|----------|------|----------|
| fire | 440 Hz | 0.08s | square | A=0.005, D=0.02, S=0.3, R=0.02 |
| hit | 200 Hz + noise | 0.1s | square + noise | A=0.005, D=0.05, S=0.2, R=0.03 |
| enemyDeath | 600→200 Hz sweep | 0.15s | square | A=0.005, D=0.1, S=0.0, R=0.03 |
| playerDeath | 800→100 Hz sweep | 0.4s | sawtooth | A=0.01, D=0.3, S=0.0, R=0.1 |
| powerUp | C5-E5-G5-C6 arp | 0.3s | square | A=0.005, D=0.03, S=0.5, R=0.02 |
| bossAppear | 80→400 Hz sweep | 0.6s | triangle | A=0.05, D=0.3, S=0.3, R=0.2 |
| levelComplete | C5 scale up | 0.8s | square | A=0.005, D=0.05, S=0.4, R=0.02 |

### Background Loop
- Key: C minor
- Tempo: 140 BPM
- Pattern: 4-bar loop, square wave
- Notes: Simple descending/ascending pattern using C4, Eb4, G4, Bb3

---

## Integration Contract

- Games receive the SoundEngine via optional `setSoundEngine(engine: SoundEngine): void` on the Game interface
- Games call `this.soundEngine?.playSfx(palette.fire)` etc. in their `update()` method
- The React shell creates the SoundEngine on first user gesture and passes it to games
- Engine pause/resume hooks wire to sequencer pause/resume
- The SoundEngine is a standalone module — no imports from React, no DOM access
