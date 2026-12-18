import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_09_LEVELS } from '../../src/levels/world09';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 9', () => {
  it('declares desert routes, physical ramps and one advancing sand front', () => {
    expect(WORLD_09_LEVELS.map((level) => level.id)).toEqual(['w09-l01', 'w09-l02', 'w09-l03']);
    expect(WORLD_09_LEVELS[0]!.unlocksForm).toBe('ball');
    expect(WORLD_09_LEVELS.every((level) => level.biome === 'sand-dunes' && level.damageEnabled)).toBe(true);
    expect(WORLD_09_LEVELS.flatMap((level) => level.ramps ?? []).length).toBeGreaterThanOrEqual(7);
    expect(WORLD_09_LEVELS[2]!.movingPlatforms[0]!.motion.mode).toBe('advance');
    expect(validateLevels(WORLD_09_LEVELS)).toEqual([]);
  });

  it('ball accelerates downhill and loses speed slowly without steering', async () => {
    const simulation = await LevelSimulation.create(WORLD_09_LEVELS[0]!);
    try {
      simulation.applyForm('ball');
      simulation.playerBody.setTranslation({ x: 15.5, y: 1.45 }, true);
      let state = simulation.snapshot();
      for (let i = 0; i < 30; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.vx).toBeGreaterThan(0.5);
    } finally {
      simulation.dispose();
    }
  });

  it('sand front advances toward the route monotonically', async () => {
    const simulation = await LevelSimulation.create(WORLD_09_LEVELS[2]!);
    try {
      const start = simulation.snapshot().movingPlatformPositions[0]!.x;
      for (let i = 0; i < 120; i += 1) simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      const after = simulation.snapshot().movingPlatformPositions[0]!.x;
      expect(after).toBeGreaterThan(start);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_09_LEVELS)('$id: guided route uses its forms and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    if (level.id === 'w09-l03') expect(result.movingPlatformTravel[0]).toBeGreaterThan(1);
  });
});
