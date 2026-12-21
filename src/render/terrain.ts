import * as THREE from 'three';
import type { LevelDefinition, Rect } from '../levels/types';

type Biome = LevelDefinition['biome'];
export type TerrainFamily = 'wood' | 'facets' | 'stone' | 'metal' | 'membrane';
export type Facade = 'root' | 'cap' | 'crystal' | 'stone' | 'metal' | 'membrane';
export const facadeUrls = import.meta.glob('../art/terrain/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const facadeCanopy: Record<Facade, number> = { root: .13, cap: .089, crystal: .20, stone: .092, metal: .038, membrane: .021 };

export function terrainFacade(family: TerrainFamily, biome: Biome, material: string): Facade {
  if (family === 'wood') return biome === 'spore-cavern' || material === 'living' ? 'cap' : 'root';
  if (family === 'facets') return 'crystal';
  return family;
}

export function terrainFamily(biome: Biome): TerrainFamily {
  if (['bio-forest', 'emerald-marsh', 'vertical-jungle', 'spore-cavern'].includes(biome)) return 'wood';
  if (['crystal-cave', 'glacier', 'fractured-void', 'split-realm', 'magnetic-zone'].includes(biome)) return 'facets';
  if (['neon-city', 'neon-lab'].includes(biome)) return 'metal';
  if (['organic-interior', 'abyssal-cavern'].includes(biome)) return 'membrane';
  return 'stone';
}

export function terrainProfile(rect: Rect, family: TerrainFamily, roof: boolean): THREE.ExtrudeGeometry {
  const x = rect.width / 2;
  const y = rect.height / 2;
  const bevel = Math.min(.078, x / 6, y / 6);
  const left = -x + bevel;
  const right = x - bevel;
  const floor = -y + bevel;
  const lip = y - bevel;
  const wobble = Math.min(.16, x * .3);
  const profile = new THREE.Shape();
  profile.moveTo(left, floor);
  if (family === 'wood' || family === 'membrane') {
    profile.quadraticCurveTo(left + wobble * .75, floor + y * .43, left + wobble * .3, floor + y * .93);
    profile.quadraticCurveTo(left - wobble * .18, lip - y * .3, left + wobble * .19, lip);
    profile.bezierCurveTo(left + x * .5, lip - wobble * .39, right - x * .49, lip + wobble * .19, right, lip);
    profile.quadraticCurveTo(right - wobble * .65, 0, right - wobble * .22, floor);
    profile.quadraticCurveTo(0, floor + (roof ? wobble * .08 : wobble * .6), left, floor);
  } else {
    profile.lineTo(left + wobble * .6, floor + y * .54);
    profile.lineTo(left, lip - y * .46);
    profile.lineTo(left + wobble * .6, lip);
    profile.lineTo(right - wobble * .6, lip);
    profile.lineTo(right, lip - y * .42);
    profile.lineTo(right - wobble * .32, floor + y * .33);
    profile.lineTo(right - wobble * .1, floor);
    profile.lineTo(0, floor + (roof ? 0 : wobble * .45));
  }
  profile.closePath();
  const depth = family === 'metal' ? 1 : .83;
  return new THREE.ExtrudeGeometry(profile, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
    curveSegments: 6, steps: 1,
  }).translate(0, 0, -depth / 2);
}

export function detailSurface(rect: Rect, family: TerrainFamily, color: THREE.Color, seed: number): THREE.Group {
  const detail = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color, roughness: .61, emissive: color, emissiveIntensity: .11 });
  const inset = Math.min(rect.height * .12, .17);
  const phase = (seed % 233) / 63;
  if (family === 'wood' || family === 'membrane') {
    for (let i = 0; i < Math.min(5, Math.ceil(rect.width * 1.5)); i++) {
      const x = rect.x + ((i + .5) / Math.ceil(rect.width * 1.5) - .5) * rect.width * .75;
      const height = Math.min(rect.height * .80, .69 + (i % 3) * .15);
      const y = rect.y + rect.height / 2 - inset;
      const points = [
        new THREE.Vector3(x, y, .47),
        new THREE.Vector3(x + Math.sin(phase + i) * .16, y - height * .22, .55),
        new THREE.Vector3(x - Math.cos(phase + i) * .17, y - height * .59, .52),
        new THREE.Vector3(x + Math.sin(phase + i + .6) * .12, y - height, .45),
      ];
      detail.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 9, i % 2 ? .029 : .049, 5), material));
    }
  } else {
    const source = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 0; i < Math.min(7, Math.ceil(rect.width * 2.4)); i++) {
      const mineral = new THREE.Mesh(source, material);
      const x = rect.x + Math.sin(i * 2.4 + phase) * rect.width * .35;
      const y = rect.y + Math.cos(i * 3 + phase) * rect.height * .34;
      mineral.position.set(x, y, .44);
      mineral.scale.set(.075 + i % 3 * .018, .10 + i % 4 * .03, .058);
      mineral.rotation.z = phase + i * .3;
      detail.add(mineral);
    }
  }
  return detail;
}
