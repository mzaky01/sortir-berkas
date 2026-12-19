/** Efek suara dibuat langsung dengan Web Audio, jadi tidak ada file suara yang perlu diunduh. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  constructor(public muted = false) {}

  /** Harus dipanggil dari aksi pengguna (klik/sentuh) agar browser mengizinkan suara. */
  unlock(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      this.master.connect(this.ctx.destination);
      this.noise = this.makeNoise();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  pick(): void {
    this.paper(0.07, 2400, 0.35);
  }

  file(multiplier: number): void {
    this.paper(0.05, 1500, 0.25);
    this.tone({ type: 'sine', from: 150, to: 55, duration: 0.12, gain: 0.7 });
    this.tone({ type: 'triangle', from: 880 + multiplier * 110, duration: 0.16, gain: 0.18, delay: 0.03 });
  }

  wrong(): void {
    this.tone({ type: 'square', from: 220, duration: 0.14, gain: 0.16, lowpass: 900 });
    this.tone({ type: 'square', from: 160, duration: 0.22, gain: 0.16, lowpass: 900, delay: 0.13 });
  }

  bell(): void {
    this.tone({ type: 'sine', from: 1320, duration: 1.1, gain: 0.22 });
    this.tone({ type: 'sine', from: 1980, duration: 0.8, gain: 0.08 });
  }

  over(): void {
    this.tone({ type: 'sawtooth', from: 330, to: 110, duration: 0.7, gain: 0.14, lowpass: 1200 });
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || !this.master) return null;
    return this.ctx;
  }

  private makeNoise(): AudioBuffer | null {
    if (!this.ctx) return null;
    const length = Math.floor(this.ctx.sampleRate * 0.3);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private paper(duration: number, freq: number, gain: number): void {
    const ctx = this.ready();
    if (!ctx || !this.noise || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const amp = ctx.createGain();
    const t = ctx.currentTime;
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(t, Math.random() * 0.2, duration);
  }

  private tone(opts: {
    type: OscillatorType;
    from: number;
    to?: number;
    duration: number;
    gain: number;
    delay?: number;
    lowpass?: number;
  }): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.from, t);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + opts.duration);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(opts.gain, t + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + opts.duration);
    let node: AudioNode = osc;
    if (opts.lowpass) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = opts.lowpass;
      node = osc.connect(filter);
    }
    node.connect(amp).connect(this.master);
    osc.start(t);
    osc.stop(t + opts.duration + 0.05);
  }
}
