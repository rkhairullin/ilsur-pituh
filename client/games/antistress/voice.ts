import crow from "../ilsur-lovit-chleny/assets/sounds/rooster_crowing.mp3?url";

export class RoosterVoice {
  private buffer?: AudioBuffer;
  private loading = false;
  private next = 0;

  resetClock() {
    this.next = 0;
  }

  async load(audio: AudioContext, signal: AbortSignal) {
    if (this.loading || this.buffer) return;
    this.loading = true;
    try {
      const response = await fetch(crow, { signal });
      if (response.ok)
        this.buffer = await audio.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Missing audio or a cancelled scene should leave impact sounds intact.
    } finally {
      this.loading = false;
    }
  }

  hit(audio: AudioContext, output: AudioNode, combo: number) {
    const now = audio.currentTime;
    if (!this.buffer || now < this.next) return;
    const angry = combo >= 3;
    if (Math.random() >= (angry ? 0.35 : 0.1)) return;
    this.next = now + 6 + Math.random() * 3;

    const source = audio.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = (angry ? 0.94 : 1.23) + Math.random() * 0.1;
    const gain = audio.createGain();
    const start = now + 0.1;
    const end = start + (angry ? 1.35 : 0.8);
    gain.gain.setValueAtTime(0.32, start);
    gain.gain.setValueAtTime(0.32, end - 0.12);
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(gain).connect(output);
    source.start(start);
    source.stop(end);
  }
}
