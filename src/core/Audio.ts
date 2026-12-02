// Tiny procedural audio: slow, low, warm chord loops and soft sound effects, all
// synthesized with WebAudio so the game ships with no audio files. Swap in real
// recordings later by replacing setMood() and sfx().
import { Save } from './Save';

type Mood = 'none' | 'home' | 'yard' | 'dusk' | 'space';

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Each mood is a slow four-chord loop: a warm pad, a soft bass and a low felt-piano figure. */
interface Song {
  bpm: number;
  /** chord voicings as MIDI notes, low to high */
  chords: number[][];
  /** eighth-note figures: index into the chord voicing, -1 = rest */
  figures: number[][];
  pad: number;
}
const SONGS: Record<string, Song> = {
  home: { bpm: 76, chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62]], figures: [[1, -1, 2, 3, -1, 2, -1, -1], [2, -1, 3, -1, 2, 1, -1, -1], [1, 2, -1, 3, -1, -1, 2, -1], [3, -1, 2, -1, 1, -1, -1, -1]], pad: 0.05 },
  yard: { bpm: 88, chords: [[43, 55, 59, 62], [40, 52, 55, 59], [48, 55, 60, 64], [50, 54, 57, 62]], figures: [[1, 2, 3, -1, 2, -1, 1, -1], [2, -1, 3, 2, -1, 1, -1, -1], [1, -1, 2, 3, 2, -1, -1, -1], [3, 2, -1, 1, -1, 2, -1, -1]], pad: 0.045 },
  dusk: { bpm: 62, chords: [[45, 52, 57, 60], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]], figures: [[1, -1, -1, 2, -1, 3, -1, -1], [2, -1, -1, 1, -1, -1, -1, -1], [3, -1, 2, -1, -1, 1, -1, -1], [1, -1, -1, -1, 2, -1, -1, -1]], pad: 0.06 },
  space: { bpm: 56, chords: [[44, 51, 56, 60], [41, 53, 56, 60], [37, 49, 53, 56], [39, 51, 55, 58]], figures: [[2, -1, -1, 3, -1, -1, -1, -1], [-1, -1, 1, -1, -1, 2, -1, -1], [3, -1, -1, -1, 2, -1, -1, -1], [-1, 1, -1, -1, 2, -1, -1, -1]], pad: 0.085 },
};

class AudioImpl {
  ctx?: AudioContext;
  private master?: GainNode;
  private echo?: GainNode;
  private mood: Mood = 'none';
  private timer?: number;
  private step = 0;
  private nextAt = 0;
  private music?: BiquadFilterNode;
  muted = false;

