/**
 * Lightweight Web Audio synthesizer for festive tactile game feedback.
 * Zero external audio files — works 100% offline.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    options?: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      endFreq?: number;
    }
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + (options?.delay ?? 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = options?.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (options?.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(options.endFreq, now + duration);
    }
    const peak = options?.gain ?? 0.14;
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(peak, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(540, 0.06, { type: 'sine', gain: 0.08, endFreq: 680 });
  }

  sleighLaunch() {
    this.tone(280, 0.13, { type: 'triangle', gain: 0.14, endFreq: 560 });
    this.tone(660, 0.1, { type: 'sine', gain: 0.07, delay: 0.06, endFreq: 880 });
  }

  blocked() {
    this.tone(170, 0.09, { type: 'sawtooth', gain: 0.08, endFreq: 130 });
    this.tone(135, 0.11, { type: 'sawtooth', gain: 0.07, delay: 0.08, endFreq: 105 });
  }

  elfBoard(comboIndex = 0) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5];
    const freq = notes[comboIndex % notes.length];
    this.tone(freq, 0.08, { type: 'sine', gain: 0.08, delay: Math.min(comboIndex * 0.032, 0.22) });
  }

  sleighDepart() {
    this.tone(659.25, 0.14, { type: 'triangle', gain: 0.12 });
    this.tone(783.99, 0.14, { type: 'triangle', gain: 0.12, delay: 0.07 });
    this.tone(1046.5, 0.24, { type: 'sine', gain: 0.11, delay: 0.14 });
  }

  booster() {
    this.tone(440, 0.1, { type: 'triangle', gain: 0.1 });
    this.tone(659.25, 0.12, { type: 'triangle', gain: 0.1, delay: 0.05 });
    this.tone(880, 0.18, { type: 'sine', gain: 0.1, delay: 0.11 });
  }

  win() {
    const melody = [
      [523.25, 0],
      [659.25, 0.09],
      [783.99, 0.18],
      [1046.5, 0.28],
      [987.77, 0.42],
      [1046.5, 0.52],
    ];
    for (const [f, d] of melody) {
      this.tone(f, d === 0.52 ? 0.36 : 0.16, { type: 'triangle', gain: 0.13, delay: d });
    }
  }

  lose() {
    this.tone(330, 0.18, { type: 'triangle', gain: 0.12, endFreq: 290 });
    this.tone(262, 0.22, { type: 'triangle', gain: 0.12, delay: 0.16, endFreq: 220 });
    this.tone(196, 0.32, { type: 'sine', gain: 0.1, delay: 0.34, endFreq: 165 });
  }
}

export const sound = new SoundEngine();
