import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w07',
  worldName: 'Selva Vertical',
  biome: 'vertical-jungle' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: true,
  gaps: [],
  movingPlatforms: [],
  timedGates: [],
};

export const WORLD_07_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w07-l01', name: 'Corteza vertical', stage: 'learn', unlocksForm: 'grip', allowedForms: ['normal', 'grip'],
    worldWidth: 23, goal: { x: 21, y: 4.5, width: 1.2, height: 9 }, timeLimitMs: 64_000,
    rankThresholdsMs: { 'S+': 32_000, S: 38_000, A: 44_500, B: 51_000, C: 57_500 },
    platforms: [
      { id: 'bark-spine', x: 7, y: 3, width: 1.1, height: 6, material: 'root', grippable: true },
      { id: 'canopy-ridge', x: 11.5, y: 6.6, width: 8, height: 0.7, material: 'living', grippable: true },
    ],
    tutorial: 'Mantén acción cerca de las marcas verde lima para adherirte. Usa W/S o la cruceta vertical para trepar el tronco y cruzar el dosel; suelta acción para liberarte.',
    intendedRoute: ['transform:grip', 'hold:grip', 'climb:bark-spine', 'cross:canopy-ridge', 'release:goal'], seed: 1901,
  },
  {
    ...base, id: 'w07-l02', name: 'Dosel enredado', stage: 'mastery', unlocksForm: null,
    allowedForms: ['normal', 'balloon', 'grip', 'mini'],
    worldWidth: 31, goal: { x: 29, y: 4, width: 1.2, height: 8 }, timeLimitMs: 57_000,
    rankThresholdsMs: { 'S+': 31_000, S: 36_000, A: 41_500, B: 46_500, C: 52_000 },
    platforms: [
      { id: 'canopy-wall-a', x: 8, y: 2.7, width: 1.1, height: 5.4, material: 'root', grippable: true },
      { id: 'canopy-thicket', x: 16, y: 0.98, width: 2.8, height: 0.88, material: 'living', passage: 'mini-slot' },
      { id: 'canopy-wall-b', x: 22, y: 2.9, width: 1.1, height: 5.8, material: 'moss', grippable: true },
    ],
    currents: [
      { id: 'canopy-updraft', x: 4.2, y: 2.3, width: 5.4, height: 4.4, forceX: 3, forceY: 1.4 },
    ],
    tutorial: 'Usa la corriente para tomar altura, agárrate al tronco y encógete al pasar el nudo del dosel.',
    intendedRoute: ['float:canopy-updraft', 'grip:canopy-wall-a', 'shrink:canopy-thicket', 'grip:canopy-wall-b', 'goal'], seed: 2002,
  },
  {
    ...base, id: 'w07-l03', name: 'Selva que cae', stage: 'finale', unlocksForm: null,
    allowedForms: ['normal', 'spring', 'stone', 'balloon', 'grip'],
    worldWidth: 36, goal: { x: 34, y: 3.3, width: 1.2, height: 5 }, timeLimitMs: 55_500,
    rankThresholdsMs: { 'S+': 31_500, S: 36_000, A: 41_000, B: 46_000, C: 50_500 },
    platforms: [
      { id: 'collapse-trunk-a', x: 8, y: 2.8, width: 1.2, height: 5.6, material: 'root', grippable: true },
      { id: 'collapse-root-b', x: 17, y: 0.85, width: 1.25, height: 1.7, material: 'living' },
      { id: 'collapse-trunk-c', x: 25, y: 2.6, width: 1.1, height: 5.2, material: 'moss', grippable: true },
    ],
    currents: [
      { id: 'falling-canopy-wind', x: 4.2, y: 2.1, width: 5, height: 4.2, forceX: 2.7, forceY: 1.1 },
    ],
    hazards: [
      { id: 'falling-stones', x: 30, y: 0.22, width: 2.2, height: 0.44, kind: 'impact', damage: 20, intervalMs: 700 },
    ],
    tutorial: 'Sube con el viento, adhiérete al tronco y salta el nudo. Piedra resiste los cascotes del claro final.',
    intendedRoute: ['float:falling-canopy-wind', 'grip:collapse-trunk-a', 'clear:collapse-root-b:spring', 'grip:collapse-trunk-c', 'cross:falling-stones:stone', 'goal'], seed: 2103,
  },
];
