// Iconic 3D architectural horizon landmarks, collectible field survey caches,
// trailhead outpost props, and instanced emerald pine forests & coastal boulders.

import * as THREE from 'three';
import { sampleTerrainHeight, sampleTerrainSlopeAndNormal } from './terrain-and-biomes.js';
import { sampleRoadAndTrailGrading, VIADUCT_SPAN } from './roads-trails-and-viaduct.js';

export const LANDMARK_REGISTRY = [
  {
    id: 'helios_viaduct',
    keyNumber: 1,
    name: 'Helios Span Relay',
    shortName: 'HELIOS VIADUCT',
    region: 'Cinnabar Gorge',
    x: 26,
    z: -30,
    baseYOffset: 28.9,
    markerHeight: 23,
    isPrimaryRelay: true,
    relayRadius: 15,
    description: 'Twin-arch canyon viaduct bridging the Southern Peninsula and Northern Highlands.',
  },
  {
    id: 'pharos_lighthouse',
    keyNumber: 2,
    name: 'Pharos Tide-Gate Lighthouse',
    shortName: 'PHAROS BEACON',
    region: 'Pharos Headland',
    x: -175,
    z: -115,
    baseYOffset: null,
    markerHeight: 46,
    isPrimaryRelay: true,
    relayRadius: 16,
    description: 'Crimson-and-ivory coastal beacon guarding the mouth of Aurelia Sound.',
  },
  {
    id: 'zenith_spire',
    keyNumber: 3,
    name: 'Zenith Astral Spire',
    shortName: 'ZENITH SPIRE',
    region: 'Mount Solis Summit',
    x: 195,
    z: -286,
    baseYOffset: null,
    markerHeight: 44,
    isPrimaryRelay: true,
    relayRadius: 16,
    description: 'High-altitude astrolabe relay reachable only via the steep Mount Solis foot stairs.',
  },
  {
    id: 'verdant_windmill',
    keyNumber: 4,
    name: 'Verdant Windmill Terrace',
    shortName: 'WINDMILL RIDGE',
    region: 'Southwestern Hills',
    x: -236,
    z: 196,
    baseYOffset: null,
    markerHeight: 28,
    isPrimaryRelay: false,
    relayRadius: 15,
    description: 'Rolling agricultural ridge mill overlooking the western cliffs.',
  },
  {
    id: 'basalt_arch',
    keyNumber: 5,
    name: 'Basalt Arch Tidal Ruins',
    shortName: 'BASALT ARCH',
    region: 'Eastern Shoal Island',
    x: 272,
    z: 136,
    baseYOffset: null,
    markerHeight: 26,
    isPrimaryRelay: false,
    relayRadius: 15,
    description: 'Ancient sun-dial monument beyond the shallow turquoise sandbar ford.',
  },
];

export const SURVEY_CACHE_SITES = [
  { id: 'cache_overlook', name: 'Suncrest Cartographer Cache', x: -32, z: 236 },
  { id: 'cache_cove', name: 'Crescent Cove Tide Gauge', x: -16, z: 142 },
  { id: 'cache_gorge_rim', name: 'Cinnabar Rim Geode Crate', x: 46, z: 68 },
  { id: 'cache_trailhead', name: 'Solis Trailhead Supply Depot', x: 118, z: -241 },
  { id: 'cache_sandbar', name: 'Turquoise Shoal Buoy Cache', x: 204, z: 134 },
  { id: 'cache_bluff', name: 'Northern Pine Bluff Cache', x: -72, z: -124 },
];

export function getLandmarkWorldPosition(landmark) {
  const y =
    landmark.baseYOffset !== null
      ? landmark.baseYOffset
      : sampleTerrainHeight(landmark.x, landmark.z);
  return { x: landmark.x, y, z: landmark.z };
}

