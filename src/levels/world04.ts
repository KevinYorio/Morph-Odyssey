import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w04',
  worldName: 'Ruinas de Piedra',
  biome: 'stone-ruins' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: true,
  gaps: [],
  movingPlatforms: [],
  platforms: [],
  timedGates: [],
  allowedForms: ['normal', 'stone'] as LevelDefinition['allowedForms'],
};

export const WORLD_04_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w04-l01', name: 'Peso antiguo', stage: 'learn', unlocksForm: 'stone',
    worldWidth: 23, goal: { x: 20.5, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 19_000,
    rankThresholdsMs: { 'S+': 6_500, S: 9_000, A: 11_500, B: 14_000, C: 16_500 },
    crackedFloors: [{ id: 'gate-column', x: 6.2, y: 1.15, width: 0.85, height: 2.3, requiredForm: 'stone' }],
    hazards: [
      { id: 'falling-rubble', x: 7.4, y: 0.22, width: 2.4, height: 0.44, kind: 'impact', damage: 25, intervalMs: 600 },
    ],
    tutorial: 'Acércate a la columna en Piedra y pulsa acción para quebrarla; después resiste los cascotes.',
    intendedRoute: ['transform:stone', 'approach:gate-column', 'smash:action', 'cross:falling-rubble:impact-resistant', 'goal'], seed: 1001,
  },
  {
    ...base, id: 'w04-l02', name: 'Columnas abatidas', stage: 'mastery', unlocksForm: null,
    worldWidth: 29, goal: { x: 26.2, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 20_000,
    rankThresholdsMs: { 'S+': 8_000, S: 10_500, A: 13_000, B: 15_500, C: 17_500 },
    crackedFloors: [
      { id: 'column-a', x: 6.5, y: 1.2, width: 0.9, height: 2.4, requiredForm: 'stone' },
      { id: 'column-b', x: 20.5, y: 1.25, width: 0.9, height: 2.5, requiredForm: 'stone' },
    ],
    hazards: [
      { id: 'stone-sweep-a', x: 9.2, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 20, intervalMs: 650 },
      { id: 'stone-sweep-b', x: 18, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 20, intervalMs: 650 },
    ],
    tutorial: 'Pulsa acción junto a cada columna para estallarla en fragmentos. Piedra aguanta los golpes del derrumbe.',
    intendedRoute: ['transform:stone', 'smash:column-a', 'cross:stone-sweep-a', 'smash:column-b', 'cross:stone-sweep-b', 'goal'], seed: 1102,
  },
  {
    ...base, id: 'w04-l03', name: 'Umbral de ruinas', stage: 'finale', unlocksForm: null,
    worldWidth: 34, goal: { x: 31.2, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 20_000,
    rankThresholdsMs: { 'S+': 9_500, S: 11_500, A: 14_000, B: 16_000, C: 18_000 },
    crackedFloors: [
      { id: 'threshold-a', x: 6.2, y: 1.18, width: 0.85, height: 2.36, requiredForm: 'stone' },
      { id: 'threshold-b', x: 15.3, y: 1.22, width: 0.9, height: 2.44, requiredForm: 'stone' },
      { id: 'threshold-c', x: 24.8, y: 1.2, width: 0.85, height: 2.4, requiredForm: 'stone' },
    ],
    hazards: [
      { id: 'collapse-a', x: 8, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 18, intervalMs: 600 },
      { id: 'collapse-b', x: 17.5, y: 0.22, width: 2.4, height: 0.44, kind: 'impact', damage: 18, intervalMs: 600 },
      { id: 'collapse-c', x: 26.5, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 18, intervalMs: 600 },
    ],
    tutorial: 'Abre las tres columnas con el golpe de Piedra. Entre golpes, esquiva el material que cae por el pasaje.',
    intendedRoute: ['transform:stone', 'smash:threshold-a', 'cross:collapse-a', 'smash:threshold-b', 'cross:collapse-b', 'smash:threshold-c', 'cross:collapse-c', 'goal'], seed: 1203,
  },
];

