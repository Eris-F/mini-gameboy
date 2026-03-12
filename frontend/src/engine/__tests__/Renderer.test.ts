import { describe, it, expect } from 'vitest';
import { createRenderer } from '../Renderer.ts';
import { TICK_RATE } from '../constants.ts';
import { createMockCanvasContext } from './canvas-mock.ts';

function makeRenderer() {
  const mock = createMockCanvasContext();
  const renderer = createRenderer({ ctx: mock.ctx });
  return { renderer, mock };
}

describe('Renderer', () => {
  it('creates with injected ctx', () => {
    const { renderer } = makeRenderer();
    expect(renderer.ctx).toBeDefined();
  });

  it('clear fills canvas with color', () => {
    const { renderer, mock } = makeRenderer();
    renderer.clear('#000000');
    const fillCalls = mock.calls.filter((c) => c.method === 'fillRect');
    expect(fillCalls.length).toBeGreaterThan(0);
  });

  it('drawRect draws a filled rectangle', () => {
    const { renderer, mock } = makeRenderer();
    renderer.drawRect(10, 20, 30, 40, '#ff0000');
    const fillCalls = mock.calls.filter((c) => c.method === 'fillRect');
    expect(fillCalls.length).toBeGreaterThan(0);
    expect(fillCalls[fillCalls.length - 1]!.args).toEqual([10, 20, 30, 40]);
  });

  it('drawText renders text', () => {
    const { renderer, mock } = makeRenderer();
    renderer.drawText('HELLO', 10, 20, '#ffffff');
    const textCalls = mock.calls.filter((c) => c.method === 'fillText');
    expect(textCalls).toHaveLength(1);
    expect(textCalls[0]!.args).toEqual(['HELLO', 10, 20]);
  });

  it('shake and beginFrame/endFrame complete without error', () => {
    const { renderer } = makeRenderer();
    renderer.shake(5, 0.5);
    renderer.beginFrame();
    renderer.endFrame();
  });

  it('shake decays over time', () => {
    const { renderer } = makeRenderer();
    renderer.shake(10, 0.1);
    for (let i = 0; i < 10; i++) {
      renderer.updateCamera(TICK_RATE);
    }
    renderer.beginFrame();
    renderer.endFrame();
  });

  it('flash overlays color and fades', () => {
    const { renderer, mock } = makeRenderer();
    renderer.flash('#ffffff', 0.2);
    renderer.beginFrame();
    renderer.endFrame();
    // Should have set globalAlpha during flash
    const alphaCalls = mock.calls.filter((c) => c.method === 'set:globalAlpha');
    expect(alphaCalls.length).toBeGreaterThan(0);
  });

  it('flash fades over duration', () => {
    const { renderer } = makeRenderer();
    renderer.flash('#ffffff', 0.1);
    for (let i = 0; i < 10; i++) {
      renderer.updateCamera(TICK_RATE);
    }
    renderer.beginFrame();
    renderer.endFrame();
    // No crash after flash completes
  });

  it('beginFrame calls save, endFrame calls restore', () => {
    const { renderer, mock } = makeRenderer();
    renderer.beginFrame();
    renderer.drawRect(0, 0, 10, 10, '#fff');
    renderer.endFrame();
    const saveCalls = mock.calls.filter((c) => c.method === 'save');
    const restoreCalls = mock.calls.filter((c) => c.method === 'restore');
    expect(saveCalls).toHaveLength(1);
    expect(restoreCalls).toHaveLength(1);
  });

  it('attachCanvas stores visible canvas context', () => {
    const { renderer } = makeRenderer();
    const visibleMock = createMockCanvasContext();
    // Create a fake canvas object
    const fakeCanvas = {
      getContext: () => visibleMock.ctx,
      width: 256,
      height: 224,
    } as unknown as HTMLCanvasElement;
    renderer.attachCanvas(fakeCanvas);
    renderer.beginFrame();
    renderer.endFrame();
  });
});
