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
    worldWidth: 24, goal: { x: 22, y: 12, width: 1.2, height: 8 }, timeLimitMs: 22_500,
    rankThresholdsMs: { 'S+': 8_500, S: 11_500, A: 14_000, B: 17_000, C: 20_000 },
    gaps: [{ startX: 4.6, endX: 10.2 }, { startX: 12.0, endX: 17.3 }],
    platforms: [
      { id: 'first-spire-a', x: 7.2, y: 1.7, width: 1, height: 3.4, material: 'root' },
      { id: 'first-spire-b', x: 14.4, y: 1.9, width: 1, height: 3.8, material: 'living' },
      { id: 'landing-canopy', x: 21.2, y: 15.4, width: 5.4, height: .56, material: 'moss' },
    ],
    tutorial: 'El suelo se corta en dos tramos. Planea con Natural solo hasta el borde; Globo gana altura para cruzar el pasillo aéreo y volver a tierra al final.',
    intendedRoute: ['approach:gap-a:normal', 'transform:balloon', 'rise:spire-a', 'thread:upper-air-corridor', 'land:middle-shelf', 'transform:normal', 'approach:gap-b', 'transform:balloon', 'rise:spire-b', 'drift:goal'], seed: 1601,
  },
  {
    ...base, id: 'w06-l02', name: 'Viento entre agujas', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'balloon'],
    worldWidth: 30, goal: { x: 28, y: 16, width: 1.2, height: 8 }, timeLimitMs: 21_000,
    rankThresholdsMs: { 'S+': 10_000, S: 12_000, A: 14_500, B: 16_500, C: 19_000 },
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
    worldWidth: 36, goal: { x: 34, y: 28, width: 1.2, height: 12 }, timeLimitMs: 23_500,
    rankThresholdsMs: { 'S+': 12_000, S: 14_500, A: 16_500, B: 19_000, C: 21_500 },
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

