import { describe, it, expect, vi } from 'vitest';
import { playBootChime, BOOT_CHIME_DURATION, BOOT_CHIME_NOTES } from '../../audio/boot-chime.ts';
import type { SoundEngine } from '../../audio/types.ts';

describe('playBootChime', () => {
  it('calls playSequence with the chime notes', () => {
    const playSequence = vi.fn().mockReturnValue({
      stop: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      isPlaying: true,
    });
    const engine = {
      playTone: vi.fn(),
      playNoise: vi.fn(),
      playSequence,
      playDrum: vi.fn(),
      playSfx: vi.fn(),
      setMasterVolume: vi.fn(),
      mute: vi.fn(),
      unmute: vi.fn(),
      isMuted: false,
      dispose: vi.fn(),
    } satisfies SoundEngine;

    playBootChime(engine);

    expect(playSequence).toHaveBeenCalledTimes(1);
    const [notes, , loop] = playSequence.mock.calls[0];
    expect(notes).toBe(BOOT_CHIME_NOTES);
    expect(loop).toBe(false);
  });

  it('chime notes contain G5 and C5 frequencies', () => {
    const freqs = BOOT_CHIME_NOTES.filter(n => n.freq > 0).map(n => n.freq);
    expect(freqs[0]).toBeCloseTo(783.99, 0); // G5
    expect(freqs[1]).toBeCloseTo(523.25, 0); // C5
  });

  it('exports correct total duration', () => {
    expect(BOOT_CHIME_DURATION).toBeCloseTo(0.35, 1);
  });
});
