const recordings = import.meta.glob('./music/*.ogg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export function scoreUrl(worldId: string): string | undefined {
  return recordings['./music/' + worldId + '.ogg'] ?? recordings['./music/menu.ogg'];
}

type PlayingTrack = { source: AudioBufferSourceNode; volume: GainNode; startedAt: number };

export class StereoScore {
  private wanted = 'menu';
  private loaded: { id: string; buffer: AudioBuffer } | null = null;
  private fetching: AbortController | null = null;
  private playing: PlayingTrack | null = null;
  private offset = 0;
  private audible = false;
  private failed = false;

  constructor(private readonly context: AudioContext, private readonly output: AudioNode) {}

  select(worldId: string): void {
    if (worldId === this.wanted) return;
    this.stop();
    this.fetching?.abort();
    this.fetching = null;
    this.loaded = null;
    this.offset = 0;
    this.failed = false;
    this.wanted = worldId;
  }

  update(audible: boolean): void {
    if (audible !== this.audible) {
      this.audible = audible;
      if (!audible && this.playing && this.loaded) {
        this.offset = (this.offset + this.context.currentTime - this.playing.startedAt) % this.loaded.buffer.duration;
        this.stop();
      }
    }
    if (!audible || this.playing || this.failed) return;
    if (this.loaded?.id === this.wanted) this.start(this.loaded.buffer);
    else if (!this.fetching) void this.load();
  }

  dispose(): void {
    this.audible = false;
    this.fetching?.abort();
    this.stop();
    this.loaded = null;
  }

  private async load(): Promise<void> {
    const id = this.wanted;
    const url = scoreUrl(id);
    if (!url) { this.failed = true; return; }
    const request = new AbortController();
    this.fetching = request;
    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error('No se pudo abrir el tema ' + id);
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      if (request.signal.aborted || id !== this.wanted) return;
      this.loaded = { id, buffer };
      if (this.audible) this.start(buffer);
    } catch {
      if (!request.signal.aborted) this.failed = true;
    } finally {
      if (this.fetching === request) this.fetching = null;
    }
  }

  private start(buffer: AudioBuffer): void {
    if (this.playing || this.context.state !== 'running') return;
    const source = this.context.createBufferSource();
    const volume = this.context.createGain();
    const now = this.context.currentTime;
    source.buffer = buffer;
    source.loop = true;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(1, now + .24);
    source.connect(volume).connect(this.output);
    source.onended = () => { source.disconnect(); volume.disconnect(); };
    source.start(now, this.offset);
    this.playing = { source, volume, startedAt: now };
  }

  private stop(): void {
    if (!this.playing || this.context.state === 'closed') return;
    const now = this.context.currentTime;
    const { source, volume } = this.playing;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0, now, .046);
    source.stop(now + .24);
    this.playing = null;
  }
}
