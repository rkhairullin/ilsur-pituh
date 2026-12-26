import { attacks } from "./arsenal.js";
// Start/end frequency, duration, waveform and optional echo spacing.
type Cue = [number, number, number, OscillatorType, number?];
export const sounds: Record<string, Cue> = {
  hand: [790, 165, 0.24, "triangle"],
  penis: [380, 100, 0.32, "triangle", 0.09],
  dildo: [210, 490, 0.42, "sawtooth", 0.064],
  poop: [118, 51, 0.48, "sawtooth"],
  pee: [920, 330, 0.27, "triangle"],
  fist: [410, 71, 0.34, "triangle", 0.038],
  slipper: [580, 95, 0.09, "sawtooth"],
  pan: [920, 870, 0.42, "triangle", 0.032],
  bat: [370, 64, 0.23, "square"],
  egg: [680, 120, 0.13, "sine", 0.054],
  melon: [320, 52, 0.25, "triangle", 0.08],
  pistol: [1800, 82, 0.095, "square"],
  grenade: [1500, 1450, 0.08, "triangle", 0.12],
  blast: [116, 21, 0.54, "sawtooth", 0.04],
  bolt: [2100, 70, 0.17, "sawtooth", 0.035],
  ice: [1350, 2800, 0.32, "sine", 0.07],
  gravity: [90, 420, 0.26, "triangle"],
  spring: [110, 850, 0.34, "sine"],
  storm: [120, 245, 0.32, "sawtooth"],
  disco: [190, 55, 0.21, "sine", 0.22],
  aubergine: [260, 940, 0.22, "square"],
  prism: [760, 2400, 0.12, "triangle"],
  kiss: [400, 1250, 0.14, "sine", 0.11],
  unicorn: [560, 1920, 0.46, "triangle", 0.08],
  party: [140, 50, 0.32, "triangle", 0.16],
  nails: [2400, 1350, 0.06, "square", 0.09],
  heels: [1100, 260, 0.1, "triangle", 0.17],
  peach: [210, 41, 0.36, "sine", 0.06],
  vortex: [220, 1050, 0.43, "sawtooth", 0.13],
  muscle: [96, 32, 0.26, "square"],
  oil: [850, 180, 0.39, "sine"],
  dream: [420, 720, 0.58, "sine", 0.15],
  glam: [980, 1560, 0.35, "triangle", 0.095],
  bananas: [940, 140, 0.22, "triangle", 0.12],
  spa: [310, 900, 0.18, "sine", 0.15],
  match: [800, 810, 0.17, "sine", 0.16],
  ring: [1580, 1570, 0.67, "sine"],
  pole: [620, 160, 0.44, "triangle"],
  mic: [240, 480, 0.31, "square", 0.1],
  wand: [670, 2660, 0.4, "sine", 0.04],
  shower: [1150, 350, 0.16, "sawtooth", 0.07],
  cuffs: [1850, 760, 0.1, "triangle", 0.055],
  closet: [135, 36, 0.4, "triangle", 0.15],
  apocalypse: [480, 28, 0.74, "sawtooth", 0.18],
  love: [660, 990, 0.34, "sine", 0.12],
};
// Filtered noise adds the short crack, splash or rumble under the pitched cue.
const noise: Record<string, number> = {
  hand: 4900,
  fist: 1450,
  poop: 760,
  penis: 1950,
  blast: 220,
  apocalypse: 380,
  shower: 5500,
  storm: 740,
  vortex: 1680,
  bolt: 6200,
  pistol: 3100,
  slipper: 2100,
  egg: 3400,
  melon: 970,
  bat: 1350,
  closet: 480,
};
for (const { id, pitch, interval, category, action } of attacks.values()) {
  const duration = Math.min(0.82, interval * 0.00064);
  const echo = interval * 0.000154;
  let cue: Cue = [pitch, pitch * 0.19, duration, "triangle"];
  let cutoff = 1450;
  switch (category) {
    case "guns":
      cue = [pitch, 65, duration * 0.52, "square"];
      cutoff = id === "silencer" ? 480 : 4100;
      break;
    case "bombs":
      cue = [pitch, 26, duration, "sawtooth", echo];
      cutoff = 450;
      break;
    case "electric":
      cue = [pitch, 105, duration, "sawtooth", 0.036];
      cutoff = 6200;
      break;
    case "fire":
      cue = [pitch, 81, duration, "sawtooth"];
      cutoff = 2150;
      break;
    case "cold":
      cue = [pitch, pitch * 1.45, duration, "sine", echo];
      cutoff = 5300;
      break;
    case "space":
      cue = [
        pitch,
        action === "shrink" ? 105 : pitch * 2.4,
        duration,
        "sine",
        echo,
      ];
      cutoff = 0;
      break;
    case "nature":
      cutoff = 750;
      break;
    case "cars":
      cue = [pitch, pitch * 1.6, duration, "sawtooth", echo];
      cutoff = 305;
      break;
    case "food":
      cue = [pitch, pitch * 0.27, duration, "sine", 0.062];
      cutoff = 2560;
      break;
    case "fun":
      cue = [pitch, pitch * 1.7, duration, "triangle", echo];
      cutoff = 0;
      break;
    case "birds":
      cue = [pitch, pitch * 1.39, duration, "square", echo];
      cutoff = 3300;
      break;
    case "melee":
      cue = [pitch, pitch * 0.78, duration, "triangle", 0.032];
      break;
  }
  sounds[id] = cue;
  noise[id] = cutoff;
}
const buffers = new WeakMap<AudioContext, AudioBuffer>();
function noiseBuffer(audio: AudioContext) {
  let buffer = buffers.get(audio);
  if (!buffer) {
    buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    buffers.set(audio, buffer);
  }
  return buffer;
}
function burst(
  audio: AudioContext,
  output: AudioNode,
  hz: number,
  duration: number,
) {
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain(),
    t = audio.currentTime;
  src.buffer = noiseBuffer(audio);
  filter.type = "lowpass";
  filter.frequency
    .setValueAtTime(hz, t)
    .exponentialRampToValueAtTime(hz * 0.35, t + duration);
  gain.gain
    .setValueAtTime(0.33, t)
    .exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(filter).connect(gain).connect(output);
  src.start(t, 0, duration);
}
export function play(audio: AudioContext, id: string, output: AudioNode) {
  const [from, to, duration, wave, echo] = sounds[id] ?? sounds.hand!;
  if (noise[id]) burst(audio, output, noise[id], duration);
  if (id === "poop") {
    // Uneven puffs slow down as the pitch falls.
    const reed = audio.createOscillator(),
      filter = audio.createBiquadFilter(),
      volume = audio.createGain();
    const start = audio.currentTime,
      pitch = 0.84 + Math.random() * 0.32;
    reed.type = wave;
    filter.frequency.value = 690;
    volume.gain.setValueAtTime(0, start);
    for (let i = 0; i < 9; i++) {
      const u = i / 9,
        t = start + duration * (0.62 * u + 0.38 * u * u);
      const hz = pitch * (from + (to - from) * u);
      reed.frequency
        .setValueAtTime(hz * 1.23, t)
        .exponentialRampToValueAtTime(hz * 0.83, t + 0.029);
      volume.gain
        .linearRampToValueAtTime(0.18 - 0.09 * u, t + 0.005)
        .exponentialRampToValueAtTime(0.018, t + 0.031);
    }
    volume.gain.linearRampToValueAtTime(0, start + duration);
    reed.connect(filter).connect(volume).connect(output);
    reed.start(start);
    reed.stop(start + duration);
    return;
  }
  for (const delay of echo ? [0, echo] : [0]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    osc.type = wave;
    osc.frequency
      .setValueAtTime(from, t)
      .exponentialRampToValueAtTime(to, t + duration * 0.56);
    // The second voice separates the copies. The truck loses revs as it passes.
    if (id === "clone" && delay)
      osc.frequency.exponentialRampToValueAtTime(from * 0.46, t + duration);
    if (id === "kamaz")
      osc.frequency.exponentialRampToValueAtTime(48, t + duration);
    if (id === "ufo" || id === "ambulance" || id === "crow") {
      const cycles = id === "ufo" ? 12 : id === "crow" ? 4 : 2;
      for (let i = 1; i <= cycles; i++)
        osc.frequency.exponentialRampToValueAtTime(
          i % 2 ? from : to,
          t + duration * (0.56 + (0.43 * i) / cycles),
        );
    }
    gain.gain
      .setValueAtTime(
        (wave === "sine" ? 0.16 : wave === "triangle" ? 0.12 : 0.05) *
          (delay ? 0.55 : 1),
        t,
      )
      .exponentialRampToValueAtTime(0.032, t + duration * 0.42)
      .exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(output);
    osc.start(t);
    osc.stop(t + duration);
  }
}

