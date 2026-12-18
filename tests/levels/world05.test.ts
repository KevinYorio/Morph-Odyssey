import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_05_LEVELS } from '../../src/levels/world05';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 5', () => {
  it('declares three marsh levels and unlocks Liquid', () => {
    expect(WORLD_05_LEVELS.map((level) => level.id)).toEqual(['w05-l01', 'w05-l02', 'w05-l03']);
    expect(WORLD_05_LEVELS[0]!.unlocksForm).toBe('liquid');
    expect(WORLD_05_LEVELS.every((level) => level.biome === 'emerald-marsh' && level.damageEnabled)).toBe(true);
    expect(WORLD_05_LEVELS.flatMap((level) => level.platforms).some((platform) => platform.passage === 'liquid-tube')).toBe(true);
    expect(validateLevels(WORLD_05_LEVELS)).toEqual([]);
  });

  it.each(WORLD_05_LEVELS)('$id: the guided route uses required forms and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank).toBe('S+');
  });
});
