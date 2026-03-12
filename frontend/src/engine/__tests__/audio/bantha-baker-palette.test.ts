import { describe, it, expect } from 'vitest';
import { BANTHA_BAKER_PALETTE } from '../../audio/palettes/bantha-baker.ts';
import type { GameSoundPalette, SoundDef } from '../../audio/types.ts';

const REQUIRED_SFX: (keyof GameSoundPalette)[] = [
  'fire', 'hit', 'enemyDeath', 'playerDeath', 'powerUp', 'bossAppear', 'levelComplete',
];

describe('Bantha Baker palette', () => {
  it('has all required SFX keys', () => {
    for (const key of REQUIRED_SFX) {
      expect(BANTHA_BAKER_PALETTE).toHaveProperty(key);
    }
  });

  it('all SFX have valid freq, duration, and type', () => {
    for (const key of REQUIRED_SFX) {
      const sfx = BANTHA_BAKER_PALETTE[key] as SoundDef;
      expect(sfx.freq).toBeGreaterThan(0);
      expect(sfx.duration).toBeGreaterThan(0);
      expect(['sine', 'square', 'sawtooth', 'triangle']).toContain(sfx.type);
    }
  });

  it('has a non-empty background loop', () => {
    expect(BANTHA_BAKER_PALETTE.backgroundLoop.length).toBeGreaterThan(0);
  });

  it('has a valid tempo', () => {
    expect(BANTHA_BAKER_PALETTE.backgroundTempo).toBeGreaterThan(0);
    expect(BANTHA_BAKER_PALETTE.backgroundTempo).toBeLessThan(300);
  });

  it('background loop notes have valid freq and duration', () => {
    for (const note of BANTHA_BAKER_PALETTE.backgroundLoop) {
      expect(note.freq).toBeGreaterThanOrEqual(0); // 0 = rest
      expect(note.duration).toBeGreaterThan(0);
    }
  });
});