// Centre, modulation depth, speed and level. Wind and liquids modulate
// a noise filter, while machinery modulates the pitch of an oscillator.
const beds: Record<string, [number, number, number, number, OscillatorType?]> =
  {
    storm: [850, 450, 0.74, 0.4],
    vortex: [1450, 900, 1.7, 0.32],
    pee: [3350, 1250, 8, 0.13],
    shower: [5200, 610, 3, 0.12],
    spa: [780, 510, 5, 0.24],
    ice: [3100, 1100, 2.3, 0.066],
    bolt: [4100, 2600, 23, 0.13],
    disco: [112, 34, 2, 0.105, "triangle"],
    party: [156, 65, 3, 0.09, "triangle"],
    mic: [255, 36, 5, 0.045, "sine"],
    gravity: [120, 40, 3.4, 0.072, "triangle"],
    grenade: [1520, 270, 6, 0.018, "sine"],
    love: [530, 12, 3, 0.024, "sine"],
    dream: [397, 15, 1.5, 0.027, "sine"],
    pole: [181, 70, 2, 0.04, "triangle"],
    wand: [720, 110, 4, 0.022, "sine"],
    prism: [920, 450, 9, 0.027, "triangle"],
    bananas: [1900, 1520, 7, 0.13],
  };
export function sustain(audio: AudioContext, id: string, output: AudioNode) {
  const [hz, depth, rate, level, wave] = beds[id]!;
  const mod = audio.createOscillator(),
    amount = audio.createGain(),
    gain = audio.createGain();
  const t = audio.currentTime;
  mod.frequency.value = rate;
  amount.gain.value = depth;
  mod.connect(amount);
  let source: AudioScheduledSourceNode;
  if (wave) {
    const tone = audio.createOscillator();
    tone.type = wave;
    tone.frequency.value = hz;
    amount.connect(tone.frequency);
    tone.connect(gain);
    source = tone;
  } else {
    const wind = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    wind.buffer = noiseBuffer(audio);
    wind.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    amount.connect(filter.frequency);
    wind.connect(filter).connect(gain);
    source = wind;
  }
  gain.gain.setValueAtTime(0, t).linearRampToValueAtTime(level, t + 0.06);
  gain.connect(output);
  mod.start(t);
  source.start(t);
  return () => {
    const end = audio.currentTime + 0.045;
    gain.gain.cancelScheduledValues(audio.currentTime);
    gain.gain.setTargetAtTime(0, audio.currentTime, 0.009);
    source.stop(end);
    mod.stop(end);
  };
}