  /** call from a user gesture */
  unlock() {
    if (!this.ctx) {
      try {
        // play even when the tablet's silent switch or mute is on (newer iOS)
        try {
          const as = (navigator as any).audioSession;
          if (as) as.type = 'playback';
        } catch {
          /* not supported */
        }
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
        lp.frequency.value = 1300;
        this.echo = this.ctx.createGain();
        this.echo.gain.value = 0.28;
        this.echo.connect(delay);
        delay.connect(lp);
        lp.connect(fb);
        fb.connect(delay);
        lp.connect(this.master);
        // music goes through a low-pass so nothing in it is ever shrill
        this.music = this.ctx.createBiquadFilter();
        this.music.type = 'lowpass';
        this.music.frequency.value = 1500;
        this.music.Q.value = 0.3;
        this.music.connect(this.master);
        this.muted = Save.data.muted;
        this.master.gain.value = this.muted ? 0 : 0.5;
        this.timer = window.setInterval(() => this.tick(), 90);
      } catch {
        this.ctx = undefined;
      }
    }
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      // iPad and iPhone: a silent blip inside the tap is what actually opens the audio output
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.ctx.createBuffer(1, 1, 22050);
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {
        /* ignore */
      }
    }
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
    this.nextAt = 0;
  }

  /** schedule the music a little ahead of time, one eighth note at a time */
  private tick() {
    if (!this.ctx || !this.music || this.mood === 'none' || this.ctx.state !== 'running') return;
    const song = SONGS[this.mood];
    const eighth = 30 / song.bpm;
    const now = this.ctx.currentTime;
    if (this.nextAt < now) this.nextAt = now + 0.08;
    while (this.nextAt < now + 0.35) {
      const t = this.nextAt;
      const bar = Math.floor(this.step / 8) % 4;
      const pos = this.step % 8;
      const chord = song.chords[bar];
      const loop = Math.floor(this.step / 32);
      if (pos === 0) {
        // pad: the whole chord swelling in and out over the bar
        const len = eighth * 8;
        chord.forEach((m, i) => this.voice(hz(m + (i === 0 ? 12 : 0)), t, len * 1.25, song.pad * (i === 0 ? 0.8 : 1), 'triangle', len * 0.4, i * 5 - 6));
        this.voice(hz(chord[0]), t, len * 0.95, 0.11, 'sine', 0.06, 0);
      }
      if (pos === 4 && this.mood !== 'space' && this.mood !== 'dusk') this.voice(hz(chord[1] - 12), t, eighth * 3.4, 0.06, 'sine', 0.05, 0);
      // felt piano: the figure changes every time round so it does not grind
      const fig = song.figures[(bar + loop) % song.figures.length];
      const n = fig[pos];
      if (n >= 0 && !(loop % 4 === 3 && bar === 3 && pos > 2)) {
        const f = hz(chord[n] + 12);
        const dur = eighth * (this.mood === 'space' ? 9 : 5);
        this.voice(f, t + Math.random() * 0.012, dur, 0.085 * (pos === 0 ? 1.15 : 0.9), 'sine', 0.012, 0, true);
        this.voice(f * 2, t, dur * 0.4, 0.012, 'sine', 0.012, 0, true);
      }
      this.step++;
      this.nextAt += eighth;
    }
    if (this.mood === 'yard' && Math.random() < 0.004) this.bird();
  }

  /** one music note through the soft music bus */
  private voice(freq: number, t0: number, dur: number, vol: number, type: OscillatorType, attack: number, detune: number, echo = false) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    g.connect(this.music!);
    if (echo && this.echo) g.connect(this.echo);
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    o.connect(g);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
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
    this.tone(freq, delay, dur, vol, 'sine');
    this.tone(freq * 2, delay, dur * 0.5, vol * 0.12, 'sine');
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
    const base = 1500 + Math.random() * 500;
    for (let i = 0; i < 2; i++) this.tone(base, i * 0.16, 0.1, 0.01, 'sine', base * 1.12);
  }

  sfx(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case 'pickup':
        this.tone(392, 0, 0.22, 0.1, 'sine');
        this.tone(494, 0.09, 0.26, 0.1, 'sine');
        this.tone(587, 0.18, 0.5, 0.09, 'sine');
        break;
      case 'star':
        this.tone(523, 0, 0.5, 0.08, 'sine');
        this.tone(784, 0.08, 0.6, 0.05, 'sine');
        break;
      case 'jump':
        this.noise(0, 0.12, 0.035, 'lowpass', 520);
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
        [520, 620, 560, 660].forEach((f, i) => this.tone(f, i * 0.09, 0.08, 0.035, 'sine', f * 1.1));
        break;
      case 'whistle':
        this.tone(700, 0, 0.16, 0.04, 'sine', 980);
        this.tone(980, 0.18, 0.22, 0.04, 'sine', 820);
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
        this.tone(300, 0, 0.25, 0.06, 'sine', 560);
        break;
      case 'cheer':
        [262, 330, 392, 523].forEach((f, i) => this.piano(f, i * 0.12, 0.9, 0.11));
        break;
      case 'meow':
        this.tone(560, 0, 0.3, 0.045, 'sine', 400);
        break;
      case 'sneeze':
        this.noise(0, 0.16, 0.12, 'bandpass', 1800);
        break;
      case 'dig':
        this.noise(0, 0.1, 0.05, 'lowpass', 900);
        break;
      case 'select':
        this.tone(330, 0, 0.09, 0.04, 'sine');
        break;
      case 'nope':
        this.tone(330, 0, 0.14, 0.06, 'triangle', 290);
        break;
      case 'launch':
        this.noise(0, 1.4, 0.1, 'lowpass', 500);
        this.tone(120, 0, 1.4, 0.1, 'sine', 600);
        break;
      case 'dinner':
        [392, 330, 392, 330].forEach((f, i) => this.piano(f, i * 0.28, 1.2, 0.12));
        break;
    }
  }
}

export const Audio = new AudioImpl();
