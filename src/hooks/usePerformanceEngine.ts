import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chartBeats, chordAtBeat, generateTriggerBeats, noteDurationBeats, secondsPerBeat, totalBeats } from "../lib/chart";
import { AudioEngine } from "../lib/audioEngine";
import { headMelodyEventAtBeat, isHeadMelodyChorus } from "../lib/headMelody";
import { pitchFromHandX } from "../lib/harmony";
import { clamp, midiToNoteName } from "../lib/music";
import { downloadRecording, PerformanceRecorder } from "../lib/recorder";
import type {
  AppPhase,
  GestureEvent,
  GestureState,
  LastNoteDebug,
  LeadInstrument,
  NoteEvent,
  PerformanceRecording,
  Song,
  TransportSnapshot
} from "../types";

const DEFAULT_GESTURE: GestureState = {
  fingerCount: 0,
  handX: 0.5,
  handY: 0.5,
  confidence: 0,
  isMuted: true,
  updatedAt: 0
};

const SCHEDULE_AHEAD_SEC = 0.12;
const SCHEDULER_INTERVAL_MS = 25;
const GESTURE_RECORD_INTERVAL_SEC = 0.12;
const DEFAULT_MELODY_VELOCITY = 105;
const MAX_VIBRATO_CENTS = 90;

