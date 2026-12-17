"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Aircraft } from "@/lib/data/world-flight";
import type { WorldTheme } from "@/lib/data/world-themes";

const SOUND = {
  light: { root: 329.63, wave: "sine", ambience: 740, volume: 0.016 },
  spring: { root: 392, wave: "sine", ambience: 1850, volume: 0.015 },
  summer: { root: 293.66, wave: "sine", ambience: 450, volume: 0.028 },
  autumn: { root: 261.63, wave: "triangle", ambience: 960, volume: 0.022 },
  winter: { root: 349.23, wave: "sine", ambience: 1270, volume: 0.018 },
  christmas: { root: 392, wave: "triangle", ambience: 740, volume: 0.015 },
  night: { root: 220, wave: "triangle", ambience: 285, volume: 0.034 },
} as const;

const NOTES = {
  theme: [0, 5, 9],
  assemble: [-12, -5, 0, 7],
  camera: [0, 7],
  game: [7],
  enter: [-7, 0, 12],
  drop: [0, -12, -19],
  discovery: [0, 4, 7, 12],
  checkpoint: [0, 7],
  dock: [-12, -5, 0],
} as const;

const SCORE = [
  { bass: 0, chord: [0, 3, 7, 14], melody: [15, 19, 14, 12] },
  { bass: -4, chord: [-4, 0, 3, 7], melody: [15, 12, 7, 12] },
  { bass: -9, chord: [-9, -5, 0, 7], melody: [12, 15, 19, 17] },
  { bass: -2, chord: [-2, 2, 5, 9], melody: [14, 17, 21, 12] },
] as const;

type WorldCue = keyof typeof NOTES;
type SoundEngine = {
  context: AudioContext;
  master: GainNode;
  ambience: GainNode;
  filter: BiquadFilterNode;
  music: GainNode;
  motor: OscillatorNode;
  motorGain: GainNode;
  rotor: OscillatorNode;
  pulses: GainNode;
};

function playNote(
  context: AudioContext,
  bus: AudioNode,
  pitch: number,
  wave: OscillatorType,
  start: number,
  duration: number,
  peak: number,
  attack: number,
  endPitch = pitch,
) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  const end = start + duration;
  osc.type = wave;
  osc.frequency.setValueAtTime(pitch, start);
  if (endPitch !== pitch)
    osc.frequency.exponentialRampToValueAtTime(endPitch, end);
  gain.gain.setValueAtTime(0.0005, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0005, end);
  osc.connect(gain).connect(bus);
  osc.start(start);
  osc.stop(end + 0.03);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

function makeSoundEngine(): SoundEngine {
  const context = new AudioContext();
  const master = context.createGain();
  const ambience = context.createGain();
  const music = context.createGain();
  const motorGain = context.createGain();
  const motor = context.createOscillator();
  const filter = context.createBiquadFilter();
  const noise = context.createBufferSource();
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 3,
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  let value = 0;
  for (let sample = 0; sample < samples.length; sample++) {
    value = value * 0.92 + (Math.random() * 2 - 1) * 0.08;
    samples[sample] = value;
  }
  for (let sample = 0; sample < 128; sample++) {
    const edge = sample / 128;
    samples[sample] *= edge;
    samples[samples.length - sample - 1] *= edge;
  }
  filter.type = "bandpass";
  filter.Q.value = 0.72;
  master.gain.value = 0;
  ambience.gain.value = 0;
  music.gain.value = 0;
  motorGain.gain.value = 0;
  motor.type = "triangle";
  motor.frequency.value = 38;
  music.connect(master);
  motor.connect(motorGain).connect(master);
  motor.start();
  // Amplitude modulation adds a blade beat only while the helicopter is powered.
  const rotor = context.createOscillator();
  const pulses = context.createGain();
  pulses.gain.value = 0;
  rotor.connect(pulses).connect(motorGain.gain);
  rotor.start();
  noise.buffer = buffer;
  noise.loop = true;
  noise
    .connect(filter)
    .connect(ambience)
    .connect(master)
    .connect(context.destination);
  noise.start();
  return {
    context,
    master,
    ambience,
    filter,
    music,
    motor,
    motorGain,
    rotor,
    pulses,
  };
}

