import type { HeadMelodyNote, Song } from "../types";

const AUDIO_BASE_URL = "https://raw.githubusercontent.com/kokafang/fakebook/main/public/audio";

const blueBossaBars = [
  ["Cm7"],
  ["Cm7"],
  ["Fm6"],
  ["Fm6"],
  ["Dm7b5"],
  ["G7"],
  ["Cm6"],
  ["Cm6"],
  ["Ebm7"],
  ["Ab7"],
  ["Dbmaj7"],
  ["Dbmaj7"],
  ["Dm7b5"],
  ["G7"],
  ["Cm6"],
  ["Dm7b5", "G7"]
];

const autumnLeavesBars = [
  ["Am7"],
  ["D7"],
  ["Gmaj7"],
  ["Cmaj7"],
  ["F#m7b5"],
  ["B7"],
  ["Em6"],
  ["Em6"],
  ["F#m7b5"],
  ["B7"],
  ["Em6"],
  ["Em6"],
  ["Am7"],
  ["D7"],
  ["Gmaj7"],
  ["Gmaj7"],
  ["F#m7b5"],
  ["B7"],
  ["Em7", "Eb7"],
  ["Dm7", "Db7"],
  ["Cmaj7"],
  ["B7"],
  ["Em6"],
  ["Em6"]
];

const allTheThingsBars = [
  ["Fm7"],
  ["Bbm7"],
  ["Eb7"],
  ["Abmaj7"],
  ["Dbmaj7"],
  ["G7"],
  ["Cmaj7"],
  ["Cmaj7"],
  ["Cm7"],
  ["Fm7"],
  ["Bb7"],
  ["Ebmaj7"],
  ["Abmaj7"],
  ["Am7b5", "D7"],
  ["Gmaj7"],
  ["Gmaj7"],
  ["Am7"],
  ["D7"],
  ["Gmaj7"],
  ["Gmaj7"],
  ["F#m7b5"],
  ["B7"],
  ["Emaj7"],
  ["C7"],
  ["Fm7"],
  ["Bbm7"],
  ["Eb7"],
  ["Abmaj7"],
  ["Dbmaj7"],
  ["Dbm7", "Gb7"],
  ["Abmaj7"],
  ["Bdim7"],
  ["Bbm7"],
  ["Eb7"],
  ["Abmaj7"],
  ["Abmaj7"]
];

