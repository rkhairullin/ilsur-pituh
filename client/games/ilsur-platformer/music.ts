type Mode = "major" | "minor" | "phrygian";
type Phrase = readonly (number | null)[];

function phrase(notes: string): Phrase {
  const parsed = notes
    .split(" ")
    .map((note) => (note === "-" ? null : Number(note)));
  return Array.from({ length: 32 }, (_, index) => parsed[index] ?? null);
}

export const PLATFORMER_TRACKS = [
  {
    id: "meadow",
    title: "Луга",
    bpm: 132,
    root: 60,
    mode: "major",
    chords: [0, 7, 9, 5, 0, 5, 7, 0],
    phraseA: phrase(
      "0 4 7 4 9 7 4 - 2 5 9 12 11 9 7 - 7 9 12 9 7 4 2 - 4 7 9 7 5 4 2 -",
    ),
    phraseB: phrase(
      "4 7 12 9 7 9 12 - 14 12 9 7 5 7 9 - 7 5 4 7 9 7 5 - 2 4 7 5 4 2 0 -",
    ),
    battle: false,
  },
  {
    id: "dungeon",
    title: "Подземелье",
    bpm: 92,
    root: 57,
    mode: "minor",
    chords: [0, 8, 3, 10, 0, 8, 5, 10],
    phraseA: phrase(
      "0 - 3 5 7 - 8 7 5 - 3 5 8 - 7 - 5 - 3 1 0 - 3 5 7 - 5 3 1 - 0 -",
    ),
    phraseB: phrase(
      "8 - 7 5 3 - 5 7 10 - 8 7 5 - 3 - 1 - 3 5 7 - 8 7 5 - 3 1 0 - 0 -",
    ),
    battle: false,
  },
  {
    id: "water",
    title: "Вода",
    bpm: 126,
    root: 65,
    mode: "major",
    chords: [0, 5, 9, 7, 0, 5, 7, 0],
    phraseA: phrase(
      "0 4 7 - 11 9 7 4 2 - 5 9 12 11 9 - 7 9 12 - 14 12 11 9 7 - 4 5 7 4 2 -",
    ),
    phraseB: phrase(
      "12 - 11 9 7 4 - 7 9 11 - 12 14 12 9 - 7 9 11 12 - 9 7 5 - 4 7 9 7 5 -",
    ),
    battle: false,
  },
  {
    id: "mountains",
    title: "Горы",
    bpm: 140,
    root: 62,
    mode: "major",
    chords: [0, 7, 5, 9, 0, 5, 7, 0],
    phraseA: phrase(
      "0 - 7 9 7 4 - 7 11 9 7 - 4 2 4 - 9 12 11 9 7 - 4 2 4 7 - 4 2 0 -",
    ),
    phraseB: phrase(
      "14 - 12 11 9 - 7 9 12 - 11 9 7 - 4 7 - 9 7 4 2 - 4 7 9 - 7 4 2 - 0 -",
    ),
    battle: false,
  },
  {
    id: "sky",
    title: "Облака",
    bpm: 136,
    root: 67,
    mode: "major",
    chords: [0, 9, 5, 7, 0, 4, 7, 0],
    phraseA: phrase(
      "12 - 7 4 7 11 12 - 14 12 11 - 7 4 2 - 4 7 11 14 - 12 11 7 - 9 11 12 7 4 -",
    ),
    phraseB: phrase(
      "19 - 16 14 12 - 11 12 14 - 16 19 16 - 14 12 - 11 14 16 - 14 12 11 - 7 9 11 12 - 7 -",
    ),
    battle: false,
  },
  {
    id: "lair",
    title: "Логово босса",
    bpm: 104,
    root: 50,
    mode: "phrygian",
    chords: [0, 1, 6, 5, 0, 1, 5, 0],
    phraseA: phrase(
      "0 - 1 5 - 8 7 - 5 - 3 1 0 - 6 - 5 3 1 - 0 1 3 - 5 6 8 7 - 1 -",
    ),
    phraseB: phrase(
      "8 - 7 6 5 - 3 1 0 - 1 6 8 - 7 - 5 6 8 - 10 8 7 - 6 5 3 1 - 0 -",
    ),
    battle: false,
  },
  {
    id: "boss-meadow",
    title: "Босс лугов",
    bpm: 144,
    root: 48,
    mode: "minor",
    chords: [0, 7, 8, 3, 0, 5, 7, 0],
    phraseA: phrase(
      "0 0 - 7 10 7 - 3 5 - 7 10 12 - 10 7 5 - 3 7 10 - 12 10 7 5 - 3 5 7 - 0 -",
    ),
    phraseB: phrase(
      "12 10 7 - 10 12 15 - 14 12 10 - 7 5 3 - 5 7 10 12 - 10 7 5 - 3 5 7 - 0 -",
    ),
    battle: true,
  },
  {
    id: "boss-dungeon",
    title: "Босс подземелья",
    bpm: 132,
    root: 45,
    mode: "phrygian",
    chords: [0, 1, 8, 7, 0, 6, 1, 0],
    phraseA: phrase(
      "0 1 - 7 8 - 6 5 3 - 1 0 - 6 8 - 10 8 - 7 5 3 - 1 6 - 8 7 5 - 0 -",
    ),
    phraseB: phrase(
      "12 10 8 - 7 8 10 - 13 12 - 10 8 6 - 5 - 6 8 10 - 8 7 5 - 3 1 - 0 1 0 -",
    ),
    battle: true,
  },
  {
    id: "boss-water",
    title: "Босс воды",
    bpm: 138,
    root: 53,
    mode: "minor",
    chords: [0, 8, 5, 10, 0, 3, 8, 0],
    phraseA: phrase(
      "0 - 5 8 12 - 10 8 5 - 9 12 - 14 12 9 - 8 5 7 9 - 12 10 8 - 5 7 8 - 0 -",
    ),
    phraseB: phrase(
      "17 15 12 - 14 12 10 - 8 - 10 12 15 - 14 12 10 - 8 5 7 - 9 12 10 - 8 7 5 - 0 -",
    ),
    battle: true,
  },
  {
    id: "boss-mountains",
    title: "Босс гор",
    bpm: 150,
    root: 50,
    mode: "minor",
    chords: [0, 7, 3, 8, 0, 5, 7, 0],
    phraseA: phrase(
      "0 7 10 - 12 10 7 - 3 7 10 - 14 12 10 - 9 7 5 - 3 5 7 9 - 10 9 7 - 3 0 -",
    ),
    phraseB: phrase(
      "14 12 10 7 - 10 12 15 - 14 12 9 - 7 5 3 - 5 7 10 - 12 10 7 - 5 3 2 0 - 0 -",
    ),
    battle: true,
  },
  {
    id: "boss-sky",
    title: "Босс облаков",
    bpm: 156,
    root: 55,
    mode: "minor",
    chords: [0, 10, 8, 3, 0, 7, 10, 0],
    phraseA: phrase(
      "0 7 12 - 15 12 10 - 14 12 7 - 10 12 15 - 19 17 15 - 12 10 7 - 9 10 12 - 7 5 0 -",
    ),
    phraseB: phrase(
      "19 17 15 - 14 15 17 - 22 19 17 - 15 14 12 - 10 12 15 - 17 15 12 - 10 9 7 - 5 7 0 -",
    ),
    battle: true,
  },
  {
    id: "boss-lair",
    title: "Финальный босс",
    bpm: 164,
    root: 43,
    mode: "phrygian",
    chords: [0, 1, 6, 8, 0, 5, 1, 0],
    phraseA: phrase(
      "0 1 7 - 8 7 6 - 10 8 7 - 6 5 3 - 1 6 8 - 12 10 8 7 - 6 5 3 - 1 0 -",
    ),
    phraseB: phrase(
      "12 10 8 - 13 12 10 - 15 13 12 - 10 8 7 - 6 8 10 12 - 10 8 6 - 5 3 1 - 0 1 0 -",
    ),
    battle: true,
  },
] as const;

