import * as THREE from 'three';
import { isRageActive, resolveSkinPalette, SkinId } from './combatMath';
import { getFighterPBRTextures } from './materials3d';

export interface FighterDefLike {
  id: string;
  name: string;
  color: string;
  accent: string;
  p2AltColor?: string;
  maxHp: number;
  width: number;
  height: number;
}

export interface FighterSnapshot {
  def: FighterDefLike;
  playerNum: number;
  skinId?: SkinId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  meter: number;
  grounded: boolean;
  crouching?: boolean;
  blocking?: boolean;
  state: string;
  stateTick: number;
  animTick: number;
  hitFlash: number;
  parryFlash?: number;
  guardBrokenTimer?: number;
  attackType?: string | null;
  attackSpec?: { startup: number; active: number; recovery: number; range?: number } | null;
  intangible?: boolean;
  backdashInvulnFrames?: number;
  isP2Mirror?: boolean;
  auraColor?: string;
  bossPhase2?: boolean;
  specialPose?: string | null;
}

export interface FighterRig3D {
  fighterId: string;
  skinId: SkinId;
  isP2Mirror: boolean;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftShinPivot: THREE.Group;
  rightShinPivot: THREE.Group;
  tailGroup?: THREE.Group;
  capeMesh?: THREE.Mesh;
  leftWingGroup?: THREE.Group;
  rightWingGroup?: THREE.Group;
  haloMesh?: THREE.Mesh;
  slashArcMesh: THREE.Mesh;
  slashArcMat: THREE.MeshBasicMaterial;
  trailArcMesh: THREE.Mesh;
  trailArcMat: THREE.MeshBasicMaterial;
  rageRing: THREE.Mesh;
  rageRingMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  auraRingMat: THREE.MeshBasicMaterial;
  bossCrown: THREE.Mesh;
  bossCrownMat: THREE.MeshBasicMaterial;
  shieldMesh: THREE.Mesh;
  shieldMat: THREE.MeshBasicMaterial;
  shadowMesh: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  wispPoints: THREE.Points;
  wispSeeds: Float32Array;
  eyeFlareL?: THREE.Sprite;
  eyeFlareR?: THREE.Sprite;
  primaryMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshPhysicalMaterial;
  skinMat: THREE.MeshPhysicalMaterial;
  darkArmorMat: THREE.MeshPhysicalMaterial;
  metalMat: THREE.MeshPhysicalMaterial;
  emissiveMat: THREE.MeshStandardMaterial;
  veinMat: THREE.MeshPhysicalMaterial;
  scarMat: THREE.MeshStandardMaterial;
  wispMat: THREE.PointsMaterial;
  heightScale: number;
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
}

const WORLD_SCALE = 1 / 64;
export const SIM_CENTER_X = 640;
export const SIM_GROUND_Y = 610;

export function simToWorldX(x: number): number {
  return (x - SIM_CENTER_X) * WORLD_SCALE;
}

export function simToWorldY(y: number): number {
  return (SIM_GROUND_Y - y) * WORLD_SCALE;
}

export function getWorldScale(): number {
  return WORLD_SCALE;
}

const _white = new THREE.Color(0xffffff);
const _gold = new THREE.Color(0xfef08a);
const _rageCol = new THREE.Color(0xdc2626);

// =========================================================================
// SHARED SCULPTED ANATOMY & BEVELED ARMOR GEOMETRIES
// Built once, shared cleanly across all 16 fighters & portrait baker
// =========================================================================
interface SharedFighterGeos {
  torsoLathe: THREE.LatheGeometry;
  bicepLathe: THREE.LatheGeometry;
  forearmLathe: THREE.LatheGeometry;
  thighLathe: THREE.LatheGeometry;
  calfLathe: THREE.LatheGeometry;
  pecPlateGeo: THREE.BufferGeometry;
  sternumGeo: THREE.ExtrudeGeometry;
  ribPlateGeo: THREE.ExtrudeGeometry;
  abPlate: THREE.ExtrudeGeometry;
  tassetPlate: THREE.ExtrudeGeometry;
  spaulderGeo: THREE.BufferGeometry;
  deltoidGeo: THREE.SphereGeometry;
  kneeGuard: THREE.ExtrudeGeometry;
  bootShape: THREE.ExtrudeGeometry;
  soleGeo: THREE.BoxGeometry;
  spikeGeo: THREE.ConeGeometry;
  jawMaskGeo: THREE.ExtrudeGeometry;
  browGeo: THREE.ExtrudeGeometry;
  eyeSlitGeo: THREE.BoxGeometry;
  pelvisCore: THREE.ExtrudeGeometry;
  gorgetGeo: THREE.CylinderGeometry;
  curvedHornGeo: THREE.TubeGeometry;
  cowlGeo: THREE.ExtrudeGeometry;
  trapGeo: THREE.CylinderGeometry;
  vambraceGeo: THREE.LatheGeometry;
  knuckleGeo: THREE.ExtrudeGeometry;
}

let sharedGeos: SharedFighterGeos | null = null;

function extrudeSym(pts: Array<[number, number]>, depth: number, bevel = 0.022): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 2,
    curveSegments: 6
  });
  geo.center();
  return geo;
}

function getSharedGeos(): SharedFighterGeos {
  if (sharedGeos) return sharedGeos;

  // Heroic muscular V-taper torso: solid athletic waist -> sweeping lats -> broad armored chest -> traps
  const torsoLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.225, 0.01),
      new THREE.Vector2(0.215, 0.14),
      new THREE.Vector2(0.245, 0.28),
      new THREE.Vector2(0.325, 0.45),
      new THREE.Vector2(0.382, 0.58),
      new THREE.Vector2(0.342, 0.68),
      new THREE.Vector2(0.225, 0.73),
      new THREE.Vector2(0.14, 0.76)
    ],
    24
  );

  // Muscular bicep / deltoid swell tapering into defined elbow
  const bicepLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.072, -0.39),
      new THREE.Vector2(0.092, -0.31),
      new THREE.Vector2(0.132, -0.18),
      new THREE.Vector2(0.142, -0.06),
      new THREE.Vector2(0.118, 0.04)
    ],
    18
  );

  // Sculpted forearm flex tapering cleanly into wrist
  const forearmLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.064, -0.37),
      new THREE.Vector2(0.086, -0.26),
      new THREE.Vector2(0.118, -0.10),
      new THREE.Vector2(0.096, 0.02)
    ],
    18
  );

  // Athletic sweeping quad thigh tapering down to sculpted knee
  const thighLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.096, -0.50),
      new THREE.Vector2(0.122, -0.35),
      new THREE.Vector2(0.164, -0.16),
      new THREE.Vector2(0.156, 0.0)
    ],
    18
  );

  // Solid muscular gastrocnemius calf tapering into ankle boot cuff
  const calfLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.082, -0.45),
      new THREE.Vector2(0.098, -0.31),
      new THREE.Vector2(0.130, -0.15),
      new THREE.Vector2(0.108, 0.0)
    ],
    18
  );

  // Solid closed sculpted pectoral cuirass volume (zero open back faces / zero chest clipping!)
  const pecPlateGeo = new THREE.SphereGeometry(0.175, 18, 14);
  pecPlateGeo.scale(1.12, 0.80, 0.52);

  // Recessed angular sternum spine plate between pectorals
  const sternumGeo = extrudeSym(
    [
      [-0.048, 0.15],
      [0.048, 0.15],
      [0.036, -0.16],
      [0.0, -0.22],
      [-0.036, -0.16]
    ],
    0.056,
    0.015
  );

  // Slanted serratus / lateral rib armor plate hugging waist taper
  const ribPlateGeo = extrudeSym(
    [
      [-0.115, 0.038],
      [0.115, 0.056],
      [0.095, -0.036],
      [-0.105, -0.022]
    ],
    0.05,
    0.014
  );

  // Contoured angular 6-pack abdominal plate
  const abPlate = extrudeSym(
    [
      [-0.122, 0.038],
      [0.122, 0.038],
      [0.102, -0.032],
      [0.0, -0.046],
      [-0.102, -0.032]
    ],
    0.068,
    0.018
  );

  // Sleek hugging armored hip tasset (fauld)
  const tassetPlate = extrudeSym(
    [
      [-0.105, 0.135],
      [0.105, 0.135],
      [0.092, -0.135],
      [0.0, -0.21],
      [-0.092, -0.135]
    ],
    0.036,
    0.014
  );

  // Curved layered shoulder spaulder shell wrapping smoothly over deltoid cap from every angle
  const spaulderGeo = new THREE.SphereGeometry(0.192, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  spaulderGeo.scale(1.16, 0.84, 1.04);

  // Integrated sculpted deltoid muscle dome connecting torso and arm seamlessly
  const deltoidGeo = new THREE.SphereGeometry(0.148, 14, 12);
  deltoidGeo.scale(1.08, 1.12, 1.02);

  // Angular sharp knee poleyn guard
  const kneeGuard = extrudeSym(
    [
      [-0.072, 0.085],
      [0.0, 0.125],
      [0.072, 0.085],
      [0.054, -0.072],
      [0.0, -0.12],
      [-0.054, -0.072]
    ],
    0.068,
    0.018
  );

  // Sleek armored steel-toed combat boot
  const bootShape = extrudeSym(
    [
      [-0.10, 0.09],
      [0.075, 0.09],
      [0.25, 0.015],
      [0.265, -0.062],
      [-0.12, -0.062]
    ],
    0.145,
    0.02
  );
  bootShape.rotateY(-Math.PI * 0.5);
  const soleGeo = new THREE.BoxGeometry(0.165, 0.042, 0.40);

  // Sleeker tactical armored pelvis core
  const pelvisCore = extrudeSym(
    [
      [-0.19, 0.11],
      [0.19, 0.11],
      [0.15, -0.065],
      [0.0, -0.16],
      [-0.15, -0.065]
    ],
    0.20,
    0.025
  );

  // Fierce sculpted V-angled respirator / skull jaw armor mask
  const jawMaskGeo = extrudeSym(
    [
      [-0.14, 0.088],
      [0.14, 0.088],
      [0.108, -0.055],
      [0.0, -0.115],
      [-0.108, -0.055]
    ],
    0.115,
    0.02
  );

  // Sculpted predatory V-brow armor ridge (NOT a flat bar!)
  const browGeo = extrudeSym(
    [
      [-0.145, 0.045],
      [0.0, 0.018],
      [0.145, 0.045],
      [0.135, -0.01],
      [0.0, -0.042],
      [-0.135, -0.01]
    ],
    0.095,
    0.015
  );

  // Swept reaper / assassin hooded cowl silhouette
  const cowlGeo = extrudeSym(
    [
      [-0.22, -0.10],
      [-0.26, 0.16],
      [-0.16, 0.34],
      [0.10, 0.38],
      [0.34, 0.20],
      [0.38, -0.02],
      [0.18, -0.14],
      [-0.08, -0.10]
    ],
    0.34,
    0.032
  );
  cowlGeo.rotateY(Math.PI * 0.5);

  const spikeGeo = new THREE.ConeGeometry(0.036, 0.22, 6);
  const eyeSlitGeo = new THREE.BoxGeometry(0.094, 0.026, 0.064);
  const gorgetGeo = new THREE.CylinderGeometry(0.165, 0.245, 0.15, 18, 1, true);
  const trapGeo = new THREE.CylinderGeometry(0.14, 0.31, 0.20, 16);

  // Tapered sculpted armored vambrace bracer via LatheGeometry
  const vambraceGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.072, -0.14),
      new THREE.Vector2(0.095, -0.04),
      new THREE.Vector2(0.114, 0.10),
      new THREE.Vector2(0.102, 0.14)
    ],
    14
  );

  // Sculpted armored gauntlet fist with angled knuckle crest
  const knuckleGeo = extrudeSym(
    [
      [-0.068, 0.042],
      [0.068, 0.042],
      [0.078, -0.015],
      [0.056, -0.055],
      [-0.056, -0.055],
      [-0.078, -0.015]
    ],
    0.105,
    0.018
  );

  // Sweeping curved warlord horn via TubeGeometry
  const hornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.095, 0.13, 0.02),
    new THREE.Vector3(0.175, 0.30, 0.09),
    new THREE.Vector3(0.105, 0.48, 0.22)
  ]);
  const curvedHornGeo = new THREE.TubeGeometry(hornCurve, 14, 0.036, 10, false);

  sharedGeos = {
    torsoLathe,
    bicepLathe,
    forearmLathe,
    thighLathe,
    calfLathe,
    pecPlateGeo,
    sternumGeo,
    ribPlateGeo,
    abPlate,
    tassetPlate,
    spaulderGeo,
    deltoidGeo,
    kneeGuard,
    bootShape,
    soleGeo,
    spikeGeo,
    jawMaskGeo,
    browGeo,
    eyeSlitGeo,
    pelvisCore,
    gorgetGeo,
    curvedHornGeo,
    cowlGeo,
    trapGeo,
    vambraceGeo,
    knuckleGeo
  };
  return sharedGeos;
}