const autumnLeavesHeadMelody: HeadMelodyNote[] = [
  { bar: 1, beat: 1, pitchName: "E4", durationBeats: 0.9 },
  { bar: 1, beat: 2, pitchName: "F#4", durationBeats: 0.9 },
  { bar: 1, beat: 3, pitchName: "G4", durationBeats: 0.9 },
  { bar: 1, beat: 4, pitchName: "C5", durationBeats: 1.8 },
  { bar: 2, beat: 3, pitchName: "B4", durationBeats: 0.5 },
  { bar: 2, beat: 3.5, pitchName: "C5", durationBeats: 0.5 },
  { bar: 2, beat: 4, pitchName: "D5", durationBeats: 1 },
  { bar: 3, beat: 1, pitchName: "B4", durationBeats: 3.2 },
  { bar: 4, beat: 2, pitchName: "A4", durationBeats: 0.8 },
  { bar: 4, beat: 3, pitchName: "B4", durationBeats: 0.8 },
  { bar: 4, beat: 4, pitchName: "C5", durationBeats: 1 },
  { bar: 5, beat: 1, pitchName: "A4", durationBeats: 3.4 },
  { bar: 6, beat: 2.5, pitchName: "G#4", durationBeats: 0.5 },
  { bar: 6, beat: 3, pitchName: "A4", durationBeats: 0.5 },
  { bar: 6, beat: 3.5, pitchName: "B4", durationBeats: 0.5 },
  { bar: 7, beat: 1, pitchName: "E5", durationBeats: 3.6 },
  { bar: 8, beat: 2, pitchName: "E4", durationBeats: 0.8 },
  { bar: 8, beat: 3, pitchName: "F#4", durationBeats: 0.8 },
  { bar: 8, beat: 4, pitchName: "G4", durationBeats: 0.8 },
  { bar: 9, beat: 1, pitchName: "B4", durationBeats: 2.8 },
  { bar: 10, beat: 2, pitchName: "A4", durationBeats: 0.7 },
  { bar: 10, beat: 3, pitchName: "G#4", durationBeats: 0.7 },
  { bar: 10, beat: 4, pitchName: "F#4", durationBeats: 0.7 },
  { bar: 11, beat: 1, pitchName: "G4", durationBeats: 3.2 },
  { bar: 12, beat: 2, pitchName: "E4", durationBeats: 0.8 },
  { bar: 12, beat: 3, pitchName: "F#4", durationBeats: 0.8 },
  { bar: 12, beat: 4, pitchName: "G4", durationBeats: 0.8 },
  { bar: 13, beat: 1, pitchName: "C5", durationBeats: 1.8 },
  { bar: 14, beat: 2, pitchName: "B4", durationBeats: 0.5 },
  { bar: 14, beat: 2.5, pitchName: "C5", durationBeats: 0.5 },
  { bar: 14, beat: 3, pitchName: "D5", durationBeats: 0.8 },
  { bar: 15, beat: 1, pitchName: "B4", durationBeats: 3.1 },
  { bar: 16, beat: 3, pitchName: "A4", durationBeats: 0.6 },
  { bar: 16, beat: 3.7, pitchName: "B4", durationBeats: 0.6 },
  { bar: 17, beat: 1, pitchName: "C5", durationBeats: 1.2 },
  { bar: 17, beat: 2.5, pitchName: "A4", durationBeats: 0.8 },
  { bar: 18, beat: 1, pitchName: "B4", durationBeats: 1 },
  { bar: 18, beat: 2.2, pitchName: "A4", durationBeats: 0.6 },
  { bar: 18, beat: 3, pitchName: "G#4", durationBeats: 0.8 },
  { bar: 19, beat: 1, pitchName: "G4", durationBeats: 1.2 },
  { bar: 19, beat: 3, pitchName: "F4", durationBeats: 0.8 },
  { bar: 20, beat: 1, pitchName: "F4", durationBeats: 0.8 },
  { bar: 20, beat: 2, pitchName: "E4", durationBeats: 0.8 },
  { bar: 20, beat: 3, pitchName: "Eb4", durationBeats: 0.8 },
  { bar: 20, beat: 4, pitchName: "D4", durationBeats: 0.8 },
  { bar: 21, beat: 1, pitchName: "C4", durationBeats: 2.8 },
  { bar: 22, beat: 1, pitchName: "D#4", durationBeats: 0.8 },
  { bar: 22, beat: 2, pitchName: "F#4", durationBeats: 0.8 },
  { bar: 22, beat: 3, pitchName: "A4", durationBeats: 0.8 },
  { bar: 22, beat: 4, pitchName: "B4", durationBeats: 0.8 },
  { bar: 23, beat: 1, pitchName: "E5", durationBeats: 2 },
  { bar: 24, beat: 1, pitchName: "E5", durationBeats: 3.6 }
];

