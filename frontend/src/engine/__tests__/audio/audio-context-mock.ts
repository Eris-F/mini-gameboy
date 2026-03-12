import { vi } from 'vitest';

// ── Mock AudioParam ──

export interface MockAudioParam {
  value: number;
  readonly setValueAtTime: ReturnType<typeof vi.fn>;
  readonly linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  readonly exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  readonly cancelScheduledValues: ReturnType<typeof vi.fn>;
}

function createMockAudioParam(initial = 0): MockAudioParam {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

// ── Mock OscillatorNode ──

export interface MockOscillatorNode {
  readonly type: OscillatorType;
  readonly frequency: MockAudioParam;
  readonly connect: ReturnType<typeof vi.fn>;
  readonly disconnect: ReturnType<typeof vi.fn>;
  readonly start: ReturnType<typeof vi.fn>;
  readonly stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
}

function createMockOscillatorNode(): MockOscillatorNode {
  const node: MockOscillatorNode = {
    type: 'sine',
    frequency: createMockAudioParam(440),
    connect: vi.fn().mockReturnThis(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null,
  };
  return node;
}

// ── Mock GainNode ──

export interface MockGainNode {
  readonly gain: MockAudioParam;
  readonly connect: ReturnType<typeof vi.fn>;
  readonly disconnect: ReturnType<typeof vi.fn>;
}

function createMockGainNode(): MockGainNode {
  return {
    gain: createMockAudioParam(1),
    connect: vi.fn().mockReturnThis(),
    disconnect: vi.fn(),
  };
}

// ── Mock BiquadFilterNode ──

export interface MockBiquadFilterNode {
  readonly type: BiquadFilterType;
  readonly frequency: MockAudioParam;
  readonly Q: MockAudioParam;
  readonly connect: ReturnType<typeof vi.fn>;
  readonly disconnect: ReturnType<typeof vi.fn>;
}

function createMockBiquadFilterNode(): MockBiquadFilterNode {
  return {
    type: 'lowpass',
    frequency: createMockAudioParam(350),
    Q: createMockAudioParam(1),
    connect: vi.fn().mockReturnThis(),
    disconnect: vi.fn(),
  };
}

// ── Mock AudioBufferSourceNode ──

export interface MockAudioBufferSourceNode {
  buffer: AudioBuffer | null;
  readonly connect: ReturnType<typeof vi.fn>;
  readonly disconnect: ReturnType<typeof vi.fn>;
  readonly start: ReturnType<typeof vi.fn>;
  readonly stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
}

function createMockAudioBufferSourceNode(): MockAudioBufferSourceNode {
  return {
    buffer: null,
    connect: vi.fn().mockReturnThis(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null,
  };
}

// ── Mock AudioBuffer ──

export interface MockAudioBuffer {
  readonly sampleRate: number;
  readonly length: number;
  readonly numberOfChannels: number;
  readonly duration: number;
  readonly getChannelData: ReturnType<typeof vi.fn>;
}

function createMockAudioBuffer(
  numberOfChannels: number,
  length: number,
  sampleRate: number,
): MockAudioBuffer {
  const channelData = new Float32Array(length);
  return {
    sampleRate,
    length,
    numberOfChannels,
    duration: length / sampleRate,
    getChannelData: vi.fn().mockReturnValue(channelData),
  };
}

// ── Mock AudioContext ──

export interface MockAudioContext {
  currentTime: number;
  state: AudioContextState;
  readonly sampleRate: number;
  readonly destination: MockGainNode;
  readonly createOscillator: ReturnType<typeof vi.fn>;
  readonly createGain: ReturnType<typeof vi.fn>;
  readonly createBufferSource: ReturnType<typeof vi.fn>;
  readonly createBuffer: ReturnType<typeof vi.fn>;
  readonly createBiquadFilter: ReturnType<typeof vi.fn>;
  readonly resume: ReturnType<typeof vi.fn>;
  readonly close: ReturnType<typeof vi.fn>;
  // Track created nodes for assertions
  readonly _oscillators: MockOscillatorNode[];
  readonly _gains: MockGainNode[];
  readonly _bufferSources: MockAudioBufferSourceNode[];
  readonly _filters: MockBiquadFilterNode[];
}

export function createMockAudioContext(): MockAudioContext {
  const oscillators: MockOscillatorNode[] = [];
  const gains: MockGainNode[] = [];
  const bufferSources: MockAudioBufferSourceNode[] = [];
  const filters: MockBiquadFilterNode[] = [];

  const ctx: MockAudioContext = {
    currentTime: 0,
    state: 'running' as AudioContextState,
    sampleRate: 44100,
    destination: createMockGainNode(),
    createOscillator: vi.fn(() => {
      const osc = createMockOscillatorNode();
      oscillators.push(osc);
      return osc;
    }),
    createGain: vi.fn(() => {
      const gain = createMockGainNode();
      gains.push(gain);
      return gain;
    }),
    createBufferSource: vi.fn(() => {
      const src = createMockAudioBufferSourceNode();
      bufferSources.push(src);
      return src;
    }),
    createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => {
      return createMockAudioBuffer(channels, length, sampleRate);
    }),
    createBiquadFilter: vi.fn(() => {
      const filter = createMockBiquadFilterNode();
      filters.push(filter);
      return filter;
    }),
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    _oscillators: oscillators,
    _gains: gains,
    _bufferSources: bufferSources,
    _filters: filters,
  };

  return ctx;
}
