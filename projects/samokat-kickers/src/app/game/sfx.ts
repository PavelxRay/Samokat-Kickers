export type SoundName =
  | 'jump'
  | 'collect'
  | 'golden'
  | 'combo'
  | 'hazard'
  | 'fall'
  | 'start'
  | 'prize'
  | 'record';

const STORAGE_KEY = 'samokat-kickers:muted';
const MASTER_GAIN = 0.5;

type AudioContextCtor = typeof AudioContext;

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private mutedState = false;

  constructor() {
    try {
      this.mutedState = localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      this.mutedState = false;
    }
  }

  get isMuted(): boolean {
    return this.mutedState;
  }

  unlock(): void {
    if (!this.ctx) {
      const ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
      if (!ctor) {
        return;
      }
      this.ctx = new ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.mutedState ? 0 : MASTER_GAIN;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  toggle(): boolean {
    this.setMuted(!this.mutedState);
    return this.mutedState;
  }

  setMuted(muted: boolean): void {
    this.mutedState = muted;
    try {
      localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, this.ctx.currentTime, 0.01);
    }
  }

  play(name: SoundName): void {
    if (this.mutedState || !this.ctx || !this.master) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    switch (name) {
      case 'jump':
        this.tone(520, 0.09, 'triangle', 0.09, 0, 820);
        break;
      case 'collect':
        this.tone(880, 0.06, 'sine', 0.08);
        this.tone(1320, 0.09, 'sine', 0.07, 0.055);
        break;
      case 'golden':
        [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
          this.tone(freq, 0.12, 'triangle', 0.08, i * 0.055);
        });
        break;
      case 'combo':
        this.tone(660, 0.1, 'triangle', 0.07, 0.06);
        this.tone(990, 0.12, 'triangle', 0.07, 0.13);
        break;
      case 'hazard':
        this.tone(220, 0.35, 'sawtooth', 0.12, 0, 60);
        this.noise(0.18, 0.12, 1200);
        break;
      case 'fall':
        this.tone(440, 0.5, 'sine', 0.1, 0, 110);
        break;
      case 'start':
        this.tone(330, 0.12, 'triangle', 0.08, 0, 660);
        this.tone(660, 0.14, 'triangle', 0.06, 0.1);
        break;
      case 'prize':
        this.tone(880, 0.12, 'sine', 0.08);
        this.tone(1174.7, 0.16, 'sine', 0.08, 0.09);
        break;
      case 'record':
        [784, 988, 1175, 1568].forEach((freq, i) => {
          this.tone(freq, 0.16, 'sine', 0.07, i * 0.07);
        });
        break;
    }
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gain: number,
    delay = 0,
    freqEnd?: number
  ): void {
    if (!this.ctx || !this.master) {
      return;
    }
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private noise(duration: number, gain: number, filterFreq: number): void {
    if (!this.ctx || !this.master) {
      return;
    }
    const now = this.ctx.currentTime;
    const buffer = this.ctx.createBuffer(
      1,
      Math.ceil(this.ctx.sampleRate * duration),
      this.ctx.sampleRate
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter).connect(g).connect(this.master);
    src.start(now);
    src.stop(now + duration);
  }
}
