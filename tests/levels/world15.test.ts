import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_15_LEVELS } from '../../src/levels/world15';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 15', () => {
  it('declares giant plates, pushable structures and form-specific cracked floors', () => {
    expect(WORLD_15_LEVELS.map((level) => level.id)).toEqual(['w15-l01', 'w15-l02', 'w15-l03']);
    expect(WORLD_15_LEVELS[0]!.unlocksForm).toBe('giant');
    expect(WORLD_15_LEVELS.every((level) => level.biome === 'organic-interior' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_15_LEVELS)).toEqual([]);
    const invalid: LevelDefinition = { ...WORLD_15_LEVELS[0]!, allowedForms: ['normal'] };
    expect(validateLevels([invalid])).toContain('w15-l01: giant mechanisms require Giant in allowedForms');
    const invalidLauncher: LevelDefinition = { ...WORLD_15_LEVELS[2]!, allowedForms: ['normal', 'giant', 'stone', 'sheet'] };
    expect(validateLevels([invalidLauncher])).toContain('w15-l03/elastic-fiber: rubber launchers require an elastic surface and Rubber in allowedForms');
  });

  it('makes Giant heavy, slow, and too large for a contracted passage', async () => {
    const level: LevelDefinition = {
      ...WORLD_15_LEVELS[1]!,
      platforms: [{ id: 'low-clearance', x: 3.5, y: 1.1, width: 2.2, height: 0.45, material: 'living' }],
    };
    const simulation = await LevelSimulation.create(level);
    try {
      const naturalMass = simulation.playerBody.mass();
      simulation.applyForm('giant');
      expect(simulation.playerBody.mass()).toBeGreaterThan(naturalMass * 4);
      simulation.applyForm('normal');
      simulation.playerBody.setTranslation({ x: 3.5, y: 0.4 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.canApplyForm('normal')).toBe(true);
      expect(simulation.canApplyForm('giant')).toBe(false);
    } finally {
      simulation.dispose();
    }
  });

  it('pushes the cellular block, presses its plate, and resets both states', async () => {
    const simulation = await LevelSimulation.create(WORLD_15_LEVELS[0]!);
    try {
      simulation.applyForm('giant');
      simulation.playerBody.setTranslation({ x: 3.1, y: 0.68 }, true);
      let state = simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.giantPressurePlates['root-pressure-plate']).toBe(true);
      expect(state.giantGatesOpen['heart-door']).toBe(true);

      simulation.playerBody.setTranslation({ x: 12.35, y: 0.72 }, true);
      const initialX = state.pushableBlockPositions[0]!.x;
      for (let i = 0; i < 60; i += 1) state = simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.pushableBlockPositions[0]!.x).toBeGreaterThan(initialX);
      expect(state.pushableBlockPositions[0]!.x).toBeLessThanOrEqual(22);
      simulation.resetPlayer();
      state = simulation.snapshot();
      expect(state.giantGatesOpen['heart-door']).toBe(false);
      expect(state.pushableBlockPositions[0]!.x).toBe(initialX);
    } finally {
      simulation.dispose();
    }
  });

  it('breaks a marked membrane only with its configured form', async () => {
    const simulation = await LevelSimulation.create(WORLD_15_LEVELS[2]!);
    try {
      simulation.applyForm('giant');
      simulation.playerBody.setTranslation({ x: 26, y: 0.8 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().crackedFloorsBroken['brittle-membrane']).toBe(false);
      simulation.applyForm('stone');
      simulation.step({ moveX: 0, springHeld: false, springReleased: false, stoneSmashPressed: true }, FIXED_DT);
      expect(simulation.snapshot().crackedFloorsBroken['brittle-membrane']).toBe(true);
    } finally {
      simulation.dispose();
    }
  });

  it('lets Rubber cross an elastic fiber with a forward bounce', async () => {
    const simulation = await LevelSimulation.create(WORLD_15_LEVELS[2]!);
    try {
      simulation.applyForm('rubber');
      simulation.playerBody.setTranslation({ x: 36.8, y: 0.36 }, true);
      simulation.playerBody.setLinvel({ x: 4.5, y: 0 }, true);
      const state = simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.vy).toBeGreaterThan(6.0);
      expect(state.x).toBeGreaterThan(36.8);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_15_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    if (level.id === 'w15-l03') expect(result.obstaclesPassed).toContain('elastic-fiber');
    for (const gate of level.giantGates ?? []) expect(result.giantGatesOpen[gate.id], JSON.stringify(result)).toBe(true);
    for (const floor of level.crackedFloors ?? []) expect(result.crackedFloorsBroken[floor.id], JSON.stringify(result)).toBe(true);
    for (const block of level.pushableBlocks ?? []) {
      const moved = result.pushableBlockPositions.find((position) => position.id === block.id);
      expect(moved?.x, JSON.stringify(result)).toBeGreaterThan(block.x);
      if (block.dockAtMax) expect(moved?.docked, JSON.stringify(result)).toBe(true);
    }
  });
});
