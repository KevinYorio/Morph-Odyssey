import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w10',
  worldName: 'Glaciar Boreal',
  biome: 'glacier' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
  wetSurfaces: [],
};

export const WORLD_10_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w10-l01', name: 'Lago inmóvil', stage: 'learn', unlocksForm: 'ice', allowedForms: ['normal', 'ice'],
    worldWidth: 23, goal: { x: 20.6, y: 1.05, width: 0.9, height: 2.1 }, timeLimitMs: 62_000,
    rankThresholdsMs: { 'S+': 17_000, S: 28_000, A: 39_000, B: 50_000, C: 57_000 },
    gaps: [{ startX: 6, endX: 12.4 }],
    wetSurfaces: [{ id: 'still-lake', x: 9.2, y: -0.06, width: 6.8, height: 0.12 }],
    tutorial: 'Hielo solidifica el lago mientras está activo. Deslízate con poca fricción y empieza a frenar antes de llegar a tierra.',
    intendedRoute: ['freeze:still-lake', 'coast:still-lake', 'brake:shore', 'goal'], seed: 2801,
  },
  {
    ...base, id: 'w10-l02', name: 'Puentes congelados', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'ice', 'spring', 'grip'],
    worldWidth: 31, goal: { x: 29, y: 1.05, width: 0.9, height: 2.1 }, timeLimitMs: 78_000,
    rankThresholdsMs: { 'S+': 28_000, S: 40_000, A: 53_000, B: 65_000, C: 73_000 },
    gaps: [{ startX: 6, endX: 8.5 }, { startX: 16, endX: 18.2 }],
    wetSurfaces: [
      { id: 'first-glacier-span', x: 7.25, y: -0.06, width: 2.9, height: 0.12 },
      { id: 'east-glacier-span', x: 17.1, y: -0.06, width: 2.7, height: 0.12 },
    ],
    platforms: [
      { id: 'ice-marked-spine', x: 11.6, y: 1.85, width: 0.8, height: 3.7, material: 'living', grippable: true },
      { id: 'spring-step', x: 23.1, y: 1.15, width: 1.2, height: 2.3, material: 'moss' },
    ],
    tutorial: 'Congela cada brecha. La franja marcada acepta Garra; Resorte te impulsa por encima del espolón helado.',
    intendedRoute: ['freeze:first-glacier-span', 'grip:ice-marked-spine', 'freeze:east-glacier-span', 'spring:spring-step', 'goal'], seed: 2902,
  },
  {
    ...base, id: 'w10-l03', name: 'Quebradura boreal', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'ice', 'stone', 'liquid', 'ball'],
    worldWidth: 35, goal: { x: 33, y: 2.2, width: 1.1, height: 6 }, timeLimitMs: 92_000,
    rankThresholdsMs: { 'S+': 32_000, S: 46_000, A: 60_000, B: 73_000, C: 84_000 },
    gaps: [{ startX: 7, endX: 9.8 }, { startX: 22, endX: 24.5 }],
    wetSurfaces: [
      { id: 'fracture-lake', x: 8.4, y: -0.06, width: 3.2, height: 0.12 },
      { id: 'last-ice-bridge', x: 23.25, y: -0.06, width: 2.9, height: 0.12 },
    ],
    platforms: [
      { id: 'meltwater-drain', x: 15.5, y: 1.12, width: 4, height: 0.42, material: 'living', passage: 'liquid-tube' },
    ],
    ramps: [
      { id: 'glacial-launch', x: 28.6, y: 0.72, width: 4.2, height: 1.44, direction: 'up-right', material: 'moss' },
    ],
    hazards: [
      { id: 'meltwater-current', x: 12, y: 0.22, width: 1.5, height: 0.44, kind: 'water', damage: 16, intervalMs: 700 },
      { id: 'cracking-shelf', x: 20, y: 0.22, width: 1.5, height: 0.44, kind: 'impact', damage: 20, intervalMs: 700 },
    ],
    tutorial: 'Líquido cruza el agua sin daño; Piedra resiste la cornisa que se quiebra. Congela la última grieta y rueda por la rampa.',
    intendedRoute: ['freeze:fracture-lake', 'flow:meltwater-current', 'liquid:meltwater-drain', 'stone:cracking-shelf', 'freeze:last-ice-bridge', 'ball:glacial-launch', 'goal'], seed: 3003,
  },
];
