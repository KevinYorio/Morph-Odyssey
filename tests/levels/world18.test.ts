import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_18_LEVELS } from '../../src/levels/world18';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 18', () => {
  it('declares three fractured-gravity levels and validates the force fields', () => {
    expect(WORLD_18_LEVELS.map((level) => level.id)).toEqual(['w18-l01', 'w18-l02', 'w18-l03']);
    expect(WORLD_18_LEVELS[0]!.unlocksForm).toBe('parachute');
    expect(WORLD_18_LEVELS.every((level) => level.biome === 'fractured-void' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_18_LEVELS)).toEqual([]);
    const invalid: LevelDefinition = { ...WORLD_18_LEVELS[0]!, gravityZones: [{ id: 'bad-field', x: 1, y: 1, width: 2, height: 2, gravityScale: 3 }] };
    expect(validateLevels([invalid])).toContain('w18-l01/bad-field: gravity scale must be finite and between -2.5 and 2.5');
  });

  it('limits parachute descent and side drift while gravity still moves it', async () => {
    const simulation = await LevelSimulation.create(WORLD_18_LEVELS[0]!);
    try {
      simulation.playerBody.setTranslation({ x: 10, y: 13 }, true);
      simulation.applyForm('parachute');
      const startX = simulation.snapshot().x;
      const startY = simulation.snapshot().y;
      let state = simulation.snapshot();
      for (let i = 0; i < 180; i += 1) state = simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.y).toBeLessThan(startY);
      expect(state.vy).toBeGreaterThan(-2.7);
      expect(state.x - startX).toBeLessThan(4.2);
    } finally {
      simulation.dispose();
    }
  });

  it('reversed gravity pulls upward in its marked region', async () => {
    const simulation = await LevelSimulation.create(WORLD_18_LEVELS[1]!);
    try {
      simulation.playerBody.setTranslation({ x: 11, y: 6 }, true);
      let state = simulation.snapshot();
      for (let i = 0; i < 15; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.vy).toBeGreaterThan(0);
      expect(state.y).toBeGreaterThan(6);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_18_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    for (const zone of level.gravityZones ?? []) expect(result.obstaclesPassed, JSON.stringify(result)).toContain(zone.id);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
  });
});
