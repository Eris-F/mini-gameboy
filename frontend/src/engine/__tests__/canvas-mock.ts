import { vi } from 'vitest';

export interface MockCanvasContext {
  readonly calls: ReadonlyArray<{ method: string; args: unknown[] }>;
  readonly ctx: CanvasRenderingContext2D;
  clear(): void;
}

export function createMockCanvasContext(): MockCanvasContext {
  const calls: { method: string; args: unknown[] }[] = [];

  const handler: ProxyHandler<Record<string, unknown>> = {
    get(_target, prop: string) {
      if (prop === 'canvas') {
        return { width: 256, height: 224 };
      }

      if (typeof prop === 'string' && prop.startsWith('__')) {
        return undefined;
      }

      const existing = _target[prop];
      if (existing !== undefined && typeof existing !== 'function') {
        return existing;
      }

      return (...args: unknown[]) => {
        calls.push({ method: prop, args });
      };
    },
    set(_target, prop: string, value: unknown) {
      _target[prop] = value;
      calls.push({ method: `set:${prop}`, args: [value] });
      return true;
    },
  };

  const ctx = new Proxy({} as Record<string, unknown>, handler) as unknown as CanvasRenderingContext2D;

  return {
    get calls() { return calls; },
    ctx,
    clear() { calls.length = 0; },
  };
}

export function createMockCanvas(): HTMLCanvasElement {
  const mockCtx = createMockCanvasContext();
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(mockCtx.ctx);
  return canvas;
}
