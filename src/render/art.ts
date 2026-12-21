import type { LevelDefinition } from '../levels/types';
import forest from '../art/forest.webp';
import crystals from '../art/crystals.webp';
import ruins from '../art/ruins.webp';
import marsh from '../art/marsh.webp';
import highlands from '../art/highlands.webp';
import jungle from '../art/jungle.webp';
import city from '../art/city.webp';
import dunes from '../art/dunes.webp';
import ocean from '../art/ocean.webp';
import volcano from '../art/volcano.webp';
import interior from '../art/interior.webp';
import core from '../art/core.webp';
import space from '../art/space.webp';
import spores from '../art/spores.webp';
import glacier from '../art/glacier.webp';
import storm from '../art/storm.webp';
import magnetic from '../art/magnetic.webp';
import laboratory from '../art/laboratory.webp';
import rift from '../art/rift.webp';
import morphlingPortrait from '../art/morphling.webp';
import springPortrait from '../art/spring.webp';

const backdrops: Record<LevelDefinition['biome'], string> = {
  'bio-forest': forest, 'spore-cavern': spores, 'crystal-cave': crystals,
  'stone-ruins': ruins, 'emerald-marsh': marsh, 'wind-highlands': highlands,
  'vertical-jungle': jungle, 'neon-city': city, 'sand-dunes': dunes,
  glacier, volcano, storm, 'magnetic-zone': magnetic, 'neon-lab': laboratory,
  'organic-interior': interior, 'porous-cave': core, 'abyssal-cavern': ocean,
  'fractured-void': rift, 'split-realm': space,
};

export const backdropFor = (biome: LevelDefinition['biome']): string => backdrops[biome];
export { morphlingPortrait, springPortrait };
