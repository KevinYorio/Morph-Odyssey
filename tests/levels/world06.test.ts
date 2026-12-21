import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_06_LEVELS } from '../../src/levels/world06';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 6', () => {
  it('declares three highland levels with balloon flight and visible wind currents', () => {
    expect(WORLD_06_LEVELS.map((level) => level.id)).toEqual(['w06-l01', 'w06-l02', 'w06-l03']);
    expect(WORLD_06_LEVELS[0]!.unlocksForm).toBe('balloon');
    expect(WORLD_06_LEVELS.every((level) => level.biome === 'wind-highlands' && level.damageEnabled)).toBe(true);
    expect(WORLD_06_LEVELS.slice(1).every((level) => (level.currents?.length ?? 0) >= 2)).toBe(true);
    expect(validateLevels(WORLD_06_LEVELS)).toEqual([]);
  });

  it('balloon rises and receives sideways acceleration inside a current', async () => {
    const simulation = await LevelSimulation.create(WORLD_06_LEVELS[1]!);
    try {
      simulation.playerBody.setTranslation({ x: 4.5, y: 2.3 }, true);
      simulation.applyForm('balloon');
      const initialY = simulation.snapshot().y;
      let state = simulation.snapshot();
      for (let i = 0; i < 30; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.y).toBeGreaterThan(initialY);
      expect(state.vx).toBeGreaterThan(0.02);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_06_LEVELS)('$id: the guided route floats through obstacles and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    expect(result.requiredFormsUsed, JSON.stringify(result)).toContain('balloon');
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank).toBe('S+');
    expect(result.finalY).toBeGreaterThanOrEqual(level.goal.y - 0.25);
    expect(result.finalY).toBeLessThanOrEqual(level.goal.y + 0.7);
  });
});
