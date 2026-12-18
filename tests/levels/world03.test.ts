import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_03_LEVELS } from '../../src/levels/world03';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 3', () => {
  it('declares three safe crystal levels and unlocks Lamina', () => {
    expect(WORLD_03_LEVELS.map((level) => level.id)).toEqual(['w03-l01', 'w03-l02', 'w03-l03']);
    expect(WORLD_03_LEVELS[0]!.unlocksForm).toBe('sheet');
    expect(WORLD_03_LEVELS.every((level) => level.biome === 'crystal-cave' && !level.damageEnabled)).toBe(true);
    expect(WORLD_03_LEVELS.flatMap((level) => level.platforms).some((platform) => platform.passage === 'flat-slot')).toBe(true);
    expect(validateLevels(WORLD_03_LEVELS)).toEqual([]);
  });

  it.each(WORLD_03_LEVELS)('$id: the guided route uses its forms and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank).toBe('S+');
    expect(result.obstaclesPassed).toHaveLength(level.platforms.length + level.timedGates.length);
    if (level.timedGates.length) expect(result.gatesOpened).toContain(level.timedGates[0]!.id);
  });
});