export type PlatformerTrackId = (typeof PLATFORMER_TRACKS)[number]["id"];

const LEVEL_TRACKS: readonly PlatformerTrackId[] = [
  "meadow",
  "dungeon",
  "water",
  "mountains",
  "sky",
  "lair",
];

export function platformerTrackForLevel(
  levelIndex: number,
  bossFight: boolean,
): PlatformerTrackId {
  const index = Number.isFinite(levelIndex)
    ? Math.min(LEVEL_TRACKS.length - 1, Math.max(0, Math.floor(levelIndex)))
    : 0;
  const levelTrack = LEVEL_TRACKS[index]!;
  if (!bossFight) return levelTrack;
  return `boss-${levelTrack}` as PlatformerTrackId;
}

type AudioContextFactory = () => AudioContext;

export class PlatformerMusic {
  private enabled: boolean;
  private active = false;
  private paused = false;
  private context: AudioContext | undefined;
  private loopTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly oscillators = new Set<OscillatorNode>();
  private trackId: PlatformerTrackId = "meadow";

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
      else this.stopLoop();
    });
  }

  get currentTrackId() {
    return this.trackId;
  }

  get isEnabled() {
    return this.enabled;
  }

  setTrack(trackId: PlatformerTrackId) {
    if (trackId === this.trackId) return;
    this.trackId = trackId;
    if (this.canPlay()) {
      this.stopLoop();
      this.playLoop();
    }
  }

  startMusic() {
    this.active = true;
    this.sync();
  }

  pauseMusic() {
    this.paused = true;
    this.stopLoop();
  }

  resumeMusic() {
    this.paused = false;
    this.sync();
  }

  stopMusic() {
    this.active = false;
    this.paused = false;
    this.stopLoop();
  }

  activate() {
    if (!this.enabled) return;
    try {
      this.context ??= this.contextFactory();
      if (this.context.state === "running") {
        if (this.canPlay() && this.loopTimer === undefined) this.playLoop();
        return;
      }
      void this.context
        .resume()
        .then(() => {
          if (this.canPlay() && this.loopTimer === undefined) this.playLoop();
        })
        .catch(() => {
          // The game keeps running when audio output is unavailable.
        });
    } catch {
      // The game keeps running when audio output is unavailable.
    }
  }

  private readPreference() {
    try {
      return this.storage?.getItem("ilsur-arcade-music") !== "off";
    } catch {
      return true;
    }
  }

  private writePreference() {
    try {
      this.storage?.setItem("ilsur-arcade-music", this.enabled ? "on" : "off");
    } catch {
      // The choice still applies for the rest of this page session.
    }
  }

  private render() {
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.button.setAttribute(
      "aria-label",
      this.enabled ? "Выключить музыку" : "Включить музыку",
    );
    this.button.title = this.enabled ? "Выключить музыку" : "Включить музыку";
    this.button.dataset.muted = String(!this.enabled);
  }

  private sync() {
    if (this.canPlay()) this.activate();
    else this.stopLoop();
  }

  private canPlay() {
    return this.active && this.enabled && !this.paused;
  }

  private stopLoop() {
    if (this.loopTimer !== undefined) clearTimeout(this.loopTimer);
    this.loopTimer = undefined;
    for (const oscillator of this.oscillators) {
      try {
        oscillator.stop();
      } catch {
        // A note may already have ended when the track changes.
      }
    }
    this.oscillators.clear();
  }

  private playLoop() {
    const context = this.context;
    if (!context || context.state !== "running" || !this.canPlay()) return;
    this.stopLoop();
    const track = PLATFORMER_TRACKS.find(({ id }) => id === this.trackId)!;
    const stepSeconds = 60 / track.bpm / 2;
    const startsAt = context.currentTime + 0.04;
    const loopSteps = track.phraseA.length * 4;
    const arpeggio = [
      0,
      track.mode === "major" ? 4 : 3,
      7,
      track.mode === "major" ? 4 : 3,
    ];

    for (let loopStep = 0; loopStep < loopSteps; loopStep += 1) {
      const section = Math.floor(loopStep / track.phraseA.length);
      const phraseStep = loopStep % track.phraseA.length;
      const at = startsAt + loopStep * stepSeconds;
      let melodyNote =
        section === 2 ? track.phraseB[phraseStep]! : track.phraseA[phraseStep]!;
      if (section === 1 && melodyNote !== null && phraseStep % 8 === 4)
        melodyNote += 12;
      if (section === 3 && phraseStep >= 24)
        melodyNote = track.phraseB[phraseStep] ?? melodyNote;

      if (melodyNote !== null) {
        const accented = phraseStep % 8 === 0 || phraseStep % 8 === 4;
        this.playNote(
          context,
          melodyNote + track.root,
          at,
          stepSeconds * 0.78,
          "square",
          accented ? 0.065 : 0.045,
        );
      }

      const barStep = loopStep % 8;
      const chord =
        track.chords[Math.floor(loopStep / 8) % track.chords.length]!;
      if (barStep % 2 === 0) {
        const chordTone = chord + arpeggio[barStep / 2]!;
        this.playNote(
          context,
          chordTone + track.root,
          at,
          stepSeconds * 0.7,
          "triangle",
          0.021,
        );
      }
      const brightGroove = !track.battle && track.mode === "major";
      if (
        (brightGroove && barStep % 2 === 0) ||
        (!brightGroove && (barStep === 0 || barStep === 4))
      ) {
        const bassInterval = barStep === 2 || barStep === 4 ? 7 : 0;
        const bassTone = chord + bassInterval + track.root - 24;
        this.playNote(
          context,
          bassTone,
          at,
          stepSeconds * (brightGroove ? 1.65 : 2.8),
          "triangle",
          brightGroove ? 0.055 : 0.065,
        );
      }
      if (brightGroove && (barStep === 3 || barStep === 7)) {
        const chordIndex = Math.floor(loopStep / 8) % track.chords.length;
        const fillTone =
          track.root + chord + arpeggio[(chordIndex + 1) % 4]! + 12;
        this.playNote(
          context,
          fillTone,
          at,
          stepSeconds * 0.38,
          "square",
          0.022,
        );
      }
      if (barStep === 0 || (track.battle && barStep === 6)) {
        this.playNote(context, 36, at, stepSeconds * 0.48, "triangle", 0.035);
      } else if (barStep === 4) {
        this.playNote(
          context,
          track.battle ? 64 : 72,
          at,
          stepSeconds * 0.32,
          "square",
          0.025,
        );
      }
    }

    this.loopTimer = setTimeout(
      () => this.playLoop(),
      stepSeconds * loopSteps * 1000,
    );
  }

  private playNote(
    context: AudioContext,
    midi: number,
    at: number,
    duration: number,
    wave: OscillatorType,
    volume: number,
  ) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), at);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.linearRampToValueAtTime(volume, at + 0.012);
    envelope.gain.linearRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.onended = () => this.oscillators.delete(oscillator);
    this.oscillators.add(oscillator);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.01);
  }
}
