import { describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS } from '../../src/levels';
import type { FormId } from '../../src/levels/types';
import { ENDLESS_SLOW_TEMPLATES, generateEndlessSegment, unlockedFormsFromCompletedLevels, validateEndlessSegment } from '../../src/modes/endless';
import { createSession } from '../../src/simulation/session';
import { FIXED_DT } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

const allForms = CAMPAIGN_LEVELS.reduce<FormId[]>((forms, level) => [...new Set([...forms, ...level.allowedForms])], ['normal']);

describe('supervivencia infinita', () => {
  it('genera secuencias reproducibles y cambia de segmento sin repetir el anterior', () => {
    const run = (seed: number) => {
      const segments = [];
      let previous: string | undefined;
      for (let index = 0; index < 30; index += 1) {
        const segment = generateEndlessSegment(seed, index, allForms, previous);
        segments.push(segment);
        previous = segment.templateId;
      }
      return segments;
    };
    const a = run(4271);
    const b = run(4271);
    expect(a.map(({ templateId, level, difficulty }) => [templateId, level.environmentalFront?.speed, difficulty]))
      .toEqual(b.map(({ templateId, level, difficulty }) => [templateId, level.environmentalFront?.speed, difficulty]));
    expect(a.map((segment) => segment.difficulty)).toEqual(Array.from({ length: 30 }, (_, index) => index + 1));
    expect(a.every((segment, index) => index === 0 || segment.templateId !== a[index - 1]?.templateId)).toBe(true);
  });

  it('usa una llanura segura sin formas desbloqueadas y sólo pide formas disponibles', () => {
    const fresh = generateEndlessSegment(4, 0, ['normal']);
    expect(fresh.templateId).toBe('endless-fallback');
    expect(fresh.level.allowedForms).toEqual(['normal']);
    const spring = generateEndlessSegment(4, 0, ['normal', 'spring']);
    expect(spring.templateId).toBe('w01-l01');
    expect(spring.requiredForms).toEqual(['spring']);
    expect(validateEndlessSegment(spring, ['normal', 'spring'])).toEqual([]);
  });

  it('deriva las formas desbloqueadas sólo de los niveles de campaña completados', () => {
    expect(unlockedFormsFromCompletedLevels([])).toEqual(['normal']);
    expect(unlockedFormsFromCompletedLevels(['w01-l01'])).toEqual(['normal', 'spring']);
    expect(unlockedFormsFromCompletedLevels(['w01-l01', 'w02-l01'])).toContain('mini');
  });

  it.each([0, 1, 6, 20])('conserva una ruta S+ resoluble en el tramo de plantilla %i', async (index) => {
    const segment = generateEndlessSegment(182, index, allForms);
    const { environmentalFront: _front, ...safeLevel } = segment.level;
    const route = await runGuidedRoute(safeLevel);
    expect(route.phase, JSON.stringify({ segment: segment.templateId, route })).toBe('won');
    expect(route.rank, segment.templateId).toBe('S+');
    expect(segment.requiredForms.every((form) => segment.level.allowedForms.includes(form))).toBe(true);
  });

  it('la marea alcanza a Morphling inmóvil y termina la supervivencia', async () => {
    const segment = generateEndlessSegment(1, 0, ['normal']);
    const session = await createSession(segment.level, 'endless', 0);
    try {
      let state = session.snapshot();
      for (let index = 0; index < 3_600 && session.phase === 'running'; index += 1) {
        state = session.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      }
      expect(state.simulation.environmentalFrontX).toBeGreaterThan(segment.level.spawn.x - 0.38);
      expect(session.phase).toBe('gameover');
      expect(state.simulation.health).toBe(0);
    } finally {
      session.simulation.dispose();
    }
  });

  it.each(CAMPAIGN_LEVELS.filter((level) => !ENDLESS_SLOW_TEMPLATES.has(level.id)))('la ruta validada $id puede superar un tramo con la marea a velocidad máxima', async (sourceLevel) => {
    const level = structuredClone(sourceLevel);
    level.id = `endless-probe-${sourceLevel.id}`;
    level.environmentalFront = { startX: level.spawn.x - 28, speed: 1.75 };
    const route = await runGuidedRoute(level, 'endless');
    expect(route.phase, JSON.stringify({ id: sourceLevel.id, route })).toBe('segmentComplete');
    expect(route.finalX).toBeGreaterThan(sourceLevel.goal.x - sourceLevel.goal.width / 2 - 0.9);
  });

  it('excluye seis rutas de campaña demasiado lentas para la marea infinita', () => {
    expect(ENDLESS_SLOW_TEMPLATES).toEqual(new Set(['w07-l01', 'w07-l02', 'w08-l02', 'w09-l03', 'w12-l02', 'w13-l03']));
  });
});
