type Color = 'harp' | 'glass' | 'strings' | 'analog' | 'wood' | 'brass' | 'air';
type Beat = 'still' | 'hand' | 'pulse' | 'heavy' | 'broken';
type Chord = readonly [root: number, quality: 'min' | 'maj' | 'sus'];
interface Cue {
  bpm: number;
  tonic: number;
  lead: Color;
  bed: Color;
  beat: Beat;
  harmony: readonly Chord[];
  motif: readonly (number | null)[];
}

const minorJourney = [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'sus']] as const;
const lucid = [[0, 'maj'], [5, 'maj'], [9, 'min'], [7, 'sus']] as const;
const descent = [[0, 'min'], [5, 'min'], [8, 'maj'], [7, 'sus']] as const;
const pressure = [[0, 'min'], [1, 'maj'], [5, 'min'], [3, 'min']] as const;
const suspended = [[0, 'sus'], [10, 'maj'], [5, 'min'], [3, 'maj']] as const;

const score = {
  menu: { bpm: 69, tonic: 48, lead: 'glass', bed: 'strings', beat: 'still', harmony: minorJourney, motif: [7, null, null, 14, null, 12, null, 10] },
  w01: { bpm: 83, tonic: 50, lead: 'harp', bed: 'strings', beat: 'hand', harmony: minorJourney, motif: [12, null, 7, 14, null, 10, 7, null] },
  w02: { bpm: 96, tonic: 51, lead: 'wood', bed: 'air', beat: 'broken', harmony: suspended, motif: [12, 7, null, 17, 14, null, 7, 10] },
  w03: { bpm: 78, tonic: 52, lead: 'glass', bed: 'air', beat: 'still', harmony: lucid, motif: [19, null, 14, null, 11, 16, null, 12] },
  w04: { bpm: 94, tonic: 45, lead: 'strings', bed: 'brass', beat: 'hand', harmony: descent, motif: [7, null, 12, null, 3, 7, 10, null] },
  w05: { bpm: 72, tonic: 46, lead: 'harp', bed: 'air', beat: 'broken', harmony: suspended, motif: [null, 7, 12, null, 14, null, 7, null] },
  w06: { bpm: 104, tonic: 55, lead: 'air', bed: 'strings', beat: 'hand', harmony: lucid, motif: [12, null, 14, 19, null, 16, null, 21] },
  w07: { bpm: 115, tonic: 48, lead: 'wood', bed: 'strings', beat: 'hand', harmony: lucid, motif: [12, 16, null, 19, 14, 12, null, 7] },
  w08: { bpm: 120, tonic: 49, lead: 'analog', bed: 'air', beat: 'pulse', harmony: minorJourney, motif: [12, null, 10, 7, 15, null, 17, 7] },
  w09: { bpm: 99, tonic: 47, lead: 'harp', bed: 'brass', beat: 'hand', harmony: pressure, motif: [7, null, 8, 12, null, 15, 14, null] },
  w10: { bpm: 66, tonic: 54, lead: 'glass', bed: 'strings', beat: 'still', harmony: lucid, motif: [12, null, null, 19, 16, null, 14, 16] },
  w11: { bpm: 108, tonic: 43, lead: 'brass', bed: 'strings', beat: 'heavy', harmony: pressure, motif: [12, null, 13, null, 19, 20, 15, null] },
  w12: { bpm: 127, tonic: 50, lead: 'air', bed: 'analog', beat: 'broken', harmony: descent, motif: [12, 7, null, 14, 15, null, 19, 14] },
  w13: { bpm: 132, tonic: 46, lead: 'analog', bed: 'glass', beat: 'pulse', harmony: pressure, motif: [12, 24, 13, null, 15, 19, null, 7] },
  w14: { bpm: 143, tonic: 51, lead: 'analog', bed: 'strings', beat: 'pulse', harmony: lucid, motif: [12, 19, 16, 24, null, 21, 14, 11] },
  w15: { bpm: 79, tonic: 44, lead: 'wood', bed: 'brass', beat: 'heavy', harmony: suspended, motif: [7, null, 12, null, null, 15, 10, 7] },
  w16: { bpm: 86, tonic: 42, lead: 'brass', bed: 'analog', beat: 'heavy', harmony: descent, motif: [12, null, null, 7, 15, null, 13, null] },
  w17: { bpm: 60, tonic: 53, lead: 'air', bed: 'glass', beat: 'still', harmony: lucid, motif: [14, null, 19, null, null, 23, 19, null] },
  w18: { bpm: 111, tonic: 48, lead: 'glass', bed: 'analog', beat: 'broken', harmony: suspended, motif: [12, 19, null, 14, null, 24, 10, null] },
  w19: { bpm: 89, tonic: 50, lead: 'strings', bed: 'air', beat: 'pulse', harmony: [...minorJourney, ...lucid], motif: [12, null, 7, 14, null, 19, 17, 12] },
} satisfies Record<string, Cue>;

