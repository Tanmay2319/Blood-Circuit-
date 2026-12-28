import * as THREE from 'three';
import { ARENAS, HAZARD_CONFIGS } from './combatMath';
import {
  ArenaId,
  createArenaFloorTextures,
  createChainLinkTexture,
  createCrackDecalTexture,
  createHazardStripeTexture,
  createNeonBillboardTexture,
  createOuterGroundTexture,
  createSignTexture,
  createSkylineWindowTexture,
  createStainDecalTexture,
  createVolumetricConeMaterial,
  getFighterPBRTextures
} from './materials3d';
import { simToWorldX } from './models3d';

export interface ArenaDecalCrack {
  x: number;
  width?: number;
}

export interface ArenaDecalStain {
  x: number;
  rx?: number;
  alpha?: number;
}

export interface ArenaUpdateState {
  timeSec: number;
  crowdHype: number;
  lightningAlpha: number;
  hazardPhase: 'idle' | 'telegraph' | 'active';
  hazardX: number;
  wallHealthLeft: number;
  wallHealthRight: number;
  floorCracks: ArenaDecalCrack[];
  bloodStains: ArenaDecalStain[];
  bossPhase?: number;
}

export interface BuiltArena3D {
  id: ArenaId;
  group: THREE.Group;
  bgColor: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  keyLight: THREE.DirectionalLight;
  rimLightA: THREE.PointLight;
  rimLightB: THREE.PointLight;
  hemiLight: THREE.HemisphereLight;
  baseKeyInt: number;
  baseHemiInt: number;
  wallLeftGroup: THREE.Group;
  wallRightGroup: THREE.Group;
  wallLeftMat: THREE.MeshStandardMaterial;
  wallRightMat: THREE.MeshStandardMaterial;
  hazardGroup: THREE.Group;
  hazardFloorMat: THREE.MeshBasicMaterial;
  hazardBeamMesh: THREE.Mesh;
  hazardBeamMat: THREE.MeshBasicMaterial;
  hazardCoreMesh: THREE.Mesh;
  hazardCoreMat: THREE.MeshBasicMaterial;
  hazardRingMesh: THREE.Mesh;
  hazardRingMat: THREE.MeshBasicMaterial;
  crowdMesh?: THREE.InstancedMesh;
  crowdData?: Array<{ x: number; y: number; z: number; phase: number; scale: number }>;
  weatherPoints?: THREE.Points;
  weatherVelocities?: Float32Array;
  weatherBounds?: { w: number; h: number; d: number };
  dustPoints?: THREE.Points;
  dustVelocities?: Float32Array;
  foundryLavaMat?: THREE.MeshStandardMaterial;
  swayingLanterns?: THREE.Group[];
  driftingClouds?: THREE.Mesh[];
  crackPool: THREE.Mesh[];
  stainPool: THREE.Mesh[];
  swingSpots?: THREE.Group[];
  beamMaterials?: THREE.ShaderMaterial[];
  cryoCoreMats?: THREE.MeshStandardMaterial[];
  cryoMistPlanes?: THREE.Mesh[];
  cryoFlickerLight?: THREE.PointLight;
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
}

const STAGE_LEFT_SIM = 76;
const STAGE_RIGHT_SIM = 1204;
const LEFT_WALL_X = simToWorldX(STAGE_LEFT_SIM) - 0.55;
const RIGHT_WALL_X = simToWorldX(STAGE_RIGHT_SIM) + 0.55;

const _dummyObj = new THREE.Object3D();

