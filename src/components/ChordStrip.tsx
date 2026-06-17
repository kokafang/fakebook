import type { Song, TransportSnapshot } from "../types";

interface ChordStripProps {
  song: Song;
  transport: TransportSnapshot;
}

export function ChordStrip({ song, transport }: ChordStripProps) {
  return (
    <section className="chord-strip" aria-label="Chord progression">
      <div className="strip-meta">
        <span>
          {song.metadata.title} · {song.metadata.tempo} BPM
        </span>
        <span>
          Chorus {transport.chorus} · Bar {transport.bar} / {song.chart.bars.length}
        </span>
      </div>
      <div className="bars">
        {song.chart.bars.map((bar) => (
          <div className={bar.bar === transport.bar ? "bar active" : "bar"} key={bar.bar}>
            <span className="bar-number">{bar.bar}</span>
            <div className="bar-chords">
              {bar.chords.map((chord) => (
                <span className={bar.bar === transport.bar && chord.symbol === transport.chordSymbol ? "chord active" : "chord"} key={`${bar.bar}-${chord.beat}-${chord.symbol}`}>
                  {chord.symbol}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="song-progress">
        <div style={{ width: `${transport.progress * 100}%` }} />
      </div>
    </section>
  );
}