export function usePerformanceEngine(song: Song, gesture: GestureState, leadInstrument: LeadInstrument) {
  const audio = useMemo(() => new AudioEngine(), []);
  const recorder = useMemo(() => new PerformanceRecorder(), []);
  const songRef = useRef(song);
  const gestureRef = useRef<GestureState>(gesture ?? DEFAULT_GESTURE);
  const phaseRef = useRef<AppPhase>("setup");
  const performanceStartRef = useRef(0);
  const countInStartRef = useRef(0);
  const nextBackingBeatRef = useRef(0);
  const scheduledMelodyKeysRef = useRef<Set<string>>(new Set());
  const activeHeadNoteEndBeatRef = useRef<number | null>(null);
  const melodyModeRef = useRef<"free" | "head" | null>(null);
  const lastGestureWasMutedRef = useRef(true);
  const schedulerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const replayTimeoutRef = useRef<number | null>(null);
  const lastGestureRecordRef = useRef(0);
  const leadInstrumentChangeRef = useRef(0);
  const [recording, setRecording] = useState<PerformanceRecording | null>(null);
  const [snapshot, setSnapshot] = useState<TransportSnapshot>(() => makeSnapshot("setup", song, 0, null));
  const [lastNote, setLastNote] = useState<LastNoteDebug | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    songRef.current = song;
    resetTransportState();
    setSnapshot(makeSnapshot("setup", song, 0, null));
    setRecording(null);
    setLastNote(null);
  }, [song]);

  useEffect(() => {
    gestureRef.current = gesture ?? DEFAULT_GESTURE;
  }, [gesture]);

  const triggerCurrentGestureNow = useCallback(
    (engine: AudioEngine, activeRecorder: PerformanceRecorder, activeSong: Song) => {
      const activeGesture = gestureRef.current ?? DEFAULT_GESTURE;
      const spb = secondsPerBeat(activeSong.metadata.tempo);
      const triggerBeat = Math.min(totalBeats(activeSong), Math.max(0, (engine.now - performanceStartRef.current) / spb));

      if (triggerBeat >= totalBeats(activeSong) || activeGesture.isMuted || activeGesture.fingerCount <= 0) {
        return false;
      }

      const chord = chordAtBeat(activeSong, triggerBeat);
      const pitch = pitchFromHandX(activeGesture.handX, chord.symbol);
      const durationSec = noteDurationBeats(activeGesture.fingerCount, triggerBeat) * spb;
      const velocity = DEFAULT_MELODY_VELOCITY;
      const vibratoCents = vibratoFromHandY(activeGesture.handY);
      const { bar, beat } = chartPosition(activeSong, triggerBeat);
      const noteEvent: NoteEvent = {
        timeSec: triggerBeat * spb,
        bar,
        beat,
        chordSymbol: chord.symbol,
        pitch: pitch.pitch,
        pitchName: midiToNoteName(pitch.pitch),
        velocity,
        vibratoCents,
        durationSec,
        source: pitch.source
      };

      scheduledMelodyKeysRef.current.add(triggerBeat.toFixed(4));
      lastGestureWasMutedRef.current = false;
      engine.scheduleMelody(noteEvent.pitch, engine.now + 0.015, noteEvent.durationSec, noteEvent.velocity, noteEvent.vibratoCents);
      activeRecorder.recordNote(noteEvent);
      setLastNote({
        pitchName: noteEvent.pitchName,
        velocity: noteEvent.velocity,
        vibratoCents: noteEvent.vibratoCents,
        chordSymbol: noteEvent.chordSymbol
      });
      return true;
    },
    []
  );

  useEffect(() => {
    const changeId = leadInstrumentChangeRef.current + 1;
    leadInstrumentChangeRef.current = changeId;
    const activeGesture = gestureRef.current ?? DEFAULT_GESTURE;
    const isPlayableGesture = !activeGesture.isMuted && activeGesture.fingerCount > 0;
    const shouldBridgeCurrentVoice = phaseRef.current === "playing" && isPlayableGesture;
    const shouldPreload = phaseRef.current === "playing" || phaseRef.current === "count-in";

    if (!shouldBridgeCurrentVoice) {
      audio.setLeadInstrument(leadInstrument.id, { stopActiveVoice: true });
      setLastNote(null);
    }

    if (!shouldPreload) {
      return;
    }

    void audio
      .loadLeadInstrument(leadInstrument.id)
      .then(() => {
        if (leadInstrumentChangeRef.current !== changeId) {
          return;
        }

        if (shouldBridgeCurrentVoice) {
          audio.setLeadInstrument(leadInstrument.id, { stopActiveVoice: false });
          triggerCurrentGestureNow(audio, recorder, songRef.current);
        }
      })
      .catch((caught) => {
        setError(caught instanceof Error ? caught.message : "Lead sound switch failed");
      });
  }, [audio, leadInstrument.id, recorder, triggerCurrentGestureNow]);

  const stopLoops = useCallback(() => {
    audio.stopMelody();
    audio.stopBackingTrack();
    if (schedulerRef.current !== null) {
      window.clearInterval(schedulerRef.current);
      schedulerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (replayTimeoutRef.current !== null) {
      window.clearTimeout(replayTimeoutRef.current);
      replayTimeoutRef.current = null;
    }
  }, []);

  const setPhase = useCallback((phase: AppPhase) => {
    phaseRef.current = phase;
  }, []);

  const start = useCallback(async () => {
    try {
      stopLoops();
      await audio.ensureReady();
      recorder.reset();
      setRecording(null);
      setError(null);
      resetTransportState();
      const activeSong = songRef.current;
      await audio.loadLeadInstrument();
      if (activeSong.playbackAsset) {
        await audio.loadBackingTrack(activeSong.playbackAsset.audioUrl);
      }
      const spb = secondsPerBeat(activeSong.metadata.tempo);
      countInStartRef.current = audio.now + 0.12;
      performanceStartRef.current = countInStartRef.current + spb * 4;
      setPhase("count-in");

      for (let beat = 0; beat < 4; beat += 1) {
        audio.scheduleClick(countInStartRef.current + beat * spb, beat === 0);
      }

      if (activeSong.playbackAsset) {
        const playDurationSec = totalBeats(activeSong) * spb;
        audio.scheduleBackingTrack(
          activeSong.playbackAsset.audioUrl,
          performanceStartRef.current,
          activeSong.playbackAsset.startOffsetSec,
          playDurationSec,
          spb * 2
        );
      }

      schedulerRef.current = window.setInterval(() => {
        runScheduler(audio, recorder, activeSong);
      }, SCHEDULER_INTERVAL_MS);

      const update = () => {
        updateSnapshot(audio, activeSong);
        rafRef.current = window.requestAnimationFrame(update);
      };
      rafRef.current = window.requestAnimationFrame(update);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Audio start failed");
      setPhase("setup");
    }
  }, [audio, recorder, setPhase, stopLoops]);

  const stop = useCallback(() => {
    stopLoops();
    const activeSong = songRef.current;
    const elapsedBeats = currentElapsedBeats(activeSong);
    setPhase("ended");
    setRecording(recorder.snapshot(activeSong));
    setSnapshot(makeSnapshot("ended", activeSong, elapsedBeats, null));
  }, [recorder, setPhase, stopLoops]);

  const replay = useCallback(async () => {
    const activeRecording = recording;
    if (!activeRecording || activeRecording.noteEvents.length === 0) {
      return;
    }
    try {
      stopLoops();
      await audio.ensureReady();
      setPhase("replaying");
      setSnapshot((current) => ({ ...current, phase: "replaying" }));
      const startTime = audio.now + 0.1;
      for (const note of activeRecording.noteEvents) {
        audio.scheduleMelody(note.pitch, startTime + note.timeSec, note.durationSec, note.velocity, note.vibratoCents);
      }
      const lastNote = activeRecording.noteEvents.at(-1);
      const replayLength = lastNote ? (lastNote.timeSec + lastNote.durationSec + 0.6) * 1000 : 1000;
      replayTimeoutRef.current = window.setTimeout(() => {
        setPhase("ended");
        setSnapshot((current) => ({ ...current, phase: "ended" }));
      }, replayLength);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Replay failed");
    }
  }, [audio, recording, setPhase, stopLoops]);

  const save = useCallback(() => {
    if (recording) {
      downloadRecording(recording);
    }
  }, [recording]);

  const testLeadInstrument = useCallback(async () => {
    try {
      await audio.testLeadInstrument();
      setLastNote({ pitchName: "G4", velocity: DEFAULT_MELODY_VELOCITY, vibratoCents: 0, chordSymbol: leadInstrument.label });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Lead sound test failed");
    }
  }, [audio, leadInstrument.label]);

  useEffect(() => {
    return () => {
      stopLoops();
    };
  }, [stopLoops]);

  function resetTransportState() {
    nextBackingBeatRef.current = 0;
    scheduledMelodyKeysRef.current.clear();
    activeHeadNoteEndBeatRef.current = null;
    melodyModeRef.current = null;
    lastGestureWasMutedRef.current = true;
    lastGestureRecordRef.current = 0;
  }

  function runScheduler(engine: AudioEngine, activeRecorder: PerformanceRecorder, activeSong: Song) {
    const now = engine.now;
    const spb = secondsPerBeat(activeSong.metadata.tempo);
    const startTime = performanceStartRef.current;
    const durationBeats = totalBeats(activeSong);
    const endTime = startTime + durationBeats * spb;

    if (now >= startTime && phaseRef.current === "count-in") {
      setPhase("playing");
    }

    if (now >= endTime && phaseRef.current === "playing") {
      stopLoops();
      setPhase("ended");
      setRecording(activeRecorder.snapshot(activeSong));
      setSnapshot(makeSnapshot("ended", activeSong, durationBeats, null));
      return;
    }

    if (now < startTime || phaseRef.current !== "playing") {
      return;
    }

    scheduleMelody(engine, activeRecorder, activeSong, now, spb);
    recordGesture(activeRecorder, activeSong, now, spb);
  }

  function scheduleMelody(engine: AudioEngine, activeRecorder: PerformanceRecorder, activeSong: Song, now: number, spb: number) {
    const startTime = performanceStartRef.current;
    const durationBeats = totalBeats(activeSong);
    const currentBeat = Math.max(0, (now - startTime) / spb);
    const aheadBeat = Math.min(durationBeats, (now + SCHEDULE_AHEAD_SEC - startTime) / spb);
    const activeGesture = gestureRef.current ?? DEFAULT_GESTURE;

    if (isHeadMelodyChorus(activeSong, currentBeat)) {
      if (melodyModeRef.current !== "head") {
        engine.stopMelody();
        activeHeadNoteEndBeatRef.current = null;
      }
      melodyModeRef.current = "head";

      if (activeGesture.isMuted || activeGesture.fingerCount <= 0) {
        engine.stopMelody();
        activeHeadNoteEndBeatRef.current = null;
        lastGestureWasMutedRef.current = true;
        return;
      }

      const shouldTriggerImmediately = lastGestureWasMutedRef.current;
      lastGestureWasMutedRef.current = false;
      const triggers = generateTriggerBeats(currentBeat, aheadBeat, activeGesture.fingerCount);
      if (shouldTriggerImmediately) {
        triggers.unshift(currentBeat);
      }
      scheduleHeadMelody(engine, activeRecorder, activeSong, triggers, currentBeat, activeGesture, spb);
      return;
    }

    if (melodyModeRef.current === "head") {
      engine.stopMelody();
      activeHeadNoteEndBeatRef.current = null;
      setLastNote(null);
    }
    melodyModeRef.current = "free";

    if (activeGesture.isMuted || activeGesture.fingerCount <= 0) {
      engine.stopMelody();
      lastGestureWasMutedRef.current = true;
      return;
    }

    const shouldTriggerImmediately = lastGestureWasMutedRef.current;
    lastGestureWasMutedRef.current = false;
    const triggers = generateTriggerBeats(currentBeat, aheadBeat, activeGesture.fingerCount);
    if (shouldTriggerImmediately) {
      triggers.unshift(currentBeat);
    }

    for (const triggerBeat of triggers) {
      const key = triggerBeat.toFixed(4);
      if (scheduledMelodyKeysRef.current.has(key)) {
        continue;
      }
      scheduledMelodyKeysRef.current.add(key);

      const chord = chordAtBeat(activeSong, triggerBeat);
      const pitch = pitchFromHandX(activeGesture.handX, chord.symbol);
      const durationSec = noteDurationBeats(activeGesture.fingerCount, triggerBeat) * spb;
      const time = startTime + triggerBeat * spb;
      const velocity = DEFAULT_MELODY_VELOCITY;
      const vibratoCents = vibratoFromHandY(activeGesture.handY);
      const { bar, beat } = chartPosition(activeSong, triggerBeat);
      const noteEvent: NoteEvent = {
        timeSec: triggerBeat * spb,
        bar,
        beat,
        chordSymbol: chord.symbol,
        pitch: pitch.pitch,
        pitchName: midiToNoteName(pitch.pitch),
        velocity,
        vibratoCents,
        durationSec,
        source: pitch.source
      };

      engine.scheduleMelody(noteEvent.pitch, time, noteEvent.durationSec, noteEvent.velocity, noteEvent.vibratoCents);
      activeRecorder.recordNote(noteEvent);
      setLastNote({
        pitchName: noteEvent.pitchName,
        velocity: noteEvent.velocity,
        vibratoCents: noteEvent.vibratoCents,
        chordSymbol: noteEvent.chordSymbol
      });
    }
  }

  function scheduleHeadMelody(
    engine: AudioEngine,
    activeRecorder: PerformanceRecorder,
    activeSong: Song,
    triggers: number[],
    currentBeat: number,
    activeGesture: GestureState,
    spb: number
  ) {
    if (activeHeadNoteEndBeatRef.current !== null && currentBeat >= activeHeadNoteEndBeatRef.current - 0.015) {
      engine.stopMelody();
      activeHeadNoteEndBeatRef.current = null;
    }

    const startTime = performanceStartRef.current;

    for (const triggerBeat of triggers) {
      const key = `head-${triggerBeat.toFixed(4)}`;
      if (scheduledMelodyKeysRef.current.has(key)) {
        continue;
      }

      const event = headMelodyEventAtBeat(activeSong, triggerBeat);
      if (!event) {
        continue;
      }
      scheduledMelodyKeysRef.current.add(key);

      const remainingMelodyBeats = Math.max(0.1, event.endBeat - triggerBeat);
      const durationBeats = Math.min(remainingMelodyBeats, noteDurationBeats(activeGesture.fingerCount, triggerBeat));
      const chord = chordAtBeat(activeSong, triggerBeat);
      const durationSec = durationBeats * spb;
      const time = startTime + triggerBeat * spb;
      const { bar, beat } = chartPosition(activeSong, triggerBeat);
      const noteEvent: NoteEvent = {
        timeSec: triggerBeat * spb,
        bar,
        beat,
        chordSymbol: chord.symbol,
        pitch: event.pitch,
        pitchName: event.pitchName,
        velocity: event.velocity,
        vibratoCents: 0,
        durationSec,
        source: "head-melody"
      };

      activeHeadNoteEndBeatRef.current = Math.max(activeHeadNoteEndBeatRef.current ?? 0, triggerBeat + durationBeats);
      engine.scheduleMelody(noteEvent.pitch, time, noteEvent.durationSec, noteEvent.velocity, noteEvent.vibratoCents, { retriggerSamePitch: true });
      activeRecorder.recordNote(noteEvent);
      setLastNote({
        pitchName: noteEvent.pitchName,
        velocity: noteEvent.velocity,
        vibratoCents: noteEvent.vibratoCents,
        chordSymbol: noteEvent.chordSymbol
      });
    }
  }

  function recordGesture(activeRecorder: PerformanceRecorder, activeSong: Song, now: number, spb: number) {
    if (now - lastGestureRecordRef.current < GESTURE_RECORD_INTERVAL_SEC) {
      return;
    }
    lastGestureRecordRef.current = now;
    const elapsedBeats = Math.max(0, (now - performanceStartRef.current) / spb);
    if (elapsedBeats > totalBeats(activeSong)) {
      return;
    }

    const activeGesture = gestureRef.current ?? DEFAULT_GESTURE;
    const { bar, beat } = chartPosition(activeSong, elapsedBeats);
    const event: GestureEvent = {
      timeSec: elapsedBeats * spb,
      bar,
      beat,
      fingerCount: activeGesture.fingerCount,
      handX: activeGesture.handX,
      handY: activeGesture.handY,
      confidence: activeGesture.confidence,
      isMuted: activeGesture.isMuted
    };
    activeRecorder.recordGesture(event);
  }

  function updateSnapshot(engine: AudioEngine, activeSong: Song) {
    const spb = secondsPerBeat(activeSong.metadata.tempo);
    const now = engine.now;
    const startTime = performanceStartRef.current;
    const durationBeats = totalBeats(activeSong);

    if (phaseRef.current === "count-in") {
      const remaining = Math.max(1, Math.ceil((startTime - now) / spb));
      setSnapshot(makeSnapshot("count-in", activeSong, 0, remaining));
      return;
    }

    if (phaseRef.current === "playing") {
      const elapsedBeats = Math.min(durationBeats, Math.max(0, (now - startTime) / spb));
      setSnapshot(makeSnapshot("playing", activeSong, elapsedBeats, null));
      return;
    }

    setSnapshot((current) => ({ ...current, phase: phaseRef.current }));
  }

  function currentElapsedBeats(activeSong: Song): number {
    if (phaseRef.current === "count-in") {
      return 0;
    }
    const spb = secondsPerBeat(activeSong.metadata.tempo);
    const elapsed = (audio.now - performanceStartRef.current) / spb;
    return Math.min(totalBeats(activeSong), Math.max(0, elapsed));
  }

  return {
    snapshot,
    recording,
    error,
    start,
    stop,
    replay,
    save,
    testLeadInstrument,
    lastNote,
    canReplay: Boolean(recording?.noteEvents.length),
    canSave: Boolean(recording)
  };
}

