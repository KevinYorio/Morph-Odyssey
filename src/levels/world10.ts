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
    worldWidth: 23, goal: { x: 20.6, y: 1.05, width: 0.9, height: 2.1 }, timeLimitMs: 19_000,
    rankThresholdsMs: { 'S+': 5_500, S: 8_000, A: 11_000, B: 13_500, C: 16_500 },
    gaps: [{ startX: 6, endX: 12.4 }],
    wetSurfaces: [{ id: 'still-lake', x: 9.5, y: -0.06, width: 10.6, height: 0.12 }],
    tutorial: 'Hielo solidifica el lago mientras está activo. Deslízate con poca fricción y empieza a frenar antes de llegar a tierra.',
    intendedRoute: ['freeze:still-lake', 'coast:still-lake', 'brake:shore', 'goal'], seed: 2801,
  },
  {
    ...base, id: 'w10-l02', name: 'Puentes congelados', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'ice', 'spring', 'grip'],
    worldWidth: 34, goal: { x: 32, y: 1.05, width: 0.9, height: 2.1 }, timeLimitMs: 44_000,
    rankThresholdsMs: { 'S+': 23_500, S: 27_500, A: 31_500, B: 36_000, C: 40_000 },
    gaps: [{ startX: 6, endX: 15.6 }, { startX: 20, endX: 27 }],
    wetSurfaces: [
      { id: 'first-glacier-span', x: 10.8, y: -0.06, width: 12.8, height: 0.12 },
      { id: 'east-glacier-span', x: 22.5, y: -0.06, width: 9, height: 0.12 },
    ],
    platforms: [
      { id: 'ice-marked-spine', x: 18.2, y: 1.55, width: 0.72, height: 3.1, material: 'living', grippable: true },
      { id: 'spring-step', x: 29.8, y: 1.5, width: 0.8, height: 3, material: 'moss' },
    ],
    tutorial: 'Congela cada brecha. La franja marcada acepta Garra; Resorte te impulsa por encima del espolón helado.',
    intendedRoute: ['freeze:first-glacier-span', 'grip:ice-marked-spine', 'freeze:east-glacier-span', 'spring:spring-step', 'goal'], seed: 2902,
  },
  {
    ...base, id: 'w10-l03', name: 'Quebradura boreal', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'ice', 'stone', 'liquid', 'ball'],
    worldWidth: 35, goal: { x: 33, y: 1.05, width: 1.1, height: 2.1 }, timeLimitMs: 26_500,
    rankThresholdsMs: { 'S+': 14_000, S: 16_500, A: 19_000, B: 21_500, C: 24_000 },
    gaps: [{ startX: 7, endX: 13.4 }, { startX: 22, endX: 28.4 }],
    wetSurfaces: [
      { id: 'fracture-lake', x: 10.2, y: -0.06, width: 11.2, height: 0.12 },
      { id: 'last-ice-bridge', x: 25.2, y: -0.06, width: 9.4, height: 0.12 },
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