function makeMeshShared(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function makeMeshOwned(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  disposables: Array<THREE.BufferGeometry | THREE.Material>,
  castShadow = true
): THREE.Mesh {
  disposables.push(geo);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function getSkinColorHex(id: string): string {
  switch (id) {
    case 'razor': return '#466f38';
    case 'butcher': return '#927264';
    case 'viper': return '#222b26';
    case 'grim': return '#9da1ad';
    case 'volt': return '#334155';
    case 'kronos': return '#603e2d';
    case 'spectra': return '#dfb9ac';
    case 'apex': return '#292b36';
    case 'frost': return '#a3bdd4';
    case 'venom': return '#6a7a52';
    case 'wraith': return '#1c152d';
    case 'inferno': return '#2b1613';
    case 'ronin': return '#cfa992';
    case 'valkyrie': return '#e9c8b6';
    case 'titan': return '#212633';
    case 'nyx': return '#2d2040';
    case 'cinder': return '#7c3f2e';
    case 'siren': return '#c4b5cc';
    case 'bastion': return '#475569';
    case 'oracle': return '#5b4372';
    case 'mantis': return '#2b4736';
    case 'drake': return '#7f2424';
    case 'pulse': return '#b9cfd8';
    case 'kage': return '#272730';
    case 'solaris': return '#d9b18c';
    case 'blight': return '#3e4f42';
    case 'goliath': return '#3b4252';
    case 'mirage': return '#b88b61';
    case 'corsair': return '#8e6b56';
    case 'vesper': return '#cfc3cb';
    case 'cobalt': return '#4a5c78';
    case 'zealot': return '#d6c5b3';
    default: return '#9d7c66';
  }
}

function getPrimaryOverrideHex(id: string, resolved: string, isP2Mirror: boolean): string {
  if (isP2Mirror) {
    if (id === 'razor') return '#1e3a5f';
    if (id === 'butcher') return '#3f1d2e';
    if (id === 'viper') return '#1e293b';
    if (id === 'grim') return '#3b1526';
    if (id === 'ronin') return '#1e293b';
    if (id === 'valkyrie') return '#3b0764';
    if (id === 'titan') return '#1e293b';
    if (id === 'nyx') return '#0c4a6e';
    if (id === 'solaris') return '#7c2d12';
    if (id === 'zealot') return '#1e293b';
    if (id === 'goliath') return '#3f2e1e';
  }
  if (id === 'grim') return '#1b1b22';
  if (id === 'razor') return '#a31621';
  if (id === 'butcher') return '#5c171b';
  if (id === 'wraith') return '#3b0764';
  if (id === 'inferno') return '#431407';
  if (id === 'ronin') return '#7f1d1d';
  if (id === 'valkyrie') return '#f1f5f9';
  if (id === 'titan') return '#1c2028';
  if (id === 'nyx') return '#1a182d';
  if (id === 'cinder') return '#7c2d12';
  if (id === 'siren') return '#164e63';
  if (id === 'bastion') return '#1e3a8a';
  if (id === 'oracle') return '#4a044e';
  if (id === 'mantis') return '#14532d';
  if (id === 'drake') return '#7f1d1d';
  if (id === 'pulse') return '#0f766e';
  if (id === 'kage') return '#18181b';
  if (id === 'solaris') return '#fef3c7';
  if (id === 'blight') return '#064e3b';
  if (id === 'goliath') return '#27272a';
  if (id === 'mirage') return '#92400e';
  if (id === 'corsair') return '#1e293b';
  if (id === 'vesper') return '#4c0519';
  if (id === 'cobalt') return '#172554';
  if (id === 'zealot') return '#e2e8f0';
  return resolved;
}

function getWispColorHex(id: string, accentHex: string): string {
  switch (id) {
    case 'butcher':
    case 'razor':
    case 'ronin':
    case 'drake': return '#dc2626';
    case 'inferno':
    case 'kronos':
    case 'cinder':
    case 'corsair': return '#fb923c';
    case 'frost':
    case 'siren': return '#22d3ee';
    case 'venom':
    case 'mantis': return '#84cc16';
    case 'blight': return '#10b981';
    case 'wraith':
    case 'grim':
    case 'kage': return '#a855f7';
    case 'oracle': return '#e879f9';
    case 'volt':
    case 'titan':
    case 'cobalt':
    case 'zealot':
    case 'bastion': return '#38bdf8';
    case 'pulse': return '#2dd4bf';
    case 'valkyrie':
    case 'apex':
    case 'solaris':
    case 'mirage': return '#fde047';
    case 'goliath': return '#f59e0b';
    case 'nyx':
    case 'spectra':
    case 'vesper': return '#f43f5e';
    default: return accentHex;
  }
}

function buildCurvedBladeGeo(length: number, width: number, curve: number, thickness = 0.03): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(curve * 0.45, -length * 0.55, curve, -length);
  shape.lineTo(curve - width * 0.35, -length * 0.88);
  shape.quadraticCurveTo(curve * 0.45 - width, -length * 0.45, -width, -0.02);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.42,
    bevelSize: thickness * 0.48,
    bevelSegments: 1,
    curveSegments: 8
  });
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

