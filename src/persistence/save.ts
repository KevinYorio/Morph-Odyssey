import type { Rank } from '../core/ranks';

export const SAVE_KEY = 'morph-odyssey.save.v1';

export interface LevelRecord {
  bestMs: number;
  rank: Rank;
}

export type GamepadAction = 'left' | 'right' | 'up' | 'down' | 'action' | 'previous' | 'next' | 'restart' | 'pause' | 'confirm' | 'cancel';

export interface GameSave {
  schemaVersion: 1;
  completedLevels: string[];
  records: Record<string, LevelRecord>;
  timeTrialRecords: Record<string, LevelRecord>;
  endlessRecordMs: number;
  endlessRecordSeed: number | null;
  endlessRecordSegments: number;
  achievements: string[];
  options: {
    masterVolume: number;
    musicVolume: number;
    effectsVolume: number;
    voiceVolume: number;
    muted: boolean;
    reducedMotion: boolean;
    gamepadDeadzone: number;
    gamepadSensitivity: number;
    vibration: boolean;
    keyBindings: Partial<Record<'left' | 'right' | 'up' | 'down' | 'action' | 'previous' | 'next' | 'restart' | 'pause' | 'confirm' | 'cancel', string>>;
    gamepadBindings: Partial<Record<GamepadAction, number>>;
  };
}

