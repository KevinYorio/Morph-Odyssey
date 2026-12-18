import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_16_LEVELS } from '../../src/levels/world16';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 16', () => {
  it('declares porosity filters, gas currents, and the combined core route', () => {
    expect(WORLD_16_LEVELS.map((level) => level.id)).toEqual(['w16-l01', 'w16-l02', 'w16-l03']);
    expect(WORLD_16_LEVELS[0]!.unlocksForm).toBe('gas');
    expect(WORLD_16_LEVELS.every((level) => level.biome === 'porous-cave' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_16_LEVELS)).toEqual([]);
    const invalid: LevelDefinition = { ...WORLD_16_LEVELS[0]!, allowedForms: ['normal'] };
    expect(validateLevels([invalid])).toContain('w16-l01: porous filters require Gas in allowedForms');
  });

  it('blocks Natural at a porous filter, lets Gas pass, and resets filter progress', async () => {
    const level = WORLD_16_LEVELS[0]!;
    const simulation = await LevelSimulation.create(level);
    try {
      const naturalDensity = simulation.playerCollider.density();
      for (let i = 0; i < 360; i += 1) simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().x).toBeLessThan(level.porousFilters![0]!.x - level.porousFilters![0]!.width / 2);
      simulation.applyForm('gas');
      expect(simulation.playerCollider.density()).toBeLessThan(naturalDensity);
      for (let i = 0; i < 260; i += 1) simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().porousFiltersPassed['mica-filter']).toBe(true);
      expect(simulation.porousFilters[0]!.collider.isSensor()).toBe(true);
      simulation.playerBody.setTranslation({ x: level.porousFilters![0]!.x, y: level.porousFilters![0]!.y }, true);
      expect(simulation.canApplyForm('normal')).toBe(false);
      simulation.resetPlayer();
      expect(simulation.snapshot().porousFiltersPassed['mica-filter']).toBe(false);
      expect(simulation.porousFilters[0]!.collider.isSensor()).toBe(false);
    } finally {
      simulation.dispose();
    }
  });

  it('makes gas drift faster than Natural inside a current', async () => {
    const level: LevelDefinition = {
      ...WORLD_16_LEVELS[0]!,
      currents: [{ id: 'test-draft', x: 3, y: 0.5, width: 8, height: 2, forceX: 4, forceY: 0 }],
    };
    const natural = await LevelSimulation.create(level);
    const gas = await LevelSimulation.create(level);
    try {
      gas.applyForm('gas');
      for (let i = 0; i < 36; i += 1) {
        natural.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
        gas.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      }
      expect(gas.snapshot().vx).toBeGreaterThan(natural.snapshot().vx * 1.8);
    } finally {
      natural.dispose();
      gas.dispose();
    }
  });

  it('keeps Gas solid against ordinary mineral walls', async () => {
    const level: LevelDefinition = {
      ...WORLD_16_LEVELS[0]!,
      porousFilters: [],
      platforms: [{ id: 'dense-mineral', x: 6, y: 1.5, width: 1.2, height: 3, material: 'root' }],
    };
    const simulation = await LevelSimulation.create(level);
    try {
      simulation.applyForm('gas');
      for (let i = 0; i < 300; i += 1) simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().x).toBeLessThan(5.4);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_16_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    for (const filter of level.porousFilters ?? []) expect(result.porousFiltersPassed[filter.id], JSON.stringify(result)).toBe(true);
    for (const floor of level.crackedFloors ?? []) expect(result.crackedFloorsBroken[floor.id], JSON.stringify(result)).toBe(true);
    for (const object of level.magneticObjects ?? []) expect(result.obstaclesPassed, JSON.stringify(result)).toContain(object.id);
    if (level.id === 'w16-l02') expect(result.gatesOpened).toContain('exhaust-shutter');
  });
});