function buildPharosLighthouse(animHandles) {
  const group = new THREE.Group();
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY[1]);
  group.position.set(basePos.x, basePos.y, basePos.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd8cbb8, roughness: 0.82 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.52 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xd63b2f, roughness: 0.48 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf2b644, roughness: 0.32, metalness: 0.58 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b8,
    emissive: 0xffc84a,
    emissiveIntensity: 1.4,
  });

  // Octagonal stone seawall plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10.2, 4.5, 8), stoneMat);
  plinth.position.y = 2.0;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Keeper cottage beside the tower
  const cottage = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.6, 6.2), ivoryMat);
  cottage.position.set(7.5, 4.2, 3.5);
  cottage.castShadow = true;
  group.add(cottage);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.3, 3.2, 4), crimsonMat);
  roof.position.set(7.5, 8.0, 3.5);
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  group.add(roof);

  // Bold banded crimson-and-ivory lighthouse shaft (38m tall so it pops cleanly on the far horizon!)
  const bandCount = 6;
  const bandHeight = 5.4;
  for (let i = 0; i < bandCount; i++) {
    const t0 = i / bandCount;
    const t1 = (i + 1) / bandCount;
    const rBottom = 5.1 * (1 - t0 * 0.38);
    const rTop = 5.1 * (1 - t1 * 0.38);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBottom, bandHeight + 0.08, 16),
      i % 2 === 0 ? crimsonMat : ivoryMat
    );
    band.position.y = 4.2 + i * bandHeight + bandHeight * 0.5;
    band.castShadow = true;
    group.add(band);
  }

  const galleryY = 4.2 + bandCount * bandHeight;
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 3.6, 1.4, 16), brassMat);
  gallery.position.y = galleryY + 0.6;
  group.add(gallery);

  const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 4.2, 14), lanternGlowMat);
  lanternCore.position.y = galleryY + 3.2;
  group.add(lanternCore);

  const cupola = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.8, 16), crimsonMat);
  cupola.position.y = galleryY + 7.1;
  group.add(cupola);

  // Rotating volumetric-style Fresnel light beam cones
  const beamPivot = new THREE.Group();
  beamPivot.position.y = galleryY + 3.3;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe58f,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(8.5, 58, 16, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI * 0.5);
    cone.position.x = dir * 30;
    beamPivot.add(cone);
  }
  group.add(beamPivot);
  animHandles.lighthouseBeam = beamPivot;

  return group;
}

function buildZenithAstralSpire(animHandles) {
  const group = new THREE.Group();
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY[2]);
  group.position.set(basePos.x, basePos.y, basePos.z);

  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xd9e1ec, roughness: 0.65 });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x1e4d7b,
    roughness: 0.35,
    metalness: 0.45,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffc84e,
    emissive: 0xd98218,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.72,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x72fff4,
    emissive: 0x26e6d6,
    emissiveIntensity: 1.15,
    roughness: 0.15,
  });

  // Stepped circular summit plaza
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.0, 2.2, 16), graniteMat);
  step1.position.y = 0.8;
  step1.receiveShadow = true;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.4, 2.0, 16), graniteMat);
  step2.position.y = 2.6;
  step2.receiveShadow = true;
  group.add(step2);

  // Three soaring cobalt buttress fins framing the central obelisk (44m tall on top of 96m Mount Solis!)
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 28.0, 4.8), cobaltMat);
    fin.position.set(Math.cos(angle) * 3.8, 16.0, Math.sin(angle) * 3.8);
    fin.rotation.y = -angle;
    fin.castShadow = true;
    group.add(fin);
  }

  const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(3.1, 38.0, 8), graniteMat);
  centralSpire.position.set(0, 22.0, 0);
  centralSpire.castShadow = true;
  group.add(centralSpire);

  // Giant rotating golden astrolabe rings crowning the mountain skyline
  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.set(0, 34.0, 0);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.58, 12, 36), goldMat);
  astrolabeGroup.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.48, 12, 32), goldMat);
  innerRing.rotation.x = Math.PI * 0.35;
  innerRing.rotation.y = Math.PI * 0.25;
  astrolabeGroup.add(innerRing);

  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), coreMat);
  astrolabeGroup.add(starCore);

  group.add(astrolabeGroup);
  animHandles.astrolabeOuter = outerRing;
  animHandles.astrolabeInner = innerRing;
  animHandles.astrolabeCore = starCore;

  return group;
}

