import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w03',
  worldName: 'Caverna Prismatica',
  biome: 'crystal-cave' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: false,
  gaps: [],
  movingPlatforms: [],
};

export const WORLD_03_LEVELS: LevelDefinition[] = [
  {
    ...base,
    id: 'w03-l01', name: 'Fisura cristalina', stage: 'learn', unlocksForm: 'sheet', allowedForms: ['normal', 'sheet'],
    worldWidth: 22, goal: { x: 19.8, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 19_000,
    rankThresholdsMs: { 'S+': 5_000, S: 8_000, A: 10_500, B: 13_500, C: 16_500 },
    platforms: [
      { id: 'prism-slot-a', x: 5.4, y: 1.08, width: 3.4, height: 1.56, material: 'moss', passage: 'flat-slot' },
      { id: 'prism-slot-b', x: 11.2, y: 1.08, width: 3.6, height: 1.56, material: 'living', passage: 'flat-slot' },
      { id: 'prism-slot-c', x: 16.6, y: 1.08, width: 2.8, height: 1.56, material: 'root', passage: 'flat-slot' },
    ],
    timedGates: [], tutorial: 'Lámina es ancha y muy fina. Cruza las grietas rasantes que Miniatura no puede atravesar.',
    intendedRoute: ['transform:sheet', 'pass:prism-slot-a', 'pass:prism-slot-b', 'pass:prism-slot-c', 'goal'], seed: 707,
  },
  {
    ...base,
    id: 'w03-l02', name: 'Prisma partido', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'spring', 'sheet', 'mini'],
    worldWidth: 30, goal: { x: 27.5, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 20_000,
    rankThresholdsMs: { 'S+': 9_500, S: 11_500, A: 14_000, B: 16_000, C: 18_000 },
    platforms: [
      { id: 'prism-step-a', x: 5.2, y: 0.9, width: 1.1, height: 1.8, material: 'root' },
      { id: 'prism-flat-slot', x: 10.8, y: 1.08, width: 3.4, height: 1.56, material: 'moss', passage: 'flat-slot' },
      { id: 'prism-mini-slot', x: 17, y: 0.98, width: 3.4, height: 0.88, material: 'living', passage: 'mini-slot' },
      { id: 'prism-step-b', x: 23, y: 0.78, width: 1.1, height: 1.56, material: 'root' },
    ],
    timedGates: [], tutorial: 'Lámina pasa bajo la fisura. Solo Miniatura entra entre las dos paredes del bolsillo estrecho.',
    intendedRoute: ['clear:prism-step-a:spring', 'pass:prism-flat-slot:sheet', 'pass:prism-mini-slot:mini', 'clear:prism-step-b:spring', 'goal'], seed: 808,
  },
  {
    ...base,
    id: 'w03-l03', name: 'Laberinto de facetas', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'spring', 'sheet', 'mini'],
    worldWidth: 34, goal: { x: 31.6, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 21_500,
    rankThresholdsMs: { 'S+': 10_500, S: 12_500, A: 15_000, B: 17_000, C: 19_500 },
    platforms: [
      { id: 'facets-slot-a', x: 5, y: 1.08, width: 3.2, height: 1.56, material: 'moss', passage: 'flat-slot' },
      { id: 'facets-step-a', x: 11.5, y: 0.84, width: 1.1, height: 1.68, material: 'root' },
      { id: 'facets-mini-slot', x: 17.7, y: 0.98, width: 3.2, height: 0.88, material: 'living', passage: 'mini-slot' },
      { id: 'facets-step-b', x: 24, y: 0.9, width: 1.15, height: 1.8, material: 'moss' },
    ],
    timedGates: [
      { id: 'prism-door', x: 28.5, y: 2, width: 0.72, height: 4, periodSeconds: 4.8, openSeconds: 1.15, phase: 0.7 },
    ],
    tutorial: 'Encadena las tres siluetas: Lámina en las fisuras, Miniatura en la galeria y Resorte en los rebordes.',
    intendedRoute: ['pass:facets-slot-a:sheet', 'clear:facets-step-a:spring', 'pass:facets-mini-slot:mini', 'clear:facets-step-b:spring', 'pass:prism-door', 'goal'], seed: 909,
  },
];
