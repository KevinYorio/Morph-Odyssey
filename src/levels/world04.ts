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
    worldWidth: 23, goal: { x: 20.5, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 52_000,
    rankThresholdsMs: { 'S+': 16_000, S: 24_000, A: 32_000, B: 41_000, C: 48_000 },
    hazards: [
      { id: 'falling-rubble', x: 7.4, y: 0.22, width: 2.4, height: 0.44, kind: 'impact', damage: 25, intervalMs: 600 },
    ],
    tutorial: 'Los cascotes golpean fuerte. La forma Piedra resiste impactos; busca señales antes de avanzar.',
    intendedRoute: ['transform:stone', 'cross:falling-rubble:impact-resistant', 'goal'], seed: 1001,
  },
  {
    ...base, id: 'w04-l02', name: 'Columnas abatidas', stage: 'mastery', unlocksForm: null,
    worldWidth: 29, goal: { x: 26.2, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 68_000,
    rankThresholdsMs: { 'S+': 24_000, S: 34_000, A: 44_000, B: 54_000, C: 62_000 },
    hazards: [
      { id: 'stone-sweep-a', x: 9.2, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 20, intervalMs: 650 },
      { id: 'stone-sweep-b', x: 18, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 20, intervalMs: 650 },
    ],
    tutorial: 'Alterna Piedra para resistir golpes y conserva salud al cruzar las zonas de derrumbe.',
    intendedRoute: ['transform:stone', 'cross:stone-sweep-a', 'cross:stone-sweep-b', 'goal'], seed: 1102,
  },
  {
    ...base, id: 'w04-l03', name: 'Umbral de ruinas', stage: 'finale', unlocksForm: null,
    worldWidth: 34, goal: { x: 31.2, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 82_000,
    rankThresholdsMs: { 'S+': 32_000, S: 43_000, A: 54_000, B: 65_000, C: 74_000 },
    hazards: [
      { id: 'collapse-a', x: 8, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 18, intervalMs: 600 },
      { id: 'collapse-b', x: 17.5, y: 0.22, width: 2.4, height: 0.44, kind: 'impact', damage: 18, intervalMs: 600 },
      { id: 'collapse-c', x: 26.5, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 18, intervalMs: 600 },
    ],
    tutorial: 'Cruza el derrumbe en Piedra, vuelve a Natural en las zonas seguras y alcanza la salida.',
    intendedRoute: ['transform:stone', 'cross:collapse-a', 'cross:collapse-b', 'cross:collapse-c', 'goal'], seed: 1203,
  },
];
