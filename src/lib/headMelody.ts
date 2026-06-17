import { BEATS_PER_BAR, chartBeats } from "./chart";
import { midiToNoteName, noteNameToMidi } from "./music";
import type { HeadMelodyNote, Song } from "../types";

export interface HeadMelodyEvent {
  beat: number;
  endBeat: number;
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
        endBeat: beat + Math.max(0.1, note.durationBeats),
        durationBeats: Math.max(0.1, note.durationBeats),
        pitch,
        pitchName: midiToNoteName(pitch),
        velocity: note.velocity ?? DEFAULT_HEAD_MELODY_VELOCITY
      });
    }
  }

  return events.sort((a, b) => a.beat - b.beat);
}

export function headMelodyEventAtBeat(song: Song, elapsedBeat: number): HeadMelodyEvent | null {
  const events = headMelodyEventsInRange(song, elapsedBeat - 0.001, elapsedBeat + 0.001);
  const directHit = events.find((event) => elapsedBeat >= event.beat - 0.001 && elapsedBeat < event.endBeat - 0.001);
  if (directHit) {
    return directHit;
  }

  if (!song.headMelody?.length) {
    return null;
  }

  const chartDuration = Math.max(1, chartBeats(song));
  const chorusIndex = Math.floor(Math.max(0, elapsedBeat) / chartDuration);
  if (chorusIndex % 2 !== 0) {
    return null;
  }

  const beatInChorus = Math.max(0, elapsedBeat - chorusIndex * chartDuration);
  for (const note of song.headMelody) {
    const noteStart = melodyNoteOffset(note);
    const noteDuration = Math.max(0.1, note.durationBeats);
    if (beatInChorus >= noteStart - 0.001 && beatInChorus < noteStart + noteDuration - 0.001) {
      const pitch = noteNameToMidi(note.pitchName);
      const beat = chorusIndex * chartDuration + noteStart;
      return {
        beat,
        endBeat: beat + noteDuration,
        durationBeats: noteDuration,
        pitch,
        pitchName: midiToNoteName(pitch),
        velocity: note.velocity ?? DEFAULT_HEAD_MELODY_VELOCITY
      };
    }
  }

  return null;
}

function melodyNoteOffset(note: HeadMelodyNote): number {
  return (note.bar - 1) * BEATS_PER_BAR + (note.beat - 1);
}
