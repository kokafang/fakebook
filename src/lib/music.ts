const NOTE_TO_PC: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11
};

const PC_TO_NOTE = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

export function noteNameToMidi(noteName: string): number {
  const match = /^([A-G](?:#|b)?)(-?\d+)$/.exec(noteName);
  if (!match) {
    throw new Error(`Invalid note name: ${noteName}`);
  }
  const [, name, octaveText] = match;
  const pc = NOTE_TO_PC[name];
  const octave = Number(octaveText);
  return (octave + 1) * 12 + pc;
}

export function midiToNoteName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${PC_TO_NOTE[pc]}${octave}`;
}

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(min: number, max: number, amount: number): number {
  return min + (max - min) * amount;
}

export function rootPitchClass(root: string): number {
  const pc = NOTE_TO_PC[root];
  if (pc === undefined) {
    throw new Error(`Unknown chord root: ${root}`);
  }
  return pc;
}

export function uniqueSorted(values: number[]): number[] {
  return Array.from(new Set(values)).sort((a, b) => a - b);
}
