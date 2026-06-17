export type AppPhase = "setup" | "ready" | "count-in" | "playing" | "ended" | "replaying";

export type TrackingStatus = "idle" | "loading" | "ready" | "tracking" | "no-hand" | "error";

export type Difficulty = "easy" | "medium" | "advanced";

export type LeadInstrumentId =
  | "muted_trumpet"
  | "flute"
  | "vibraphone"
  | "lead_1_square"
  | "pad_1_new_age";

export interface LeadInstrument {
  id: LeadInstrumentId;
  label: string;
}

export interface SongMetadata {
  id: string;
  title: string;
  composer: string;
  source: {
    collection: string;
    edition: string;
    referenceStatus: string;
  };
  defaultKey: string;
  timeSignature: "4/4";
  tempo: number;
  style: string;
  difficulty: Difficulty;
}

export interface ChordSlot {
  symbol: string;
  beat: number;
  durationBeats: number;
}

export interface ChordBar {
  bar: number;
  chords: ChordSlot[];
}

export interface KeyRegion {
  fromBar: number;
  toBar: number;
  key: string;
}

export interface ChordChart {
  songId: string;
  form: string;
  keyRegions: KeyRegion[];
  bars: ChordBar[];
}

export interface HeadMelodyNote {
  bar: number;
  beat: number;
  pitchName: string;
  durationBeats: number;
  velocity?: number;
}

export interface Song {
  metadata: SongMetadata;
  chart: ChordChart;
  headMelody?: HeadMelodyNote[];
  playbackAsset?: PlaybackAsset;
}

export interface PlaybackAsset {
  audioUrl: string;
  sourceUrl: string;
  startOffsetSec: number;
  durationSec: number;
  playChoruses?: number;
}

export interface GestureState {
  fingerCount: number;
  handX: number;
  handY: number;
  confidence: number;
  isMuted: boolean;
  handedness?: string;
  updatedAt: number;
}

export interface GestureEvent {
  timeSec: number;
  bar: number;
  beat: number;
  fingerCount: number;
  handX: number;
  handY: number;
  confidence: number;
  isMuted: boolean;
}

export interface NoteEvent {
  timeSec: number;
  bar: number;
  beat: number;
  chordSymbol: string;
  pitch: number;
  pitchName: string;
  velocity: number;
  vibratoCents: number;
  durationSec: number;
  source: string;
}

export interface PerformanceRecording {
  version: 1;
  songId: string;
  startedAt: string;
  settings: {
    mode: "safe";
    range: [string, string];
    quantization: string;
  };
  gestureEvents: GestureEvent[];
  noteEvents: NoteEvent[];
}

export interface TransportSnapshot {
  phase: AppPhase;
  elapsedBeats: number;
  bar: number;
  beat: number;
  chorus: number;
  chordSymbol: string;
  countInNumber: number | null;
  progress: number;
}

export interface ScheduledNote {
  pitch: number;
  velocity: number;
  vibratoCents: number;
  durationSec: number;
  time: number;
}

export interface LastNoteDebug {
  pitchName: string;
  velocity: number;
  vibratoCents: number;
  chordSymbol: string;
}
