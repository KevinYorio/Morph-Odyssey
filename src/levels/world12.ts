import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w12',
  worldName: 'Ojo de la Tormenta',
  biome: 'storm' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_12_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w12-l01', name: 'Ala de viento', stage: 'learn', unlocksForm: 'glider', allowedForms: ['normal', 'glider'],
    worldWidth: 26, goal: { x: 24, y: 5.4, width: 1, height: 6 }, timeLimitMs: 19_000,
    rankThresholdsMs: { 'S+': 6_000, S: 8_500, A: 11_500, B: 14_000, C: 16_500 },
    currents: [{ id: 'long-lift', x: 11, y: 4.4, width: 16, height: 8.8, forceX: 1.6, forceY: 26, preferredForm: 'glider' }],
    tutorial: 'Planeador cae despacio y avanza con el viento, pero no puede subir por sí solo. La corriente ancha señalizada lo eleva.',
    intendedRoute: ['transform:glider', 'enter:long-lift', 'climb:long-lift', 'glide:goal'], seed: 3201,
  },
  {
    ...base, id: 'w12-l02', name: 'Nubes partidas', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'glider', 'balloon', 'grip'],
    worldWidth: 36, goal: { x: 34, y: 1.05, width: 1.2, height: 2.1 }, timeLimitMs: 79_500,
    rankThresholdsMs: { 'S+': 44_000, S: 50_500, A: 58_000, B: 65_000, C: 72_500 },
    currents: [
      { id: 'cloud-shelf', x: 5.5, y: 4, width: 9, height: 7.2, forceX: 1.4, forceY: 24, preferredForm: 'glider' },
      { id: 'upper-thermal', x: 25, y: 7, width: 8, height: 10, forceX: 0.5, forceY: 23, preferredForm: 'balloon' },
    ],
    platforms: [{ id: 'storm-spire', x: 17, y: 4.5, width: 0.8, height: 9, material: 'living', grippable: true }],
    tutorial: 'Planeador aprovecha la primera nube. Garra sube por la aguja marcada y Globo gana altura en la corriente superior.',
    intendedRoute: ['glide:cloud-shelf', 'grip:storm-spire', 'rise:upper-thermal', 'drift:goal'], seed: 3202,
  },
  {
    ...base, id: 'w12-l03', name: 'Ojo de la tormenta', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'glider', 'balloon', 'stone', 'sheet'],
    worldWidth: 43, goal: { x: 41, y: 10, width: 1.2, height: 8 }, timeLimitMs: 26_000,
    rankThresholdsMs: { 'S+': 13_500, S: 16_000, A: 18_500, B: 21_000, C: 23_500 },
    hazards: [{ id: 'hail-surge', x: 4.2, y: 0.22, width: 1.6, height: 0.44, kind: 'impact', damage: 18, intervalMs: 700 }],
    currents: [
      { id: 'crosswind', x: 10, y: 4, width: 6, height: 7.4, forceX: 3.1, forceY: 1.2, preferredForm: 'glider' },
      { id: 'downdraft', x: 18, y: 3.2, width: 6, height: 6.2, forceX: -1.1, forceY: -15, preferredForm: 'glider' },
      { id: 'eye-thermal', x: 31, y: 7, width: 10, height: 10, forceX: 0.8, forceY: 25, preferredForm: 'balloon' },
    ],
    platforms: [{ id: 'storm-slit', x: 25, y: 1.16, width: 3.8, height: 0.42, material: 'root', passage: 'flat-slot' }],
    tutorial: 'Cruza el viento, corrige el descenso y remonta la corriente del ojo. Planeador cabe en aire abierto; Lámina cruza la rendija.',
    intendedRoute: ['stone:hail-surge', 'glide:crosswind', 'brace:downdraft', 'sheet:storm-slit', 'balloon:eye-thermal', 'goal'], seed: 3203,
  },
];