function buildWeaponForArm(
  id: string,
  armSide: 'left' | 'right',
  metalMat: THREE.Material,
  accentMat: THREE.Material,
  darkMat: THREE.Material,
  emissiveMat: THREE.Material,
  disposables: Array<THREE.BufferGeometry | THREE.Material>
): THREE.Group | null {
  const g = new THREE.Group();
  const isRight = armSide === 'right';

  if (id === 'razor') {
    // Wrapped lethal steel sais with tapered central blade & sweeping side prongs
    const grip = makeMeshOwned(new THREE.CylinderGeometry(0.032, 0.032, 0.25, 8), darkMat, disposables);
    const guard = makeMeshOwned(new THREE.BoxGeometry(0.28, 0.05, 0.06), accentMat, disposables);
    guard.position.y = -0.11;
    const prong = makeMeshOwned(new THREE.ConeGeometry(0.034, 0.72, 4), metalMat, disposables);
    prong.position.y = -0.46;
    prong.rotation.x = Math.PI;
    const edge = makeMeshOwned(new THREE.BoxGeometry(0.015, 0.55, 0.018), emissiveMat, disposables, false);
    edge.position.set(0, -0.42, 0.028);
    [-0.12, 0.12].forEach((px) => {
      const sideP = makeMeshOwned(new THREE.ConeGeometry(0.018, 0.30, 5), metalMat, disposables);
      sideP.position.set(px, -0.24, 0);
      sideP.rotation.x = Math.PI;
      sideP.rotation.z = px < 0 ? 0.16 : -0.16;
      g.add(sideP);
    });
    g.add(grip, guard, prong, edge);
    g.position.set(0, -0.34, 0.09);
    g.rotation.x = -Math.PI * 0.44;
    return g;
  }

  if (id === 'butcher' && isRight) {
    // Massive serrated notched meat-cleaver with blood fuller & rivets
    const hilt = makeMeshOwned(new THREE.CylinderGeometry(0.042, 0.048, 0.34, 8), darkMat, disposables);
    const pommel = makeMeshOwned(new THREE.OctahedronGeometry(0.065, 0), metalMat, disposables);
    pommel.position.y = 0.17;
    const guard = makeMeshOwned(new THREE.BoxGeometry(0.09, 0.06, 0.28), metalMat, disposables);
    guard.position.y = -0.16;
    const cleaverGeo = extrudeSym(
      [
        [0, 0],
        [0.26, 0.02],
        [0.32, -0.52],
        [0.28, -0.96],
        [0.14, -1.04],
        [0.02, -0.94],
        [0.0, -0.45]
      ],
      0.045,
      0.012
    );
    cleaverGeo.rotateY(Math.PI * 0.5);
    const blade = makeMeshOwned(cleaverGeo, metalMat, disposables);
    blade.position.set(0, -0.66, 0.08);
    const glowEdge = makeMeshOwned(new THREE.BoxGeometry(0.025, 0.90, 0.04), emissiveMat, disposables, false);
    glowEdge.position.set(0, -0.66, 0.22);
    g.add(hilt, pommel, guard, blade, glowEdge);
    g.position.set(0, -0.36, 0.1);
    g.rotation.x = -Math.PI * 0.36;
    return g;
  }

  if (id === 'viper') {
    const hilt = makeMeshOwned(new THREE.CylinderGeometry(0.028, 0.03, 0.22, 8), darkMat, disposables);
    const blade = makeMeshOwned(buildCurvedBladeGeo(0.62, 0.08, 0.12, 0.024), emissiveMat, disposables, false);
    blade.position.set(0, -0.09, 0.03);
    const spine = makeMeshOwned(new THREE.BoxGeometry(0.026, 0.42, 0.035), metalMat, disposables);
    spine.position.set(0, -0.30, -0.01);
    g.add(hilt, blade, spine);
    g.position.set(0, -0.34, 0.08);
    g.rotation.x = -Math.PI * 0.44;
    return g;
  }

  if (id === 'grim' && isRight) {
    // Sculpted reaper scythe: forged iron shaft + curved collar + razor crescent blade welded flush
    const shaft = makeMeshOwned(new THREE.CylinderGeometry(0.032, 0.038, 2.22, 8), darkMat, disposables);
    shaft.position.set(0, 0.50, 0);
    const pommel = makeMeshOwned(new THREE.ConeGeometry(0.055, 0.22, 5), metalMat, disposables);
    pommel.rotation.x = Math.PI;
    pommel.position.set(0, -0.64, 0);
    const collar = makeMeshOwned(new THREE.CylinderGeometry(0.085, 0.072, 0.22, 8), accentMat, disposables);
    collar.position.set(0, 1.54, 0);
    const skullOrn = makeMeshOwned(new THREE.DodecahedronGeometry(0.095, 0), metalMat, disposables);
    skullOrn.position.set(0, 1.66, 0.04);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0.08);
    bladeShape.quadraticCurveTo(0.68, 0.26, 1.24, -0.36);
    bladeShape.quadraticCurveTo(0.72, -0.02, 0, -0.08);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 10
    });
    bladeGeo.rotateY(-Math.PI * 0.5);
    const crescent = makeMeshOwned(bladeGeo, metalMat, disposables);
    crescent.position.set(0.017, 1.56, 0.02);

    const edgeGlow = makeMeshOwned(new THREE.BoxGeometry(0.038, 0.045, 0.92), emissiveMat, disposables, false);
    edgeGlow.position.set(0, 1.50, 0.48);
    edgeGlow.rotation.x = 0.24;

    g.add(shaft, pommel, collar, skullOrn, crescent, edgeGlow);
    g.position.set(0, -0.34, 0.08);
    g.rotation.x = 0.40;
    return g;
  }

  if (id === 'volt') {
    const shell = makeMeshOwned(new THREE.BoxGeometry(0.32, 0.38, 0.34), darkMat, disposables);
    const knuckle = makeMeshOwned(new THREE.BoxGeometry(0.34, 0.14, 0.12), metalMat, disposables);
    knuckle.position.set(0, -0.14, 0.14);
    const core = makeMeshOwned(new THREE.OctahedronGeometry(0.13, 0), emissiveMat, disposables, false);
    core.position.set(0, -0.02, 0.18);
    const ring = makeMeshOwned(new THREE.TorusGeometry(0.18, 0.026, 6, 14), emissiveMat, disposables, false);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.12;
    g.add(shell, knuckle, core, ring);
    g.position.set(0, -0.26, 0.02);
    return g;
  }

  if (id === 'kronos' && isRight) {
    const shaft = makeMeshOwned(new THREE.CylinderGeometry(0.042, 0.05, 1.92, 8), darkMat, disposables);
    shaft.position.set(0, 0.46, 0);
    const head = makeMeshOwned(new THREE.BoxGeometry(0.38, 0.46, 0.68), darkMat, disposables);
    head.position.set(0, 1.32, 0);
    const trim = makeMeshOwned(new THREE.BoxGeometry(0.42, 0.12, 0.72), metalMat, disposables);
    trim.position.set(0, 1.50, 0);
    const moltenCore = makeMeshOwned(new THREE.BoxGeometry(0.40, 0.18, 0.70), emissiveMat, disposables, false);
    moltenCore.position.set(0, 1.32, 0);
    [-0.36, 0.36].forEach((sz) => {
      const sp = makeMeshOwned(new THREE.ConeGeometry(0.09, 0.28, 5), metalMat, disposables);
      sp.position.set(0, 1.32, sz);
      sp.rotation.x = sz > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      g.add(sp);
    });
    g.add(shaft, head, trim, moltenCore);
    g.position.set(0, -0.32, 0.06);
    g.rotation.x = 0.52;
    return g;
  }

  if (id === 'spectra') {
    const hilt = makeMeshOwned(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), darkMat, disposables);
    const tsuba = makeMeshOwned(new THREE.CylinderGeometry(0.095, 0.095, 0.032, 12), accentMat, disposables);
    tsuba.position.y = -0.14;
    const blade = makeMeshOwned(buildCurvedBladeGeo(1.18, 0.075, 0.14, 0.02), metalMat, disposables);
    blade.position.set(0, -0.14, 0.01);
    const glow = makeMeshOwned(buildCurvedBladeGeo(1.14, 0.026, 0.14, 0.024), emissiveMat, disposables, false);
    glow.position.set(0, -0.14, 0.045);
    g.add(hilt, tsuba, blade, glow);
    g.position.set(0, -0.34, 0.08);
    g.rotation.x = isRight ? -Math.PI * 0.34 : -Math.PI * 0.54;
    return g;
  }

  if (id === 'apex') {
    const fist = makeMeshOwned(new THREE.BoxGeometry(0.36, 0.42, 0.4), darkMat, disposables);
    const plate = makeMeshOwned(new THREE.BoxGeometry(0.39, 0.18, 0.42), accentMat, disposables);
    plate.position.y = -0.14;
    const knuckle = makeMeshOwned(new THREE.BoxGeometry(0.34, 0.10, 0.12), emissiveMat, disposables, false);
    knuckle.position.set(0, -0.18, 0.2);
    [-0.1, 0, 0.1].forEach((kx) => {
      const sp = makeMeshOwned(new THREE.ConeGeometry(0.035, 0.16, 4), metalMat, disposables);
      sp.position.set(kx, -0.18, 0.27);
      sp.rotation.x = Math.PI * 0.5;
      g.add(sp);
    });
    g.add(fist, plate, knuckle);
    g.position.set(0, -0.26, 0.02);
    return g;
  }

  if (id === 'frost' && isRight) {
    const shaft = makeMeshOwned(new THREE.CylinderGeometry(0.028, 0.032, 1.95, 8), metalMat, disposables);
    shaft.rotation.x = Math.PI * 0.5;
    shaft.position.set(0, -0.02, 0.28);
    const tip = makeMeshOwned(new THREE.ConeGeometry(0.11, 0.68, 6), emissiveMat, disposables, false);
    tip.rotation.x = Math.PI * 0.5;
    tip.position.set(0, -0.02, 1.46);
    const cross = makeMeshOwned(new THREE.BoxGeometry(0.38, 0.04, 0.09), accentMat, disposables);
    cross.position.set(0, -0.02, 1.12);
    g.add(shaft, tip, cross);
    g.position.set(0, -0.34, 0.06);
    return g;
  }

  if (id === 'venom') {
    const cuff = makeMeshOwned(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 8), darkMat, disposables);
    g.add(cuff);
    for (let c = -1; c <= 1; c++) {
      const claw = makeMeshOwned(new THREE.ConeGeometry(0.028, 0.52, 4), emissiveMat, disposables, false);
      claw.position.set(c * 0.075, -0.26, 0.09);
      claw.rotation.x = Math.PI + 0.18;
      g.add(claw);
    }
    g.position.set(0, -0.3, 0.04);
    return g;
  }

  if (id === 'wraith' && isRight) {
    // Jagged void greatsword with glowing rune core & spiked crossguard
    const hilt = makeMeshOwned(new THREE.CylinderGeometry(0.034, 0.038, 0.36, 8), darkMat, disposables);
    const guard = makeMeshOwned(new THREE.BoxGeometry(0.46, 0.08, 0.1), metalMat, disposables);
    guard.position.y = -0.17;
    const blade = makeMeshOwned(extrudeSym([
      [-0.1, 0], [0.1, 0], [0.13, -0.65], [0.06, -1.16], [0, -1.34], [-0.06, -1.16], [-0.13, -0.65]
    ], 0.04, 0.01), darkMat, disposables);
    blade.position.y = -0.82;
    const runeEdge = makeMeshOwned(new THREE.BoxGeometry(0.24, 1.08, 0.025), emissiveMat, disposables, false);
    runeEdge.position.y = -0.78;
    g.add(hilt, guard, blade, runeEdge);
    g.position.set(0, -0.34, 0.1);
    g.rotation.x = -Math.PI * 0.36;
    return g;
  }

  if (id === 'inferno' && isRight) {
    // Double-headed curved molten war-axe
    const shaft = makeMeshOwned(new THREE.CylinderGeometry(0.042, 0.048, 1.92, 8), darkMat, disposables);
    shaft.position.set(0, 0.48, 0);
    const core = makeMeshOwned(new THREE.OctahedronGeometry(0.2, 0), emissiveMat, disposables, false);
    core.position.set(0, 1.24, 0);
    [-1, 1].forEach((sgn) => {
      const axeGeo = extrudeSym([
        [0, 0.14], [sgn * 0.44, 0.36], [sgn * 0.56, 0], [sgn * 0.44, -0.36], [0, -0.14]
      ], 0.06, 0.016);
      axeGeo.rotateY(Math.PI * 0.5);
      const blade = makeMeshOwned(axeGeo, metalMat, disposables);
      blade.position.set(0, 1.24, sgn * 0.28);
      const glow = makeMeshOwned(new THREE.BoxGeometry(0.075, 0.52, 0.06), emissiveMat, disposables, false);
      glow.position.set(0, 1.24, sgn * 0.5);
      g.add(blade, glow);
    });
    g.add(shaft, core);
    g.position.set(0, -0.32, 0.06);
    g.rotation.x = 0.48;
    return g;
  }

  if (id === 'ronin' && isRight) {
    // Sweeping samurai curved Odachi great-katana with ornate tsuba & crimson-gold edge
    const grip = makeMeshOwned(new THREE.CylinderGeometry(0.03, 0.032, 0.42, 8), darkMat, disposables);
    const tsuba = makeMeshOwned(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 12), accentMat, disposables);
    tsuba.position.y = -0.2;
    const blade = makeMeshOwned(buildCurvedBladeGeo(1.56, 0.088, 0.20, 0.022), metalMat, disposables);
    blade.position.set(0, -0.2, 0.0);
    const edge = makeMeshOwned(buildCurvedBladeGeo(1.52, 0.026, 0.20, 0.026), emissiveMat, disposables, false);
    edge.position.set(0, -0.2, 0.045);
    g.add(grip, tsuba, blade, edge);
    g.position.set(0, -0.34, 0.09);
    g.rotation.x = -Math.PI * 0.34;
    return g;
  }

  if (id === 'valkyrie' && isRight) {
    // Ornate celestial golden halberd lance
    const shaft = makeMeshOwned(new THREE.CylinderGeometry(0.03, 0.032, 2.22, 8), accentMat, disposables);
    shaft.position.set(0, 0.50, 0);
    const head = makeMeshOwned(new THREE.ConeGeometry(0.12, 0.64, 4), emissiveMat, disposables, false);
    head.position.set(0, 1.76, 0);
    [-1, 1].forEach((sgn) => {
      const wingGeo = extrudeSym([[0, 0.2], [sgn * 0.34, 0.08], [sgn * 0.22, -0.22], [0, -0.1]], 0.028, 0.008);
      wingGeo.rotateY(Math.PI * 0.5);
      const blade = makeMeshOwned(wingGeo, metalMat, disposables);
      blade.position.set(0, 1.38, sgn * 0.16);
      g.add(blade);
    });
    g.add(shaft, head);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.42;
    return g;
  }

  if (id === 'titan') {
    // Colossal spiked obsidian wrecking gauntlet with glowing crystal rim & fracture core
    const fist = makeMeshOwned(new THREE.DodecahedronGeometry(0.32, 0), darkMat, disposables);
    const rim = makeMeshOwned(new THREE.TorusGeometry(0.25, 0.045, 6, 12), emissiveMat, disposables, false);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.18;
    const core = makeMeshOwned(new THREE.OctahedronGeometry(0.11, 0), emissiveMat, disposables, false);
    core.position.set(0, -0.02, 0.28);
    [-0.15, 0.15].forEach((sx) => {
      const spike = makeMeshOwned(new THREE.ConeGeometry(0.068, 0.32, 5), metalMat, disposables);
      spike.position.set(sx, -0.1, 0.26);
      spike.rotation.x = Math.PI * 0.5;
      g.add(spike);
    });
    g.add(fist, rim, core);
    g.position.set(0, -0.24, 0.03);
    return g;
  }

  if (id === 'nyx') {
    // Twin angled neon plasma tonfas with razor emitter tips
    const bar = makeMeshOwned(new THREE.BoxGeometry(0.065, 0.78, 0.09), darkMat, disposables);
    bar.position.set(0, -0.12, -0.18);
    bar.rotation.x = Math.PI * 0.48;
    const glowEdge = makeMeshOwned(new THREE.BoxGeometry(0.042, 0.74, 0.042), emissiveMat, disposables, false);
    glowEdge.position.set(0, -0.12, -0.12);
    glowEdge.rotation.x = Math.PI * 0.48;
    const tip = makeMeshOwned(new THREE.ConeGeometry(0.065, 0.34, 4), emissiveMat, disposables, false);
    tip.position.set(0, -0.14, 0.26);
    tip.rotation.x = Math.PI * 0.5;
    g.add(bar, glowEdge, tip);
    g.position.set(0, -0.32, 0.04);
    return g;
  }

  // --- 16 New Fighters' Bespoke Weapons ---
  if (id === 'cinder') {
    const fist = makeMeshOwned(new THREE.BoxGeometry(0.32, 0.34, 0.34), darkMat, disposables);
    const ring = makeMeshOwned(new THREE.TorusGeometry(0.22, 0.045, 6, 14), emissiveMat, disposables, false);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.06;
    const spike = makeMeshOwned(new THREE.ConeGeometry(0.08, 0.28, 5), emissiveMat, disposables, false);
    spike.position.set(0, -0.05, 0.28);
    spike.rotation.x = Math.PI * 0.5;
    g.add(fist, ring, spike);
    g.position.set(0, -0.25, 0.04);
    return g;
  }
  if (id === 'siren' && isRight) {
    const hilt = makeMeshOwned(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 8), darkMat, disposables);
    const forkL = makeMeshOwned(new THREE.BoxGeometry(0.045, 0.85, 0.06), metalMat, disposables);
    forkL.position.set(-0.11, 0.52, 0);
    const forkR = makeMeshOwned(new THREE.BoxGeometry(0.045, 0.85, 0.06), metalMat, disposables);
    forkR.position.set(0.11, 0.52, 0);
    const orb = makeMeshOwned(new THREE.OctahedronGeometry(0.11, 0), emissiveMat, disposables, false);
    orb.position.set(0, 0.65, 0);
    g.add(hilt, forkL, forkR, orb);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.55;
    return g;
  }
  if (id === 'bastion' && !isRight) {
    // Heavy cyber riot tower shield on left arm
    const plate = makeMeshOwned(new THREE.BoxGeometry(0.58, 1.18, 0.12), darkMat, disposables);
    const visor = makeMeshOwned(new THREE.BoxGeometry(0.46, 0.12, 0.14), emissiveMat, disposables, false);
    visor.position.y = 0.28;
    const rim = makeMeshOwned(new THREE.BoxGeometry(0.64, 0.09, 0.15), metalMat, disposables);
    rim.position.y = -0.52;
    g.add(plate, visor, rim);
    g.position.set(-0.08, -0.22, 0.18);
    return g;
  }
  if (id === 'oracle' && isRight) {
    const staff = makeMeshOwned(new THREE.CylinderGeometry(0.032, 0.036, 1.75, 8), metalMat, disposables);
    staff.position.y = 0.42;
    const halo = makeMeshOwned(new THREE.TorusGeometry(0.24, 0.028, 6, 18), emissiveMat, disposables, false);
    halo.position.y = 1.38;
    const star = makeMeshOwned(new THREE.OctahedronGeometry(0.11, 0), emissiveMat, disposables, false);
    star.position.y = 1.38;
    g.add(staff, halo, star);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.35;
    return g;
  }
  if (id === 'mantis') {
    const armBlade = makeMeshOwned(buildCurvedBladeGeo(1.05, 0.12, 0.26, 0.03), emissiveMat, disposables, false);
    armBlade.position.set(0, -0.1, 0.06);
    armBlade.rotation.x = Math.PI * 0.56;
    armBlade.rotation.z = Math.PI * 0.5;
    const mount = makeMeshOwned(new THREE.BoxGeometry(0.18, 0.24, 0.22), darkMat, disposables);
    g.add(mount, armBlade);
    g.position.set(0, -0.26, 0.05);
    return g;
  }
  if (id === 'drake' && isRight) {
    const claw = makeMeshOwned(new THREE.ConeGeometry(0.16, 0.68, 5), darkMat, disposables);
    claw.position.set(0, -0.16, 0.16);
    claw.rotation.x = Math.PI * 0.55;
    const ember = makeMeshOwned(new THREE.SphereGeometry(0.13, 8, 8), emissiveMat, disposables, false);
    ember.position.set(0, -0.16, 0.02);
    g.add(claw, ember);
    g.position.set(0, -0.26, 0.04);
    return g;
  }
  if (id === 'pulse' && isRight) {
    const pod = makeMeshOwned(new THREE.CylinderGeometry(0.16, 0.22, 0.44, 10), metalMat, disposables);
    pod.rotation.x = Math.PI * 0.5;
    const ring = makeMeshOwned(new THREE.TorusGeometry(0.24, 0.035, 6, 16), emissiveMat, disposables, false);
    ring.position.z = 0.24;
    g.add(pod, ring);
    g.position.set(0, -0.26, 0.08);
    return g;
  }
  if (id === 'kage') {
    const hook = makeMeshOwned(buildCurvedBladeGeo(0.68, 0.11, 0.24, 0.026), metalMat, disposables);
    hook.position.set(0, -0.04, 0.14);
    hook.rotation.x = Math.PI * 0.5;
    const link = makeMeshOwned(new THREE.TorusGeometry(0.09, 0.02, 5, 10), emissiveMat, disposables, false);
    link.position.set(0, -0.12, -0.06);
    g.add(hook, link);
    g.position.set(0, -0.28, 0.04);
    return g;
  }
  if (id === 'solaris' && isRight) {
    const shaft = makeMeshOwned(new THREE.CylinderGeometry(0.034, 0.038, 1.82, 8), metalMat, disposables);
    shaft.position.y = 0.48;
    const sunDisc = makeMeshOwned(new THREE.TorusGeometry(0.22, 0.032, 6, 18), emissiveMat, disposables, false);
    sunDisc.position.y = 1.44;
    const lance = makeMeshOwned(new THREE.ConeGeometry(0.075, 0.44, 4), emissiveMat, disposables, false);
    lance.position.y = 1.72;
    g.add(shaft, sunDisc, lance);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.42;
    return g;
  }
  if (id === 'blight' && isRight) {
    const cane = makeMeshOwned(new THREE.CylinderGeometry(0.036, 0.042, 1.55, 8), darkMat, disposables);
    cane.position.y = 0.3;
    const bulb = makeMeshOwned(new THREE.SphereGeometry(0.15, 10, 8), emissiveMat, disposables, false);
    bulb.position.y = 1.15;
    const cage = makeMeshOwned(new THREE.TorusGeometry(0.18, 0.024, 6, 12), metalMat, disposables);
    cage.position.y = 1.15;
    g.add(cane, bulb, cage);
    g.position.set(0, -0.3, 0.08);
    g.rotation.x = 0.44;
    return g;
  }
  if (id === 'goliath') {
    const arm = makeMeshOwned(new THREE.CylinderGeometry(0.18, 0.24, 0.62, 8), darkMat, disposables);
    arm.rotation.x = Math.PI * 0.5;
    const ram = makeMeshOwned(new THREE.BoxGeometry(0.36, 0.36, 0.26), metalMat, disposables);
    ram.position.z = 0.28;
    const glow = makeMeshOwned(new THREE.BoxGeometry(0.28, 0.09, 0.3), emissiveMat, disposables, false);
    glow.position.z = 0.32;
    g.add(arm, ram, glow);
    g.position.set(0, -0.25, 0.04);
    return g;
  }
  if (id === 'mirage' && isRight) {
    const scimitar = makeMeshOwned(buildCurvedBladeGeo(1.18, 0.16, 0.36, 0.032), metalMat, disposables);
    scimitar.position.set(0, 0.06, 0);
    const guard = makeMeshOwned(new THREE.BoxGeometry(0.08, 0.16, 0.36), emissiveMat, disposables, false);
    guard.position.set(0, 0.04, 0);
    g.add(scimitar, guard);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.6;
    return g;
  }
  if (id === 'corsair' && isRight) {
    // Heavy brass arc hand-cannon
    const barrel = makeMeshOwned(new THREE.CylinderGeometry(0.13, 0.17, 0.88, 10), darkMat, disposables);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.z = 0.22;
    const muzzle = makeMeshOwned(new THREE.TorusGeometry(0.145, 0.032, 6, 14), emissiveMat, disposables, false);
    muzzle.position.z = 0.66;
    g.add(barrel, muzzle);
    g.position.set(0, -0.28, 0.08);
    return g;
  }
  if (id === 'vesper' && isRight) {
    const blade = makeMeshOwned(buildCurvedBladeGeo(1.16, 0.1, 0.12, 0.024), emissiveMat, disposables, false);
    blade.position.y = 0.06;
    const cup = makeMeshOwned(new THREE.SphereGeometry(0.12, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), metalMat, disposables);
    cup.rotation.x = Math.PI;
    cup.position.y = 0.08;
    g.add(blade, cup);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.65;
    return g;
  }
  if (id === 'cobalt' && isRight) {
    // Long cobalt rail-sniper carbine
    const body = makeMeshOwned(new THREE.BoxGeometry(0.12, 0.18, 1.38), darkMat, disposables);
    body.position.z = 0.42;
    const rail = makeMeshOwned(new THREE.BoxGeometry(0.05, 0.06, 1.48), emissiveMat, disposables, false);
    rail.position.set(0, 0.06, 0.48);
    const scope = makeMeshOwned(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8), metalMat, disposables);
    scope.rotation.x = Math.PI * 0.5;
    scope.position.set(0, 0.14, 0.25);
    g.add(body, rail, scope);
    g.position.set(0, -0.28, 0.08);
    return g;
  }
  if (id === 'zealot' && isRight) {
    const rod = makeMeshOwned(new THREE.CylinderGeometry(0.036, 0.04, 1.72, 8), metalMat, disposables);
    rod.position.y = 0.42;
    const cross = makeMeshOwned(new THREE.BoxGeometry(0.62, 0.08, 0.08), metalMat, disposables);
    cross.position.y = 1.24;
    const coil = makeMeshOwned(new THREE.OctahedronGeometry(0.12, 0), emissiveMat, disposables, false);
    coil.position.y = 1.36;
    g.add(rod, cross, coil);
    g.position.set(0, -0.32, 0.08);
    g.rotation.x = 0.38;
    return g;
  }

  return null;
}

