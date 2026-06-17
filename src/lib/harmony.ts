import { clamp, lerp, midiToNoteName, noteNameToMidi, rootPitchClass, uniqueSorted } from "./music";

interface ParsedChord {
  root: string;
  body: string;
}

const LOW_MIDI = noteNameToMidi("C3");
const HIGH_MIDI = noteNameToMidi("A6");

export function parseChordSymbol(symbol: string): ParsedChord {
  const normalized = symbol.trim().replace("Δ", "maj");
  const match = /^([A-G](?:#|b)?)(.*)$/.exec(normalized);
  if (!match) {
    throw new Error(`Unsupported chord symbol: ${symbol}`);
  }
  return { root: match[1], body: match[2] };
}

export function safeIntervalsForChord(symbol: string): number[] {
  const { body } = parseChordSymbol(symbol);
  const lower = body.toLowerCase();
  const intervals: number[] = [];

  if (lower.includes("m7b5") || lower.includes("ø")) {
    intervals.push(0, 3, 6, 10, 13);
  } else if (lower.includes("dim")) {
    intervals.push(0, 3, 6, 9);
  } else if (lower.includes("sus")) {
    intervals.push(0, 5, 7, 10, 14);
  } else if (lower.includes("maj") || lower.includes("ma7")) {
    intervals.push(0, 4, 7, 11, 14, 21);
  } else if (lower.startsWith("m") || lower.startsWith("-")) {
    intervals.push(0, 3, 7, 10, 14, 21);
  } else {
    intervals.push(0, 4, 7, 10, 14, 21);
  }

  if (lower.includes("b9")) {
    intervals.push(13);
  } else if (lower.includes("#9")) {
    intervals.push(15);
  }

  if (lower.includes("b5")) {
    intervals.push(6);
  }

  if (lower.includes("#5") || lower.includes("+")) {
    intervals.push(8);
  }

  return uniqueSorted(intervals);
}

export function safeNotePool(symbol: string, lowMidi = LOW_MIDI, highMidi = HIGH_MIDI): number[] {
  const { root } = parseChordSymbol(symbol);
  const rootPc = rootPitchClass(root);
  const intervals = safeIntervalsForChord(symbol);
  const notes: number[] = [];

  for (let octaveBase = 12; octaveBase <= 120; octaveBase += 12) {
    for (const interval of intervals) {
      const midi = octaveBase + rootPc + interval;
      if (midi >= lowMidi && midi <= highMidi) {
        notes.push(midi);
      }
    }
  }

  return uniqueSorted(notes);
}

export function pitchFromHandX(handX: number, chordSymbol: string): { pitch: number; pitchName: string; source: string } {
  const normalized = clamp(handX, 0, 1);
  const target = Math.round(lerp(LOW_MIDI, HIGH_MIDI, normalized));
  const pool = safeNotePool(chordSymbol);
  const pitch = pool.reduce((best, candidate) => {
    const currentDistance = Math.abs(candidate - target);
    const bestDistance = Math.abs(best - target);
    return currentDistance < bestDistance ? candidate : best;
  }, pool[0] ?? target);

  return {
    pitch,
    pitchName: midiToNoteName(pitch),
    source: "safe-chord-tone"
  };
}
