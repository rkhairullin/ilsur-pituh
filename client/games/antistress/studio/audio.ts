import { profile } from "./index.js";
export function accent(audio: AudioContext, output: AudioNode, id: string) {
  const spec = profile(id);
  // The existing two-voice egg, clone, UFO and crow cues already have distinct envelopes.
  if (!spec || ["egg", "clone", "crow", "ufo"].includes(id)) return;
  const [, , kind, f] = spec;
  function tone(
    from: number,
    to: number,
    delay: number,
    duration: number,
    wave: OscillatorType = "sine",
    volume = 0.082,
  ) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    osc.type = wave;
    osc.frequency
      .setValueAtTime(from, t)
      .exponentialRampToValueAtTime(to, t + duration);
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(volume, t + 0.004)
      .exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(output);
    osc.start(t);
    osc.stop(t + duration);
  }
  switch (kind) {
    case "snap":
      tone(f * 4, f, 0.002, 0.044, "triangle", 0.18);
      tone(f, 61, 0.021, 0.16);
      break;
    case "metal":
      tone(f, f * 0.98, 0, 0.48);
      tone(f * 2.72, f * 2.6, 0.013, 0.29);
      tone(185, 39, 0, 0.19, "triangle", 0.15);
      break;
    case "thump":
      tone(f, 32, 0, 0.26, "sine", 0.29);
      tone(f * 3, 57, 0.057, 0.105, "triangle");
      break;
    case "glass":
      for (let j = 0; j < 4; j++)
        tone(f * (1 + j * 0.34), f * (1 + j * 0.33), j * 0.038, 0.24);
      break;
    case "jet":
      tone(f * 0.4, f, 0, 0.23, "sawtooth", 0.034);
      tone(f, 44, 0.085, 0.36, "triangle");
      break;
    case "zap":
      for (let j = 0; j < 4; j++)
        tone(f * (1 + j * 0.25), f * 0.2, 0.021 * j, 0.042, "square", 0.028);
      break;
    case "pop":
      tone(f * 0.32, f, 0, 0.078, "sine", 0.17);
      tone(f * 1.39, f * 0.69, 0.092, 0.099);
      break;
    case "motor":
      for (let j = 0; j < 6; j++)
        tone(f - j * 4, 42, j * 0.048, 0.072, "sawtooth", 0.048);
      break;
    case "tweet":
      tone(f, f * 1.55, 0, 0.097);
      tone(f * 1.7, f * 0.84, 0.08, 0.18);
      break;
    case "crunch":
      for (let j = 0; j < 4; j++)
        tone(f * (1 + 0.44 * j), 100, j * j * 0.014, 0.082, "triangle", 0.11);
      break;
    case "boom":
      tone(f, 26, 0, 0.54, "sine", 0.31);
      tone(f * 1.34, 39, 0.147, 0.41, "triangle", 0.13);
      break;
    case "splash":
      for (let j = 1; j < 6; j++)
        tone(f / j, (f * 1.65) / j, 0.009 * j * j, 0.09);
      break;
  }
}
