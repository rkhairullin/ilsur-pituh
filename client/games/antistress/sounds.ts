const files = import.meta.glob<string>("./foley/*.{mp3,wav}", {
  query: "?url&no-inline",
  import: "default",
  eager: true,
});
export const sounds: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path.slice("./foley/".length, -4),
    url,
  ]),
);

// Keep each character's entrance cue, then sustain the dance without retriggering it.
const dancePitch: Record<string, number> = { alien: 0.82, clown: 1.16 };
const loopKey = (id: string) => (dancePitch[id] ? "disco" : id) + "-loop";
type Voice = { pitch: number; source: AudioBufferSourceNode; gain: GainNode };
export class EffectsAudio {
  private buffers = new Map<string, Promise<AudioBuffer | undefined>>();
  private playing = new Set<Voice>();
  private loops = new Map<string, Voice | undefined>();
  private pending = new Set<string>();
  private generation = 0;
  private rate = 1;
  constructor(
    private audio: AudioContext,
    private signal: AbortSignal,
  ) {}
  // Decoded AudioBuffers can be reused across contexts. Nodes cannot.
  reconnect(audio: AudioContext) {
    this.stop();
    this.audio = audio;
  }
  private load(id: string) {
    const url = sounds[id];
    if (!url || this.signal.aborted) return;
    let task = this.buffers.get(id);
    if (!task) {
      task = fetch(url, { signal: this.signal })
        .then(async (response) => {
          if (!response.ok) throw Error("Missing effect");
          return this.audio.decodeAudioData(await response.arrayBuffer());
        })
        .catch(() => {
          this.buffers.delete(id);
          return undefined;
        });
      this.buffers.set(id, task);
    }
    return task;
  }
  async preload() {
    // Keep bandwidth available for gameplay. Selecting an item bypasses the queue
    // and shares the same promise when a worker reaches it.
    const queue = Object.keys(sounds).values();
    const worker = async () => {
      for (const id of queue) {
        if (this.signal.aborted) return;
        await this.load(id);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }
  prepare(id: string) {
    for (const key of [id, loopKey(id), id + "-approach"]) void this.load(key);
    if (id === "grenade") void this.load("blast");
  }
  private start(
    buffer: AudioBuffer,
    output: AudioNode,
    loop: boolean,
    pitch = 1,
  ) {
    const source = this.audio.createBufferSource(),
      gain = this.audio.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = this.rate * pitch;
    gain.gain.value = loop ? 0.19 : 0.52;
    source.connect(gain).connect(output);
    const voice = { source, gain, pitch };
    this.playing.add(voice);
    source.onended = () => this.playing.delete(voice);
    source.start();
    return voice;
  }
  async play(id: string, output: AudioNode) {
    // A burst during the first download should not replay all shots at once.
    if (this.pending.has(id)) return;
    this.pending.add(id);
    const generation = this.generation;
    const buffer = await this.load(id);
    if (generation !== this.generation) return;
    this.pending.delete(id);
    if (buffer && !this.signal.aborted) this.start(buffer, output, false);
  }
  private fade({ source, gain }: Voice) {
    const now = this.audio.currentTime;
    gain.gain.setTargetAtTime(0, now, 0.008);
    source.stop(now + 0.04);
  }
  sync(ids: string[], output: AudioNode, rate: number, danceWeight = 1) {
    if (rate !== this.rate) {
      this.rate = rate;
      for (const { source, pitch } of this.playing)
        source.playbackRate.value = rate * pitch;
    }
    for (const [id, voice] of this.loops) {
      if (ids.includes(id)) {
        if (
          voice &&
          ["disco", "mic", "party", "alien", "clown", "pole"].includes(id)
        )
          voice.gain.gain.value = 0.19 * danceWeight;
        continue;
      }
      if (voice) this.fade(voice);
      this.loops.delete(id);
    }
    for (const id of ids) {
      if (this.loops.has(id)) continue;
      const request = this.load(loopKey(id));
      if (!request) continue;
      this.loops.set(id, undefined);
      const generation = this.generation;
      void request.then((buffer) => {
        if (
          buffer &&
          generation === this.generation &&
          !this.signal.aborted &&
          this.loops.has(id) &&
          !this.loops.get(id)
        ) {
          this.loops.set(id, this.start(buffer, output, true, dancePitch[id]));
          // These tools fire continuously. Play their attack once per activation.
          if (id === "storm" || id === "disco" || id === "pee")
            void this.play(id, output);
        }
      });
    }
  }
  stop() {
    this.generation++;
    this.pending.clear();
    this.loops.clear();
    for (const voice of this.playing) this.fade(voice);
    this.playing.clear();
  }
}
