import { describe, expect, it } from 'vitest';
import { canStartLevel, completeLevel, NEW_SAVE, parseSave, persistSave, recordEndless, recordTimeTrial, type GameSave } from '../../src/persistence/save';

describe('guardado local', () => {
  it('recupera JSON inválido sin bloquear el juego', () => {
    expect(parseSave('{broken').schemaVersion).toBe(1);
    expect(parseSave(null).completedLevels).toEqual([]);
  });

  it('deduplica progreso, valida récords y acota opciones', () => {
    const candidate = {
      ...NEW_SAVE,
      completedLevels: ['w01-l01', 'w01-l01', 23],
      records: { 'w01-l01': { bestMs: 3000, rank: 'S+' }, invalid: { bestMs: -5, rank: 'wat' } },
      options: { ...NEW_SAVE.options, masterVolume: 4 },
    };
    const save = parseSave(JSON.stringify(candidate));
    expect(save.completedLevels).toEqual(['w01-l01']);
    expect(save.records['w01-l01']?.bestMs).toBe(3000);
    expect(save.records.invalid).toBeUndefined();
    expect(save.options.masterVolume).toBe(1);
  });

  it('desbloquea secuencialmente y conserva solo el mejor tiempo', () => {
    expect(canStartLevel(NEW_SAVE, 'w01-l02')).toBe(false);
    const first = completeLevel(NEW_SAVE, 'w01-l01', { bestMs: 20_000, rank: 'S' });
    expect(canStartLevel(first, 'w01-l02')).toBe(true);
    expect(canStartLevel(first, 'w02-l01')).toBe(false);
    const second = completeLevel(first, 'w01-l02', { bestMs: 30_000, rank: 'A' });
    const third = completeLevel(second, 'w01-l03', { bestMs: 40_000, rank: 'B' });
    expect(canStartLevel(third, 'w02-l01')).toBe(true);
    const slower = completeLevel(first, 'w01-l01', { bestMs: 25_000, rank: 'A' });
    expect(slower.records['w01-l01']).toEqual({ bestMs: 20_000, rank: 'S' });
  });

  it('tolera almacenamiento del navegador deshabilitado', () => {
    const denied: Pick<Storage, 'setItem'> = { setItem: () => { throw new Error('blocked'); } };
    expect(persistSave(NEW_SAVE as GameSave, denied)).toBe(false);
  });

  it('mantiene rÃ©cords de contrarreloj separados de la campaÃ±a y mejora la marca infinita', () => {
    const campaign = completeLevel(NEW_SAVE, 'w01-l01', { bestMs: 20_000, rank: 'S' });
    const timeTrial = recordTimeTrial(campaign, 'w01-l01', { bestMs: 18_000, rank: 'S+' });
    expect(timeTrial.records['w01-l01']).toEqual({ bestMs: 20_000, rank: 'S' });
    expect(timeTrial.timeTrialRecords['w01-l01']).toEqual({ bestMs: 18_000, rank: 'S+' });
    const first = recordEndless(timeTrial, 65_000, 2468, 3);
    const slower = recordEndless(first.save, 64_000, 37, 2);
    expect(first.improved).toBe(true);
    expect(slower.improved).toBe(false);
    expect(slower.save.endlessRecordMs).toBe(65_000);
    expect(slower.save.endlessRecordSeed).toBe(2468);
    const restored = parseSave(JSON.stringify(first.save));
    expect(restored.endlessRecordSegments).toBe(3);
    expect(restored.timeTrialRecords['w01-l01']?.rank).toBe('S+');
  });

  it('lee controles de mando antiguos, filtra índices inválidos y conserva la semilla segura', () => {
    const restored = parseSave(JSON.stringify({
      ...NEW_SAVE,
      options: { ...NEW_SAVE.options, gamepadBindings: { action: 2, restart: -1, pause: 100 } },
      endlessRecordSeed: -42,
      endlessRecordSegments: 7.9,
    }));
    expect(restored.options.gamepadBindings).toEqual({ action: 2 });
    expect(restored.endlessRecordSeed).toBe(42);
    expect(restored.endlessRecordSegments).toBe(7);
  });
});
