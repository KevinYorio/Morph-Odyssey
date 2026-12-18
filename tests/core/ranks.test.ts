import { describe, expect, it } from 'vitest';
import { formatTime, rankForTime } from '../../src/core/ranks';
import { WORLD_01_LEVELS } from '../../src/levels/world01';

describe('rangos por tiempo', () => {
  const level = WORLD_01_LEVELS[0]!;

  it('adjudica cada umbral y el tiempo exacto de D', () => {
    expect(rankForTime(level, 0)).toBe('S+');
    expect(rankForTime(level, level.rankThresholdsMs['S+'])).toBe('S+');
    expect(rankForTime(level, level.rankThresholdsMs['S+'] + 1)).toBe('S');
    expect(rankForTime(level, level.rankThresholdsMs.S + 1)).toBe('A');
    expect(rankForTime(level, level.rankThresholdsMs.A + 1)).toBe('B');
    expect(rankForTime(level, level.rankThresholdsMs.B + 1)).toBe('C');
    expect(rankForTime(level, level.rankThresholdsMs.C + 1)).toBe('D');
    expect(rankForTime(level, level.timeLimitMs)).toBe('D');
    expect(rankForTime(level, level.timeLimitMs + 1)).toBeNull();
    expect(rankForTime(level, -1)).toBeNull();
  });

  it('formatea segundos y centésimas', () => {
    expect(formatTime(0)).toBe('00.00');
    expect(formatTime(12_340)).toBe('12.34');
    expect(formatTime(-1)).toBe('00.00');
  });
});
