import * as THREE from 'three';
import { PLAYER_RADIUS, type PlayerSnapshot } from '../simulation/levelSimulation';
import type { LevelDefinition, Rect } from '../levels/types';
import { FORMS } from '../forms/transformations';
import type { FormId } from '../levels/types';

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
  for (let i = 0; i < 64 * 64; i += 1) {
    const amount = 0.76 + random() * 0.24;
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
    new THREE.BoxGeometry(rect.width, rect.height, 0.9),
    material,
    new THREE.Vector3(rect.x, rect.y, z),
  );
}

export class SceneRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-9, 9, 5.1, -3.4, 0.1, 100);
  readonly actor = new THREE.Group();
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
  private readonly floorMaterial = new THREE.MeshStandardMaterial({ color: '#173c35', roughness: 0.95 });
  private readonly rootMaterial = new THREE.MeshStandardMaterial({ color: '#614735', roughness: 0.84 });
  private readonly mossMaterial = new THREE.MeshStandardMaterial({ color: '#2d6550', roughness: 0.78 });
  private readonly livingMaterial = new THREE.MeshStandardMaterial({ color: '#58885b', roughness: 0.62, emissive: '#21472d', emissiveIntensity: 0.5 });
  private readonly actorMaterial: THREE.MeshPhysicalMaterial;
  private readonly eyeMaterial = new THREE.MeshStandardMaterial({ color: '#efffeb', roughness: 0.18 });
  private readonly pupilMaterial = new THREE.MeshStandardMaterial({ color: '#15332a', roughness: 0.25 });
  private readonly actorTextures: Record<FormId, THREE.DataTexture> = {
    normal: speckleTexture(707, [52, 220, 112]),
    spring: speckleTexture(708, [247, 188, 77]),
    mini: speckleTexture(709, [112, 224, 159]),
    sheet: speckleTexture(710, [102, 205, 228]),
    stone: speckleTexture(711, [166, 159, 148]),
    liquid: speckleTexture(712, [63, 211, 183]),
    balloon: speckleTexture(713, [240, 204, 113]),
    grip: speckleTexture(714, [171, 207, 115]),
    rubber: speckleTexture(715, [242, 110, 169]),
    ball: speckleTexture(716, [232, 157, 83]),
    ice: speckleTexture(717, [134, 219, 246]),
    fire: speckleTexture(718, [244, 99, 55]),
    glider: speckleTexture(719, [131, 220, 185]),
    magnet: speckleTexture(720, [163, 178, 205]),
    spark: speckleTexture(721, [177, 250, 130]),
    giant: speckleTexture(722, [185, 146, 112]),
    gas: speckleTexture(723, [123, 224, 160]),
    rope: speckleTexture(724, [169, 216, 146]),
    parachute: speckleTexture(725, [216, 188, 116]),
    split: speckleTexture(726, [179, 158, 247]),
  };
  private readonly movingMeshes = new Map<string, THREE.Object3D>();
  private readonly frozenSurfaceMeshes = new Map<string, THREE.Mesh>();
  private readonly meltableIceMeshes = new Map<string, THREE.Object3D>();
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
  private readonly porousFilterMeshes = new Map<string, THREE.Group>();
  private readonly ropeAnchorMeshes = new Map<string, THREE.Group>();
  private readonly gateMeshes = new Map<string, THREE.Mesh>();
  private portal: THREE.Group | null = null;
  private environmentalFront: THREE.Group | null = null;
  private level: LevelDefinition | null = null;
  private cameraX = 0;
  private cameraY = 2.2;
  private reducedMotion = false;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const context = this.renderer.getContext();
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info');
    const rendererName = debugInfo ? String(context.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const softwareRasterizer = /swiftshader|llvmpipe|software renderer|microsoft basic render/i.test(rendererName);
    // Keep full detail on a hardware GPU; lowering software rasterization cost
    // keeps local previews responsive without changing simulation or geometry.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, softwareRasterizer ? 0.58 : 1.8));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.scene.background = new THREE.Color('#0b1a1e');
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
    const canopyColors = ['#ff835e', '#ffd26d', '#6fd6cf', '#fa7089', '#ffd26d', '#6fd6cf'];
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
      const panelColor = canopyColors[segment] ?? '#ff835e';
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
      mark.add(shaft, bar);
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
    ropeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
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
    this.scene.background = new THREE.Color(divided ? '#101a34' : fractured ? '#17142a' : abyssal ? '#101e2c' : porous ? '#142923' : organic ? '#291d30' : laboratory ? '#111d31' : city ? '#091226' : desert ? '#39253a' : glacier ? '#14243b' : volcanic ? '#24171a' : storm ? '#252532' : magnetic ? '#131d35' : '#0b1a1e');
    this.scene.fog = new THREE.FogExp2(divided ? '#384a78' : fractured ? '#4a3d69' : abyssal ? '#37546c' : porous ? '#3d644f' : organic ? '#57364b' : laboratory ? '#253b4d' : city ? '#111c38' : desert ? '#9c5847' : glacier ? '#547b9f' : volcanic ? '#5b3129' : storm ? '#555166' : magnetic ? '#465879' : '#0d2529', divided ? 0.012 : fractured ? 0.011 : abyssal ? 0.013 : porous ? 0.012 : organic ? 0.013 : laboratory ? 0.016 : city ? 0.015 : desert ? 0.012 : glacier ? 0.013 : volcanic ? 0.016 : storm ? 0.014 : magnetic ? 0.015 : 0.018);
    this.floorMaterial.color.set(divided ? '#222b4c' : fractured ? '#29253b' : abyssal ? '#25394a' : porous ? '#273d32' : organic ? '#3f2c3c' : laboratory ? '#263543' : cavern ? '#231c35' : crystal ? '#162d43' : ruins ? '#36343a' : marsh ? '#123d3d' : highlands ? '#263b56' : jungle ? '#173c2c' : city ? '#171d38' : desert ? '#704237' : glacier ? '#2a4660' : volcanic ? '#302322' : storm ? '#292a38' : magnetic ? '#202b42' : '#173c35');
    this.movingMeshes.clear();
    this.gateMeshes.clear();
    this.porousFilterMeshes.clear();
    this.ropeAnchorMeshes.clear();
    const random = seeded(level.seed);
    const texturedRoot = new THREE.MeshStandardMaterial({ color: divided ? '#354367' : cavern ? '#594166' : crystal ? '#315978' : ruins ? '#625958' : marsh ? '#315b4c' : highlands ? '#46546a' : jungle ? '#456244' : city ? '#383957' : desert ? '#8a4c39' : glacier ? '#466885' : volcanic ? '#3a2b2c' : storm ? '#3a384b' : magnetic ? '#303b52' : '#674932', map: speckleTexture(level.seed, divided ? [66, 87, 138] : cavern ? [103, 70, 125] : crystal ? [53, 101, 148] : ruins ? [109, 94, 83] : marsh ? [50, 115, 91] : highlands ? [102, 121, 145] : jungle ? [92, 140, 76] : city ? [105, 94, 151] : desert ? [172, 101, 62] : glacier ? [87, 142, 180] : volcanic ? [85, 55, 46] : storm ? [82, 78, 105] : magnetic ? [74, 95, 132] : [117, 83, 53]), roughness: 0.85 });
    const texturedMoss = new THREE.MeshStandardMaterial({ color: divided ? '#46629a' : cavern ? '#4f3f78' : crystal ? '#315c7a' : ruins ? '#575153' : marsh ? '#1e6866' : highlands ? '#3e6680' : jungle ? '#2f6840' : city ? '#353960' : desert ? '#b46b43' : glacier ? '#5d91b1' : volcanic ? '#593127' : storm ? '#555269' : magnetic ? '#4c5570' : '#2c674d', map: speckleTexture(level.seed + 11, divided ? [92, 126, 194] : cavern ? [100, 77, 145] : crystal ? [62, 131, 172] : ruins ? [95, 89, 89] : marsh ? [36, 141, 127] : highlands ? [67, 148, 177] : jungle ? [54, 133, 73] : city ? [78, 91, 168] : desert ? [207, 133, 72] : glacier ? [126, 188, 219] : volcanic ? [155, 72, 35] : storm ? [116, 109, 153] : magnetic ? [103, 121, 162] : [50, 122, 82]), roughness: 0.73 });
    const mossMaterial = new THREE.MeshStandardMaterial({ color: cavern ? '#9470bc' : crystal ? '#65bfd5' : ruins ? '#998868' : marsh ? '#55b3a0' : highlands ? '#77b5cf' : jungle ? '#77bd65' : city ? '#9483d6' : desert ? '#dfa05b' : glacier ? '#a4d4eb' : volcanic ? '#d25a2d' : storm ? '#9297bc' : magnetic ? '#9aa6c5' : '#55915e', roughness: 0.82 });
    const glow = new THREE.MeshStandardMaterial({ color: cavern ? '#a4529a' : crystal ? '#61a9d0' : ruins ? '#bf9360' : marsh ? '#49d8bc' : highlands ? '#8bdcff' : jungle ? '#a8ef78' : city ? '#ff74c8' : desert ? '#ffd273' : glacier ? '#c5f2ff' : volcanic ? '#ff8b46' : storm ? '#9bd4e5' : magnetic ? '#9ee0f1' : '#3e8155', emissive: cavern ? '#7c2c87' : crystal ? '#256caa' : ruins ? '#765022' : marsh ? '#168e83' : highlands ? '#367fa4' : jungle ? '#386d2f' : city ? '#7d3f9f' : desert ? '#a94738' : glacier ? '#397caa' : volcanic ? '#b93719' : storm ? '#486ca0' : magnetic ? '#456aa5' : '#287446', emissiveIntensity: 0.5, roughness: 0.6 });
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
      const ground = makeMesh(new THREE.BoxGeometry(end - start, 0.8, 1.1), this.floorMaterial, new THREE.Vector3((start + end) / 2, -0.4, 0));
      this.levelRoot.add(ground);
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
      const iceBlock = boxFor(block, new THREE.MeshStandardMaterial({ color: '#a5edff', transparent: true, opacity: 0.94, roughness: 0.22, metalness: 0.08, emissive: '#287e9b', emissiveIntensity: 0.3 }), 0.18);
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
      const mesh = boxFor(floor, new THREE.MeshStandardMaterial({ color: '#916a55', emissive: '#5a393b', emissiveIntensity: 0.3, roughness: 0.86 }), 0.18);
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
      const mesh = boxFor(platform, material);
      this.levelRoot.add(mesh);
      const topper = makeMesh(new THREE.BoxGeometry(platform.width, 0.1, 0.98), glow, new THREE.Vector3(platform.x, platform.y + platform.height / 2 - 0.02, 0.47));
      this.levelRoot.add(topper);
      if (platform.grippable) {
        const gripMaterial = new THREE.MeshBasicMaterial({ color: glacier ? '#c4f0ff' : '#b6f779' });
        for (let index = 0; index < 3; index += 1) {
          const x = platform.x + (index - 1) * Math.min(0.28, platform.width / 4);
          const mark = makeMesh(new THREE.BoxGeometry(0.075, Math.min(0.6, platform.height * 0.4), 0.035), gripMaterial, new THREE.Vector3(x, platform.y, 0.52));
          this.levelRoot.add(mark);
        }
      }
      if (platform.elastic) {
        const reboundMaterial = new THREE.MeshBasicMaterial({ color: '#ff6db5' });
        const markCount = Math.min(12, Math.max(2, Math.floor(platform.width * 1.3)));
        for (let index = 0; index < markCount; index += 1) {
          const x = platform.x - platform.width / 2 + ((index + 0.5) / markCount) * platform.width;
          const mark = makeMesh(new THREE.BoxGeometry(0.08, 0.19, 0.035), reboundMaterial, new THREE.Vector3(x, platform.y + platform.height / 2 + 0.045, 0.55));
          this.levelRoot.add(mark);
        }
      }
      for (let i = 0; i < Math.ceil(platform.width * 3); i += 1) {
        const pebble = makeMesh(new THREE.SphereGeometry(0.035 + random() * 0.05, 8, 6), mossMaterial, new THREE.Vector3(platform.x - platform.width / 2 + random() * platform.width, platform.y + platform.height / 2 + 0.07 + random() * 0.04, 0.55));
        this.levelRoot.add(pebble);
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
      const gateMesh = boxFor(gate, new THREE.MeshPhysicalMaterial({ color: '#c1fff1', transparent: true, opacity: 0.86, transmission: 0.26, emissive: '#42eabd', emissiveIntensity: 0.8, roughness: 0.12 }), 0.25);
      this.gateMeshes.set(gate.id, gateMesh);
      this.levelRoot.add(gateMesh);
      for (let y = gate.y - gate.height / 2 + 0.25; y < gate.y + gate.height / 2; y += 0.6) {
        const mark = makeMesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: '#d6fff3' }), new THREE.Vector3(gate.x, y, 0.76));
        this.levelRoot.add(mark);
      }
    }

    for (const current of level.currents ?? []) {
      const field = boxFor(current, new THREE.MeshBasicMaterial({ color: '#63d8f2', transparent: true, opacity: 0.12, depthWrite: false }), 0.12);
      this.levelRoot.add(field);
      const direction = new THREE.Group();
      direction.position.set(current.x, current.y, 0.62);
      direction.rotation.z = Math.atan2(current.forceY, current.forceX);
      const markMaterial = new THREE.MeshBasicMaterial({ color: '#c0f6ff' });
      const shaft = makeMesh(new THREE.BoxGeometry(0.42, 0.075, 0.025), markMaterial, new THREE.Vector3(-0.15, 0, 0));
      const headShape = new THREE.Shape();
      headShape.moveTo(-0.06, -0.19);
      headShape.lineTo(0.22, 0);
      headShape.lineTo(-0.06, 0.19);
      headShape.closePath();
      const head = makeMesh(new THREE.ShapeGeometry(headShape), new THREE.MeshBasicMaterial({ color: '#c0f6ff' }), new THREE.Vector3(0, 0, 0));
      direction.add(shaft, head);
      this.levelRoot.add(direction);
    }

    for (const hazard of level.hazards ?? []) {
      const color = hazard.kind === 'heat' ? '#ff763f' : hazard.kind === 'water' ? '#37bde0' : hazard.kind === 'corrosive' ? '#c5e346' : glacier ? '#b8efff' : '#fa525e';
      const hazardMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.48 });
      this.levelRoot.add(boxFor(hazard, hazardMaterial, 0.3));
    }

    if (level.biome === 'split-realm') this.makeSplitRealm(level.worldWidth, random);
    else if (city) this.makeCity(level.worldWidth, random);
    else if (desert) this.makeDesert(level.worldWidth, random);
    else if (glacier) this.makeGlacier(level.worldWidth, random);
    else if (volcanic) this.makeVolcano(level.worldWidth, random);
    else if (storm) this.makeStorm(level.worldWidth, random);
    else if (magnetic) this.makeMagneticZone(level.worldWidth, random);
    else if (laboratory) this.makeLaboratory(level.worldWidth, random);
    else if (organic) this.makeOrganicInterior(level.worldWidth, random);
    else if (porous) this.makePorousCave(level.worldWidth, random);
    else if (abyssal) this.makeAbyssalCavern(level.worldWidth, random);
    else if (fractured) this.makeFracturedVoid(level.worldWidth, random);
    else this.makeForest(level.worldWidth, random);
    const ring = makeMesh(
      new THREE.TorusGeometry(0.8, 0.1, 16, 64),
      new THREE.MeshPhysicalMaterial({ color: '#a4ffd2', emissive: '#22c782', emissiveIntensity: 1.4, roughness: 0.24, metalness: 0.16 }),
      new THREE.Vector3(level.goal.x, level.goal.y, 0.45),
    );
    const inner = makeMesh(new THREE.TorusGeometry(0.57, 0.028, 8, 48), new THREE.MeshBasicMaterial({ color: '#efffe9' }), ring.position.clone().setZ(0.51));
    this.portal = new THREE.Group();
    this.portal.add(ring, inner);
    this.levelRoot.add(this.portal);
    this.actor.position.set(level.spawn.x, level.spawn.y, 0.95);
    this.cameraX = level.spawn.x;
    this.cameraY = 2.2;
  }

  clearStage(): void {
    this.clearLevel();
    this.level = null;
  }

  render(snapshot: PlayerSnapshot | null, form: FormId, dt: number): void {
    this.time += dt;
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
      for (const position of snapshot.movingPlatformPositions) {
        const platform = this.movingMeshes.get(position.id);
        const rune = this.movingMeshes.get(`${position.id}:rune`);
        if (platform) platform.position.set(position.x, position.y, 0.1);
        if (rune) rune.position.set(position.x, position.y + (this.level.movingPlatforms.find((item) => item.id === position.id)?.height ?? 0.3) / 2 + 0.12, 0.62);
      }
      for (const [id, mesh] of this.frozenSurfaceMeshes) mesh.visible = snapshot.frozenSurfaces[id] ?? false;
      for (const [id, mesh] of this.meltableIceMeshes) mesh.visible = !(snapshot.meltedIceBlocks[id] ?? false);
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
      for (const [id, mesh] of this.crackedFloorMeshes) mesh.visible = !(snapshot.crackedFloorsBroken[id] ?? false);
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
        positions.setXYZ(0, snapshot.x, snapshot.y, 1.12);
        positions.setXYZ(1, ropeAnchor.x, ropeAnchor.y, 1.12);
        positions.needsUpdate = true;
        this.ropeLine.geometry.computeBoundingSphere();
      }
      for (const [id, mesh] of this.gateMeshes) {
        const open = snapshot.gateOpen[id] ?? false;
        (mesh.material as THREE.MeshPhysicalMaterial).opacity = open ? 0.12 : 0.86;
        mesh.visible = !open;
      }
      if (this.portal) this.portal.rotation.z = this.reducedMotion ? 0 : Math.sin(this.time * 0.8) * 0.12;
      const targetX = Math.max(0, Math.min(this.level.worldWidth, snapshot.x + 4.5));
      this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 3.8);
      const targetY = Math.max(2.2, snapshot.y + 0.45);
      this.cameraY += (targetY - this.cameraY) * Math.min(1, dt * 3.2);
    } else {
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

  private makeSplitRealm(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const shardGeometry = new THREE.OctahedronGeometry(1, 0);
    const shardMaterials = [
      new THREE.MeshStandardMaterial({ color: '#364164', emissive: '#1b2450', emissiveIntensity: 0.28, metalness: 0.48, roughness: 0.48, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#5c5790', emissive: '#443a8f', emissiveIntensity: 0.42, metalness: 0.35, roughness: 0.38, flatShading: true }),
    ];
    const shardCount = Math.ceil(worldWidth * 1.4);
    const shards = new THREE.InstancedMesh(shardGeometry, shardMaterials, shardCount);
    const transform = new THREE.Object3D();
    for (let index = 0; index < shardCount; index += 1) {
      const scale = 0.28 + random() * 1.2;
      transform.position.set(-3 + random() * (worldWidth + 6), 1.7 + random() * 7.2, -3.4 - random() * 3.2);
      transform.scale.set(scale * (0.6 + random()), scale * (1 + random() * 1.8), scale * 0.3);
      transform.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
      transform.updateMatrix();
      shards.setMatrixAt(index, transform.matrix);
      shards.setColorAt(index, new THREE.Color(index % 4 === 0 ? '#bd9af4' : '#6074a8'));
    }
    shards.instanceMatrix.needsUpdate = true;
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
    far.add(shards);

    const mirrorGeometry = new THREE.ConeGeometry(1, 1, 5, 1);
    const mirrorMaterial = new THREE.MeshStandardMaterial({ color: '#313c63', emissive: '#252750', emissiveIntensity: 0.3, metalness: 0.34, roughness: 0.68, flatShading: true });
    const mirrors = new THREE.InstancedMesh(mirrorGeometry, mirrorMaterial, Math.ceil(worldWidth / 1.7));
    for (let index = 0; index < mirrors.count; index += 1) {
      const height = 2.5 + random() * 4.5;
      const width = 1.2 + random() * 2.1;
      transform.position.set(-2 + index * 1.7 + (random() - 0.5) * 0.9, height / 2 - 0.2, -5.3 - random() * 0.8);
      transform.scale.set(width, height, 0.7 + random() * 0.8);
      transform.rotation.set(0, random() * 0.55, (random() - 0.5) * 0.34);
      transform.updateMatrix();
      mirrors.setMatrixAt(index, transform.matrix);
    }
    mirrors.instanceMatrix.needsUpdate = true;
    far.add(mirrors);

    const stars = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: Math.ceil(worldWidth * 3) }, () =>
        new THREE.Vector3(-2 + random() * (worldWidth + 4), 0.9 + random() * 8, -2.3 - random() * 2.8))),
      new THREE.PointsMaterial({ color: '#d8caff', size: 0.045, transparent: true, opacity: 0.74 }),
    );
    far.add(stars);
    this.levelRoot.add(far);
  }

  private makeForest(worldWidth: number, random: () => number): void {
    if (this.level?.biome === 'sand-dunes') {
      this.makeDesert(worldWidth, random);
      return;
    }
    const far = new THREE.Group();
    const cavern = this.level?.biome === 'spore-cavern';
    const crystal = this.level?.biome === 'crystal-cave';
    const ruins = this.level?.biome === 'stone-ruins';
    const marsh = this.level?.biome === 'emerald-marsh';
    const highlands = this.level?.biome === 'wind-highlands';
    const jungle = this.level?.biome === 'vertical-jungle';
    const stemMaterial = new THREE.MeshStandardMaterial({ color: cavern ? '#332742' : crystal ? '#1c354f' : ruins ? '#393a3f' : marsh ? '#123b3c' : highlands ? '#263d55' : jungle ? '#173a29' : '#163936', roughness: 1, transparent: true, opacity: 0.72 });
    const capMaterial = new THREE.MeshStandardMaterial({ color: cavern ? '#9a4a91' : crystal ? '#568db4' : ruins ? '#827966' : marsh ? '#3b8c82' : highlands ? '#548aaa' : jungle ? '#467a43' : '#655b9a', roughness: 0.64, emissive: cavern ? '#592258' : crystal ? '#234762' : ruins ? '#4a4032' : marsh ? '#1c514b' : highlands ? '#254c66' : jungle ? '#274c2a' : '#282654', emissiveIntensity: 0.6 });
    const seedling = new THREE.MeshStandardMaterial({ color: cavern ? '#6c457c' : crystal ? '#38758a' : ruins ? '#675d47' : marsh ? '#327b6f' : highlands ? '#5b91aa' : jungle ? '#528b45' : '#36785a', roughness: 0.78 });
    const glowMaterial = new THREE.MeshBasicMaterial({ color: cavern ? '#ffc0f0' : crystal ? '#b4efff' : ruins ? '#ffe2a6' : marsh ? '#a5ffe5' : highlands ? '#d0f4ff' : jungle ? '#dcffa6' : '#bfffa9' });
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.85, 1, 8), stemMaterial, 28);
    const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), capMaterial, 14);
    const sprouts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), seedling, 14);
    const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 8), glowMaterial, 14);
    const transform = new THREE.Object3D();
    let capIndex = 0;
    let sproutIndex = 0;
    for (let i = 0; i < 28; i += 1) {
      const x = -6 + random() * (worldWidth + 12);
      const height = 3.2 + random() * 4.8;
      const radius = 0.2 + random() * 0.08;
      transform.position.set(x, height / 2 - 0.05, -3 - random() * 2);
      transform.scale.set(radius, height, radius);
      transform.updateMatrix();
      stems.setMatrixAt(i, transform.matrix);
      if (i % 2 === 0) {
        const radius = 0.75 + random() * 0.55;
        transform.position.set(x, height - 0.1, -2.9);
        transform.scale.set(radius, radius * 0.48, radius * 0.78);
        transform.updateMatrix();
        caps.setMatrixAt(capIndex, transform.matrix);
        transform.position.set(x, height + 0.05, -2.75);
        transform.scale.setScalar(1);
        transform.updateMatrix();
        lights.setMatrixAt(capIndex, transform.matrix);
        capIndex += 1;
      } else {
        transform.position.set(x + (random() - 0.5), height - 0.3, -2.9);
        transform.scale.set(1.5, 0.42, 0.28);
        transform.updateMatrix();
        sprouts.setMatrixAt(sproutIndex, transform.matrix);
        sproutIndex += 1;
      }
    }
    stems.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    sprouts.instanceMatrix.needsUpdate = true;
    lights.instanceMatrix.needsUpdate = true;
    far.add(stems, caps, sprouts, lights);
    const stars = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 110 }, () => new THREE.Vector3(-4 + random() * (worldWidth + 8), 1.5 + random() * 7, -5 + random() * 2))),
      new THREE.PointsMaterial({ color: '#89efc2', size: 0.045, transparent: true, opacity: 0.68 }),
    );
    far.add(stars);
    this.levelRoot.add(far);

    const foreground = new THREE.Group();
    const foregroundMaterial = new THREE.MeshStandardMaterial({ color: '#194339', roughness: 0.85, transparent: true, opacity: 0.56 });
    const foliage = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), foregroundMaterial, 15);
    for (let i = 0; i < 15; i += 1) {
      const x = random() * worldWidth;
      const height = 0.6 + random() * 1.6;
      transform.position.set(x, height * 0.35, -1.15);
      transform.scale.set(0.77, height * 0.33, 0.18);
      transform.updateMatrix();
      foliage.setMatrixAt(i, transform.matrix);
    }
    foliage.instanceMatrix.needsUpdate = true;
    foreground.add(foliage);
    this.levelRoot.add(foreground);
  }

  private makeDesert(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const duneCount = 25;
    const dunes = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 14, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
      duneCount,
    );
    const transform = new THREE.Object3D();
    const palette = ['#763c3b', '#a15342', '#b97049', '#8e4b45'];
    for (let index = 0; index < duneCount; index += 1) {
      const x = -8 + random() * (worldWidth + 16);
      const radius = 1.5 + random() * 2.4;
      const height = 0.7 + random() * 1.25;
      transform.position.set(x, 0.15 + random() * 1.3, -3.2 - random() * 1.5);
      transform.scale.set(radius, height, 0.5 + random() * 0.4);
      transform.updateMatrix();
      dunes.setMatrixAt(index, transform.matrix);
      dunes.setColorAt(index, new THREE.Color(palette[Math.floor(random() * palette.length)] ?? '#763c3b'));
    }
    dunes.instanceMatrix.needsUpdate = true;
    if (dunes.instanceColor) dunes.instanceColor.needsUpdate = true;
    const sun = makeMesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: '#ffd78c' }), new THREE.Vector3(worldWidth * 0.7, 8, -4.5));
    const mesas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.7), new THREE.MeshStandardMaterial({ color: '#583943', roughness: 1 }), 12);
    for (let index = 0; index < 12; index += 1) {
      const x = -4 + random() * (worldWidth + 8);
      const width = 1.5 + random() * 3;
      const height = 3 + random() * 5;
      transform.position.set(x, height / 2, -5.2);
      transform.scale.set(width, height, 1);
      transform.updateMatrix();
      mesas.setMatrixAt(index, transform.matrix);
    }
    mesas.instanceMatrix.needsUpdate = true;
    far.add(dunes, mesas, sun);
    this.levelRoot.add(far);
  }

  private makeCity(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const buildingCount = 28;
    const buildings = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 0.8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.68, metalness: 0.28 }),
      buildingCount,
    );
    const windows = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.1, 0.16, 0.035),
      new THREE.MeshBasicMaterial({ color: '#7af4ff' }),
      560,
    );
    const transform = new THREE.Object3D();
    const palette = ['#242d54', '#30345f', '#293b62', '#40355f'];
    let windowIndex = 0;
    for (let index = 0; index < buildingCount; index += 1) {
      const x = -8 + random() * (worldWidth + 16);
      const width = 1 + random() * 1.8;
      const height = 3.5 + random() * 6.5;
      const depth = 0.5 + random() * 0.35;
      transform.position.set(x, height / 2 - 0.1, -3.8 - random() * 0.6);
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      buildings.setMatrixAt(index, transform.matrix);
      buildings.setColorAt(index, new THREE.Color(palette[Math.floor(random() * palette.length)] ?? '#242d54'));
      const columns = Math.max(2, Math.floor(width / 0.35));
      for (let y = 1; y < height - 0.45 && windowIndex < windows.instanceMatrix.count; y += 0.72) {
        for (let column = 0; column < columns && windowIndex < windows.instanceMatrix.count; column += 1) {
          if (random() < 0.26) continue;
          const windowX = x - width * 0.36 + (column / Math.max(1, columns - 1)) * width * 0.72;
          transform.position.set(windowX, y, -3.35 - depth);
          transform.scale.set(0.55 + random() * 0.4, 0.7 + random() * 0.45, 1);
          transform.updateMatrix();
          windows.setMatrixAt(windowIndex, transform.matrix);
          windowIndex += 1;
        }
      }
    }
    buildings.instanceMatrix.needsUpdate = true;
    if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
    windows.count = windowIndex;
    windows.instanceMatrix.needsUpdate = true;
    far.add(buildings, windows);
    const skylineLights = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 72 }, () => new THREE.Vector3(-5 + random() * (worldWidth + 10), 2 + random() * 8, -2.5))),
      new THREE.PointsMaterial({ color: '#b1a0ff', size: 0.055, transparent: true, opacity: 0.72 }),
    );
    far.add(skylineLights);
    this.levelRoot.add(far);
  }

  private makeGlacier(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const mountainGeometry = new THREE.ConeGeometry(1, 1, 6, 1);
    const mountainMaterial = new THREE.MeshStandardMaterial({ color: '#344e6a', roughness: 0.9, flatShading: true });
    const snowMaterial = new THREE.MeshStandardMaterial({ color: '#8eb7d1', emissive: '#234f70', emissiveIntensity: 0.08, roughness: 0.7, flatShading: true });
    const mountains = new THREE.InstancedMesh(mountainGeometry, mountainMaterial, 14);
    const caps = new THREE.InstancedMesh(mountainGeometry, snowMaterial, 14);
    const transform = new THREE.Object3D();
    for (let index = 0; index < 14; index += 1) {
      const width = 1.7 + random() * 2.2;
      const height = 1.4 + random() * 1.9;
      const x = -4 + random() * (worldWidth + 8);
      const z = -5 - random() * 1.8;
      const depth = 0.8 + random() * 0.7;
      transform.position.set(x, height / 2 - 0.3, z);
      transform.scale.set(width, height, depth);
      transform.rotation.y = random() * Math.PI;
      transform.updateMatrix();
      mountains.setMatrixAt(index, transform.matrix);
      const capHeight = height * 0.28;
      transform.position.set(x, height - 0.3 - capHeight / 2, z + 0.015);
      transform.scale.set(width * 0.38, capHeight, depth * 0.36);
      transform.updateMatrix();
      caps.setMatrixAt(index, transform.matrix);
    }
    mountains.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    far.add(mountains, caps);
    const iceStars = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, () => new THREE.Vector3(-3 + random() * (worldWidth + 6), 1.2 + random() * 6, -1.7 - random() * 1.5))),
      new THREE.PointsMaterial({ color: '#c9f5ff', size: 0.055, transparent: true, opacity: 0.64 }),
    );
    far.add(iceStars);
    this.levelRoot.add(far);
  }

  private makeVolcano(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const peakGeometry = new THREE.ConeGeometry(1, 1, 7, 1);
    const basalt = new THREE.MeshStandardMaterial({ color: '#292127', roughness: 0.94, flatShading: true });
    const ash = new THREE.MeshStandardMaterial({ color: '#594039', roughness: 0.9, flatShading: true });
    const peaks = new THREE.InstancedMesh(peakGeometry, basalt, 17);
    const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), ash, 17);
    const transform = new THREE.Object3D();
    for (let index = 0; index < 17; index += 1) {
      const width = 1.8 + random() * 3.1;
      const height = 1.8 + random() * 3.2;
      const x = -4 + random() * (worldWidth + 8);
      const z = -4.8 - random() * 1.7;
      transform.position.set(x, height / 2 - 0.25, z);
      transform.scale.set(width, height, 0.9 + random() * 1.2);
      transform.rotation.y = random() * Math.PI;
      transform.updateMatrix();
      peaks.setMatrixAt(index, transform.matrix);
      const crater = 0.26 + random() * 0.22;
      transform.position.set(x, height - 0.5, z + 0.03);
      transform.scale.set(crater, crater * 0.44, crater * 0.7);
      transform.updateMatrix();
      caps.setMatrixAt(index, transform.matrix);
    }
    peaks.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    far.add(peaks, caps);
    const lavaMaterial = new THREE.MeshBasicMaterial({ color: '#f04c23', transparent: true, opacity: 0.72 });
    const lava = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.035), lavaMaterial, 34);
    for (let index = 0; index < 34; index += 1) {
      const length = 0.5 + random() * 2.1;
      transform.position.set(random() * worldWidth, 0.18 + random() * 2.5, -1.8 - random() * 0.8);
      transform.scale.set(0.035 + random() * 0.05, length, 1);
      transform.rotation.z = (random() - 0.5) * 0.5;
      transform.updateMatrix();
      lava.setMatrixAt(index, transform.matrix);
    }
    lava.instanceMatrix.needsUpdate = true;
    const embers = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 100 }, () => new THREE.Vector3(-3 + random() * (worldWidth + 6), 0.8 + random() * 6, -1.4 - random() * 1.4))),
      new THREE.PointsMaterial({ color: '#ff9a55', size: 0.045, transparent: true, opacity: 0.65 }),
    );
    far.add(lava, embers);
    this.levelRoot.add(far);
  }

  private makeStorm(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const clouds = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#4c4a5c', roughness: 0.95, flatShading: true }),
      42,
    );
    const transform = new THREE.Object3D();
    for (let index = 0; index < 42; index += 1) {
      transform.position.set(-4 + random() * (worldWidth + 8), 4 + random() * 5.5, -5 - random() * 1.5);
      transform.scale.set(1.4 + random() * 2.4, 0.35 + random() * 0.75, 0.65 + random() * 0.45);
      transform.updateMatrix();
      clouds.setMatrixAt(index, transform.matrix);
      clouds.setColorAt(index, new THREE.Color(random() > 0.52 ? '#5a576b' : '#383847'));
    }
    clouds.instanceMatrix.needsUpdate = true;
    if (clouds.instanceColor) clouds.instanceColor.needsUpdate = true;
    far.add(clouds);

    const rainPositions = new Float32Array(520 * 6);
    for (let index = 0; index < 520; index += 1) {
      const x = -2 + random() * (worldWidth + 4);
      const y = -0.6 + random() * 9;
      const z = -1.9 + random() * 0.8;
      const offset = index * 6;
      rainPositions[offset] = x;
      rainPositions[offset + 1] = y;
      rainPositions[offset + 2] = z;
      rainPositions[offset + 3] = x - 0.16;
      rainPositions[offset + 4] = y - 0.58;
      rainPositions[offset + 5] = z;
    }
    const rainGeometry = new THREE.BufferGeometry();
    rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    far.add(new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: '#adb8d3', transparent: true, opacity: 0.32 })));

    const lightningPositions = new Float32Array(48 * 3);
    for (let bolt = 0; bolt < 4; bolt += 1) {
      let x = 1 + random() * (worldWidth - 2);
      let y = 8.5;
      for (let segment = 0; segment < 6; segment += 1) {
        const offset = (bolt * 12 + segment * 2) * 3;
        lightningPositions[offset] = x;
        lightningPositions[offset + 1] = y;
        lightningPositions[offset + 2] = -2.1;
        x += (random() - 0.5) * 0.85;
        y -= 0.72 + random() * 0.5;
        lightningPositions[offset + 3] = x;
        lightningPositions[offset + 4] = y;
        lightningPositions[offset + 5] = -2.1;
      }
    }
    const lightningGeometry = new THREE.BufferGeometry();
    lightningGeometry.setAttribute('position', new THREE.BufferAttribute(lightningPositions, 3));
    far.add(new THREE.LineSegments(lightningGeometry, new THREE.LineBasicMaterial({ color: '#bdc9ff', transparent: true, opacity: 0.74 })));
    this.levelRoot.add(far);
  }

  private makeMagneticZone(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const ringGeometry = new THREE.TorusGeometry(1, 0.035, 6, 28);
    const ringMaterial = new THREE.MeshStandardMaterial({ color: '#596e9e', emissive: '#263f78', emissiveIntensity: 0.5, metalness: 0.58, roughness: 0.42 });
    const rings = new THREE.InstancedMesh(ringGeometry, ringMaterial, 22);
    const transform = new THREE.Object3D();
    for (let index = 0; index < 22; index += 1) {
      transform.position.set(-4 + random() * (worldWidth + 8), 0.5 + random() * 7.5, -4.4 - random() * 1.6);
      transform.scale.set(0.8 + random() * 2.5, 0.8 + random() * 1.5, 0.65 + random() * 0.4);
      transform.rotation.z = random() * Math.PI;
      transform.updateMatrix();
      rings.setMatrixAt(index, transform.matrix);
    }
    rings.instanceMatrix.needsUpdate = true;
    far.add(rings);

    const shardGeometry = new THREE.OctahedronGeometry(1, 0);
    const shardMaterial = new THREE.MeshStandardMaterial({ color: '#8294af', metalness: 0.84, roughness: 0.3, flatShading: true });
    const shards = new THREE.InstancedMesh(shardGeometry, shardMaterial, 36);
    for (let index = 0; index < 36; index += 1) {
      transform.position.set(random() * worldWidth, 1 + random() * 7, -2.6 - random() * 2.5);
      const scale = 0.12 + random() * 0.32;
      transform.scale.set(scale * 1.6, scale, scale * 0.8);
      transform.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
      transform.updateMatrix();
      shards.setMatrixAt(index, transform.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
    const particles = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 90 }, () => new THREE.Vector3(random() * worldWidth, 1 + random() * 7, -2.3 - random() * 2))),
      new THREE.PointsMaterial({ color: '#9ac7fa', size: 0.045, transparent: true, opacity: 0.68 }),
    );
    far.add(shards, particles);
    this.levelRoot.add(far);
  }

  private makeLaboratory(worldWidth: number, random: () => number): void {
    const panelGeometry = new THREE.BoxGeometry(1, 1, 0.28);
    const panelMaterials = [
      new THREE.MeshStandardMaterial({ color: '#243d51', metalness: 0.66, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ color: '#30465a', metalness: 0.58, roughness: 0.38 }),
      new THREE.MeshStandardMaterial({ color: '#30483f', metalness: 0.42, roughness: 0.5 }),
    ];
    const panels = new THREE.InstancedMesh(panelGeometry, panelMaterials, Math.ceil(worldWidth / 2) * 2);
    const transform = new THREE.Object3D();
    let index = 0;
    for (let x = -1; x < worldWidth; x += 2) {
      for (const row of [3.1, 5.6]) {
        transform.position.set(x + random() * 0.45, row + (random() - 0.5) * 0.22, -4.6);
        transform.scale.set(1.7 + random() * 0.24, 1.85 + random() * 0.34, 0.8);
        transform.rotation.z = (random() - 0.5) * 0.025;
        transform.updateMatrix();
        panels.setMatrixAt(index, transform.matrix);
        panels.setColorAt(index, new THREE.Color().setHSL(0.53 + random() * 0.06, 0.18 + random() * 0.18, 0.24 + random() * 0.12));
        index += 1;
      }
    }
    panels.count = index;
    panels.instanceMatrix.needsUpdate = true;
    if (panels.instanceColor) panels.instanceColor.needsUpdate = true;
    this.levelRoot.add(panels);

    const strutMaterial = new THREE.MeshStandardMaterial({ color: '#3a5364', metalness: 0.76, roughness: 0.34 });
    const glowMaterial = new THREE.MeshBasicMaterial({ color: '#a2ff9d' });
    for (let x = 2; x < worldWidth; x += 5) {
      const strut = makeMesh(new THREE.BoxGeometry(0.14, 6.2, 0.2), strutMaterial, new THREE.Vector3(x, 3.8, -4.1));
      this.levelRoot.add(strut);
      const light = makeMesh(new THREE.BoxGeometry(0.075, 2.2 + random() * 0.8, 0.07), glowMaterial, new THREE.Vector3(x + 0.18, 3.9, -3.8));
      this.levelRoot.add(light);
    }
  }

  private makeOrganicInterior(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const membrane = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: '#684254', roughness: 0.88, flatShading: true }),
      28,
    );
    const transform = new THREE.Object3D();
    for (let index = 0; index < 28; index += 1) {
      transform.position.set(-3 + random() * (worldWidth + 6), 2.2 + random() * 4.9, -5.2 - random() * 1.2);
      transform.scale.set(0.8 + random() * 2.0, 0.45 + random() * 1.1, 0.52 + random() * 0.44);
      transform.rotation.z = random() * Math.PI;
      transform.updateMatrix();
      membrane.setMatrixAt(index, transform.matrix);
      membrane.setColorAt(index, new THREE.Color().setHSL(0.84 + random() * 0.1, 0.22 + random() * 0.17, 0.25 + random() * 0.16));
    }
    membrane.instanceMatrix.needsUpdate = true;
    if (membrane.instanceColor) membrane.instanceColor.needsUpdate = true;
    far.add(membrane);

    const lumens = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshBasicMaterial({ color: '#f6b97b', transparent: true, opacity: 0.68 }),
      36,
    );
    for (let index = 0; index < 36; index += 1) {
      transform.position.set(random() * worldWidth, 0.9 + random() * 5.2, -2.8 - random() * 1.6);
      const size = 0.06 + random() * 0.12;
      transform.scale.set(size * 1.4, size, size);
      transform.updateMatrix();
      lumens.setMatrixAt(index, transform.matrix);
    }
    lumens.instanceMatrix.needsUpdate = true;
    const fibers = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 26 }, () => new THREE.Vector3(random() * worldWidth, 1 + random() * 5, -2.6))),
      new THREE.LineBasicMaterial({ color: '#b4778a', transparent: true, opacity: 0.24 }),
    );
    far.add(lumens, fibers);
    this.levelRoot.add(far);
  }

  private makePorousCave(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const rockMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, flatShading: true, metalness: 0.04 });
    const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
    const rocks = new THREE.InstancedMesh(rockGeometry, rockMaterial, 34);
    const transform = new THREE.Object3D();
    for (let index = 0; index < 34; index += 1) {
      const x = -4 + random() * (worldWidth + 8);
      const scale = 0.7 + random() * 1.6;
      transform.position.set(x, 1.2 + random() * 7, -5.4 - random() * 1.4);
      transform.scale.set(scale, scale * (0.55 + random() * 0.6), scale * (0.6 + random() * 0.3));
      transform.rotation.set(random() * 0.3, random() * 0.5, random() * Math.PI);
      transform.updateMatrix();
      rocks.setMatrixAt(index, transform.matrix);
      rocks.setColorAt(index, new THREE.Color().setHSL(0.34 + random() * 0.12, 0.16 + random() * 0.13, 0.23 + random() * 0.17));
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;

    const gasPoints = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 130 }, () => new THREE.Vector3(random() * worldWidth, 0.25 + random() * 6.2, -2.7 - random() * 1.8))),
      new THREE.PointsMaterial({ color: '#a4e6ac', size: 0.055, transparent: true, opacity: 0.44, depthWrite: false }),
    );
    far.add(rocks, gasPoints);

    const ventMaterial = new THREE.MeshStandardMaterial({ color: '#668d70', emissive: '#326d4a', emissiveIntensity: 0.52, roughness: 0.62 });
    const ventCoreMaterial = new THREE.MeshBasicMaterial({ color: '#b5ffc2', transparent: true, opacity: 0.68 });
    for (let x = 3; x < worldWidth; x += 7) {
      const vent = makeMesh(new THREE.CylinderGeometry(0.22, 0.38, 0.52, 8), ventMaterial, new THREE.Vector3(x, 0.16, -1.9));
      const rim = makeMesh(new THREE.TorusGeometry(0.28, 0.055, 6, 18), ventCoreMaterial, new THREE.Vector3(x, 0.45, -1.85));
      rim.rotation.x = Math.PI / 2;
      far.add(vent, rim);
    }
    this.levelRoot.add(far);
  }

  private makeAbyssalCavern(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const stoneMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.94 });
    const boulders = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), stoneMaterial, 38);
    const transform = new THREE.Object3D();
    for (let index = 0; index < 38; index += 1) {
      const scale = 0.9 + random() * 2.1;
      transform.position.set(-5 + random() * (worldWidth + 10), 1.5 + random() * 7.4, -5.5 - random() * 1.8);
      transform.scale.set(scale, scale * (0.42 + random() * 0.62), scale * (0.58 + random() * 0.35));
      transform.rotation.z = random() * Math.PI;
      transform.updateMatrix();
      boulders.setMatrixAt(index, transform.matrix);
      boulders.setColorAt(index, new THREE.Color().setHSL(0.56 + random() * 0.06, 0.18 + random() * 0.18, 0.18 + random() * 0.17));
    }
    boulders.instanceMatrix.needsUpdate = true;
    if (boulders.instanceColor) boulders.instanceColor.needsUpdate = true;

    const water = makeMesh(
      new THREE.BoxGeometry(worldWidth + 12, 0.32, 0.8),
      new THREE.MeshStandardMaterial({ color: '#235d77', emissive: '#153e58', emissiveIntensity: 0.42, transparent: true, opacity: 0.76, roughness: 0.3, metalness: 0.18 }),
      new THREE.Vector3(worldWidth / 2, -1.28, -2.9),
    );
    const shimmer = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 28 }, (_, index) => new THREE.Vector3(index * worldWidth / 14, -1.05 + (index % 2) * 0.06, -2.35))),
      new THREE.LineBasicMaterial({ color: '#8ddde1', transparent: true, opacity: 0.4 }),
    );
    const dust = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 100 }, () => new THREE.Vector3(random() * worldWidth, 0.4 + random() * 7.2, -2.3 - random() * 1.6))),
      new THREE.PointsMaterial({ color: '#9dcfd7', size: 0.045, transparent: true, opacity: 0.58, depthWrite: false }),
    );
    far.add(boulders, water, shimmer, dust);
    this.levelRoot.add(far);
  }

  private makeFracturedVoid(worldWidth: number, random: () => number): void {
    const far = new THREE.Group();
    const shardMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.6, metalness: 0.22, emissive: '#392c65', emissiveIntensity: 0.3 });
    const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), shardMaterial, 52);
    const transform = new THREE.Object3D();
    for (let index = 0; index < 52; index += 1) {
      const size = 0.45 + random() * 1.6;
      transform.position.set(-5 + random() * (worldWidth + 10), 0.8 + random() * 9, -5.4 - random() * 2.4);
      transform.scale.set(size * (0.55 + random()), size * (0.7 + random() * 0.8), size * 0.45);
      transform.rotation.set(random() * 0.5, random() * 0.7, random() * Math.PI);
      transform.updateMatrix();
      shards.setMatrixAt(index, transform.matrix);
      shards.setColorAt(index, new THREE.Color().setHSL(0.68 + random() * 0.13, 0.28 + random() * 0.26, 0.3 + random() * 0.25));
    }
    shards.instanceMatrix.needsUpdate = true;
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
    const stars = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 180 }, () => new THREE.Vector3(random() * worldWidth, random() * 10, -3.5 - random() * 3))),
      new THREE.PointsMaterial({ color: '#c4c9ff', size: 0.045, transparent: true, opacity: 0.62, depthWrite: false }),
    );
    const fracturePoints: THREE.Vector3[] = [];
    for (let x = 2; x < worldWidth; x += 8) {
      let previous = new THREE.Vector3(x, 0.3, -3.1);
      for (let step = 0; step < 5; step += 1) {
        const next = new THREE.Vector3(x + (random() - 0.5) * 1.3, 1.5 + step * 1.7 + random() * 0.45, -3.1);
        fracturePoints.push(previous, next);
        previous = next;
      }
    }
    const fractures = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(fracturePoints), new THREE.LineBasicMaterial({ color: '#d69bff', transparent: true, opacity: 0.42 }));
    far.add(shards, stars, fractures);
    for (let x = 4; x < worldWidth; x += 13) {
      const halo = makeMesh(new THREE.TorusGeometry(1.2 + random() * 0.5, 0.035, 6, 40), new THREE.MeshBasicMaterial({ color: '#a9a0ff', transparent: true, opacity: 0.23 }), new THREE.Vector3(x, 4.6 + random() * 2.4, -3.8));
      halo.scale.y = 0.34;
      halo.rotation.z = random() * 0.45;
      far.add(halo);
    }
    this.levelRoot.add(far);
  }

  private clearLevel(): void {
    for (const child of [...this.levelRoot.children]) {
      this.levelRoot.remove(child);
      child.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material === this.floorMaterial || material === this.rootMaterial || material === this.mossMaterial || material === this.livingMaterial) continue;
          material.dispose();
        }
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
    this.porousFilterMeshes.clear();
    this.ropeAnchorMeshes.clear();
    this.gateMeshes.clear();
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
}
