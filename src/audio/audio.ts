export type SoundCue = 'jump' | 'morph' | 'freeze' | 'ignite' | 'glide' | 'magnet' | 'polarity' | 'spark' | 'circuit' | 'giant' | 'gas' | 'rope' | 'parachute' | 'split' | 'invalid' | 'countdown' | 'victory' | 'defeat' | 'ui';

export interface AudioLevels {
  master: number;
  music: number;
  effects: number;
}

const FOREST_NOTES = [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 196, 220, 329.63, 392, 440, 392, 329.63, 261.63, 196];

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private effects: GainNode | null = null;
  private nextBeatAt = 0;
  private beatIndex = 0;
  private enabled = true;
  private levels: AudioLevels = { master: 0.8, music: 0.55, effects: 0.8 };

  async unlock(): Promise<void> {
    if (!this.enabled) return;
    if (!this.context) {
      const AudioContextConstructor = window.AudioContext;
      this.context = new AudioContextConstructor();
      this.master = this.context.createGain();
      this.music = this.context.createGain();
      this.effects = this.context.createGain();
      this.music.connect(this.master);
      this.effects.connect(this.master);
      this.master.connect(this.context.destination);
      this.applyLevels();
    }
    if (this.context.state === 'suspended') await this.context.resume();
    this.nextBeatAt = this.context.currentTime + 0.04;
  }

  setLevels(levels: AudioLevels): void {
    this.levels = {
      master: Math.min(1, Math.max(0, levels.master)),
      music: Math.min(1, Math.max(0, levels.music)),
      effects: Math.min(1, Math.max(0, levels.effects)),
    };
    this.applyLevels();
  }

  setMuted(muted: boolean): void {
    this.enabled = !muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : this.levels.master, this.context.currentTime, 0.025);
  }

  update(_dt: number, playing: boolean): void {
    if (!this.context || !this.music || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (!playing) {
      this.nextBeatAt = now + 0.18;
      return;
    }
    while (this.nextBeatAt < now + 0.035) {
      const index = this.beatIndex % FOREST_NOTES.length;
      const note = FOREST_NOTES[index] ?? 220;
      this.scheduleTone(note, this.nextBeatAt, 0.34, index % 4 === 0 ? 'triangle' : 'sine', this.music, index % 4 === 0 ? 0.065 : 0.042);
      if (index === 0 || index === 8) this.scheduleTone(note / 2, this.nextBeatAt, 0.72, 'sine', this.music, 0.045);
      this.beatIndex += 1;
      this.nextBeatAt += 0.46;
    }
  }

  play(cue: SoundCue): void {
    if (!this.enabled || !this.context || !this.effects || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (cue === 'jump') {
      this.sweep(210, 620, 0.22, now, 'sine', 0.16);
      this.sweep(110, 64, 0.3, now, 'triangle', 0.08);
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
    } else if (cue === 'victory') {
      [392, 523.25, 659.25].forEach((frequency, index) => this.scheduleTone(frequency, now + index * 0.11, 0.42, 'triangle', this.effects!, 0.1));
    } else if (cue === 'defeat') {
      this.sweep(340, 105, 0.6, now, 'triangle', 0.09);
    } else {
      this.sweep(400, 520, 0.08, now, 'sine', 0.035);
    }
  }

  dispose(): void {
    if (this.context && this.context.state !== 'closed') void this.context.close();
    this.context = null;
  }

  private applyLevels(): void {
    if (!this.context || !this.master || !this.music || !this.effects) return;
    const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(this.enabled ? this.levels.master : 0, now, 0.03);
    this.music.gain.setTargetAtTime(this.levels.music, now, 0.03);
    this.effects.gain.setTargetAtTime(this.levels.effects, now, 0.03);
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

  private sweep(start: number, end: number, duration: number, at: number, type: OscillatorType, volume: number): void {
    if (!this.context || !this.effects) return;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, at);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), at + duration);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(this.effects);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.03);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }
}