const blueBossaHeadMelody: HeadMelodyNote[] = [
  { bar: 1, beat: 1, pitchName: "G4", durationBeats: 1.4 },
  { bar: 1, beat: 2.5, pitchName: "F4", durationBeats: 0.5 },
  { bar: 1, beat: 3, pitchName: "Eb4", durationBeats: 0.5 },
  { bar: 1, beat: 3.5, pitchName: "D4", durationBeats: 0.5 },
  { bar: 1, beat: 4, pitchName: "C4", durationBeats: 1 },
  { bar: 2, beat: 1, pitchName: "C4", durationBeats: 2.8 },
  { bar: 2, beat: 4, pitchName: "Eb4", durationBeats: 0.8 },
  { bar: 3, beat: 1, pitchName: "F4", durationBeats: 1.2 },
  { bar: 3, beat: 2.5, pitchName: "Eb4", durationBeats: 0.5 },
  { bar: 3, beat: 3, pitchName: "Db4", durationBeats: 0.5 },
  { bar: 3, beat: 3.5, pitchName: "C4", durationBeats: 0.5 },
  { bar: 4, beat: 1, pitchName: "F4", durationBeats: 3 },
  { bar: 5, beat: 1, pitchName: "Ab4", durationBeats: 1.2 },
  { bar: 5, beat: 2.5, pitchName: "F4", durationBeats: 0.5 },
  { bar: 5, beat: 3, pitchName: "Eb4", durationBeats: 0.5 },
  { bar: 5, beat: 3.5, pitchName: "C4", durationBeats: 0.5 },
  { bar: 5, beat: 4, pitchName: "D4", durationBeats: 0.8 },
  { bar: 6, beat: 1, pitchName: "D4", durationBeats: 2.5 },
  { bar: 6, beat: 4, pitchName: "Ab3", durationBeats: 0.8 },
  { bar: 7, beat: 1, pitchName: "C4", durationBeats: 3 },
  { bar: 8, beat: 2, pitchName: "G4", durationBeats: 0.6 },
  { bar: 8, beat: 3, pitchName: "Eb4", durationBeats: 0.6 },
  { bar: 8, beat: 4, pitchName: "C4", durationBeats: 0.8 },
  { bar: 9, beat: 1, pitchName: "Bb4", durationBeats: 1.1 },
  { bar: 9, beat: 2.5, pitchName: "Gb4", durationBeats: 0.5 },
  { bar: 9, beat: 3, pitchName: "F4", durationBeats: 0.5 },
  { bar: 9, beat: 3.5, pitchName: "Eb4", durationBeats: 0.5 },
  { bar: 9, beat: 4, pitchName: "Db4", durationBeats: 0.8 },
  { bar: 10, beat: 1, pitchName: "Db4", durationBeats: 2.6 },
  { bar: 10, beat: 4, pitchName: "Gb4", durationBeats: 0.8 },
  { bar: 11, beat: 1, pitchName: "F4", durationBeats: 0.8 },
  { bar: 11, beat: 2, pitchName: "Eb4", durationBeats: 0.8 },
  { bar: 11, beat: 3, pitchName: "F4", durationBeats: 0.8 },
  { bar: 11, beat: 4, pitchName: "Ab4", durationBeats: 0.8 },
  { bar: 12, beat: 1, pitchName: "Bb4", durationBeats: 3.1 },
  { bar: 13, beat: 1, pitchName: "F4", durationBeats: 0.6 },
  { bar: 13, beat: 1.75, pitchName: "Eb4", durationBeats: 0.6 },
  { bar: 13, beat: 2.5, pitchName: "C4", durationBeats: 0.6 },
  { bar: 13, beat: 3.25, pitchName: "D4", durationBeats: 0.6 },
  { bar: 14, beat: 1, pitchName: "B3", durationBeats: 0.6 },
  { bar: 14, beat: 1.75, pitchName: "Ab3", durationBeats: 0.6 },
  { bar: 14, beat: 2.5, pitchName: "F4", durationBeats: 0.6 },
  { bar: 14, beat: 3.25, pitchName: "D4", durationBeats: 0.6 },
  { bar: 15, beat: 1, pitchName: "C4", durationBeats: 1.4 },
  { bar: 15, beat: 2.5, pitchName: "C4", durationBeats: 0.5 },
  { bar: 15, beat: 3, pitchName: "Eb4", durationBeats: 0.5 },
  { bar: 15, beat: 3.5, pitchName: "G4", durationBeats: 0.5 },
  { bar: 15, beat: 4, pitchName: "C5", durationBeats: 0.8 },
  { bar: 16, beat: 1, pitchName: "D4", durationBeats: 0.4 },
  { bar: 16, beat: 1.5, pitchName: "Eb4", durationBeats: 0.4 },
  { bar: 16, beat: 2, pitchName: "F4", durationBeats: 0.4 },
  { bar: 16, beat: 2.5, pitchName: "Gb4", durationBeats: 0.4 },
  { bar: 16, beat: 3, pitchName: "G4", durationBeats: 0.4 },
  { bar: 16, beat: 3.5, pitchName: "B4", durationBeats: 0.4 },
  { bar: 16, beat: 4, pitchName: "C5", durationBeats: 0.6 }
];