export const NEW_SAVE: GameSave = {
  schemaVersion: 1,
  completedLevels: [],
  records: {},
  timeTrialRecords: {},
  endlessRecordMs: 0,
  endlessRecordSeed: null,
  endlessRecordSegments: 0,
  achievements: [],
  options: {
    masterVolume: 0.8,
    musicVolume: 0.55,
    effectsVolume: 0.8,
    voiceVolume: 0.65,
    muted: false,
    reducedMotion: false,
    gamepadDeadzone: 0.18,
    gamepadSensitivity: 1,
    vibration: false,
    keyBindings: {},
    gamepadBindings: {},
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validRecord(value: unknown): value is LevelRecord {
  return isRecord(value) && Number.isFinite(value.bestMs) && Number(value.bestMs) >= 0 && ['D', 'C', 'B', 'A', 'S', 'S+'].includes(String(value.rank));
}

export function parseSave(value: string | null): GameSave {
  if (!value) return structuredClone(NEW_SAVE);
  try {
    const parsed: unknown = JSON.parse(value);
    if (!isRecord(parsed) || parsed.schemaVersion !== 1) return structuredClone(NEW_SAVE);
    const records = isRecord(parsed.records) ? parsed.records : {};
    const timeTrialRecords = isRecord(parsed.timeTrialRecords) ? parsed.timeTrialRecords : {};
    const endlessRecordMs = typeof parsed.endlessRecordMs === 'number' && Number.isFinite(parsed.endlessRecordMs) ? Math.max(0, parsed.endlessRecordMs) : 0;
    const endlessRecordSeed = typeof parsed.endlessRecordSeed === 'number' && Number.isFinite(parsed.endlessRecordSeed) ? Math.abs(Math.trunc(parsed.endlessRecordSeed)) : null;
    const endlessRecordSegments = typeof parsed.endlessRecordSegments === 'number' && Number.isFinite(parsed.endlessRecordSegments) ? Math.max(0, Math.floor(parsed.endlessRecordSegments)) : 0;
    const options = isRecord(parsed.options) ? parsed.options : {};
    const clamp = (item: unknown, fallback: number, min: number, max: number): number => {
      const number = typeof item === 'number' && Number.isFinite(item) ? item : fallback;
      return Math.min(max, Math.max(min, number));
    };
    return {
      schemaVersion: 1,
      completedLevels: Array.isArray(parsed.completedLevels) ? [...new Set(parsed.completedLevels.filter((id): id is string => typeof id === 'string'))] : [],
      records: Object.fromEntries(Object.entries(records).filter((entry): entry is [string, LevelRecord] => validRecord(entry[1]))),
      timeTrialRecords: Object.fromEntries(Object.entries(timeTrialRecords).filter((entry): entry is [string, LevelRecord] => validRecord(entry[1]))),
      endlessRecordMs,
      endlessRecordSeed,
      endlessRecordSegments,
      achievements: Array.isArray(parsed.achievements) ? [...new Set(parsed.achievements.filter((id): id is string => typeof id === 'string'))] : [],
      options: {
        masterVolume: clamp(options.masterVolume, 0.8, 0, 1),
        musicVolume: clamp(options.musicVolume, 0.55, 0, 1),
        effectsVolume: clamp(options.effectsVolume, 0.8, 0, 1),
        voiceVolume: clamp(options.voiceVolume, NEW_SAVE.options.voiceVolume, 0, 1),
        muted: options.muted === true,
        reducedMotion: typeof options.reducedMotion === 'boolean' ? options.reducedMotion : false,
        gamepadDeadzone: clamp(options.gamepadDeadzone, 0.18, 0, 0.8),
        gamepadSensitivity: clamp(options.gamepadSensitivity, 1, 0.25, 2),
        vibration: typeof options.vibration === 'boolean' ? options.vibration : false,
        keyBindings: isRecord(options.keyBindings)
          ? Object.fromEntries(Object.entries(options.keyBindings).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0 && entry[1].length <= 32)) as GameSave['options']['keyBindings']
          : {},
        gamepadBindings: isRecord(options.gamepadBindings)
          ? Object.fromEntries(Object.entries(options.gamepadBindings).filter((entry): entry is [GamepadAction, number] => typeof entry[1] === 'number' && Number.isInteger(entry[1]) && entry[1] >= 0 && entry[1] <= 31))
          : {},
      },
    };
  } catch {
    return structuredClone(NEW_SAVE);
  }
}

export function canStartLevel(save: GameSave, levelId: string): boolean {
  if (levelId === 'w01-l01') return true;
  const [worldText, levelText] = levelId.split('-l');
  const levelNumber = Number(levelText);
  if (levelNumber > 1) return save.completedLevels.includes(`${worldText}-l${String(levelNumber - 1).padStart(2, '0')}`);
  const worldNumber = Number(worldText?.slice(1));
  const previousWorld = worldNumber - 1;
  return worldNumber > 1 && Number.isInteger(previousWorld)
    && save.completedLevels.includes(`w${String(previousWorld).padStart(2, '0')}-l03`);
}

export function completeLevel(save: GameSave, levelId: string, record: LevelRecord): GameSave {
  const existing = save.records[levelId];
  const nextRecord = !existing || record.bestMs < existing.bestMs ? record : existing;
  return {
    ...save,
    completedLevels: [...new Set([...save.completedLevels, levelId])],
    records: { ...save.records, [levelId]: nextRecord },
  };
}

export function recordTimeTrial(save: GameSave, levelId: string, record: LevelRecord): GameSave {
  const existing = save.timeTrialRecords[levelId];
  const nextRecord = !existing || record.bestMs < existing.bestMs ? record : existing;
  return { ...save, timeTrialRecords: { ...save.timeTrialRecords, [levelId]: nextRecord } };
}

export function recordEndless(save: GameSave, elapsedMs: number, seed: number, segments: number): { save: GameSave; improved: boolean } {
  const improved = elapsedMs > save.endlessRecordMs;
  if (!improved) return { save, improved: false };
  return {
    improved: true,
    save: {
      ...save,
      endlessRecordMs: Math.floor(elapsedMs),
      endlessRecordSeed: Math.abs(Math.trunc(seed)),
      endlessRecordSegments: Math.max(0, Math.floor(segments)),
    },
  };
}

export function loadSave(storage: Pick<Storage, 'getItem' | 'setItem'> | null): GameSave {
  if (!storage) return structuredClone(NEW_SAVE);
  try { return parseSave(storage.getItem(SAVE_KEY)); } catch { return structuredClone(NEW_SAVE); }
}

export function persistSave(save: GameSave, storage: Pick<Storage, 'setItem'> | null): boolean {
  if (!storage) return false;
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch { return false; }
}
