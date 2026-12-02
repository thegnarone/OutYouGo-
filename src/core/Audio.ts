// Procedural audio, all synthesized with WebAudio so the game ships with no audio files.
//
// Music: a small band per place. A warm string pad (detuned saws through a slowly breathing
// low-pass), a round bass, an FM electric piano playing the figures, and on the daytime
// songs a soft kick and brushed shaker that come in once the song has settled. Everything
// sits in a generated room reverb and through a gentle compressor, and the music bus is
// low-passed so nothing is ever shrill.
// Ambience: wind and birds in the yard, a hush and the odd owl at dusk, a low hum in space.
// Swap in real recordings later by replacing setMood() and sfx().
import { Save } from './Save';

type Mood = 'none' | 'home' | 'yard' | 'dusk' | 'space';

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Song {
  bpm: number;
  /** chord voicings as MIDI notes, low to high */
  chords: number[][];
  /** eighth-note figures: index into the chord voicing, -1 = rest */
  figures: number[][];
  pad: number;
  drums: boolean;
  /** extra swing on the off beats, in fractions of an eighth */
  swing: number;
}
const SONGS: Record<string, Song> = {
  home: { bpm: 76, swing: 0.12, drums: true, chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62]], figures: [[1, -1, 2, 3, -1, 2, -1, -1], [2, -1, 3, -1, 2, 1, -1, -1], [1, 2, -1, 3, -1, -1, 2, -1], [3, -1, 2, -1, 1, -1, -1, -1]], pad: 0.03 },
  yard: { bpm: 88, swing: 0.1, drums: true, chords: [[43, 55, 59, 62], [40, 52, 55, 59], [48, 55, 60, 64], [50, 54, 57, 62]], figures: [[1, 2, 3, -1, 2, -1, 1, -1], [2, -1, 3, 2, -1, 1, -1, -1], [1, -1, 2, 3, 2, -1, -1, -1], [3, 2, -1, 1, -1, 2, -1, -1]], pad: 0.026 },
  dusk: { bpm: 62, swing: 0, drums: false, chords: [[45, 52, 57, 60], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]], figures: [[1, -1, -1, 2, -1, 3, -1, -1], [2, -1, -1, 1, -1, -1, -1, -1], [3, -1, 2, -1, -1, 1, -1, -1], [1, -1, -1, -1, 2, -1, -1, -1]], pad: 0.034 },
  space: { bpm: 56, swing: 0, drums: false, chords: [[44, 51, 56, 60], [41, 53, 56, 60], [37, 49, 53, 56], [39, 51, 55, 58]], figures: [[2, -1, -1, 3, -1, -1, -1, -1], [-1, -1, 1, -1, -1, 2, -1, -1], [3, -1, -1, -1, 2, -1, -1, -1], [-1, 1, -1, -1, 2, -1, -1, -1]], pad: 0.045 },
};

const VOL = 0.55;

class AudioImpl {
  ctx?: AudioContext;
  private master?: GainNode;
  private verb?: GainNode;
  private music?: BiquadFilterNode;
  private sfxBus?: GainNode;
  private noiseBuf?: AudioBuffer;
  private bed: AudioNode[] = [];
  private bedSrc: AudioScheduledSourceNode[] = [];
  private mood: Mood = 'none';
  private timer?: number;
  private step = 0;
  private nextAt = 0;
  private nextCritter = 0;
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
        const ctx: AudioContext = new AC();
        this.ctx = ctx;
        this.muted = Save.data.muted;
        // master: gentle compression so nothing jumps out, then the volume
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -20;
        comp.knee.value = 18;
        comp.ratio.value = 3;
        comp.attack.value = 0.01;
        comp.release.value = 0.3;
        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : VOL;
        comp.connect(this.master);
        this.master.connect(ctx.destination);
        // a soft room: generated stereo impulse, darkened
        const conv = ctx.createConvolver();
        conv.buffer = this.impulse(2.6);
        const verbOut = ctx.createGain();
        verbOut.gain.value = 0.55;
        const verbLp = ctx.createBiquadFilter();
        verbLp.type = 'lowpass';
        verbLp.frequency.value = 2400;
        this.verb = ctx.createGain();
        this.verb.connect(conv);
        conv.connect(verbLp);
        verbLp.connect(verbOut);
        verbOut.connect(comp);
        // music bus: low-passed so it stays warm
        this.music = ctx.createBiquadFilter();
        this.music.type = 'lowpass';
        this.music.frequency.value = 2600;
        this.music.Q.value = 0.4;
        this.music.connect(comp);
        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = 1;
        this.sfxBus.connect(comp);
        const len = ctx.sampleRate * 2;
        this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.timer = window.setInterval(() => this.tick(), 90);
        if (this.mood !== 'none') this.startBed(this.mood);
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

