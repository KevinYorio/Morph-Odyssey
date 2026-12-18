import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_13_LEVELS } from '../../src/levels/world13';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 13', () => {
  it('declares marked, timed magnetic objects and unlocks Magnet', () => {
    expect(WORLD_13_LEVELS.map((level) => level.id)).toEqual(['w13-l01', 'w13-l02', 'w13-l03']);
    expect(WORLD_13_LEVELS[0]!.unlocksForm).toBe('magnet');
    expect(WORLD_13_LEVELS.every((level) => level.biome === 'magnetic-zone' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_13_LEVELS)).toEqual([]);
    const invalid: LevelDefinition = { ...WORLD_13_LEVELS[0]!, allowedForms: ['normal'] };
    expect(validateLevels([invalid])).toContain('w13-l01: magnetic objects require Magnet in allowedForms');
  });

  it('repels like poles, attracts opposites, toggles once per hold and resets polarity', async () => {
    const level: LevelDefinition = { ...WORLD_13_LEVELS[0]!, magneticObjects: [WORLD_13_LEVELS[0]!.magneticObjects![1]!] };
    const simulation = await LevelSimulation.create(level);
    try {
      simulation.applyForm('magnet');
      simulation.playerBody.setTranslation({ x: 5.5, y: 1.2 }, true);
      simulation.playerBody.setLinvel({ x: 0, y: 0 }, true);
      let state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.magneticPolarity).toBe(1);
      expect(state.vx).toBeLessThan(0);

      simulation.playerBody.setTranslation({ x: 5.5, y: 1.2 }, true);
      simulation.playerBody.setLinvel({ x: 0, y: 0 }, true);
      state = simulation.step({ moveX: 0, springHeld: false, springReleased: false, magnetActionHeld: true }, FIXED_DT);
      expect(state.magneticPolarity).toBe(-1);
      expect(state.vx).toBeGreaterThan(0);
      for (let i = 0; i < 12; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false, magnetActionHeld: true }, FIXED_DT);
      expect(state.magneticPolarity).toBe(-1);
      simulation.resetPlayer();
      expect(simulation.snapshot().magneticPolarity).toBe(1);
    } finally {
      simulation.dispose();
    }
  });

  it('shows magnetic pulses turning off and back on by their configured cycle', async () => {
    const simulation = await LevelSimulation.create(WORLD_13_LEVELS[2]!);
    try {
      expect(simulation.snapshot().magneticObjectsActive['timed-north-pulse']).toBe(true);
      let state = simulation.snapshot();
      for (let i = 0; i < 220; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.magneticObjectsActive['timed-north-pulse']).toBe(false);
      for (let i = 0; i < 200; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.magneticObjectsActive['timed-north-pulse']).toBe(true);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_13_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    for (const object of level.magneticObjects ?? []) expect(result.obstaclesPassed, JSON.stringify(result)).toContain(object.id);
  });
});
