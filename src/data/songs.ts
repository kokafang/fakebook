import type { Song } from "../types";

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
