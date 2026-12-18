import type { BackgroundMusic } from "../../shared/music/player.js";

export type Reaction = "catch" | "miss" | "defeat";

type SoundEffect = Reaction | "golden";

const preference = "ilsur-arcade-sound";
const musicPreference = "ilsur-arcade-music";
const notes: Record<SoundEffect, readonly number[]> = {
  catch: [587, 880],
  golden: [784, 988, 1175, 1568],
  miss: [277, 196],
  defeat: [330, 262, 175],
};

export class GameSound {
  private enabled = true;
  private output: { context: AudioContext; volume: GainNode } | undefined;

  private readonly samples = new Map<SoundEffect, AudioBuffer>();
  private readonly playing = new Set<AudioBufferSourceNode>();
  private pending?: { effect: SoundEffect; at: number };
  private musicActive = false;
  private musicEnabled = true;

  constructor(
    private readonly button: HTMLButtonElement,
    private readonly musicButton: HTMLButtonElement,
    private readonly music?: BackgroundMusic,
    private readonly effects: Partial<Record<SoundEffect, string>> = {},
  ) {
    try {
      this.enabled = localStorage.getItem(preference) !== "off";
      this.musicEnabled = localStorage.getItem(musicPreference) !== "off";
    } catch {
      // Play remains available when storage is blocked.
    }
    this.render();
    button.addEventListener("click", () => {
      this.enabled = !this.enabled;
      this.render();
      this.savePreference(preference, this.enabled);
      this.activate();
      if (!this.enabled) {
        for (const source of this.playing) source.stop();
        this.playing.clear();
        this.pending = undefined;
      }
      this.syncMusic();
    });
    musicButton.addEventListener("click", () => {
      if (!this.enabled) return;
      this.musicEnabled = !this.musicEnabled;
      this.render();
      this.savePreference(musicPreference, this.musicEnabled);
      this.syncMusic();
    });
  }

  private savePreference(key: string, enabled: boolean) {
    try {
      localStorage.setItem(key, enabled ? "on" : "off");
    } catch {
      // Keep the selection for the current page.
    }
  }

  private syncMusic() {
    if (this.enabled && this.musicEnabled && this.musicActive)
      this.music?.start();
    else if (!this.enabled || !this.musicEnabled) this.music?.pause();
  }

  startMusic() {
    this.musicActive = true;
    if (this.enabled && this.musicEnabled) this.music?.start();
  }

  stopMusic() {
    this.musicActive = false;
    this.music?.pause();
  }

  private async loadSample(
    context: AudioContext,
    effect: SoundEffect,
    file: string,
  ) {
    try {
      const response = await fetch(file);
      if (!response.ok) return;
      const buffer = await context.decodeAudioData(
        await response.arrayBuffer(),
      );
      this.samples.set(effect, buffer);
    } catch {
      // Keep the synthesized cue if fetching or decoding fails.
    }
  }

  activate() {
    if (!this.enabled) return;
    try {
      if (!this.output) {
        const context = new AudioContext();
        const volume = context.createGain();
        volume.connect(context.destination);
        this.output = { context, volume };
        for (const effect of Object.keys(this.effects) as SoundEffect[]) {
          void this.loadSample(context, effect, this.effects[effect]!);
        }
      }
      const { context } = this.output;
      void context
        .resume()
        .then(() => {
          if (context.state !== "running" || !this.pending) return;
          const { effect, at } = this.pending;
          this.pending = undefined;
          // A touch may unlock audio only on release. Discard stale round events.
          if (performance.now() - at < 500) this.play(effect);
        })
        .catch(() => {});
    } catch {
      // Audio is optional when the browser cannot open an audio output.
    }
  }

  play(reaction: SoundEffect) {
    if (!this.enabled) return;
    if (!this.output) return;
    if (this.output.context.state !== "running") {
      this.pending = { effect: reaction, at: performance.now() };
      return;
    }
    this.pending = undefined;
    const { context, volume } = this.output;
    const buffer = this.samples.get(reaction);
    if (buffer) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(volume);
      source.onended = () => this.playing.delete(source);
      this.playing.add(source);
      source.start();
      return;
    }
    const firstBeat = context.currentTime;

    for (const [index, frequency] of notes[reaction].entries()) {
      const start = firstBeat + index * 0.09;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.09, start + 0.012);
      envelope.gain.linearRampToValueAtTime(0, start + 0.11);
      oscillator.connect(envelope).connect(volume);
      oscillator.start(start);
      oscillator.stop(start + 0.11);
    }
  }

  private render() {
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.musicButton.disabled = !this.enabled;
    this.musicButton.setAttribute(
      "aria-pressed",
      String(this.enabled && this.musicEnabled),
    );
    if (this.output) this.output.volume.gain.value = this.enabled ? 1 : 0;
  }
}
