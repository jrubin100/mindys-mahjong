// Authentic synthesized Bakelite / Bamboo Mahjong tile audio — zero external MP3s needed

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.06);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
      }
      this.noiseBuf = buf;
    }
    return this.ctx;
  }

  /** Realistic weighty acrylic/bamboo Mahjong tile clack (filtered impact burst + woody body) */
  public clack(pitch = 1.0, volume = 0.22) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuf) return;
    const now = ctx.currentTime;

    // 1. Crisp percussive tile-on-tile / felt impact noise burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200 * pitch, now);
    filter.Q.setValueAtTime(2.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(volume * 0.9, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // 2. Warm hollow Bakelite body resonance
    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(760 * pitch, now);
    body.frequency.exponentialRampToValueAtTime(240 * pitch, now + 0.042);

    bGain.gain.setValueAtTime(volume * 0.72, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

    body.connect(bGain);
    bGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.055);

    // 3. Subtle bright ceramic overtone click
    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(2450 * pitch, now);
    ping.frequency.exponentialRampToValueAtTime(1400 * pitch, now + 0.018);

    pGain.gain.setValueAtTime(volume * 0.28, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    ping.connect(pGain);
    pGain.connect(ctx.destination);
    ping.start(now);
    ping.stop(now + 0.026);
  }

  /** Crisp light tap when lifting a tile on the wooden rack */
  public select() {
    this.clack(1.32, 0.16);
  }

  /** Bright upward click when drawing a fresh tile from the Wall */
  public draw() {
    this.clack(1.18, 0.2);
    setTimeout(() => this.clack(1.42, 0.12), 45);
  }

  /** Weighty resonant tile clack onto the felt table */
  public discard() {
    this.clack(0.84, 0.26);
  }

  /** Satisfying rapid wooden rack-sort riffle */
  public sortRiffle() {
    if (!this.enabled) return;
    [0, 38, 76, 114, 152].forEach((ms, i) => {
      setTimeout(() => this.clack(1.0 + i * 0.09, 0.13), ms);
    });
  }

  /** Authentic Mahjong tile-shuffle cascade for deals & Charleston passes */
  public shuffle() {
    if (!this.enabled) return;
    [0, 58, 118, 175, 240].forEach((ms, i) => {
      setTimeout(() => this.clack(0.92 + (i % 3) * 0.12, 0.19), ms);
    });
  }

  /** Sparkling arpeggio when grabbing a free Joker via Joker Exchange */
  public jokerSwap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.clack(1.15, 0.18);
    const now = ctx.currentTime;
    [587.33, 783.99, 987.77, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.04 + i * 0.065);
      gain.gain.setValueAtTime(0.001, now + 0.04 + i * 0.065);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.06 + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34 + i * 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.04 + i * 0.065);
      osc.stop(now + 0.38 + i * 0.065);
    });
  }

  /** Warm pleasant chime for correct answers / good calls */
  public success() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.4);
    });
  }

  /** Celebratory chord fanfare for MAH JONGG! */
  public mahJongg() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.001, now + i * 0.085);
      gain.gain.linearRampToValueAtTime(0.14, now + i * 0.085 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.62);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.66);
    });
  }

  /** Gentle low double-tap for Coach nudges */
  public nudge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(265, now + 0.15);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}

export const sound = new SoundEngine();
