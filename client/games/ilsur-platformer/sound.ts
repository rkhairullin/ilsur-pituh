import type { PlatformerSoundCue } from "./sound-events.js";

interface SoundPattern {
  notes: readonly number[];
  wave: "square" | "triangle";
  spacing: number;
  duration: number;
  volume: number;
}

const SOUND_PREFERENCE = "ilsur-arcade-sound";

const PATTERNS: Record<PlatformerSoundCue, SoundPattern> = {
  jump: {
    notes: [60, 67],
    wave: "square",
    spacing: 0.055,
    duration: 0.1,
    volume: 0.06,
  },
  shot: {
    notes: [88, 76],
    wave: "square",
    spacing: 0.025,
    duration: 0.045,
    volume: 0.035,
  },
  "golem-slam": {
    notes: [38, 31, 43],
    wave: "triangle",
    spacing: 0.035,
    duration: 0.14,
    volume: 0.09,
  },
  "stalactite-break": {
    notes: [79, 55, 67, 43],
    wave: "square",
    spacing: 0.025,
    duration: 0.055,
    volume: 0.065,
  },
  "dragon-fireball": {
    notes: [45, 72, 60],
    wave: "triangle",
    spacing: 0.045,
    duration: 0.095,
    volume: 0.065,
  },
  "cannon-fire": {
    notes: [36, 48],
    wave: "triangle",
    spacing: 0.035,
    duration: 0.12,
    volume: 0.08,
  },
  "sky-enemy-fire": {
    notes: [88, 72],
    wave: "square",
    spacing: 0.03,
    duration: 0.065,
    volume: 0.045,
  },
  "hero-hurt": {
    notes: [52, 48],
    wave: "triangle",
    spacing: 0.06,
    duration: 0.13,
    volume: 0.07,
  },
  "hero-defeat": {
    notes: [67, 60, 53, 48],
    wave: "triangle",
    spacing: 0.08,
    duration: 0.1,
    volume: 0.07,
  },
  flag: {
    notes: [79, 67],
    wave: "square",
    spacing: 0.045,
    duration: 0.065,
    volume: 0.045,
  },
  "flag-fanfare": {
    notes: [72, 79, 84, 91, 96, 103],
    wave: "square",
    spacing: 0.085,
    duration: 0.16,
    volume: 0.065,
  },
  "time-score": {
    notes: [103, 96, 91, 84, 79, 72],
    wave: "square",
    spacing: 0.045,
    duration: 0.07,
    volume: 0.045,
  },
  "bonus-room": {
    notes: [67, 72, 76, 84],
    wave: "triangle",
    spacing: 0.1,
    duration: 0.14,
    volume: 0.06,
  },
  coin: {
    notes: [84, 91],
    wave: "square",
    spacing: 0.05,
    duration: 0.08,
    volume: 0.045,
  },
  mushroom: {
    notes: [72, 76, 79, 84],
    wave: "triangle",
    spacing: 0.08,
    duration: 0.13,
    volume: 0.055,
  },
  flower: {
    notes: [76, 84, 91, 96],
    wave: "square",
    spacing: 0.07,
    duration: 0.12,
    volume: 0.05,
  },
  "brick-break": {
    notes: [79, 55, 43],
    wave: "square",
    spacing: 0.035,
    duration: 0.065,
    volume: 0.055,
  },
  "brick-bump": {
    notes: [60, 48],
    wave: "triangle",
    spacing: 0.035,
    duration: 0.07,
    volume: 0.045,
  },
  landing: {
    notes: [48],
    wave: "triangle",
    spacing: 0.04,
    duration: 0.075,
    volume: 0.035,
  },
  "cloud-bounce": {
    notes: [67, 79, 88],
    wave: "triangle",
    spacing: 0.055,
    duration: 0.11,
    volume: 0.05,
  },
  checkpoint: {
    notes: [60, 67, 72, 79],
    wave: "square",
    spacing: 0.07,
    duration: 0.1,
    volume: 0.055,
  },
  "extra-life": {
    notes: [76, 84, 88, 96],
    wave: "square",
    spacing: 0.06,
    duration: 0.11,
    volume: 0.055,
  },
  "boss-intro": {
    notes: [36, 43, 48, 55],
    wave: "triangle",
    spacing: 0.11,
    duration: 0.18,
    volume: 0.065,
  },
  "bonus-exit": {
    notes: [84, 76, 72],
    wave: "triangle",
    spacing: 0.06,
    duration: 0.1,
    volume: 0.045,
  },
  pause: {
    notes: [72, 67],
    wave: "triangle",
    spacing: 0.07,
    duration: 0.09,
    volume: 0.04,
  },
  resume: {
    notes: [67, 72],
    wave: "triangle",
    spacing: 0.07,
    duration: 0.09,
    volume: 0.04,
  },
  "game-over": {
    notes: [75, 72, 67, 63, 60, 55, 51, 48],
    wave: "triangle",
    spacing: 0.18,
    duration: 0.26,
    volume: 0.075,
  },
  "enemy-defeat": {
    notes: [74, 67],
    wave: "square",
    spacing: 0.055,
    duration: 0.09,
    volume: 0.045,
  },
  stage: {
    notes: [67, 72, 79],
    wave: "triangle",
    spacing: 0.12,
    duration: 0.18,
    volume: 0.05,
  },
  victory: {
    notes: [72, 79, 84, 91, 96],
    wave: "square",
    spacing: 0.11,
    duration: 0.18,
    volume: 0.06,
  },
  "boss-hurt": {
    notes: [55, 43, 59],
    wave: "square",
    spacing: 0.045,
    duration: 0.14,
    volume: 0.085,
  },
  "boss-defeat": {
    notes: [48, 55, 60, 67, 72, 79, 84],
    wave: "triangle",
    spacing: 0.12,
    duration: 0.24,
    volume: 0.08,
  },
  "boss-superattack": {
    notes: [36, 84, 36, 91],
    wave: "square",
    spacing: 0.075,
    duration: 0.12,
    volume: 0.075,
  },
  "boss-attack-charge": {
    notes: [40, 45, 52],
    wave: "square",
    spacing: 0.055,
    duration: 0.1,
    volume: 0.055,
  },
  "boss-attack-dive": {
    notes: [76, 64, 52],
    wave: "square",
    spacing: 0.04,
    duration: 0.08,
    volume: 0.05,
  },
  "boss-attack-jump": {
    notes: [48, 55, 60],
    wave: "triangle",
    spacing: 0.06,
    duration: 0.1,
    volume: 0.055,
  },
  "boss-attack-lightning": {
    notes: [88, 40],
    wave: "square",
    spacing: 0.07,
    duration: 0.12,
    volume: 0.06,
  },
  "boss-attack-fire": {
    notes: [52, 64, 52],
    wave: "square",
    spacing: 0.05,
    duration: 0.1,
    volume: 0.055,
  },
  "boss-attack-snow": {
    notes: [76, 72, 67],
    wave: "triangle",
    spacing: 0.045,
    duration: 0.085,
    volume: 0.05,
  },
  "boss-attack-electric": {
    notes: [84, 48, 84],
    wave: "square",
    spacing: 0.04,
    duration: 0.07,
    volume: 0.055,
  },
};
export const PLATFORMER_SOUND_CUES = Object.keys(
  PATTERNS,
) as PlatformerSoundCue[];

