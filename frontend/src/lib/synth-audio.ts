/**
 * Original royalty-free Web Audio API mood soundscape synthesizer.
 * Lets BuddyAI play soothing in-app ambient music previews without
 * downloading or reproducing any copyrighted audio.
 */
class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private step = 0;

  private ensureContext(volume: number) {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = volume * 0.18;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  play(chord: number[], bpm = 72, volume = 0.55) {
    this.stop();
    this.ensureContext(volume);
    if (!this.ctx || !this.masterGain) return;
    this.setVolume(volume);

    const triggerPad = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const dur = (60 / bpm) * 4;
      const shift = this.step % 4 === 2 ? 0.89089 : this.step % 4 === 3 ? 1.12246 : 1;

      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq * shift * (idx === 0 ? 0.5 : 1), now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(900 + idx * 240, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.28 / chord.length, now + dur * 0.25);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.15);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.masterGain);

        osc.start(now + idx * 0.09);
        osc.stop(now + dur * 1.2);
      });

      this.step += 1;
    };

    triggerPad();
    const ms = Math.max(1800, Math.round((60 / bpm) * 3200));
    this.intervalId = window.setInterval(triggerPad, ms);
  }

  setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)) * 0.18, this.ctx.currentTime, 0.08);
    }
  }

  stop() {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export const synthAudio = new SynthAudioEngine();