export function createFighterRig3D(
  def: FighterDefLike,
  skinId: SkinId,
  isP2Mirror: boolean,
  shadowTex: THREE.CanvasTexture,
  slashTex: THREE.CanvasTexture
): FighterRig3D {
  const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];
  const geos = getSharedGeos();
  const pbr = getFighterPBRTextures();

  const palette = resolveSkinPalette(def.color, def.accent, skinId);
  const rawPrimary = skinId === 'classic'
    ? getPrimaryOverrideHex(def.id, palette.color, isP2Mirror)
    : palette.color;

  const primaryColor = new THREE.Color(rawPrimary);
  const accentColor = new THREE.Color(
    isP2Mirror && def.id === 'razor' && skinId === 'classic'
      ? '#38bdf8'
      : def.id === 'grim' && skinId === 'classic'
        ? '#dc2626'
        : palette.accent
  );
  const skinColor = new THREE.Color(getSkinColorHex(def.id));

  // High-contrast MeshPhysicalMaterial PBR suite (woven matte cloth vs satin skin vs gleaming forged steel!)
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: primaryColor,
    map: pbr.clothMap,
    bumpMap: pbr.clothBump,
    bumpScale: 0.055,
    roughness: 0.84,
    metalness: 0.08,
    sheen: 0.62,
    sheenColor: accentColor.clone().lerp(new THREE.Color(0xffffff), 0.35),
    sheenRoughness: 0.62
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    map: pbr.armorMap,
    bumpMap: pbr.armorBump,
    bumpScale: 0.05,
    roughness: 0.28,
    metalness: 0.78,
    clearcoat: 0.68,
    clearcoatRoughness: 0.22
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    map: pbr.skinMap,
    bumpMap: pbr.skinBump,
    bumpScale: 0.044,
    roughness: 0.54,
    metalness: 0.05,
    clearcoat: 0.16,
    clearcoatRoughness: 0.52
  });
  // Lifted gunmetal steel so dark armor gleams with crisp highlights instead of crushing to black!
  const darkArmorMat = new THREE.MeshPhysicalMaterial({
    color: 0x353d50,
    map: pbr.armorMap,
    roughnessMap: pbr.armorRough,
    bumpMap: pbr.armorBump,
    bumpScale: 0.075,
    roughness: 0.34,
    metalness: 0.86,
    clearcoat: 0.44,
    clearcoatRoughness: 0.24
  });
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf0f6,
    map: pbr.metalMap,
    roughnessMap: pbr.metalRough,
    bumpMap: pbr.metalBump,
    bumpScale: 0.055,
    roughness: 0.15,
    metalness: 0.96,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14
  });
  const emissiveMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.2,
    roughness: 0.14,
    metalness: 0.2
  });
  const veinMat = new THREE.MeshPhysicalMaterial({
    color: 0x262c3a,
    map: pbr.armorMap,
    bumpMap: pbr.armorBump,
    bumpScale: 0.068,
    emissive: accentColor,
    emissiveMap: pbr.veinEmissive,
    emissiveIntensity: 0.48,
    roughness: 0.36,
    metalness: 0.82,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28
  });
  const scarMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveMap: pbr.scarEmissive,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(primaryMat, accentMat, skinMat, darkArmorMat, metalMat, emissiveMat, veinMat, scarMat);

  // Sleeker heroic 7.5-head athletic fighting proportions!
  const isHeavy = def.width >= 68;
  const isSlim = def.width <= 56;
  const heightScale = (def.height / 146) * 1.12;
  const widthScale = isHeavy ? 1.24 : isSlim ? 0.96 : 1.07;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // =========================================================================
  // SLEEK PELVIS, WAR-BELT & TIGHT-HUGGING ARMORED HIP TASSETS
  // =========================================================================
  const pelvis = makeMeshShared(geos.pelvisCore, darkArmorMat);
  pelvis.scale.set(widthScale * 1.12, 1.06, widthScale * 0.96);
  pelvis.position.y = 1.00 * heightScale;
  bodyPivot.add(pelvis);

  const belt = makeMeshOwned(new THREE.CylinderGeometry(0.242 * widthScale, 0.252 * widthScale, 0.115, 16), darkArmorMat, disposables);
  belt.scale.set(1.12, 1.0, 0.86);
  belt.position.y = 1.11 * heightScale;
  bodyPivot.add(belt);

  const buckle = makeMeshOwned(new THREE.BoxGeometry(0.145, 0.095, 0.065), accentMat, disposables);
  buckle.position.set(0, 1.11 * heightScale, 0.215 * widthScale);
  bodyPivot.add(buckle);

  // Tightly hugged angled hip tassets
  [-1, 1].forEach((sgn) => {
    const tasset = makeMeshShared(geos.tassetPlate, sgn === 1 ? veinMat : darkArmorMat);
    tasset.position.set(sgn * 0.225 * widthScale, 0.97 * heightScale, 0.05 * widthScale);
    tasset.rotation.set(0.05, sgn * 0.68, sgn * -0.08);
    bodyPivot.add(tasset);

    const trim = makeMeshOwned(new THREE.BoxGeometry(0.19, 0.028, 0.048), accentMat, disposables);
    trim.position.set(0, 0.11, 0.014);
    tasset.add(trim);
  });

  // =========================================================================
  // SCULPTED V-TAPER TORSO, SOLID PECTORAL CUIRASS, RIBS, ABS & TRAPS
  // =========================================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.10 * heightScale;
  bodyPivot.add(torsoGroup);

  const chestSculpt = makeMeshShared(geos.torsoLathe, primaryMat);
  chestSculpt.scale.set(widthScale * 1.02, heightScale * 1.02, widthScale * 0.72);
  torsoGroup.add(chestSculpt);

  // Sculpted trapezius slope connecting head cleanly down into wide shoulders
  const traps = makeMeshShared(geos.trapGeo, darkArmorMat);
  traps.scale.set(widthScale * 0.98, 1.05, widthScale * 0.68);
  traps.position.set(0, 0.68 * heightScale, -0.01);
  torsoGroup.add(traps);

  // Solid closed sculpted Left & Right pectoral cuirass volumes seated cleanly proud of chestSculpt!
  const pecMat = def.id === 'valkyrie' ? accentMat : veinMat;
  [-1, 1].forEach((sgn) => {
    const pec = makeMeshShared(geos.pecPlateGeo, pecMat);
    pec.position.set(sgn * 0.148 * widthScale, 0.505 * heightScale, 0.205 * widthScale);
    pec.scale.set(widthScale * 1.0, heightScale * 0.96, 1.02);
    pec.rotation.set(-0.08, sgn * 0.22, sgn * -0.06);
    torsoGroup.add(pec);

    // Subtle metal bevel collar trim over top clavicle ridge
    const clav = makeMeshOwned(new THREE.BoxGeometry(0.195 * widthScale, 0.026, 0.052), metalMat, disposables);
    clav.position.set(sgn * 0.145 * widthScale, 0.605 * heightScale, 0.215 * widthScale);
    clav.rotation.set(-0.22, sgn * 0.24, sgn * -0.18);
    torsoGroup.add(clav);

    // Slanted lateral rib / serratus plates hugging athletic waist
    for (let r = 0; r < 2; r++) {
      const rib = makeMeshShared(geos.ribPlateGeo, darkArmorMat);
      rib.position.set(sgn * 0.175 * widthScale, (0.315 - r * 0.092) * heightScale, 0.165 * widthScale);
      rib.scale.set(sgn * widthScale * 0.90, 0.94, 0.85);
      rib.rotation.y = sgn * 0.56;
      torsoGroup.add(rib);
    }
  });

  // Armored sternum spine ridge between left & right pectorals
  const sternum = makeMeshShared(geos.sternumGeo, darkArmorMat);
  sternum.position.set(0, 0.435 * heightScale, 0.258 * widthScale);
  sternum.scale.set(widthScale * 0.72, heightScale * 0.92, 0.72);
  torsoGroup.add(sternum);

  // Crisp glowing micro energy core seated flush in the sternum
  const coreGem = makeMeshOwned(new THREE.OctahedronGeometry(0.032 * widthScale, 0), emissiveMat, disposables, false);
  coreGem.position.set(0, 0.50 * heightScale, 0.295 * widthScale);
  coreGem.scale.set(0.88, 1.48, 0.48);
  torsoGroup.add(coreGem);

  // Solid back spinal armored carapace shells seated proud of chestSculpt
  [-1, 1].forEach((sgn) => {
    const bpL = makeMeshShared(geos.pecPlateGeo, darkArmorMat);
    bpL.position.set(sgn * 0.138 * widthScale, 0.50 * heightScale, -0.195 * widthScale);
    bpL.scale.set(widthScale * 0.98, heightScale * 0.98, 0.96);
    bpL.rotation.set(0.08, Math.PI - sgn * 0.22, 0);
    torsoGroup.add(bpL);
  });

  // Subtle razor-thin breathing battle-scar slash across chest armor
  const scarPlane = makeMeshOwned(new THREE.PlaneGeometry(0.32 * widthScale, 0.26 * heightScale), scarMat, disposables, false);
  scarPlane.position.set(0.02, 0.48 * heightScale, 0.305 * widthScale);
  torsoGroup.add(scarPlane);

  // Contoured solid 6-pack abdominal armor plates seated cleanly proud of waist
  for (let a = 0; a < 3; a++) {
    const ab = makeMeshShared(geos.abPlate, a === 1 ? darkArmorMat : veinMat);
    ab.position.set(0, (0.30 - a * 0.084) * heightScale, (0.192 - a * 0.008) * widthScale);
    ab.scale.set(widthScale * (0.94 - a * 0.05), 0.90, 0.72);
    torsoGroup.add(ab);
  }

  // High sculpted armored throat gorget collar
  const gorget = makeMeshShared(geos.gorgetGeo, darkArmorMat);
  gorget.position.set(0, 0.72 * heightScale, 0.0);
  gorget.scale.set(widthScale * 0.88, 1.08, widthScale * 0.80);
  torsoGroup.add(gorget);

  // =========================================================================
  // DISTINCT DANGEROUS BACK SILHOUETTES
  // =========================================================================
  let capeMesh: THREE.Mesh | undefined;
  let leftWingGroup: THREE.Group | undefined;
  let rightWingGroup: THREE.Group | undefined;
  let haloMesh: THREE.Mesh | undefined;

  if (def.id === 'razor') {
    // Segmented armored reptile-ninja dorsal carapace (replaces goofy round ball!)
    const shellCore = makeMeshOwned(
      new THREE.CylinderGeometry(0.25 * widthScale, 0.29 * widthScale, 0.78 * heightScale, 6),
      darkArmorMat,
      disposables
    );
    shellCore.scale.set(1.22, 1.0, 0.48);
    shellCore.position.set(0, 0.39 * heightScale, -0.26 * widthScale);
    torsoGroup.add(shellCore);
    // Overlapping angled armored dorsal ridge plates with crimson trim
    for (let r = 0; r < 3; r++) {
      const scute = makeMeshOwned(
        extrudeSym([
          [-0.22, 0.10], [0.22, 0.10], [0.27, -0.02], [0.16, -0.13], [-0.16, -0.13], [-0.27, -0.02]
        ], 0.06, 0.018),
        r === 1 ? accentMat : darkArmorMat,
        disposables
      );
      scute.scale.set(1.06 - Math.abs(r - 1) * 0.12, 0.92, 0.88);
      scute.position.set(0, (0.58 - r * 0.19) * heightScale, -0.35 * widthScale + Math.abs(r - 1) * 0.02);
      scute.rotation.x = r === 0 ? -0.2 : r === 2 ? 0.22 : 0;
      torsoGroup.add(scute);
    }
    // Cross-chest tactical harness straps seated proud over the cuirass
    [-1, 1].forEach((sgn) => {
      const strap = makeMeshOwned(new THREE.BoxGeometry(0.042, 0.70 * heightScale, 0.042), darkArmorMat, disposables);
      strap.position.set(sgn * 0.055, 0.41 * heightScale, 0.285 * widthScale);
      strap.rotation.z = sgn * 0.56;
      torsoGroup.add(strap);
    });
  } else if (def.id === 'venom') {
    const tank = makeMeshOwned(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 10), emissiveMat, disposables, false);
    tank.position.set(0, 0.38 * heightScale, -0.32);
    const capT = makeMeshOwned(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), darkArmorMat, disposables);
    capT.position.set(0, 0.70 * heightScale, -0.32);
    const capB = makeMeshOwned(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), darkArmorMat, disposables);
    capB.position.set(0, 0.06 * heightScale, -0.32);
    torsoGroup.add(tank, capT, capB);
    // Curved pressurized feeder hoses to shoulders
    [-1, 1].forEach((sgn) => {
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.09, 0.64 * heightScale, -0.30),
        new THREE.Vector3(sgn * 0.30, 0.74 * heightScale, -0.22),
        new THREE.Vector3(sgn * 0.42 * widthScale, 0.58 * heightScale, -0.05)
      ]);
      const hose = makeMeshOwned(new THREE.TubeGeometry(hoseCurve, 10, 0.025, 6, false), darkArmorMat, disposables);
      torsoGroup.add(hose);
    });
  } else if (def.id === 'volt') {
    [-0.19, 0.19].forEach((sx) => {
      const coil = makeMeshOwned(new THREE.CylinderGeometry(0.065, 0.075, 0.62, 8), metalMat, disposables);
      coil.position.set(sx, 0.46 * heightScale, -0.28);
      for (let r = 0; r < 3; r++) {
        const ring = makeMeshOwned(new THREE.TorusGeometry(0.09, 0.016, 6, 12), emissiveMat, disposables, false);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(sx, (0.34 + r * 0.14) * heightScale, -0.28);
        torsoGroup.add(ring);
      }
      const tip = makeMeshOwned(new THREE.OctahedronGeometry(0.09, 0), emissiveMat, disposables, false);
      tip.position.set(sx, 0.80 * heightScale, -0.28);
      torsoGroup.add(coil, tip);
    });
  } else if (def.id === 'valkyrie') {
    // Arched razor-bladed cyber-valkyrie wings with dark armored wing-spar & swept tapered pinions
    [-1, 1].forEach((sgn) => {
      const wg = new THREE.Group();
      wg.position.set(sgn * 0.16, 0.56 * heightScale, -0.22);
      const sparCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sgn * 0.34, 0.28, -0.06),
        new THREE.Vector3(sgn * 0.74, 0.48, -0.18),
        new THREE.Vector3(sgn * 1.12, 0.32, -0.34)
      ]);
      const spar = makeMeshOwned(new THREE.TubeGeometry(sparCurve, 12, 0.032, 6, false), metalMat, disposables, false);
      wg.add(spar);

      const bladeSpecs: Array<[number, number, number, number, number, boolean]> = [
        [sgn * 0.96, 0.12, 0.88, 0.085, sgn * -0.46, false],
        [sgn * 0.82, -0.02, 0.96, 0.09, sgn * -0.56, true],
        [sgn * 0.66, -0.14, 0.88, 0.085, sgn * -0.68, false],
        [sgn * 0.50, -0.22, 0.76, 0.075, sgn * -0.82, true],
        [sgn * 0.36, -0.28, 0.62, 0.065, sgn * -0.96, false]
      ];
      bladeSpecs.forEach(([fx, fy, fl, fw, rz, glow]) => {
        const pinion = makeMeshOwned(
          extrudeSym([
            [-fw * 0.5, fl * 0.48],
            [fw * 0.5, fl * 0.38],
            [0.0, -fl * 0.54]
          ], 0.018, 0.005),
          glow ? emissiveMat : accentMat,
          disposables,
          false
        );
        pinion.position.set(fx, fy, -0.18);
        pinion.rotation.z = rz;
        pinion.rotation.x = 0.12;
        wg.add(pinion);
      });
      wg.rotation.y = sgn * -0.38;
      torsoGroup.add(wg);
      if (sgn === -1) leftWingGroup = wg;
      else rightWingGroup = wg;
    });
  } else if (def.id === 'titan') {
    // Jagged curved obsidian crystal shoulder spires
    [-0.34, -0.14, 0, 0.14, 0.34].forEach((sx, idx) => {
      const h = idx === 2 ? 0.72 : idx === 1 || idx === 3 ? 0.56 : 0.44;
      const spire = makeMeshOwned(new THREE.ConeGeometry(0.095, h, 5), idx % 2 === 0 ? emissiveMat : metalMat, disposables, false);
      spire.position.set(sx, (0.58 + h * 0.35) * heightScale, -0.24);
      spire.rotation.x = -0.38;
      spire.rotation.z = sx * -0.85;
      torsoGroup.add(spire);
    });
  } else if (def.id === 'nyx' || def.id === 'solaris' || def.id === 'oracle') {
    // Dual glowing energy halo rings
    const halo = makeMeshOwned(new THREE.TorusGeometry(def.id === 'solaris' ? 0.62 : 0.48, 0.034, 6, 24), emissiveMat, disposables, false);
    halo.position.set(0, 0.56 * heightScale, -0.26);
    const innerH = makeMeshOwned(new THREE.TorusGeometry(def.id === 'solaris' ? 0.42 : 0.34, 0.018, 6, 18), metalMat, disposables, false);
    halo.add(innerH);
    torsoGroup.add(halo);
    haloMesh = halo;
  } else if (['goliath', 'bastion'].includes(def.id)) {
    // Armored jump-jet / riot turbine backpack
    const pack = makeMeshOwned(new THREE.BoxGeometry(0.56 * widthScale, 0.64 * heightScale, 0.32), darkArmorMat, disposables);
    pack.position.set(0, 0.44 * heightScale, -0.32 * widthScale);
    [-0.18, 0.18].forEach((tx) => {
      const thr = makeMeshOwned(new THREE.CylinderGeometry(0.09, 0.13, 0.32, 8), metalMat, disposables);
      thr.position.set(tx, 0.16 * heightScale, -0.34 * widthScale);
      const glow = makeMeshOwned(new THREE.CircleGeometry(0.09, 10), emissiveMat, disposables, false);
      glow.position.set(tx, -0.01 * heightScale, -0.34 * widthScale);
      glow.rotation.x = Math.PI * 0.5;
      torsoGroup.add(thr, glow);
    });
    torsoGroup.add(pack);
  } else if (['grim', 'wraith', 'spectra', 'apex', 'ronin', 'butcher', 'vesper', 'mirage', 'corsair', 'zealot', 'drake', 'blight', 'kage', 'cobalt'].includes(def.id)) {
    const capeGeo = new THREE.PlaneGeometry(0.84 * widthScale, 1.38 * heightScale, 2, 3);
    const pos = capeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      if (y < -0.3) pos.setY(i, y - (Math.abs(x) < 0.15 ? 0.14 : -0.05));
    }
    capeGeo.computeVertexNormals();
    const capeMat = new THREE.MeshStandardMaterial({
      color: def.id === 'grim' ? 0x16161d : def.id === 'butcher' ? 0x3f1215 : def.id === 'apex' ? accentColor : primaryColor,
      map: pbr.clothMap,
      bumpMap: pbr.clothBump,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.06,
      side: THREE.DoubleSide
    });
    disposables.push(capeMat);
    capeMesh = makeMeshOwned(capeGeo, capeMat, disposables, false);
    capeMesh.position.set(0, 0.02 * heightScale, -0.30 * widthScale);
    capeMesh.rotation.x = 0.24;
    torsoGroup.add(capeMesh);
  }

  // =========================================================================
  // MENACING SCULPTED HEAD, FIERCE BROW, JAW MASK & GLOWING SLIT EYES
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.74 * heightScale;
  torsoGroup.add(headGroup);

  const neck = makeMeshOwned(new THREE.CylinderGeometry(0.115, 0.14, 0.18, 8), skinMat, disposables);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const headRadius = isHeavy ? 0.228 : 0.205;
  const isMaskedHead = ['butcher', 'volt', 'apex', 'inferno', 'venom', 'titan', 'nyx', 'ronin', 'bastion', 'mantis', 'goliath', 'cobalt', 'kage', 'blight', 'pulse'].includes(def.id);
  const head = makeMeshOwned(
    new THREE.SphereGeometry(headRadius, 16, 14),
    def.id === 'grim' ? darkArmorMat : isMaskedHead ? darkArmorMat : skinMat,
    disposables
  );
  head.position.y = 0.23;
  head.scale.set(0.92, 1.12, 1.02);
  headGroup.add(head);

  // Recessed dark ocular socket cavity seated behind glowing eyes (never covering them!)
  const eyeSocketMat = new THREE.MeshBasicMaterial({ color: 0x050508 });
  disposables.push(eyeSocketMat);
  const socketBand = makeMeshOwned(new THREE.BoxGeometry(headRadius * 1.42, 0.064, 0.048), eyeSocketMat, disposables, false);
  socketBand.position.set(0, 0.236, headRadius * 0.72);
  headGroup.add(socketBand);

  // Sculpted predatory V-angled brow armor ridge protruding cleanly over glowing eyes
  const brow = makeMeshShared(geos.browGeo, isMaskedHead ? darkArmorMat : darkArmorMat);
  brow.position.set(0, 0.286, headRadius * 0.80);
  brow.rotation.x = 0.16;
  brow.scale.set((headRadius / 0.2) * 1.08, 1.12, 0.96);
  headGroup.add(brow);

  // Glowing slit eyes/visor + tighter crisp anamorphic eye-flare sprites
  let eyeFlareL: THREE.Sprite | undefined;
  let eyeFlareR: THREE.Sprite | undefined;
  const makeFlare = (x: number, y: number, z: number, scale: number) => {
    const sm = new THREE.SpriteMaterial({
      map: pbr.glowSprite,
      color: accentColor,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    disposables.push(sm);
    const sp = new THREE.Sprite(sm);
    sp.position.set(x, y, z);
    sp.scale.set(scale * 1.38, scale * 0.44, 1);
    headGroup.add(sp);
    return sp;
  };

  if (['volt', 'viper', 'apex', 'nyx', 'bastion', 'cobalt', 'goliath', 'pulse', 'mantis'].includes(def.id)) {
    const visor = makeMeshOwned(new THREE.BoxGeometry(0.31, 0.048, 0.12), emissiveMat, disposables, false);
    visor.position.set(0, 0.236, headRadius * 0.88);
    headGroup.add(visor);
    eyeFlareL = makeFlare(0, 0.236, headRadius * 1.18, 0.26);
  } else {
    [-0.072, 0.072].forEach((ex, i) => {
      const eye = makeMeshShared(geos.eyeSlitGeo, emissiveMat);
      eye.position.set(ex, 0.238, headRadius * 0.92);
      eye.rotation.z = ex < 0 ? -0.24 : 0.24;
      headGroup.add(eye);
      const fl = makeFlare(ex, 0.238, headRadius * 1.16, 0.17);
      if (i === 0) eyeFlareL = fl;
      else eyeFlareR = fl;
    });
  }

  // Lower sculpted respirator / skull jaw armor mask with vertical breathing vents
  if (['butcher', 'grim', 'viper', 'frost', 'ronin', 'nyx', 'titan', 'inferno', 'apex', 'cinder', 'kage', 'blight', 'cobalt', 'bastion', 'goliath', 'drake'].includes(def.id)) {
    const jaw = makeMeshShared(geos.jawMaskGeo, def.id === 'grim' ? metalMat : metalMat);
    jaw.position.set(0, 0.118, headRadius * 0.68);
    jaw.scale.set(headRadius / 0.2, 0.96, 0.94);
    headGroup.add(jaw);
    [-0.055, 0, 0.055].forEach((vx) => {
      const vent = makeMeshOwned(new THREE.BoxGeometry(0.018, 0.075, 0.04), eyeSocketMat, disposables, false);
      vent.position.set(vx, 0.105, headRadius * 1.02);
      headGroup.add(vent);
    });
  }

  // Signature headgear, swept reaper cowls, curved ribbons & warlord horns
  let tailGroup: THREE.Group | undefined;
  if (def.id === 'razor' || def.id === 'spectra') {
    const band = makeMeshOwned(new THREE.CylinderGeometry(headRadius * 1.05, headRadius * 1.05, 0.075, 14), primaryMat, disposables);
    band.position.y = 0.27;
    headGroup.add(band);
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.27, -headRadius * 0.96);
    const tailCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 0, 0),
      new THREE.Vector3(0.14, -0.10, -0.22),
      new THREE.Vector3(0.24, -0.34, -0.38)
    ]);
    const tailCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, -0.02, 0),
      new THREE.Vector3(-0.14, -0.14, -0.20),
      new THREE.Vector3(-0.20, -0.38, -0.32)
    ]);
    const t1 = makeMeshOwned(new THREE.TubeGeometry(tailCurveA, 8, 0.026, 5, false), primaryMat, disposables, false);
    const t2 = makeMeshOwned(new THREE.TubeGeometry(tailCurveB, 8, 0.022, 5, false), accentMat, disposables, false);
    tailGroup.add(t1, t2);
    headGroup.add(tailGroup);
  } else if (['grim', 'viper', 'frost', 'wraith', 'blight', 'oracle', 'kage', 'mirage', 'zealot'].includes(def.id)) {
    // Open-front deep shadowed hooded cowl revealing blazing slit eyes & skull mask cleanly!
    const hoodMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      map: pbr.clothMap,
      bumpMap: pbr.clothBump,
      bumpScale: 0.055,
      roughness: 0.88,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
    disposables.push(hoodMat);
    const hoodShell = makeMeshOwned(
      new THREE.SphereGeometry(headRadius * 1.24, 16, 12, Math.PI * 0.28, Math.PI * 1.44, 0, Math.PI * 0.72),
      hoodMat,
      disposables
    );
    // Rotate opening straight toward +Z (face direction) and pitch slightly back
    hoodShell.rotation.y = Math.PI * 0.5;
    hoodShell.rotation.x = -0.18;
    hoodShell.position.set(0, 0.26, -0.02);
    headGroup.add(hoodShell);
    // Swept pointed reaper hood tail curving menacingly down-back
    const tailPt = makeMeshOwned(new THREE.ConeGeometry(headRadius * 0.72, 0.42, 8), hoodMat, disposables);
    tailPt.position.set(0, 0.30, -headRadius * 1.25);
    tailPt.rotation.x = -1.18;
    headGroup.add(tailPt);
  } else if (['kronos', 'inferno', 'apex', 'titan', 'drake', 'vesper', 'cinder', 'corsair'].includes(def.id)) {
    [-1, 1].forEach((sgn) => {
      const horn = makeMeshShared(geos.curvedHornGeo, ['titan', 'cinder'].includes(def.id) ? emissiveMat : metalMat);
      horn.position.set(sgn * 0.14, 0.34, -0.02);
      horn.scale.set(sgn, 1, 1);
      headGroup.add(horn);
    });
  } else if (def.id === 'ronin') {
    // Authentic layered Samurai Kabuto helmet + flaring shikoro neck flaps + gold kuwagata crest
    const dome = makeMeshOwned(new THREE.SphereGeometry(headRadius * 1.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), darkArmorMat, disposables);
    dome.position.set(0, 0.27, 0);
    const brim = makeMeshOwned(new THREE.CylinderGeometry(headRadius * 1.38, headRadius * 1.92, 0.16, 10, 1, true), darkArmorMat, disposables);
    brim.position.set(0, 0.29, -0.04);
    [-1, 1].forEach((sgn) => {
      const crest = makeMeshOwned(extrudeSym([
        [0, 0], [sgn * 0.06, 0.02], [sgn * 0.26, 0.44], [sgn * 0.16, 0.46], [sgn * -0.02, 0.06]
      ], 0.024, 0.008), accentMat, disposables);
      crest.position.set(sgn * 0.09, 0.50, 0.20);
      headGroup.add(crest);
    });
    headGroup.add(dome, brim);
  } else if (def.id === 'valkyrie') {
    // Winged celestial Valkyrie helm + gilded tiara crest
    [-1, 1].forEach((sgn) => {
      const wing = makeMeshOwned(extrudeSym([
        [0, -0.08], [sgn * 0.26, 0.12], [sgn * 0.34, 0.32], [sgn * 0.12, 0.20], [0, 0.05]
      ], 0.032, 0.008), accentMat, disposables);
      wing.position.set(sgn * 0.24, 0.38, -0.04);
      wing.rotation.y = sgn * -0.35;
      headGroup.add(wing);
    });
    const tiara = makeMeshOwned(new THREE.CylinderGeometry(headRadius * 1.08, headRadius * 1.12, 0.08, 10), accentMat, disposables);
    tiara.position.y = 0.33;
    headGroup.add(tiara);
  } else if (def.id === 'nyx') {
    [-1, 1].forEach((sgn) => {
      const fin = makeMeshOwned(new THREE.ConeGeometry(0.055, 0.36, 4), emissiveMat, disposables, false);
      fin.position.set(sgn * 0.14, 0.46, 0);
      fin.rotation.z = sgn * -0.26;
      headGroup.add(fin);
    });
  }

  // =========================================================================
  // SCULPTED ARMS, LAYERED SPAULDERS, TAPERED VAMBRACES & FORGED WEAPONS
  // =========================================================================
  const shoulderX = 0.345 * widthScale;
  const shoulderY = 0.61 * heightScale;

  const makeArm = (side: 'left' | 'right') => {
    const sgn = side === 'left' ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(sgn * shoulderX, shoulderY, 0);

    // Integrated curved deltoid shoulder muscle cap bridging torso & arm seamlessly
    const delt = makeMeshShared(geos.deltoidGeo, def.id === 'grim' ? primaryMat : darkArmorMat);
    delt.position.set(sgn * 0.015, 0.0, 0);
    delt.scale.set(widthScale * 0.94, 1.0, widthScale * 0.94);
    pivot.add(delt);

    // Curved layered gunmetal shoulder spaulder shell wrapping smoothly over deltoid cap
    const spaulder = makeMeshShared(geos.spaulderGeo, def.id === 'razor' ? accentMat : darkArmorMat);
    spaulder.scale.set(isHeavy ? 1.18 : 1.0, isHeavy ? 1.12 : 0.98, 1.04);
    spaulder.position.set(sgn * 0.055, 0.055, 0);
    spaulder.rotation.y = sgn > 0 ? 0 : Math.PI;
    spaulder.rotation.z = sgn * -0.28;
    pivot.add(spaulder);

    // Secondary accent ridge trim on spaulder edge
    const pSpike = makeMeshShared(geos.spikeGeo, accentMat);
    pSpike.position.set(sgn * 0.19, 0.14, 0);
    pSpike.rotation.z = sgn * -0.96;
    pSpike.scale.set(0.85, isHeavy ? 1.32 : 0.92, 0.85);
    pivot.add(pSpike);

    const upper = makeMeshShared(geos.bicepLathe, def.id === 'grim' ? primaryMat : skinMat);
    upper.scale.set(widthScale * 0.94, heightScale, widthScale * 0.94);
    pivot.add(upper);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.y = -0.37 * heightScale;
    pivot.add(forearmPivot);

    const fore = makeMeshShared(geos.forearmLathe, darkArmorMat);
    fore.scale.set(widthScale * 0.98, heightScale, widthScale * 0.98);
    forearmPivot.add(fore);

    // Tapered sculpted armored vambrace bracer + elbow fin blade
    const bracer = makeMeshShared(geos.vambraceGeo, veinMat);
    bracer.scale.set(widthScale * 0.94, heightScale * 0.92, widthScale * 0.94);
    bracer.position.set(0, -0.18 * heightScale, 0.0);
    forearmPivot.add(bracer);

    const elbowSp = makeMeshShared(geos.spikeGeo, metalMat);
    elbowSp.position.set(sgn * 0.075, -0.02, -0.085);
    elbowSp.rotation.x = -Math.PI * 0.65;
    elbowSp.scale.set(0.68, 0.88, 0.68);
    forearmPivot.add(elbowSp);

    // Sculpted armored gauntlet fist & curled knuckle crest
    const fist = makeMeshShared(geos.knuckleGeo, darkArmorMat);
    fist.scale.set(widthScale * 0.94, 1.04, widthScale * 0.96);
    fist.position.set(0, -0.37 * heightScale, 0.02);
    forearmPivot.add(fist);

    const knuckleCrest = makeMeshOwned(new THREE.BoxGeometry(0.14 * widthScale, 0.032, 0.045), metalMat, disposables);
    knuckleCrest.position.set(0, -0.355 * heightScale, 0.068 * widthScale);
    forearmPivot.add(knuckleCrest);

    const weapon = buildWeaponForArm(def.id, side, metalMat, accentMat, darkArmorMat, emissiveMat, disposables);
    if (weapon) forearmPivot.add(weapon);

    torsoGroup.add(pivot);
    return { pivot, forearmPivot };
  };

  const leftArm = makeArm('left');
  const rightArm = makeArm('right');

  // =========================================================================
  // SCULPTED LEGS, KNEE SPIKES, SHIN GREAVES & STEEL-TOED COMBAT BOOTS
  // =========================================================================
  const makeLeg = (side: 'left' | 'right') => {
    const sgn = side === 'left' ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(sgn * 0.165 * widthScale, 0.96 * heightScale, 0);

    const thigh = makeMeshShared(geos.thighLathe, def.id === 'grim' ? primaryMat : darkArmorMat);
    thigh.scale.set(widthScale * 1.0, heightScale, widthScale * 1.0);
    pivot.add(thigh);

    // Outer thigh tactical strap / holster trim
    const thighTrim = makeMeshOwned(new THREE.CylinderGeometry(0.132 * widthScale, 0.125 * widthScale, 0.055, 14), accentMat, disposables);
    thighTrim.position.y = -0.22 * heightScale;
    pivot.add(thighTrim);

    const shinPivot = new THREE.Group();
    shinPivot.position.y = -0.49 * heightScale;
    pivot.add(shinPivot);

    const knee = makeMeshShared(geos.kneeGuard, darkArmorMat);
    knee.position.set(0, 0.0, 0.115 * widthScale);
    shinPivot.add(knee);

    const kneeSp = makeMeshShared(geos.spikeGeo, accentMat);
    kneeSp.position.set(0, 0.01, 0.175 * widthScale);
    kneeSp.rotation.x = Math.PI * 0.5;
    kneeSp.scale.set(0.55, 0.58, 0.55);
    shinPivot.add(kneeSp);

    const shin = makeMeshShared(geos.calfLathe, primaryMat);
    shin.scale.set(widthScale * 1.02, heightScale, widthScale * 1.02);
    shinPivot.add(shin);

    const greave = makeMeshOwned(new THREE.BoxGeometry(0.128 * widthScale, 0.32 * heightScale, 0.095), darkArmorMat, disposables);
    greave.position.set(0, -0.22 * heightScale, 0.08 * widthScale);
    shinPivot.add(greave);

    const boot = makeMeshShared(geos.bootShape, darkArmorMat);
    boot.position.set(0, -0.44 * heightScale + 0.025, 0.055);
    boot.scale.set(widthScale * 1.0, 1.0, widthScale * 1.02);
    shinPivot.add(boot);

    const sole = makeMeshShared(geos.soleGeo, darkArmorMat);
    sole.position.set(0, -0.44 * heightScale - 0.032, 0.068);
    sole.scale.set(widthScale * 1.0, 1.0, widthScale * 1.0);
    shinPivot.add(sole);

    bodyPivot.add(pivot);
    return { pivot, shinPivot };
  };

  const leftLeg = makeLeg('left');
  const rightLeg = makeLeg('right');

  // =========================================================================
  // DYNAMIC DUAL WEAPON RIBBON TRAILS
  // =========================================================================
  const slashArcGeo = new THREE.RingGeometry(0.56, 1.56, 26, 1, -Math.PI * 0.48, Math.PI * 0.96);
  const slashArcMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    map: slashTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  disposables.push(slashArcGeo, slashArcMat);
  const slashArcMesh = new THREE.Mesh(slashArcGeo, slashArcMat);
  slashArcMesh.position.set(0, 1.32 * heightScale, 0.68);
  slashArcMesh.visible = false;
  root.add(slashArcMesh);

  const trailArcGeo = new THREE.RingGeometry(0.76, 1.72, 22, 1, -Math.PI * 0.56, Math.PI * 0.85);
  const trailArcMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    map: slashTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  disposables.push(trailArcGeo, trailArcMat);
  const trailArcMesh = new THREE.Mesh(trailArcGeo, trailArcMat);
  trailArcMesh.position.set(0, 1.34 * heightScale, 0.60);
  trailArcMesh.visible = false;
  root.add(trailArcMesh);

  // =========================================================================
  // AMBIENT THEME SMOKE / EMBER / MIST WISPS RISING OFF FIGHTER
  // =========================================================================
  const wispCount = 18;
  const wispPos = new Float32Array(wispCount * 3);
  const wispSeeds = new Float32Array(wispCount * 3);
  for (let i = 0; i < wispCount; i++) {
    wispSeeds[i * 3] = (i / wispCount) * Math.PI * 2;
    wispSeeds[i * 3 + 1] = 0.25 + (i % 6) * 0.36;
    wispSeeds[i * 3 + 2] = 0.32 + (i % 3) * 0.16;
    wispPos[i * 3] = Math.cos(wispSeeds[i * 3]) * wispSeeds[i * 3 + 2];
    wispPos[i * 3 + 1] = wispSeeds[i * 3 + 1];
    wispPos[i * 3 + 2] = Math.sin(wispSeeds[i * 3]) * 0.25;
  }
  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute('position', new THREE.BufferAttribute(wispPos, 3));
  const wispMat = new THREE.PointsMaterial({
    map: pbr.wispSprite,
    color: new THREE.Color(getWispColorHex(def.id, palette.accent)),
    size: isHeavy ? 0.36 : 0.28,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(wispGeo, wispMat);
  const wispPoints = new THREE.Points(wispGeo, wispMat);
  root.add(wispPoints);

  // Rage Overdrive ground aura ring
  const rageGeo = new THREE.TorusGeometry(0.98 * widthScale, 0.058, 8, 28);
  const rageRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(rageGeo, rageRingMat);
  const rageRing = new THREE.Mesh(rageGeo, rageRingMat);
  rageRing.rotation.x = Math.PI * 0.5;
  rageRing.position.y = 0.08;
  rageRing.visible = false;
  root.add(rageRing);

  // Equipped Cosmetic Weapon / Limb Aura Ring (vertical swirling energy halo)
  const auraGeo = new THREE.TorusGeometry(0.92 * widthScale, 0.042, 8, 28);
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(auraGeo, auraRingMat);
  const auraRing = new THREE.Mesh(auraGeo, auraRingMat);
  auraRing.position.set(0, 1.15 * heightScale, 0);
  auraRing.visible = false;
  root.add(auraRing);

  // Boss Phase-2 Transformation Floating Rune Crown Halo
  const bossCrownGeo = new THREE.TorusGeometry(1.18 * widthScale, 0.055, 6, 6);
  const bossCrownMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(bossCrownGeo, bossCrownMat);
  const bossCrown = new THREE.Mesh(bossCrownGeo, bossCrownMat);
  bossCrown.position.set(0, 1.68 * heightScale, -0.35);
  bossCrown.visible = false;
  root.add(bossCrown);

  // Block / Parry Hex Shield
  const shieldGeo = new THREE.CylinderGeometry(0.76 * widthScale, 0.76 * widthScale, 1.72 * heightScale, 10, 1, true, -0.75, 1.5);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  disposables.push(shieldGeo, shieldMat);
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 1.15 * heightScale, 0.30);
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Ground contact shadow decal
  const shadowGeo = new THREE.PlaneGeometry(2.05 * widthScale, 1.08 * widthScale);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });
  disposables.push(shadowGeo, shadowMat);
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI * 0.5;
  shadowMesh.position.y = 0.02;

  // Never frustum-cull articulated fighter limbs, weapons, wisps or slash ribbons during fast moves/orbits
  root.traverse((obj) => {
    obj.frustumCulled = false;
  });

  return {
    fighterId: def.id,
    skinId,
    isP2Mirror,
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArmPivot: leftArm.pivot,
    rightArmPivot: rightArm.pivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftLegPivot: leftLeg.pivot,
    rightLegPivot: rightLeg.pivot,
    leftShinPivot: leftLeg.shinPivot,
    rightShinPivot: rightLeg.shinPivot,
    tailGroup,
    capeMesh,
    leftWingGroup,
    rightWingGroup,
    haloMesh,
    slashArcMesh,
    slashArcMat,
    trailArcMesh,
    trailArcMat,
    rageRing,
    rageRingMat,
    auraRing,
    auraRingMat,
    bossCrown,
    bossCrownMat,
    shieldMesh,
    shieldMat,
    shadowMesh,
    shadowMat,
    wispPoints,
    wispSeeds,
    eyeFlareL,
    eyeFlareR,
    primaryMat,
    accentMat,
    skinMat,
    darkArmorMat,
    metalMat,
    emissiveMat,
    veinMat,
    scarMat,
    wispMat,
    heightScale,
    disposables
  };
}