  private impulse(sec: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // one-pole smoothing darkens the tail as it decays
        const k = 0.25 + 0.6 * t;
        lp = lp * k + (Math.random() * 2 - 1) * (1 - k);
        d[i] = lp * Math.pow(1 - t, 2.6) * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1);
      }
    }
    return buf;
  }

  setMuted(m: boolean) {
    this.muted = m;
    Save.setMuted(m);
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : VOL, this.ctx.currentTime, 0.05);
  }

  setMood(m: Mood) {
    if (m === this.mood) return;
    this.mood = m;
    this.step = 0;
    this.nextAt = 0;
    if (this.ctx) this.startBed(m);
  }

  // ------------------------------------------------------------------ ambience beds

  private startBed(m: Mood) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    // fade out the old bed
    const old = this.bed;
    const oldSrc = this.bedSrc;
    old.forEach((n) => {
      if (n instanceof GainNode) n.gain.setTargetAtTime(0, now, 0.4);
    });
    setTimeout(() => {
      oldSrc.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* already stopped */
        }
      });
      old.forEach((n) => n.disconnect());
    }, 2500);
    this.bed = [];
    this.bedSrc = [];
    this.nextCritter = now + 3;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    this.bed.push(out);
    out.connect(this.sfxBus!);
    const lfo = (target: AudioParam, rate: number, depth: number) => {
      const o = ctx.createOscillator();
      o.frequency.value = rate;
      const g = ctx.createGain();
      g.gain.value = depth;
      o.connect(g);
      g.connect(target);
      o.start();
      this.bedSrc.push(o);
      this.bed.push(g);
    };
    const wind = (freq: number, vol: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf!;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq;
      f.Q.value = 0.6;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(f);
      f.connect(g);
      g.connect(out);
      src.start();
      this.bedSrc.push(src);
      this.bed.push(f, g);
      lfo(g.gain, 0.07, vol * 0.7);
      lfo(f.frequency, 0.05, freq * 0.4);
    };
    if (m === 'yard') {
      wind(520, 0.05);
      out.gain.linearRampToValueAtTime(1, now + 2);
    } else if (m === 'dusk') {
      wind(360, 0.045);
      out.gain.linearRampToValueAtTime(1, now + 2);
    } else if (m === 'space') {
      // a slow, deep hum that breathes
      [55, 82.4, 110.3].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = i === 2 ? 'triangle' : 'sine';
        o.frequency.value = f;
        o.detune.value = i * 4 - 4;
        const g = ctx.createGain();
        g.gain.value = [0.05, 0.03, 0.012][i];
        o.connect(g);
        g.connect(out);
        o.start();
        this.bedSrc.push(o);
        this.bed.push(g);
        lfo(g.gain, 0.05 + i * 0.03, [0.03, 0.02, 0.01][i]);
      });
      out.gain.linearRampToValueAtTime(1, now + 3);
    } else if (m === 'home') {
      wind(240, 0.012);
      out.gain.linearRampToValueAtTime(1, now + 2);
    }
  }

  /** occasional living sounds on top of the bed */
  private critters(now: number) {
    if (now < this.nextCritter) return;
    if (this.mood === 'yard') {
      this.bird();
      this.nextCritter = now + 4 + Math.random() * 7;
    } else if (this.mood === 'dusk') {
      if (Math.random() < 0.5) this.owl();
      else this.crickets();
      this.nextCritter = now + 6 + Math.random() * 8;
    } else this.nextCritter = now + 5;
  }

  private bird() {
    // a short, soft song: two to four little slurred notes
    const base = 1100 + Math.random() * 500;
    const n = 2 + Math.floor(Math.random() * 3);
    const pan = Math.random() * 1.6 - 0.8;
    for (let i = 0; i < n; i++) {
      const f = base * (1 + (Math.random() - 0.4) * 0.25);
      this.tone(f, i * (0.12 + Math.random() * 0.06), 0.09, 0.012, 'sine', f * (1.08 + Math.random() * 0.1), 0.01, pan, 0.5);
    }
  }
  private owl() {
    const pan = Math.random() * 1.2 - 0.6;
    this.tone(392, 0, 0.32, 0.035, 'sine', 370, 0.08, pan, 0.8);
    this.tone(392, 0.48, 0.5, 0.03, 'sine', 360, 0.1, pan, 0.8);
  }
  private crickets() {
    // low and quiet: a few soft chirps, never shrill
    const pan = Math.random() * 1.6 - 0.8;
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) this.tone(1900, k * 0.42 + i * 0.05, 0.035, 0.004, 'sine', undefined, 0.005, pan, 0.4);
  }

  // ------------------------------------------------------------------ music

  /** schedule the music a little ahead of time, one eighth note at a time */
  private tick() {
    if (!this.ctx || !this.music || this.mood === 'none' || this.ctx.state !== 'running') return;
    const song = SONGS[this.mood];
    const eighth = 30 / song.bpm;
    const now = this.ctx.currentTime;
    this.critters(now);
    if (this.nextAt < now) this.nextAt = now + 0.08;
    while (this.nextAt < now + 0.35) {
      const pos = this.step % 8;
      const t = this.nextAt + (pos % 2 ? song.swing * eighth : 0);
      const bar = Math.floor(this.step / 8) % 4;
      const chord = song.chords[bar];
      const loop = Math.floor(this.step / 32);
      const section = loop % 8;
      if (pos === 0) {
        const len = eighth * 8;
        this.pad(chord, t, len, song.pad);
        if (section !== 0 || this.mood === 'space') this.bass(hz(chord[0] - (chord[0] > 45 ? 12 : 0)), t, len * 0.9);
      }
      if (pos === 5 && song.drums && section > 0) this.bass(hz(chord[0] + 7 - (chord[0] > 45 ? 12 : 0)), t, eighth * 2.5, 0.6);
      // drums: soft kick on 1 and 3, brushed shaker on the off beats, a rest every eighth loop
      if (song.drums && section >= 2 && section !== 6) {
        if (pos === 0 || pos === 4) this.kick(t, pos === 0 ? 1 : 0.7);
        if (pos % 2 === 1) this.shaker(t, pos === 3 || pos === 7 ? 1 : 0.6);
        if (pos === 4 && section % 2) this.brush(t);
      }
      // electric piano: the figure changes every time round so it does not grind
      const fig = song.figures[(bar + loop) % song.figures.length];
      const n = fig[pos];
      if (n >= 0 && section !== 0 && !(section === 7 && bar === 3 && pos > 2)) {
        const f = hz(chord[n] + 12);
        const dur = eighth * (this.mood === 'space' ? 9 : 5);
        this.epiano(f, t + Math.random() * 0.01, dur, 0.07 * (pos === 0 ? 1.15 : 0.9), (n - 1.5) * 0.25);
      }
      // a little melody in the upper voice on later passes
      if (section >= 4 && section !== 6 && pos === 6 && bar % 2 === 1) this.epiano(hz(chord[3] + 12), t, eighth * 4, 0.045, 0.3);
      this.step++;
      this.nextAt += eighth;
    }
  }

  private out(t0: number, pan: number, wet: number, bus?: AudioNode) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    let last: AudioNode = g;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      last = p;
    }
    last.connect(bus || this.music!);
    if (wet > 0 && this.verb) {
      const w = ctx.createGain();
      w.gain.value = wet;
      last.connect(w);
      w.connect(this.verb);
    }
    return g;
  }

  /** warm string pad: two detuned saws per note through a low-pass that swells with the bar */
  private pad(chord: number[], t0: number, len: number, vol: number) {
    const ctx = this.ctx!;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.7;
    f.frequency.setValueAtTime(380, t0);
    f.frequency.linearRampToValueAtTime(1100, t0 + len * 0.5);
    f.frequency.linearRampToValueAtTime(420, t0 + len * 1.3);
    const g = this.out(t0, 0, 0.6);
    f.connect(g);
    g.gain.linearRampToValueAtTime(vol, t0 + len * 0.35);
    g.gain.setValueAtTime(vol, t0 + len * 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t0 + len * 1.35);
    chord.forEach((m, i) => {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz(m + (i === 0 ? 12 : 0));
        o.detune.value = det + (i - 1.5) * 2;
        o.connect(f);
        o.start(t0);
        o.stop(t0 + len * 1.4);
      }
    });
  }

  /** round bass: sine with a touch of triangle and a soft pluck */
  private bass(freq: number, t0: number, dur: number, vol = 1) {
    const ctx = this.ctx!;
    const g = this.out(t0, 0, 0.05);
    g.gain.linearRampToValueAtTime(0.16 * vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.07 * vol, t0 + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    for (const [type, v] of [['sine', 1], ['triangle', 0.25]] as [OscillatorType, number][]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const og = ctx.createGain();
      og.gain.value = v;
      o.connect(og);
      og.connect(g);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
  }

  /** FM electric piano: a sine whose brightness blooms on the attack and mellows as it rings */
  private epiano(freq: number, t0: number, dur: number, vol: number, pan = 0, bus?: AudioNode) {
    const ctx = this.ctx!;
    const g = this.out(t0, pan, 0.45, bus);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t0 + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const car = ctx.createOscillator();
    car.frequency.value = freq;
    const mod = ctx.createOscillator();
    mod.frequency.value = freq;
    const idx = ctx.createGain();
    idx.gain.setValueAtTime(freq * 1.6, t0);
    idx.gain.exponentialRampToValueAtTime(freq * 0.12, t0 + 0.5);
    mod.connect(idx);
    idx.connect(car.frequency);
    car.connect(g);
    // a quiet octave-below body
    const body = ctx.createOscillator();
    body.frequency.value = freq / 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.18;
    body.connect(bg);
    bg.connect(g);
    for (const o of [car, mod, body]) {
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
  }

  private kick(t0: number, vol: number) {
    const ctx = this.ctx!;
    const g = this.out(t0, 0, 0.05);
    g.gain.linearRampToValueAtTime(0.2 * vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(120, t0);
    o.frequency.exponentialRampToValueAtTime(42, t0 + 0.16);
    o.connect(g);
    o.start(t0);
    o.stop(t0 + 0.3);
  }
  private noiseHit(t0: number, dur: number, vol: number, type: BiquadFilterType, freq: number, pan = 0, wet = 0.15, bus?: AudioNode, q = 0.8) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf!;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.out(t0, pan, wet, bus);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.01, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + dur + 0.05);
  }
  private shaker(t0: number, vol: number) {
    this.noiseHit(t0, 0.07, 0.016 * vol, 'bandpass', 2600, 0.25, 0.1);
  }
  private brush(t0: number) {
    this.noiseHit(t0, 0.22, 0.02, 'bandpass', 1500, -0.2, 0.3);
  }

  // ------------------------------------------------------------------ sound effects

  private tone(freq: number, delay: number, dur: number, vol: number, type: OscillatorType = 'sine', toFreq?: number, attack = 0.012, pan = 0, wet = 0.25) {
    if (!this.ctx || !this.sfxBus) return;
    const t0 = this.ctx.currentTime + delay;
    const g = this.out(t0, pan, wet, this.sfxBus);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t0 + dur);
    if (type !== 'sine') {
      // soften anything with harmonics
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = Math.min(2400, freq * 4);
      o.connect(f);
      f.connect(g);
    } else o.connect(g);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  /** bell-like FM chime for rewards */
  private chime(freq: number, delay: number, dur: number, vol: number, pan = 0) {
    if (!this.ctx || !this.sfxBus) return;
    this.epiano(freq, this.ctx.currentTime + delay, dur, vol, pan, this.sfxBus);
  }
  private noise(delay: number, dur: number, vol: number, filter: BiquadFilterType, freq: number, q = 0.8) {
    if (!this.ctx || !this.sfxBus) return;
    this.noiseHit(this.ctx.currentTime + delay, dur, vol, filter, freq, 0, 0.15, this.sfxBus, q);
  }

  sfx(name: string) {
    if (!this.ctx || !this.noiseBuf) return;
    switch (name) {
      case 'pickup':
        [67, 71, 74, 79].forEach((m, i) => this.chime(hz(m), i * 0.075, 0.9, 0.11, -0.3 + i * 0.2));
        break;
      case 'star':
        this.chime(hz(72), 0, 0.9, 0.1, -0.2);
        this.chime(hz(79), 0.07, 1.1, 0.07, 0.2);
        break;
      case 'jump':
        this.noise(0, 0.1, 0.05, 'lowpass', 700);
        this.tone(200, 0, 0.12, 0.04, 'sine', 320, 0.005, 0, 0.05);
        break;
      case 'bounce':
        this.tone(160, 0, 0.4, 0.14, 'sine', 560, 0.01);
        this.chime(hz(67), 0.05, 0.5, 0.05);
        break;
      case 'splash':
        this.noise(0, 0.35, 0.12, 'lowpass', 1600);
        this.noise(0.05, 0.25, 0.05, 'bandpass', 900, 2);
        this.tone(420, 0, 0.14, 0.04, 'sine', 200);
        break;
      case 'bark':
        // a chesty woof: falling tone through a vocal formant, plus breath
        for (const d of [0, 0.22]) {
          this.tone(190, d, 0.14, 0.18, 'sawtooth', 115, 0.008);
          this.tone(380, d, 0.1, 0.05, 'triangle', 240, 0.008);
          this.noise(d, 0.1, 0.06, 'bandpass', 650, 2);
        }
        break;
      case 'giggle':
        [62, 65, 63, 67].forEach((m, i) => this.tone(hz(m + 12), i * 0.085, 0.08, 0.04, 'sine', hz(m + 13), 0.01, 0, 0.2));
        break;
      case 'whistle':
        this.tone(640, 0, 0.16, 0.035, 'sine', 900);
        this.tone(900, 0.18, 0.22, 0.035, 'sine', 760);
        break;
      case 'poof':
        this.noise(0, 0.35, 0.1, 'lowpass', 700);
        break;
      case 'bonk':
        this.tone(240, 0, 0.22, 0.15, 'sine', 110, 0.004);
        this.noise(0, 0.05, 0.05, 'lowpass', 900);
        break;
      case 'sizzle':
        this.noise(0, 0.6, 0.02, 'bandpass', 3000, 0.6);
        break;
      case 'flip':
        this.noise(0, 0.12, 0.05, 'bandpass', 900, 1.2);
        this.tone(280, 0, 0.25, 0.06, 'sine', 520);
        break;
      case 'cheer':
        [60, 64, 67, 72].forEach((m, i) => this.chime(hz(m), i * 0.11, 1.4, 0.1, -0.3 + i * 0.2));
        this.chime(hz(48), 0, 1.6, 0.08);
        break;
      case 'meow':
        this.tone(520, 0, 0.32, 0.045, 'triangle', 380, 0.05);
        break;
      case 'sneeze':
        this.noise(0, 0.08, 0.04, 'bandpass', 1200, 1);
        this.noise(0.1, 0.18, 0.12, 'bandpass', 1600, 1);
        break;
      case 'dig':
        this.noise(0, 0.12, 0.07, 'lowpass', 800);
        this.noise(0.13, 0.1, 0.05, 'lowpass', 700);
        break;
      case 'select':
        this.chime(hz(67), 0, 0.3, 0.06);
        break;
      case 'nope':
        this.tone(300, 0, 0.16, 0.06, 'triangle', 260);
        break;
      case 'launch':
        this.noise(0, 1.6, 0.14, 'lowpass', 500);
        this.noise(0.2, 1.3, 0.05, 'bandpass', 1200, 0.6);
        this.tone(90, 0, 1.6, 0.12, 'sine', 520);
        break;
      case 'dinner':
        [67, 64, 67, 64].forEach((m, i) => this.chime(hz(m), i * 0.3, 1.4, 0.11, i % 2 ? 0.2 : -0.2));
        break;
    }
  }
}

export const Audio = new AudioImpl();
