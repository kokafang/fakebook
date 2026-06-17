import { BEATS_PER_BAR, chartBeats } from "./chart";
import { midiToNoteName, noteNameToMidi } from "./music";
import type { HeadMelodyNote, Song } from "../types";

export interface HeadMelodyEvent {
  beat: number;
  durationBeats: number;
  pitch: number;
  pitchName: string;
  velocity: number;
}

const DEFAULT_HEAD_MELODY_VELOCITY = 108;

export function isHeadMelodyChorus(song: Song, elapsedBeats: number): boolean {
  if (!song.headMelody?.length) {
    return false;
  }
  const chartDuration = Math.max(1, chartBeats(song));
  const chorusIndex = Math.floor(Math.max(0, elapsedBeats) / chartDuration);
  return chorusIndex % 2 === 0;
}

export function headMelodyEventsInRange(song: Song, startBeat: number, endBeat: number): HeadMelodyEvent[] {
  if (!song.headMelody?.length || endBeat <= startBeat) {
    return [];
  }

  const chartDuration = Math.max(1, chartBeats(song));
  const firstChorusIndex = Math.floor(Math.max(0, startBeat) / chartDuration);
  const lastChorusIndex = Math.floor(Math.max(0, endBeat - Number.EPSILON) / chartDuration);
  const events: HeadMelodyEvent[] = [];

  for (let chorusIndex = firstChorusIndex; chorusIndex <= lastChorusIndex; chorusIndex += 1) {
    if (chorusIndex % 2 !== 0) {
      continue;
    }

    const chorusStartBeat = chorusIndex * chartDuration;
    for (const note of song.headMelody) {
      const beat = chorusStartBeat + melodyNoteOffset(note);
      if (beat < startBeat || beat >= endBeat) {
        continue;
      }

      const pitch = noteNameToMidi(note.pitchName);
      events.push({
        beat,
        durationBeats: Math.max(0.1, note.durationBeats),
        pitch,
        pitchName: midiToNoteName(pitch),
        velocity: note.velocity ?? DEFAULT_HEAD_MELODY_VELOCITY
      });
    }
  }

  return events.sort((a, b) => a.beat - b.beat);
}

function melodyNoteOffset(note: HeadMelodyNote): number {
  return (note.bar - 1) * BEATS_PER_BAR + (note.beat - 1);
}
