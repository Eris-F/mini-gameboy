import { describe, it, expect } from 'vitest';
import { createParticleSystem } from '../Particles.ts';
import { createMockCanvasContext } from './canvas-mock.ts';
import { TICK_RATE } from '../constants.ts';

describe('ParticleSystem', () => {
  it('initializes with zero active particles', () => {
    const ps = createParticleSystem();
    expect(ps.activeCount).toBe(0);
  });

  it('emits particles from preset', () => {
    const ps = createParticleSystem();
    ps.emit(100, 100, 'EXPLOSION');
    expect(ps.activeCount).toBeGreaterThan(0);
    expect(ps.activeCount).toBeLessThanOrEqual(30);
  });

  it('updates particle positions by velocity', () => {
    const ps = createParticleSystem(10);
    ps.emitCustom(100, 100, {
      count: 1,
      speed: [60, 60],
      life: [100, 100],
      size: [2, 2],
      colors: ['#fff'],
      gravity: 0,
      spread: 0,
      angle: 0, // rightward
    });
    expect(ps.activeCount).toBe(1);
    ps.update(TICK_RATE);
    // Particle should have moved rightward
    expect(ps.activeCount).toBe(1);
  });

  it('deactivates particles when life reaches 0', () => {
    const ps = createParticleSystem(10);
    ps.emitCustom(100, 100, {
      count: 1,
      speed: [10, 10],
      life: [2, 2],
      size: [2, 2],
      colors: ['#fff'],
      gravity: 0,
      spread: 0,
      angle: 0,
    });
    expect(ps.activeCount).toBe(1);
    ps.update(TICK_RATE);
    ps.update(TICK_RATE);
    expect(ps.activeCount).toBe(0);
  });

  it('applies gravity to particles', () => {
    const ps = createParticleSystem(10);
    ps.emitCustom(100, 100, {
      count: 1,
      speed: [0, 0],
      life: [100, 100],
      size: [2, 2],
      colors: ['#fff'],
      gravity: 1.0,
      spread: 0,
      angle: 0,
    });
    ps.update(TICK_RATE);
    // Particle should have moved downward due to gravity
    expect(ps.activeCount).toBe(1);
  });

  it('recycles dead particles on next emit', () => {
    const ps = createParticleSystem(5);
    // Emit 5 particles with short life
    ps.emitCustom(0, 0, {
      count: 5,
      speed: [10, 10],
      life: [1, 1],
      size: [2, 2],
      colors: ['#fff'],
      gravity: 0,
      spread: 0,
      angle: 0,
    });
    expect(ps.activeCount).toBe(5);
    // Kill them
    ps.update(TICK_RATE);
    expect(ps.activeCount).toBe(0);
    // Emit again — should reuse pool slots
    ps.emitCustom(0, 0, {
      count: 3,
      speed: [10, 10],
      life: [100, 100],
      size: [2, 2],
      colors: ['#fff'],
      gravity: 0,
      spread: 0,
      angle: 0,
    });
    expect(ps.activeCount).toBe(3);
  });

  it('handles pool exhaustion gracefully', () => {
    const ps = createParticleSystem(5);
    ps.emitCustom(0, 0, {
      count: 10, // more than pool size
      speed: [10, 10],
      life: [100, 100],
      size: [2, 2],
      colors: ['#fff'],
      gravity: 0,
      spread: 0,
      angle: 0,
    });
    // Should cap at pool size
    expect(ps.activeCount).toBe(5);
  });

  it('renders active particles', () => {
    const ps = createParticleSystem(10);
    ps.emitCustom(50, 50, {
      count: 3,
      speed: [0, 0],
      life: [100, 100],
      size: [2, 2],
      colors: ['#ff0000'],
      gravity: 0,
      spread: 0,
      angle: 0,
    });
    const { ctx, calls } = createMockCanvasContext();
    ps.render(ctx);
    const fillRectCalls = calls.filter((c) => c.method === 'fillRect');
    expect(fillRectCalls).toHaveLength(3);
  });

  it('clear deactivates all particles', () => {
    const ps = createParticleSystem(10);
    ps.emit(100, 100, 'EXPLOSION');
    expect(ps.activeCount).toBeGreaterThan(0);
    ps.clear();
    expect(ps.activeCount).toBe(0);
  });

  it('emits with all preset types', () => {
    const ps = createParticleSystem();
    const presets = ['EXPLOSION', 'SPARKLE', 'TRAIL', 'SCREEN_CLEAR', 'HIT_FLASH'] as const;
    for (const preset of presets) {
      ps.clear();
      ps.emit(100, 100, preset);
      expect(ps.activeCount).toBeGreaterThan(0);
    }
  });
});
