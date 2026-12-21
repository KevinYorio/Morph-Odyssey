import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_07_LEVELS } from '../../src/levels/world07';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 7', () => {
  it('declares three jungle levels and marked compatible surfaces', () => {
    expect(WORLD_07_LEVELS.map((level) => level.id)).toEqual(['w07-l01', 'w07-l02', 'w07-l03']);
    expect(WORLD_07_LEVELS[0]!.unlocksForm).toBe('grip');
    expect(WORLD_07_LEVELS.every((level) => level.biome === 'vertical-jungle' && level.damageEnabled)).toBe(true);
    expect(WORLD_07_LEVELS.flatMap((level) => level.platforms).filter((platform) => platform.grippable)).toHaveLength(6);
    expect(validateLevels(WORLD_07_LEVELS)).toEqual([]);
  });

  it('climbs a marked wall while action is held and falls after release', async () => {
    const simulation = await LevelSimulation.create(WORLD_07_LEVELS[0]!);
    try {
      simulation.playerBody.setTranslation({ x: 6.05, y: 0.5 }, true);
      simulation.applyForm('grip');
      let state = simulation.snapshot();
      for (let i = 0; i < 70; i += 1) state = simulation.step({ moveX: 0, moveY: 1, springHeld: false, springReleased: false, gripHeld: true }, FIXED_DT);
      expect(state.y).toBeGreaterThan(1.8);
      state = simulation.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false, jumpPressed: true }, FIXED_DT);
      expect(state.clinging).toBe(false);
      expect(state.vy).toBeGreaterThan(0);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_07_LEVELS)('$id: guided route uses its forms and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
  });
});

