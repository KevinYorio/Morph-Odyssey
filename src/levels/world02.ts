import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w02',
  worldName: 'Cavernas de Esporas',
  biome: 'spore-cavern' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: false,
  gaps: [],
  movingPlatforms: [],
};

export const WORLD_02_LEVELS: LevelDefinition[] = [
  {
    ...base,
    id: 'w02-l01', name: 'Entre esporas', stage: 'learn', unlocksForm: 'mini', allowedForms: ['normal', 'mini'],
    worldWidth: 25, goal: { x: 23, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 28_000,
    rankThresholdsMs: { 'S+': 14_000, S: 17_000, A: 20_500, B: 23_500, C: 26_000 },
    gaps: [],
    platforms: [
      { id: 'spore-roof-a', x: 5.2, y: 1.18, width: 3.2, height: 1.2, material: 'moss', passage: 'low-ceiling' },
      { id: 'root-ridge', x: 9.7, y: 0.18, width: 0.46, height: 0.36, material: 'root', passage: 'natural-jump' },
      { id: 'spore-roof-b', x: 13, y: 1.18, width: 3.6, height: 1.2, material: 'living', passage: 'low-ceiling' },
      { id: 'spore-roof-c', x: 16.2, y: 1.18, width: 2.6, height: 1.2, material: 'root', passage: 'low-ceiling' },
    ],
    timedGates: [], tutorial: 'Miniatura atraviesa los techos bajos, pero no puede saltar las grietas. Vuelve a Natural para cruzar cada corte y aléjate del borde antes de encogerte otra vez.',
    intendedRoute: ['transform:mini', 'pass:spore-roof-a-underneath', 'transform:normal', 'jump:root-ridge', 'transform:mini', 'pass:spore-roof-b-underneath', 'pass:spore-roof-c-underneath', 'goal'], seed: 404,
  },
  {
    ...base,
    id: 'w02-l02', name: 'Hongos de escalera', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'spring', 'mini'],
    worldWidth: 26, goal: { x: 23.8, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 20_000,
    rankThresholdsMs: { 'S+': 8_500, S: 11_000, A: 13_000, B: 15_500, C: 18_000 },
    platforms: [
      { id: 'stair-cap-a', x: 5.1, y: 0.92, width: 1.1, height: 1.84, material: 'root' },
      { id: 'stair-roof', x: 11, y: 1.17, width: 3.4, height: 1.18, material: 'moss', passage: 'low-ceiling' },
      { id: 'stair-cap-b', x: 18.2, y: 0.8, width: 1.1, height: 1.6, material: 'living' },
    ],
    timedGates: [], tutorial: 'Salta el hongo alto con Resorte. Cambia a Miniatura para cruzar la galeria y vuelve a saltar.',
    intendedRoute: ['charge-release:spring', 'clear:stair-cap-a', 'transform:mini', 'pass:stair-roof-underneath', 'transform:spring', 'clear:stair-cap-b', 'goal'], seed: 505,
  },
  {
    ...base,
    id: 'w02-l03', name: 'Micromundo', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'spring', 'mini'],
    worldWidth: 30, goal: { x: 27.7, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 20_000,
    rankThresholdsMs: { 'S+': 8_000, S: 10_500, A: 13_000, B: 15_500, C: 17_500 },
    platforms: [
      { id: 'micro-roof-a', x: 4.8, y: 1.18, width: 3.1, height: 1.2, material: 'moss', passage: 'low-ceiling' },
      { id: 'micro-step', x: 11.4, y: 0.86, width: 1.2, height: 1.72, material: 'root' },
      { id: 'micro-roof-b', x: 17.5, y: 1.18, width: 3.4, height: 1.2, material: 'living', passage: 'low-ceiling' },
    ],
    timedGates: [
      { id: 'spore-door', x: 24.2, y: 2, width: 0.72, height: 4, periodSeconds: 4.6, openSeconds: 1.9, phase: 0.4 },
    ],
    tutorial: 'Encadena Miniatura y Resorte para cruzar galerias, superar el reborde y atravesar la puerta cuando se abra.',
    intendedRoute: ['transform:mini', 'pass:micro-roof-a-underneath', 'transform:spring', 'clear:micro-step', 'transform:mini', 'pass:micro-roof-b-underneath', 'wait:spore-door', 'goal'], seed: 606,
  },
];

