import type { Note, SequenceHandle } from './types.ts';
import { createToneNode } from './oscillators.ts';
import { applyEnvelope } from './envelope.ts';
import { DEFAULT_ENVELOPE } from './types.ts';

const SCHEDULE_AHEAD = 0.1; // seconds
const CHECK_INTERVAL = 25;  // milliseconds

export function createSequencer(
  ctx: AudioContext,
  destination: AudioNode,
  notes: readonly Note[],
  tempo: number,
  loop: boolean,
): SequenceHandle {
  const beatDuration = 60 / tempo;
  let currentNote = 0;
  let nextNoteTime = ctx.currentTime;
  let intervalId: ReturnType<typeof setInterval> | null = null;
  let playing = true;
  let pausedBeatOffset = 0;

  function scheduleNote(note: Note, time: number): void {
    if (note.freq === 0) return; // rest

    const duration = note.duration * beatDuration;
    const type = note.type ?? 'square';

    const osc = createToneNode(ctx, note.freq, type, time, duration);
    const gain = ctx.createGain();

    applyEnvelope(gain.gain, DEFAULT_ENVELOPE, time, duration);

    osc.connect(gain);
    gain.connect(destination);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  function scheduler(): void {
    while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD) {
      if (currentNote >= notes.length) {
        if (loop) {
          currentNote = 0;
        } else {
          stop();
          return;
        }
      }

      const note = notes[currentNote];
      scheduleNote(note, nextNoteTime);
      nextNoteTime += note.duration * beatDuration;
      currentNote++;
    }
  }

  function start(): void {
    intervalId = setInterval(scheduler, CHECK_INTERVAL);
    scheduler(); // immediate first schedule
  }

  function stop(): void {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    playing = false;
  }

  // Start immediately
  start();

  return {
    get isPlaying(): boolean {
      return playing;
    },

    stop,

    pause(): void {
      if (!playing) return;
      pausedBeatOffset = nextNoteTime - ctx.currentTime;
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      playing = false;
    },

    resume(): void {
      if (playing) return;
      nextNoteTime = ctx.currentTime + pausedBeatOffset;
      playing = true;
      start();
    },
  };
}