type AudioContextFactory = () => AudioContext;

export class PlatformerSound {
  private enabled: boolean;
  private context: AudioContext | undefined;
  private master: GainNode | undefined;
  private resuming = false;
  private audioUnavailable = false;
  private readonly pending: PlatformerSoundCue[] = [];
  private readonly oscillators = new Set<OscillatorNode>();

  constructor(
    private readonly button: HTMLButtonElement,
    private readonly contextFactory: AudioContextFactory = () =>
      new AudioContext(),
    private readonly storage:
      Pick<Storage, "getItem" | "setItem"> | undefined = typeof localStorage ===
    "undefined"
      ? undefined
      : localStorage,
  ) {
    this.enabled = this.readPreference();
    this.render();
    button.addEventListener("click", () => {
      this.enabled = !this.enabled;
      this.writePreference();
      this.render();
      if (this.enabled) this.activate();
      else {
        this.pending.length = 0;
        if (this.master && this.context)
          this.master.gain.setValueAtTime(0, this.context.currentTime);
      }
    });
  }

  get isEnabled() {
    return this.enabled;
  }

  activate(userGesture = false) {
    if (!this.enabled || this.audioUnavailable) return;
    try {
      this.context ??= this.contextFactory();
      if (!this.master) {
        this.master = this.context.createGain();
        this.master.connect(this.context.destination);
      }
      this.master.gain.setValueAtTime(1, this.context.currentTime);
      if (this.context.state === "running") {
        this.flushPending();
      } else if (!this.resuming || userGesture) {
        this.resuming = true;
        void this.context
          .resume()
          .then(() => {
            this.resuming = false;
            if (this.enabled && this.context?.state === "running")
              this.flushPending();
            else this.pending.length = 0;
          })
          .catch(() => {
            this.resuming = false;
            this.pending.length = 0;
          });
      }
    } catch {
      this.audioUnavailable = true;
      this.pending.length = 0;
    }
  }

  play(cue: PlatformerSoundCue) {
    if (!this.enabled) return;
    if (!this.context || this.context.state !== "running" || !this.master) {
      if (this.pending.length < 8) this.pending.push(cue);
      this.activate();
      return;
    }
    this.schedule(cue);
  }

  stop() {
    this.pending.length = 0;
    for (const oscillator of this.oscillators) {
      try {
        oscillator.stop();
      } catch {
        // The sound may have ended before the page was hidden.
      }
    }
    this.oscillators.clear();
  }

  private readPreference() {
    try {
      return this.storage?.getItem(SOUND_PREFERENCE) !== "off";
    } catch {
      return true;
    }
  }

  private writePreference() {
    try {
      this.storage?.setItem(SOUND_PREFERENCE, this.enabled ? "on" : "off");
    } catch {
      // The choice still applies for the rest of this page session.
    }
  }

  private render() {
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.button.setAttribute(
      "aria-label",
      this.enabled ? "Выключить звук" : "Включить звук",
    );
    this.button.title = this.enabled ? "Выключить звук" : "Включить звук";
    this.button.dataset.muted = String(!this.enabled);
  }

  private flushPending() {
    for (const cue of this.pending.splice(0)) this.schedule(cue);
  }

  private schedule(cue: PlatformerSoundCue) {
    const context = this.context;
    const master = this.master;
    if (!context || !master) return;
    const pattern = PATTERNS[cue];
    const startsAt = context.currentTime + 0.005;
    for (const [index, midi] of pattern.notes.entries()) {
      const at = startsAt + index * pattern.spacing;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = pattern.wave;
      oscillator.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), at);
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.linearRampToValueAtTime(pattern.volume, at + 0.008);
      envelope.gain.linearRampToValueAtTime(0.0001, at + pattern.duration);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.onended = () => this.oscillators.delete(oscillator);
      this.oscillators.add(oscillator);
      oscillator.start(at);
      oscillator.stop(at + pattern.duration + 0.01);
    }
  }
}
