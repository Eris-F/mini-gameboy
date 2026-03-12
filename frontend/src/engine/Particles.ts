import type { Particle, ParticleConfig, ParticlePreset } from './types.ts';
import { PARTICLE_POOL_SIZE, PARTICLE_PRESETS, TICK_RATE } from './constants.ts';

export interface ParticleSystem {
  emit(x: number, y: number, preset: ParticlePreset, count?: number): void;
  emitCustom(x: number, y: number, config: ParticleConfig): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  clear(): void;
  readonly activeCount: number;
}

function createParticle(): Particle {
  return {
    x: 0, y: 0, vx: 0, vy: 0,
    life: 0, maxLife: 0,
    color: '#fff', size: 1, gravity: 0,
    active: false,
  };
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function createParticleSystem(poolSize: number = PARTICLE_POOL_SIZE): ParticleSystem {
  const pool: Particle[] = Array.from({ length: poolSize }, createParticle);

  function findInactive(): Particle | undefined {
    return pool.find((p) => !p.active);
  }

  function spawnOne(x: number, y: number, config: ParticleConfig): void {
    const p = findInactive();
    if (!p) return;

    const angle = config.angle + (Math.random() - 0.5) * config.spread;
    const speed = randomRange(config.speed[0], config.speed[1]);

    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.life = Math.round(randomRange(config.life[0], config.life[1]));
    p.maxLife = p.life;
    p.size = randomRange(config.size[0], config.size[1]);
    p.color = config.colors[Math.floor(Math.random() * config.colors.length)]!;
    p.gravity = config.gravity;
    p.active = true;
  }

  return {
    get activeCount(): number {
      return pool.filter((p) => p.active).length;
    },

    emit(x: number, y: number, preset: ParticlePreset, count?: number): void {
      const config = PARTICLE_PRESETS[preset];
      if (!config) return;
      const n = count ?? config.count;
      for (let i = 0; i < n; i++) {
        spawnOne(x, y, config);
      }
    },

    emitCustom(x: number, y: number, config: ParticleConfig): void {
      for (let i = 0; i < config.count; i++) {
        spawnOne(x, y, config);
      }
    },

    update(_dt: number): void {
      const scale = _dt / TICK_RATE; // normalize to tick-based values
      for (const p of pool) {
        if (!p.active) continue;
        p.vy += p.gravity * scale;
        p.x += p.vx * scale;
        p.y += p.vy * scale;
        p.life -= 1;
        if (p.life <= 0) {
          p.active = false;
        }
      }
    },

    render(ctx: CanvasRenderingContext2D): void {
      for (const p of pool) {
        if (!p.active) continue;
        const alpha = p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(
          Math.round(p.x - p.size / 2),
          Math.round(p.y - p.size / 2),
          Math.round(p.size),
          Math.round(p.size),
        );
      }
      ctx.globalAlpha = 1;
    },

    clear(): void {
      for (const p of pool) {
        p.active = false;
      }
    },
  };
}
