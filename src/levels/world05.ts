import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w05',
  worldName: 'Pantano Esmeralda',
  biome: 'emerald-marsh' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: true,
  gaps: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_05_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w05-l01', name: 'Agua de esmeralda', stage: 'learn', unlocksForm: 'liquid', allowedForms: ['normal', 'liquid'],
    worldWidth: 23, goal: { x: 20.5, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 19_000,
    rankThresholdsMs: { 'S+': 7_000, S: 9_500, A: 12_000, B: 14_500, C: 16_500 },
    platforms: [
      { id: 'emerald-pipe-a', x: 5.4, y: 1.12, width: 3.4, height: 1.08, material: 'moss', passage: 'liquid-tube' },
      { id: 'emerald-pipe-b', x: 11.8, y: 1.12, width: 3.6, height: 1.08, material: 'living', passage: 'liquid-tube' },
      { id: 'emerald-pipe-c', x: 17.1, y: 1.12, width: 2.8, height: 1.08, material: 'root', passage: 'liquid-tube' },
    ],
    tutorial: 'La forma Liquido fluye bajo los tubos y conserva menos control lateral. Suelta el movimiento para frenar.',
    intendedRoute: ['transform:liquid', 'flow:emerald-pipe-a', 'flow:emerald-pipe-b', 'flow:emerald-pipe-c', 'goal'], seed: 1301,
  },
  {
    ...base, id: 'w05-l02', name: 'Canal de raices', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'spring', 'mini', 'liquid'],
    worldWidth: 30, goal: { x: 27.4, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 22_000,
    rankThresholdsMs: { 'S+': 10_500, S: 13_000, A: 15_000, B: 17_500, C: 20_000 },
    platforms: [
      { id: 'canal-step', x: 5.2, y: 0.86, width: 1.1, height: 1.72, material: 'root' },
      { id: 'canal-pipe', x: 11.4, y: 1.12, width: 3.6, height: 1.08, material: 'moss', passage: 'liquid-tube' },
      { id: 'canal-mini-slot', x: 18, y: 0.98, width: 3.2, height: 0.88, material: 'living', passage: 'mini-slot' },
      { id: 'canal-step-b', x: 24, y: 0.82, width: 1.1, height: 1.64, material: 'root' },
    ],
    tutorial: 'Salta el primer reborde, fluye bajo el canal, encogete en la entrada y vuelve a Resorte para salir.',
    intendedRoute: ['clear:canal-step:spring', 'flow:canal-pipe:liquid', 'pass:canal-mini-slot:mini', 'clear:canal-step-b:spring', 'goal'], seed: 1402,
  },
  {
    ...base, id: 'w05-l03', name: 'Marea de pantano', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'spring', 'liquid', 'stone'],
    worldWidth: 34, goal: { x: 31.2, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 24_000,
    rankThresholdsMs: { 'S+': 12_000, S: 14_500, A: 17_000, B: 19_500, C: 21_500 },
    platforms: [
      { id: 'tide-pipe-a', x: 6.1, y: 1.12, width: 3.6, height: 1.08, material: 'moss', passage: 'liquid-tube' },
      { id: 'tide-step', x: 15, y: 0.82, width: 1.15, height: 1.64, material: 'root' },
      { id: 'tide-pipe-b', x: 22, y: 1.12, width: 3.6, height: 1.08, material: 'living', passage: 'liquid-tube' },
    ],
    hazards: [
      { id: 'tide-impact', x: 28, y: 0.22, width: 2.0, height: 0.44, kind: 'impact', damage: 18, intervalMs: 650 },
    ],
    tutorial: 'Alterna Liquido en los canales, Resorte en el reborde y Piedra para cruzar el derrumbe.',
    intendedRoute: ['flow:tide-pipe-a:liquid', 'clear:tide-step:spring', 'flow:tide-pipe-b:liquid', 'cross:tide-impact:stone', 'goal'], seed: 1503,
  },
];
