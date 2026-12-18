import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_11_LEVELS } from '../../src/levels/world11';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 11', () => {
  it('declares the volcanic campaign and its new fire form', () => {
    expect(WORLD_11_LEVELS.map((level) => level.id)).toEqual(['w11-l01', 'w11-l02', 'w11-l03']);
    expect(WORLD_11_LEVELS[0]!.unlocksForm).toBe('fire');
    expect(WORLD_11_LEVELS.every((level) => level.biome === 'volcano' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_11_LEVELS)).toEqual([]);
  });

  it('melts a block on contact and restores it only on a level reset', async () => {
    const simulation = await LevelSimulation.create(WORLD_11_LEVELS[0]!);
    try {
      simulation.applyForm('fire');
      simulation.playerBody.setTranslation({ x: 6.2, y: 0.38 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().meltedIceBlocks['frosted-sluice']).toBe(true);
      simulation.applyForm('normal');
      expect(simulation.snapshot().meltedIceBlocks['frosted-sluice']).toBe(true);
      simulation.resetPlayer();
      expect(simulation.snapshot().meltedIceBlocks['frosted-sluice']).toBe(false);
    } finally {
      simulation.dispose();
    }
  });

  it('opens a thermal gate when Fire overlaps its sensor', async () => {
    const simulation = await LevelSimulation.create(WORLD_11_LEVELS[0]!);
    try {
      expect(simulation.snapshot().thermalGatesOpen['kiln-door']).toBe(false);
      simulation.applyForm('fire');
      simulation.playerBody.setTranslation({ x: 11.3, y: 0.42 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().thermalSensors['kiln-sensor']).toBe(true);
      expect(simulation.snapshot().thermalGatesOpen['kiln-door']).toBe(true);
    } finally {
      simulation.dispose();
    }
  });

  it('resists heat and takes double damage from water as Fire', async () => {
    const simulation = await LevelSimulation.create(WORLD_11_LEVELS[0]!);
    try {
      simulation.applyForm('fire');
      simulation.playerBody.setTranslation({ x: 20.5, y: 0.22 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().health).toBe(100);
      simulation.playerBody.setTranslation({ x: 14, y: 0.22 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().health).toBe(76);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_11_LEVELS)('$id: guided route opens its gates and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    for (const gate of level.thermalGates ?? []) expect(result.gatesOpened, JSON.stringify(result)).toContain(gate.id);
  });
});
