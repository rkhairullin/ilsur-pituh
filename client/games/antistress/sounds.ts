// Start/end frequency, duration, waveform and optional echo spacing.
type Cue = [number, number, number, OscillatorType, number?];
export const sounds: Record<string, Cue> = {
  hand: [170, 45, 0.12, "sine"],
  fist: [240, 38, 0.16, "triangle"],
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
const buffers = new WeakMap<AudioContext, AudioBuffer>();
function burst(
  audio: AudioContext,
  output: AudioNode,
  hz: number,
  duration: number,
) {
  let buffer = buffers.get(audio);
  if (!buffer) {
    buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    buffers.set(audio, buffer);
  }
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain(),
    t = audio.currentTime;
  src.buffer = buffer;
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
  for (const delay of echo ? [0, echo] : [0]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    osc.type = wave;
    osc.frequency
      .setValueAtTime(from, t)
      .exponentialRampToValueAtTime(to, t + duration * 0.8);
    gain.gain
      .setValueAtTime(
        (wave === "sine" ? 0.16 : wave === "triangle" ? 0.12 : 0.05) *
          (delay ? 0.55 : 1),
        t,
      )
      .exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(output);
    osc.start(t);
    osc.stop(t + duration);
  }
}
