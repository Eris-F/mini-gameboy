import type { DrumType, Note, SequenceHandle, SoundDef, SoundEngine } from './types.ts';
import { DEFAULT_ENVELOPE } from './types.ts';
import { applyEnvelope } from './envelope.ts';
import { createToneNode, createNoiseBuffer } from './oscillators.ts';
import { playDrum as playDrumSynth } from './drums.ts';
import { createSequencer } from './sequencer.ts';

export function createSoundEngine(): SoundEngine {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let muted = false;
  let storedVolume = 0.5;

  function ensureContext(): AudioContext {
    if (!ctx) {
      ctx = new AudioContext();
      masterGain = ctx.createGain();
      masterGain.gain.value = storedVolume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    return ctx;
  }

  function getMasterGain(): GainNode {
    ensureContext();
    return masterGain!;
  }

  return {
    get isMuted(): boolean {
      return muted;
    },

    playTone(freq: number, duration: number, type: OscillatorType = 'square', volume = 0.5): void {
      const audioCtx = ensureContext();
      const now = audioCtx.currentTime;

      const osc = createToneNode(audioCtx, freq, type, now, duration);
      const envGain = audioCtx.createGain();
      const levelGain = audioCtx.createGain();

      applyEnvelope(envGain.gain, DEFAULT_ENVELOPE, now, duration);
      levelGain.gain.value = volume;

      osc.connect(envGain);
      envGain.connect(levelGain);
      levelGain.connect(getMasterGain());

      osc.onended = () => {
        osc.disconnect();
        envGain.disconnect();
        levelGain.disconnect();
      };
    },

    playNoise(duration: number, volume = 0.3): void {
      const audioCtx = ensureContext();
      const now = audioCtx.currentTime;

      const buffer = createNoiseBuffer(audioCtx, duration);
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;

      const envGain = audioCtx.createGain();
      const levelGain = audioCtx.createGain();
      applyEnvelope(envGain.gain, DEFAULT_ENVELOPE, now, duration);
      levelGain.gain.value = volume;

      src.connect(envGain);
      envGain.connect(levelGain);
      levelGain.connect(getMasterGain());

      src.start(now);
      src.stop(now + duration);

      src.onended = () => {
        src.disconnect();
        envGain.disconnect();
        levelGain.disconnect();
      };
    },

    playSequence(notes: readonly Note[], tempo: number, loop = false): SequenceHandle {
      const audioCtx = ensureContext();
      return createSequencer(audioCtx, getMasterGain(), notes, tempo, loop);
    },

    playDrum(type: DrumType): void {
      const audioCtx = ensureContext();
      playDrumSynth(audioCtx, getMasterGain(), type);
    },

    playSfx(def: SoundDef): void {
      const audioCtx = ensureContext();
      const now = audioCtx.currentTime;

      const osc = createToneNode(audioCtx, def.freq, def.type, now, def.duration);
      const envGain = audioCtx.createGain();
      const levelGain = audioCtx.createGain();

      const envelope = def.envelope ?? DEFAULT_ENVELOPE;
      applyEnvelope(envGain.gain, envelope, now, def.duration);
      levelGain.gain.value = def.volume ?? 0.5;

      osc.connect(envGain);
      envGain.connect(levelGain);
      levelGain.connect(getMasterGain());

      osc.onended = () => {
        osc.disconnect();
        envGain.disconnect();
        levelGain.disconnect();
      };
    },

    setMasterVolume(v: number): void {
      storedVolume = Math.max(0, Math.min(1, v));
      if (masterGain && !muted) {
        masterGain.gain.value = storedVolume;
      }
    },

    mute(): void {
      muted = true;
      if (masterGain) {
        masterGain.gain.value = 0;
      }
    },

    unmute(): void {
      muted = false;
      if (masterGain) {
        masterGain.gain.value = storedVolume;
      }
    },

    dispose(): void {
      if (ctx) {
        ctx.close();
        ctx = null;
        masterGain = null;
      }
    },
  };
}
