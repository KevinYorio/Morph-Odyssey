import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_12_LEVELS } from '../../src/levels/world12';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 12', () => {
  it('declares the storm campaign and unlocks Glider', () => {
    expect(WORLD_12_LEVELS.map((level) => level.id)).toEqual(['w12-l01', 'w12-l02', 'w12-l03']);
    expect(WORLD_12_LEVELS[0]!.unlocksForm).toBe('glider');
    expect(WORLD_12_LEVELS.every((level) => level.biome === 'storm' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_12_LEVELS)).toEqual([]);
    const invalidCurrent = {
      ...WORLD_12_LEVELS[0]!,
      currents: [{ ...WORLD_12_LEVELS[0]!.currents![0]!, preferredForm: 'balloon' as const }],
    };
    expect(validateLevels([invalidCurrent])).toContain('w12-l01/long-lift: preferred current form is not available');
  });

  it('descends slowly without a current and climbs inside an updraft', async () => {
    const simulation = await LevelSimulation.create(WORLD_12_LEVELS[0]!);
    try {
      simulation.applyForm('glider');
      simulation.playerBody.setTranslation({ x: 1, y: 7 }, true);
      simulation.playerBody.setLinvel({ x: 0, y: 0 }, true);
      let state = simulation.snapshot();
      for (let i = 0; i < 60; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.vy).toBeLessThan(-1.8);
      expect(state.vy).toBeGreaterThan(-2.8);
      expect(state.y).toBeLessThan(7);

      simulation.playerBody.setTranslation({ x: 7, y: 3 }, true);
      simulation.playerBody.setLinvel({ x: 0, y: 0 }, true);
      for (let i = 0; i < 60; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.vy).toBeGreaterThan(2);
      expect(state.y).toBeGreaterThan(3);
    } finally {
      simulation.dispose();
    }
  });

  it('rejects the wide Glider collider beside a narrow marked spire', async () => {
    const simulation = await LevelSimulation.create(WORLD_12_LEVELS[1]!);
    try {
      const wall = WORLD_12_LEVELS[1]!.platforms.find((platform) => platform.id === 'storm-spire')!;
      simulation.playerBody.setTranslation({ x: wall.x - wall.width / 2 - 0.4, y: wall.y }, true);
      expect(simulation.canApplyForm('normal')).toBe(true);
      expect(simulation.canApplyForm('glider')).toBe(false);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_12_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
  });
});