const allTheThingsHeadMelody: HeadMelodyNote[] = [
  { bar: 1, beat: 1, pitchName: "C5", durationBeats: 3 },
  { bar: 2, beat: 2, pitchName: "F5", durationBeats: 1.5 },
  { bar: 2, beat: 3.5, pitchName: "Eb5", durationBeats: 0.8 },
  { bar: 3, beat: 1, pitchName: "Eb5", durationBeats: 1.4 },
  { bar: 3, beat: 2.5, pitchName: "C5", durationBeats: 0.5 },
  { bar: 3, beat: 3, pitchName: "Db5", durationBeats: 0.5 },
  { bar: 3, beat: 3.5, pitchName: "Eb5", durationBeats: 0.8 },
  { bar: 4, beat: 1, pitchName: "C5", durationBeats: 2 },
  { bar: 4, beat: 3, pitchName: "Bb4", durationBeats: 0.8 },
  { bar: 5, beat: 1, pitchName: "Ab4", durationBeats: 3 },
  { bar: 6, beat: 1, pitchName: "Ab4", durationBeats: 1.2 },
  { bar: 6, beat: 2.5, pitchName: "G4", durationBeats: 0.7 },
  { bar: 6, beat: 3.5, pitchName: "F4", durationBeats: 0.7 },
  { bar: 7, beat: 1, pitchName: "G4", durationBeats: 2.8 },
  { bar: 8, beat: 1, pitchName: "E4", durationBeats: 1 },
  { bar: 8, beat: 2, pitchName: "F4", durationBeats: 1 },
  { bar: 8, beat: 3, pitchName: "G4", durationBeats: 1 },
  { bar: 9, beat: 1, pitchName: "G4", durationBeats: 3 },
  { bar: 10, beat: 2, pitchName: "C5", durationBeats: 1.5 },
  { bar: 10, beat: 3.5, pitchName: "Bb4", durationBeats: 0.8 },
  { bar: 11, beat: 1, pitchName: "Bb4", durationBeats: 1.4 },
  { bar: 11, beat: 2.5, pitchName: "G4", durationBeats: 0.5 },
  { bar: 11, beat: 3, pitchName: "Ab4", durationBeats: 0.5 },
  { bar: 11, beat: 3.5, pitchName: "Bb4", durationBeats: 0.8 },
  { bar: 12, beat: 1, pitchName: "G4", durationBeats: 2 },
  { bar: 12, beat: 3, pitchName: "F4", durationBeats: 0.8 },
  { bar: 13, beat: 1, pitchName: "Eb4", durationBeats: 3 },
  { bar: 14, beat: 1, pitchName: "E4", durationBeats: 0.7 },
  { bar: 14, beat: 2, pitchName: "F#4", durationBeats: 0.7 },
  { bar: 14, beat: 3, pitchName: "G4", durationBeats: 0.7 },
  { bar: 14, beat: 4, pitchName: "A4", durationBeats: 0.7 },
  { bar: 15, beat: 1, pitchName: "B4", durationBeats: 2.8 },
  { bar: 16, beat: 2, pitchName: "C5", durationBeats: 0.6 },
  { bar: 16, beat: 2.75, pitchName: "D5", durationBeats: 0.6 },
  { bar: 16, beat: 3.5, pitchName: "D#5", durationBeats: 0.6 },
  { bar: 16, beat: 4, pitchName: "E5", durationBeats: 0.7 },
  { bar: 17, beat: 1, pitchName: "E5", durationBeats: 1.4 },
  { bar: 17, beat: 2.5, pitchName: "D5", durationBeats: 0.8 },
  { bar: 18, beat: 1, pitchName: "C5", durationBeats: 1.1 },
  { bar: 18, beat: 2.5, pitchName: "B4", durationBeats: 0.6 },
  { bar: 18, beat: 3.25, pitchName: "A4", durationBeats: 0.6 },
  { bar: 18, beat: 4, pitchName: "C5", durationBeats: 0.6 },
  { bar: 19, beat: 1, pitchName: "B4", durationBeats: 2.8 },
  { bar: 20, beat: 2, pitchName: "Bb4", durationBeats: 0.7 },
  { bar: 20, beat: 3, pitchName: "B4", durationBeats: 0.7 },
  { bar: 20, beat: 4, pitchName: "D5", durationBeats: 0.7 },
  { bar: 21, beat: 1, pitchName: "C#5", durationBeats: 1.4 },
  { bar: 21, beat: 2.5, pitchName: "B4", durationBeats: 0.8 },
  { bar: 22, beat: 1, pitchName: "A4", durationBeats: 1.1 },
  { bar: 22, beat: 2.5, pitchName: "G4", durationBeats: 0.6 },
  { bar: 22, beat: 3.25, pitchName: "F#4", durationBeats: 0.6 },
  { bar: 22, beat: 4, pitchName: "A4", durationBeats: 0.6 },
  { bar: 23, beat: 1, pitchName: "G#4", durationBeats: 2.8 },
  { bar: 24, beat: 1, pitchName: "E4", durationBeats: 2.8 },
  { bar: 25, beat: 1, pitchName: "C5", durationBeats: 3 },
  { bar: 26, beat: 2, pitchName: "F5", durationBeats: 1.5 },
  { bar: 26, beat: 3.5, pitchName: "Eb5", durationBeats: 0.8 },
  { bar: 27, beat: 1, pitchName: "Eb5", durationBeats: 1.4 },
  { bar: 27, beat: 2.5, pitchName: "C5", durationBeats: 0.5 },
  { bar: 27, beat: 3, pitchName: "Db5", durationBeats: 0.5 },
  { bar: 27, beat: 3.5, pitchName: "Eb5", durationBeats: 0.8 },
  { bar: 28, beat: 1, pitchName: "C5", durationBeats: 2 },
  { bar: 28, beat: 3, pitchName: "Bb4", durationBeats: 0.8 },
  { bar: 29, beat: 1, pitchName: "Ab4", durationBeats: 3 },
  { bar: 30, beat: 1, pitchName: "Ab4", durationBeats: 1.3 },
  { bar: 30, beat: 2.5, pitchName: "Gb4", durationBeats: 1 },
  { bar: 31, beat: 1, pitchName: "C5", durationBeats: 1.3 },
  { bar: 31, beat: 2.5, pitchName: "Bb4", durationBeats: 0.8 },
  { bar: 31, beat: 3.5, pitchName: "Ab4", durationBeats: 0.8 },
  { bar: 32, beat: 1, pitchName: "D5", durationBeats: 2.8 },
  { bar: 33, beat: 1, pitchName: "Bb4", durationBeats: 1 },
  { bar: 33, beat: 2, pitchName: "Db5", durationBeats: 1 },
  { bar: 33, beat: 3, pitchName: "F5", durationBeats: 1 },
  { bar: 33, beat: 4, pitchName: "Eb5", durationBeats: 0.8 },
  { bar: 34, beat: 1, pitchName: "Db5", durationBeats: 1.4 },
  { bar: 34, beat: 2.5, pitchName: "Bb4", durationBeats: 1 },
  { bar: 35, beat: 1, pitchName: "C5", durationBeats: 3 },
  { bar: 36, beat: 1, pitchName: "Ab4", durationBeats: 3 }
];