export function buildArena3D(arenaId: ArenaId, maxAniso: number, useShadows: boolean): BuiltArena3D {
  const def = ARENAS.find((a) => a.id === arenaId) || ARENAS[0];
  const hzCfg = HAZARD_CONFIGS[arenaId];
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Distinct gritty, high-contrast arena atmosphere palettes
  const theme = {
    pit: {
      bg: 0x050408,
      fog: 0x090508,
      fogDensity: 0.022,
      keyColor: 0xffeed6,
      keyInt: 1.95,
      hemiSky: 0x2f334a,
      hemiGround: 0x1a090b,
      hemiInt: 0.42,
      rimA: 0xdc2626,
      rimB: 0xd97706
    },
    foundry: {
      bg: 0x0b0604,
      fog: 0x140905,
      fogDensity: 0.02,
      keyColor: 0xffcfa0,
      keyInt: 2.05,
      hemiSky: 0x453125,
      hemiGround: 0x3b1506,
      hemiInt: 0.46,
      rimA: 0xea580c,
      rimB: 0xf59e0b
    },
    dock: {
      bg: 0x040b15,
      fog: 0x081728,
      fogDensity: 0.017,
      keyColor: 0xdbeafe,
      keyInt: 1.92,
      hemiSky: 0x3b769e,
      hemiGround: 0x0a1522,
      hemiInt: 0.56,
      rimA: 0x0ea5e9,
      rimB: 0x7dd3fc
    },
    rooftop: {
      bg: 0x06040d,
      fog: 0x0e081c,
      fogDensity: 0.015,
      keyColor: 0xede9fe,
      keyInt: 1.9,
      hemiSky: 0x4338ca,
      hemiGround: 0x1a0a1f,
      hemiInt: 0.5,
      rimA: 0x9333ea,
      rimB: 0xe11d48
    },
    caldera: {
      bg: 0x120503,
      fog: 0x260c05,
      fogDensity: 0.019,
      keyColor: 0xffb37a,
      keyInt: 2.15,
      hemiSky: 0x5c2414,
      hemiGround: 0x4a1204,
      hemiInt: 0.48,
      rimA: 0xea580c,
      rimB: 0xfacc15
    },
    citadel: {
      bg: 0x040914,
      fog: 0x0b1a2e,
      fogDensity: 0.014,
      keyColor: 0xe0f2fe,
      keyInt: 1.95,
      hemiSky: 0x3b82f6,
      hemiGround: 0x0f172a,
      hemiInt: 0.56,
      rimA: 0x38bdf8,
      rimB: 0xf43f5e
    },
    frostfall: {
      bg: 0x04070d,
      fog: 0x09131d,
      fogDensity: 0.018,
      keyColor: 0xe2f3ff,
      keyInt: 2.02,
      hemiSky: 0x2c4e68,
      hemiGround: 0x0b1018,
      hemiInt: 0.54,
      rimA: 0x22d3ee,
      rimB: 0x94a3b8
    }
  }[arenaId];

  // =========================================================================
  // LIGHTING RIG (Cinema 3-Point + Dedicated Hero Front Fill & Strong Rim Separation)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, theme.hemiInt * 1.48);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(theme.keyColor, theme.keyInt * 1.24);
  keyLight.position.set(5.5, 13.5, 11.5);
  keyLight.castShadow = useShadows;
  if (useShadows) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.025;
  }
  group.add(keyLight);

  // Subtle front-3/4 cool hero fill so dark steel armor & fighters' faces NEVER crush to black!
  const heroFill = new THREE.DirectionalLight(0xcbd5e1, 0.92);
  heroFill.position.set(-4.5, 4.2, 12.0);
  group.add(heroFill);

  const rimLightA = new THREE.PointLight(theme.rimA, 48, 28, 1.5);
  rimLightA.position.set(-8.2, 5.8, -4.6);
  group.add(rimLightA);

  const rimLightB = new THREE.PointLight(theme.rimB, 42, 28, 1.5);
  rimLightB.position.set(8.2, 5.8, -4.6);
  group.add(rimLightB);

  const backFill = new THREE.DirectionalLight(theme.rimA, 0.95);
  backFill.position.set(-4, 6, -12);
  group.add(backFill);

  // =========================================================================
  // MAIN COMBAT STAGE DECK (Clearcoat Wet Specular PBR + Extended Horizon)
  // =========================================================================
  const floorTextures = createArenaFloorTextures(arenaId, maxAniso);
  track(floorTextures.colorMap);
  if (floorTextures.roughnessMap) track(floorTextures.roughnessMap);
  if (floorTextures.bumpMap) track(floorTextures.bumpMap);

  const isWetStage = arenaId === 'dock' || arenaId === 'citadel' || arenaId === 'rooftop' || arenaId === 'frostfall';
  const deckMat = track(
    new THREE.MeshPhysicalMaterial({
      map: floorTextures.colorMap,
      roughnessMap: floorTextures.roughnessMap,
      bumpMap: floorTextures.bumpMap,
      bumpScale: 0.055,
      roughness: isWetStage ? 0.24 : 0.44,
      metalness: isWetStage ? 0.52 : 0.46,
      clearcoat: isWetStage ? 0.85 : 0.42,
      clearcoatRoughness: isWetStage ? 0.16 : 0.36
    })
  );
  const deckGeo = track(new THREE.BoxGeometry(20.8, 0.6, 12.2));
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -0.3, 0.9);
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Extended surrounding ground / ocean / lava pit / rooftop expanse fading into fog
  const outerTex = track(createOuterGroundTexture(arenaId, maxAniso));
  const outerMat = track(
    new THREE.MeshStandardMaterial({
      map: outerTex,
      roughness: arenaId === 'dock' || arenaId === 'frostfall' ? 0.2 : 0.85,
      metalness: arenaId === 'dock' || arenaId === 'frostfall' ? 0.58 : 0.2,
      emissive: arenaId === 'foundry' ? 0x7c2d12 : arenaId === 'caldera' ? 0xc2410c : arenaId === 'frostfall' ? 0x083344 : 0x000000,
      emissiveIntensity: arenaId === 'foundry' ? 0.9 : arenaId === 'caldera' ? 1.35 : arenaId === 'frostfall' ? 0.28 : 0
    })
  );
  const outerFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(160, 160)), outerMat);
  outerFloor.rotation.x = -Math.PI * 0.5;
  outerFloor.position.set(0, arenaId === 'foundry' || arenaId === 'caldera' ? -1.45 : arenaId === 'dock' || arenaId === 'frostfall' ? -1.65 : arenaId === 'rooftop' || arenaId === 'citadel' ? -2.2 : -0.68, -22);
  outerFloor.receiveShadow = true;
  group.add(outerFloor);

  // Beveled metallic front stage apron
  const hazardStripeTex = track(createHazardStripeTexture(def.accentHex, maxAniso));
  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x16171d,
      roughness: 0.42,
      metalness: 0.76
    })
  );
  const frontLip = new THREE.Mesh(track(new THREE.BoxGeometry(21.4, 0.24, 0.48)), trimMat);
  frontLip.position.set(0, -0.14, 7.15);
  group.add(frontLip);

  const stripeStripMat = track(new THREE.MeshStandardMaterial({ map: hazardStripeTex, roughness: 0.62, metalness: 0.25 }));
  const stripeStrip = new THREE.Mesh(track(new THREE.BoxGeometry(20.6, 0.22, 0.1)), stripeStripMat);
  stripeStrip.position.set(0, -0.35, 7.0);
  group.add(stripeStrip);

  // Accent LED floor edge strips flanking combat lane
  const ledMat = track(
    new THREE.MeshStandardMaterial({
      color: def.accentHex,
      emissive: def.accentHex,
      emissiveIntensity: 1.5,
      roughness: 0.2
    })
  );
  for (const lz of [-4.25, 3.65]) {
    const led = new THREE.Mesh(track(new THREE.BoxGeometry(18.6, 0.045, 0.09)), ledMat);
    led.position.set(0, 0.015, lz);
    group.add(led);
  }

  // =========================================================================
  // STRUCTURAL STEEL POSTS, DARK CHAIN-LINK CAGE & SIGNAGE (no center post blocking sign!)
  // =========================================================================
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x1c1e26, roughness: 0.42, metalness: 0.84 }));
  const darkIronMat = track(new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.56, metalness: 0.7 }));
  const chainTex = track(createChainLinkTexture(maxAniso));
  const chainMat = track(
    new THREE.MeshBasicMaterial({
      map: chainTex,
      color: 0x52525b,
      transparent: true,
      opacity: arenaId === 'pit' ? 0.36 : 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );

  // Flanking steel cage columns leaving wide clear center sightline
  const postPositions = [-10.0, -5.6, 5.6, 10.0];
  postPositions.forEach((px) => {
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 7.6, 0.42)), steelMat);
    post.position.set(px, 3.8, -4.85);
    post.castShadow = useShadows;
    post.receiveShadow = true;
    group.add(post);

    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.26, 0.82)), darkIronMat);
    base.position.set(px, 0.13, -4.85);
    group.add(base);
  });

  // Back top girder beam
  const topBeam = new THREE.Mesh(track(new THREE.BoxGeometry(21.4, 0.48, 0.56)), darkIronMat);
  topBeam.position.set(0, 7.6, -4.85);
  group.add(topBeam);

  // Overhead volumetric spotlight rig with smooth Fresnel GLSL god-rays (NO hard cone triangles!)
  const swingSpots: THREE.Group[] = [];
  const beamMaterials: THREE.ShaderMaterial[] = [];
  const spotLampMat = track(new THREE.MeshBasicMaterial({ color: 0xfff7ed }));
  const beamGeo = track(new THREE.ConeGeometry(3.2, 9.6, 24, 1, true));
  const beamColA = track(createVolumetricConeMaterial(theme.rimA, 0.28));
  const beamColB = track(createVolumetricConeMaterial(theme.rimB, 0.24));
  beamMaterials.push(beamColA, beamColB);

  [-5.2, 5.2].forEach((sx, idx) => {
    const rig = new THREE.Group();
    rig.position.set(sx, 7.35, -3.2);
    const housing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.42, 0.52, 12)), steelMat);
    rig.add(housing);
    const lens = new THREE.Mesh(track(new THREE.CircleGeometry(0.36, 12)), spotLampMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.y = -0.27;
    rig.add(lens);
    const cone = new THREE.Mesh(beamGeo, idx === 0 ? beamColA : beamColB);
    cone.position.y = -4.8;
    rig.add(cone);
    rig.rotation.x = 0.24;
    rig.rotation.z = idx === 0 ? -0.18 : 0.18;
    group.add(rig);
    swingSpots.push(rig);
  });

  // Back waist barrier & dark chain-link fence panels
  const lowWallMat = track(new THREE.MeshStandardMaterial({ color: 0x121319, roughness: 0.78, metalness: 0.3 }));
  const lowWall = new THREE.Mesh(track(new THREE.BoxGeometry(20.6, 0.95, 0.32)), lowWallMat);
  lowWall.position.set(0, 0.475, -4.85);
  lowWall.receiveShadow = true;
  group.add(lowWall);

  if (arenaId === 'pit' || arenaId === 'foundry') {
    const fence = new THREE.Mesh(track(new THREE.PlaneGeometry(20.0, 5.8)), chainMat);
    fence.position.set(0, 3.9, -4.84);
    group.add(fence);
  }

  // Diegetic arena banner mounted low on the cage backdrop (never colliding with HUD or ASTRA title!)
  const signTex = track(createSignTexture(def.signText, def.accentHex, maxAniso));
  const signFrame = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 1.12, 0.22)), darkIronMat);
  signFrame.position.set(0, 3.55, -5.02);
  group.add(signFrame);
  const signFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: new THREE.Color(def.accentHex),
      emissiveMap: signTex,
      emissiveIntensity: 0.45,
      roughness: 0.45
    })
  );
  const signFace = new THREE.Mesh(track(new THREE.PlaneGeometry(6.55, 0.96)), signFaceMat);
  signFace.position.set(0, 3.55, -4.89);
  group.add(signFace);

  // =========================================================================
  // ARENA-SPECIFIC DEEP 3D ARCHITECTURE & PROPS
  // =========================================================================
  let crowdMesh: THREE.InstancedMesh | undefined;
  let crowdData: Array<{ x: number; y: number; z: number; phase: number; scale: number }> | undefined;
  let weatherPoints: THREE.Points | undefined;
  let weatherVelocities: Float32Array | undefined;
  let weatherBounds: { w: number; h: number; d: number } | undefined;
  let foundryLavaMat: THREE.MeshStandardMaterial | undefined;
  let swayingLanterns: THREE.Group[] | undefined;
  let driftingClouds: THREE.Mesh[] | undefined;
  let cryoCoreMats: THREE.MeshStandardMaterial[] | undefined;
  let cryoMistPlanes: THREE.Mesh[] | undefined;
  let cryoFlickerLight: THREE.PointLight | undefined;

  // Ambient floating dust motes catching arena spotlights in every stage
  const dustCount = 72;
  const dustPos = new Float32Array(dustCount * 3);
  const dustVelocities = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 20;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 6.8;
    dustPos[i * 3 + 2] = -4.2 + Math.random() * 7.8;
    dustVelocities[i * 3] = (Math.random() - 0.5) * 0.28;
    dustVelocities[i * 3 + 1] = 0.08 + Math.random() * 0.16;
    dustVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = track(
    new THREE.PointsMaterial({
      color: arenaId === 'dock' || arenaId === 'frostfall' ? 0xbae6fd : arenaId === 'rooftop' ? 0xe9d5ff : arenaId === 'foundry' ? 0xfed7aa : 0xfef2f2,
      size: 0.085,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  if (arenaId === 'pit') {
    const bleacherMat = track(new THREE.MeshStandardMaterial({ color: 0x0d0c12, roughness: 0.9 }));
    for (let row = 0; row < 3; row++) {
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(36, 1.1, 1.8)), bleacherMat);
      step.position.set(0, 0.8 + row * 1.15, -7.2 - row * 1.9);
      group.add(step);
    }

    const backVault = new THREE.Mesh(track(new THREE.BoxGeometry(48, 18, 1)), bleacherMat);
    backVault.position.set(0, 7.5, -18.5);
    group.add(backVault);

    for (const sx of [-13.5, 13.5]) {
      for (const sz of [-6, -12]) {
        const col = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 14, 1.6)), darkIronMat);
        col.position.set(sx, 6, sz);
        group.add(col);
      }
    }

    // Overhead steel truss crossbars + emergency red cage corner beacons
    for (const tx of [-7.8, 0, 7.8]) {
      const truss = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.18, 6.2)), steelMat);
      truss.position.set(tx, 7.6, -7.6);
      group.add(truss);
    }
    const beaconMat = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    [-10.0, 10.0].forEach((bx) => {
      const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 10, 8)), beaconMat);
      beacon.position.set(bx, 7.98, -4.85);
      group.add(beacon);
    });

    // Two-tone dark cheering spectator silhouettes (body + head) via InstancedMesh
    const count = 56;
    const specGeo = track(new THREE.CapsuleGeometry(0.24, 0.56, 4, 6));
    const specMat = track(new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.88 }));
    crowdMesh = new THREE.InstancedMesh(specGeo, specMat, count);
    crowdData = [];
    for (let i = 0; i < count; i++) {
      const row = i % 3;
      const x = -14.5 + (i / (count - 1)) * 29 + Math.sin(i * 4.1) * 0.3;
      const y = 1.95 + row * 1.15;
      const z = -7.2 - row * 1.9 + Math.cos(i * 2.3) * 0.25;
      crowdData.push({ x, y, z, phase: i * 0.77, scale: 0.86 + (i % 5) * 0.06 });
      _dummyObj.position.set(x, y, z);
      _dummyObj.scale.set(1, crowdData[i].scale, 1);
      _dummyObj.updateMatrix();
      crowdMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    group.add(crowdMesh);

    // Subtle rising crimson pit sparks
    const pCount = 54;
    const pPos = new Float32Array(pCount * 3);
    weatherVelocities = new Float32Array(pCount * 3);
    weatherBounds = { w: 20, h: 8, d: 10 };
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 20;
      pPos[i * 3 + 1] = Math.random() * 8;
      pPos[i * 3 + 2] = -5 + Math.random() * 8;
      weatherVelocities[i * 3] = (Math.random() - 0.5) * 0.4;
      weatherVelocities[i * 3 + 1] = 0.7 + Math.random() * 1.1;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = track(new THREE.PointsMaterial({ color: 0xf87171, size: 0.095, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
    weatherPoints = new THREE.Points(pGeo, pMat);
    group.add(weatherPoints);
  } else if (arenaId === 'foundry') {
    const slagMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff6b00,
        emissive: 0xff4500,
        emissiveIntensity: 2.0,
        roughness: 0.3
      })
    );
    foundryLavaMat = slagMat;
    const channel = new THREE.Mesh(track(new THREE.PlaneGeometry(42, 7.5)), slagMat);
    channel.rotation.x = -Math.PI * 0.5;
    channel.position.set(0, -1.12, -8.5);
    group.add(channel);

    [-8.5, 0, 8.5].forEach((bx, idx) => {
      const silo = new THREE.Mesh(track(new THREE.CylinderGeometry(1.9, 2.2, 11, 14)), darkIronMat);
      silo.position.set(bx, 4.8, -11.5);
      group.add(silo);
      const glowBand = new THREE.Mesh(track(new THREE.CylinderGeometry(1.96, 1.96, 0.55, 14)), slagMat);
      glowBand.position.set(bx, 2.2 + idx * 0.5, -11.5);
      group.add(glowBand);

      const stream = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.28, 5.2, 8)), slagMat);
      stream.position.set(bx, 1.4, -9.2);
      group.add(stream);
    });

    [6.6, 8.2].forEach((py) => {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 34, 10)), steelMat);
      pipe.rotation.z = Math.PI * 0.5;
      pipe.position.set(0, py, -7.8);
      group.add(pipe);
    });

    const eCount = 100;
    const ePos = new Float32Array(eCount * 3);
    weatherVelocities = new Float32Array(eCount * 3);
    weatherBounds = { w: 22, h: 9, d: 10 };
    for (let i = 0; i < eCount; i++) {
      ePos[i * 3] = (Math.random() - 0.5) * 22;
      ePos[i * 3 + 1] = Math.random() * 8.5;
      ePos[i * 3 + 2] = -6 + Math.random() * 8;
      weatherVelocities[i * 3] = (Math.random() - 0.5) * 0.8;
      weatherVelocities[i * 3 + 1] = 1.4 + Math.random() * 2.2;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const eGeo = track(new THREE.BufferGeometry());
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    const eMat = track(new THREE.PointsMaterial({ color: 0xfb923c, size: 0.14, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    weatherPoints = new THREE.Points(eGeo, eMat);
    group.add(weatherPoints);
  } else if (arenaId === 'dock') {
    const containerColors = [0x1e3a8a, 0x1e293b, 0x115e59, 0x334155];
    const placements = [
      { x: -11.5, y: 1.15, z: -8.2, ry: 0.16, c: 0 },
      { x: -11.2, y: 3.45, z: -8.6, ry: -0.05, c: 1 },
      { x: 11.4, y: 1.15, z: -8.0, ry: -0.18, c: 2 },
      { x: 11.1, y: 3.45, z: -8.5, ry: 0.08, c: 3 },
      { x: 0, y: 1.15, z: -12.5, ry: 0.04, c: 1 }
    ];
    placements.forEach((p) => {
      const mat = track(new THREE.MeshStandardMaterial({ color: containerColors[p.c], roughness: 0.65, metalness: 0.38 }));
      const box = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 2.3, 2.4)), mat);
      box.position.set(p.x, p.y, p.z);
      box.rotation.y = p.ry;
      group.add(box);
    });

    const iceMat = track(new THREE.MeshStandardMaterial({ color: 0x265270, roughness: 0.25, metalness: 0.22 }));
    [-24, -12, 4, 18, 30].forEach((mx, i) => {
      const peak = new THREE.Mesh(track(new THREE.ConeGeometry(6.5 + (i % 2) * 3, 12 + (i % 3) * 4, 5)), iceMat);
      peak.position.set(mx, 4.2, -32 - (i % 2) * 8);
      peak.rotation.y = i * 0.8;
      group.add(peak);
    });

    // Overhead shipping gantry crane arch + subtle arctic aurora glow strip
    const craneMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.72 }));
    const craneBeam = new THREE.Mesh(track(new THREE.BoxGeometry(30, 0.75, 0.8)), craneMat);
    craneBeam.position.set(0, 8.6, -10.5);
    group.add(craneBeam);
    [-12.5, 12.5].forEach((cx) => {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 10, 0.8)), craneMat);
      leg.position.set(cx, 3.8, -10.5);
      group.add(leg);
    });
    const auroraMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    const aurora = new THREE.Mesh(track(new THREE.PlaneGeometry(58, 7.5)), auroraMat);
    aurora.position.set(0, 12.2, -36);
    aurora.rotation.z = -0.05;
    group.add(aurora);

    const sCount = 150;
    const sPos = new Float32Array(sCount * 3);
    weatherVelocities = new Float32Array(sCount * 3);
    weatherBounds = { w: 26, h: 10, d: 12 };
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 26;
      sPos[i * 3 + 1] = Math.random() * 10;
      sPos[i * 3 + 2] = -7 + Math.random() * 10;
      weatherVelocities[i * 3] = 0.6 + Math.random() * 0.7;
      weatherVelocities[i * 3 + 1] = -1.8 - Math.random() * 1.4;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const sGeo = track(new THREE.BufferGeometry());
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = track(new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.11, transparent: true, opacity: 0.82, depthWrite: false }));
    weatherPoints = new THREE.Points(sGeo, sMat);
    group.add(weatherPoints);
  } else if (arenaId === 'rooftop') {
    const winTex = track(createSkylineWindowTexture('#c084fc', maxAniso));
    const bldgMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0e0b1a,
        map: winTex,
        emissive: 0xffffff,
        emissiveMap: winTex,
        emissiveIntensity: 0.65,
        roughness: 0.68,
        metalness: 0.25
      })
    );
    const towerSpecs = [
      [-22, 18, -22, 5.5, 4.8],
      [-15, 24, -26, 6.2, 5.2],
      [-9, 16, -20, 4.4, 4.2],
      [-3, 29, -30, 6.8, 5.8],
      [4, 21, -24, 5.0, 4.5],
      [11, 26, -28, 6.4, 5.0],
      [17, 17, -21, 5.0, 4.6],
      [24, 22, -26, 6.0, 5.2]
    ];
    towerSpecs.forEach(([x, h, z, w, d], i) => {
      const tower = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), bldgMat);
      tower.position.set(x, h * 0.5 - 4, z);
      group.add(tower);
      const beacon = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.24, 8, 6)),
        track(new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf43f5e : 0xa855f7 }))
      );
      beacon.position.set(x, h - 3.7, z);
      group.add(beacon);
    });

    // Glowing neon cyber billboards flanking the rooftop skyline
    const bbTexA = track(createNeonBillboardTexture('CYBER', 'SECTOR 09', '#38bdf8', maxAniso));
    const bbMatA = track(
      new THREE.MeshStandardMaterial({
        map: bbTexA,
        emissive: 0xffffff,
        emissiveMap: bbTexA,
        emissiveIntensity: 1.05,
        roughness: 0.35
      })
    );
    const bbA = new THREE.Mesh(track(new THREE.PlaneGeometry(6.6, 3.3)), bbMatA);
    bbA.position.set(-10.8, 7.2, -16.2);
    bbA.rotation.y = 0.28;
    group.add(bbA);

    const bbTexB = track(createNeonBillboardTexture('BLOOD CIRCUIT', 'UNDERGROUND', '#f43f5e', maxAniso));
    const bbMatB = track(
      new THREE.MeshStandardMaterial({
        map: bbTexB,
        emissive: 0xffffff,
        emissiveMap: bbTexB,
        emissiveIntensity: 1.05,
        roughness: 0.35
      })
    );
    const bbB = new THREE.Mesh(track(new THREE.PlaneGeometry(6.6, 3.3)), bbMatB);
    bbB.position.set(10.8, 7.8, -16.6);
    bbB.rotation.y = -0.28;
    group.add(bbB);

    const rCount = 200;
    const rPos = new Float32Array(rCount * 3);
    weatherVelocities = new Float32Array(rCount * 3);
    weatherBounds = { w: 26, h: 11, d: 12 };
    for (let i = 0; i < rCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 26;
      rPos[i * 3 + 1] = Math.random() * 11;
      rPos[i * 3 + 2] = -6 + Math.random() * 10;
      weatherVelocities[i * 3] = -2.4;
      weatherVelocities[i * 3 + 1] = -14.5 - Math.random() * 4;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const rGeo = track(new THREE.BufferGeometry());
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    const rMat = track(new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.08, transparent: true, opacity: 0.68, depthWrite: false }));
    weatherPoints = new THREE.Points(rGeo, rMat);
    group.add(weatherPoints);
  } else if (arenaId === 'caldera') {
    // Active Volcanic Caldera Altar: jagged basalt monoliths, molten caldera moat, pulsing lava fissures & ash storm
    const magmaMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff5500,
        emissive: 0xff3b00,
        emissiveIntensity: 2.35,
        roughness: 0.25
      })
    );
    foundryLavaMat = magmaMat;

    const basaltMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a1210,
        roughness: 0.82,
        metalness: 0.24
      })
    );

    // Molten lava river & encircling volcanic glow ring behind the altar
    const lavaLake = new THREE.Mesh(track(new THREE.PlaneGeometry(58, 18)), magmaMat);
    lavaLake.rotation.x = -Math.PI * 0.5;
    lavaLake.position.set(0, -1.05, -12.5);
    group.add(lavaLake);

    const volcanoRim = new THREE.Mesh(track(new THREE.ConeGeometry(28, 18, 9, 1, true)), basaltMat);
    volcanoRim.position.set(0, 7.2, -32);
    volcanoRim.rotation.x = Math.PI;
    group.add(volcanoRim);

    // Distant volcanic crater glow peak
    const craterPeak = new THREE.Mesh(track(new THREE.ConeGeometry(14, 15, 7)), basaltMat);
    craterPeak.position.set(0, 5.2, -28);
    group.add(craterPeak);
    const craterGlow = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 4.2, 0.8, 10)), magmaMat);
    craterGlow.position.set(0, 12.6, -28);
    group.add(craterGlow);

    // Jagged towering obsidian basalt monoliths flanking the altar
    const monoSpecs: Array<[number, number, number, number, number]> = [
      [-11.8, 3.8, -8.5, 1.5, 9.2],
      [-7.2, 2.8, -10.8, 1.2, 7.2],
      [7.4, 3.0, -10.6, 1.3, 7.6],
      [11.9, 4.0, -8.4, 1.6, 9.8],
      [-15.6, 4.4, -14.0, 2.0, 12.0],
      [15.6, 4.4, -14.0, 2.0, 12.0]
    ];
    monoSpecs.forEach(([x, y, z, w, h], idx) => {
      const mono = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.55, w, h, 6)), basaltMat);
      mono.position.set(x, y, z);
      mono.rotation.z = idx % 2 === 0 ? 0.08 : -0.08;
      mono.rotation.y = idx * 0.6;
      group.add(mono);

      // Glowing magma rune band etched around each monolith
      const rune = new THREE.Mesh(track(new THREE.TorusGeometry(w * 0.82, 0.075, 6, 6)), magmaMat);
      rune.rotation.x = Math.PI * 0.5;
      rune.position.set(x, 2.6 + (idx % 3) * 0.7, z);
      group.add(rune);
    });

    // Twin flaming braziers flanking the rear stage corners
    [-6.2, 6.2].forEach((bx) => {
      const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 0.42, 0.7, 8)), steelMat);
      bowl.position.set(bx, 1.35, -5.8);
      group.add(bowl);
      const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.36, 1.1, 8)), darkIronMat);
      stand.position.set(bx, 0.55, -5.8);
      group.add(stand);
      const flame = new THREE.Mesh(track(new THREE.ConeGeometry(0.52, 1.25, 7)), magmaMat);
      flame.position.set(bx, 2.25, -5.8);
      group.add(flame);
    });

    // Rising incandescent ash & embers storm
    const aCount = 190;
    const aPos = new Float32Array(aCount * 3);
    weatherVelocities = new Float32Array(aCount * 3);
    weatherBounds = { w: 26, h: 10.5, d: 12 };
    for (let i = 0; i < aCount; i++) {
      aPos[i * 3] = (Math.random() - 0.5) * 26;
      aPos[i * 3 + 1] = Math.random() * 10;
      aPos[i * 3 + 2] = -7 + Math.random() * 10;
      weatherVelocities[i * 3] = (Math.random() - 0.5) * 1.4;
      weatherVelocities[i * 3 + 1] = 1.6 + Math.random() * 2.8;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const aGeo = track(new THREE.BufferGeometry());
    aGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3));
    const aMat = track(new THREE.PointsMaterial({ color: 0xfdba74, size: 0.145, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }));
    weatherPoints = new THREE.Points(aGeo, aMat);
    group.add(weatherPoints);
  } else if (arenaId === 'citadel') {
    // Sky Citadel: storm-lashed mountain shrine, crimson torii gates, swaying lanterns, drifting clouds & slanted rain
    const toriiMat = track(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48, metalness: 0.2 }));
    const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x243044, roughness: 0.72, metalness: 0.18 }));

    // Grand crimson Torii gate framing center skyline behind fighters
    const tCols = [-5.4, 5.4];
    tCols.forEach((tx) => {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.44, 8.8, 10)), toriiMat);
      col.position.set(tx, 4.4, -10.5);
      group.add(col);
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.8, 1.2)), stoneMat);
      base.position.set(tx, 0.4, -10.5);
      group.add(base);
    });
    const lintelTop = new THREE.Mesh(track(new THREE.BoxGeometry(15.2, 0.62, 0.92)), toriiMat);
    lintelTop.position.set(0, 8.8, -10.5);
    group.add(lintelTop);
    const lintelCap = new THREE.Mesh(track(new THREE.BoxGeometry(16.2, 0.36, 1.16)), darkIronMat);
    lintelCap.position.set(0, 9.28, -10.5);
    group.add(lintelCap);
    // Upturned traditional Torii kasagi wing tips
    [-1, 1].forEach((sgn) => {
      const tip = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.38, 1.18)), darkIronMat);
      tip.position.set(sgn * 8.65, 9.52, -10.5);
      tip.rotation.z = sgn * 0.22;
      group.add(tip);
    });
    const lintelLow = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 0.42, 0.62)), toriiMat);
    lintelLow.position.set(0, 7.1, -10.5);
    group.add(lintelLow);
    const centerPlaque = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.48, 0.26)), darkIronMat);
    centerPlaque.position.set(0, 8.0, -10.32);
    group.add(centerPlaque);

    // Distant jagged alpine sanctuary peaks & pagoda spire
    [[-19, 13, -28], [-11, 16, -34], [12, 15, -32], [20, 14, -27]].forEach(([px, ph, pz], idx) => {
      const peak = new THREE.Mesh(track(new THREE.ConeGeometry(7.2, ph, 5)), stoneMat);
      peak.position.set(px, ph * 0.5 - 3, pz);
      peak.rotation.y = idx * 0.7;
      group.add(peak);
    });

    // Multi-tiered storm pagoda silhouette on left & right ridges
    [-11.5, 11.5].forEach((gx) => {
      for (let tier = 0; tier < 3; tier++) {
        const w = 3.2 - tier * 0.65;
        const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, 1.6, w)), stoneMat);
        body.position.set(gx, 1.6 + tier * 2.0, -14.5);
        group.add(body);
        const roof = new THREE.Mesh(track(new THREE.ConeGeometry(w * 1.12, 0.85, 4)), darkIronMat);
        roof.rotation.y = Math.PI * 0.25;
        roof.position.set(gx, 2.75 + tier * 2.0, -14.5);
        group.add(roof);
      }
    });

    // Sculpted ribbed glowing paper shrine lanterns with soft warm glow halos & tassels
    const pbrTex = getFighterPBRTextures();
    swayingLanterns = [];
    const lanternPaperMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffedd5,
        emissive: 0xf97316,
        emissiveIntensity: 1.85,
        roughness: 0.7
      })
    );
    const haloMat = track(
      new THREE.SpriteMaterial({
        map: pbrTex.wispSprite,
        color: 0xfb923c,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    [-7.6, -3.8, 3.8, 7.6].forEach((lx) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 7.2, -4.85);
      const cord = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.85, 0.04)), darkIronMat);
      cord.position.y = -0.42;
      lg.add(cord);
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 12, 10)), lanternPaperMat);
      bulb.scale.set(0.95, 1.38, 0.95);
      bulb.position.y = -1.06;
      lg.add(bulb);
      [-0.86, -1.06, -1.26].forEach((ry) => {
        const rib = new THREE.Mesh(track(new THREE.TorusGeometry(ry === -1.06 ? 0.245 : 0.20, 0.015, 6, 14)), darkIronMat);
        rib.rotation.x = Math.PI * 0.5;
        rib.position.y = ry;
        lg.add(rib);
      });
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.09, 10)), toriiMat);
      cap.position.y = -0.7;
      lg.add(cap);
      const botCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.16, 0.08, 10)), toriiMat);
      botCap.position.y = -1.42;
      lg.add(botCap);
      const tassel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.055, 0.28, 6)), toriiMat);
      tassel.position.y = -1.6;
      lg.add(tassel);
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = -1.06;
      halo.scale.set(1.65, 1.65, 1);
      lg.add(halo);
      group.add(lg);
      swayingLanterns!.push(lg);
    });

    // Layered drifting storm cloud banks below & behind the sky bridge
    driftingClouds = [];
    const cloudMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x1e3a5f,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Mesh(track(new THREE.PlaneGeometry(18 + (i % 3) * 6, 3.8 + (i % 2) * 1.6)), cloudMat);
      cloud.position.set(-18 + i * 7.2, 1.2 + (i % 3) * 2.8, -18 - (i % 2) * 6);
      group.add(cloud);
      driftingClouds.push(cloud);
    }

    // Heavy slanted tempest rain
    const rCount = 260;
    const rPos = new Float32Array(rCount * 3);
    weatherVelocities = new Float32Array(rCount * 3);
    weatherBounds = { w: 28, h: 12, d: 12 };
    for (let i = 0; i < rCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 28;
      rPos[i * 3 + 1] = Math.random() * 12;
      rPos[i * 3 + 2] = -6 + Math.random() * 10;
      weatherVelocities[i * 3] = -4.2;
      weatherVelocities[i * 3 + 1] = -16.8 - Math.random() * 4.5;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const rGeo = track(new THREE.BufferGeometry());
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    const rMat = track(new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.088, transparent: true, opacity: 0.78, depthWrite: false }));
    weatherPoints = new THREE.Points(rGeo, rMat);
    group.add(weatherPoints);
  } else if (arenaId === 'frostfall') {
    // =========================================================================
    // FROSTFALL: THE ABANDONED FACILITY (Dark Cyber Research Lab + Ice Breach)
    // =========================================================================
    const labMetalMat = track(new THREE.MeshStandardMaterial({ color: 0x161d26, roughness: 0.46, metalness: 0.78 }));
    const frostSteelMat = track(new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.34, metalness: 0.65 }));
    const iceCrystalMat = track(new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x0891b2, emissiveIntensity: 0.25, roughness: 0.14, metalness: 0.1, transmission: 0, transparent: true, opacity: 0.78, clearcoat: 1.0 }));
    const snowCapMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82, metalness: 0.05 }));

    // Massive sealed underground bulkhead doors behind the cage
    const bulkheadLeft = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 8.8, 0.85)), labMetalMat);
    bulkheadLeft.position.set(-4.2, 4.4, -10.8);
    group.add(bulkheadLeft);
    const bulkheadRight = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 8.8, 0.85)), labMetalMat);
    bulkheadRight.position.set(4.2, 4.4, -10.8);
    group.add(bulkheadRight);
    const doorSeam = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 8.2, 0.92)),
      track(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.8 }))
    );
    doorSeam.position.set(0, 4.1, -10.8);
    group.add(doorSeam);

    // Reinforced angled support ribs
    [-12.5, -8.5, 8.5, 12.5].forEach((rx) => {
      const rib = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 11.5, 1.4)), labMetalMat);
      rib.position.set(rx, 4.9, -9.8);
      rib.rotation.z = rx < 0 ? -0.14 : 0.14;
      group.add(rib);
    });

    // Overhead frozen gantry pipes crossing the facility ceiling
    [6.6, 8.2].forEach((py, idx) => {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 34, 10)), frostSteelMat);
      pipe.rotation.z = Math.PI * 0.5;
      pipe.position.set(0, py, -6.5 - idx * 2.4);
      group.add(pipe);
    });

    // Twin Cryogenic Containment Chambers with pulsing cyan energy cores
    cryoCoreMats = [];
    [-8.6, 8.6].forEach((cx, idx) => {
      const chamberGroup = new THREE.Group();
      chamberGroup.position.set(cx, 0, -7.2);

      const pedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(1.55, 1.75, 0.9, 14)), labMetalMat);
      pedestal.position.y = 0.45;
      chamberGroup.add(pedestal);

      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(1.65, 1.5, 0.85, 14)), labMetalMat);
      cap.position.y = 5.45;
      chamberGroup.add(cap);

      const coreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xa5f3fc,
          emissive: 0x06b6d4,
          emissiveIntensity: 2.1,
          roughness: 0.15
        })
      );
      cryoCoreMats!.push(coreMat);
      const core = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.55, 4.2, 12)), coreMat);
      core.position.y = 3.0;
      chamberGroup.add(core);

      const glassMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.16,
          depthWrite: false
        })
      );
      const glass = new THREE.Mesh(track(new THREE.CylinderGeometry(1.28, 1.28, 4.35, 16, 1, true)), glassMat);
      glass.position.y = 3.0;
      chamberGroup.add(glass);

      // Vertical containment struts
      for (let s = 0; s < 4; s++) {
        const ang = s * (Math.PI * 0.5) + 0.4;
        const strut = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 4.7, 0.14)), frostSteelMat);
        strut.position.set(Math.cos(ang) * 1.38, 3.0, Math.sin(ang) * 1.38);
        chamberGroup.add(strut);
      }

      // Holographic data billboards perched near each chamber
      const billTex = track(
        createNeonBillboardTexture(idx === 0 ? 'SECTOR 00' : 'CRYO CORE', idx === 0 ? 'TEMP -84C' : 'BREACH ACTIVE', '#22d3ee', maxAniso)
      );
      const bill = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.4, 1.55)),
        track(new THREE.MeshBasicMaterial({ map: billTex, transparent: true, opacity: 0.88 }))
      );
      bill.position.set(idx === 0 ? 1.85 : -1.85, 6.45, 0.8);
      bill.rotation.y = idx === 0 ? 0.24 : -0.24;
      chamberGroup.add(bill);

      group.add(chamberGroup);
    });

    // Hanging icicle clusters along top girder & bulkhead
    for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) < 1) continue;
      const len = 0.65 + (Math.abs(i * 17) % 10) * 0.14;
      const icicle = new THREE.Mesh(track(new THREE.ConeGeometry(0.14 + (i % 2 === 0 ? 0.05 : 0), len, 5)), iceCrystalMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(i * 1.05, 7.32 - len * 0.46, -4.65 + (i % 3) * 0.16);
      group.add(icicle);
    }

    // Snow-dusted industrial crates & ice accumulation along back corners
    const crateCoords = [
      { x: -11.4, y: 0.72, z: -3.2, w: 2.2, h: 1.44, d: 1.6 },
      { x: 11.4, y: 0.72, z: -3.2, w: 2.2, h: 1.44, d: 1.6 },
      { x: -11.8, y: 2.0, z: -3.5, w: 1.6, h: 1.12, d: 1.3 },
      { x: 11.8, y: 2.0, z: -3.5, w: 1.6, h: 1.12, d: 1.3 }
    ];
    crateCoords.forEach((cc) => {
      const crate = new THREE.Mesh(track(new THREE.BoxGeometry(cc.w, cc.h, cc.d)), frostSteelMat);
      crate.position.set(cc.x, cc.y, cc.z);
      group.add(crate);
      const snowTop = new THREE.Mesh(track(new THREE.BoxGeometry(cc.w * 1.02, 0.14, cc.d * 1.02)), snowCapMat);
      snowTop.position.set(cc.x, cc.y + cc.h * 0.5 + 0.05, cc.z);
      group.add(snowTop);
    });

    // Subtle ground-hugging cold mist layers
    cryoMistPlanes = [];
    const mistMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    for (let m = 0; m < 4; m++) {
      const mist = new THREE.Mesh(track(new THREE.PlaneGeometry(18, 2.2)), mistMat);
      mist.position.set(-10 + m * 7, 0.95 + (m % 2) * 0.35, -3.8 - m * 1.3);
      group.add(mist);
      cryoMistPlanes.push(mist);
    }

    // Overhead flickering lab security light
    cryoFlickerLight = new THREE.PointLight(0x22d3ee, 28, 18, 1.5);
    cryoFlickerLight.position.set(0, 6.2, -4.4);
    group.add(cryoFlickerLight);

    // Dense slowly drifting snowfall inside the breached chamber
    const fCount = 240;
    const fPos = new Float32Array(fCount * 3);
    weatherVelocities = new Float32Array(fCount * 3);
    weatherBounds = { w: 28, h: 11, d: 14 };
    for (let i = 0; i < fCount; i++) {
      fPos[i * 3] = (Math.random() - 0.5) * 28;
      fPos[i * 3 + 1] = Math.random() * 11;
      fPos[i * 3 + 2] = -7 + Math.random() * 11;
      weatherVelocities[i * 3] = -0.35 + Math.random() * 0.9;
      weatherVelocities[i * 3 + 1] = -1.35 - Math.random() * 1.3;
      weatherVelocities[i * 3 + 2] = 0;
    }
    const fGeo = track(new THREE.BufferGeometry());
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    const fMat = track(new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.12, transparent: true, opacity: 0.88, depthWrite: false }));
    weatherPoints = new THREE.Points(fGeo, fMat);
    group.add(weatherPoints);
  }

  // =========================================================================
  // SLEEK BREAKABLE CORNER WALL GATES (steel stanchions + translucent glowing energy bars)
  // =========================================================================
  const makeWall = (xPos: number) => {
    const wg = new THREE.Group();
    wg.position.set(xPos, 0, 0);

    // Outer corner structural steel stanchion
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 4.4, 0.36)), steelMat);
    pillar.position.set(xPos < 0 ? -0.3 : 0.3, 2.2, -2.0);
    wg.add(pillar);
    const pillarFront = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 4.4, 0.36)), steelMat);
    pillarFront.position.set(xPos < 0 ? -0.3 : 0.3, 2.2, 1.4);
    wg.add(pillarFront);

    // Translucent holographic hazard panel
    const panelMat = track(
      new THREE.MeshBasicMaterial({
        color: def.accentHex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    const barrier = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 3.8, 3.2)), panelMat);
    barrier.position.set(0, 1.9, -0.3);
    wg.add(barrier);

    // Crisp horizontal laser safety rails
    for (const ry of [0.85, 1.9, 2.95]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.06, 3.35)), ledMat);
      rail.position.set(0, ry, -0.3);
      wg.add(rail);
    }

    const barTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.18, 3.6)), stripeStripMat);
    barTop.position.set(0, 3.9, -0.3);
    wg.add(barTop);

    group.add(wg);
    return { wg, panelMat: panelMat as unknown as THREE.MeshStandardMaterial };
  };
  const leftWall = makeWall(LEFT_WALL_X);
  const rightWall = makeWall(RIGHT_WALL_X);

  // =========================================================================
  // DYNAMIC STAGE HAZARD TELEGRAPH & ERUPTION COLUMN
  // =========================================================================
  const hazardGroup = new THREE.Group();
  hazardGroup.visible = false;
  const hzW = (hzCfg.width / 64);

  const hazardFloorMat = track(
    new THREE.MeshBasicMaterial({
      color: hzCfg.color,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const hzFloor = new THREE.Mesh(track(new THREE.CircleGeometry(hzW * 0.55, 24)), hazardFloorMat);
  hzFloor.rotation.x = -Math.PI * 0.5;
  hzFloor.position.y = 0.04;
  hazardGroup.add(hzFloor);

  const hazardRingMat = track(
    new THREE.MeshBasicMaterial({
      color: hzCfg.color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  const hazardRingMesh = new THREE.Mesh(track(new THREE.TorusGeometry(hzW * 0.55, 0.08, 8, 28)), hazardRingMat);
  hazardRingMesh.rotation.x = Math.PI * 0.5;
  hazardRingMesh.position.y = 0.08;
  hazardGroup.add(hazardRingMesh);

  const hazardBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: hzCfg.color,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  const hazardBeamMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(hzW * 0.42, hzW * 0.52, 8.5, 16, 1, true)), hazardBeamMat);
  hazardBeamMesh.position.y = 4.25;
  hazardGroup.add(hazardBeamMesh);

  const hazardCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  const hazardCoreMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 8.5, 10)), hazardCoreMat);
  hazardCoreMesh.position.y = 4.25;
  hazardGroup.add(hazardCoreMesh);

  group.add(hazardGroup);

  // =========================================================================
  // FLOOR DECAL POOLS (Cracks & Combat Stains with polygonOffset)
  // =========================================================================
  const crackTex = track(createCrackDecalTexture());
  const crackMat = track(
    new THREE.MeshBasicMaterial({
      map: crackTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  const crackGeo = track(new THREE.PlaneGeometry(1.9, 1.3));
  const crackPool: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(crackGeo, crackMat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.y = 0.012;
    m.visible = false;
    group.add(m);
    crackPool.push(m);
  }

  const stainTex = track(createStainDecalTexture());
  const stainMat = track(
    new THREE.MeshBasicMaterial({
      map: stainTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  const stainGeo = track(new THREE.PlaneGeometry(1.25, 0.85));
  const stainPool: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(stainGeo, stainMat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.y = 0.01;
    m.visible = false;
    group.add(m);
    stainPool.push(m);
  }

  return {
    id: arenaId,
    group,
    bgColor: new THREE.Color(theme.bg),
    fogColor: new THREE.Color(theme.fog),
    fogDensity: theme.fogDensity,
    keyLight,
    rimLightA,
    rimLightB,
    hemiLight,
    baseKeyInt: keyLight.intensity,
    baseHemiInt: hemiLight.intensity,
    wallLeftGroup: leftWall.wg,
    wallRightGroup: rightWall.wg,
    wallLeftMat: leftWall.panelMat,
    wallRightMat: rightWall.panelMat,
    hazardGroup,
    hazardFloorMat,
    hazardBeamMesh,
    hazardBeamMat,
    hazardCoreMesh,
    hazardCoreMat,
    hazardRingMesh,
    hazardRingMat,
    crowdMesh,
    crowdData,
    weatherPoints,
    weatherVelocities,
    weatherBounds,
    dustPoints,
    dustVelocities,
    foundryLavaMat,
    swayingLanterns,
    driftingClouds,
    crackPool,
    stainPool,
    swingSpots,
    beamMaterials,
    cryoCoreMats,
    cryoMistPlanes,
    cryoFlickerLight,
    disposables
  };
}

export function updateArena3D(arena: BuiltArena3D, state: ArenaUpdateState, dt: number): void {
  const t = state.timeSec;

  // Swinging overhead volumetric floodlights + dust shimmer shader clock
  if (arena.swingSpots) {
    arena.swingSpots.forEach((rig, idx) => {
      rig.rotation.z = (idx === 0 ? -0.18 : 0.18) + Math.sin(t * 0.85 + idx * 1.4) * 0.08;
    });
  }
  if (arena.beamMaterials) {
    for (let i = 0; i < arena.beamMaterials.length; i++) {
      arena.beamMaterials[i].uniforms.uTime.value = t;
    }
  }

  // Reset base light intensities every frame so cinematic dimming never compounds to black!
  const stormFlash = (arena.id === 'rooftop' || arena.id === 'citadel') ? (state.lightningAlpha || 0) : 0;
  arena.keyLight.intensity = arena.baseKeyInt + stormFlash * 6.8;
  arena.hemiLight.intensity = arena.baseHemiInt + stormFlash * 2.6;

  // Swaying lanterns & drifting cloud banks on Sky Citadel
  if (arena.swayingLanterns) {
    arena.swayingLanterns.forEach((lg, idx) => {
      lg.rotation.z = Math.sin(t * 2.2 + idx * 1.1) * 0.14;
    });
  }
  if (arena.driftingClouds) {
    arena.driftingClouds.forEach((c, idx) => {
      c.position.x += dt * (0.45 + (idx % 3) * 0.22);
      if (c.position.x > 26) c.position.x = -26;
    });
  }

  // Pit crowd bouncing with crowd hype
  if (arena.crowdMesh && arena.crowdData) {
    const hypeBoost = 1 + Math.min(2.2, state.crowdHype * 1.6);
    for (let i = 0; i < arena.crowdData.length; i++) {
      const cd = arena.crowdData[i];
      const jump = Math.abs(Math.sin(t * (2.6 + hypeBoost * 1.4) + cd.phase)) * (0.09 * hypeBoost);
      _dummyObj.position.set(cd.x, cd.y + jump, cd.z);
      _dummyObj.scale.set(1, cd.scale, 1);
      _dummyObj.updateMatrix();
      arena.crowdMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    arena.crowdMesh.instanceMatrix.needsUpdate = true;
  }

  // Animated weather particles (embers / snow / rain)
  if (arena.weatherPoints && arena.weatherVelocities && arena.weatherBounds) {
    const attr = arena.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const vel = arena.weatherVelocities;
    const b = arena.weatherBounds;
    const stepDt = Math.min(0.05, dt);
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += vel[i] * stepDt;
      arr[i + 1] += vel[i + 1] * stepDt;
      if (arr[i + 1] < 0) {
        arr[i + 1] = b.h;
        arr[i] = (Math.random() - 0.5) * b.w;
      } else if (arr[i + 1] > b.h) {
        arr[i + 1] = 0.2;
        arr[i] = (Math.random() - 0.5) * b.w;
      }
      if (arr[i] < -b.w * 0.5) arr[i] = b.w * 0.5;
      if (arr[i] > b.w * 0.5) arr[i] = -b.w * 0.5;
    }
    attr.needsUpdate = true;
  }

  // Subtle floating dust motes across every arena
  if (arena.dustPoints && arena.dustVelocities) {
    const attr = arena.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const vel = arena.dustVelocities;
    const stepDt = Math.min(0.05, dt);
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += vel[i] * stepDt + Math.sin(t * 0.7 + i) * 0.002;
      arr[i + 1] += vel[i + 1] * stepDt;
      arr[i + 2] += vel[i + 2] * stepDt;
      if (arr[i + 1] > 7.4) {
        arr[i + 1] = 0.35;
        arr[i] = (Math.random() - 0.5) * 20;
      }
      if (arr[i] > 10.5) arr[i] = -10.5;
      if (arr[i] < -10.5) arr[i] = 10.5;
    }
    attr.needsUpdate = true;
  }

  // Subtle breathing pulse on Foundry molten slag
  if (arena.foundryLavaMat) {
    arena.foundryLavaMat.emissiveIntensity = 1.75 + Math.sin(t * 2.5) * 0.45;
  }

  // Frostfall containment chamber pulse, flickering lab lamp, drifting mist & Cryo Overlord Phase 3 overdrive
  if (arena.id === 'frostfall') {
    const p3Boost = (state.bossPhase || 1) >= 3 ? 1.85 : (state.bossPhase || 1) === 2 ? 1.3 : 1.0;
    const pulse = 1.7 + Math.sin(t * (2.6 * p3Boost)) * 0.75;
    if (arena.cryoCoreMats) {
      arena.cryoCoreMats.forEach((m) => {
        m.emissiveIntensity = pulse * p3Boost;
      });
    }
    if (arena.cryoMistPlanes) {
      arena.cryoMistPlanes.forEach((m, idx) => {
        m.position.x += dt * (0.28 + idx * 0.08);
        if (m.position.x > 16) m.position.x = -16;
      });
    }
    if (arena.cryoFlickerLight) {
      const flicker = Math.sin(t * 13.7) * Math.sin(t * 29.1) > 0.78 ? 0.45 : 1.0;
      arena.cryoFlickerLight.intensity = (24 * p3Boost) * flicker;
    }
    if ((state.bossPhase || 1) >= 3) {
      arena.keyLight.intensity = arena.baseKeyInt + 0.55 + Math.sin(t * 4.5) * 0.25;
      arena.rimLightA.intensity = 72 + Math.sin(t * 5.2) * 18;
    } else {
      arena.rimLightA.intensity = 48;
    }
  }

  // Corner Breakable Wall health visual feedback
  const updateWall = (mat: THREE.MeshStandardMaterial, hp: number) => {
    if (hp <= 0) {
      mat.opacity = 0.02;
    } else if (hp < 120) {
      mat.opacity = 0.34 + Math.sin(t * 14) * 0.14;
    } else if (hp < 260) {
      mat.opacity = 0.24;
    } else {
      mat.opacity = 0.12;
    }
  };
  updateWall(arena.wallLeftMat, state.wallHealthLeft);
  updateWall(arena.wallRightMat, state.wallHealthRight);

  // Dynamic Hazard Telegraph / Active Column
  if (state.hazardPhase === 'idle') {
    arena.hazardGroup.visible = false;
  } else {
    arena.hazardGroup.visible = true;
    arena.hazardGroup.position.x = simToWorldX(state.hazardX);
    if (state.hazardPhase === 'telegraph') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 18);
      arena.hazardFloorMat.opacity = 0.22 + pulse * 0.42;
      arena.hazardRingMat.opacity = 0.55 + pulse * 0.4;
      arena.hazardRingMesh.scale.set(0.85 + pulse * 0.2, 0.85 + pulse * 0.2, 1);
      arena.hazardBeamMesh.visible = false;
      arena.hazardCoreMesh.visible = false;
    } else {
      arena.hazardFloorMat.opacity = 0.82;
      arena.hazardRingMat.opacity = 0.95;
      arena.hazardRingMesh.scale.set(1.18, 1.18, 1);
      arena.hazardBeamMesh.visible = true;
      arena.hazardBeamMesh.rotation.y = t * 6.5;
      arena.hazardBeamMat.opacity = 0.55 + 0.25 * Math.sin(t * 32);
      arena.hazardCoreMesh.visible = true;
    }
  }

  // Sync Floor Cracks
  const cracks = state.floorCracks || [];
  for (let i = 0; i < arena.crackPool.length; i++) {
    const m = arena.crackPool[i];
    if (i < cracks.length) {
      const c = cracks[cracks.length - 1 - i];
      m.visible = true;
      m.position.x = simToWorldX(c.x);
      const s = c.width ? Math.min(2.1, Math.max(0.7, c.width / 80)) : 1;
      m.scale.set(s, s, 1);
    } else {
      m.visible = false;
    }
  }

  // Sync Floor Stains
  const stains = state.bloodStains || [];
  for (let i = 0; i < arena.stainPool.length; i++) {
    const m = arena.stainPool[i];
    if (i < stains.length) {
      const s = stains[stains.length - 1 - i];
      m.visible = true;
      m.position.x = simToWorldX(s.x);
      m.position.z = ((i % 3) - 1) * 0.34;
      const sc = s.rx ? Math.min(1.8, Math.max(0.55, s.rx / 52)) : 0.9;
      m.scale.set(sc, sc * 0.8, 1);
    } else {
      m.visible = false;
    }
  }
}

export function disposeArena3D(arena: BuiltArena3D): void {
  arena.disposables.forEach((d) => d.dispose());
}
