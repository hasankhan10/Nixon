// Studio-grade Web Audio API synth with master compressor & warm Stake-style envelopes

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  private getBus(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.85;
      comp.connect(gain).connect(this.ctx.destination);
      this.master = comp;
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.master ? { ctx: this.ctx, out: this.master } : null;
  }

  private getNoise(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }

  // Soft tactile mechanical switch (zero harsh beep)
  playClick() {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(85, t + 0.028);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.03);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.032);
  }

  // Crisp matte slider tick
  playSlider() {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1800, t);
    bp.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.015);
    noise.connect(bp).connect(g).connect(out);
    noise.start(t);
    noise.stop(t + 0.016);
  }

  // Confident Stake-style bet lock-in (sub thump + muted marimba pluck)
  playBet() {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    // Warm sub pulse
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(135, t);
    sub.frequency.exponentialRampToValueAtTime(62, t + 0.07);
    subG.gain.setValueAtTime(0.14, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    sub.connect(subG).connect(out);
    sub.start(t);
    sub.stop(t + 0.085);

    // Soft pluck overtone
    const pluck = ctx.createOscillator();
    const pluckG = ctx.createGain();
    pluck.type = "triangle";
    pluck.frequency.setValueAtTime(440, t);
    pluck.frequency.exponentialRampToValueAtTime(587.33, t + 0.055);
    pluckG.gain.setValueAtTime(0.001, t);
    pluckG.gain.linearRampToValueAtTime(0.07, t + 0.006);
    pluckG.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    pluck.connect(pluckG).connect(out);
    pluck.start(t);
    pluck.stop(t + 0.12);
  }

  // Velvet ascending crystal chime (rises cleanly with streak)
  playDiamond(streak: number) {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    // Pentatonic-inspired smooth climb
    const base = 493.88 * Math.pow(1.05946, Math.min(streak - 1, 18));

    [
      { mult: 1, amp: 0.12, dur: 0.24 },
      { mult: 1.5, amp: 0.045, dur: 0.2 },
      { mult: 2, amp: 0.035, dur: 0.16 },
    ].forEach(({ mult, amp, dur }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base * mult, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    });
  }

  // Deep cinematic thud + warm lowpassed bust rumble (no harsh buzz)
  playMine() {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(115, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 0.34);
    subG.gain.setValueAtTime(0.28, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    sub.connect(subG).connect(out);
    sub.start(t);
    sub.stop(t + 0.38);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoise(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(480, t);
    lp.frequency.exponentialRampToValueAtTime(75, t + 0.28);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.2, t);
    nG.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    noise.connect(lp).connect(nG).connect(out);
    noise.start(t);
    noise.stop(t + 0.32);
  }

  // Lush warm major-9th cashout harp arpeggio
  playCashout() {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];

    chord.forEach((freq, i) => {
      const start = t + i * 0.042;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.09, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, start + 0.36);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  // Crisp double-coin shimmer for wallet top-up
  playTopUp() {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    [1046.5, 1567.98].forEach((freq, i) => {
      const start = t + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.08, start + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, start + 0.22);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }
}

export const sound = new SoundEngine();
