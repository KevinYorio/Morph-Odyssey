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
      { id: 'emerald-main-pipe', x: 11, y: 2.55, width: 18, height: 5.1, material: 'moss', passage: 'liquid-tube' },
    ],
    tutorial: 'El canal está sellado por arriba y las paredes llegan al techo. Solo Líquido cabe por la garganta y aparece al salir del tubo.',
    intendedRoute: ['transform:liquid', 'enter:emerald-main-pipe', 'flow:emerald-main-pipe', 'emerge:emerald-main-pipe', 'goal'], seed: 1301,
  },
  {
    ...base, id: 'w05-l02', name: 'Canal de raices', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'spring', 'mini', 'liquid'],
    worldWidth: 30, goal: { x: 27.4, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 22_000,
    rankThresholdsMs: { 'S+': 10_500, S: 13_000, A: 15_000, B: 17_500, C: 20_000 },
    platforms: [
      { id: 'canal-step', x: 5.2, y: 0.86, width: 1.1, height: 1.72, material: 'root' },
      { id: 'canal-pipe', x: 12.9, y: 2.75, width: 9, height: 5.5, material: 'moss', passage: 'liquid-tube' },
      { id: 'canal-mini-slot', x: 21.2, y: 0.98, width: 3.2, height: 0.88, material: 'living', passage: 'mini-slot' },
      { id: 'canal-step-b', x: 25.3, y: 0.82, width: 1.1, height: 1.64, material: 'root' },
    ],
    tutorial: 'Resorte sube al primer reborde. Después, Líquido desaparece dentro del conducto; Miniatura pasa por la ranura de salida.',
    intendedRoute: ['clear:canal-step:spring', 'flow:canal-pipe:liquid', 'pass:canal-mini-slot:mini', 'clear:canal-step-b:spring', 'goal'], seed: 1402,
  },
  {
    ...base, id: 'w05-l03', name: 'Marea de pantano', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'spring', 'liquid', 'stone'],
    worldWidth: 34, goal: { x: 31.2, y: 1.05, width: 0.8, height: 2.1 }, timeLimitMs: 24_000,
    rankThresholdsMs: { 'S+': 12_000, S: 14_500, A: 17_000, B: 19_500, C: 21_500 },
    platforms: [
      { id: 'tide-pipe-a', x: 10.2, y: 2.55, width: 9, height: 5.1, material: 'moss', passage: 'liquid-tube' },
      { id: 'tide-step', x: 17.4, y: 0.82, width: 1.15, height: 1.64, material: 'root' },
      { id: 'tide-pipe-b', x: 25, y: 2.55, width: 8, height: 5.1, material: 'living', passage: 'liquid-tube' },
    ],
    crackedFloors: [{ id: 'tide-collapse', x: 19.4, y: 0.92, width: 1.1, height: 1.84, requiredForm: 'stone' }],
    hazards: [
      { id: 'tide-impact', x: 30, y: 0.22, width: 1.3, height: 0.44, kind: 'impact', damage: 18, intervalMs: 650 },
    ],
    tutorial: 'Liquido recorre los canales; Resorte vence el reborde. Piedra golpea y desmorona el derrumbe antes del ultimo tubo.',
    intendedRoute: ['flow:tide-pipe-a:liquid', 'clear:tide-step:spring', 'smash:tide-collapse:stone', 'flow:tide-pipe-b:liquid', 'cross:tide-impact:stone', 'goal'], seed: 1503,
  },
];
