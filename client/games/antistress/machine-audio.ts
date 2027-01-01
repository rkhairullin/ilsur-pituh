import type { MachineRun } from "./gestures.js";

const files = import.meta.glob<string>("./audio/*.mp3", {
  query: "?url",
  import: "default",
  eager: true,
});

const levels: Record<string, number> = {
  mudBath: 0.39,
  acidBath: 0.4,
  washer: 0.28,
  mixer: 0.63,
  press: 0.75,
  cryo: 0.58,
  grinder: 0.57,
  splash: 0.54,
  glass: 0.65,
};

export class MachineAudio {
  private clips = new Map<string, AudioBuffer>();
  private playing?: {
    run: MachineRun;
    source: AudioBufferSourceNode;
    gain: GainNode;
  };
  constructor(private audio: AudioContext) {}

  // Decoded AudioBuffers can be reused across contexts. Nodes cannot.
  reconnect(audio: AudioContext) {
    this.stop();
    this.audio = audio;
  }
  async load(signal: AbortSignal) {
    await Promise.all(
      Object.entries(files).map(async ([path, url]) => {
        const id = path.slice("./audio/".length, -4);
        try {
          const response = await fetch(url, { signal });
          if (!response.ok) return;
          const buffer = await this.audio.decodeAudioData(
            await response.arrayBuffer(),
          );
          if (!signal.aborted) this.clips.set(id, buffer);
        } catch {
          // A missing clip or cancelled request must not silence the other effects.
        }
      }),
    );
  }

  private start(
    id: string,
    output: AudioNode,
    rate: number,
    elapsed = 0,
    heldMixer = false,
  ) {
    const buffer = this.clips.get(id);
    if (!buffer) return;
    const loop = id === "mudBath" || heldMixer;
    if (!loop && elapsed >= buffer.duration) return;
    const source = this.audio.createBufferSource(),
      gain = this.audio.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    gain.gain.value = levels[id]!;
    source.connect(gain).connect(output);
    // Skip the switch and motor rundown when holding or resuming after mute.
    if (heldMixer) {
      source.loopStart = 0.82725;
      source.loopEnd = 1.74975;
      if (elapsed >= source.loopEnd)
        elapsed =
          source.loopStart +
          ((elapsed - source.loopStart) % (source.loopEnd - source.loopStart));
    }
    source.start(0, elapsed % buffer.duration);
    return { source, gain };
  }

  impact(id: "splash" | "glass", output: AudioNode, rate: number) {
    this.start(id, output, rate);
  }

  sync(
    run: MachineRun | undefined,
    now: number,
    output: AudioNode,
    rate: number,
  ) {
    if (this.playing && this.playing.run !== run) this.stop();
    if (!run) return;
    if (this.playing) {
      // A tap keeps playing the original clip through its natural ending.
      if (run.id === "mixer" && !run.heldMixer)
        this.playing.source.loop = false;
      if (this.playing.source.playbackRate.value !== rate)
        this.playing.source.playbackRate.value = rate;
      return;
    }
    // Late decoding and unmuting should join the current animation in progress.
    const nodes = this.start(
      run.id,
      output,
      rate,
      run.mixerRelease === undefined
        ? Math.max(0, now - run.start) / 1000
        : 2 + Math.max(0, now - run.mixerRelease) / 1000,
      run.heldMixer,
    );
    if (nodes) this.playing = { run, ...nodes };
  }

  stop() {
    if (!this.playing) return;
    const { gain, source } = this.playing;
    const t = this.audio.currentTime;
    gain.gain.setTargetAtTime(0, t, 0.006);
    source.stop(t + 0.035);
    this.playing = undefined;
  }
}
