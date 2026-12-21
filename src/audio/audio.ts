import { StereoScore } from './score';

export type SoundCue = 'jump' | 'morph' | 'freeze' | 'ignite' | 'glide' | 'magnet' | 'polarity' | 'spark' | 'circuit' | 'giant' | 'gas' | 'rope' | 'parachute' | 'split' | 'invalid' | 'countdown' | 'warning' | 'damage' | 'victory' | 'defeat' | 'ui';

export interface AudioLevels {
  master: number;
  music: number;
  effects: number;
  voice: number;
}

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private effects: GainNode | null = null;
  private voice: GainNode | null = null;
  private score: StereoScore | null = null;
  private enabled = true;
  private levels: AudioLevels = { master: 0.8, music: 0.55, effects: 0.8, voice: 0.65 };

  async unlock(): Promise<void> {
    if (!this.context) {
      const AudioContextConstructor = window.AudioContext;
      this.context = new AudioContextConstructor();
      this.master = this.context.createGain();
      this.music = this.context.createGain();
      this.effects = this.context.createGain();
      this.voice = this.context.createGain();
      this.music.connect(this.master);
      this.effects.connect(this.master);
      this.voice.connect(this.master);
      const compressor = this.context.createDynamicsCompressor();
      compressor.threshold.value = -13;
      compressor.knee.value = 13;
      compressor.ratio.value = 3;
      this.master.connect(compressor).connect(this.context.destination);
      this.score = new StereoScore(this.context, this.music);
      this.applyLevels();
    }
    if (this.context.state === 'suspended') await this.context.resume();
  }

  setLevels(levels: AudioLevels): void {
    this.levels = {
      master: Math.min(1, Math.max(0, levels.master)),
      music: Math.min(1, Math.max(0, levels.music)),
      effects: Math.min(1, Math.max(0, levels.effects)),
      voice: Math.min(1, Math.max(0, levels.voice)),
    };
    this.applyLevels();
  }

  setMuted(muted: boolean): void {
    this.enabled = !muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : this.levels.master, this.context.currentTime, 0.025);
  }

  update(worldId: string, playing: boolean): void {
    if (!this.score || this.context?.state !== 'running') return;
    this.score.select(worldId);
    this.score.update(playing && this.enabled);
  }

  play(cue: SoundCue): void {
    if (!this.enabled || !this.context || !this.effects || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (cue === 'jump') {
      this.sweep(145, 61, .18, now, 'triangle', .11);
      this.sweep(290, 540, .115, now + .026, 'triangle', .095, this.voice);
      this.sweep(535, 375, .17, now + .097, 'sine', .071, this.voice);
    } else if (cue === 'morph') {
      this.sweep(380, 610, 0.12, now, 'triangle', 0.095);
      this.sweep(580, 320, 0.2, now + 0.08, 'sine', 0.065);
    } else if (cue === 'freeze') {
      this.scheduleTone(659.25, now, 0.28, 'sine', this.effects, 0.085);
      this.scheduleTone(987.77, now + 0.075, 0.32, 'sine', this.effects, 0.065);
      this.scheduleTone(1318.51, now + 0.15, 0.38, 'triangle', this.effects, 0.045);
    } else if (cue === 'ignite') {
      this.sweep(120, 480, 0.22, now, 'sawtooth', 0.075);
      this.scheduleTone(196, now + 0.07, 0.3, 'triangle', this.effects, 0.065);
    } else if (cue === 'glide') {
      this.sweep(360, 740, 0.3, now, 'sine', 0.055);
      this.scheduleTone(587.33, now + 0.12, 0.28, 'sine', this.effects, 0.04);
    } else if (cue === 'magnet') {
      this.sweep(170, 310, 0.2, now, 'triangle', 0.065);
      this.scheduleTone(415.3, now + 0.09, 0.22, 'sine', this.effects, 0.05);
    } else if (cue === 'polarity') {
      this.scheduleTone(740, now, 0.12, 'square', this.effects, 0.04);
      this.scheduleTone(523.25, now + 0.05, 0.16, 'sine', this.effects, 0.045);
    } else if (cue === 'spark') {
      this.sweep(260, 720, 0.18, now, 'sawtooth', 0.052);
      this.scheduleTone(880, now + 0.11, 0.16, 'triangle', this.effects, 0.038);
    } else if (cue === 'circuit') {
      [523.25, 659.25, 783.99].forEach((frequency, index) => this.scheduleTone(frequency, now + index * 0.045, 0.17, 'square', this.effects!, 0.032));
    } else if (cue === 'giant') {
      this.sweep(90, 55, 0.26, now, 'triangle', 0.09);
      this.scheduleTone(130.81, now + 0.07, 0.28, 'sine', this.effects, 0.075);
    } else if (cue === 'gas') {
      this.sweep(520, 155, 0.42, now, 'sine', 0.055);
      this.sweep(260, 390, 0.3, now + 0.08, 'triangle', 0.035);
    } else if (cue === 'rope') {
      this.sweep(280, 640, 0.24, now, 'triangle', 0.06);
      this.sweep(420, 160, 0.3, now + 0.06, 'sine', 0.04);
    } else if (cue === 'parachute') {
      this.sweep(230, 410, 0.38, now, 'sine', 0.052);
      this.scheduleTone(615, now + 0.16, 0.26, 'triangle', this.effects, 0.032);
    } else if (cue === 'split') {
      [392, 587.33, 783.99].forEach((frequency, index) => this.scheduleTone(frequency, now + index * 0.065, 0.24, 'sine', this.effects!, 0.05));
      this.sweep(180, 360, 0.34, now + 0.06, 'triangle', 0.04);
    } else if (cue === 'invalid') {
      this.sweep(180, 110, 0.15, now, 'square', 0.045);
    } else if (cue === 'countdown') {
      this.sweep(480, 620, 0.095, now, 'sine', 0.07);
    } else if (cue === 'warning') {
      this.sweep(220, 151, .12, now, 'triangle', .085);
      this.sweep(198, 122, .10, now + .17, 'sine', .053);
    } else if (cue === 'damage') {
      this.sweep(129, 49, .18, now, 'triangle', .12);
      this.sweep(475, 201, .24, now, 'sine', .105, this.voice);
    } else if (cue === 'victory') {
      [392, 523.25, 659.25].forEach((frequency, index) => this.scheduleTone(frequency, now + index * 0.11, 0.42, 'triangle', this.effects!, 0.1));
    } else if (cue === 'defeat') {
      this.sweep(340, 105, 0.6, now, 'triangle', 0.09);
    } else {
      this.sweep(400, 520, 0.08, now, 'sine', 0.035);
    }
  }

  dispose(): void {
    this.score?.dispose();
    if (this.context && this.context.state !== 'closed') void this.context.close();
    this.context = null;
    this.score = null;
  }

  private applyLevels(): void {
    if (!this.context || !this.master || !this.music || !this.effects || !this.voice) return;
    const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(this.enabled ? this.levels.master : 0, now, 0.03);
    this.music.gain.setTargetAtTime(this.levels.music, now, 0.03);
    this.effects.gain.setTargetAtTime(this.levels.effects, now, 0.03);
    this.voice.gain.setTargetAtTime(this.levels.voice, now, 0.03);
  }

  private scheduleTone(frequency: number, at: number, duration: number, type: OscillatorType, output: AudioNode, volume: number): void {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), at + Math.min(0.035, duration * 0.3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.03);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }

  private sweep(start: number, end: number, duration: number, at: number, type: OscillatorType, volume: number, output = this.effects): void {
    if (!this.context || !output) return;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, at);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), at + duration);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.03);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }
}
