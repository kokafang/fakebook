import { useCallback, useEffect, useRef, useState } from "react";
import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
  type NormalizedLandmark
} from "@mediapipe/tasks-vision";
import { midiToNoteName, noteNameToMidi } from "../lib/music";
import type { GestureState, TrackingStatus } from "../types";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const LOW_PITCH_MIDI = noteNameToMidi("C3");
const HIGH_PITCH_MIDI = noteNameToMidi("A6");
const TRAIL_LIFETIME_MS = 900;
const TRAIL_MAX_POINTS = 28;

interface TrailPoint {
  x: number;
  y: number;
  timestamp: number;
}

const EMPTY_GESTURE: GestureState = {
  fingerCount: 0,
  handX: 0.5,
  handY: 0.5,
  confidence: 0,
  isMuted: true,
  updatedAt: 0
};

export function useHandTracking() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trailRef = useRef<TrailPoint[]>([]);
  const lastVideoTimeRef = useRef(-1);
  const [status, setStatus] = useState<TrackingStatus>("idle");
  const [gesture, setGesture] = useState<GestureState>(EMPTY_GESTURE);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    trailRef.current = [];
    setStatus("idle");
    setGesture(EMPTY_GESTURE);
  }, []);

  const start = useCallback(async () => {
    try {
      setError(null);
      setStatus("loading");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        },
        audio: false
      });
      streamRef.current = stream;

      if (!videoRef.current) {
        throw new Error("Video element is not ready");
      }

      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "GPU"
        },
        numHands: 1,
        runningMode: "VIDEO",
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      setStatus("ready");
      tick();
    } catch (caught) {
      setStatus("error");
      setError(caught instanceof Error ? caught.message : "Unable to start camera tracking");
    }
  }, []);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !canvas || !landmarker || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      rafRef.current = window.requestAnimationFrame(tick);
      return;
    }

    syncCanvasSize(video, canvas);

    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      const result = landmarker.detectForVideo(video, performance.now());
      const nextGesture = resultToGesture(result);
      setGesture(nextGesture);
      setStatus(nextGesture.confidence > 0 ? "tracking" : "no-hand");
      drawOverlay(canvas, result, nextGesture, trailRef.current);
    }

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => stop, [stop]);

  return {
    videoRef,
    canvasRef,
    status,
    gesture,
    error,
    start,
    stop
  };
}

function resultToGesture(result: HandLandmarkerResult): GestureState {
  const landmarks = result.landmarks[0];
  if (!landmarks) {
    return { ...EMPTY_GESTURE, updatedAt: performance.now() };
  }

  const handedness = result.handedness[0]?.[0];
  const confidence = handedness?.score ?? 0.7;
  const fingerCount = countExtendedFingers(landmarks);
  const rawHandX = landmarks.reduce((sum, point) => sum + point.x, 0) / landmarks.length;
  const handY = landmarks.reduce((sum, point) => sum + point.y, 0) / landmarks.length;

  return {
    fingerCount,
    handX: 1 - rawHandX,
    handY,
    confidence,
    isMuted: confidence < 0.5 || fingerCount === 0,
    handedness: handedness?.categoryName,
    updatedAt: performance.now()
  };
}

function countExtendedFingers(landmarks: NormalizedLandmark[]): number {
  const wrist = landmarks[0];
  const fingers = [
    { tip: 8, pip: 6 },
    { tip: 12, pip: 10 },
    { tip: 16, pip: 14 },
    { tip: 20, pip: 18 }
  ];

  return fingers.reduce((count, finger) => {
    const tip = landmarks[finger.tip];
    const pip = landmarks[finger.pip];
    if (!tip || !pip || !wrist) {
      return count;
    }
    const verticalExtension = tip.y < pip.y - 0.012;
    const radialExtension = distance(tip, wrist) > distance(pip, wrist) * 1.1;
    return verticalExtension || radialExtension ? count + 1 : count;
  }, 0);
}

function distance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

function syncCanvasSize(video: HTMLVideoElement, canvas: HTMLCanvasElement): void {
  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 720;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

function drawOverlay(
  canvas: HTMLCanvasElement,
  result: HandLandmarkerResult,
  gesture: GestureState,
  trail: TrailPoint[]
): void {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawPitchGrid(context, canvas);
  updateTrail(gesture, trail);
  drawTrail(context, canvas, trail);

  const landmarks = result.landmarks[0];
  if (!landmarks) {
    return;
  }

  context.save();
  context.lineWidth = Math.max(3, canvas.width / 320);
  context.strokeStyle = "rgba(255, 244, 200, 0.9)";
  context.fillStyle = "rgba(96, 165, 250, 0.95)";

  for (const connection of HandLandmarker.HAND_CONNECTIONS) {
    const from = landmarks[connection.start];
    const to = landmarks[connection.end];
    if (!from || !to) continue;
    context.beginPath();
    context.moveTo(from.x * canvas.width, from.y * canvas.height);
    context.lineTo(to.x * canvas.width, to.y * canvas.height);
    context.stroke();
  }

  for (const point of landmarks) {
    context.beginPath();
    context.arc(point.x * canvas.width, point.y * canvas.height, Math.max(4, canvas.width / 220), 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawPitchGrid(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
  context.save();
  context.lineWidth = 1;
  for (let midi = LOW_PITCH_MIDI; midi <= HIGH_PITCH_MIDI; midi += 1) {
    const normalized = (midi - LOW_PITCH_MIDI) / (HIGH_PITCH_MIDI - LOW_PITCH_MIDI);
    const x = visualXToCanvasX(normalized, canvas);
    const isOctave = midiToNoteName(midi).startsWith("C");
    context.strokeStyle = isOctave ? "rgba(229, 231, 235, 0.34)" : "rgba(229, 231, 235, 0.16)";
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, canvas.height);
    context.stroke();
  }
  context.restore();
}

function updateTrail(gesture: GestureState, trail: TrailPoint[]): void {
  const now = performance.now();
  if (gesture.confidence >= 0.5) {
    const latest = trail.at(-1);
    const movedEnough = !latest || Math.hypot(latest.x - gesture.handX, latest.y - gesture.handY) > 0.006;
    if (movedEnough) {
      trail.push({ x: gesture.handX, y: gesture.handY, timestamp: now });
    }
  }

  const keepFrom = now - TRAIL_LIFETIME_MS;
  while (trail.length > 0 && trail[0].timestamp < keepFrom) {
    trail.shift();
  }
  if (trail.length > TRAIL_MAX_POINTS) {
    trail.splice(0, trail.length - TRAIL_MAX_POINTS);
  }
}

function drawTrail(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, trail: TrailPoint[]): void {
  if (trail.length < 2) {
    return;
  }

  const now = performance.now();
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  for (let index = 1; index < trail.length; index += 1) {
    const previous = trail[index - 1];
    const current = trail[index];
    const age = now - current.timestamp;
    const alpha = Math.max(0, 1 - age / TRAIL_LIFETIME_MS);
    context.strokeStyle = `rgba(255, 226, 154, ${0.12 + alpha * 0.58})`;
    context.lineWidth = Math.max(4, canvas.width / 180) * (0.45 + alpha * 0.55);
    context.beginPath();
    context.moveTo(visualXToCanvasX(previous.x, canvas), previous.y * canvas.height);
    context.lineTo(visualXToCanvasX(current.x, canvas), current.y * canvas.height);
    context.stroke();
  }
  context.restore();
}

function visualXToCanvasX(visualX: number, canvas: HTMLCanvasElement): number {
  return (1 - Math.min(1, Math.max(0, visualX))) * canvas.width;
}
