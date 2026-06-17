import { Camera, Hand, Volume2 } from "lucide-react";
import { midiToNoteName, noteNameToMidi } from "../lib/music";
import type { AppPhase, GestureState, LastNoteDebug, LeadInstrument, TrackingStatus } from "../types";

const PITCH_ROLL_LOW = noteNameToMidi("C3");
const PITCH_ROLL_HIGH = noteNameToMidi("A6");
const MAX_VIBRATO_CENTS = 90;
const PITCH_ROLL_KEYS = Array.from({ length: PITCH_ROLL_HIGH - PITCH_ROLL_LOW + 1 }, (_, index) => {
  const midi = PITCH_ROLL_LOW + index;
  const noteName = midiToNoteName(midi);
  const pitchClass = ((midi % 12) + 12) % 12;
  const isBlackKey = [1, 3, 6, 8, 10].includes(pitchClass);
  const showLabel = pitchClass === 0 || midi === PITCH_ROLL_HIGH;
  return { midi, noteName, isBlackKey, showLabel };
});

interface CameraStageProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  status: TrackingStatus;
  gesture: GestureState;
  phase: AppPhase;
  countInNumber: number | null;
  error: string | null;
  leadInstrument: LeadInstrument;
  lastNote: LastNoteDebug | null;
  onStartCamera: () => void;
}

export function CameraStage({
  videoRef,
  canvasRef,
  status,
  gesture,
  phase,
  countInNumber,
  error,
  leadInstrument,
  lastNote,
  onStartCamera
}: CameraStageProps) {
  const rhythm = rhythmLabel(gesture.fingerCount, gesture.isMuted);
  const vibratoCents = gesture.confidence >= 0.5 ? vibratoFromHandY(gesture.handY) : 0;
  const pitchPercent = Math.round(gesture.handX * 100);
  const showPianoCursor = gesture.confidence >= 0.5;

  return (
    <section className="camera-stage" aria-label="Camera performance area">
      <div className="velocity-rail">
        <span>VIB WIDE</span>
        <span>VIB OFF</span>
      </div>
      <div className="pitch-rail">
        <div className="piano-roll" aria-label="Horizontal piano roll from C3 to A6">
          {PITCH_ROLL_KEYS.map((key) => (
            <span
              className={`piano-key ${key.isBlackKey ? "black" : "white"} ${key.showLabel ? "labeled" : ""}`}
              data-label={key.showLabel ? key.noteName : undefined}
              key={key.midi}
            />
          ))}
        </div>
        {showPianoCursor ? (
          <span
            aria-label="Current pitch position"
            className={`piano-cursor ${gesture.isMuted ? "muted" : ""}`}
            style={{ left: `${pitchPercent}%` }}
          />
        ) : null}
      </div>
      <video className="camera-video" muted playsInline ref={videoRef} />
      <canvas className="hand-overlay" ref={canvasRef} />

      {status === "idle" || status === "error" ? (
        <button className="camera-start" onClick={onStartCamera} type="button">
          <Camera size={18} />
          Enable camera
        </button>
      ) : null}

      {phase === "count-in" && countInNumber ? <div className="count-in">{countInNumber}</div> : null}

      <div className="stage-hud left">
        <span className={`status-dot ${status === "tracking" ? "live" : ""}`} />
        <span>{statusLabel(status)}</span>
      </div>

      <div className="stage-hud right">
        <span>
          <Hand size={15} /> {gesture.fingerCount}
        </span>
        <span>{rhythm}</span>
        <span>Vib {vibratoCents}c</span>
        <span>X {pitchPercent}%</span>
        {lastNote ? <span>Last {lastNote.pitchName} vib{lastNote.vibratoCents}c</span> : <span>No note</span>}
        <span>
          <Volume2 size={15} /> {leadInstrument.label} lead
        </span>
      </div>

      {error ? <div className="stage-error">{error}</div> : null}
    </section>
  );
}

function statusLabel(status: TrackingStatus): string {
  if (status === "loading") return "Loading camera";
  if (status === "ready") return "Ready";
  if (status === "tracking") return "Tracking hand";
  if (status === "no-hand") return "No hand";
  if (status === "error") return "Camera error";
  return "Camera off";
}

function rhythmLabel(fingerCount: number, muted: boolean): string {
  if (muted || fingerCount === 0) return "Silent";
  if (fingerCount === 1) return "Quarter";
  if (fingerCount === 2) return "Swing eighths";
  if (fingerCount === 3) return "Triplets";
  return "Sixteenths";
}

function vibratoFromHandY(handY: number): number {
  return Math.round(MAX_VIBRATO_CENTS * (1 - Math.min(1, Math.max(0, handY))));
}