export function updateFighterRig3D(rig: FighterRig3D, f: FighterSnapshot, timeSec: number, isShowcase = false): void {
  const safeTime = Number.isFinite(timeSec) ? timeSec : 0;
  const safeFx = Number.isFinite(f.x) ? f.x : (f.playerNum === 1 ? 340 : 940);
  const safeFy = Number.isFinite(f.y) ? f.y : 610;
  const safeVx = Number.isFinite(f.vx) ? f.vx : 0;
  const safeVy = Number.isFinite(f.vy) ? f.vy : 0;
  const wx = simToWorldX(safeFx);
  const wy = Math.max(0, Math.min(8.5, simToWorldY(safeFy)));
  const facing = f.facing >= 0 ? 1 : -1;
  const isTeleportBlink = Boolean(f.intangible && f.state === 'SPECIAL');

  rig.root.position.set(wx, wy, 0);
  rig.root.rotation.y = isShowcase
    ? (facing > 0 ? 0.42 : -0.42) + Math.sin(safeTime * 0.9 + (f.playerNum === 1 ? 0 : 1.8)) * 0.14
    : (facing > 0 ? Math.PI * 0.39 : -Math.PI * 0.39);
  rig.root.visible = !isTeleportBlink;

  // Ground contact shadow stays anchored directly underneath fighter (subtle during teleport blink)
  const heightFade = Math.max(0.2, 1 - wy * 0.2);
  rig.shadowMesh.position.set(wx, 0.02, 0);
  rig.shadowMesh.scale.set(0.9 + wy * 0.14, 0.9 + wy * 0.14, 1);
  rig.shadowMat.opacity = (isTeleportBlink ? 0.24 : f.state === 'KO' ? 0.6 : 0.9) * heightFade;
  rig.shadowMesh.visible = true;

  // Reset base transforms
  const bp = rig.bodyPivot;
  bp.position.set(0, 0, 0);
  bp.rotation.set(0, 0, 0);
  rig.torsoGroup.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArmPivot.rotation.set(0, 0, 0);
  rig.rightArmPivot.rotation.set(0, 0, 0);
  rig.leftForearmPivot.rotation.set(0, 0, 0);
  rig.rightForearmPivot.rotation.set(0, 0, 0);
  rig.leftLegPivot.rotation.set(0, 0, 0);
  rig.rightLegPivot.rotation.set(0, 0, 0);
  rig.leftShinPivot.rotation.set(0, 0, 0);
  rig.rightShinPivot.rotation.set(0, 0, 0);

  const bob = Math.sin(safeTime * 6.5 + (f.playerNum === 1 ? 0 : 1.7));
  const breath = Math.sin(safeTime * 3.8 + (f.playerNum === 1 ? 0 : 2.1));

  if (rig.tailGroup) {
    rig.tailGroup.rotation.x = Math.sin(safeTime * 9.5) * 0.18 + Math.abs(safeVx) * 0.04;
    rig.tailGroup.rotation.y = Math.cos(safeTime * 5.2) * 0.2;
  }
  if (rig.capeMesh) {
    rig.capeMesh.rotation.x = 0.22 + Math.abs(safeVx) * 0.065 + Math.sin(safeTime * 5.5) * 0.08;
  }
  if (rig.leftWingGroup && rig.rightWingGroup) {
    const flap = Math.sin(safeTime * 3.4) * 0.08;
    rig.leftWingGroup.rotation.y = 0.30 + flap;
    rig.rightWingGroup.rotation.y = -0.30 - flap;
  }
  if (rig.haloMesh) {
    rig.haloMesh.rotation.z = safeTime * 1.4;
  }

  // Update ambient rising smoke/ember/mist wisps
  const wAttr = rig.wispPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
  const wArr = wAttr.array as Float32Array;
  const inRage = isRageActive(f.hp, f.def.maxHp);
  const isSpec = f.state === 'SPECIAL';
  for (let i = 0; i < rig.wispSeeds.length; i += 3) {
    const phase = rig.wispSeeds[i];
    const baseH = rig.wispSeeds[i + 1];
    const rad = rig.wispSeeds[i + 2];
    const life = Math.abs(safeTime * (inRage ? 1.55 : isSpec ? 2.1 : 0.72) + baseH) % 2.4;
    const swirl = phase + safeTime * (inRage ? 1.8 : 0.9);
    wArr[i] = Math.cos(swirl) * (rad + life * 0.18);
    wArr[i + 1] = 0.22 + life * rig.heightScale;
    wArr[i + 2] = Math.sin(swirl) * (rad * 0.65);
  }
  wAttr.needsUpdate = true;
  rig.wispMat.opacity = f.state === 'KO' ? 0.15 : inRage ? 0.76 : isSpec ? 0.85 : isShowcase ? 0.56 : 0.38;

  rig.slashArcMesh.visible = false;
  rig.trailArcMesh.visible = false;
  rig.shieldMesh.visible = false;

  const st = f.state;
  const tick = Number.isFinite(f.stateTick) ? Math.max(0, f.stateTick || 0) : 0;

  if (st === 'KO') {
    const fallT = Math.min(1, tick / 18);
    bp.rotation.x = -fallT * Math.PI * 0.48;
    bp.position.y = -fallT * 0.2;
    rig.leftArmPivot.rotation.z = -0.8 * fallT;
    rig.rightArmPivot.rotation.z = 0.9 * fallT;
    rig.leftLegPivot.rotation.x = 0.2 * fallT;
    rig.rightLegPivot.rotation.x = -0.1 * fallT;
  } else if (st === 'VICTORY') {
    bp.position.y = Math.abs(Math.sin(timeSec * 4)) * 0.04;
    rig.torsoGroup.rotation.x = -0.08;
    rig.rightArmPivot.rotation.x = -2.4 + Math.sin(timeSec * 5) * 0.08;
    rig.rightForearmPivot.rotation.x = -0.25;
    rig.leftArmPivot.rotation.x = -0.5;
    rig.leftArmPivot.rotation.z = -0.45;
    rig.leftLegPivot.rotation.x = -0.2;
    rig.rightLegPivot.rotation.x = 0.2;
  } else if (st === 'CROUCH') {
    bp.position.y = -0.4 * rig.heightScale;
    rig.torsoGroup.rotation.x = 0.28;
    rig.leftLegPivot.rotation.x = -0.78;
    rig.leftShinPivot.rotation.x = 1.2;
    rig.rightLegPivot.rotation.x = -0.68;
    rig.rightShinPivot.rotation.x = 1.1;
    rig.leftArmPivot.rotation.x = -0.75;
    rig.rightArmPivot.rotation.x = -0.9;
  } else if (st === 'HITSTUN') {
    const recoil = Math.min(1, 0.5 + tick * 0.04);
    rig.torsoGroup.rotation.x = -0.36 * recoil;
    rig.headGroup.rotation.x = -0.28;
    rig.leftArmPivot.rotation.x = -0.8;
    rig.leftArmPivot.rotation.z = -0.55;
    rig.rightArmPivot.rotation.x = -0.6;
    rig.rightArmPivot.rotation.z = 0.55;
    rig.leftLegPivot.rotation.x = 0.18;
    rig.rightLegPivot.rotation.x = -0.26;
    bp.position.z = -0.05 * recoil;
  } else if (st === 'BLOCKSTUN' || f.blocking) {
    bp.position.y = -0.1 * rig.heightScale;
    rig.torsoGroup.rotation.x = -0.12;
    rig.leftArmPivot.rotation.x = -1.38;
    rig.leftForearmPivot.rotation.x = -1.25;
    rig.rightArmPivot.rotation.x = -1.28;
    rig.rightForearmPivot.rotation.x = -1.35;
    rig.leftLegPivot.rotation.x = -0.3;
    rig.rightLegPivot.rotation.x = 0.26;
    rig.shieldMesh.visible = true;
    const isParry = (f.parryFlash || 0) > 0;
    rig.shieldMat.color.setHex(isParry ? 0xfef08a : 0x38bdf8);
    rig.shieldMat.opacity = isParry ? 0.65 : 0.26 + Math.sin(timeSec * 20) * 0.06;
  } else if (st === 'ATTACK' || st === 'SPECIAL') {
    const spec = f.attackSpec || { startup: 5, active: 5, recovery: 10 };
    const isHeavy = f.attackType === 'heavy' || f.attackType === 'airHeavy' || st === 'SPECIAL';
    if (tick <= spec.startup) {
      const p = tick / Math.max(1, spec.startup);
      rig.torsoGroup.rotation.y = -0.68 * p;
      rig.torsoGroup.rotation.x = isHeavy ? -0.22 * p : 0.05;
      rig.rightArmPivot.rotation.x = isHeavy ? -2.3 * p : -1.1 * p;
      rig.rightForearmPivot.rotation.x = -0.5;
      rig.leftArmPivot.rotation.x = -0.65;
    } else if (tick <= spec.startup + spec.active) {
      const p = (tick - spec.startup) / Math.max(1, spec.active);
      rig.torsoGroup.rotation.y = 0.72;
      rig.torsoGroup.rotation.x = isHeavy ? 0.34 : 0.22;
      rig.rightArmPivot.rotation.x = isHeavy ? -0.95 + p * 0.5 : -1.52;
      rig.rightForearmPivot.rotation.x = -0.05;
      rig.leftArmPivot.rotation.x = 0.35;
      rig.leftArmPivot.rotation.z = -0.45;
      rig.leftLegPivot.rotation.x = -0.35;
      rig.rightLegPivot.rotation.x = 0.38;

      rig.slashArcMesh.visible = true;
      rig.slashArcMesh.rotation.set(0.18, Math.PI * 0.48, isHeavy ? -0.35 + p * 1.1 : p * 0.8 - 0.3);
      const scaleMul = isHeavy ? 1.48 : 1.12;
      rig.slashArcMesh.scale.set(scaleMul, scaleMul, 1);
      rig.slashArcMat.opacity = Math.max(0.25, 0.96 - p * 0.42);

      // Secondary trailing vapor ribbon slightly offset behind main cleave arc
      rig.trailArcMesh.visible = true;
      rig.trailArcMesh.rotation.set(0.22, Math.PI * 0.48, (isHeavy ? -0.58 + p * 0.9 : p * 0.65 - 0.55));
      rig.trailArcMesh.scale.set(scaleMul * 1.14, scaleMul * 1.14, 1);
      rig.trailArcMat.opacity = Math.max(0.18, 0.62 - p * 0.35);
    } else {
      const p = Math.min(1, (tick - spec.startup - spec.active) / Math.max(1, spec.recovery));
      rig.torsoGroup.rotation.y = 0.72 * (1 - p);
      rig.torsoGroup.rotation.x = 0.24 * (1 - p);
      rig.rightArmPivot.rotation.x = -1.2 * (1 - p * 0.4);
      rig.leftArmPivot.rotation.x = -0.5;
      if (p < 0.45) {
        rig.trailArcMesh.visible = true;
        rig.trailArcMat.opacity = (0.45 - p) * 0.65;
      }
    }
    if (st === 'SPECIAL') {
      const sp = f.specialPose;
      if (!sp) {
        // Default spinning special cleave kept untouched for Razor, Butcher, Viper & Grim
        rig.torsoGroup.rotation.y += Math.sin(tick * 0.8) * 0.35;
        rig.slashArcMesh.visible = true;
        rig.slashArcMesh.scale.set(1.74, 1.74, 1);
        rig.slashArcMat.opacity = 0.92;
        rig.slashArcMesh.rotation.z = tick * 0.48;
        rig.trailArcMesh.visible = true;
        rig.trailArcMesh.scale.set(1.92, 1.92, 1);
        rig.trailArcMat.opacity = 0.56;
        rig.trailArcMesh.rotation.z = -tick * 0.36;
      } else {
        // Suppress generic spinning arcs so each fighter's custom 3D VFX shines cleanly
        rig.slashArcMesh.visible = false;
        rig.trailArcMesh.visible = false;
        if (sp === 'sky_point') {
          bp.position.y = -0.05;
          rig.torsoGroup.rotation.set(-0.14, 0.25, 0);
          rig.headGroup.rotation.x = -0.35;
          rig.rightArmPivot.rotation.set(-3.0, 0, 0.14);
          rig.rightForearmPivot.rotation.set(-0.1, 0, 0);
          rig.leftArmPivot.rotation.set(-0.55, 0, -0.35);
          rig.leftLegPivot.rotation.x = -0.25;
          rig.rightLegPivot.rotation.x = 0.28;
        } else if (sp === 'earth_plant') {
          bp.position.y = -0.26 * rig.heightScale;
          rig.torsoGroup.rotation.set(0.58, 0.12, 0);
          rig.headGroup.rotation.x = -0.28;
          rig.rightArmPivot.rotation.set(-1.35, 0, 0.18);
          rig.rightForearmPivot.rotation.set(-0.3, 0, 0);
          rig.leftArmPivot.rotation.set(-1.32, 0, -0.18);
          rig.leftForearmPivot.rotation.set(-0.3, 0, 0);
          rig.leftLegPivot.rotation.x = -0.82;
          rig.leftShinPivot.rotation.x = 1.05;
          rig.rightLegPivot.rotation.x = 0.48;
          rig.rightShinPivot.rotation.x = 0.62;
        } else if (sp === 'twin_clone') {
          bp.position.y = -0.14 * rig.heightScale;
          rig.torsoGroup.rotation.set(0.18, 0, 0);
          rig.leftArmPivot.rotation.set(-1.18, 0.45, -0.45);
          rig.rightArmPivot.rotation.set(-1.18, -0.45, 0.45);
          rig.leftForearmPivot.rotation.set(-0.75, 0, 0);
          rig.rightForearmPivot.rotation.set(-0.75, 0, 0);
          rig.leftLegPivot.rotation.x = -0.4;
          rig.rightLegPivot.rotation.x = 0.4;
        } else if (sp === 'beam_brace') {
          bp.position.y = -0.18 * rig.heightScale;
          rig.torsoGroup.rotation.set(0.24, 0, 0);
          rig.headGroup.rotation.x = -0.1;
          rig.leftArmPivot.rotation.set(-1.58, 0.18, -0.12);
          rig.rightArmPivot.rotation.set(-1.58, -0.18, 0.12);
          rig.leftForearmPivot.rotation.set(-0.08, 0, 0);
          rig.rightForearmPivot.rotation.set(-0.08, 0, 0);
          rig.leftLegPivot.rotation.x = -0.58;
          rig.leftShinPivot.rotation.x = 0.56;
          rig.rightLegPivot.rotation.x = 0.48;
          rig.rightShinPivot.rotation.x = 0.3;
        } else if (sp === 'cryo_snap') {
          bp.position.y = -0.02;
          rig.torsoGroup.rotation.set(-0.06, -0.42, 0);
          rig.headGroup.rotation.y = 0.42;
          rig.rightArmPivot.rotation.set(-1.55, -0.25, 0.18);
          rig.rightForearmPivot.rotation.set(-0.2, 0, 0);
          rig.leftArmPivot.rotation.set(0.25, 0, -0.42);
        } else if (sp === 'flask_lob') {
          const swing = Math.min(1, tick / 12);
          bp.position.y = -0.08;
          rig.torsoGroup.rotation.set(-0.25 + swing * 0.62, -0.35 + swing * 0.85, 0);
          rig.rightArmPivot.rotation.set(-2.5 + swing * 1.45, 0, 0.2);
          rig.rightForearmPivot.rotation.set(-0.35, 0, 0);
          rig.leftArmPivot.rotation.set(-0.4, 0, -0.5);
        } else if (sp === 'void_levitate') {
          bp.position.y = 0.28 + Math.sin(safeTime * 10) * 0.06;
          rig.torsoGroup.rotation.set(-0.18, 0, 0);
          rig.headGroup.rotation.x = -0.18;
          rig.leftArmPivot.rotation.set(-0.5, 0, -1.25);
          rig.rightArmPivot.rotation.set(-0.5, 0, 1.25);
          rig.leftForearmPivot.rotation.set(-0.25, 0, 0);
          rig.rightForearmPivot.rotation.set(-0.25, 0, 0);
          rig.leftLegPivot.rotation.x = 0.22;
          rig.rightLegPivot.rotation.x = 0.34;
          rig.leftShinPivot.rotation.x = 0.28;
          rig.rightShinPivot.rotation.x = 0.18;
        } else if (sp === 'meteor_call') {
          bp.position.y = -0.06;
          rig.torsoGroup.rotation.set(-0.26, 0, 0);
          rig.headGroup.rotation.x = -0.48;
          rig.leftArmPivot.rotation.set(-2.75, 0, -0.48);
          rig.rightArmPivot.rotation.set(-2.75, 0, 0.48);
          rig.leftForearmPivot.rotation.set(-0.2, 0, 0);
          rig.rightForearmPivot.rotation.set(-0.2, 0, 0);
          rig.leftLegPivot.rotation.x = -0.35;
          rig.rightLegPivot.rotation.x = 0.38;
        } else if (sp === 'blade_dome') {
          const rise = Math.min(1, tick / 10);
          bp.position.y = (-0.28 + rise * 0.24) * rig.heightScale;
          rig.torsoGroup.rotation.set(0.28 * (1 - rise), -0.6 + rise * 1.45, 0);
          rig.rightArmPivot.rotation.set(-1.35, 0.45 * (1 - rise) - 0.55 * rise, 0.3);
          rig.leftArmPivot.rotation.set(-1.1, 0, -0.35);
          rig.leftLegPivot.rotation.x = -0.65 * (1 - rise) - 0.25 * rise;
          rig.rightLegPivot.rotation.x = 0.5;
        } else if (sp === 'sky_hover') {
          bp.position.y = 0.52 + Math.sin(safeTime * 14) * 0.08;
          rig.torsoGroup.rotation.set(0.18, 0.25, 0);
          rig.headGroup.rotation.x = 0.28;
          rig.rightArmPivot.rotation.set(-0.85, 0, 0.45);
          rig.rightForearmPivot.rotation.set(-0.15, 0, 0);
          rig.leftArmPivot.rotation.set(-0.6, 0, -0.65);
          rig.leftLegPivot.rotation.x = -0.2;
          rig.rightLegPivot.rotation.x = 0.42;
          if (rig.leftWingGroup) rig.leftWingGroup.rotation.y = 0.5 + Math.sin(safeTime * 24) * 0.42;
          if (rig.rightWingGroup) rig.rightWingGroup.rotation.y = -0.5 - Math.sin(safeTime * 24) * 0.42;
        } else if (sp === 'slab_slam') {
          const slam = Math.min(1, tick / 12);
          bp.position.y = (-0.26 * slam) * rig.heightScale;
          rig.torsoGroup.rotation.set(-0.35 + slam * 0.88, 0, 0);
          rig.leftArmPivot.rotation.set(-2.6 + slam * 1.75, 0, -0.22);
          rig.rightArmPivot.rotation.set(-2.6 + slam * 1.75, 0, 0.22);
          rig.leftLegPivot.rotation.x = -0.55 * slam;
          rig.leftShinPivot.rotation.x = 0.72 * slam;
          rig.rightLegPivot.rotation.x = 0.45 * slam;
        } else if (sp === 'chakra_whip') {
          const whip = Math.sin(tick * 0.55);
          bp.position.y = -0.06;
          rig.torsoGroup.rotation.set(0.12, whip * 0.95, 0);
          rig.rightArmPivot.rotation.set(-1.35, -0.55 * whip, 0.55);
          rig.leftArmPivot.rotation.set(-1.35, 0.55 * whip, -0.55);
          rig.leftLegPivot.rotation.x = -0.38;
          rig.rightLegPivot.rotation.x = 0.42;
        } else if (sp === 'ember_spin') {
          bp.position.y = -0.08 + Math.abs(Math.sin(safeTime * 16)) * 0.08;
          rig.torsoGroup.rotation.set(0.22, tick * 0.65, 0);
          rig.leftArmPivot.rotation.set(-0.9, 0, -1.25);
          rig.rightArmPivot.rotation.set(-0.9, 0, 1.25);
          rig.leftLegPivot.rotation.x = -0.45;
          rig.rightLegPivot.rotation.x = 0.45;
        } else if (sp === 'sonic_scream') {
          bp.position.y = -0.1;
          rig.torsoGroup.rotation.set(-0.22, 0, 0);
          rig.headGroup.rotation.x = -0.32;
          rig.leftArmPivot.rotation.set(0.35, 0, -0.95);
          rig.rightArmPivot.rotation.set(0.35, 0, 0.95);
          rig.leftLegPivot.rotation.x = -0.48;
          rig.rightLegPivot.rotation.x = 0.52;
        } else if (sp === 'aegis_charge') {
          bp.position.y = -0.22;
          rig.torsoGroup.rotation.set(0.46, -0.22, 0);
          rig.leftArmPivot.rotation.set(-1.45, 0.35, -0.18);
          rig.rightArmPivot.rotation.set(0.45, 0, 0.25);
          rig.leftLegPivot.rotation.x = -0.7;
          rig.leftShinPivot.rotation.x = 0.62;
          rig.rightLegPivot.rotation.x = 0.65;
        } else if (sp === 'star_cast') {
          bp.position.y = 0.14 + Math.sin(safeTime * 10) * 0.05;
          rig.torsoGroup.rotation.set(-0.14, 0, 0);
          rig.headGroup.rotation.x = -0.38;
          rig.leftArmPivot.rotation.set(-2.5, 0, -0.65);
          rig.rightArmPivot.rotation.set(-2.8, 0, 0.35);
          rig.leftLegPivot.rotation.x = 0.18;
          rig.rightLegPivot.rotation.x = 0.32;
        } else if (sp === 'vault_dive') {
          bp.position.y = 0.04;
          rig.torsoGroup.rotation.set(0.68, 0, 0);
          rig.leftArmPivot.rotation.set(-1.85, 0.4, -0.55);
          rig.rightArmPivot.rotation.set(-1.85, -0.4, 0.55);
          rig.leftLegPivot.rotation.x = -0.85;
          rig.rightLegPivot.rotation.x = 0.45;
        } else if (sp === 'wyrm_roar') {
          bp.position.y = -0.16;
          rig.torsoGroup.rotation.set(0.32, 0, 0);
          rig.headGroup.rotation.x = -0.36;
          rig.leftArmPivot.rotation.set(-0.55, 0, -0.85);
          rig.rightArmPivot.rotation.set(-1.55, 0, 0.28);
          rig.leftLegPivot.rotation.x = -0.62;
          rig.rightLegPivot.rotation.x = 0.52;
        } else if (sp === 'nova_clap') {
          const clap = Math.min(1, tick / 10);
          bp.position.y = -0.1;
          rig.torsoGroup.rotation.set(0.18, 0, 0);
          rig.leftArmPivot.rotation.set(-1.45, clap * 0.58, -1.1 + clap * 0.92);
          rig.rightArmPivot.rotation.set(-1.45, -clap * 0.58, 1.1 - clap * 0.92);
          rig.leftLegPivot.rotation.x = -0.35;
          rig.rightLegPivot.rotation.x = 0.35;
        } else if (sp === 'chain_throw') {
          bp.position.y = -0.14;
          rig.torsoGroup.rotation.set(0.14, 0.42, 0);
          rig.rightArmPivot.rotation.set(-1.58, -0.15, 0.12);
          rig.leftArmPivot.rotation.set(-1.58, 0.15, -0.12);
          rig.leftLegPivot.rotation.x = -0.5;
          rig.rightLegPivot.rotation.x = 0.5;
        } else if (sp === 'solar_raise') {
          bp.position.y = 0.22 + Math.sin(safeTime * 12) * 0.04;
          rig.torsoGroup.rotation.set(-0.18, 0, 0);
          rig.headGroup.rotation.x = -0.3;
          rig.rightArmPivot.rotation.set(-2.95, 0, 0.18);
          rig.leftArmPivot.rotation.set(-0.85, 0, -0.78);
        } else if (sp === 'spore_slam') {
          const slam = Math.min(1, tick / 10);
          bp.position.y = -0.26 * slam;
          rig.torsoGroup.rotation.set(0.54 * slam, 0, 0);
          rig.rightArmPivot.rotation.set(-2.2 + slam * 1.4, 0, 0.22);
          rig.leftArmPivot.rotation.set(-1.2, 0, -0.45);
          rig.leftLegPivot.rotation.x = -0.68 * slam;
          rig.leftShinPivot.rotation.x = 0.85 * slam;
        } else if (sp === 'rocket_drop') {
          bp.position.y = 0;
          rig.torsoGroup.rotation.set(0.42, 0, 0);
          rig.leftArmPivot.rotation.set(-2.4, 0, -0.32);
          rig.rightArmPivot.rotation.set(-2.4, 0, 0.32);
          rig.leftLegPivot.rotation.x = -0.55;
          rig.rightLegPivot.rotation.x = 0.28;
        } else if (sp === 'dune_twin') {
          bp.position.y = -0.12;
          rig.torsoGroup.rotation.set(0.12, Math.sin(tick * 0.45) * 0.55, 0);
          rig.leftArmPivot.rotation.set(-1.1, 0, -1.35);
          rig.rightArmPivot.rotation.set(-1.1, 0, 1.35);
          rig.leftLegPivot.rotation.x = -0.4;
          rig.rightLegPivot.rotation.x = 0.4;
        } else if (sp === 'cannon_brace') {
          bp.position.y = -0.16;
          rig.torsoGroup.rotation.set(-0.18, -0.28, 0);
          rig.rightArmPivot.rotation.set(-1.55, -0.12, 0.14);
          rig.leftArmPivot.rotation.set(-1.22, 0.42, -0.24);
          rig.leftLegPivot.rotation.x = -0.62;
          rig.rightLegPivot.rotation.x = 0.55;
        } else if (sp === 'swarm_beckon') {
          bp.position.y = 0.16 + Math.sin(safeTime * 11) * 0.05;
          rig.torsoGroup.rotation.set(-0.18, 0.25, 0);
          rig.leftArmPivot.rotation.set(-1.35, 0, -1.15);
          rig.rightArmPivot.rotation.set(-1.62, 0, 0.72);
          rig.leftLegPivot.rotation.x = 0.22;
          rig.rightLegPivot.rotation.x = 0.36;
        } else if (sp === 'sniper_kneel') {
          bp.position.y = -0.28;
          rig.torsoGroup.rotation.set(0.16, -0.32, 0);
          rig.rightArmPivot.rotation.set(-1.52, -0.05, 0.05);
          rig.leftArmPivot.rotation.set(-1.42, 0.55, -0.18);
          rig.leftLegPivot.rotation.x = -0.95;
          rig.leftShinPivot.rotation.x = 1.25;
          rig.rightLegPivot.rotation.x = 0.65;
          rig.rightShinPivot.rotation.x = 0.9;
        } else if (sp === 'storm_cross') {
          bp.position.y = 0.1;
          rig.torsoGroup.rotation.set(-0.22, 0, 0);
          rig.headGroup.rotation.x = -0.4;
          rig.rightArmPivot.rotation.set(-2.95, 0, 0.25);
          rig.leftArmPivot.rotation.set(-1.55, 0, -1.15);
          rig.leftLegPivot.rotation.x = -0.22;
          rig.rightLegPivot.rotation.x = 0.35;
        }
      }
    }
  } else if (!f.grounded || st === 'JUMP') {
    bp.rotation.x = safeVy < 0 ? -0.14 : 0.16;
    rig.leftLegPivot.rotation.x = -0.68;
    rig.leftShinPivot.rotation.x = 0.88;
    rig.rightLegPivot.rotation.x = 0.28;
    rig.rightShinPivot.rotation.x = 0.48;
    rig.leftArmPivot.rotation.x = -0.95;
    rig.leftArmPivot.rotation.z = -0.32;
    rig.rightArmPivot.rotation.x = -1.15;
    rig.rightArmPivot.rotation.z = 0.26;
  } else if (st === 'WALK' || Math.abs(safeVx) > 0.6) {
    const isDash = Math.abs(safeVx) > 10.5;
    const cycle = safeTime * (isDash ? 18 : 11.5);
    const s = Math.sin(cycle);
    bp.position.y = Math.abs(Math.cos(cycle)) * (isDash ? 0.06 : 0.025) - 0.04;
    rig.torsoGroup.rotation.x = isDash ? 0.38 : 0.16;
    rig.leftLegPivot.rotation.x = s * (isDash ? 0.78 : 0.54);
    rig.rightLegPivot.rotation.x = -s * (isDash ? 0.78 : 0.54);
    rig.leftShinPivot.rotation.x = Math.max(0.06, -s * 0.42);
    rig.rightShinPivot.rotation.x = Math.max(0.06, s * 0.42);
    rig.leftArmPivot.rotation.x = -0.85 - s * 0.38;
    rig.rightArmPivot.rotation.x = -0.75 + s * 0.38;
    rig.leftForearmPivot.rotation.x = -0.9;
    rig.rightForearmPivot.rotation.x = -0.85;
  } else if (isShowcase) {
    // Heroic AAA fighting-game character select stance (twisted torso, coiled legs, raised guard & weapons!)
    const s = f.playerNum === 1 ? 1 : -1;
    bp.position.y = -0.11 + breath * 0.022;
    rig.torsoGroup.rotation.y = s * -0.44;
    rig.torsoGroup.rotation.x = 0.12 + breath * 0.015;
    rig.headGroup.rotation.y = s * 0.38;
    rig.headGroup.rotation.x = 0.12;
    rig.leftLegPivot.rotation.x = -0.36;
    rig.leftLegPivot.rotation.z = -0.14;
    rig.leftShinPivot.rotation.x = 0.38;
    rig.rightLegPivot.rotation.x = 0.30;
    rig.rightLegPivot.rotation.z = 0.14;
    rig.rightShinPivot.rotation.x = 0.28;
    rig.leftArmPivot.rotation.x = -1.16 + bob * 0.032;
    rig.leftArmPivot.rotation.z = -0.34;
    rig.leftForearmPivot.rotation.x = -1.24;
    rig.rightArmPivot.rotation.x = -1.04 - bob * 0.032;
    rig.rightArmPivot.rotation.z = 0.36;
    rig.rightForearmPivot.rotation.x = -0.96;
  } else {
    // Low grounded martial-arts stance (boots anchored solidly on deck!)
    bp.position.y = -0.07 + breath * 0.02;
    rig.torsoGroup.rotation.y = -0.28;
    rig.torsoGroup.rotation.x = 0.12 + breath * 0.02;
    rig.headGroup.rotation.y = 0.25;
    rig.headGroup.rotation.x = 0.08;
    rig.leftLegPivot.rotation.x = -0.36;
    rig.leftShinPivot.rotation.x = 0.36;
    rig.rightLegPivot.rotation.x = 0.30;
    rig.rightShinPivot.rotation.x = 0.26;
    rig.leftArmPivot.rotation.x = -1.06 + bob * 0.05;
    rig.leftArmPivot.rotation.z = -0.20;
    rig.leftForearmPivot.rotation.x = -1.12;
    rig.rightArmPivot.rotation.x = -0.92 - bob * 0.05;
    rig.rightArmPivot.rotation.z = 0.16;
    rig.rightForearmPivot.rotation.x = -0.92;
  }

  // Subtle breathing energy veins & battle scars (bright & fiery during Rage/Special, moody & crisp in idle!)
  const pulseBreath = 0.65 + 0.35 * Math.sin(timeSec * (inRage ? 10 : 3.2) + (f.playerNum === 1 ? 0 : 1.5));
  rig.veinMat.emissive.copy(inRage ? _rageCol : rig.emissiveMat.emissive);
  rig.veinMat.emissiveIntensity = (inRage ? 2.15 : isSpec ? 2.35 : 0.42) * pulseBreath;
  rig.scarMat.emissive.copy(inRage ? _rageCol : rig.emissiveMat.emissive);
  rig.scarMat.emissiveIntensity = (inRage ? 2.4 : isSpec ? 2.6 : 0.65) * pulseBreath;
  rig.scarMat.opacity = (inRage ? 0.94 : 0.26) + 0.18 * pulseBreath;

  if (rig.eyeFlareL) {
    rig.eyeFlareL.material.opacity = f.state === 'KO' ? 0.0 : inRage ? 0.98 : 0.62 + 0.18 * pulseBreath;
  }
  if (rig.eyeFlareR) {
    rig.eyeFlareR.material.opacity = f.state === 'KO' ? 0.0 : inRage ? 0.98 : 0.62 + 0.18 * pulseBreath;
  }

  rig.rageRing.visible = (inRage || Boolean(f.bossPhase2)) && f.state !== 'KO';
  if (rig.rageRing.visible) {
    const pulse = 1 + 0.14 * Math.sin(timeSec * (f.bossPhase2 ? 15 : 12));
    rig.rageRing.scale.set(pulse * (f.bossPhase2 ? 1.24 : 1), pulse * (f.bossPhase2 ? 1.24 : 1), 1);
    rig.rageRingMat.color.setHex(f.bossPhase2 ? 0xf97316 : 0xef4444);
    rig.rageRingMat.opacity = 0.55 + 0.3 * Math.sin(timeSec * 12);
  }

  // Cosmetic Equipped Weapon/Fighter Aura Ring
  const hasAura = Boolean(f.auraColor) && f.state !== 'KO';
  rig.auraRing.visible = hasAura;
  if (hasAura && f.auraColor) {
    rig.auraRingMat.color.set(f.auraColor);
    rig.auraRingMat.opacity = 0.44 + 0.22 * Math.sin(timeSec * 7.5);
    rig.auraRing.rotation.set(Math.sin(timeSec * 2.1) * 0.35, timeSec * 1.9, timeSec * 0.8);
    const asc = 0.96 + Math.sin(timeSec * 6.5) * 0.08 + (st === 'ATTACK' || st === 'SPECIAL' ? 0.18 : 0);
    rig.auraRing.scale.set(asc, asc, 1);
  }

  // Boss Phase-2 Floating Rune Crown & Intensified Glow
  const isP2Boss = Boolean(f.bossPhase2) && f.state !== 'KO';
  rig.bossCrown.visible = isP2Boss;
  if (isP2Boss) {
    rig.bossCrownMat.opacity = 0.72 + 0.24 * Math.sin(timeSec * 9);
    rig.bossCrown.rotation.z = timeSec * 2.4;
    rig.bossCrown.rotation.x = Math.sin(timeSec * 1.6) * 0.25;
    rig.veinMat.emissiveIntensity = Math.max(rig.veinMat.emissiveIntensity, 2.55);
    rig.scarMat.emissiveIntensity = Math.max(rig.scarMat.emissiveIntensity, 2.8);
  }

  if (f.hitFlash > 0) {
    rig.primaryMat.emissive.copy(_white);
    rig.primaryMat.emissiveIntensity = 0.85;
    rig.accentMat.emissive.copy(_white);
    rig.accentMat.emissiveIntensity = 0.85;
    rig.skinMat.emissive.copy(_white);
    rig.skinMat.emissiveIntensity = 0.5;
  } else if ((f.parryFlash || 0) > 0) {
    rig.primaryMat.emissive.copy(_gold);
    rig.primaryMat.emissiveIntensity = 0.72;
    rig.accentMat.emissive.copy(_gold);
    rig.accentMat.emissiveIntensity = 0.82;
    rig.skinMat.emissive.setHex(0);
    rig.skinMat.emissiveIntensity = 0;
  } else if (inRage) {
    const rp = 0.28 + 0.18 * Math.sin(timeSec * 10);
    rig.primaryMat.emissive.copy(_rageCol);
    rig.primaryMat.emissiveIntensity = rp;
    rig.accentMat.emissive.setHex(0);
    rig.accentMat.emissiveIntensity = 0;
    rig.skinMat.emissive.setHex(0);
    rig.skinMat.emissiveIntensity = 0;
  } else {
    rig.primaryMat.emissive.setHex(0);
    rig.primaryMat.emissiveIntensity = 0;
    rig.accentMat.emissive.setHex(0);
    rig.accentMat.emissiveIntensity = 0;
    rig.skinMat.emissive.setHex(0);
    rig.skinMat.emissiveIntensity = 0;
  }
  rig.emissiveMat.emissiveIntensity = inRage ? 2.25 : isSpec ? 2.55 : 1.7;
}

export function disposeFighterRig3D(rig: FighterRig3D): void {
  rig.disposables.forEach((d) => d.dispose());
}
