import type { FormId, LevelDefinition } from './types';

type Platform = LevelDefinition['platforms'][number];

// The rendered passage narrows along Z. The player remains on the center
// plane, so a short cross-section collider represents clipping the side walls.
export const POCKET_DEPTH = 0.52;
export const POCKET_THROAT_WIDTH = 0.32;
export const isCompactPassage = (platform: Platform): boolean => platform.passage === 'mini-slot';

export function fitsPocket(form: FormId): boolean {
  const depth = form === 'mini' ? .44 : form === 'sheet' ? .76 : form === 'gas' ? .54 : .68;
  return depth <= POCKET_DEPTH;
}

export function pocketThroat(platform: Platform) {
  const height = platform.y - platform.height / 2;
  return { x: platform.x, y: height / 2, width: POCKET_THROAT_WIDTH, height };
}
