import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w08',
  worldName: 'Neón Central',
  biome: 'neon-city' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 5.4 },
  damageEnabled: true,
  gaps: [],
  movingPlatforms: [],
};

export const WORLD_08_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w08-l01', name: 'Rebote urbano', stage: 'learn', unlocksForm: 'rubber', allowedForms: ['normal', 'rubber'],
    worldWidth: 24, goal: { x: 22, y: 2.4, width: 1.2, height: 7 }, timeLimitMs: 48_500,
    rankThresholdsMs: { 'S+': 22_000, S: 27_000, A: 32_500, B: 38_000, C: 43_000 },
    platforms: [
      { id: 'first-bounce-lane', x: 3.5, y: 0.34, width: 6.2, height: 0.68, material: 'living', elastic: true },
      { id: 'traffic-block', x: 10.3, y: 1.2, width: 1.3, height: 0.8, material: 'root' },
      { id: 'skyline-bouncer', x: 14.4, y: 1.45, width: 4.2, height: 0.7, material: 'moss', elastic: true },
      { id: 'billboard-base', x: 19.2, y: 1.3, width: 1.1, height: 1.0, material: 'root' },
    ],
    timedGates: [],
    hazards: [],
    tutorial: 'Goma conserva el impulso y rebota al tocar superficies. Deja que el primer salto gane altura y mantén dirección para encadenar el recorrido.',
    intendedRoute: ['transform:rubber', 'fall:first-bounce-lane', 'rebound:traffic-block', 'chain:skyline-bouncer', 'rebound:billboard-base', 'goal'], seed: 2201,
  },
  {
    ...base, id: 'w08-l02', name: 'Azoteas', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'rubber', 'grip'],
    worldWidth: 29, goal: { x: 27, y: 3.4, width: 1.2, height: 8 }, timeLimitMs: 82_000,
    rankThresholdsMs: { 'S+': 45_500, S: 52_500, A: 60_000, B: 67_500, C: 74_500 },
    platforms: [
      { id: 'roof-launch', x: 3.3, y: 0.38, width: 5.4, height: 0.76, material: 'living', elastic: true },
      { id: 'antenna-wall', x: 11, y: 2.7, width: 1, height: 5.4, material: 'root', grippable: true },
      { id: 'roof-rebound', x: 16.2, y: 1.45, width: 3.8, height: 0.7, material: 'moss', elastic: true },
      { id: 'press-support', x: 22.2, y: 1.5, width: 1.4, height: 1.4, material: 'root' },
    ],
    timedGates: [
      { id: 'neon-press', x: 21, y: 4.1, width: 1.4, height: 5.2, periodSeconds: 3.2, openSeconds: 1.35, phase: 0.8 },
    ],
    hazards: [],
    tutorial: 'El rebote te lleva sobre las azoteas. Garra atraviesa la antena marcada; espera que la prensa del corredor abra su paso.',
    intendedRoute: ['launch:roof-launch', 'grip:antenna-wall', 'rebound:roof-rebound', 'time:neon-press', 'goal'], seed: 2302,
  },
  {
    ...base, id: 'w08-l03', name: 'Reloj de la ciudad', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'rubber', 'stone', 'sheet'],
    worldWidth: 34, goal: { x: 32, y: 2.4, width: 1.2, height: 8 }, timeLimitMs: 49_000,
    rankThresholdsMs: { 'S+': 30_500, S: 34_000, A: 38_000, B: 42_000, C: 46_000 },
    platforms: [
      { id: 'clockwork-pad-a', x: 4, y: 0.32, width: 5.8, height: 0.64, material: 'living', elastic: true },
      { id: 'clockwork-block', x: 9, y: 1.2, width: 0.8, height: 0.8, material: 'root' },
      { id: 'clockwork-pad-b', x: 15, y: 1.45, width: 3.8, height: 0.7, material: 'moss', elastic: true },
      { id: 'laser-low-roof', x: 13.1, y: 1.14, width: 3.2, height: 0.48, material: 'living', passage: 'flat-slot' },
    ],
    timedGates: [
      { id: 'clock-gate', x: 19, y: 4.1, width: 0.65, height: 8.2, periodSeconds: 3.8, openSeconds: 1.55, phase: 0.6 },
    ],
    hazards: [
      { id: 'safety-laser', x: 21, y: 0.28, width: 2.4, height: 0.56, kind: 'heat', damage: 18, intervalMs: 650 },
      { id: 'falling-counterweight', x: 28, y: 0.28, width: 2.4, height: 0.56, kind: 'impact', damage: 24, intervalMs: 700 },
    ],
    tutorial: 'Encadena los rebotes, cruza la puerta en su ventana y supera el láser por arriba. Piedra resiste el contrapeso del tramo final.',
    intendedRoute: ['chain:clockwork-pad-a', 'rebound:clockwork-block', 'squeeze:laser-low-roof:sheet', 'time:clock-gate', 'cross:safety-laser:rubber', 'resist:falling-counterweight:stone', 'goal'], seed: 2403,
  },
];
