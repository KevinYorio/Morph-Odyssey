import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_19_LEVELS } from '../../src/levels/world19';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 19', () => {
  it('declara la transformación Split, tres niveles y mecanismos conectados', () => {
    expect(WORLD_19_LEVELS.map((level) => level.id)).toEqual(['w19-l01', 'w19-l02', 'w19-l03']);
    expect(WORLD_19_LEVELS[0]!.unlocksForm).toBe('split');
    expect(WORLD_19_LEVELS.every((level) => level.biome === 'split-realm' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_19_LEVELS)).toEqual([]);
    const invalid = { ...WORLD_19_LEVELS[0]!, splitCount: 1 } as unknown as LevelDefinition;
    expect(validateLevels([invalid])).toContain('w19-l01: Split must create between 2 and 4 bodies');
    const dangling: LevelDefinition = { ...WORLD_19_LEVELS[0]!, splitGates: [{ id: 'bad-gate', x: 15, y: 1, width: 1, height: 2, plateIds: ['missing-a', 'missing-b'] }] };
    expect(validateLevels([dangling]).some((error) => error.includes('references missing Split pressure plate'))).toBe(true);
  });

  it('creates stable independent bodies, switches focus and only merges inside a shared zone', async () => {
    const simulation = await LevelSimulation.create(WORLD_19_LEVELS[0]!);
    try {
      simulation.applyForm('split');
      let state = simulation.snapshot();
      expect(state.splitBodies).toHaveLength(2);
      const copyStartX = state.splitBodies[1]!.x;
      for (let i = 0; i < 30; i += 1) state = simulation.step({ moveX: 1, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.x).toBeGreaterThan(1.1);
      expect(state.splitBodies[1]!.x).toBeCloseTo(copyStartX, 2);
      expect(simulation.canApplyForm('normal')).toBe(false);
      state = simulation.step({ moveX: 0, moveY: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.splitBodies[1]!.focused).toBe(true);
      simulation.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      simulation.playerBody.setTranslation({ x: 7, y: 0.4 }, true);
      simulation.splitBodies[0]!.body.setTranslation({ x: 8.3, y: 0.4 }, true);
      expect(simulation.canApplyForm('normal')).toBe(true);
      const selectedX = simulation.snapshot().x;
      simulation.applyForm('normal');
      expect(simulation.snapshot().splitBodies).toHaveLength(0);
      expect(simulation.snapshot().x).toBeCloseTo(selectedX, 4);
    } finally {
      simulation.dispose();
    }
  });

  it('holds a split gate open after distinct bodies press every linked plate together', async () => {
    const simulation = await LevelSimulation.create(WORLD_19_LEVELS[0]!);
    try {
      simulation.applyForm('split');
      simulation.playerBody.setTranslation({ x: 6, y: 0.4 }, true);
      simulation.splitBodies[0]!.body.setTranslation({ x: 9.2, y: 0.4 }, true);
      let state = simulation.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.splitPressurePlates).toEqual({ 'echo-plate-a': true, 'echo-plate-b': true });
      expect(state.splitGatesOpen['paired-gate']).toBe(true);
      simulation.splitBodies[0]!.body.setTranslation({ x: 12, y: 0.4 }, true);
      state = simulation.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.splitPressurePlates['echo-plate-b']).toBe(false);
      expect(state.splitGatesOpen['paired-gate']).toBe(true);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_19_LEVELS)('$id: la ruta usa las formas y resuelve las placas antes de S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    for (const gate of level.splitGates ?? []) expect(result.splitGatesOpen[gate.id], JSON.stringify(result)).toBe(true);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
  });
});
