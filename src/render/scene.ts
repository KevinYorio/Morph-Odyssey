import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { backdropFor } from './art';
import { CreatureRig } from './creature';
import { isCompactPassage, POCKET_DEPTH, pocketThroat } from '../levels/passages';
import { detailSurface, facadeCanopy, facadeUrls, terrainFacade, terrainFamily, terrainProfile, type Facade } from './terrain';
import barkTexture from '../art/bark.webp';
import mossTexture from '../art/moss.webp';
import basaltTexture from '../art/basalt.webp';
import alloyTexture from '../art/alloy.webp';
import { PLAYER_RADIUS, type PlayerSnapshot } from '../simulation/levelSimulation';
import type { LevelDefinition, Rect } from '../levels/types';
import { FORMS } from '../forms/transformations';
import type { FormId } from '../levels/types';

type RockFragment = { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; velocity: THREE.Vector3; spin: THREE.Vector3 };
type RockBreak = { elapsed: number; fragments: RockFragment[] };

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function speckleTexture(seed: number, tint: [number, number, number]): THREE.DataTexture {
  const random = seeded(seed);
  const pixels = new Uint8Array(64 * 64 * 4);
  const field = Float32Array.from({ length: 64 }, random);
  const noise = (x: number, y: number): number => {
    const i = Math.floor(x), j = Math.floor(y);
    const sx = x - i, sy = y - j;
    const u = sx * sx * (3 - 2 * sx);
    const v = sy * sy * (3 - 2 * sy);
    const at = (a: number, b: number): number => field[(a & 7) + (b & 7) * 8]!;
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(i, j), at(i + 1, j), u), THREE.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
  for (let i = 0; i < 64 * 64; i += 1) {
    const x = i % 64, y = Math.floor(i / 64);
    const broad = noise(x / 8, y / 8);
    const veins = Math.sin((y + broad * 4) * Math.PI / 8);
    const amount = 0.70 + broad * 0.25 + veins * 0.07 + random() * 0.04;
    pixels[i * 4] = Math.round(tint[0] * amount);
    pixels[i * 4 + 1] = Math.round(tint[1] * amount);
    pixels[i * 4 + 2] = Math.round(tint[2] * amount);
    pixels[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(pixels, 64, 64, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.needsUpdate = true;
  return texture;
}

function makeMesh(geometry: THREE.BufferGeometry, material: THREE.Material, position: THREE.Vector3, scale?: THREE.Vector3): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  if (scale) mesh.scale.copy(scale);
  return mesh;
}

function boxFor(rect: Rect, material: THREE.Material, z = 0): THREE.Mesh {
  return makeMesh(
    new RoundedBoxGeometry(rect.width, rect.height, 0.9, 2, Math.min(0.08, rect.height / 7, rect.width / 7)),
    material,
    new THREE.Vector3(rect.x, rect.y, z),
  );
}

function terrainUV(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < uv.count; index += 1) {
    const x = positions.getX(index), y = positions.getY(index), z = positions.getZ(index);
    const cap = Math.abs(normals.getY(index)) > .67;
    const end = Math.abs(normals.getX(index)) > .67;
    uv.setXY(index, (end ? z : x) * .68 + .5, (cap ? z : y) * .53 + .5);
  }
  return geometry;
}

function terrainMap(url: string): THREE.Texture {
  const map = new THREE.TextureLoader().load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  map.anisotropy = 4;
  return map;
}

export class SceneRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-9, 9, 5.1, -3.4, 0.1, 100);
  readonly actor = new THREE.Group();
  private readonly creature = new CreatureRig();
  private readonly facadeMaps = new Map<Facade, THREE.Texture>();
  private readonly terrain = {
    bark: terrainMap(barkTexture), moss: terrainMap(mossTexture),
    basalt: terrainMap(basaltTexture), alloy: terrainMap(alloyTexture),
  };
  private readonly backdrop = document.querySelector<HTMLElement>('#backdrop');
  private readonly pixelRatioLimit: number;
  private facing = 1;
  private readonly actorBody: THREE.Mesh;
  private readonly eyeLeft: THREE.Mesh;
  private readonly eyeRight: THREE.Mesh;
  private readonly pupilLeft: THREE.Mesh;
  private readonly pupilRight: THREE.Mesh;
  private readonly armLeft: THREE.Mesh;
  private readonly armRight: THREE.Mesh;
  private readonly legLeft: THREE.Mesh;
  private readonly legRight: THREE.Mesh;
  private readonly coil: THREE.Mesh;
  private readonly iceShell: THREE.Mesh;
  private readonly fireShell: THREE.Mesh;
  private readonly gliderWings: THREE.Group;
  private readonly magnetPoles: THREE.Group;
  private readonly sparkAura: THREE.Group;
  private readonly gasCloud: THREE.Group;
  private readonly ropeLine: THREE.Line;
  private readonly parachuteCanopy = new THREE.Group();
  private readonly splitAura = new THREE.Group();
  private readonly splitActors: THREE.Group[] = [];
  private readonly levelRoot = new THREE.Group();
  private atmosphere: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private readonly actorMaterial: THREE.MeshPhysicalMaterial;
  private readonly eyeMaterial = new THREE.MeshStandardMaterial({ color: '#efffeb', roughness: 0.18 });
  private readonly pupilMaterial = new THREE.MeshStandardMaterial({ color: '#15332a', roughness: 0.25 });
  private readonly actorTextures: Record<FormId, THREE.DataTexture> = {
    normal: speckleTexture(707, [52, 220, 112]),
    spring: speckleTexture(708, [133, 220, 92]),
    mini: speckleTexture(709, [112, 224, 159]),
    sheet: speckleTexture(710, [112, 205, 144]),
    stone: speckleTexture(711, [82, 133, 95]),
    liquid: speckleTexture(712, [63, 211, 183]),
    balloon: speckleTexture(713, [135, 209, 103]),
    grip: speckleTexture(714, [171, 207, 115]),
    rubber: speckleTexture(715, [115, 216, 102]),
    ball: speckleTexture(716, [68, 204, 107]),
    ice: speckleTexture(717, [137, 222, 185]),
    fire: speckleTexture(718, [158, 234, 90]),
    glider: speckleTexture(719, [131, 220, 185]),
    magnet: speckleTexture(720, [77, 160, 125]),
    spark: speckleTexture(721, [177, 250, 130]),
    giant: speckleTexture(722, [101, 164, 89]),
    gas: speckleTexture(723, [123, 224, 160]),
    rope: speckleTexture(724, [169, 216, 146]),
    parachute: speckleTexture(725, [140, 193, 110]),
    split: speckleTexture(726, [132, 219, 143]),
  };
  private readonly movingMeshes = new Map<string, THREE.Object3D>();
  private readonly frozenSurfaceMeshes = new Map<string, THREE.Mesh>();
  private readonly meltableIceMeshes = new Map<string, THREE.Mesh>();
  private readonly thermalSensorMeshes = new Map<string, THREE.Mesh>();
  private readonly thermalGateMeshes = new Map<string, THREE.Mesh>();
  private readonly magneticObjectMeshes = new Map<string, THREE.Group>();
  private readonly circuitNodeMeshes = new Map<string, THREE.Group>();
  private readonly circuitGateMeshes = new Map<string, THREE.Mesh>();
  private readonly pushableBlockMeshes = new Map<string, THREE.Mesh>();
  private readonly giantPlateMeshes = new Map<string, THREE.Mesh>();
  private readonly giantGateMeshes = new Map<string, THREE.Mesh>();
  private readonly splitPlateMeshes = new Map<string, THREE.Mesh>();
  private readonly splitGateMeshes = new Map<string, THREE.Mesh>();
  private readonly crackedFloorMeshes = new Map<string, THREE.Mesh>();
  private readonly crackedFloorBreaks = new Map<string, RockBreak>();
  private readonly fracturedStoneTexture = new THREE.TextureLoader().load(new URL('../art/terrain/fractured-basalt.webp', import.meta.url).href);
  private readonly rootGateTexture = new THREE.TextureLoader().load(new URL('../art/goals/ancient-root-gate.webp', import.meta.url).href);
  private readonly porousFilterMeshes = new Map<string, THREE.Group>();
  private readonly ropeAnchorMeshes = new Map<string, THREE.Group>();
  private readonly gateMeshes = new Map<string, THREE.Mesh>();
  private readonly previousFrozen = new Map<string, boolean>();
  private readonly previousMelted = new Map<string, boolean>();
  private readonly freezeRays = new Map<string, { line: THREE.Line; ring: THREE.Mesh; age: number }>();
  private portal: THREE.Group | null = null;
  private environmentalFront: THREE.Group | null = null;
  private level: LevelDefinition | null = null;
  private cameraX = 0;
  private cameraY = 2.2;
  private reducedMotion = false;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const context = this.renderer.getContext();
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info');
    const rendererName = debugInfo ? String(context.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const softwareRasterizer = /swiftshader|llvmpipe|software renderer|microsoft basic render/i.test(rendererName);
    // Keep full detail on a hardware GPU; lowering software rasterization cost
    // keeps local previews responsive without changing simulation or geometry.
    this.pixelRatioLimit = softwareRasterizer ? 0.65 : 1.8;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.pixelRatioLimit));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2('#0d2529', 0.018);

    const hemi = new THREE.HemisphereLight('#b4f7d1', '#172225', 2.1);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#d2ffd5', 3.3);
    key.position.set(-3, 9, 10);
    this.scene.add(key);
    const aqua = new THREE.PointLight('#2bd8a3', 18, 30, 2);
    aqua.position.set(6, 4, 3);
    this.scene.add(aqua);
    const lilac = new THREE.PointLight('#7466d8', 9, 22, 2);
    lilac.position.set(-6, 5, -2);
    this.scene.add(lilac);
    this.scene.add(this.levelRoot);
    this.scene.add(this.creature.root);

    this.actorMaterial = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', map: this.actorTextures.normal, roughness: 0.23,
      metalness: 0.01, clearcoat: 0.8, clearcoatRoughness: 0.16, emissive: '#0a4926', emissiveIntensity: 0.2,
    });
    this.actorBody = makeMesh(new THREE.SphereGeometry(1, 32, 24), this.actorMaterial, new THREE.Vector3(0, 0, 0));
    this.actorBody.position.y = 0.09;
    this.actorBody.scale.set(0.42, 0.48, 0.31);
    this.actor.add(this.actorBody);
    this.eyeLeft = makeMesh(new THREE.SphereGeometry(0.11, 16, 12), this.eyeMaterial, new THREE.Vector3(-0.16, 0.08, 0.28));
    this.eyeRight = makeMesh(new THREE.SphereGeometry(0.11, 16, 12), this.eyeMaterial, new THREE.Vector3(0.16, 0.08, 0.28));
    this.pupilLeft = makeMesh(new THREE.SphereGeometry(0.047, 12, 10), this.pupilMaterial, new THREE.Vector3(-0.14, 0.06, 0.37));
    this.pupilRight = makeMesh(new THREE.SphereGeometry(0.047, 12, 10), this.pupilMaterial, new THREE.Vector3(0.18, 0.06, 0.37));
    this.actor.add(this.eyeLeft, this.eyeRight, this.pupilLeft, this.pupilRight);
    this.iceShell = makeMesh(
      new THREE.IcosahedronGeometry(0.51, 1),
      new THREE.MeshBasicMaterial({ color: '#b9f4ff', wireframe: true, transparent: true, opacity: 0.34, depthWrite: false }),
      new THREE.Vector3(0, 0.08, 0.12),
    );
    this.iceShell.visible = false;
    this.actor.add(this.iceShell);
    this.fireShell = makeMesh(
      new THREE.IcosahedronGeometry(0.49, 0),
      new THREE.MeshBasicMaterial({ color: '#ff7545', wireframe: true, transparent: true, opacity: 0.42, depthWrite: false }),
      new THREE.Vector3(0, 0.08, 0.13),
    );
    this.fireShell.visible = false;
    this.actor.add(this.fireShell);
    this.gliderWings = new THREE.Group();
    this.gliderWings.position.set(0, 0.02, 0.18);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.1);
    wingShape.lineTo(0.18, 0.2);
    wingShape.lineTo(0.72, 0.17);
    wingShape.lineTo(0.5, 0.01);
    wingShape.lineTo(0.18, -0.13);
    wingShape.closePath();
    const wingGeometry = new THREE.ShapeGeometry(wingShape);
    const wingMaterial = new THREE.MeshStandardMaterial({ color: '#a6f4d9', emissive: '#347c72', emissiveIntensity: 0.28, roughness: 0.5, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
    leftWing.position.x = -0.16;
    leftWing.scale.x = -1;
    const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
    rightWing.position.x = 0.16;
    this.gliderWings.add(leftWing, rightWing);
    this.gliderWings.visible = false;
    this.actor.add(this.gliderWings);
    this.parachuteCanopy.position.set(0, 0.67, 0.12);
    const canopyColors = ['#4e973d', '#a5c969', '#68ad70', '#377757', '#9bc16a', '#529770'];
    const canopySegments = 6;
    for (let segment = 0; segment < canopySegments; segment += 1) {
      const startAngle = Math.PI - segment * Math.PI / canopySegments;
      const endAngle = Math.PI - (segment + 1) * Math.PI / canopySegments;
      const midAngle = (startAngle + endAngle) / 2;
      const canopyShape = new THREE.Shape();
      canopyShape.moveTo(0, 0);
      canopyShape.lineTo(Math.cos(startAngle) * 0.78, Math.sin(startAngle) * 0.43);
      canopyShape.quadraticCurveTo(Math.cos(midAngle) * 0.82, Math.sin(midAngle) * 0.47, Math.cos(endAngle) * 0.78, Math.sin(endAngle) * 0.43);
      canopyShape.closePath();
      const panelColor = canopyColors[segment] ?? '#68ad70';
      const panel = new THREE.Mesh(new THREE.ShapeGeometry(canopyShape), new THREE.MeshStandardMaterial({ color: panelColor, emissive: panelColor, emissiveIntensity: 0.12, roughness: 0.58, side: THREE.DoubleSide }));
      panel.position.z = 0.04 + segment * 0.001;
      this.parachuteCanopy.add(panel);
    }
    const cordPoints: THREE.Vector3[] = [];
    for (let cord = 0; cord <= canopySegments; cord += 1) {
      const angle = Math.PI - cord * Math.PI / canopySegments;
      cordPoints.push(new THREE.Vector3(Math.cos(angle) * 0.77, Math.sin(angle) * 0.42, 0.03));
      cordPoints.push(new THREE.Vector3(Math.cos(angle) * 0.12, -0.58, 0.08));
    }
    const cords = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cordPoints), new THREE.LineBasicMaterial({ color: '#f5e6be', transparent: true, opacity: 0.82 }));
    this.parachuteCanopy.add(cords);
    this.parachuteCanopy.visible = false;
    this.actor.add(this.parachuteCanopy);
    this.magnetPoles = new THREE.Group();
    this.magnetPoles.position.set(0, 0.02, 0.2);
    const makePolarityMark = (positive: boolean, x: number): THREE.Group => {
      const mark = new THREE.Group();
      const color = positive ? '#ff7d78' : '#78d7ff';
      const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.36 });
      const shaft = makeMesh(new THREE.BoxGeometry(0.09, 0.32, 0.07), material, new THREE.Vector3(x, 0.31, 0));
      const bar = makeMesh(new THREE.BoxGeometry(0.26, 0.085, 0.07), material, new THREE.Vector3(x, 0.31, 0));
      if (positive) mark.add(shaft);
      mark.add(bar);
      return mark;
    };
    this.magnetPoles.add(makePolarityMark(true, -0.28), makePolarityMark(false, 0.28));
    this.magnetPoles.visible = false;
    this.actor.add(this.magnetPoles);
    this.sparkAura = new THREE.Group();
    this.sparkAura.position.set(0, 0.05, 0.2);
    const sparkMaterial = new THREE.MeshStandardMaterial({ color: '#dbff8b', emissive: '#83ff8c', emissiveIntensity: 1.2, transparent: true, opacity: 0.72, depthWrite: false });
    for (let index = 0; index < 3; index += 1) {
      const arc = makeMesh(new THREE.TorusGeometry(0.46 + index * 0.08, 0.035, 6, 28), sparkMaterial.clone(), new THREE.Vector3(0, 0.08, index * 0.06));
      arc.rotation.x = Math.PI / 2 + index * 0.38;
      arc.rotation.y = index * 0.65;
      this.sparkAura.add(arc);
    }
    sparkMaterial.dispose();
    this.sparkAura.visible = false;
    this.actor.add(this.sparkAura);
    this.gasCloud = new THREE.Group();
    this.gasCloud.position.set(0, 0.02, 0.04);
    const gasMaterial = new THREE.MeshPhysicalMaterial({ color: '#a2f4c6', emissive: '#28744d', emissiveIntensity: 0.34, transparent: true, opacity: 0.46, roughness: 0.52, metalness: 0, transmission: 0.12, thickness: 0.22, depthWrite: false });
    const gasPuffGeometry = new THREE.SphereGeometry(0.3, 16, 12);
    const puffLayout = [
      [-0.2, -0.05, 0.88], [0.08, 0.14, 1.08], [0.26, -0.06, 0.76],
      [-0.02, -0.2, 0.82], [-0.27, 0.18, 0.64], [0.2, 0.22, 0.68],
    ] as const;
    for (const [x, y, size] of puffLayout) {
      const puff = makeMesh(gasPuffGeometry, gasMaterial, new THREE.Vector3(x, y, 0));
      puff.scale.set(size, size * 0.9, size * 0.78);
      this.gasCloud.add(puff);
    }
    const gasParticleMaterial = new THREE.MeshBasicMaterial({ color: '#d7ffe7', transparent: true, opacity: 0.82 });
    const gasParticleGeometry = new THREE.SphereGeometry(0.035, 8, 6);
    for (let index = 0; index < 9; index += 1) {
      const angle = index * Math.PI * 2 / 9;
      const particle = makeMesh(gasParticleGeometry, gasParticleMaterial, new THREE.Vector3(Math.cos(angle) * 0.38, Math.sin(angle * 1.7) * 0.28, 0.1 + (index % 3) * 0.025));
      this.gasCloud.add(particle);
    }
    this.gasCloud.visible = false;
    this.actor.add(this.gasCloud);
    const ropeGeometry = new THREE.BufferGeometry();
    ropeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36), 3));
    this.ropeLine = new THREE.Line(ropeGeometry, new THREE.LineBasicMaterial({ color: '#c9f6a1', transparent: true, opacity: 0.94, depthTest: false }));
    this.ropeLine.visible = false;
    this.ropeLine.renderOrder = 10;
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.38, 4, 8), this.actorMaterial);
    this.armLeft = limb.clone(); this.armLeft.position.set(-0.39, -0.04, 0.02); this.armLeft.rotation.z = -0.55;
    this.armRight = limb.clone(); this.armRight.position.set(0.39, -0.04, 0.02); this.armRight.rotation.z = 0.55;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.08, 4, 8), this.actorMaterial);
    this.legLeft = leg.clone(); this.legLeft.position.set(-0.2, -0.29, 0); this.legLeft.rotation.z = 0.15;
    this.legRight = leg.clone(); this.legRight.position.set(0.2, -0.29, 0); this.legRight.rotation.z = -0.15;
    this.actor.add(this.armLeft, this.armRight, this.legLeft, this.legRight);
    this.coil = makeMesh(
      new THREE.TorusGeometry(0.22, 0.055, 10, 28),
      new THREE.MeshStandardMaterial({ color: '#b2ffd3', metalness: 0.28, roughness: 0.33, emissive: '#2fc87c', emissiveIntensity: 0.34 }),
      new THREE.Vector3(0, -0.18, 0.08),
    );
    this.coil.visible = false;
    this.actor.add(this.coil);
    this.splitAura.name = 'split-aura';
    this.splitAura.add(makeMesh(
      new THREE.TorusGeometry(0.53, 0.035, 8, 36),
      new THREE.MeshBasicMaterial({ color: '#d7a9ff', transparent: true, opacity: 0.72, depthWrite: false }),
      new THREE.Vector3(0, 0.08, 0.24),
    ));
    this.splitAura.visible = false;
    this.actor.add(this.splitAura);
    this.scene.add(this.actor);
    for (let index = 0; index < 3; index += 1) {
      const copy = this.actor.clone(true);
      const aura = copy.getObjectByName('split-aura');
      const auraMesh = aura?.children[0];
      if (auraMesh instanceof THREE.Mesh) auraMesh.material = (auraMesh.material as THREE.Material).clone();
      copy.visible = false;
      this.splitActors.push(copy);
      this.scene.add(copy);
    }
    this.scene.add(this.ropeLine);
    this.camera.position.set(0, 2.2, 22);
    this.camera.lookAt(0, 2.2, 0);
    window.addEventListener('resize', this.onResize);
  }

  setReducedMotion(value: boolean): void { this.reducedMotion = value; }

  setLevel(level: LevelDefinition): void {
    this.clearLevel();
    this.creature.reset();
    this.creature.load(level.allowedForms);
    this.level = level;
    if (level.environmentalFront) {
      const front = new THREE.Group();
      front.name = 'environmental-front';
      const membrane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 7.2),
        new THREE.MeshBasicMaterial({ color: '#ff7858', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }),
      );
      membrane.position.z = 0.18;
      front.add(membrane);
      for (let index = 0; index < 3; index += 1) {
        const ripple = new THREE.Mesh(
          new THREE.TorusGeometry(0.62 + index * 0.18, 0.028, 6, 32),
          new THREE.MeshBasicMaterial({ color: '#ffbd79', transparent: true, opacity: 0.72 - index * 0.13, depthWrite: false }),
        );
        ripple.position.z = 0.23 + index * 0.01;
        ripple.scale.y = 1.8;
        front.add(ripple);
      }
      front.position.set(level.environmentalFront.startX, 2.25, 0.2);
      this.environmentalFront = front;
      this.levelRoot.add(front);
    }
    const cavern = level.biome === 'spore-cavern';
    const crystal = level.biome === 'crystal-cave';
    const ruins = level.biome === 'stone-ruins';
    const marsh = level.biome === 'emerald-marsh';
    const highlands = level.biome === 'wind-highlands';
    const jungle = level.biome === 'vertical-jungle';
    const city = level.biome === 'neon-city';
    const desert = level.biome === 'sand-dunes';
    const glacier = level.biome === 'glacier';
    const volcanic = level.biome === 'volcano';
    const storm = level.biome === 'storm';
    const magnetic = level.biome === 'magnetic-zone';
    const laboratory = level.biome === 'neon-lab';
    const organic = level.biome === 'organic-interior';
    const porous = level.biome === 'porous-cave';
    const abyssal = level.biome === 'abyssal-cavern';
    const fractured = level.biome === 'fractured-void';
    const divided = level.biome === 'split-realm';
    if (this.backdrop) {
      this.backdrop.style.setProperty('--landscape', `url("${backdropFor(level.biome)}")`);
      this.backdrop.dataset.biome = level.biome;
    }
    this.facing = 1;
    this.scene.fog = new THREE.FogExp2(divided ? '#384a78' : fractured ? '#4a3d69' : abyssal ? '#37546c' : porous ? '#3d644f' : organic ? '#57364b' : laboratory ? '#253b4d' : city ? '#111c38' : desert ? '#9c5847' : glacier ? '#547b9f' : volcanic ? '#5b3129' : storm ? '#555166' : magnetic ? '#465879' : '#0d2529', divided ? 0.012 : fractured ? 0.011 : abyssal ? 0.013 : porous ? 0.012 : organic ? 0.013 : laboratory ? 0.016 : city ? 0.015 : desert ? 0.012 : glacier ? 0.013 : volcanic ? 0.016 : storm ? 0.014 : magnetic ? 0.015 : 0.018);
    this.movingMeshes.clear();
    this.gateMeshes.clear();
    this.porousFilterMeshes.clear();
    this.ropeAnchorMeshes.clear();
    const random = seeded(level.seed);
    const family = terrainFamily(level.biome);
    const forestSurface = level.biome === 'bio-forest' || marsh || jungle || organic;
    const metalSurface = laboratory || city || magnetic;
    const rockTint = this.scene.fog.color.clone().lerp(new THREE.Color('#d2c5ae'), .82);
    const edgeTint = this.scene.fog.color.clone().lerp(new THREE.Color('#d5e9d1'), .68);
    const texturedRoot = new THREE.MeshStandardMaterial({
      color: rockTint, map: forestSurface ? this.terrain.bark : metalSurface ? this.terrain.alloy : this.terrain.basalt,
      roughness: .87, metalness: metalSurface ? .3 : .05,
    });
    const texturedMoss = new THREE.MeshStandardMaterial({
      color: edgeTint, map: forestSurface ? this.terrain.moss : metalSurface ? this.terrain.alloy : this.terrain.basalt,
      roughness: .69, emissive: this.scene.fog.color, emissiveIntensity: .18,
    });
    const mossMaterial = new THREE.MeshStandardMaterial({ color: cavern ? '#9470bc' : crystal ? '#65bfd5' : ruins ? '#998868' : marsh ? '#55b3a0' : highlands ? '#77b5cf' : jungle ? '#77bd65' : city ? '#9483d6' : desert ? '#dfa05b' : glacier ? '#a4d4eb' : volcanic ? '#d25a2d' : storm ? '#9297bc' : magnetic ? '#9aa6c5' : '#55915e', roughness: 0.82 });
    const glow = new THREE.MeshStandardMaterial({ color: cavern ? '#a4529a' : crystal ? '#61a9d0' : ruins ? '#bf9360' : marsh ? '#49d8bc' : highlands ? '#8bdcff' : jungle ? '#a8ef78' : city ? '#ff74c8' : desert ? '#ffd273' : glacier ? '#c5f2ff' : volcanic ? '#ff8b46' : storm ? '#9bd4e5' : magnetic ? '#9ee0f1' : '#3e8155', emissive: cavern ? '#7c2c87' : crystal ? '#256caa' : ruins ? '#765022' : marsh ? '#168e83' : highlands ? '#367fa4' : jungle ? '#386d2f' : city ? '#7d3f9f' : desert ? '#a94738' : glacier ? '#397caa' : volcanic ? '#b93719' : storm ? '#486ca0' : magnetic ? '#456aa5' : '#287446', emissiveIntensity: 0.5, roughness: 0.6 });
    glow.map = texturedMoss.map;
    if (divided) {
      texturedRoot.color.set('#465274'); texturedMoss.color.set('#516a9b'); mossMaterial.color.set('#a8baff'); glow.color.set('#e4b2ff'); glow.emissive.set('#8866dc');
    } else if (porous) {
      texturedRoot.color.set('#536458'); texturedMoss.color.set('#567e62'); mossMaterial.color.set('#8ab78a'); glow.color.set('#a6ecaa'); glow.emissive.set('#4fb46c');
    } else if (abyssal) {
      texturedRoot.color.set('#465869'); texturedMoss.color.set('#345b6c'); mossMaterial.color.set('#719eb0'); glow.color.set('#9bd8e2'); glow.emissive.set('#367d99');
    } else if (fractured) {
      texturedRoot.color.set('#554e6c'); texturedMoss.color.set('#3e3b60'); mossMaterial.color.set('#8984be'); glow.color.set('#f5b2ff'); glow.emissive.set('#9b5bb7');
    }
    const floorRanges: Array<[number, number]> = [];
    let floorCursor = -10;
    for (const gap of [...level.gaps].sort((a, b) => a.startX - b.startX)) {
      if (gap.startX > floorCursor) floorRanges.push([floorCursor, gap.startX]);
      floorCursor = Math.max(floorCursor, gap.endX);
    }
    if (floorCursor < level.worldWidth + 10) floorRanges.push([floorCursor, level.worldWidth + 10]);
    for (const [start, end] of floorRanges) {
      if (end <= start) continue;
      const ground = makeMesh(new RoundedBoxGeometry(end - start, 2.8, 1.1, 2, .07), texturedRoot, new THREE.Vector3((start + end) / 2, -1.4, 0));
      const rim = makeMesh(new RoundedBoxGeometry(end - start, .12, 1.12, 2, .04), texturedMoss, new THREE.Vector3((start + end) / 2, -.06, .03));
      terrainUV(ground.geometry);
      terrainUV(rim.geometry);
      this.levelRoot.add(ground, rim);
    }

    for (const surface of level.wetSurfaces ?? []) {
      const water = makeMesh(
        new THREE.BoxGeometry(surface.width + 0.2, 2.2, 0.75),
        new THREE.MeshStandardMaterial({ color: '#124b77', transparent: true, opacity: 0.72, roughness: 0.3, metalness: 0.12, emissive: '#073452', emissiveIntensity: 0.25 }),
        new THREE.Vector3(surface.x, surface.y - 1.12, -0.12),
      );
      this.levelRoot.add(water);
      const ice = makeMesh(
        new THREE.BoxGeometry(surface.width, surface.height, 0.98),
        new THREE.MeshStandardMaterial({ color: '#a5edff', transparent: true, opacity: 0.82, roughness: 0.2, metalness: 0.1, emissive: '#207fac', emissiveIntensity: 0.2 }),
        new THREE.Vector3(surface.x, surface.y, 0.11),
      );
      ice.visible = false;
      this.frozenSurfaceMeshes.set(surface.id, ice);
      this.levelRoot.add(ice);
    }

    for (const block of level.iceBlocks ?? []) {
      const iceBlock = makeMesh(terrainProfile(block, family === 'facets' ? 'membrane' : family, false),
        new THREE.MeshStandardMaterial({ color: '#c8f6ff', transparent: true, opacity: 0.94, roughness: 0.25, metalness: 0.04, emissive: '#287e9b', emissiveIntensity: 0.3 }),
        new THREE.Vector3(block.x, block.y, .18));
      this.meltableIceMeshes.set(block.id, iceBlock);
      const frost = makeMesh(new THREE.BoxGeometry(block.width * 0.72, 0.055, 0.035), new THREE.MeshBasicMaterial({ color: '#e1fbff' }), new THREE.Vector3(0, block.height * 0.22, 0.52));
      iceBlock.add(frost);
      this.levelRoot.add(iceBlock);
    }

    for (const sensor of level.thermalSensors ?? []) {
      const ring = makeMesh(new THREE.TorusGeometry(Math.min(sensor.width, sensor.height) * 0.34, 0.055, 8, 24), new THREE.MeshStandardMaterial({ color: '#ff8b46', emissive: '#d43819', emissiveIntensity: 0.6 }), new THREE.Vector3(sensor.x, sensor.y, 0.72));
      this.thermalSensorMeshes.set(sensor.id, ring);
      this.levelRoot.add(ring);
    }

    for (const gate of level.thermalGates ?? []) {
      const barrier = boxFor(gate, new THREE.MeshStandardMaterial({ color: '#8f3f2d', emissive: '#c73718', emissiveIntensity: 0.62, roughness: 0.5 }), 0.16);
      this.thermalGateMeshes.set(gate.id, barrier);
      this.levelRoot.add(barrier);
      for (let mark = 0; mark < 3; mark += 1) {
        const ember = makeMesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffaf57' }), new THREE.Vector3(gate.x, gate.y - gate.height * 0.3 + mark * gate.height * 0.3, 0.66));
        this.levelRoot.add(ember);
      }
    }

    for (const node of level.magneticObjects ?? []) {
      const group = new THREE.Group();
      group.position.set(node.x, node.y, 0.16);
      const metal = new THREE.MeshStandardMaterial({ color: '#687b91', metalness: 0.82, roughness: 0.28, emissive: '#30415b', emissiveIntensity: 0.2 });
      const plate = makeMesh(new THREE.BoxGeometry(node.width, node.height, 0.18), metal, new THREE.Vector3(0, 0, 0));
      const poleColor = node.polarity === 1 ? '#ff817c' : '#74d7ff';
      const pole = new THREE.MeshStandardMaterial({ color: poleColor, emissive: poleColor, emissiveIntensity: 0.4, metalness: 0.25, roughness: 0.35 });
      const mark = (x: number, positive: boolean): THREE.Group => {
        const icon = new THREE.Group();
        const signX = x + (positive ? -node.width * 0.2 : node.width * 0.2);
        icon.add(makeMesh(new THREE.BoxGeometry(0.09, 0.34, 0.08), pole, new THREE.Vector3(signX, 0, 0.16)));
        if (positive) icon.add(makeMesh(new THREE.BoxGeometry(0.28, 0.09, 0.08), pole, new THREE.Vector3(signX, 0, 0.16)));
        return icon;
      };
      const endGeometry = new THREE.SphereGeometry(0.13, 10, 8);
      const endA = makeMesh(endGeometry, pole, new THREE.Vector3(-node.width * 0.42, 0, 0.13));
      const endB = makeMesh(endGeometry, pole, new THREE.Vector3(node.width * 0.42, 0, 0.13));
      const halo = makeMesh(new THREE.TorusGeometry(Math.min(node.range * 0.38, 2.6), 0.028, 6, 40), new THREE.MeshBasicMaterial({ color: poleColor, transparent: true, opacity: 0.35, depthWrite: false }), new THREE.Vector3(0, 0, -0.04));
      group.add(halo, plate, endA, endB, mark(0, node.polarity === 1));
      group.userData.halo = halo;
      this.magneticObjectMeshes.set(node.id, group);
      this.levelRoot.add(group);
    }

    const circuitNodeById = new Map((level.circuitNodes ?? []).map((node) => [node.id, node]));
    const circuitEdges = new Set<string>();
    const edgePoints: THREE.Vector3[] = [];
    for (const node of level.circuitNodes ?? []) {
      const group = new THREE.Group();
      group.position.set(node.x, node.y, 0.24);
      const color = node.terminal ? '#d6ff7a' : node.exit ? '#8cffe0' : '#74e8ff';
      const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, metalness: 0.28, roughness: 0.3 });
      const core = makeMesh(new THREE.OctahedronGeometry(node.terminal || node.exit ? 0.2 : 0.14, 0), material, new THREE.Vector3(0, 0, 0));
      const ring = makeMesh(new THREE.TorusGeometry(node.terminal || node.exit ? 0.34 : 0.24, 0.026, 6, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 }), new THREE.Vector3(0, 0, -0.04));
      group.add(ring, core);
      group.userData.core = core;
      this.circuitNodeMeshes.set(node.id, group);
      this.levelRoot.add(group);
      for (const linkId of node.links) {
        const linked = circuitNodeById.get(linkId);
        if (!linked) continue;
        const key = [node.id, linkId].sort().join('|');
        if (circuitEdges.has(key)) continue;
        circuitEdges.add(key);
        edgePoints.push(new THREE.Vector3(node.x, node.y, 0.12), new THREE.Vector3(linked.x, linked.y, 0.12));
      }
    }
    if (edgePoints.length > 0) {
      const geometry = new THREE.BufferGeometry().setFromPoints(edgePoints);
      this.levelRoot.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#56cfe3', transparent: true, opacity: 0.56 })));
    }
    for (const gate of level.circuitGates ?? []) {
      const barrier = boxFor(gate, new THREE.MeshStandardMaterial({ color: '#6b7895', emissive: '#47c6df', emissiveIntensity: 0.5, metalness: 0.64, roughness: 0.34 }), 0.2);
      this.circuitGateMeshes.set(gate.id, barrier);
      this.levelRoot.add(barrier);
    }
    for (const block of level.pushableBlocks ?? []) {
      const mesh = boxFor(block, new THREE.MeshStandardMaterial({ color: '#8b7468', emissive: '#453741', emissiveIntensity: 0.26, roughness: 0.74 }), 0.14);
      this.pushableBlockMeshes.set(block.id, mesh);
      this.levelRoot.add(mesh);
      const inset = makeMesh(new THREE.BoxGeometry(block.width * 0.56, block.height * 0.56, 0.04), new THREE.MeshStandardMaterial({ color: '#b6a08d', roughness: 0.8 }), new THREE.Vector3(block.x, block.y, 0.65));
      this.levelRoot.add(inset);
    }
    for (const plate of level.giantPressurePlates ?? []) {
      const mesh = boxFor(plate, new THREE.MeshStandardMaterial({ color: '#d8a56b', emissive: '#9d542e', emissiveIntensity: 0.46, metalness: 0.22, roughness: 0.48 }), 0.26);
      this.giantPlateMeshes.set(plate.id, mesh);
      this.levelRoot.add(mesh);
    }
    for (const gate of level.giantGates ?? []) {
      const mesh = boxFor(gate, new THREE.MeshStandardMaterial({ color: '#65485a', emissive: '#d27985', emissiveIntensity: 0.38, roughness: 0.6 }), 0.22);
      this.giantGateMeshes.set(gate.id, mesh);
      this.levelRoot.add(mesh);
    }
    for (const zone of level.splitMergeZones ?? []) {
      const group = new THREE.Group();
      group.position.set(zone.x, zone.y, -0.04);
      const bounds = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-zone.width / 2, -zone.height / 2, 0), new THREE.Vector3(zone.width / 2, -zone.height / 2, 0),
        new THREE.Vector3(zone.width / 2, -zone.height / 2, 0), new THREE.Vector3(zone.width / 2, zone.height / 2, 0),
        new THREE.Vector3(zone.width / 2, zone.height / 2, 0), new THREE.Vector3(-zone.width / 2, zone.height / 2, 0),
        new THREE.Vector3(-zone.width / 2, zone.height / 2, 0), new THREE.Vector3(-zone.width / 2, -zone.height / 2, 0),
      ]), new THREE.LineBasicMaterial({ color: '#c59aff', transparent: true, opacity: 0.64 }));
      const seam = makeMesh(new THREE.TorusGeometry(0.24, 0.026, 6, 24), new THREE.MeshBasicMaterial({ color: '#e6c3ff', transparent: true, opacity: 0.72 }), new THREE.Vector3(0, 0, 0.03));
      group.add(bounds, seam);
      this.levelRoot.add(group);
    }
    for (const plate of level.splitPressurePlates ?? []) {
      const mesh = boxFor(plate, new THREE.MeshStandardMaterial({ color: '#a99bdf', emissive: '#9168f0', emissiveIntensity: 0.42, metalness: 0.3, roughness: 0.4 }), 0.3);
      this.splitPlateMeshes.set(plate.id, mesh);
      this.levelRoot.add(mesh);
      const rune = makeMesh(new THREE.TorusGeometry(Math.min(plate.width, 0.72) * 0.32, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: '#e4d3ff', transparent: true, opacity: 0.75 }), new THREE.Vector3(plate.x, plate.y + 0.11, 0.48));
      this.levelRoot.add(rune);
    }
    for (const gate of level.splitGates ?? []) {
      const mesh = boxFor(gate, new THREE.MeshStandardMaterial({ color: '#6f5da7', emissive: '#a273ff', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.35, transparent: true, opacity: 0.9 }), 0.22);
      this.splitGateMeshes.set(gate.id, mesh);
      this.levelRoot.add(mesh);
    }
    for (const floor of level.crackedFloors ?? []) {
      const family = terrainFamily(level.biome);
      const crackedMaterial = new THREE.MeshStandardMaterial({ map: this.fracturedStoneTexture, bumpMap: this.fracturedStoneTexture, bumpScale: .18, color: '#d2cbbd', emissive: '#403830', emissiveIntensity: 0.16, roughness: 0.96 });
      crackedMaterial.map!.wrapS = THREE.RepeatWrapping;
      crackedMaterial.map!.wrapT = THREE.RepeatWrapping;
      crackedMaterial.map!.repeat.set(Math.max(1, floor.width * 1.2), Math.max(1, floor.height * .62));
      crackedMaterial.map!.needsUpdate = true;
      const mesh = makeMesh(terrainProfile(floor, family === 'facets' ? 'wood' : family, false), crackedMaterial, new THREE.Vector3(floor.x, floor.y, 0.18));
      terrainUV(mesh.geometry);
      this.levelRoot.add(detailSurface(floor, family, new THREE.Color('#8a795f'), level.seed + Math.round(floor.x * 70)));
      mesh.userData.baseY = floor.y;
      this.crackedFloorMeshes.set(floor.id, mesh);
      this.levelRoot.add(mesh);
    }
    for (const filter of level.porousFilters ?? []) {
      const group = new THREE.Group();
      group.position.set(filter.x, filter.y, 0.18);
      const casingMaterial = new THREE.MeshStandardMaterial({ color: '#526b5d', emissive: '#233d32', emissiveIntensity: 0.42, metalness: 0.24, roughness: 0.72 });
      const casing = makeMesh(new THREE.BoxGeometry(filter.width, filter.height, 0.72), casingMaterial, new THREE.Vector3(0, 0, 0));
      group.add(casing);
      const holeMaterial = new THREE.MeshBasicMaterial({ color: '#172b25' });
      const ringMaterial = new THREE.MeshStandardMaterial({ color: '#a5d39a', emissive: '#4d996b', emissiveIntensity: 0.38, roughness: 0.48 });
      const columns = Math.max(2, Math.floor(filter.width / 0.42));
      const rows = Math.max(2, Math.floor(filter.height / 0.72));
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const x = (column - (columns - 1) / 2) * Math.min(0.42, filter.width / columns);
          const y = (row - (rows - 1) / 2) * Math.min(0.72, filter.height / rows);
          const hole = makeMesh(new THREE.CircleGeometry(0.13, 12), holeMaterial, new THREE.Vector3(x, y, 0.39));
          const rim = makeMesh(new THREE.TorusGeometry(0.14, 0.025, 5, 16), ringMaterial, new THREE.Vector3(x, y, 0.42));
          group.add(hole, rim);
        }
      }
      group.userData.casing = casing;
      this.porousFilterMeshes.set(filter.id, group);
      this.levelRoot.add(group);
    }
    for (const anchor of level.ropeAnchors ?? []) {
      const group = new THREE.Group();
      group.position.set(anchor.x, anchor.y, 0.24);
      const metal = new THREE.MeshStandardMaterial({ color: '#7895a3', emissive: '#34576e', emissiveIntensity: 0.55, metalness: 0.64, roughness: 0.32 });
      const ring = makeMesh(new THREE.TorusGeometry(0.34, 0.07, 8, 24), metal, new THREE.Vector3(0, 0, 0));
      const core = makeMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#b3f3c5' }), new THREE.Vector3(0, 0, 0.06));
      const hook = makeMesh(new THREE.TorusGeometry(0.19, 0.035, 6, 18, Math.PI * 1.45), metal, new THREE.Vector3(0, -0.25, 0));
      hook.rotation.z = Math.PI * 0.78;
      group.add(ring, hook, core);
      group.userData.ring = ring;
      this.ropeAnchorMeshes.set(anchor.id, group);
      this.levelRoot.add(group);
    }
    for (const zone of level.gravityZones ?? []) {
      const reverse = zone.gravityScale < 0;
      const accent = reverse ? '#fface7' : '#a5a8ff';
      const group = new THREE.Group();
      group.position.set(zone.x, zone.y, -0.15);
      const field = makeMesh(new THREE.BoxGeometry(zone.width, zone.height, 0.035), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.075, depthWrite: false }), new THREE.Vector3(0, 0, 0));
      const halfX = zone.width / 2;
      const halfY = zone.height / 2;
      const outline = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-halfX, -halfY, 0.06), new THREE.Vector3(halfX, -halfY, 0.06),
        new THREE.Vector3(halfX, -halfY, 0.06), new THREE.Vector3(halfX, halfY, 0.06),
        new THREE.Vector3(halfX, halfY, 0.06), new THREE.Vector3(-halfX, halfY, 0.06),
        new THREE.Vector3(-halfX, halfY, 0.06), new THREE.Vector3(-halfX, -halfY, 0.06),
      ]), new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.5 }));
      const swirl = makeMesh(new THREE.TorusGeometry(0.48, 0.035, 6, 36), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.68 }), new THREE.Vector3(0, 0, 0.08));
      swirl.scale.set(1.7, 0.54, 1);
      const arrow = new THREE.Group();
      arrow.position.z = 0.1;
      if (!reverse) arrow.rotation.z = Math.PI;
      arrow.add(
        makeMesh(new THREE.BoxGeometry(0.08, 0.52, 0.035), new THREE.MeshBasicMaterial({ color: accent }), new THREE.Vector3(0, 0.03, 0)),
        makeMesh(new THREE.ConeGeometry(0.22, 0.33, 3), new THREE.MeshBasicMaterial({ color: accent }), new THREE.Vector3(0, 0.34, 0)),
      );
      group.add(field, outline, swirl, arrow);
      this.levelRoot.add(group);
    }

    for (const platform of level.platforms) {
      const material = platform.material === 'root' ? texturedRoot : platform.material === 'moss' ? texturedMoss : glow;
      const roof = platform.passage !== undefined;
      const facadeType = terrainFacade(family, level.biome, platform.material);
      if (platform.passage === 'liquid-tube') {
        const clearance = .42;
        const roofHeight = Math.max(.22, platform.height - clearance);
        const top = platform.y + platform.height / 2;
        const lintel: Rect = { x: platform.x, y: top - roofHeight / 2, width: platform.width, height: roofHeight };
        this.levelRoot.add(makeMesh(terrainProfile(lintel, family, true), material, new THREE.Vector3(lintel.x, lintel.y, .08)));
        this.levelRoot.add(detailSurface(lintel, family, mossMaterial.color, level.seed + Math.round(platform.x * 71)));
        const lowerRib = new THREE.CatmullRomCurve3([
          new THREE.Vector3(platform.x - platform.width / 2, clearance, .46),
          new THREE.Vector3(platform.x - platform.width * .27, clearance + .055, .54),
          new THREE.Vector3(platform.x, clearance - .025, .48),
          new THREE.Vector3(platform.x + platform.width * .28, clearance + .04, .53),
          new THREE.Vector3(platform.x + platform.width / 2, clearance, .46),
        ]);
        this.levelRoot.add(new THREE.Mesh(new THREE.TubeGeometry(lowerRib, Math.max(16, Math.floor(platform.width * 5)), .075, 8, false), texturedRoot));
        continue;
      }
      const facade = (roof || (platform.height > .48 && platform.width / platform.height < 4.2)) && !platform.grippable
        ? this.facadeTexture(facadeType) : undefined;
      if (facade) {
        const artHeight = platform.height / (1 - facadeCanopy[facadeType]);
        const face = makeMesh(new THREE.PlaneGeometry(platform.width * 1.12, artHeight), new THREE.MeshBasicMaterial({
          map: facade, alphaTest: .32, color: '#eaf0dc', side: THREE.DoubleSide, fog: true,
        }), new THREE.Vector3(platform.x, platform.y + (roof ? -1 : 1) * ((artHeight - platform.height) / 2 - .019), roof ? .36 : .58));
        face.scale.x = Math.floor(platform.x) % 2 === 0 ? -1 : 1;
        if (roof) face.scale.y = -1;
        this.levelRoot.add(face);
      } else {
        const mesh = makeMesh(terrainProfile(platform, family, roof), material, new THREE.Vector3(platform.x, platform.y, 0));
        terrainUV(mesh.geometry);
        this.levelRoot.add(mesh);
        this.levelRoot.add(detailSurface(platform, family, mossMaterial.color, level.seed + Math.round(platform.x * 70)));
      }
      const crown = { ...platform, width: platform.width * .94, height: .11 };
      const topper = makeMesh(terrainProfile(crown, family, false), platform.material === 'living' ? glow : texturedMoss, new THREE.Vector3(platform.x, platform.y + platform.height / 2 - 0.055, .018));
      terrainUV(topper.geometry);
      this.levelRoot.add(topper);
      if (isCompactPassage(platform)) {
        const throat = pocketThroat(platform);
        for (const side of [-1, 1]) {
          const flank = makeMesh(terrainProfile(throat, 'facets', false), texturedMoss,
            new THREE.Vector3(throat.x + side * .12, throat.y, side * (POCKET_DEPTH / 2 + .13)),
            new THREE.Vector3(.88, 1, .33));
          terrainUV(flank.geometry);
          this.levelRoot.add(flank);
        }
        const marker = makeMesh(new THREE.TorusGeometry(.16, .021, 6, 22),
          new THREE.MeshBasicMaterial({ color: '#def6a6' }), new THREE.Vector3(throat.x, throat.y + .02, .08));
        this.levelRoot.add(marker);
      } else if (platform.passage === 'flat-slot') {
        const mark = new THREE.MeshBasicMaterial({ color: '#aed6da' });
        this.levelRoot.add(makeMesh(new RoundedBoxGeometry(Math.min(.52, platform.width * .4), .043, .037, 2, .013), mark,
          new THREE.Vector3(platform.x, platform.y - platform.height / 2 + .055, .47)));
      }
      if (platform.grippable) {
        const gripMaterial = new THREE.MeshBasicMaterial({ color: glacier ? '#c4f0ff' : '#b6f779' });
        for (let index = 0; index < 3; index += 1) {
          const x = platform.x + (index - 1) * Math.min(0.28, platform.width / 4);
          const mark = makeMesh(new THREE.BoxGeometry(0.075, Math.min(0.6, platform.height * 0.4), 0.035), gripMaterial, new THREE.Vector3(x, platform.y, 0.52));
          this.levelRoot.add(mark);
        }
      }
      if (platform.elastic) {
        const reboundMaterial = new THREE.MeshStandardMaterial({ color: '#a5d89a', emissive: '#49885c', emissiveIntensity: .22, roughness: .68 });
        const points: THREE.Vector3[] = [];
        const span = platform.width * .82;
        for (let index = 0; index <= 14; index += 1) {
          const ratio = index / 14;
          points.push(new THREE.Vector3(platform.x - span / 2 + ratio * span,
            platform.y + platform.height / 2 + .045 + Math.sin(ratio * Math.PI * 4) * .055, .55));
        }
        this.levelRoot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 28, .045, 7, false), reboundMaterial));
      }
      if (forestSurface && !facade) {
        for (let index = 0; index < Math.min(12, Math.ceil(platform.width * 4)); index += 1) {
          const frond = makeMesh(new THREE.SphereGeometry(.1, 7, 5), mossMaterial, new THREE.Vector3(
            platform.x - platform.width / 2 + random() * platform.width, platform.y + platform.height / 2, .42 + random() * .09,
          ));
          frond.scale.set(.24 + random() * .18, .9 + random() * .68, .2);
          frond.rotation.z = (random() - .5) * 1.6;
          this.levelRoot.add(frond);
        }
      }
    }

    for (const ramp of level.ramps ?? []) {
      const shape = new THREE.Shape();
      shape.moveTo(-ramp.width / 2, -ramp.height / 2);
      shape.lineTo(ramp.width / 2, -ramp.height / 2);
      if (ramp.direction === 'up-right') shape.lineTo(ramp.width / 2, ramp.height / 2);
      else shape.lineTo(-ramp.width / 2, ramp.height / 2);
      shape.closePath();
      const material = ramp.material === 'root' ? texturedRoot : ramp.material === 'moss' ? texturedMoss : glow;
      const mesh = makeMesh(new THREE.ShapeGeometry(shape), material, new THREE.Vector3(ramp.x, ramp.y, 0));
      terrainUV(mesh.geometry);
      this.levelRoot.add(mesh);
      const startX = ramp.x - ramp.width / 2;
      const endX = ramp.x + ramp.width / 2;
      const startY = ramp.y + (ramp.direction === 'down-right' ? ramp.height / 2 : -ramp.height / 2);
      const endY = ramp.y + (ramp.direction === 'up-right' ? ramp.height / 2 : -ramp.height / 2);
      const angle = Math.atan2(endY - startY, endX - startX);
      const length = Math.hypot(ramp.width, ramp.height);
      const trail = makeMesh(new THREE.BoxGeometry(length, 0.07, 0.04), glow, new THREE.Vector3((startX + endX) / 2, (startY + endY) / 2 + 0.035, 0.5));
      trail.rotation.z = angle;
      this.levelRoot.add(trail);
    }

    for (const moving of level.movingPlatforms) {
      const sandFront = moving.id === 'advancing-sand-front';
      const platform = boxFor(moving, new THREE.MeshStandardMaterial({ color: sandFront ? '#d98b52' : '#86c698', emissive: sandFront ? '#a04439' : '#267c58', emissiveIntensity: 0.8, roughness: 0.37 }), 0.1);
      platform.userData.platformId = moving.id;
      this.movingMeshes.set(moving.id, platform);
      this.levelRoot.add(platform);
      const rune = makeMesh(new THREE.TorusGeometry(0.16, 0.025, 8, 22), new THREE.MeshBasicMaterial({ color: sandFront ? '#ffd485' : '#b4ffd8' }), new THREE.Vector3(moving.x, moving.y + moving.height / 2 + 0.12, 0.62));
      this.movingMeshes.set(`${moving.id}:rune`, rune);
      this.levelRoot.add(rune);
    }

    for (const gate of level.timedGates) {
      const gateMesh = makeMesh(terrainProfile(gate, family, false), new THREE.MeshPhysicalMaterial({
        color: '#729a66', map: texturedRoot.map, emissive: '#65dd9d', emissiveIntensity: .35, roughness: .31,
      }), new THREE.Vector3(gate.x, gate.y, .25));
      gateMesh.userData.closedY = gate.y;
      gateMesh.userData.span = gate.height;
      terrainUV(gateMesh.geometry);
      this.gateMeshes.set(gate.id, gateMesh);
      this.levelRoot.add(gateMesh);
      for (let y = gate.y - gate.height / 2 + 0.25; y < gate.y + gate.height / 2; y += 0.6) {
        const mark = makeMesh(new THREE.OctahedronGeometry(.105), new THREE.MeshBasicMaterial({ color: '#d6fff3' }), new THREE.Vector3(0, y - gate.y, .51));
        gateMesh.add(mark);
      }
    }

    for (const current of level.currents ?? []) {
      const windMaterial = new THREE.MeshBasicMaterial({ color: '#b4e8d6', transparent: true, opacity: .24, depthWrite: false });
      for (let strand = 0; strand < 4; strand += 1) {
        const y = current.y - current.height * .34 + strand * current.height * .22;
        const start = current.x - current.width * .42 + strand * .13;
        const direction = Math.sign(current.forceX || 1);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(start, y, .47), new THREE.Vector3(start + direction * .55, y + current.forceY * .08, .49),
          new THREE.Vector3(start + direction * 1.1, y - current.forceY * .07, .45), new THREE.Vector3(start + direction * 1.6, y + current.forceY * .04, .47),
        ]);
        this.levelRoot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, .012 + strand * .002, 5, false), windMaterial));
      }
    }

    for (const hazard of level.hazards ?? []) {
      const color = hazard.kind === 'heat' ? '#ff763f' : hazard.kind === 'water' ? '#37bde0' : hazard.kind === 'corrosive' ? '#c5e346' : glacier ? '#b8efff' : '#fa525e';
      const hazardMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.48 });
      const danger = makeMesh(terrainProfile(hazard, hazard.kind === 'water' ? 'membrane' : 'facets', false),
        hazardMaterial, new THREE.Vector3(hazard.x, hazard.y, .24));
      this.levelRoot.add(danger);
    }

    this.addAtmosphere(level.worldWidth, random);
    const arch = new THREE.Group();
    arch.position.set(level.goal.x, 0, .66);
    this.rootGateTexture.colorSpace = THREE.SRGBColorSpace;
    const forestGate = ['bio-forest', 'spore-cavern', 'emerald-marsh', 'vertical-jungle', 'organic-interior'].includes(level.biome);
    if (forestGate) {
      const gate = makeMesh(new THREE.PlaneGeometry(3.55, 4.68), new THREE.MeshBasicMaterial({
        map: this.rootGateTexture, transparent: true, alphaTest: .035, depthWrite: false, side: THREE.DoubleSide,
      }), new THREE.Vector3(0, 2.34, 0));
      arch.add(gate);
    } else {
      const wood = family === 'facets' ? new THREE.MeshStandardMaterial({ map: this.fracturedStoneTexture, color: '#a9c0bc', roughness: .94 }) : texturedRoot;
      const left = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.45, .05, 0), new THREE.Vector3(-1.15, .72, .05), new THREE.Vector3(-.95, 1.42, -.04),
        new THREE.Vector3(-.83, 2.13, .05), new THREE.Vector3(-.45, 2.72, -.03), new THREE.Vector3(0, 2.92, 0),
      ]);
      const right = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, .05, .03), new THREE.Vector3(1.04, .68, -.05), new THREE.Vector3(.94, 1.32, .06),
        new THREE.Vector3(.78, 2.02, -.03), new THREE.Vector3(.39, 2.64, .05), new THREE.Vector3(0, 2.92, 0),
      ]);
      arch.add(new THREE.Mesh(new THREE.TubeGeometry(left, 28, .27, 9, false), wood));
      arch.add(new THREE.Mesh(new THREE.TubeGeometry(right, 28, .24, 9, false), wood));
    }
    this.portal = arch;
    this.levelRoot.add(arch);
    this.actor.position.set(level.spawn.x, level.spawn.y, 0.95);
    this.cameraX = level.spawn.x;
    this.cameraY = 2.2;
  }

  clearStage(): void {
    this.clearLevel();
    this.creature.reset();
    this.level = null;
    this.backdrop?.removeAttribute('data-biome');
  }

  render(snapshot: PlayerSnapshot | null, form: FormId, dt: number, target: FormId | null = null, progress = 1): void {
    if (!this.level) return;
    this.time += dt;
    if (this.atmosphere) this.atmosphere.material.uniforms['uTime']!.value = this.reducedMotion ? 0 : this.time;
    if (snapshot && this.level) {
      if (this.environmentalFront && snapshot.environmentalFrontX !== null) {
        this.environmentalFront.position.x = snapshot.environmentalFrontX;
        this.environmentalFront.children.forEach((child, index) => {
          if (index > 0 && !this.reducedMotion) child.rotation.z = this.time * (index % 2 ? 0.3 : -0.2);
        });
      }
      this.actor.position.x = snapshot.x;
      this.actor.position.y = snapshot.y;
      const horizontalStretch = Math.min(0.1, Math.abs(snapshot.vx) * 0.014);
      const charge = snapshot.springCharge;
      const pulse = this.reducedMotion ? 0 : Math.sin(this.time * 9) * 0.028;
      const formSpec = FORMS[form];
      if (this.actorMaterial.map !== this.actorTextures[form]) {
        this.actorMaterial.map = this.actorTextures[form];
        this.actorMaterial.needsUpdate = true;
      }
      this.actor.scale.set(formSpec.visualScaleX, formSpec.visualScaleY, 1);
      this.actor.rotation.z = form === 'ball' && !this.reducedMotion ? -snapshot.x / 0.4 : 0;
      if (Math.abs(snapshot.vx) > .25) this.facing = Math.sign(snapshot.vx);
      this.splitAura.visible = form === 'split';
      const focusRing = this.splitAura.children[0];
      if (focusRing instanceof THREE.Mesh) {
        (focusRing.material as THREE.MeshBasicMaterial).color.set('#fff0be');
        focusRing.scale.setScalar(1.14);
      }
      const inactiveBodies = snapshot.splitBodies.filter((body) => !body.focused);
      this.splitActors.forEach((copy, index) => {
        const body = inactiveBodies[index];
        copy.visible = form === 'split' && body !== undefined;
        if (body) {
          copy.position.set(body.x, body.y, 0.02 + index * 0.005);
          copy.scale.set(formSpec.visualScaleX, formSpec.visualScaleY, 1);
          copy.rotation.z = 0;
          const aura = copy.getObjectByName('split-aura');
          if (aura) {
            aura.visible = true;
            const ring = aura.children[0];
            if (ring instanceof THREE.Mesh) {
              (ring.material as THREE.MeshBasicMaterial).color.set('#b18ae8');
              ring.scale.setScalar(0.92);
            }
          }
        }
      });
      this.iceShell.visible = form === 'ice';
      this.iceShell.rotation.y = this.reducedMotion ? 0 : this.time * 0.7;
      this.fireShell.visible = form === 'fire';
      this.fireShell.rotation.y = this.reducedMotion ? 0 : -this.time * 1.1;
      this.actorBody.visible = form !== 'gas';
      this.armLeft.visible = form !== 'gas'; this.armRight.visible = form !== 'gas';
      this.legLeft.visible = form !== 'gas'; this.legRight.visible = form !== 'gas';
      this.gasCloud.visible = form === 'gas';
      this.gasCloud.rotation.z = this.reducedMotion ? 0 : Math.sin(this.time * 1.7) * 0.08;
      this.gasCloud.scale.setScalar(1 + (this.reducedMotion ? 0 : Math.sin(this.time * 2.4) * 0.035));
      this.gliderWings.visible = form === 'glider';
      this.gliderWings.rotation.z = this.reducedMotion ? 0 : Math.sin(this.time * 5) * 0.045;
      this.parachuteCanopy.visible = form === 'parachute';
      this.parachuteCanopy.rotation.z = this.reducedMotion ? 0 : Math.sin(this.time * 2.2) * 0.035;
      this.magnetPoles.visible = form === 'magnet';
      this.sparkAura.visible = form === 'spark';
      this.sparkAura.rotation.y = this.reducedMotion ? 0 : this.time * 1.5;
      this.sparkAura.rotation.z = this.reducedMotion ? 0 : Math.sin(this.time * 5) * 0.12;
      const squishX = formSpec.visualScaleX * (1 + horizontalStretch + charge * 0.05);
      const squishY = formSpec.visualScaleY * (1 - horizontalStretch * 0.55 - charge * 0.17 + pulse);
      this.actorBody.scale.set(0.42 * squishX, 0.48 * squishY, 0.31 * squishX);
      this.coil.visible = form === 'spring';
      this.coil.scale.setScalar(0.75 + charge * 0.4);
      const gait = this.reducedMotion ? 0 : Math.sin(this.time * 11) * Math.min(0.18, Math.abs(snapshot.vx) * 0.04);
      this.armLeft.rotation.z = -0.55 + gait;
      this.armRight.rotation.z = 0.55 - gait;
      this.legLeft.rotation.z = 0.15 - gait * 1.5;
      this.legRight.rotation.z = -0.15 + gait * 1.5;
      const illustrated = this.creature.draw(snapshot, form, dt, target, progress, this.reducedMotion);
      for (const part of [this.eyeLeft, this.eyeRight, this.pupilLeft, this.pupilRight]) part.visible = !illustrated;
      if (illustrated) {
        for (const part of [this.actorBody, this.armLeft, this.armRight, this.legLeft, this.legRight, this.coil, this.iceShell,
          this.fireShell, this.gasCloud, this.gliderWings, ...this.splitActors]) part.visible = false;
      }
      const openCanopy = form === 'parachute' && !snapshot.grounded;
      const canopy = THREE.MathUtils.damp(this.parachuteCanopy.scale.x, openCanopy ? 1 : .3, 19, dt);
      this.parachuteCanopy.visible = openCanopy || (form === 'parachute' && canopy > .4);
      this.parachuteCanopy.scale.set(canopy, canopy, 1);
      this.parachuteCanopy.rotation.z = this.reducedMotion ? 0 : -.15 * snapshot.vx / 3 + Math.sin(this.time * 6) * .048;
      this.magnetPoles.scale.x = snapshot.magneticPolarity;
      for (const position of snapshot.movingPlatformPositions) {
        const platform = this.movingMeshes.get(position.id);
        const rune = this.movingMeshes.get(`${position.id}:rune`);
        if (platform) platform.position.set(position.x, position.y, 0.1);
        if (rune) rune.position.set(position.x, position.y + (this.level.movingPlatforms.find((item) => item.id === position.id)?.height ?? 0.3) / 2 + 0.12, 0.62);
      }
      for (const [id, mesh] of this.frozenSurfaceMeshes) {
        const frozen = snapshot.frozenSurfaces[id] ?? false;
        mesh.visible = frozen;
        if (frozen && !this.previousFrozen.get(id)) {
          const surface = this.level.wetSurfaces?.find((item) => item.id === id);
          if (surface) {
            const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(snapshot.x, snapshot.y, 1.3), new THREE.Vector3(surface.x, surface.y, 1.3),
            ]), new THREE.LineBasicMaterial({ color: '#c8f6ff', transparent: true, opacity: .92 }));
            const ring = makeMesh(new THREE.TorusGeometry(.18, .035, 7, 24), new THREE.MeshBasicMaterial({ color: '#d6fbff', transparent: true, opacity: .94 }),
              new THREE.Vector3(surface.x, surface.y, 1.28));
            this.levelRoot.add(line, ring);
            this.freezeRays.set(id, { line, ring, age: 0 });
          }
        }
        this.previousFrozen.set(id, frozen);
      }
      for (const [id, effect] of this.freezeRays) {
        effect.age += dt;
        (effect.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, 1 - effect.age / .34);
        (effect.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - effect.age / .44);
        effect.ring.scale.setScalar(.5 + effect.age * 2.8);
        if (effect.age >= .44) {
          this.levelRoot.remove(effect.line, effect.ring);
          effect.line.geometry.dispose();
          (effect.line.material as THREE.Material).dispose();
          effect.ring.geometry.dispose();
          (effect.ring.material as THREE.Material).dispose();
          this.freezeRays.delete(id);
        }
      }
      for (const [id, mesh] of this.meltableIceMeshes) {
        const melted = snapshot.meltedIceBlocks[id] ?? false;
        const material = mesh.material as THREE.MeshStandardMaterial;
        if (!melted) {
          mesh.visible = true;
          mesh.scale.set(1, 1, 1);
          mesh.rotation.z = 0;
          mesh.userData.meltAge = 0;
          material.opacity = .94;
          this.previousMelted.set(id, false);
          continue;
        }
        const age = Number(mesh.userData.meltAge ?? (this.previousMelted.get(id) ? 0 : dt)) + dt;
        mesh.userData.meltAge = age;
        this.previousMelted.set(id, true);
        mesh.visible = age < .48;
        mesh.rotation.z = Math.sin(age * 12) * age * .5;
        mesh.scale.setScalar(Math.max(.01, 1 - age * 2.1));
        material.color.set('#ffbe69');
        material.opacity = Math.max(0, .94 * (1 - age / .48));
      }
      for (const [id, mesh] of this.thermalSensorMeshes) {
        const active = snapshot.thermalSensors[id] ?? false;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.color.set(active ? '#ffe7a0' : '#ff8b46');
        material.emissive.set(active ? '#ffc95a' : '#d43819');
      }
      for (const [id, mesh] of this.thermalGateMeshes) mesh.visible = !(snapshot.thermalGatesOpen[id] ?? false);
      for (const [id, group] of this.magneticObjectMeshes) {
        const halo = group.userData.halo as THREE.Mesh | undefined;
        if (halo) halo.visible = snapshot.magneticObjectsActive[id] ?? false;
      }
      for (const [id, group] of this.circuitNodeMeshes) {
        const core = group.userData.core as THREE.Mesh | undefined;
        const visited = snapshot.circuitNodesReached.includes(id);
        if (core) (core.material as THREE.MeshStandardMaterial).emissiveIntensity = visited ? 1.3 : 0.55;
      }
      for (const [id, mesh] of this.circuitGateMeshes) mesh.visible = !(snapshot.circuitGatesOpen[id] ?? false);
      for (const position of snapshot.pushableBlockPositions) {
        const mesh = this.pushableBlockMeshes.get(position.id);
        if (mesh) mesh.position.set(position.x, position.y, 0.14);
      }
      for (const [id, mesh] of this.giantPlateMeshes) {
        const pressed = snapshot.giantPressurePlates[id] ?? false;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.emissiveIntensity = pressed ? 1.1 : 0.46;
      }
      for (const [id, mesh] of this.giantGateMeshes) mesh.visible = !(snapshot.giantGatesOpen[id] ?? false);
      for (const [id, mesh] of this.splitPlateMeshes) {
        const active = snapshot.splitPressurePlates[id] ?? false;
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.emissiveIntensity = active ? 1.45 : 0.42;
        material.color.set(active ? '#e0c6ff' : '#a99bdf');
      }
      for (const [id, mesh] of this.splitGateMeshes) mesh.visible = !(snapshot.splitGatesOpen[id] ?? false);
      for (const [id, mesh] of this.crackedFloorMeshes) {
        const broken = snapshot.crackedFloorsBroken[id] ?? false;
        if (!broken) {
          mesh.visible = true;
          mesh.position.y = Number(mesh.userData.baseY);
          this.clearRockBreak(id);
          continue;
        }
        mesh.visible = false;
        this.animateRockBreak(id, mesh, dt);
      }
      for (const [id, group] of this.porousFilterMeshes) {
        const casing = group.userData.casing as THREE.Mesh | undefined;
        if (!casing) continue;
        const activated = snapshot.porousFiltersPassed[id] ?? false;
        (casing.material as THREE.MeshStandardMaterial).color.set(activated ? '#88b98e' : '#526b5d');
        (casing.material as THREE.MeshStandardMaterial).emissiveIntensity = activated ? 0.92 : 0.42;
      }
      for (const [id, group] of this.ropeAnchorMeshes) {
        const ring = group.userData.ring as THREE.Mesh | undefined;
        if (!ring) continue;
        const material = ring.material as THREE.MeshStandardMaterial;
        const active = snapshot.ropeAnchorId === id;
        material.color.set(active ? '#d3ffab' : '#7895a3');
        material.emissive.set(active ? '#8dfca5' : '#34576e');
        material.emissiveIntensity = active ? 1.6 : 0.55;
      }
      const ropeAnchor = snapshot.ropeAnchorId
        ? this.level.ropeAnchors?.find((anchor) => anchor.id === snapshot.ropeAnchorId)
        : undefined;
      this.ropeLine.visible = ropeAnchor !== undefined;
      if (ropeAnchor) {
        const positions = this.ropeLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        const distance = Math.hypot(ropeAnchor.x - snapshot.x, ropeAnchor.y - snapshot.y);
        const slack = Math.min(.55, Math.max(0, (snapshot.ropeLength ?? distance) - distance));
        for (let i = 0; i < positions.count; i++) {
          const t = i / (positions.count - 1);
          positions.setXYZ(i, THREE.MathUtils.lerp(snapshot.x, ropeAnchor.x, t),
            THREE.MathUtils.lerp(snapshot.y, ropeAnchor.y, t) - Math.sin(t * Math.PI) * slack, 1.12);
        }
        positions.needsUpdate = true;
        this.ropeLine.geometry.computeBoundingSphere();
      }
      for (const [id, mesh] of this.gateMeshes) {
        const open = snapshot.gateOpen[id] ?? false;
        const closing = snapshot.gateClosing[id] ?? false;
        const material = mesh.material as THREE.MeshPhysicalMaterial;
        const targetY = mesh.userData.closedY + (open ? mesh.userData.span + .1 : 0);
        mesh.position.y = this.reducedMotion || !open ? targetY : THREE.MathUtils.damp(mesh.position.y, targetY, 38, dt);
        material.emissive.set(closing ? '#e8a74d' : open ? '#73caa5' : '#455f36');
        material.emissiveIntensity = closing ? .83 : .27;
      }
      const lookAhead = this.reducedMotion ? 3.65 : 3.65 + THREE.MathUtils.clamp(snapshot.vx * .19, -1.8, 1.8);
      const targetX = Math.max(0, Math.min(this.level.worldWidth, snapshot.x + lookAhead));
      this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 5.5);
      const targetY = Math.max(2.2, snapshot.y + 0.45);
      this.cameraY += (targetY - this.cameraY) * Math.min(1, dt * 3.2);
      if (this.backdrop) {
        const parallax = this.reducedMotion ? 0 : Math.min(1, this.cameraX / this.level.worldWidth) * -5;
        this.backdrop.style.setProperty('--landscape-x', `${parallax.toFixed(2)}%`);
      }
    } else {
      this.creature.reset();
      for (const part of [this.eyeLeft, this.eyeRight, this.pupilLeft, this.pupilRight]) part.visible = true;
      if (this.actorMaterial.map !== this.actorTextures.normal) {
        this.actorMaterial.map = this.actorTextures.normal;
        this.actorMaterial.needsUpdate = true;
      }
      this.actor.position.y = 0.58 + (this.reducedMotion ? 0 : Math.sin(this.time * 1.7) * 0.12);
      this.actor.position.x = 1.0;
      this.actor.scale.set(1, 1, 1);
      this.actor.rotation.z = 0;
      this.splitAura.visible = false;
      for (const copy of this.splitActors) copy.visible = false;
      this.actorBody.scale.set(0.42, 0.48 + (this.reducedMotion ? 0 : Math.sin(this.time * 2.1) * 0.035), 0.31);
      this.iceShell.visible = false;
      this.fireShell.visible = false;
      this.actorBody.visible = true;
      this.armLeft.visible = true; this.armRight.visible = true;
      this.legLeft.visible = true; this.legRight.visible = true;
      this.gliderWings.visible = false;
      this.magnetPoles.visible = false;
      this.sparkAura.visible = false;
      this.gasCloud.visible = false;
      this.ropeLine.visible = false;
      for (const mesh of this.frozenSurfaceMeshes.values()) mesh.visible = false;
      for (const mesh of this.meltableIceMeshes.values()) mesh.visible = false;
      for (const mesh of this.thermalSensorMeshes.values()) mesh.visible = false;
      for (const mesh of this.thermalGateMeshes.values()) mesh.visible = false;
      this.coil.visible = true;
      this.parachuteCanopy.visible = false;
      this.cameraX = 0;
      this.cameraY = 2.2;
    }
    this.camera.position.set(this.cameraX + 0.1, this.cameraY, 22);
    this.camera.lookAt(this.cameraX + 0.1, this.cameraY, 0);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.clearLevel();
    this.creature.dispose();
    for (const texture of this.facadeMaps.values()) texture.dispose();
    for (const map of Object.values(this.terrain)) map.dispose();
    this.renderer.dispose();
    this.iceShell.geometry.dispose();
    (this.iceShell.material as THREE.Material).dispose();
    this.fireShell.geometry.dispose();
    (this.fireShell.material as THREE.Material).dispose();
    const wing = this.gliderWings.children[0];
    if (wing instanceof THREE.Mesh) {
      wing.geometry.dispose();
      (wing.material as THREE.Material).dispose();
    }
    this.magnetPoles.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) material.dispose();
    });
    this.sparkAura.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      (object.material as THREE.Material).dispose();
    });
    this.gasCloud.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      (object.material as THREE.Material).dispose();
    });
    this.parachuteCanopy.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) material.dispose();
    });
    this.splitAura.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) material.dispose();
    });
    for (const copy of this.splitActors) {
      const aura = copy.getObjectByName('split-aura');
      const ring = aura?.children[0];
      if (ring instanceof THREE.Mesh) (ring.material as THREE.Material).dispose();
    }
    this.ropeLine.geometry.dispose();
    (this.ropeLine.material as THREE.Material).dispose();
    for (const texture of Object.values(this.actorTextures)) texture.dispose();
  }

  private facadeTexture(facade: Facade): THREE.Texture | undefined {
    const cached = this.facadeMaps.get(facade);
    if (cached) return cached;
    const url = facadeUrls[`../art/terrain/${facade}.webp`];
    if (!url) return undefined;
    const texture = new THREE.TextureLoader().load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.facadeMaps.set(facade, texture);
    return texture;
  }

  private addAtmosphere(width: number, random: () => number): void {
    const positions = new Float32Array(Math.min(320, Math.ceil(width * 4 + 70)) * 3);
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = random() * (width + 16) - 8;
      positions[i + 1] = random() * 8 - .05;
      positions[i + 2] = -2.8 + random() * 2.15;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#d7f5ac') } },
      vertexShader: `
        uniform float uTime;
        varying float vGlow;
        void main() {
          float phase = position.x * 1.7 + position.y * 2.8;
          vec3 p = position + vec3(sin(uTime * .36 + phase) * .28, sin(uTime * .47 + phase) * .22, 0.);
          vGlow = .22 + .64 * (.5 + .5 * sin(uTime * .65 + phase));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          gl_PointSize = 2. + vGlow * 5.;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vGlow;
        void main() {
          float d = length(gl_PointCoord - .5) * 2.;
          float light = (1. - smoothstep(.06, 1., d)) * (.22 + vGlow * .56);
          gl_FragColor = vec4(uColor, light);
        }
      `,
    });
    this.atmosphere = new THREE.Points(geometry, material);
    this.levelRoot.add(this.atmosphere);
  }

  private animateRockBreak(id: string, source: THREE.Mesh, dt: number): void {
    let breakup = this.crackedFloorBreaks.get(id);
    if (!breakup) {
      const floor = this.level?.crackedFloors?.find((item) => item.id === id);
      if (!floor) return;
      const random = seeded((this.level?.seed ?? 1) + Math.round(floor.x * 811) + floor.id.length * 73);
      const fragments: RockFragment[] = [];
      const fragmentGeometry = new THREE.IcosahedronGeometry(.2, 0);
      const positions = fragmentGeometry.getAttribute('position');
      for (let index = 0; index < positions.count; index += 1) {
        const scale = .74 + random() * .6;
        positions.setXYZ(index, positions.getX(index) * scale, positions.getY(index) * (0.72 + random() * .72), positions.getZ(index) * scale);
      }
      fragmentGeometry.computeVertexNormals();
      for (let index = 0; index < 18; index += 1) {
        const material = new THREE.MeshStandardMaterial({
          map: this.fracturedStoneTexture, color: index % 4 === 0 ? '#b6aa94' : index % 3 === 0 ? '#77756e' : '#938c7e',
          roughness: .98, transparent: true,
        });
        const mesh = new THREE.Mesh(fragmentGeometry.clone(), material);
        mesh.position.set(floor.x + (random() - .5) * floor.width * .82, floor.y + (random() - .5) * floor.height * .86, .6 + random() * .32);
        mesh.scale.set(.36 + random() * .58, .42 + random() * .75, .45 + random() * .52);
        mesh.rotation.set(random() * .8, random() * .8, random() * Math.PI);
        mesh.renderOrder = 5;
        this.levelRoot.add(mesh);
        fragments.push({
          mesh,
          velocity: new THREE.Vector3((random() - .5) * 5.2, 1.8 + random() * 4.1, (random() - .5) * 2.1),
          spin: new THREE.Vector3((random() - .5) * 7, (random() - .5) * 8, (random() - .5) * 7),
        });
      }
      breakup = { elapsed: 0, fragments };
      this.crackedFloorBreaks.set(id, breakup);
    }
    breakup.elapsed += dt;
    const fade = THREE.MathUtils.clamp(1 - Math.max(0, breakup.elapsed - .48) / .72, 0, 1);
    for (const fragment of breakup.fragments) {
      fragment.velocity.y -= 10.8 * dt;
      fragment.mesh.position.addScaledVector(fragment.velocity, dt);
      fragment.mesh.rotation.x += fragment.spin.x * dt;
      fragment.mesh.rotation.y += fragment.spin.y * dt;
      fragment.mesh.rotation.z += fragment.spin.z * dt;
      fragment.mesh.material.opacity = fade;
      fragment.mesh.scale.multiplyScalar(1 - dt * .12);
    }
    if (breakup.elapsed >= 1.22) this.clearRockBreak(id);
    void source;
  }

  private clearRockBreak(id: string): void {
    const breakup = this.crackedFloorBreaks.get(id);
    if (!breakup) return;
    for (const fragment of breakup.fragments) {
      this.levelRoot.remove(fragment.mesh);
      fragment.mesh.geometry.dispose();
      fragment.mesh.material.dispose();
    }
    this.crackedFloorBreaks.delete(id);
  }

  private clearLevel(): void {
    this.atmosphere = null;
    for (const child of [...this.levelRoot.children]) {
      this.levelRoot.remove(child);
      child.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material.dispose();
      });
    }
    this.movingMeshes.clear();
    this.frozenSurfaceMeshes.clear();
    this.meltableIceMeshes.clear();
    this.thermalSensorMeshes.clear();
    this.thermalGateMeshes.clear();
    this.magneticObjectMeshes.clear();
    this.circuitNodeMeshes.clear();
    this.circuitGateMeshes.clear();
    this.pushableBlockMeshes.clear();
    this.giantPlateMeshes.clear();
    this.giantGateMeshes.clear();
    this.splitPlateMeshes.clear();
    this.splitGateMeshes.clear();
    this.crackedFloorMeshes.clear();
    for (const id of [...this.crackedFloorBreaks.keys()]) this.clearRockBreak(id);
    this.crackedFloorBreaks.clear();
    this.porousFilterMeshes.clear();
    this.ropeAnchorMeshes.clear();
    this.gateMeshes.clear();
    this.previousFrozen.clear();
    this.previousMelted.clear();
    this.freezeRays.clear();
    this.portal = null;
    this.environmentalFront = null;
  }

  private readonly onResize = (): void => {
    const aspect = window.innerWidth / window.innerHeight;
    const halfHeight = 4.25;
    this.camera.left = -aspect * halfHeight;
    this.camera.right = aspect * halfHeight;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.pixelRatioLimit));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
}
