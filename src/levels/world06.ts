import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w06',
  worldName: 'Alturas del Viento',
  biome: 'wind-highlands' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: true,
  gaps: [],
  movingPlatforms: [],
  timedGates: [],
};

export const WORLD_06_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w06-l01', name: 'Primer aliento', stage: 'learn', unlocksForm: 'balloon', allowedForms: ['normal', 'balloon'],
    worldWidth: 24, goal: { x: 22, y: 12, width: 1.2, height: 8 }, timeLimitMs: 60_000,
    rankThresholdsMs: { 'S+': 21_000, S: 30_000, A: 39_000, B: 48_000, C: 56_000 },
    platforms: [
      { id: 'first-spire-a', x: 7.2, y: 1.7, width: 1, height: 3.4, material: 'root' },
      { id: 'first-spire-b', x: 14.4, y: 1.9, width: 1, height: 3.8, material: 'living' },
    ],
    tutorial: 'Globo asciende con el tiempo. El viento y las paredes cambian su trayectoria; el techo limita la altura.',
    intendedRoute: ['transform:balloon', 'rise:spire-a', 'rise:spire-b', 'drift:goal'], seed: 1601,
  },
  {
    ...base, id: 'w06-l02', name: 'Viento entre agujas', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'balloon'],
    worldWidth: 30, goal: { x: 28, y: 16, width: 1.2, height: 8 }, timeLimitMs: 74_000,
    rankThresholdsMs: { 'S+': 30_000, S: 40_000, A: 50_000, B: 60_000, C: 68_000 },
    platforms: [
      { id: 'needle-a', x: 6.5, y: 1.6, width: 1.1, height: 3.2, material: 'root' },
      { id: 'needle-b', x: 13.2, y: 1.6, width: 1.1, height: 3.2, material: 'living' },
      { id: 'needle-c', x: 21, y: 1.6, width: 1.1, height: 3.2, material: 'root' },
    ],
    currents: [
      { id: 'ridge-gust-a', x: 4.5, y: 2.3, width: 5, height: 4.2, forceX: 3.2, forceY: 1.2 },
      { id: 'ridge-gust-b', x: 12, y: 4, width: 4.5, height: 3.2, forceX: 2.8, forceY: 0.5 },
      { id: 'ridge-gust-c', x: 21, y: 2.5, width: 5, height: 4.5, forceX: 2.6, forceY: 1.4 },
    ],
    tutorial: 'Las corrientes azules indican fuerza y sentido. Globo flota, pero la ráfaga puede desplazarlo.',
    intendedRoute: ['float:needle-a', 'read:ridge-gust-a', 'drift:needle-b', 'read:ridge-gust-b', 'clear:needle-c', 'goal'], seed: 1702,
  },
  {
    ...base, id: 'w06-l03', name: 'Cresta cambiante', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'balloon'],
    worldWidth: 36, goal: { x: 34, y: 28, width: 1.2, height: 12 }, timeLimitMs: 90_000,
    rankThresholdsMs: { 'S+': 39_000, S: 50_000, A: 61_000, B: 72_000, C: 83_000 },
    platforms: [
      { id: 'crest-wall-a', x: 10.5, y: 1.8, width: 1.2, height: 3.6, material: 'root' },
      { id: 'crest-wall-b', x: 23, y: 2.2, width: 1.2, height: 4.4, material: 'root' },
    ],
    currents: [
      { id: 'crest-gust-up', x: 8.5, y: 2.8, width: 4.4, height: 4.5, forceX: 2.4, forceY: 1.8 },
      { id: 'crest-gust-cross', x: 18, y: 4.4, width: 7, height: 3.2, forceX: 3.2, forceY: -0.3 },
      { id: 'crest-gust-lift', x: 29, y: 2.8, width: 5, height: 5.2, forceX: 2.4, forceY: 1.5 },
    ],
    hazards: [
      { id: 'crest-spines', x: 16.5, y: 0.25, width: 2.5, height: 0.5, kind: 'impact', damage: 16, intervalMs: 800 },
    ],
    tutorial: 'Busca la corriente ascendente, cruza el viento lateral y evita las agujas cerca del suelo.',
    intendedRoute: ['rise:crest-wall-a', 'ride:crest-gust-up', 'cross:crest-gust-cross', 'avoid:crest-spines', 'ride:crest-gust-lift', 'goal'], seed: 1803,
  },
];