function buildVerdantWindmill(animHandles) {
  const group = new THREE.Group();
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY[3]);
  group.position.set(basePos.x, basePos.y, basePos.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6dac3, roughness: 0.78 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x7b4826, roughness: 0.75 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.4, 18.5, 12), stoneMat);
  tower.position.y = 9.0;
  tower.castShadow = true;
  group.add(tower);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(4.3, 4.8, 12), timberMat);
  dome.position.y = 20.5;
  dome.castShadow = true;
  group.add(dome);

  const hub = new THREE.Group();
  hub.position.set(0, 17.2, 4.2);
  for (let i = 0; i < 4; i++) {
    const armGroup = new THREE.Group();
    armGroup.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 11.5, 0.35), timberMat);
    spar.position.y = 5.7;
    armGroup.add(spar);

    const canvasSail = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 9.2), sailMat);
    canvasSail.position.set(1.35, 6.2, 0.08);
    canvasSail.rotation.y = 0.14;
    armGroup.add(canvasSail);
    hub.add(armGroup);
  }
  group.add(hub);
  animHandles.windmillHub = hub;

  return group;
}

function buildBasaltArchRuins(animHandles) {
  const group = new THREE.Group();
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY[4]);
  group.position.set(basePos.x, basePos.y, basePos.z);

  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.85 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xdfc28f, roughness: 0.7 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x52f7e8,
    emissive: 0x1bb8aa,
    emissiveIntensity: 0.9,
  });

  // Natural monumental basalt sea-arch framing the eastern horizon
  const archRadius = 11.5;
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * Math.PI;
    const block = new THREE.Mesh(new THREE.DodecahedronGeometry(3.1, 0), basaltMat);
    block.position.set(Math.cos(t) * archRadius, Math.sin(t) * 13.5 + 1.0, -3.5);
    block.scale.set(1.1, 1.35, 0.95);
    block.castShadow = true;
    group.add(block);
  }

  const dialPlinth = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.0, 1.6, 12), sandstoneMat);
  dialPlinth.position.y = 0.7;
  group.add(dialPlinth);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), crystalMat);
  crystal.position.set(0, 4.2, 0);
  group.add(crystal);
  animHandles.basaltCrystal = crystal;

  return group;
}

function buildTrailheadAndOverlookProps() {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x82502c, roughness: 0.8 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xf4d58d, roughness: 0.6 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.85 });

  // Suncrest Overlook wooden scenic railing & surveyor sign
  const overlookY = sampleTerrainHeight(-45, 237);
  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 0.28), woodMat);
    post.position.set(-45 + i * 2.4, overlookY + 0.5, 237);
    post.castShadow = true;
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.2, 0.22), signMat);
  rail.position.set(-45, overlookY + 1.05, 237);
  group.add(rail);

  // Solis Upper Trailhead stone bollards marking the transition from 4x4 Rover road to steep foot stairs!
  for (let i = 0; i < 4; i++) {
    const bx = 130 + i * 1.9;
    const bz = -249 - i * 1.4;
    const by = sampleTerrainHeight(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 1.35, 8), stoneMat);
    bollard.position.set(bx, by + 0.65, bz);
    bollard.castShadow = true;
    group.add(bollard);
  }

  return group;
}

