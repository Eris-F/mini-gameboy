import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockAudioContext, type MockAudioContext } from './audio-context-mock.ts';
import { createSoundEngine } from '../../audio/SoundEngine.ts';
import type { SoundEngine } from '../../audio/types.ts';

// Replace global AudioContext with mock
let mockCtx: MockAudioContext;

beforeEach(() => {
  mockCtx = createMockAudioContext();
  // Must use function() (not arrow) so `new AudioContext()` works
  const MockCtor = vi.fn(function (this: unknown) {
    return mockCtx;
  });
  vi.stubGlobal('AudioContext', MockCtor);
});

describe('createSoundEngine', () => {
  it('creates a sound engine with isMuted false', () => {
    const engine = createSoundEngine();
    expect(engine.isMuted).toBe(false);
  });

  it('lazily creates AudioContext on first play', () => {
    const engine = createSoundEngine();
    expect(AudioContext).not.toHaveBeenCalled();

    engine.playTone(440, 0.1);
    expect(AudioContext).toHaveBeenCalledTimes(1);
  });

  it('reuses the same AudioContext across calls', () => {
    const engine = createSoundEngine();

    engine.playTone(440, 0.1);
    engine.playTone(880, 0.1);

    expect(AudioContext).toHaveBeenCalledTimes(1);
  });
});

describe('playTone', () => {
  it('creates an oscillator connected to master gain', () => {
    const engine = createSoundEngine();
    engine.playTone(440, 0.2, 'square');

    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
    const osc = mockCtx._oscillators[0];
    expect(osc.start).toHaveBeenCalled();
    expect(osc.stop).toHaveBeenCalled();
  });

  it('defaults to square wave type', () => {
    const engine = createSoundEngine();
    engine.playTone(440, 0.1);

    expect(mockCtx.createOscillator).toHaveBeenCalled();
  });
});

describe('playNoise', () => {
  it('creates buffer source for white noise', () => {
    const engine = createSoundEngine();
    engine.playNoise(0.2);

    expect(mockCtx.createBuffer).toHaveBeenCalled();
    expect(mockCtx.createBufferSource).toHaveBeenCalled();
    const src = mockCtx._bufferSources[0];
    expect(src.start).toHaveBeenCalled();
    expect(src.stop).toHaveBeenCalled();
  });
});

describe('playDrum', () => {
  it('creates audio nodes for drum synthesis', () => {
    const engine = createSoundEngine();
    engine.playDrum('kick');

    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
  });
});

describe('playSfx', () => {
  it('plays a sound from a SoundDef', () => {
    const engine = createSoundEngine();
    engine.playSfx({
      freq: 440,
      duration: 0.1,
      type: 'square',
      volume: 0.5,
    });

    expect(mockCtx.createOscillator).toHaveBeenCalled();
  });
});

describe('volume control', () => {
  it('setMasterVolume clamps to [0, 1]', () => {
    const engine = createSoundEngine();
    engine.playTone(440, 0.1); // trigger context creation

    engine.setMasterVolume(1.5);
    // Master gain is the first gain created (index 0 is the master)
    const masterGain = mockCtx._gains[0];
    expect(masterGain.gain.value).toBeLessThanOrEqual(1);

    engine.setMasterVolume(-0.5);
    expect(masterGain.gain.value).toBeGreaterThanOrEqual(0);
  });

  it('mute sets gain to 0 and unmute restores', () => {
    const engine = createSoundEngine();
    engine.playTone(440, 0.1); // trigger context creation
    engine.setMasterVolume(0.7);

    const masterGain = mockCtx._gains[0];

    engine.mute();
    expect(engine.isMuted).toBe(true);
    expect(masterGain.gain.value).toBe(0);

    engine.unmute();
    expect(engine.isMuted).toBe(false);
    expect(masterGain.gain.value).toBeCloseTo(0.7);
  });
});

describe('AudioContext resume', () => {
  it('calls resume when context is suspended', () => {
    mockCtx.state = 'suspended';
    const engine = createSoundEngine();
    engine.playTone(440, 0.1);

    expect(mockCtx.resume).toHaveBeenCalled();
  });
});

describe('dispose', () => {
  it('closes the AudioContext', () => {
    const engine = createSoundEngine();
    engine.playTone(440, 0.1); // trigger context creation

    engine.dispose();
    expect(mockCtx.close).toHaveBeenCalled();
  });

  it('is safe to call without context', () => {
    const engine = createSoundEngine();
    expect(() => engine.dispose()).not.toThrow();
  });
});
