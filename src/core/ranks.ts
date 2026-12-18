import type { LevelDefinition } from '../levels/types';

export type Rank = 'D' | 'C' | 'B' | 'A' | 'S' | 'S+';

export function rankForTime(level: LevelDefinition, elapsedMs: number): Rank | null {
  if (elapsedMs < 0 || elapsedMs > level.timeLimitMs) return null;
  if (elapsedMs <= level.rankThresholdsMs['S+']) return 'S+';
  if (elapsedMs <= level.rankThresholdsMs.S) return 'S';
  if (elapsedMs <= level.rankThresholdsMs.A) return 'A';
  if (elapsedMs <= level.rankThresholdsMs.B) return 'B';
  if (elapsedMs <= level.rankThresholdsMs.C) return 'C';
  return 'D';
}

export function formatTime(ms: number): string {
  const remaining = Math.max(0, ms);
  const seconds = Math.floor(remaining / 1000);
  const centiseconds = Math.floor((remaining % 1000) / 10);
  return `${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}
