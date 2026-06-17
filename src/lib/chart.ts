import type { ChordSlot, Song } from "../types";

export const BEATS_PER_BAR = 4;

export function totalBeats(song: Song): number {
  if (song.playbackAsset) {
    if (song.playbackAsset.playChoruses) {
      return chartBeats(song) * song.playbackAsset.playChoruses;
    }
    return Math.max(0, (song.playbackAsset.durationSec - song.playbackAsset.startOffsetSec) * (song.metadata.tempo / 60));
  }
  return song.chart.bars.length * BEATS_PER_BAR;
}

export function chartBeats(song: Song): number {
  return song.chart.bars.length * BEATS_PER_BAR;
}

export function secondsPerBeat(tempo: number): number {
  return 60 / tempo;
}

export function barBeatFromElapsedBeats(elapsedBeats: number): { bar: number; beat: number; barIndex: number } {
  const safeElapsed = Math.max(0, elapsedBeats);
  const barIndex = Math.floor(safeElapsed / BEATS_PER_BAR);
  const beat = (safeElapsed % BEATS_PER_BAR) + 1;
  return { bar: barIndex + 1, beat, barIndex };
}

export function chordAtBeat(song: Song, elapsedBeats: number): ChordSlot {
  const chartDuration = chartBeats(song);
  const wrappedBeat = chartDuration > 0 ? elapsedBeats % chartDuration : elapsedBeats;
  const { barIndex, beat } = barBeatFromElapsedBeats(wrappedBeat);
  const bar = song.chart.bars[Math.min(barIndex, song.chart.bars.length - 1)];
  if (!bar) {
    return { symbol: "Cmaj7", beat: 1, durationBeats: 4 };
  }

  const sorted = [...bar.chords].sort((a, b) => a.beat - b.beat);
  let current = sorted[0];

  for (const slot of sorted) {
    if (beat >= slot.beat) {
      current = slot;
    }
  }

  return current;
}

export function keyRegionAtBar(song: Song, bar: number): string {
  const wrappedBar = ((bar - 1) % song.chart.bars.length) + 1;
  const region = song.chart.keyRegions.find((candidate) => wrappedBar >= candidate.fromBar && wrappedBar <= candidate.toBar);
  return region?.key ?? song.metadata.defaultKey;
}

export function generateTriggerBeats(startBeat: number, endBeat: number, fingerCount: number): number[] {
  if (fingerCount <= 0) {
    return [];
  }

  const beatStarts = [];
  const firstBeat = Math.floor(startBeat) - 1;
  const lastBeat = Math.ceil(endBeat) + 1;

  for (let beat = firstBeat; beat <= lastBeat; beat += 1) {
    if (fingerCount === 1) {
      beatStarts.push(beat);
    } else if (fingerCount === 2) {
      beatStarts.push(beat, beat + 2 / 3);
    } else if (fingerCount === 3) {
      beatStarts.push(beat, beat + 1 / 3, beat + 2 / 3);
    } else {
      beatStarts.push(beat, beat + 0.25, beat + 0.5, beat + 0.75);
    }
  }

  return beatStarts.filter((beat) => beat >= startBeat && beat < endBeat);
}

export function noteDurationBeats(fingerCount: number, triggerBeat: number): number {
  if (fingerCount <= 1) return 1.08;
  if (fingerCount === 2) {
    const beatFraction = ((triggerBeat % 1) + 1) % 1;
    return beatFraction < 0.08 ? 0.72 : 0.4;
  }
  if (fingerCount === 3) return 0.39;
  return 0.3;
}
