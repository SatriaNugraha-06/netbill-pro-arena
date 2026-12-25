class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private beep(
    freq = 880,
    duration = 0.16,
    type: OscillatorType = 'sine',
    volume = 0.14
  ) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Ignore browser autoplay restrictions until user gesture
    }
  }

  playWarning() {
    this.beep(784, 0.15, 'triangle', 0.16);
    setTimeout(() => this.beep(659, 0.22, 'triangle', 0.16), 180);
  }

  playExpired() {
    this.beep(988, 0.18, 'square', 0.12);
    setTimeout(() => this.beep(784, 0.18, 'square', 0.12), 200);
    setTimeout(() => this.beep(988, 0.28, 'square', 0.14), 400);
  }

  playSuccess() {
    this.beep(587, 0.1, 'sine', 0.12);
    setTimeout(() => this.beep(880, 0.16, 'sine', 0.14), 110);
  }
}

export const soundEngine = new SoundEngine();
