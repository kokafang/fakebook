import { instrument, type Player } from "soundfont-player";
import { parseChordSymbol, safeNotePool } from "./harmony";
import { midiToFrequency, noteNameToMidi, rootPitchClass } from "./music";
import type { LeadInstrumentId } from "../types";

type StoppableVoice = {
  stop: (when?: number) => void;
  setVibrato?: (cents: number, when?: number) => void;
};

type SampledVoice = StoppableVoice & {
  source?: AudioBufferSourceNode;
};

interface MelodyScheduleOptions {
  retriggerSamePitch?: boolean;
}

const LEAD_INSTRUMENT_GAIN: Partial<Record<LeadInstrumentId, number>> = {
  vibraphone: 1.65,
  pad_1_new_age: 1.55
};

const BACKING_GAIN_LEVEL = 0.57;

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private backingGain: GainNode | null = null;
  private melodyGain: GainNode | null = null;
  private backingBuffers = new Map<string, AudioBuffer>();
  private activeBacking: AudioBufferSourceNode | null = null;
  private leadInstrument: LeadInstrumentId = "flute";
  private leadPlayers = new Map<LeadInstrumentId, Player>();
  private leadLoading = new Map<LeadInstrumentId, Promise<Player>>();
  private activeLeadVoice: StoppableVoice | null = null;
  private activeLeadPitch: number | null = null;
  private activeLeadInstrument: LeadInstrumentId | null = null;
  private activeFallbackVoice: StoppableVoice | null = null;
  private activeFallbackPitch: number | null = null;

  async ensureReady(): Promise<void> {
    if (!this.context) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      this.context = new AudioContextCtor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.74;
      this.master.connect(this.context.destination);
      this.melodyGain = this.context.createGain();
      this.melodyGain.gain.value = 0.8;
      this.melodyGain.connect(this.master);
      this.backingGain = this.context.createGain();
      this.backingGain.gain.value = BACKING_GAIN_LEVEL;
      this.backingGain.connect(this.context.destination);
    }

    if (this.context.state !== "running") {
      await this.context.resume();
    }
  }

  get now(): number {
    return this.context?.currentTime ?? 0;
  }

  setLeadInstrument(instrumentId: LeadInstrumentId, options: { stopActiveVoice?: boolean } = {}): void {
    if (this.leadInstrument === instrumentId) {
      return;
    }
    if (options.stopActiveVoice ?? true) {
      this.stopMelody();
    }
    this.leadInstrument = instrumentId;
  }

  async loadLeadInstrument(instrumentId = this.leadInstrument): Promise<boolean> {
    await this.ensureReady();
    if (this.leadPlayers.has(instrumentId)) {
      return true;
    }

    if (!this.leadLoading.has(instrumentId)) {
      const context = this.requireContext();
      this.leadLoading.set(instrumentId, instrument(context, instrumentId, {
        soundfont: "FluidR3_GM",
        format: "mp3",
        destination: this.requireMelodyGain(),
        gain: 1,
        attack: 0.012,
        decay: 0.08,
        sustain: 1,
        release: 0.42,
        loop: true
      }));
    }

    try {
      const player = await this.leadLoading.get(instrumentId);
      if (!player) {
        return false;
      }
      this.leadPlayers.set(instrumentId, player);
      return true;
    } catch (caught) {
      console.warn(`GM ${instrumentId} sample failed to load; using fallback synth.`, caught);
      this.leadLoading.delete(instrumentId);
      this.leadPlayers.delete(instrumentId);
      return false;
    }
  }

  async testLeadInstrument(): Promise<void> {
    await this.ensureReady();
    await this.loadLeadInstrument();
    this.stopMelody();
    this.scheduleMelody(67, this.now + 0.04, 1.4, 105, 0);
  }

  scheduleClick(time: number, accent = false): void {
    const context = this.requireContext();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(accent ? 1320 : 880, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.35 : 0.2, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    osc.connect(gain).connect(this.requireMaster());
    osc.start(time);
    osc.stop(time + 0.09);
  }

  scheduleMelody(pitch: number, time: number, _durationSec: number, velocity: number, vibratoCents = 0, options: MelodyScheduleOptions = {}): void {
    const velocityGain = normalizeVelocity(velocity);
    const leadPlayer = this.leadPlayers.get(this.leadInstrument);
    if (leadPlayer) {
      this.scheduleSampledMelody(leadPlayer, pitch, time, velocityGain, vibratoCents, options);
      return;
    }

    this.scheduleFallbackMelody(pitch, time, velocityGain, vibratoCents, options);
  }

  stopMelody(): void {
    const context = this.context;
    if (!context) {
      return;
    }
    const stopTime = context.currentTime;
    if (this.activeLeadVoice) {
      try {
        this.activeLeadVoice.stop(stopTime);
      } catch {
        // The sampled voice may already have stopped.
      }
      this.activeLeadVoice = null;
      this.activeLeadPitch = null;
      this.activeLeadInstrument = null;
    }

    if (this.activeFallbackVoice) {
      try {
        this.activeFallbackVoice.stop(stopTime);
      } catch {
        // The fallback synth voice may already have been released.
      }
      this.activeFallbackVoice = null;
      this.activeFallbackPitch = null;
    }
  }

  async loadBackingTrack(url: string): Promise<AudioBuffer> {
    await this.ensureReady();
    const existing = this.backingBuffers.get(url);
    if (existing) {
      return existing;
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Unable to load backing track: ${url}`);
    }
    const data = await response.arrayBuffer();
    const buffer = await this.requireContext().decodeAudioData(data);
    this.backingBuffers.set(url, buffer);
    return buffer;
  }

  scheduleBackingTrack(url: string, time: number, offsetSec: number, durationSec?: number, fadeDurationSec = 0): void {
    const context = this.requireContext();
    const buffer = this.backingBuffers.get(url);
    if (!buffer) {
      throw new Error(`Backing track is not loaded: ${url}`);
    }

    this.stopBackingTrack();
    const source = context.createBufferSource();
    const backingGain = this.requireBackingGain();
    const playDurationSec = durationSec === undefined ? undefined : Math.max(0, durationSec);
    const fadeSec = playDurationSec === undefined ? 0 : Math.min(playDurationSec, Math.max(0, fadeDurationSec));
    source.buffer = buffer;
    source.connect(backingGain);
    backingGain.gain.cancelScheduledValues(time);
    backingGain.gain.setValueAtTime(BACKING_GAIN_LEVEL, time);
    if (playDurationSec !== undefined && fadeSec > 0) {
      const fadeStart = time + Math.max(0, playDurationSec - fadeSec);
      const fadeEnd = time + playDurationSec;
      backingGain.gain.setValueAtTime(BACKING_GAIN_LEVEL, fadeStart);
      backingGain.gain.linearRampToValueAtTime(0.0001, fadeEnd);
    }
    if (playDurationSec === undefined) {
      source.start(time, Math.max(0, offsetSec));
    } else {
      source.start(time, Math.max(0, offsetSec), playDurationSec);
    }
    this.activeBacking = source;
    source.onended = () => {
      if (this.activeBacking === source) {
        this.activeBacking = null;
      }
    };
  }

  stopBackingTrack(): void {
    if (!this.activeBacking) {
      return;
    }
    try {
      this.activeBacking.stop();
    } catch {
      // The source may already have ended; clearing the reference is enough.
    }
    this.activeBacking.disconnect();
    this.activeBacking = null;
    if (this.context && this.backingGain) {
      const now = this.context.currentTime;
      this.backingGain.gain.cancelScheduledValues(now);
      this.backingGain.gain.setTargetAtTime(BACKING_GAIN_LEVEL, now, 0.01);
    }
  }

  private scheduleSampledMelody(
    player: Player,
    pitch: number,
    time: number,
    velocityGain: number,
    vibratoCents: number,
    options: MelodyScheduleOptions
  ): void {
    const context = this.requireContext();
    const startTime = Math.max(context.currentTime, time);
    this.setMelodyGain(startTime, velocityGain);

    if (!options.retriggerSamePitch && this.activeLeadPitch === pitch && this.activeLeadVoice && this.activeLeadInstrument === this.leadInstrument) {
      this.activeLeadVoice.setVibrato?.(vibratoCents, startTime);
      return;
    }

    if (this.activeLeadVoice) {
      try {
        this.activeLeadVoice.stop(startTime + 0.035);
      } catch {
        // A previously scheduled sampled voice can already be released.
      }
      this.activeLeadVoice = null;
      this.activeLeadPitch = null;
      this.activeLeadInstrument = null;
    }

    if (this.activeFallbackVoice) {
      try {
        this.activeFallbackVoice.stop(startTime + 0.035);
      } catch {
        // A fallback voice can already be released.
      }
      this.activeFallbackVoice = null;
      this.activeFallbackPitch = null;
    }

    const node = player.play(pitch as never, startTime, {
      gain: 1,
      attack: 0.01,
      decay: 0.05,
      sustain: 1,
      release: 0.5,
      duration: 16,
      loop: true
    }) as unknown as SampledVoice | undefined;

    if (!node) {
      this.scheduleFallbackMelody(pitch, startTime, velocityGain, vibratoCents, options);
      return;
    }

    this.activeLeadVoice = this.createSampledVoiceWithVibrato(node, startTime, vibratoCents);
    this.activeLeadPitch = pitch;
    this.activeLeadInstrument = this.leadInstrument;
  }

  private scheduleFallbackMelody(
    pitch: number,
    time: number,
    velocityGain: number,
    vibratoCents: number,
    options: MelodyScheduleOptions
  ): void {
    const context = this.requireContext();
    const startTime = Math.max(context.currentTime, time);
    this.setMelodyGain(startTime, velocityGain);

    if (this.activeLeadVoice) {
      try {
        this.activeLeadVoice.stop(startTime + 0.03);
      } catch {
        // A sampled voice can already be released when falling back.
      }
      this.activeLeadVoice = null;
      this.activeLeadPitch = null;
      this.activeLeadInstrument = null;
    }

    if (!options.retriggerSamePitch && this.activeFallbackPitch === pitch && this.activeFallbackVoice) {
      this.activeFallbackVoice.setVibrato?.(vibratoCents, startTime);
      return;
    }

    if (this.activeFallbackVoice) {
      try {
        this.activeFallbackVoice.stop(startTime + 0.03);
      } catch {
        // A previously scheduled fallback voice can already be released.
      }
      this.activeFallbackVoice = null;
      this.activeFallbackPitch = null;
    }

    this.activeFallbackVoice = this.createSustainedFallbackVoice(pitch, startTime, vibratoCents);
    this.activeFallbackPitch = pitch;
  }

  private createSampledVoiceWithVibrato(sampledVoice: SampledVoice, time: number, vibratoCents: number): StoppableVoice {
    const context = this.requireContext();
    const source = sampledVoice.source;
    if (!source) {
      return sampledVoice;
    }

    const vibratoOsc = context.createOscillator();
    const vibratoGain = context.createGain();
    let stopped = false;

    vibratoOsc.type = "sine";
    vibratoOsc.frequency.setValueAtTime(5.6, time);
    vibratoGain.gain.setValueAtTime(playbackRateDepthForCents(vibratoCents), time);
    vibratoOsc.connect(vibratoGain).connect(source.playbackRate);
    vibratoOsc.start(time);

    return {
      stop: (when?: number) => {
        if (stopped) {
          return;
        }
        stopped = true;
        const releaseStart = Math.max(context.currentTime, when ?? context.currentTime);
        const stopAt = releaseStart + 0.7;
        try {
          vibratoGain.gain.cancelScheduledValues(releaseStart);
          vibratoGain.gain.setTargetAtTime(0.0001, releaseStart, 0.08);
          sampledVoice.stop(releaseStart);
          vibratoOsc.stop(stopAt);
        } catch {
          // The sampled voice or LFO may already have been released.
        }
      },
      setVibrato: (cents: number, when?: number) => {
        const changeTime = Math.max(context.currentTime, when ?? context.currentTime);
        vibratoGain.gain.cancelScheduledValues(changeTime);
        vibratoGain.gain.setTargetAtTime(playbackRateDepthForCents(cents), changeTime, 0.055);
      }
    };
  }

  private createSustainedFallbackVoice(pitch: number, time: number, vibratoCents: number): StoppableVoice {
    const context = this.requireContext();
    const output = this.requireMelodyGain();
    const leadOsc = context.createOscillator();
    const edgeOsc = context.createOscillator();
    const subOsc = context.createOscillator();
    const vibratoOsc = context.createOscillator();
    const vibratoGain = context.createGain();
    const breath = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const formant = context.createBiquadFilter();
    const breathFilter = context.createBiquadFilter();
    const leadGain = context.createGain();
    const subGain = context.createGain();
    const breathGain = context.createGain();
    const noiseDurationSec = 20;
    const noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * noiseDurationSec), context.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    let stopped = false;

    for (let index = 0; index < noiseData.length; index += 1) {
      noiseData[index] = Math.random() * 2 - 1;
    }

    leadOsc.type = "sawtooth";
    edgeOsc.type = "square";
    subOsc.type = "triangle";
    breath.buffer = noiseBuffer;
    breath.loop = true;
    leadOsc.frequency.setValueAtTime(midiToFrequency(pitch), time);
    edgeOsc.frequency.setValueAtTime(midiToFrequency(pitch), time);
    edgeOsc.detune.setValueAtTime(4, time);
    subOsc.frequency.setValueAtTime(midiToFrequency(pitch - 12), time);
    vibratoOsc.type = "sine";
    vibratoOsc.frequency.setValueAtTime(5.6, time);
    vibratoGain.gain.setValueAtTime(clampVibratoCents(vibratoCents), time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, time);
    filter.frequency.setTargetAtTime(2100, time + 0.18, 0.28);
    filter.Q.setValueAtTime(1.6, time);

    formant.type = "bandpass";
    formant.frequency.setValueAtTime(1150, time);
    formant.Q.setValueAtTime(4.5, time);

    breathFilter.type = "bandpass";
    breathFilter.frequency.setValueAtTime(2400, time);
    breathFilter.Q.setValueAtTime(1.2, time);

    leadGain.gain.setValueAtTime(0.0001, time);
    leadGain.gain.exponentialRampToValueAtTime(0.46, time + 0.055);
    leadGain.gain.setTargetAtTime(0.34, time + 0.14, 0.18);

    subGain.gain.setValueAtTime(0.0001, time);
    subGain.gain.exponentialRampToValueAtTime(0.055, time + 0.08);
    subGain.gain.setTargetAtTime(0.032, time + 0.22, 0.2);

    breathGain.gain.setValueAtTime(0.0001, time);
    breathGain.gain.exponentialRampToValueAtTime(0.035, time + 0.04);
    breathGain.gain.setTargetAtTime(0.016, time + 0.18, 0.24);

    leadOsc.connect(filter);
    edgeOsc.connect(filter);
    vibratoOsc.connect(vibratoGain);
    vibratoGain.connect(leadOsc.detune);
    vibratoGain.connect(edgeOsc.detune);
    vibratoGain.connect(subOsc.detune);
    filter.connect(formant).connect(leadGain).connect(output);
    subOsc.connect(subGain).connect(output);
    breath.connect(breathFilter).connect(breathGain).connect(output);

    leadOsc.start(time);
    edgeOsc.start(time);
    subOsc.start(time);
    vibratoOsc.start(time);
    breath.start(time);

    return {
      stop: (when?: number) => {
        if (stopped) {
          return;
        }
        stopped = true;
        const releaseStart = Math.max(context.currentTime, when ?? context.currentTime);
        const stopAt = releaseStart + 0.58;
        try {
          leadGain.gain.cancelScheduledValues(releaseStart);
          leadGain.gain.setTargetAtTime(0.0001, releaseStart, 0.16);
          subGain.gain.cancelScheduledValues(releaseStart);
          subGain.gain.setTargetAtTime(0.0001, releaseStart, 0.12);
          breathGain.gain.cancelScheduledValues(releaseStart);
          breathGain.gain.setTargetAtTime(0.0001, releaseStart, 0.1);
          vibratoGain.gain.cancelScheduledValues(releaseStart);
          vibratoGain.gain.setTargetAtTime(0.0001, releaseStart, 0.08);
          leadOsc.stop(stopAt);
          edgeOsc.stop(stopAt);
          subOsc.stop(stopAt);
          vibratoOsc.stop(stopAt);
          breath.stop(stopAt);
        } catch {
          // Nodes can be stopped already if the browser has cleared a scheduled voice.
        }
      },
      setVibrato: (cents: number, when?: number) => {
        const changeTime = Math.max(context.currentTime, when ?? context.currentTime);
        vibratoGain.gain.cancelScheduledValues(changeTime);
        vibratoGain.gain.setTargetAtTime(clampVibratoCents(cents), changeTime, 0.055);
      }
    };
  }

  scheduleBass(chordSymbol: string, time: number, durationSec: number, beatInBar: number): void {
    const context = this.requireContext();
    const rootMidi = rootToMidi(chordSymbol, beatInBar === 1 ? 2 : 3);
    const pitch = beatInBar === 3 ? rootMidi + 7 : rootMidi;
    const osc = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();

    osc.type = "sine";
    osc.frequency.setValueAtTime(midiToFrequency(pitch), time);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.22, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec * 0.86);

    osc.connect(filter).connect(gain).connect(this.requireMaster());
    osc.start(time);
    osc.stop(time + durationSec);
  }

  scheduleChord(chordSymbol: string, time: number, durationSec: number): void {
    const context = this.requireContext();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    const pitches = safeNotePool(chordSymbol, noteNameToMidi("C4"), noteNameToMidi("A5")).slice(0, 4);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.09, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);
    filter.connect(gain).connect(this.requireMaster());

    for (const pitch of pitches) {
      const osc = context.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(midiToFrequency(pitch), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + durationSec + 0.03);
    }
  }

  scheduleKick(time: number): void {
    const context = this.requireContext();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.11);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.28, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    osc.connect(gain).connect(this.requireMaster());
    osc.start(time);
    osc.stop(time + 0.16);
  }

  scheduleHat(time: number): void {
    const context = this.requireContext();
    const bufferSize = context.sampleRate * 0.05;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < bufferSize; index += 1) {
      channel[index] = Math.random() * 2 - 1;
    }

    const source = context.createBufferSource();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    source.buffer = buffer;
    filter.type = "highpass";
    filter.frequency.setValueAtTime(5200, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.08, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    source.connect(filter).connect(gain).connect(this.requireMaster());
    source.start(time);
  }

  private requireContext(): AudioContext {
    if (!this.context) {
      throw new Error("Audio engine is not ready");
    }
    return this.context;
  }

  private requireMaster(): GainNode {
    if (!this.master) {
      throw new Error("Audio engine has no master output");
    }
    return this.master;
  }

  private requireBackingGain(): GainNode {
    if (!this.backingGain) {
      throw new Error("Audio engine has no backing output");
    }
    return this.backingGain;
  }

  private requireMelodyGain(): GainNode {
    if (!this.melodyGain) {
      throw new Error("Audio engine has no melody output");
    }
    return this.melodyGain;
  }

  private setMelodyGain(time: number, velocityGain: number): void {
    const gain = this.requireMelodyGain().gain;
    const instrumentGain = LEAD_INSTRUMENT_GAIN[this.leadInstrument] ?? 1;
    const value = (0.34 + velocityGain * 0.78) * instrumentGain;
    gain.cancelScheduledValues(time);
    gain.setTargetAtTime(value, time, 0.025);
  }
}

function normalizeVelocity(velocity: number): number {
  if (velocity > 1) {
    return Math.min(1, Math.max(0, velocity / 127));
  }
  return Math.min(1, Math.max(0, velocity));
}

function clampVibratoCents(cents: number): number {
  return Math.min(90, Math.max(0, cents));
}

function playbackRateDepthForCents(cents: number): number {
  return 2 ** (clampVibratoCents(cents) / 1200) - 1;
}

function rootToMidi(chordSymbol: string, octave: number): number {
  const { root } = parseChordSymbol(chordSymbol);
  return (octave + 1) * 12 + rootPitchClass(root);
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
