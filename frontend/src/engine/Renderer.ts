import type { CameraState } from './types.ts';
import type { SpriteSheet } from './SpriteSheet.ts';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from './constants.ts';

export interface Renderer {
  readonly ctx: CanvasRenderingContext2D;
  attachCanvas(canvas: HTMLCanvasElement): void;
  beginFrame(): void;
  endFrame(): void;
  clear(color: string): void;
  drawRect(x: number, y: number, w: number, h: number, color: string): void;
  drawSprite(sheet: SpriteSheet, name: string, x: number, y: number, flip?: boolean): void;
  drawText(text: string, x: number, y: number, color: string, size?: number): void;
  shake(intensity: number, duration: number): void;
  flash(color: string, duration: number): void;
  updateCamera(dt: number): void;
}

export interface RendererOptions {
  readonly width?: number;
  readonly height?: number;
  readonly ctx: CanvasRenderingContext2D;
}

export function createRenderer(options: RendererOptions): Renderer {
  const width = options.width ?? SCREEN_WIDTH;
  const height = options.height ?? SCREEN_HEIGHT;
  const ctx = options.ctx;

  let visibleCtx: CanvasRenderingContext2D | null = null;

  let camera: CameraState = {
    shakeIntensity: 0,
    shakeDuration: 0,
    shakeElapsed: 0,
    flashColor: null,
    flashDuration: 0,
    flashElapsed: 0,
  };

  return {
    get ctx(): CanvasRenderingContext2D {
      return ctx;
    },

    attachCanvas(canvas: HTMLCanvasElement): void {
      visibleCtx = canvas.getContext('2d');
      if (visibleCtx) {
        visibleCtx.imageSmoothingEnabled = false;
      }
    },

    beginFrame(): void {
      ctx.save();

      if (camera.shakeElapsed < camera.shakeDuration && camera.shakeIntensity > 0) {
        const progress = camera.shakeElapsed / camera.shakeDuration;
        const decay = 1 - progress;
        const offsetX = (Math.random() * 2 - 1) * camera.shakeIntensity * decay;
        const offsetY = (Math.random() * 2 - 1) * camera.shakeIntensity * decay;
        ctx.translate(Math.round(offsetX), Math.round(offsetY));
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
    },

    endFrame(): void {
      if (camera.flashColor && camera.flashElapsed < camera.flashDuration) {
        const progress = camera.flashElapsed / camera.flashDuration;
        const alpha = 1 - progress;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = camera.flashColor;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      if (visibleCtx && visibleCtx !== ctx) {
        visibleCtx.imageSmoothingEnabled = false;
        const vw = visibleCtx.canvas.width;
        const vh = visibleCtx.canvas.height;
        visibleCtx.drawImage(ctx.canvas, 0, 0, vw, vh);
      }
    },

    clear(color: string): void {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
    },

    drawRect(x: number, y: number, w: number, h: number, color: string): void {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },

    drawSprite(sheet: SpriteSheet, name: string, x: number, y: number, flip?: boolean): void {
      sheet.drawSprite(ctx, name, Math.round(x), Math.round(y), flip);
    },

    drawText(text: string, x: number, y: number, color: string, size: number = 8): void {
      ctx.fillStyle = color;
      ctx.font = `${size}px monospace`;
      ctx.textBaseline = 'top';
      ctx.fillText(text, Math.round(x), Math.round(y));
    },

    shake(intensity: number, duration: number): void {
      camera = {
        ...camera,
        shakeIntensity: intensity,
        shakeDuration: duration,
        shakeElapsed: 0,
      };
    },

    flash(color: string, duration: number): void {
      camera = {
        ...camera,
        flashColor: color,
        flashDuration: duration,
        flashElapsed: 0,
      };
    },

    updateCamera(dt: number): void {
      camera = {
        ...camera,
        shakeElapsed: camera.shakeElapsed + dt,
        flashElapsed: camera.flashElapsed + dt,
      };
    },
  };
}