const timbres: Record<Color, readonly [harmonics: number[], attack: number, decay: number]> = {
  harp: [[1, .38, .19, .068, .044], .009, .08],
  glass: [[1, .04, .23, .02, .05, .064], .006, .12],
  strings: [[1, .46, .24, .19, .12, .085, .05, .04], .23, .68],
  analog: [[1, .59, .31, .3, .14, .12, .09], .025, .36],
  wood: [[1, .12, .03, .24, .025], .004, .04],
  brass: [[1, .67, .32, .13, .09], .1, .52],
  air: [[1, .09, .18, .04], .34, .79],
};

export class StereoScore {
  private readonly waves = new Map<Color, PeriodicWave>();
  private readonly noise: AudioBuffer;
  private readonly room: GainNode;
  private readonly fader: GainNode;
  private phrase: GainNode;
  private fading: Array<{ bus: GainNode; until: number }> = [];
  private cue: Cue = score.menu;
  private time = 0;
  private tick = 0;
  private audible = false;

  constructor(private readonly context: BaseAudioContext, output: AudioNode) {
    this.fader = context.createGain();
    this.fader.gain.value = 0;
    this.fader.connect(output);
    this.phrase = context.createGain();
    this.phrase.connect(this.fader);
    this.room = context.createGain();
    this.room.gain.value = .28;
    const reverb = context.createConvolver();
    reverb.buffer = context.createBuffer(2, Math.floor(context.sampleRate * 1.8), context.sampleRate);
    let state = 27367;
    const random = (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x1_0000_0000 * 2 - 1;
    };
    for (let side = 0; side < 2; side++) {
      const tail = reverb.buffer.getChannelData(side);
      for (let i = 80; i < tail.length; i++) tail[i] = random() * (1 - i / tail.length) ** (3.2 + side * .4);
    }
    this.room.connect(reverb).connect(this.fader);
    this.noise = context.createBuffer(1, Math.floor(context.sampleRate * .28), context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = random();
  }

  select(worldId: string): void {
    const next = score[worldId as keyof typeof score] ?? score.menu;
    if (this.cue === next) return;
    const now = this.context.currentTime;
    this.phrase.gain.setTargetAtTime(0, now, .09);
    this.fading.push({ bus: this.phrase, until: now + .65 });
    this.phrase = this.context.createGain();
    this.phrase.gain.setValueAtTime(.0001, now);
    this.phrase.gain.setTargetAtTime(1, now, .115);
    this.phrase.connect(this.fader);
    this.cue = next;
    this.tick = 0;
    this.time = this.context.currentTime + .12;
  }

  update(audible: boolean): void {
    const now = this.context.currentTime;
    if (this.fading.length) this.fading = this.fading.filter(({ bus, until }) => {
      if (until > now) return true;
      bus.disconnect();
      return false;
    });
    if (audible !== this.audible) {
      this.audible = audible;
      this.fader.gain.setTargetAtTime(audible ? 1 : 0, now, .055);
    }
    if (!audible) return;
    if (this.time < now) this.time = now + .018;
    while (this.time < now + .10) {
      const eighth = 30 / this.cue.bpm;
      this.schedule(this.time, eighth);
      this.tick++;
      this.time += eighth;
    }
  }

  private schedule(at: number, eighth: number): void {
    const { tonic, lead, bed, beat, harmony, motif } = this.cue;
    const step = this.tick % 8;
    const bar = Math.floor(this.tick / 8);
    const answer = Math.floor(bar / harmony.length) % 2 === 1;
    const [root, quality] = harmony[bar % harmony.length]!;
    const third = quality === 'maj' ? 4 : quality === 'sus' ? 5 : 3;
    const base = tonic + root;
    const voicing = [0, third, 7, quality === 'maj' ? 11 : 10];
    if (step === 0) {
      voicing.forEach((offset, index) => this.note(base + offset, bed, at + .04 * index, eighth * 8.4, .036, [-.72, .59, -.32, .76][index]!));
    }
    if (step === 0 || (step === 5 && beat !== 'still')) {
      this.note(base - 12 + (step === 5 ? 7 : 0), 'air', at, eighth * (step === 0 ? 4 : 2.6), .15, 0, false);
    }
    const pitch = motif[step];
    if (pitch != null && !(answer && step === 0)) {
      const degree = pitch % 12 === 3 || pitch % 12 === 4 ? pitch - (pitch % 12) + third : pitch;
      const shift = answer && step >= 4 ? (bar % 2 === 0 ? 5 : -5) : 0;
      this.note(base + degree + shift, lead, at, eighth * (beat === 'pulse' ? 1.45 : 2.8), .105, step % 3 === 0 ? -.42 : .34);
    }
    if (step === 3 || (answer && step === 7)) {
      this.note(base + voicing[(bar + step) % voicing.length]! + 12, lead === 'glass' ? 'harp' : 'glass', at + eighth * .45, eighth * 2.8, .046, .68);
    }
    if (beat === 'still') return;
    if (step === 0 || (beat === 'pulse' && step === 4) || (beat === 'heavy' && step === 6)) this.drum(at, beat === 'heavy' ? .25 : .15);
    if ((beat === 'broken' ? step === 3 || step === 7 : step === 4) && beat !== 'heavy') this.hit(at, 1300, .13, .085, -.27);
    if (step % 2 === 1) this.hit(at + (beat === 'hand' ? .024 : 0), beat === 'hand' ? 2400 : 6800, .052, .037, step % 4 === 1 ? .65 : -.58);
  }

  private note(midi: number, color: Color, at: number, duration: number, volume: number, pan: number, wet = true): void {
    const [harmonics, attack, decay] = timbres[color];
    let wave = this.waves.get(color);
    if (!wave) {
      wave = this.context.createPeriodicWave(new Float32Array(harmonics.length + 1), Float32Array.from([0, ...harmonics]));
      this.waves.set(color, wave);
    }
    const oscillator = this.context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    const envelope = this.context.createGain();
    const onset = at + Math.min(attack, duration * .33);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, onset);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.001, volume * decay), onset + (duration - (onset - at)) * .58);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    this.route(oscillator, envelope, pan, at, duration, wet);
  }

  private drum(at: number, volume: number): void {
    const oscillator = this.context.createOscillator();
    oscillator.frequency.setValueAtTime(106, at);
    oscillator.frequency.exponentialRampToValueAtTime(43, at + .16);
    this.decay(oscillator, at, .22, volume, 0);
  }

  private hit(at: number, frequency: number, duration: number, volume: number, pan: number): void {
    const noise = this.context.createBufferSource();
    noise.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = .75;
    noise.connect(filter);
    this.decay(noise, at, duration, volume, pan, filter);
    noise.addEventListener('ended', () => filter.disconnect(), { once: true });
  }

  private decay(source: AudioScheduledSourceNode, at: number, duration: number, volume: number, pan: number, input: AudioNode = source): void {
    const envelope = this.context.createGain();
    envelope.gain.setValueAtTime(volume, at);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    this.route(source, envelope, pan, at, duration, false, input);
  }

  private route(source: AudioScheduledSourceNode, envelope: GainNode, pan: number, at: number, duration: number, wet: boolean, input: AudioNode = source): void {
    const position = this.context.createStereoPanner();
    position.pan.value = pan;
    input.connect(envelope).connect(position).connect(this.phrase);
    if (wet) position.connect(this.room);
    source.start(at);
    source.stop(at + duration + .018);
    source.onended = () => { source.disconnect(); envelope.disconnect(); position.disconnect(); };
  }
}
