import { Download, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CameraStage } from "./components/CameraStage";
import { ChordStrip } from "./components/ChordStrip";
import { LEAD_INSTRUMENTS, getLeadInstrumentById } from "./data/instruments";
import { SONGS, getSongById } from "./data/songs";
import { useHandTracking } from "./hooks/useHandTracking";
import { usePerformanceEngine } from "./hooks/usePerformanceEngine";
import type { LeadInstrumentId } from "./types";

export function App() {
  const [songId, setSongId] = useState(SONGS[0].metadata.id);
  const [leadInstrumentId, setLeadInstrumentId] = useState<LeadInstrumentId>(LEAD_INSTRUMENTS[0].id);
  const song = useMemo(() => getSongById(songId), [songId]);
  const leadInstrument = useMemo(() => getLeadInstrumentById(leadInstrumentId), [leadInstrumentId]);
  const handTracking = useHandTracking();
  const performance = usePerformanceEngine(song, handTracking.gesture, leadInstrument);
  const isRunning = performance.snapshot.phase === "count-in" || performance.snapshot.phase === "playing";

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <h1>The FakeBook 中指爵士</h1>
        </div>
        <div className="topbar-controls">
          <select aria-label="Select tune" disabled={isRunning} onChange={(event) => setSongId(event.target.value)} value={songId}>
            {SONGS.map((candidate) => (
              <option key={candidate.metadata.id} value={candidate.metadata.id}>
                {candidate.metadata.title}
              </option>
            ))}
          </select>
          <select
            aria-label="Select lead sound"
            onChange={(event) => setLeadInstrumentId(event.target.value as LeadInstrumentId)}
            value={leadInstrumentId}
          >
            {LEAD_INSTRUMENTS.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.label}
              </option>
            ))}
          </select>
          <button disabled={isRunning} onClick={performance.start} type="button">
            <Play size={17} />
            Start
          </button>
          <button disabled={!isRunning} onClick={performance.stop} type="button">
            <Square size={17} />
            Stop
          </button>
          <button disabled={isRunning} onClick={performance.testLeadInstrument} type="button">
            <Volume2 size={17} />
            Test {leadInstrument.label}
          </button>
          <button disabled={!performance.canReplay || isRunning} onClick={performance.replay} type="button">
            <RotateCcw size={17} />
            Replay
          </button>
          <button disabled={!performance.canSave || isRunning} onClick={performance.save} type="button">
            <Download size={17} />
            Save
          </button>
        </div>
      </header>

      <section className="instrument">
        <CameraStage
          canvasRef={handTracking.canvasRef}
          countInNumber={performance.snapshot.countInNumber}
          error={handTracking.error ?? performance.error}
          gesture={handTracking.gesture}
          leadInstrument={leadInstrument}
          lastNote={performance.lastNote}
          onStartCamera={handTracking.start}
          phase={performance.snapshot.phase}
          status={handTracking.status}
          videoRef={handTracking.videoRef}
        />
        <ChordStrip song={song} transport={performance.snapshot} />
      </section>
    </main>
  );
}
