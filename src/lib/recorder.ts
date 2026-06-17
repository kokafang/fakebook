import type { GestureEvent, NoteEvent, PerformanceRecording, Song } from "../types";

export class PerformanceRecorder {
  private gestureEvents: GestureEvent[] = [];
  private noteEvents: NoteEvent[] = [];
  private startedAt = new Date().toISOString();

  reset(): void {
    this.gestureEvents = [];
    this.noteEvents = [];
    this.startedAt = new Date().toISOString();
  }

  recordGesture(event: GestureEvent): void {
    this.gestureEvents.push(event);
  }

  recordNote(event: NoteEvent): void {
    this.noteEvents.push(event);
  }

  snapshot(song: Song): PerformanceRecording {
    return {
      version: 1,
      songId: song.metadata.id,
      startedAt: this.startedAt,
      settings: {
        mode: "safe",
        range: ["C3", "A6"],
        quantization: "transport-grid"
      },
      gestureEvents: [...this.gestureEvents],
      noteEvents: [...this.noteEvents]
    };
  }
}

export function downloadRecording(recording: PerformanceRecording): void {
  const blob = new Blob([JSON.stringify(recording, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${recording.songId}-${recording.startedAt.replace(/[:.]/g, "-")}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