function makeBars(rawBars: string[][]) {
  return rawBars.map((symbols, index) => ({
    bar: index + 1,
    chords: symbols.map((symbol, chordIndex) => ({
      symbol,
      beat: chordIndex === 0 ? 1 : 3,
      durationBeats: symbols.length === 1 ? 4 : 2
    }))
  }));
}

export const SONGS: Song[] = [
  {
    metadata: {
      id: "autumn-leaves",
      title: "Autumn Leaves",
      composer: "Joseph Kosma",
      source: {
        collection: "The Real Book Volume I",
        edition: "Sixth Edition",
        referenceStatus: "public-metadata-confirmed"
      },
      defaultKey: "E minor",
      timeSignature: "4/4",
      tempo: 120,
      style: "medium swing",
      difficulty: "medium"
    },
    chart: {
      songId: "autumn-leaves",
      form: "24-bar",
      keyRegions: [
        { fromBar: 1, toBar: 4, key: "G major" },
        { fromBar: 5, toBar: 12, key: "E minor" },
        { fromBar: 13, toBar: 16, key: "G major" },
        { fromBar: 17, toBar: 24, key: "E minor" }
      ],
      bars: makeBars(autumnLeavesBars)
    },
    headMelody: autumnLeavesHeadMelody,
    playbackAsset: {
      audioUrl: `${AUDIO_BASE_URL}/autumn-leaves.m4a`,
      sourceUrl: "https://youtu.be/Xjf2kiDO19Y?t=4",
      startOffsetSec: 4.34,
      durationSec: 386.717,
      playChoruses: 4
    }
  },
  {
    metadata: {
      id: "blue-bossa",
      title: "Blue Bossa",
      composer: "Kenny Dorham",
      source: {
        collection: "The Real Book Volume I",
        edition: "Sixth Edition",
        referenceStatus: "public-metadata-confirmed"
      },
      defaultKey: "C minor",
      timeSignature: "4/4",
      tempo: 120,
      style: "bossa / swing",
      difficulty: "easy"
    },
    chart: {
      songId: "blue-bossa",
      form: "16-bar",
      keyRegions: [
        { fromBar: 1, toBar: 8, key: "C minor" },
        { fromBar: 9, toBar: 12, key: "Db major" },
        { fromBar: 13, toBar: 16, key: "C minor" }
      ],
      bars: makeBars(blueBossaBars)
    },
    headMelody: blueBossaHeadMelody,
    playbackAsset: {
      audioUrl: `${AUDIO_BASE_URL}/blue-bossa.m4a`,
      sourceUrl: "https://youtu.be/ikLTmLGrkl4?t=5",
      startOffsetSec: 5.58,
      durationSec: 295.671,
      playChoruses: 4.5
    }
  },
  {
    metadata: {
      id: "all-the-things-you-are",
      title: "All The Things You Are",
      composer: "Jerome Kern",
      source: {
        collection: "The Real Book Volume I",
        edition: "Sixth Edition",
        referenceStatus: "public-metadata-confirmed"
      },
      defaultKey: "Ab major",
      timeSignature: "4/4",
      tempo: 110,
      style: "medium swing",
      difficulty: "advanced"
    },
    chart: {
      songId: "all-the-things-you-are",
      form: "36-bar",
      keyRegions: [
        { fromBar: 1, toBar: 8, key: "Ab major" },
        { fromBar: 9, toBar: 16, key: "Eb major / G major" },
        { fromBar: 17, toBar: 24, key: "G major / E major" },
        { fromBar: 25, toBar: 36, key: "Ab major" }
      ],
      bars: makeBars(allTheThingsBars)
    },
    headMelody: allTheThingsHeadMelody,
    playbackAsset: {
      audioUrl: `${AUDIO_BASE_URL}/all-the-things-you-are.m4a`,
      sourceUrl: "https://youtu.be/iyHDHYrdWPs?t=1",
      startOffsetSec: 1.95,
      durationSec: 313.759,
      playChoruses: 2
    }
  }
];

export function getSongById(id: string): Song {
  const song = SONGS.find((candidate) => candidate.metadata.id === id);
  if (!song) {
    throw new Error(`Unknown song: ${id}`);
  }
  return song;
}