export function useWorldAudio(theme: WorldTheme["id"]) {
  const engine = useRef<SoundEngine | null>(null);
  const audioOn = useRef(false);
  const [soundOn, setSoundOn] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  const cue = useCallback(
    (event: WorldCue, activeTheme = theme) => {
      const audio = engine.current;
      if (!audioOn.current || !audio || document.hidden) return;
      const { context, master } = audio;
      const tone = SOUND[activeTheme];
      for (const [index, interval] of NOTES[event].entries()) {
        const drop = event === "drop";
        const pitch = tone.root * 2 ** (interval / 12);
        playNote(
          context,
          master,
          pitch,
          tone.wave,
          context.currentTime + index * (drop ? 0.042 : 0.082),
          drop ? 0.46 : activeTheme === "christmas" ? 0.42 : 0.32,
          index === 0 ? 0.13 : 0.082,
          0.028,
          drop ? pitch * 0.48 : pitch,
        );
      }
    },
    [theme],
  );

  const updateMotor = useCallback((speed: number, aircraft?: Aircraft) => {
    const audio = engine.current;
    if (!audio) return;
    const travel = Math.min(Math.abs(speed) / (aircraft ? 30 : 8.2), 1);
    const now = audio.context.currentTime;
    const rotor = aircraft === "helicopter";
    const audible = audioOn.current && !document.hidden;
    audio.rotor.frequency.setTargetAtTime(9 + 4 * travel, now, 0.2);
    audio.pulses.gain.setTargetAtTime(audible && rotor ? 0.024 : 0, now, 0.11);
    audio.motor.frequency.setTargetAtTime(
      aircraft === "jet"
        ? 85 + 72 * travel
        : rotor
          ? 46 + 23 * travel
          : 38 + 56 * travel,
      now,
      aircraft ? 0.2 : 0.075,
    );
    const gain = rotor
      ? 0.035
      : aircraft
        ? 0.017 + travel * 0.012
        : travel * 0.044;
    audio.motorGain.gain.setTargetAtTime(audible ? gain : 0, now, 0.11);
  }, []);

  const toggleSound = useCallback(async () => {
    if (audioOn.current && engine.current) {
      audioOn.current = false;
      updateMotor(0);
      setSoundOn(false);
      engine.current.master.gain.setTargetAtTime(
        0,
        engine.current.context.currentTime,
        0.09,
      );
      return;
    }
    try {
      const audio = engine.current ?? makeSoundEngine();
      engine.current = audio;
      await audio.context.resume();
      audioOn.current = true;
      audio.master.gain.setTargetAtTime(0.3, audio.context.currentTime, 0.06);
      setSoundOn(true);
      cue("theme");
    } catch {
      setUnavailable(true);
    }
  }, [cue, updateMotor]);

  useEffect(() => {
    const audio = engine.current;
    if (!soundOn || !audio) return;
    const tone = SOUND[theme];
    const { context, music } = audio;
    const beatLength =
      theme === "night" ? 0.49 : theme === "winter" ? 0.68 : 0.59;
    let nextBeat = 0;
    let beat = 0;
    const pitch = (note: number) => tone.root * 2 ** (note / 12);
    const schedule = () => {
      if (document.hidden) return;
      const now = context.currentTime;
      if (nextBeat < now) nextBeat = now + 0.07;
      while (nextBeat < now + 0.23) {
        const bar = SCORE[Math.floor(beat / 8) % SCORE.length];
        const slot = beat % 8;
        if (slot === 0) {
          playNote(
            context,
            music,
            pitch(bar.bass - 24),
            "sine",
            nextBeat,
            beatLength * 5.9,
            0.115,
            0.14,
          );
          for (const [voice, note] of bar.chord.entries()) {
            playNote(
              context,
              music,
              pitch(note - 12),
              "sine",
              nextBeat + voice * 0.05,
              beatLength * 7,
              0.045,
              0.34,
            );
          }
        }
        if (slot % 2 === 0)
          playNote(
            context,
            music,
            pitch(bar.melody[slot / 2]),
            tone.wave,
            nextBeat + beatLength * 0.2,
            beatLength * 1.58,
            0.15,
            0.045,
          );
        if (slot === 3 || slot === 7)
          playNote(
            context,
            music,
            pitch(bar.chord[2] - 12),
            "triangle",
            nextBeat,
            beatLength * 0.79,
            0.05,
            0.035,
          );
        nextBeat += beatLength;
        beat++;
      }
    };
    const update = () => {
      audio.filter.frequency.setTargetAtTime(
        tone.ambience,
        audio.context.currentTime,
        0.35,
      );
      audio.ambience.gain.setTargetAtTime(
        !document.hidden ? tone.volume : 0,
        audio.context.currentTime,
        0.24,
      );
      music.gain.setTargetAtTime(
        !document.hidden ? 0.42 : 0,
        context.currentTime,
        0.28,
      );
      if (document.hidden) updateMotor(0);
      else schedule();
    };
    const timer = window.setInterval(schedule, 120);
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      audio.ambience.gain.setTargetAtTime(0, audio.context.currentTime, 0.1);
      music.gain.setTargetAtTime(0, context.currentTime, 0.1);
    };
  }, [soundOn, theme, updateMotor]);

  useEffect(
    () => () => {
      audioOn.current = false;
      const audio = engine.current;
      engine.current = null;
      if (audio) void audio.context.close().catch(() => undefined);
    },
    [],
  );

  return { cue, soundOn, toggleSound, unavailable, updateMotor };
}
