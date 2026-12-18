import { CAMPAIGN_LEVELS } from '../levels';
import type { FormId } from '../levels/types';
import type { GameSave } from '../persistence/save';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
}

const FORM_NAMES: Partial<Record<FormId, string>> = {
  spring: 'Resorte', mini: 'Miniatura', sheet: 'LÃ¡mina', stone: 'Piedra', liquid: 'LÃ­quido', balloon: 'Globo', grip: 'Garra',
  rubber: 'Goma', ball: 'Bola', ice: 'Hielo', fire: 'Fuego', glider: 'Planeador', magnet: 'ImÃ¡n', spark: 'Electricidad',
  giant: 'Gigante', gas: 'Gas', rope: 'Cuerda', parachute: 'ParacaÃ­das', split: 'DivisiÃ³n',
};

const WORLD_NAMES = [...new Set(CAMPAIGN_LEVELS.map((level) => level.worldName))];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'first-sprout', name: 'Primer regreso', description: 'Alcanza tu primera meta de campaÃ±a.' },
  { id: 'forest-master', name: 'Luz entre raÃ­ces', description: 'Completa los tres niveles del Bosque Bio.' },
  ...WORLD_NAMES.map((name, index) => ({ id: `world-${String(index + 1).padStart(2, '0')}-apprentice`, name: `Aprendiz: ${name}`, description: 'Completa los tres niveles de este mundo.' })),
  { id: 'spring-star', name: 'Resorte brillante', description: 'ObtÃ©n S+ en Primer brote.' },
  { id: 'new-campaign-record', name: 'Tiempo afinado', description: 'Mejora tu rÃ©cord de campaÃ±a en un nivel.' },
  { id: 'all-s-ranks', name: 'Ruta impecable', description: 'Termina los 57 niveles con rango S o S+.' },
  { id: 'all-splus-ranks', name: 'Odisea perfecta', description: 'Termina los 57 niveles con rango S+.' },
  ...Object.entries(FORM_NAMES).map(([form, name]) => ({ id: `form-mastery-${form}`, name: `Dominio de ${name}`, description: `Completa un nivel de campaÃ±a usando ${name}.` })),
  { id: 'survive-1m', name: 'Primera marea', description: 'Sobrevive un minuto en modo infinito.' },
  { id: 'survive-5m', name: 'A contracorriente', description: 'Sobrevive cinco minutos en modo infinito.' },
  { id: 'survive-10m', name: 'Horizonte lejano', description: 'Sobrevive diez minutos en modo infinito.' },
  { id: 'endless-record', name: 'Marea personal', description: 'Establece un nuevo rÃ©cord de supervivencia.' },
];

export interface CampaignAchievementEvent {
  levelId: string;
  rank: string | null;
  formsUsed: readonly FormId[];
  improvedRecord: boolean;
}

function award(save: GameSave, ids: Iterable<string>): GameSave {
  const next = new Set(save.achievements);
  for (const id of ids) next.add(id);
  return { ...save, achievements: [...next] };
}

export function awardCampaignAchievements(save: GameSave, event: CampaignAchievementEvent): GameSave {
  const ids: string[] = [];
  ids.push('first-sprout');
  const worldIndex = Number(event.levelId.slice(1, 3));
  const worldLevels = CAMPAIGN_LEVELS.filter((level) => Number(level.id.slice(1, 3)) === worldIndex);
  if (worldLevels.length === 3 && worldLevels.every((level) => save.completedLevels.includes(level.id))) ids.push(`world-${String(worldIndex).padStart(2, '0')}-apprentice`);
  if (worldIndex === 1 && worldLevels.length === 3 && worldLevels.every((level) => save.completedLevels.includes(level.id))) ids.push('forest-master');
  if (event.levelId === 'w01-l01' && event.rank === 'S+') ids.push('spring-star');
  if (event.improvedRecord) ids.push('new-campaign-record');
  for (const form of event.formsUsed) if (form !== 'normal' && FORM_NAMES[form]) ids.push(`form-mastery-${form}`);
  const records = CAMPAIGN_LEVELS.map((level) => save.records[level.id]);
  if (records.every((record) => record && ['S', 'S+'].includes(record.rank))) ids.push('all-s-ranks');
  if (records.every((record) => record?.rank === 'S+')) ids.push('all-splus-ranks');
  return award(save, ids);
}

export function awardEndlessAchievements(save: GameSave, elapsedMs: number, improvedRecord: boolean): GameSave {
  const ids: string[] = [];
  if (elapsedMs >= 60_000) ids.push('survive-1m');
  if (elapsedMs >= 300_000) ids.push('survive-5m');
  if (elapsedMs >= 600_000) ids.push('survive-10m');
  if (improvedRecord) ids.push('endless-record');
  return award(save, ids);
}
