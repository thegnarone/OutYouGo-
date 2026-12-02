// Tiny procedural audio: soft piano, birdsong, a space pad and sound effects, all
// synthesized with WebAudio so the game ships with no audio files. Swap in real
// recordings later by replacing setMood() and sfx().
import { Save } from './Save';

type Mood = 'none' | 'home' | 'yard' | 'dusk' | 'space';

const SCALES: Record<string, number[]> = {
  home: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
  yard: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99],
  dusk: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  space: [207.65, 233.08, 311.13, 349.23, 415.3, 466.16, 622.25, 698.46],
};

class AudioImpl {
  ctx?: AudioContext;
  private master?: GainNode;
  private echo?: GainNode;
  private mood: Mood = 'none';
  private timer?: number;
  private step = 0;
  private idx = 3;
  private pad?: { osc: OscillatorNode[]; gain: GainNode };
  muted = false;

  /** call from a user gesture */
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.5;
        this.master.connect(this.ctx.destination);
        const delay = this.ctx.createDelay(1);
        delay.delayTime.value = 0.36;
        const fb = this.ctx.createGain();
        fb.gain.value = 0.32;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        this.echo = this.ctx.createGain();
        this.echo.gain.value = 0.35;
        this.echo.connect(delay);
        delay.connect(lp);
        lp.connect(fb);
        fb.connect(delay);
        lp.connect(this.master);
        this.muted = Save.data.muted;
        this.master.gain.value = this.muted ? 0 : 0.5;
        this.timer = window.setInterval(() => this.tick(), 300);
      } catch {
        this.ctx = undefined;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m: boolean) {
    this.muted = m;
    Save.setMuted(m);
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.05);
  }

  setMood(m: Mood) {
    if (m === this.mood) return;
    this.mood = m;
    this.step = 0;
    this.stopPad();
    if (m === 'space') this.startPad();
  }

  private startPad() {
    if (!this.ctx || !this.master) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.05, this.ctx.currentTime, 2);
    gain.connect(this.master);
    const osc = [103.83, 155.56, 207.65].map((f, i) => {
      const o = this.ctx!.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = i * 4;
      o.connect(gain);
      o.start();
      return o;
    });
    this.pad = { osc, gain };
  }
  private stopPad() {
    if (!this.pad || !this.ctx) return;
    const p = this.pad;
    p.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
    setTimeout(() => p.osc.forEach((o) => o.stop()), 2500);
    this.pad = undefined;
  }

  private tick() {
    if (!this.ctx || this.mood === 'none' || this.ctx.state !== 'running') return;
    if (this.mood === 'space' && !this.pad) this.startPad();
    this.step++;
    const scale = SCALES[this.mood];
    const slow = this.mood === 'space' || this.mood === 'dusk';
    const every = slow ? 3 : 2;
    if (this.step % every === 0 && Math.random() < (slow ? 0.6 : 0.68)) {
      this.idx = Math.max(0, Math.min(scale.length - 1, this.idx + Math.round((Math.random() - 0.5) * 4)));
      this.piano(scale[this.idx], 0, slow ? 2.6 : 1.8, 0.11);
      if (Math.random() < 0.18) this.piano(scale[Math.max(0, this.idx - 2)], 0.15, 1.6, 0.07);
    }
    if (this.step % (every * 8) === 0) {
      this.piano(scale[0] / 2, 0, 3.2, 0.1);
      this.piano(scale[3] / 2, 0.02, 3.0, 0.06);
    }
    if ((this.mood === 'yard' || this.mood === 'home') && Math.random() < (this.mood === 'yard' ? 0.07 : 0.02)) this.bird();
    if (this.mood === 'dusk' && Math.random() < 0.1) this.cricket();
  }

  private env(t0: number, dur: number, vol: number, attack = 0.012) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    g.connect(this.master!);
    if (this.echo) g.connect(this.echo);
    return g;
  }
  private tone(freq: number, delay: number, dur: number, vol: number, type: OscillatorType = 'sine', toFreq?: number, attack?: number) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t0 + dur);
    o.connect(this.env(t0, dur, vol, attack));
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  private piano(freq: number, delay: number, dur: number, vol: number) {
    this.tone(freq, delay, dur, vol, 'triangle');
    this.tone(freq * 2, delay, dur * 0.5, vol * 0.25, 'sine');
    this.tone(freq * 3, delay, dur * 0.25, vol * 0.08, 'sine');
  }
  private noise(delay: number, dur: number, vol: number, filter: BiquadFilterType, freq: number) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    src.connect(f);
    f.connect(this.env(t0, dur, vol, 0.01));
    src.start(t0);
  }
  private bird() {
    const base = 2200 + Math.random() * 1400;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) this.tone(base, i * 0.13, 0.09, 0.03, 'sine', base * (1.15 + Math.random() * 0.3));
  }
  private cricket() {
    for (let i = 0; i < 3; i++) this.tone(4200, i * 0.07, 0.04, 0.012, 'sine');
  }

  sfx(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case 'pickup':
        this.tone(660, 0, 0.18, 0.12, 'triangle');
        this.tone(880, 0.09, 0.22, 0.12, 'triangle');
        this.tone(1320, 0.18, 0.4, 0.1, 'triangle');
        break;
      case 'star':
        this.tone(1175, 0, 0.5, 0.1, 'triangle');
        this.tone(1568, 0.08, 0.6, 0.08, 'sine');
        break;
      case 'jump':
        this.tone(330, 0, 0.14, 0.05, 'sine', 520);
        break;
      case 'bounce':
        this.tone(180, 0, 0.35, 0.12, 'sine', 620);
        break;
      case 'splash':
        this.noise(0, 0.3, 0.1, 'lowpass', 1400);
        this.tone(500, 0, 0.12, 0.04, 'sine', 240);
        break;
      case 'bark':
        this.tone(210, 0, 0.11, 0.16, 'sawtooth', 130);
        this.noise(0, 0.09, 0.06, 'bandpass', 700);
        this.tone(230, 0.2, 0.12, 0.16, 'sawtooth', 140);
        this.noise(0.2, 0.09, 0.06, 'bandpass', 700);
        break;
      case 'giggle':
        [820, 980, 900, 1080].forEach((f, i) => this.tone(f, i * 0.09, 0.08, 0.06, 'sine', f * 1.12));
        break;
      case 'whistle':
        this.tone(1300, 0, 0.18, 0.06, 'sine', 1900);
        this.tone(1900, 0.2, 0.25, 0.06, 'sine', 1500);
        break;
      case 'poof':
        this.noise(0, 0.25, 0.08, 'lowpass', 600);
        break;
      case 'bonk':
        this.tone(260, 0, 0.2, 0.14, 'sine', 120);
        break;
      case 'sizzle':
        this.noise(0, 0.5, 0.025, 'highpass', 4000);
        break;
      case 'flip':
        this.tone(400, 0, 0.25, 0.07, 'sine', 900);
        break;
      case 'cheer':
        [523, 659, 784, 1047].forEach((f, i) => this.piano(f, i * 0.12, 0.9, 0.12));
        break;
      case 'meow':
        this.tone(700, 0, 0.3, 0.06, 'triangle', 480);
        break;
      case 'sneeze':
        this.noise(0, 0.16, 0.12, 'bandpass', 1800);
        break;
      case 'dig':
        this.noise(0, 0.1, 0.05, 'lowpass', 900);
        break;
      case 'select':
        this.tone(700, 0, 0.1, 0.06, 'triangle');
        break;
      case 'nope':
        this.tone(330, 0, 0.14, 0.06, 'triangle', 290);
        break;
      case 'launch':
        this.noise(0, 1.4, 0.1, 'lowpass', 500);
        this.tone(120, 0, 1.4, 0.1, 'sine', 600);
        break;
      case 'dinner':
        [659, 523, 659, 523].forEach((f, i) => this.piano(f, i * 0.28, 1.2, 0.13));
        break;
    }
  }
}

export const Audio = new AudioImpl();
