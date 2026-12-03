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

type Mood = 'none' | 'home' | 'yard' | 'dusk' | 'space' | 'cowboy' | 'pirate' | 'bedroom' | 'kitchen' | 'race' | 'fort' | 'dogs' | 'battle' | 'port' | 'chase' | 'title';

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Inst = 'epiano' | 'guitar' | 'bell' | 'harmonica';
interface Song {
  bpm: number;
  /** eight bars of chords as MIDI notes: a low root, then three upper notes */
  chords: number[][];
  /** eighth-note accompaniment figures: index into the upper notes (1-3), -1 = rest */
  figures: number[][];
  /** eight bars of melody, eight eighths each: a MIDI note, -2 = hold the last note, -1 = rest */
  melody: number[];
  comp: Inst;
  lead: Inst;
  pad: number;
  drums: 'none' | 'brush' | 'folk' | 'train';
  /** extra swing on the off beats, in fractions of an eighth */
  swing: number;
}
const _ = -2;
const o = -1;
const SONGS: Record<string, Song> = {
  // cozy kitchen: F major, jazzy electric piano with brushes
  home: {
    bpm: 84, swing: 0.16, drums: 'brush', comp: 'epiano', lead: 'epiano', pad: 0.022,
    chords: [[41, 57, 60, 64], [45, 55, 60, 64], [38, 57, 60, 65], [46, 57, 62, 65], [41, 57, 60, 64], [43, 58, 62, 65], [48, 58, 60, 65], [48, 58, 60, 64]],
    figures: [[1, o, 2, 3, o, 2, o, o], [2, o, 3, o, 2, 1, o, o], [1, 2, o, 3, o, o, 2, o], [3, o, 2, o, 1, o, o, o]],
    melody: [72, _, 69, _, 67, 65, _, _, 64, _, 67, _, 69, _, _, o, 69, _, _, 67, 65, _, 62, _, 65, _, _, _, o, o, o, o, 72, _, 74, 72, 69, _, 67, _, 70, _, 69, _, 67, _, 65, _, 67, _, 69, _, 70, _, 72, _, 69, _, _, _, _, o, o, o],
  },
  // the yard: G major folk, picked guitar, shaker and a soft kick
  yard: {
    bpm: 100, swing: 0.08, drums: 'folk', comp: 'guitar', lead: 'guitar', pad: 0.016,
    chords: [[43, 55, 59, 62], [42, 54, 57, 62], [40, 55, 59, 64], [36, 55, 60, 64], [43, 55, 59, 62], [48, 55, 60, 64], [38, 54, 57, 62], [38, 54, 60, 62]],
    figures: [[1, 3, 2, 3, 1, 3, 2, 3], [1, 2, 3, 2, 1, 2, 3, 2], [1, 3, 2, 3, 2, 3, 1, 3], [1, 2, 3, 1, 2, 3, 2, 1]],
    melody: [67, _, 71, _, 74, _, 71, _, 69, _, _, 66, 62, _, o, o, 64, _, 67, _, 71, _, 69, 67, 67, _, _, _, o, o, 64, 66, 67, _, 71, _, 74, _, 76, _, 74, _, 72, _, 71, _, 69, _, 66, _, 69, _, 72, _, 71, 69, 67, _, _, _, _, _, o, o],
  },
  // dusk: A minor lullaby on a soft music box over strings
  dusk: {
    bpm: 66, swing: 0, drums: 'none', comp: 'bell', lead: 'bell', pad: 0.03,
    chords: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]],
    figures: [[1, o, o, 2, o, 3, o, o], [2, o, o, 1, o, o, o, o], [3, o, 2, o, o, 1, o, o], [1, o, o, o, 2, o, o, o]],
    melody: [64, _, _, 69, _, _, 67, _, 65, _, _, _, 64, _, 62, _, 60, _, _, 64, _, _, 67, _, 67, _, _, _, _, o, o, o, 64, _, _, 69, _, _, 71, _, 72, _, _, _, 71, _, 69, _, 65, _, _, 69, _, _, 71, _, 68, _, _, _, _, _, o, o],
  },
  // space: slow and floating, bells and wide strings
  space: {
    bpm: 58, swing: 0, drums: 'none', comp: 'bell', lead: 'epiano', pad: 0.04,
    chords: [[39, 55, 58, 62], [36, 55, 58, 63], [44, 55, 60, 63], [46, 58, 60, 65], [39, 55, 58, 62], [43, 58, 62, 65], [44, 55, 60, 63], [46, 58, 62, 65]],
    figures: [[2, o, o, 3, o, o, o, o], [o, o, 1, o, o, 2, o, o], [3, o, o, o, 2, o, o, o], [o, 1, o, o, 2, o, o, o]],
    melody: [70, _, _, _, 67, _, _, _, 63, _, _, _, _, _, o, o, 68, _, _, 67, _, _, 63, _, 65, _, _, _, _, _, o, o, 70, _, _, _, 74, _, _, _, 72, _, _, 70, _, _, o, o, 68, _, _, _, 67, _, 63, _, 65, _, _, _, _, _, _, o],
  },
  // cowboy: D major trail song, boom-chick guitar, a train beat and a harmonica
  cowboy: {
    bpm: 108, swing: 0.18, drums: 'train', comp: 'guitar', lead: 'harmonica', pad: 0.01,
    chords: [[38, 54, 57, 62], [43, 55, 59, 62], [38, 54, 57, 62], [45, 52, 57, 61], [38, 54, 57, 62], [43, 55, 59, 62], [45, 52, 57, 61], [38, 54, 57, 62]],
    figures: [[o, o, 9, o, o, o, 9, o], [o, o, 9, o, o, o, 9, 9], [o, o, 9, o, o, o, 9, o], [o, o, 9, o, o, 9, 9, o]],
    melody: [66, _, 69, _, 69, _, 66, _, 67, _, 71, _, 71, _, o, 67, 66, _, 69, _, 74, _, 69, _, 64, _, _, _, o, o, o, o, 66, _, 69, _, 69, _, 71, 69, 67, _, 71, _, 74, _, 71, _, 69, _, 67, _, 64, _, 61, _, 62, _, _, _, _, o, o, o],
  },
  // pirate sea: a D minor jig on guitar with a squeezebox tune
  pirate: {
    bpm: 112, swing: 0.2, drums: 'folk', comp: 'guitar', lead: 'harmonica', pad: 0.012,
    chords: [[38, 57, 62, 65], [36, 55, 60, 64], [38, 57, 62, 65], [45, 57, 60, 64], [41, 57, 60, 65], [36, 55, 60, 64], [38, 57, 62, 65], [45, 57, 61, 64]],
    figures: [[1, 3, 2, 1, 3, 2, 1, 3], [1, 2, 3, 1, 2, 3, 2, 3], [1, 3, 2, 1, 3, 2, 3, 2], [1, 2, 3, 2, 1, 3, 2, 1]],
    melody: [62, _, 65, 69, _, 65, 62, _, 60, _, 64, 67, _, 64, 60, _, 62, _, 65, 69, _, 72, 74, _, 72, _, 69, _, _, _, o, o, 69, _, 72, 77, _, 72, 69, _, 67, _, 72, 76, _, 72, 67, _, 65, 69, 74, _, 72, 69, 65, _, 64, _, 61, _, 62, _, _, o],
  },
  // playful C major: toy-box bells over soft electric piano
  bedroom: {
    bpm: 92, swing: 0.12, drums: 'brush', comp: 'epiano', lead: 'bell', pad: 0.02,
    chords: [[36, 55, 60, 64], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [36, 55, 60, 64], [40, 55, 59, 64], [41, 57, 60, 65], [43, 55, 59, 65]],
    figures: [[1, o, 2, 3, o, 2, o, o], [2, o, 3, o, 2, 1, o, o], [1, 2, o, 3, o, o, 2, o], [3, o, 2, o, 1, o, o, o]],
    melody: [67, _, 64, _, 67, _, 72, _, 69, _, _, 67, 64, _, o, o, 65, _, 69, _, 72, _, 69, _, 67, _, _, _, o, o, 62, 64, 67, _, 64, _, 67, _, 72, _, 71, _, _, 67, 64, _, o, o, 65, 67, 69, _, 72, _, 69, _, 67, _, 62, _, 60, _, _, o],
  },
  // pancake time: a quick G major rag on the electric piano
  kitchen: {
    bpm: 126, swing: 0.22, drums: 'brush', comp: 'epiano', lead: 'epiano', pad: 0.012,
    chords: [[43, 55, 59, 62], [40, 56, 59, 62], [45, 57, 60, 64], [38, 54, 57, 60], [43, 55, 59, 62], [36, 55, 60, 64], [38, 54, 57, 60], [43, 55, 59, 62]],
    figures: [[1, o, 3, 2, o, 3, o, 2], [1, o, 2, 3, o, 2, 3, o], [1, 3, o, 2, o, 3, 2, o], [1, o, 3, o, 2, 3, o, o]],
    melody: [62, 64, 67, _, 71, _, 67, _, 68, _, 71, _, 74, _, o, o, 72, _, 69, _, 64, _, 69, _, 66, _, _, 62, o, o, o, 62, 62, 64, 67, _, 71, _, 74, _, 76, _, 72, _, 67, _, 64, _, 66, _, 69, _, 72, _, 69, _, 67, _, _, _, o, o, o, o],
  },
  // toy car races: driving E minor guitar with a train beat
  race: {
    bpm: 132, swing: 0.06, drums: 'train', comp: 'guitar', lead: 'guitar', pad: 0.012,
    chords: [[40, 55, 59, 64], [40, 55, 59, 64], [43, 55, 59, 62], [38, 54, 57, 62], [40, 55, 59, 64], [36, 55, 60, 64], [38, 54, 57, 62], [47, 54, 57, 63]],
    figures: [[9, o, o, 9, o, 9, o, o], [9, o, 9, o, o, 9, o, 9], [9, o, o, 9, o, 9, 9, o], [9, o, 9, o, 9, o, o, 9]],
    melody: [64, _, 67, _, 71, _, 67, _, 69, 67, 64, _, _, _, o, o, 67, _, 71, _, 74, _, 71, _, 69, _, 66, _, 62, _, o, o, 64, _, 67, _, 71, _, 76, _, 72, _, _, 71, 67, _, o, o, 69, _, 66, 69, 74, _, 69, _, 71, _, _, _, 63, _, _, o],
  },
  // blanket fort: hushed D dorian, bells in the dark
  fort: {
    bpm: 72, swing: 0, drums: 'none', comp: 'bell', lead: 'epiano', pad: 0.035,
    chords: [[38, 57, 60, 65], [43, 55, 59, 62], [38, 57, 60, 65], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 55, 59, 64], [38, 57, 62, 65]],
    figures: [[1, o, 3, o, 2, o, o, o], [o, 2, o, o, 3, o, 1, o], [1, o, o, 2, o, o, 3, o], [2, o, 3, o, o, o, 1, o]],
    melody: [62, _, _, 65, _, _, 69, _, 67, _, _, _, 62, _, _, o, 65, _, _, 69, _, _, 72, _, 69, _, _, _, _, _, o, o, 69, _, _, 72, _, _, 69, _, 67, _, _, 71, _, _, 67, _, 64, _, _, 67, _, _, 64, _, 62, _, _, _, _, _, _, o],
  },
  // dog course: a bouncy A major reel
  dogs: {
    bpm: 124, swing: 0.14, drums: 'folk', comp: 'guitar', lead: 'harmonica', pad: 0.01,
    chords: [[45, 52, 57, 61], [38, 54, 57, 62], [45, 52, 57, 61], [40, 52, 56, 59], [45, 52, 57, 61], [38, 54, 57, 62], [40, 52, 56, 59], [45, 52, 57, 61]],
    figures: [[1, 3, 2, 3, 1, 3, 2, 3], [1, 2, 3, 2, 1, 2, 3, 2], [1, 3, 2, 3, 2, 3, 1, 3], [1, 2, 3, 1, 2, 3, 2, 1]],
    melody: [69, _, 73, _, 76, _, 73, _, 74, _, 71, _, 69, _, 66, _, 69, _, 73, _, 76, 73, 69, _, 68, _, _, _, o, o, 64, _, 69, _, 73, _, 76, _, 73, _, 74, 76, 74, _, 71, _, 69, _, 68, _, 71, _, 76, _, 71, _, 69, _, _, _, o, o, o, o],
  },
  // sea battle: a hard-driving D minor war dance
  battle: {
    bpm: 138, swing: 0.1, drums: 'train', comp: 'guitar', lead: 'harmonica', pad: 0.02,
    chords: [[38, 57, 62, 65], [38, 57, 62, 65], [46, 58, 62, 65], [36, 55, 60, 64], [38, 57, 62, 65], [43, 55, 58, 62], [45, 57, 61, 64], [45, 55, 61, 64]],
    figures: [[9, o, 9, 9, o, 9, o, 9], [9, o, o, 9, 9, o, 9, o], [9, 9, o, 9, o, 9, o, o], [9, o, 9, o, 9, 9, o, 9]],
    melody: [62, _, 62, 65, 69, _, 65, _, 64, _, 62, _, 57, _, o, o, 62, _, 65, 70, _, 69, 65, _, 67, _, 64, _, 60, _, o, o, 62, _, 62, 65, 69, _, 74, _, 70, _, 69, _, 67, _, 62, _, 64, _, 69, _, 73, _, 69, _, 69, _, _, _, o, o, 57, _],
  },
  // the harbour market: sunny C major with a skipping beat
  port: {
    bpm: 104, swing: 0, drums: 'folk', comp: 'guitar', lead: 'bell', pad: 0.014,
    chords: [[36, 55, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [36, 55, 60, 64], [36, 55, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [36, 55, 60, 64]],
    figures: [[1, o, 3, 2, o, 3, 1, o], [1, o, 2, 3, o, 2, o, 3], [1, 3, o, 2, o, 3, 2, o], [1, o, 3, o, 2, 3, o, 1]],
    melody: [64, _, 67, _, o, 64, 67, _, 69, _, 65, _, _, o, o, o, 67, _, 71, _, o, 67, 62, _, 64, _, _, _, o, o, 60, 62, 64, _, 67, _, o, 72, 67, _, 69, _, 72, _, 69, _, 65, _, 67, _, 62, _, 65, _, 59, _, 60, _, _, _, o, o, o, o],
  },
  // space challenges: racing A minor arpeggios
  chase: {
    bpm: 116, swing: 0, drums: 'brush', comp: 'bell', lead: 'epiano', pad: 0.03,
    chords: [[45, 57, 60, 64], [41, 57, 60, 65], [36, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]],
    figures: [[1, 2, 3, 2, 1, 2, 3, 2], [1, 3, 2, 3, 1, 3, 2, 3], [3, 2, 1, 2, 3, 2, 1, 2], [1, 2, 3, 1, 2, 3, 1, 2]],
    melody: [69, _, _, 72, _, _, 76, _, 77, _, 76, _, 72, _, o, o, 67, _, _, 72, _, _, 76, _, 74, _, _, _, 71, _, o, o, 69, _, _, 72, _, _, 76, _, 77, _, 76, 72, 69, _, o, o, 74, _, 72, _, 69, _, 65, _, 68, _, _, _, o, o, o, o],
  },
  // title: a setting-out tune in G major, strummed and whistled on the guitar
  title: {
    bpm: 96, swing: 0.1, drums: 'folk', comp: 'guitar', lead: 'guitar', pad: 0.018,
    chords: [[43, 55, 59, 62], [36, 55, 60, 64], [43, 55, 59, 62], [38, 54, 57, 62], [40, 55, 59, 64], [36, 55, 60, 64], [38, 54, 57, 62], [43, 55, 59, 62]],
    figures: [[9, o, o, 9, o, o, 9, o], [9, o, 9, o, o, 9, o, o], [9, o, o, 9, o, 9, o, o], [9, o, o, 9, o, o, 9, 9]],
    melody: [62, _, 67, _, _, 71, 74, _, 72, _, _, 67, 64, _, o, o, 62, _, 67, _, _, 71, 74, _, 69, _, _, _, o, o, 62, _, 64, _, 67, _, _, 71, 76, _, 72, _, _, 76, 79, _, o, o, 78, _, 74, _, 69, _, 66, _, 67, _, _, _, o, o, o, o],
  },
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

  /** jump straight to the pass with the melody (the song player uses this) */
  skipIntro() {
    this.step = 64;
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
    if (m === 'yard' || m === 'dogs' || m === 'title') {
      wind(520, 0.05);
      out.gain.linearRampToValueAtTime(1, now + 2);
    } else if (m === 'dusk') {
      wind(360, 0.045);
      out.gain.linearRampToValueAtTime(1, now + 2);
    } else if (m === 'pirate' || m === 'battle' || m === 'port') {
      // surf: slow washes of low noise
      wind(300, 0.06);
      wind(700, 0.02);
      out.gain.linearRampToValueAtTime(1, now + 2);
    } else if (m === 'cowboy') {
      wind(280, 0.04);
      out.gain.linearRampToValueAtTime(1, now + 2);
    } else if (m === 'space' || m === 'chase') {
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
    } else if (m === 'home' || m === 'bedroom' || m === 'kitchen' || m === 'fort') {
      wind(240, 0.012);
      out.gain.linearRampToValueAtTime(1, now + 2);
    }
  }

  /** occasional living sounds on top of the bed */
  private critters(now: number) {
    if (now < this.nextCritter) return;
    if (this.mood === 'yard' || this.mood === 'dogs' || this.mood === 'title') {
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
      const bar = Math.floor(this.step / 8) % 8;
      const chord = song.chords[bar];
      const loop = Math.floor(this.step / 64);
      // the song goes round in four passes: intro, melody, accompaniment only, melody again
      const pass = loop % 4;
      const root = hz(chord[0] - (chord[0] > 45 ? 12 : 0));
      if (pos === 0) this.pad(chord, t, eighth * 8, song.pad);
      // bass
      if (song.drums === 'train' || song.drums === 'folk') {
        if (pos === 0) this.bass(root, t, eighth * 3.5);
        if (pos === 4) this.bass(root * 1.4983, t, eighth * 3.5, 0.75);
      } else if (song.drums === 'brush') {
        if (pos === 0) this.bass(root, t, eighth * 5);
        if (pos === 5 && pass > 0) this.bass(root * 1.4983, t, eighth * 2.5, 0.6);
      } else if (pos === 0) this.bass(root, t, eighth * 8);
      // drums
      if (pass > 0 || song.drums === 'train') this.drums(song.drums, pos, t, bar);
      // accompaniment
      const fig = song.figures[(bar + loop) % song.figures.length];
      const n = fig[pos];
      if (n === 9) this.strum(chord, t, eighth * 2.2, 0.08);
      else if (n >= 0 && !(pass === 3 && bar === 7 && pos > 2)) {
        const f = hz(chord[n] + (song.comp === 'guitar' ? 0 : 12));
        const dur = eighth * (this.mood === 'space' ? 9 : song.comp === 'guitar' ? 3 : 5);
        this.play(song.comp, f, t + Math.random() * 0.01, dur, (song.comp === 'guitar' ? 0.075 : 0.06) * (pos === 0 ? 1.15 : 0.85), (n - 2) * 0.3);
      }
      // melody on the second and fourth passes
      if (pass === 1 || pass === 3) {
        const i = bar * 8 + pos;
        const m = song.melody[i];
        if (m > 0) {
          let len = 1;
          while (i + len < song.melody.length && song.melody[i + len] === -2) len++;
          this.play(song.lead, hz(m), t, eighth * (len + (song.lead === 'harmonica' ? 0.2 : 1.5)), song.lead === 'harmonica' ? 0.05 : 0.085, 0.1);
        }
      }
      this.step++;
      this.nextAt += eighth;
    }
  }

  private play(inst: Inst, f: number, t: number, dur: number, vol: number, pan: number) {
    if (inst === 'guitar') this.guitar(f, t, dur * 1.6, vol * 1.4, pan);
    else if (inst === 'bell') this.bell(f, t, dur, vol, pan);
    else if (inst === 'harmonica') this.harmonica(f, t, dur, vol, pan);
    else this.epiano(f, t, dur, vol, pan);
  }

  private drums(kind: Song['drums'], pos: number, t: number, bar: number) {
    if (kind === 'brush') {
      if (pos === 0) this.kick(t, 0.6);
      if (pos === 2 || pos === 6) this.brush(t);
      if (pos % 2 === 1) this.shaker(t, 0.5);
    } else if (kind === 'folk') {
      if (pos === 0 || pos === 4) this.kick(t, pos === 0 ? 1 : 0.7);
      if (pos % 2 === 1) this.shaker(t, pos === 3 || pos === 7 ? 1 : 0.6);
      if ((pos === 2 || pos === 6) && bar % 2) this.brush(t);
    } else if (kind === 'train') {
      // chugga-chugga: soft brush on every eighth, accents on the off beats
      this.noiseHit(t, 0.06, pos % 2 ? 0.022 : 0.012, 'bandpass', 1800, 0, 0.08);
      if (pos === 0 || pos === 4) this.kick(t, 0.8);
      if (pos === 2 || pos === 6) this.brush(t);
    }
  }

  /** plucked string: a cached Karplus-Strong tone for each pitch */
  private ksCache = new Map<number, AudioBuffer>();
  private guitar(freq: number, t0: number, dur: number, vol: number, pan = 0, bus?: AudioNode) {
    const ctx = this.ctx!;
    const key = Math.round(freq * 10);
    let buf = this.ksCache.get(key);
    if (!buf) {
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 2.2);
      buf = ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      const p = Math.max(2, Math.round(sr / freq));
      const ring = new Float32Array(p);
      // a soft pick: low-passed noise burst
      let lp = 0;
      for (let i = 0; i < p; i++) {
        lp = lp * 0.5 + (Math.random() * 2 - 1) * 0.5;
        ring[i] = lp;
      }
      let idx = 0;
      for (let i = 0; i < len; i++) {
        const next = (idx + 1) % p;
        const v = (ring[idx] + ring[next]) * 0.4985;
        d[i] = ring[idx];
        ring[idx] = v;
        idx = next;
      }
      this.ksCache.set(key, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2200;
    const g = this.out(t0, pan, 0.3, bus);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
    g.gain.setValueAtTime(vol, t0 + Math.min(dur, 2) * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, 2.1));
    src.connect(f);
    f.connect(g);
    src.start(t0);
    src.stop(t0 + 2.2);
  }
  private strum(chord: number[], t0: number, dur: number, vol: number) {
    const notes = [chord[0] + 12, ...chord.slice(1)];
    notes.forEach((m, i) => this.guitar(hz(m), t0 + i * 0.014, dur * 1.5, vol * (i ? 0.8 : 1), (i - 1.5) * 0.2));
  }

  /** soft music-box bell: a sine with a gentle inharmonic shimmer that fades first */
  private bell(freq: number, t0: number, dur: number, vol: number, pan = 0) {
    const ctx = this.ctx!;
    const g = this.out(t0, pan, 0.6);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, 1.2));
    const car = ctx.createOscillator();
    car.frequency.value = freq;
    const mod = ctx.createOscillator();
    mod.frequency.value = freq * 3.5;
    const idx = ctx.createGain();
    idx.gain.setValueAtTime(freq * 0.5, t0);
    idx.gain.exponentialRampToValueAtTime(freq * 0.02, t0 + 0.6);
    mod.connect(idx);
    idx.connect(car.frequency);
    car.connect(g);
    for (const o2 of [car, mod]) {
      o2.start(t0);
      o2.stop(t0 + Math.max(dur, 1.2) + 0.05);
    }
  }

  /** mellow harmonica: two reedy voices, dark filter, a slow vibrato that grows in */
  private harmonica(freq: number, t0: number, dur: number, vol: number, pan = 0) {
    const ctx = this.ctx!;
    const g = this.out(t0, pan, 0.35);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.05);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.06, dur - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur + 0.05);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.min(1500, freq * 2.4);
    f.Q.value = 1.2;
    f.connect(g);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t0);
    vg.gain.linearRampToValueAtTime(7, t0 + Math.min(0.5, dur));
    vib.connect(vg);
    for (const [type, det] of [['sawtooth', -6], ['square', 6]] as [OscillatorType, number][]) {
      const o2 = ctx.createOscillator();
      o2.type = type;
      o2.frequency.value = freq;
      o2.detune.value = det;
      vg.connect(o2.detune);
      const og = ctx.createGain();
      og.gain.value = type === 'square' ? 0.35 : 0.6;
      o2.connect(og);
      og.connect(f);
      o2.start(t0);
      o2.stop(t0 + dur + 0.1);
    }
    vib.start(t0);
    vib.stop(t0 + dur + 0.1);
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
      case 'neigh':
        // a friendly whinny, kept low
        this.tone(420, 0, 0.5, 0.05, 'sawtooth', 300, 0.03);
        this.tone(440, 0.05, 0.4, 0.03, 'triangle', 330, 0.03);
        this.noise(0, 0.3, 0.03, 'bandpass', 900, 1.5);
        this.noise(0.5, 0.25, 0.05, 'lowpass', 600);
        break;
      case 'imagine':
        // a soft rising sweep of chimes, like a daydream opening up
        [60, 64, 67, 71, 72, 76].forEach((m, i) => this.chime(hz(m), 0.1 + i * 0.16, 1.6, 0.07, -0.5 + i * 0.2));
        this.noise(0, 2.2, 0.03, 'bandpass', 700, 0.5);
        break;
      case 'dinner':
        [67, 64, 67, 64].forEach((m, i) => this.chime(hz(m), i * 0.3, 1.4, 0.11, i % 2 ? 0.2 : -0.2));
        break;
    }
  }
}

export const Audio = new AudioImpl();