function vibratoFromHandY(handY: number): number {
  return Math.round(MAX_VIBRATO_CENTS * (1 - clamp(handY, 0, 1)));
}

function makeSnapshot(phase: AppPhase, song: Song, elapsedBeats: number, countInNumber: number | null): TransportSnapshot {
  const durationBeats = totalBeats(song);
  const safeElapsed = Math.min(durationBeats, Math.max(0, elapsedBeats));
  const chord = chordAtBeat(song, safeElapsed);
  const { bar, beat, chorus } = chartPosition(song, safeElapsed);

  return {
    phase,
    elapsedBeats: safeElapsed,
    bar,
    beat,
    chorus,
    chordSymbol: chord.symbol,
    countInNumber,
    progress: durationBeats === 0 ? 0 : safeElapsed / durationBeats
  };
}

function chartPosition(song: Song, elapsedBeats: number): { bar: number; beat: number; chorus: number } {
  const safeElapsed = Math.max(0, elapsedBeats);
  const chartDuration = Math.max(1, chartBeats(song));
  const wrapped = safeElapsed % chartDuration;
  return {
    bar: Math.floor(wrapped / 4) + 1,
    beat: Number(((wrapped % 4) + 1).toFixed(3)),
    chorus: Math.floor(safeElapsed / chartDuration) + 1
  };
}