function buildInstancedPineForestAndRocks() {
  const group = new THREE.Group();

  // Deterministic placement of ~420 stylized layered emerald pines & ~140 boulders away from roads/water
  const treeTransforms = [];
  const rockTransforms = [];

  for (let gx = -460; gx <= 460; gx += 26) {
    for (let gz = -460; gz <= 460; gz += 26) {
      const jitterX = Math.sin(gx * 12.9898 + gz * 78.233) * 10.5;
      const jitterZ = Math.cos(gx * 39.346 + gz * 11.135) * 10.5;
      const x = gx + jitterX;
      const z = gz + jitterZ;

      // Keep clear of Suncrest & Bayview scenic vista corridor toward Helios Viaduct & Crescent Bay!
      if (Math.hypot(x + 45, z - 246) < 28) continue;
      if (x > -42 && x < 42 && z > 28 && z < 252) continue;
      let nearLandmark = false;
      for (const lm of LANDMARK_REGISTRY) {
        if (Math.hypot(x - lm.x, z - lm.z) < 26) nearLandmark = true;
      }
      if (nearLandmark) continue;

      const grade = sampleRoadAndTrailGrading(x, z);
      if (grade.roadDist < 10.5 || grade.trailDist < 4.6) continue;

      const y = sampleTerrainHeight(x, z);
      const { slopeDeg } = sampleTerrainSlopeAndNormal(x, z);

      if (y > 4.5 && y < 70 && slopeDeg < 26) {
        const scale = 0.85 + ((Math.sin(x * 0.17 + z * 0.13) + 1) * 0.5) * 0.75;
        treeTransforms.push({ x, y, z, scale });
      } else if (y > 1.2 && slopeDeg >= 18 && slopeDeg < 42 && rockTransforms.length < 150) {
        const scale = 0.9 + ((Math.cos(x * 0.23 - z * 0.19) + 1) * 0.5) * 1.4;
        rockTransforms.push({ x, y, z, scale });
      }
    }
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x613b22, roughness: 0.9 });
  const pineLowerMat = new THREE.MeshStandardMaterial({ color: 0x165232, roughness: 0.82 });
  const pineUpperMat = new THREE.MeshStandardMaterial({ color: 0x227042, roughness: 0.78 });

  const count = treeTransforms.length;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 2.6, 6), trunkMat, count);
  const conesLow = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 5.2, 7), pineLowerMat, count);
  const conesHigh = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 4.4, 7), pineUpperMat, count);
  conesLow.castShadow = true;
  conesHigh.castShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = treeTransforms[i];
    dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);

    dummy.position.set(t.x, t.y + 1.1 * t.scale, t.z);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, t.y + 3.8 * t.scale, t.z);
    dummy.updateMatrix();
    conesLow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, t.y + 6.3 * t.scale, t.z);
    dummy.updateMatrix();
    conesHigh.setMatrixAt(i, dummy.matrix);
  }
  group.add(trunks, conesLow, conesHigh);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c7974, roughness: 0.92 });
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.35, 0),
    rockMat,
    rockTransforms.length
  );
  for (let i = 0; i < rockTransforms.length; i++) {
    const r = rockTransforms[i];
    dummy.position.set(r.x, r.y + 0.4 * r.scale, r.z);
    dummy.rotation.set(i * 0.5, i * 1.1, 0);
    dummy.scale.set(r.scale * 1.2, r.scale * 0.75, r.scale);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  group.add(rocks);

  return group;
}

/**
 * Builds all 5 landmarks, 3 primary relay calibration pedestals + skyward activation rings,
 * 6 collectible survey caches, and instanced archipelago foliage.
 */
export function buildHorizonLandmarksAndCaches() {
  const root = new THREE.Group();
  root.name = 'HorizonLandmarksAndCaches';

  const animHandles = {
    lighthouseBeam: null,
    astrolabeOuter: null,
    astrolabeInner: null,
    astrolabeCore: null,
    windmillHub: null,
    basaltCrystal: null,
    relayPedestals: new Map(),
    cacheMeshes: new Map(),
  };

  root.add(buildPharosLighthouse(animHandles));
  root.add(buildZenithAstralSpire(animHandles));
  root.add(buildVerdantWindmill(animHandles));
  root.add(buildBasaltArchRuins(animHandles));
  root.add(buildTrailheadAndOverlookProps());
  root.add(buildInstancedPineForestAndRocks());

  // Interactive Relay Calibration Terminals & Skyward Energy Rings at the 3 Primary Horizon Landmarks
  for (const lm of LANDMARK_REGISTRY) {
    if (!lm.isPrimaryRelay) continue;
    const pos = getLandmarkWorldPosition(lm);
    const relayGroup = new THREE.Group();
    // Place relay pedestals on accessible scenic observation overlooks right outside monument footprints
    const offsetX = lm.id === 'helios_viaduct' ? 4.4 : lm.id === 'zenith_spire' ? 1.5 : 6.8;
    const offsetZ = lm.id === 'zenith_spire' ? 13.5 : -4.2;
    const px = pos.x + offsetX;
    const pz = pos.z + offsetZ;
    const py = lm.id === 'helios_viaduct' ? pos.y : sampleTerrainHeight(px, pz);

    relayGroup.position.set(px, py, pz);

    const pedMat = new THREE.MeshStandardMaterial({ color: 0x1d354d, roughness: 0.4, metalness: 0.5 });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.3, 1.9, 8), pedMat);
    pedestal.position.y = 0.95;
    relayGroup.add(pedestal);

    // Golden astrolabe calibration gimbal ring crowning each primary horizon relay
    const gimbalMat = new THREE.MeshStandardMaterial({
      color: 0xffc952,
      emissive: 0xd68418,
      emissiveIntensity: 0.5,
      roughness: 0.28,
      metalness: 0.68,
    });
    const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 10, 28), gimbalMat);
    gimbalRing.position.y = 2.55;
    relayGroup.add(gimbalRing);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xffc654,
      emissive: 0xff9b26,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), orbMat);
    orb.position.y = 2.55;
    relayGroup.add(orb);

    // Harmonic calibration beam & halo rings (intensified dramatically when calibrated!)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x56fff0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 2.4, 95, 16, 1, true), beamMat);
    skyBeam.position.y = 48;
    relayGroup.add(skyBeam);

    const haloRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd76e,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    });
    const haloRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 28), haloRingMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.16;
    relayGroup.add(haloRing);

    root.add(relayGroup);
    animHandles.relayPedestals.set(lm.id, {
      group: relayGroup,
      orb,
      orbMat,
      skyBeam,
      beamMat,
      haloRing,
      haloRingMat,
      calibrated: false,
      x: px,
      y: py,
      z: pz,
    });
  }

  // Collectible Field Survey Caches scattered across overlooks, coves, and trailheads
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xf4a036, roughness: 0.45, metalness: 0.25 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x5df7e8,
    emissive: 0x26d9c8,
    emissiveIntensity: 0.95,
  });

  for (const cache of SURVEY_CACHE_SITES) {
    const cy = Math.max(0.15, sampleTerrainHeight(cache.x, cache.z));
    const cGroup = new THREE.Group();
    cGroup.position.set(cache.x, cy, cache.z);

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 1.0), crateMat);
    box.position.y = 0.48;
    box.castShadow = true;
    cGroup.add(box);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), beaconMat);
    crystal.position.y = 1.65;
    cGroup.add(crystal);

    root.add(cGroup);
    animHandles.cacheMeshes.set(cache.id, {
      group: cGroup,
      crystal,
      collected: false,
      x: cache.x,
      y: cy,
      z: cache.z,
    });
  }

  return { root, animHandles };
}

