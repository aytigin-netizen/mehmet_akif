import type { AmbientMode } from "../types/documentary";

export interface AmbientGraph {
  stop: () => void;
  setVolume: (vol: number) => void;
}

/**
 * Generates a gentle, dignified procedural documentary soundscape using Web Audio API
 * (filtered Anatolian wind for Sahne 1, soft modal drone for Ney/Strings scenes).
 * Can route to any target AudioNode (speakers + MediaStreamDestination for video export).
 */
export function startAmbientSoundscape(
  ctx: AudioContext,
  target: AudioNode,
  mode: AmbientMode,
  initialVolume = 0.22
): AmbientGraph {
  if (mode === "silent") {
    return {
      stop: () => {},
      setVolume: () => {},
    };
  }

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, initialVolume),
    ctx.currentTime + 1.2
  );
  masterGain.connect(target);

  const stoppers: Array<() => void> = [];

  if (mode === "wind-horizon") {
    // Filtered pink-like wind noise + subtle low D drone
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.06;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.55;

    noiseSrc.connect(filter);
    filter.connect(windGain);
    windGain.connect(masterGain);

    noiseSrc.start();
    lfo.start();
    stoppers.push(() => {
      try {
        noiseSrc.stop();
        lfo.stop();
      } catch {
        // ignore already stopped
      }
    });
  }

  // Solemn harmonic pad (D minor / Hicaz-inspired fifths: D2, A2, F3 or E3)
  const freqs =
    mode === "strings-elegy"
      ? [73.42, 110.0, 146.83, 220.0]
      : mode === "ney-solitude"
      ? [110.0, 164.81, 220.0]
      : [73.42, 110.0];

  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? "sine" : "triangle";
    osc.frequency.value = freq;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = mode === "ney-solitude" ? 520 : 420;

    const oscGain = ctx.createGain();
    oscGain.gain.value = idx === 0 ? 0.22 : 0.09 / (idx + 1);

    osc.connect(lp);
    lp.connect(oscGain);
    oscGain.connect(masterGain);
    osc.start();
    stoppers.push(() => {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    });
  });

  return {
    setVolume: (vol: number) => {
      const clamped = Math.max(0.0001, Math.min(1, vol));
      masterGain.gain.setTargetAtTime(clamped, ctx.currentTime, 0.25);
    },
    stop: () => {
      try {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
      } catch {
        // ignore
      }
      setTimeout(() => {
        stoppers.forEach((fn) => fn());
        masterGain.disconnect();
      }, 220);
    },
  };
}