export function setRelayVisualCalibrated(animHandles, landmarkId, isCalibrated) {
  const entry = animHandles.relayPedestals.get(landmarkId);
  if (!entry) return;
  entry.calibrated = isCalibrated;
  if (isCalibrated) {
    entry.orbMat.color.setHex(0x5affea);
    entry.orbMat.emissive.setHex(0x20e8d4);
    entry.orbMat.emissiveIntensity = 1.55;
    entry.beamMat.opacity = 0.34;
    entry.haloRingMat.color.setHex(0x58fff0);
    entry.haloRingMat.opacity = 0.78;
  }
}

export function animateLandmarkBeaconsAndSails(animHandles, elapsedSec) {
  if (animHandles.lighthouseBeam) {
    animHandles.lighthouseBeam.rotation.y = elapsedSec * 0.72;
  }
  if (animHandles.astrolabeOuter) {
    animHandles.astrolabeOuter.rotation.y = elapsedSec * 0.55;
    animHandles.astrolabeOuter.rotation.x = Math.sin(elapsedSec * 0.4) * 0.25;
  }
  if (animHandles.astrolabeInner) {
    animHandles.astrolabeInner.rotation.z = -elapsedSec * 0.85;
    animHandles.astrolabeInner.rotation.y = elapsedSec * 0.65;
  }
  if (animHandles.astrolabeCore) {
    animHandles.astrolabeCore.rotation.y = elapsedSec * 1.3;
  }
  if (animHandles.windmillHub) {
    animHandles.windmillHub.rotation.z = -elapsedSec * 0.95;
  }
  if (animHandles.basaltCrystal) {
    animHandles.basaltCrystal.rotation.y = elapsedSec * 1.2;
    animHandles.basaltCrystal.position.y = 4.2 + Math.sin(elapsedSec * 2.2) * 0.32;
  }

  for (const [, relay] of animHandles.relayPedestals) {
    relay.orb.rotation.y = elapsedSec * 1.5;
    relay.orb.position.y = 2.45 + Math.sin(elapsedSec * 2.6) * 0.18;
    const pulse = relay.calibrated ? 1.35 + Math.sin(elapsedSec * 3.5) * 0.28 : 1.0 + Math.sin(elapsedSec * 2.2) * 0.12;
    relay.haloRing.scale.setScalar(pulse);
  }

  for (const [, cache] of animHandles.cacheMeshes) {
    if (cache.collected) continue;
    cache.crystal.rotation.y = elapsedSec * 2.1;
    cache.crystal.position.y = 1.65 + Math.sin(elapsedSec * 3.0 + cache.x) * 0.2;
  }
}
