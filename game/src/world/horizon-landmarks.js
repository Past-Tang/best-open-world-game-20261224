// Iconic 3D architectural horizon landmarks, collectible field survey caches,
// trailhead outpost props, and instanced emerald pine forests & coastal boulders.

import * as THREE from 'three';
import { sampleTerrainHeight, sampleTerrainSlopeAndNormal } from './terrain-and-biomes.js';
import { sampleRoadAndTrailGrading, VIADUCT_SPAN } from './roads-trails-and-viaduct.js';
import { THERMAL_UPDRAFT_SITES } from '../entities/solis-wingsail-glider.js';

export const LANDMARK_REGISTRY = [
  {
    id: 'helios_viaduct',
    keyNumber: 1,
    name: 'Helios Suspension Viaduct',
    shortName: 'HELIOS VIADUCT',
    region: 'Red-Ochre Canyon',
    x: 26,
    z: -30,
    baseYOffset: 28.9,
    markerHeight: 23,
    isPrimaryRelay: true,
    showHorizonTag: true,
    relayRadius: 15,
    description: 'Suspension-cabled canyon viaduct igniting Cinnabar Gorge glider thermals.',
  },
  {
    id: 'coral_atoll',
    keyNumber: 2,
    name: 'Solis Coral Atoll Sanctuary',
    shortName: 'CORAL ATOLL',
    region: 'Turquoise Strait',
    x: -212,
    z: 18,
    baseYOffset: null,
    markerHeight: 22,
    isPrimaryRelay: true,
    showHorizonTag: true,
    relayRadius: 16,
    description: 'Offshore ring-atoll sanctuary reachable by Sail-Skiff or Wingsail Glider.',
  },
  {
    id: 'pharos_lighthouse',
    keyNumber: 3,
    name: 'Pharos Tide-Gate Lighthouse',
    shortName: 'PHAROS BEACON',
    region: 'Pine Bluff',
    x: -175,
    z: -115,
    baseYOffset: null,
    markerHeight: 46,
    isPrimaryRelay: true,
    showHorizonTag: true,
    relayRadius: 16,
    description: 'Crimson-and-ivory coastal beacon guarding the outer strait.',
  },
  {
    id: 'zenith_spire',
    keyNumber: 4,
    name: 'Zenith Astral Observatory',
    shortName: 'ZENITH SPIRE',
    region: 'Mount Solis 112m',
    x: 195,
    z: -286,
    baseYOffset: null,
    markerHeight: 44,
    isPrimaryRelay: true,
    showHorizonTag: true,
    relayRadius: 16,
    description: 'Summit astrolabe observatory & Wingsail Sky-Ramp crowning Mount Solis.',
  },
  {
    id: 'crescent_harbour',
    keyNumber: 5,
    name: 'Crescent Harbour Pier',
    shortName: 'HARBOUR PIER',
    region: 'Sunlit Meadow',
    x: -46,
    z: 84,
    baseYOffset: 1.5,
    markerHeight: 11,
    isPrimaryRelay: false,
    showHorizonTag: false,
    relayRadius: 14,
    description: 'Coastal village quay where the playable Lateen Sail-Skiff is moored.',
  },
  {
    id: 'verdant_windmill',
    keyNumber: 6,
    name: 'Verdant Windmill Terrace',
    shortName: 'WINDMILL RIDGE',
    region: 'Golden Terraces',
    x: -236,
    z: 196,
    baseYOffset: null,
    markerHeight: 28,
    isPrimaryRelay: false,
    showHorizonTag: false,
    relayRadius: 15,
    description: 'Golden wheat-terrace windmill overlooking the southwestern sea cliffs.',
  },
  {
    id: 'basalt_arch',
    keyNumber: 7,
    name: 'Basalt Arch Tidal Ruins',
    shortName: 'BASALT ARCH',
    region: 'Eastern Shoal',
    x: 272,
    z: 136,
    baseYOffset: null,
    markerHeight: 26,
    isPrimaryRelay: false,
    showHorizonTag: false,
    relayRadius: 15,
    description: 'Volcanic sea-arch monument across the shallow 4x4 sandbar ford.',
  },
  {
    id: 'solis_trailhead',
    keyNumber: 8,
    name: 'Solis Trailhead Outpost',
    shortName: 'TRAILHEAD CAMP',
    region: 'Pine Switchbacks',
    x: 126,
    z: -246,
    baseYOffset: null,
    markerHeight: 14,
    isPrimaryRelay: false,
    showHorizonTag: false,
    relayRadius: 14,
    description: 'Highland 4x4 basecamp at the foot of the steep Mount Solis stairs.',
  },
  {
    id: 'canyon_watchtower',
    keyNumber: 9,
    name: 'Cinnabar Rim Sky-Ramp',
    shortName: 'GORGE RAMP',
    region: 'Canyon Rim',
    x: 48,
    z: 58,
    baseYOffset: null,
    markerHeight: 14,
    isPrimaryRelay: false,
    showHorizonTag: false,
    relayRadius: 14,
    description: 'Canyon cliff glider launch deck overlooking Helios Suspension Viaduct.',
  },
  {
    id: 'summit_sky_ramp',
    keyNumber: 10,
    name: 'Crown Summit Sky-Ramp',
    shortName: 'SUMMIT RAMP',
    region: 'Mount Solis 112m',
    x: 189,
    z: -266,
    baseYOffset: 111.6,
    markerHeight: 10,
    isPrimaryRelay: false,
    showHorizonTag: false,
    relayRadius: 14,
    description: 'High-altitude timber glider ramp launching across the entire archipelago.',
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
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'pharos_lighthouse'));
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
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'zenith_spire'));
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
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'verdant_windmill'));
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
  const basePos = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'basalt_arch'));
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

function buildTrailheadAndOverlookProps(animHandles) {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x82502c, roughness: 0.8 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xf4d58d, roughness: 0.6 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d99a6, roughness: 0.82 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6ac3c, roughness: 0.35, metalness: 0.62 });
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xc94a32, roughness: 0.55 });
  const wallIvoryMat = new THREE.MeshStandardMaterial({ color: 0xf9f3e6, roughness: 0.6 });
  const roofTerraMat = new THREE.MeshStandardMaterial({ color: 0xcf5432, roughness: 0.58 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x389c44, roughness: 0.72 });

  // 1. Crescent Harbour Pier & Coastal Village Cottages
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-46, 0, 88);
  pierGroup.rotation.y = -0.38;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 24), woodMat);
  deck.position.set(0, 1.35, -9);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pierGroup.add(deck);
  for (let z = 2; z >= -20; z -= 4.4) {
    for (const sx of [-1.9, 1.9]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 4.6, 7), woodMat);
      piling.position.set(sx, 0.1, z);
      piling.castShadow = true;
      pierGroup.add(piling);
    }
  }
  const pierLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff0b2, emissive: 0xffb338, emissiveIntensity: 1.2 })
  );
  pierLamp.position.set(-1.7, 3.1, -19.5);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.8, 6), woodMat);
  lampPost.position.set(-1.7, 2.2, -19.5);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), signMat);
  crate.position.set(1.2, 2.05, -16);
  crate.castShadow = true;
  pierGroup.add(lampPost, pierLamp, crate);
  group.add(pierGroup);

  // Harbour Village whitewashed cottages with glowing warm windows, market stalls & quay lanterns!
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe8a3,
    emissive: 0xffa62b,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  animHandles.windowGlowMat = windowGlowMat;

  const cottages = [
    { x: -33, z: 98, yaw: 0.35, w: 6.2, d: 4.8, h: 3.8 },
    { x: -25, z: 109, yaw: -0.22, w: 5.4, d: 4.4, h: 3.5 },
    { x: -41, z: 107, yaw: 0.72, w: 5.2, d: 4.2, h: 3.4 },
    { x: -19, z: 96, yaw: -0.45, w: 5.0, d: 4.1, h: 3.3 },
  ];
  for (const c of cottages) {
    const cy = sampleTerrainHeight(c.x, c.z);
    const cg = new THREE.Group();
    cg.position.set(c.x, cy, c.z);
    cg.rotation.y = c.yaw;
    const body = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), wallIvoryMat);
    body.position.y = c.h * 0.45;
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(c.w * 0.76, 2.35, 4), roofTerraMat);
    roof.position.y = c.h * 0.9 + 1.05;
    roof.rotation.y = Math.PI * 0.25;
    roof.castShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.4, 0.65), stoneMat);
    chimney.position.set(c.w * 0.24, c.h + 1.1, -0.4);
    for (const wx of [-c.w * 0.24, c.w * 0.24]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, c.d + 0.12), windowGlowMat);
      win.position.set(wx, c.h * 0.52, 0);
      cg.add(win);
    }
    cg.add(body, roof, chimney);
    group.add(cg);
  }

  // Colourful Harbour Quay Market Stalls & Glowing String-Lantern Posts
  const stallAwnings = [
    { x: -39.5, z: 92.5, yaw: 0.22, color: 0xe85a38 },
    { x: -35.0, z: 88.5, yaw: -0.15, color: 0x2b94d6 },
  ];
  for (const st of stallAwnings) {
    const sy = sampleTerrainHeight(st.x, st.z);
    const sg = new THREE.Group();
    sg.position.set(st.x, sy, st.z);
    sg.rotation.y = st.yaw;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.6), woodMat);
    counter.position.y = 0.48;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.22, 2.3),
      new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.6 })
    );
    canopy.position.y = 2.35;
    canopy.rotation.x = 0.14;
    canopy.castShadow = true;
    for (const px of [-1.45, 1.45]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 6), woodMat);
      pole.position.set(px, 1.18, -0.7);
      sg.add(pole);
    }
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), windowGlowMat);
    lantern.position.set(0, 2.08, 0.88);
    sg.add(counter, canopy, lantern);
    group.add(sg);
  }

  // Distant ambient horizon sloop + moored Harbour fishing dory bobbing in the turquoise cove
  animHandles.sailboats = [];
  const distantBoat = new THREE.Group();
  distantBoat.position.set(-146, 0.14, -44);
  distantBoat.rotation.y = 0.52;
  const dHull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 6.2), hullMat);
  dHull.position.y = 0.35;
  const dSail = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6.8, 3), wallIvoryMat);
  dSail.position.set(0, 4.1, 0.2);
  distantBoat.add(dHull, dSail);
  group.add(distantBoat);
  animHandles.sailboats.push({ mesh: distantBoat, baseY: 0.14, phase: 1.2 });

  const coveDory = new THREE.Group();
  coveDory.position.set(-60, 0.1, 86);
  coveDory.rotation.y = -0.85;
  const doryHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.55, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x2989c9, roughness: 0.55 })
  );
  doryHull.position.y = 0.24;
  const doryLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), windowGlowMat);
  doryLantern.position.set(0, 0.72, 1.55);
  coveDory.add(doryHull, doryLantern);
  group.add(coveDory);
  animHandles.sailboats.push({ mesh: coveDory, baseY: 0.1, phase: 2.7 });

  // Circling Flocks of Soaring White Sea-Birds across Crescent Bay, Helios Gorge & Coral Atoll!
  animHandles.seabirds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xfffdf7, side: THREE.DoubleSide });
  const birdCenters = [
    { cx: -24, cy: 29, cz: 48, r: 22, count: 6 },
    { cx: 18, cy: 42, cz: -24, r: 26, count: 6 },
    { cx: -168, cy: 26, cz: 32, r: 30, count: 6 },
  ];
  for (const flock of birdCenters) {
    for (let b = 0; b < flock.count; b++) {
      const bird = new THREE.Group();
      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 0.28), birdMat);
      leftWing.position.x = -0.42;
      leftWing.rotation.z = 0.22;
      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 0.28), birdMat);
      rightWing.position.x = 0.42;
      rightWing.rotation.z = -0.22;
      bird.add(leftWing, rightWing);
      group.add(bird);
      animHandles.seabirds.push({
        bird,
        leftWing,
        rightWing,
        cx: flock.cx,
        cy: flock.cy + (b % 3) * 2.8,
        cz: flock.cz,
        radius: flock.r + (b % 2) * 5.5,
        phase: (b / flock.count) * Math.PI * 2,
        speed: 0.42 + (b % 3) * 0.08,
      });
    }
  }

  // 2. Outer Solis Coral Atoll Sanctuary & Tropical Palms (-212, 18)
  const atollPos = { x: -212, z: 18 };
  const atollY = sampleTerrainHeight(atollPos.x, atollPos.z);
  const atollGroup = new THREE.Group();
  atollGroup.position.set(atollPos.x, atollY, atollPos.z);

  const rotundaBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.6, 1.5, 12), signMat);
  rotundaBase.position.y = 0.65;
  rotundaBase.receiveShadow = true;
  atollGroup.add(rotundaBase);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 6.2, 8), wallIvoryMat);
    col.position.set(Math.cos(a) * 4.2, 4.4, Math.sin(a) * 4.2);
    col.castShadow = true;
    atollGroup.add(col);
  }
  const atollDome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), brassMat);
  atollDome.position.y = 7.4;
  atollDome.castShadow = true;
  const spireFinial = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.6, 8), brassMat);
  spireFinial.position.y = 13.2;
  atollGroup.add(atollDome, spireFinial);
  group.add(atollGroup);

  // Tropical Palms along the outer coral ring
  for (let p = 0; p < 7; p++) {
    const ang = (p / 7) * Math.PI * 2 + 0.3;
    const px = -212 + Math.cos(ang) * 29;
    const pz = 18 + Math.sin(ang) * 29;
    const py = sampleTerrainHeight(px, pz);
    if (py < 0.6) continue;
    const palm = new THREE.Group();
    palm.position.set(px, py, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 6.2, 6), woodMat);
    trunk.position.y = 3.0;
    trunk.rotation.z = 0.14;
    trunk.castShadow = true;
    palm.add(trunk);
    for (let f = 0; f < 5; f++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.4, 4), palmLeafMat);
      frond.position.set(-0.4 + Math.cos((f * 6.28) / 5) * 1.3, 6.0, Math.sin((f * 6.28) / 5) * 1.3);
      frond.rotation.z = Math.PI * 0.42;
      frond.rotation.y = (f * 6.28) / 5;
      frond.castShadow = true;
      palm.add(frond);
    }
    group.add(palm);
  }

  // 3. World-Shaping Ancient Sea-Gate Flame Pillars across the Turquoise Strait!
  animHandles.seaGateFlames = [];
  const seaGateCoords = [
    [-82, 60],
    [-118, 46],
    [-154, 33],
    [-179, 23],
  ];
  for (const [gx, gz] of seaGateCoords) {
    const sg = new THREE.Group();
    sg.position.set(gx, 0, gz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, 8.8, 8), stoneMat);
    col.position.y = 3.8;
    col.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 0.95, 1.1, 8), brassMat);
    bowl.position.y = 8.5;
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0x64fff0,
      emissive: 0x2be0cf,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.35,
    });
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), flameMat);
    flame.scale.set(0.85, 1.55, 0.85);
    flame.position.y = 10.1;
    sg.add(col, bowl, flame);
    group.add(sg);
    animHandles.seaGateFlames.push({ flame, flameMat, lit: false, baseX: gx });
  }

  // 4. Two Wingsail Glider Timber Sky-Ramps (Mount Solis 112m Summit & Cinnabar Gorge Rim!)
  const buildGliderRamp = (rx, ry, rz, yaw) => {
    const rg = new THREE.Group();
    rg.position.set(rx, ry, rz);
    rg.rotation.y = yaw;
    const rampDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 7.6), woodMat);
    rampDeck.rotation.x = 0.14;
    rampDeck.position.set(0, 0.95, 2.2);
    rampDeck.castShadow = true;
    rampDeck.receiveShadow = true;
    const chevronMat = new THREE.MeshBasicMaterial({ color: 0x52fff0 });
    for (const cz of [0.6, 2.4, 4.2]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.36), chevronMat);
      strip.position.set(0, 1.14 + (cz - 2.2) * -0.14, cz);
      rg.add(strip);
    }
    for (const sx of [-1.45, 1.45]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 0.24), woodMat);
      strut.position.set(sx, 0.2, 4.4);
      const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.8, 6), brassMat);
      flagPole.position.set(sx, 2.1, 5.4);
      rg.add(strut, flagPole);
    }
    const windsock = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 8), roofTerraMat);
    windsock.rotation.z = -Math.PI * 0.45;
    windsock.position.set(1.45, 3.35, 5.4);
    rg.add(rampDeck, windsock);
    return rg;
  };
  group.add(
    buildGliderRamp(188.5, sampleTerrainHeight(188.5, -266.0), -266.0, -2.42),
    buildGliderRamp(48.0, sampleTerrainHeight(48.0, 58.0), 58.0, -2.72)
  );

  // 5. World-Shaping Golden Canyon & Strait Thermal Updraft Rings!
  animHandles.thermalColumns = [];
  for (const site of THERMAL_UPDRAFT_SITES) {
    const colGroup = new THREE.Group();
    colGroup.position.set(site.x, site.baseY, site.z);
    const rings = [];
    for (let r = 0; r < 3; r++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffd66b,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(9.5 - r * 1.1, 0.28, 8, 32), rMat);
      torus.rotation.x = Math.PI / 2;
      colGroup.add(torus);
      rings.push({ mesh: torus, mat: rMat, phase: r / 3 });
    }
    group.add(colGroup);
    animHandles.thermalColumns.push({
      rings,
      spanY: Math.min(54, site.topY - site.baseY),
      ignited: false,
    });
  }

  // 6. Solis Upper Trailhead stone bollards & Summit Stone-and-Brass Astrolabe Overlook Terrace
  for (let i = 0; i < 4; i++) {
    const bx = 130 + i * 1.9;
    const bz = -249 - i * 1.4;
    const by = sampleTerrainHeight(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 1.35, 8), stoneMat);
    bollard.position.set(bx, by + 0.65, bz);
    bollard.castShadow = true;
    group.add(bollard);
  }

  const terraceCenter = { x: 196.5, z: -272.5 };
  const ty = sampleTerrainHeight(terraceCenter.x, terraceCenter.z);
  const terrace = new THREE.Group();
  terrace.position.set(terraceCenter.x, ty, terraceCenter.z);

  const lowerSlab = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 11.8, 0.65, 12), slateMat);
  lowerSlab.position.y = 0.22;
  lowerSlab.receiveShadow = true;
  lowerSlab.castShadow = true;
  const upperSlab = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.1, 0.45, 12), stoneMat);
  upperSlab.position.y = 0.56;
  upperSlab.receiveShadow = true;
  const compassRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.75, 24), brassMat);
  compassRing.rotation.x = -Math.PI / 2;
  compassRing.position.y = 0.81;
  terrace.add(lowerSlab, upperSlab, compassRing);

  for (let i = 0; i < 7; i++) {
    const ang = Math.PI * 0.12 + (i / 6) * Math.PI * 0.82;
    const px = Math.cos(ang) * 9.6;
    const pz = Math.sin(ang) * 9.6;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.95), stoneMat);
    post.position.set(px, 1.05, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 1.12), brassMat);
    cap.position.set(px, 1.72, pz);
    terrace.add(post, cap);
  }
  group.add(terrace);

  return group;
}

function buildInstancedPineForestAndRocks(animHandles) {
  const group = new THREE.Group();

  // Deterministic placement of 3-Tier Stylized Emerald Pines, Golden-Amber Meadow Oaks & Coastal Boulders!
  const pineTransforms = [];
  const oakTransforms = [];
  const rockTransforms = [];

  for (let gx = -460; gx <= 460; gx += 25) {
    for (let gz = -460; gz <= 460; gz += 25) {
      const jitterX = Math.sin(gx * 12.9898 + gz * 78.233) * 10.5;
      const jitterZ = Math.cos(gx * 39.346 + gz * 11.135) * 10.5;
      const x = gx + jitterX;
      const z = gz + jitterZ;

      if (Math.hypot(x + 45, z - 246) < 28) continue;
      if (x > -38 && x < 38 && z > 32 && z < 248) continue;
      let nearLandmark = false;
      for (const lm of LANDMARK_REGISTRY) {
        if (Math.hypot(x - lm.x, z - lm.z) < 26) nearLandmark = true;
      }
      if (nearLandmark) continue;

      const grade = sampleRoadAndTrailGrading(x, z);
      if (grade.roadDist < 10.5 || grade.trailDist < 4.6) continue;

      const y = sampleTerrainHeight(x, z);
      const { slopeDeg } = sampleTerrainSlopeAndNormal(x, z);

      if (y > 4.2 && y < 71 && slopeDeg < 26) {
        const scale = 0.85 + ((Math.sin(x * 0.17 + z * 0.13) + 1) * 0.5) * 0.72;
        const inWarmMeadowOrWindmill =
          z > 42 || Math.hypot(x + 236, z - 196) < 125 || (x < -38 && z > -8);
        if (inWarmMeadowOrWindmill && y < 38 && ((Math.abs(Math.round(gx + gz)) % 3) !== 0)) {
          oakTransforms.push({ x, y, z, scale });
        } else {
          pineTransforms.push({ x, y, z, scale });
        }
      } else if (y > 1.2 && slopeDeg >= 18 && slopeDeg < 42 && rockTransforms.length < 160) {
        const scale = 0.9 + ((Math.cos(x * 0.23 - z * 0.19) + 1) * 0.5) * 1.4;
        rockTransforms.push({ x, y, z, scale });
      }
    }
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x663e22, roughness: 0.88 });
  const pineLowerMat = new THREE.MeshStandardMaterial({ color: 0x155233, roughness: 0.8 });
  const pineMidMat = new THREE.MeshStandardMaterial({ color: 0x206e42, roughness: 0.76 });
  const pineCrownMat = new THREE.MeshStandardMaterial({ color: 0x358f52, roughness: 0.72 });

  const pCount = pineTransforms.length;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.42, 2.7, 6), trunkMat, pCount);
  const conesLow = new THREE.InstancedMesh(new THREE.ConeGeometry(2.45, 3.6, 7), pineLowerMat, pCount);
  const conesMid = new THREE.InstancedMesh(new THREE.ConeGeometry(1.9, 3.3, 7), pineMidMat, pCount);
  const conesCrown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.32, 2.9, 7), pineCrownMat, pCount);
  conesLow.castShadow = true;
  conesMid.castShadow = true;
  conesCrown.castShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < pCount; i++) {
    const t = pineTransforms[i];
    const lean = Math.sin(i * 2.3) * 0.05;
    dummy.rotation.set(lean, (i * 1.7) % (Math.PI * 2), -lean * 0.7);
    dummy.scale.setScalar(t.scale);

    dummy.position.set(t.x, t.y + 1.15 * t.scale, t.z);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, t.y + 3.25 * t.scale, t.z);
    dummy.updateMatrix();
    conesLow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, t.y + 5.15 * t.scale, t.z);
    dummy.updateMatrix();
    conesMid.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, t.y + 6.95 * t.scale, t.z);
    dummy.updateMatrix();
    conesCrown.setMatrixAt(i, dummy.matrix);
  }
  group.add(trunks, conesLow, conesMid, conesCrown);

  // Stylized Golden-Amber & Chartreuse Broadleaf Meadow Oaks (Windmill Ridge & Sunlit Harbour Coast!)
  if (oakTransforms.length > 0) {
    const oCount = oakTransforms.length;
    const oakTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.44, 2.9, 6), trunkMat, oCount);
    const oakCanopyMain = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.15, 1),
      new THREE.MeshStandardMaterial({ color: 0xd99b2e, roughness: 0.76 }),
      oCount
    );
    const oakCanopyTop = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.55, 1),
      new THREE.MeshStandardMaterial({ color: 0x73a832, roughness: 0.76 }),
      oCount
    );
    oakCanopyMain.castShadow = true;
    oakCanopyTop.castShadow = true;

    for (let i = 0; i < oCount; i++) {
      const o = oakTransforms[i];
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.setScalar(o.scale);
      dummy.position.set(o.x, o.y + 1.3 * o.scale, o.z);
      dummy.updateMatrix();
      oakTrunks.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(o.scale * 1.15, o.scale * 0.88, o.scale * 1.12);
      dummy.position.set(o.x, o.y + 3.85 * o.scale, o.z);
      dummy.updateMatrix();
      oakCanopyMain.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(o.scale * 0.95, o.scale * 0.82, o.scale * 0.95);
      dummy.position.set(o.x + 0.55 * o.scale, o.y + 5.05 * o.scale, o.z - 0.35 * o.scale);
      dummy.updateMatrix();
      oakCanopyTop.setMatrixAt(i, dummy.matrix);
    }
    group.add(oakTrunks, oakCanopyMain, oakCanopyTop);
  }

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

  // Distant Misty Outer-Archipelago Mountain & Sea-Stack Ring (frames every sea horizon smoothly!)
  const horizonMountainMat = new THREE.MeshBasicMaterial({
    color: 0x6d8eb5,
    transparent: true,
    opacity: 0.58,
    fog: false,
  });
  animHandles.horizonMountainMat = horizonMountainMat;
  const outerPeaks = [
    { ang: -3.02, dist: 860, r: 185, h: 148 },
    { ang: -2.76, dist: 890, r: 175, h: 132 },
    { ang: -2.42, dist: 880, r: 165, h: 118 },
    { ang: -1.92, dist: 920, r: 195, h: 142 },
    { ang: -1.52, dist: 870, r: 170, h: 116 },
    { ang: -1.12, dist: 890, r: 160, h: 108 },
    { ang: -0.78, dist: 940, r: 185, h: 128 },
    { ang: 0.48, dist: 910, r: 170, h: 112 },
    { ang: 1.18, dist: 890, r: 160, h: 105 },
    { ang: 2.05, dist: 930, r: 190, h: 124 },
    { ang: 2.65, dist: 880, r: 155, h: 98 },
  ];
  for (const pk of outerPeaks) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(pk.r, pk.h, 7), horizonMountainMat);
    cone.position.set(Math.sin(pk.ang) * pk.dist, pk.h * 0.44 - 6, Math.cos(pk.ang) * pk.dist);
    cone.rotation.y = pk.ang;
    cone.scale.set(1.35, 1, 0.82);
    group.add(cone);
  }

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
  root.add(buildTrailheadAndOverlookProps(animHandles));
  root.add(buildInstancedPineForestAndRocks(animHandles));

  // Interactive Relay Calibration Terminals & Sleek Focused Horizon Triangulation Beams
  const heliosTarget = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'helios_viaduct'));
  const pharosTarget = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'pharos_lighthouse'));
  const atollTarget = getLandmarkWorldPosition(LANDMARK_REGISTRY.find((l) => l.id === 'coral_atoll'));

  for (const lm of LANDMARK_REGISTRY) {
    if (!lm.isPrimaryRelay) continue;
    const pos = getLandmarkWorldPosition(lm);
    const relayGroup = new THREE.Group();
    const offsetX =
      lm.id === 'helios_viaduct' ? 4.4 : lm.id === 'zenith_spire' ? 1.5 : lm.id === 'coral_atoll' ? 6.8 : 6.8;
    const offsetZ = lm.id === 'zenith_spire' ? 13.5 : lm.id === 'coral_atoll' ? 3.2 : -4.2;
    const px = pos.x + offsetX;
    const pz = pos.z + offsetZ;
    const py =
      lm.id === 'helios_viaduct'
        ? pos.y
        : lm.id === 'zenith_spire'
          ? sampleTerrainHeight(px, pz) + 0.78
          : sampleTerrainHeight(px, pz);

    relayGroup.position.set(px, py, pz);

    const pedMat = new THREE.MeshStandardMaterial({ color: 0x1d354d, roughness: 0.4, metalness: 0.5 });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.15, 1.85, 8), pedMat);
    pedestal.position.y = 0.92;
    pedestal.castShadow = true;
    relayGroup.add(pedestal);

    const gimbalMat = new THREE.MeshStandardMaterial({
      color: 0xffc952,
      emissive: 0xd68418,
      emissiveIntensity: 0.55,
      roughness: 0.26,
      metalness: 0.72,
    });
    const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.11, 10, 28), gimbalMat);
    gimbalRing.position.y = 2.48;
    gimbalRing.castShadow = true;
    relayGroup.add(gimbalRing);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xffc654,
      emissive: 0xff9b26,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), orbMat);
    orb.position.y = 2.48;
    relayGroup.add(orb);

    // Sleek, focused golden-cyan triangulation laser beams (never washing out the character or valley!)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x62fff2,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const beamHolder = new THREE.Group();
    if (lm.id !== 'zenith_spire') {
      const verticalNeedle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.18, 72, 10),
        beamMat
      );
      verticalNeedle.position.y = 38;
      beamHolder.add(verticalNeedle);
    }

    // Point-to-point horizon triangulation rays linking Zenith Spire -> Helios Viaduct & Pharos Beacon!
    if (lm.id === 'zenith_spire') {
      const makeLinkRay = (tx, ty, tz, hex) => {
        const start = new THREE.Vector3(0, 2.55, 0);
        const end = new THREE.Vector3(tx - px, ty - py, tz - pz);
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = dir.length();
        const rayMat = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        });
        const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 8), rayMat);
        ray.position.copy(start).addScaledVector(dir.clone().normalize(), len * 0.5);
        ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        return ray;
      };
      beamHolder.add(
        makeLinkRay(heliosTarget.x + 4.4, heliosTarget.y + 4.5, heliosTarget.z - 4.2, 0xffd666),
        makeLinkRay(pharosTarget.x, pharosTarget.y + 39.0, pharosTarget.z, 0x58fff0),
        makeLinkRay(atollTarget.x, atollTarget.y + 13.2, atollTarget.z, 0xffa84c)
      );
    }
    beamHolder.visible = false;
    relayGroup.add(beamHolder);

    const haloRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd76e,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const haloRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.35, 28), haloRingMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.12;
    relayGroup.add(haloRing);

    root.add(relayGroup);
    animHandles.relayPedestals.set(lm.id, {
      group: relayGroup,
      orb,
      orbMat,
      gimbalRing,
      skyBeam: beamHolder,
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
    entry.orbMat.emissiveIntensity = 1.45;
    entry.skyBeam.visible = true;
    entry.beamMat.opacity = 0.72;
    entry.haloRingMat.color.setHex(0x58fff0);
    entry.haloRingMat.opacity = 0.72;
  }

  // Tangible World-Shaping Landmark Effects!
  if (landmarkId === 'helios_viaduct' && isCalibrated && animHandles.thermalColumns) {
    for (const tc of animHandles.thermalColumns) {
      tc.ignited = true;
      for (const r of tc.rings) {
        r.mat.color.setHex(0xffe169);
        r.mat.opacity = 0.78;
      }
    }
  }
  if (landmarkId === 'coral_atoll' && isCalibrated && animHandles.seaGateFlames) {
    for (const sg of animHandles.seaGateFlames) {
      sg.lit = true;
      sg.flameMat.color.setHex(0xffcf54);
      sg.flameMat.emissive.setHex(0xff8c1a);
      sg.flameMat.emissiveIntensity = 1.65;
      sg.flameMat.opacity = 0.96;
    }
  }
  if (landmarkId === 'pharos_lighthouse' && isCalibrated && animHandles.lighthouseBeam) {
    animHandles.lighthouseBeam.traverse((child) => {
      if (child.isMesh && child.material) child.material.opacity = 0.34;
    });
  }
}

export function setWorldShapingSeaGatesLit(animHandles, isLit = true) {
  if (!animHandles.seaGateFlames) return;
  for (const sg of animHandles.seaGateFlames) {
    sg.lit = isLit;
    sg.flameMat.color.setHex(isLit ? 0xffcf54 : 0x64fff0);
    sg.flameMat.emissive.setHex(isLit ? 0xff8c1a : 0x2be0cf);
    sg.flameMat.emissiveIntensity = isLit ? 1.65 : 0.25;
    sg.flameMat.opacity = isLit ? 0.96 : 0.35;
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
  if (animHandles.sailboats) {
    for (const b of animHandles.sailboats) {
      b.mesh.position.y = b.baseY + Math.sin(elapsedSec * 1.8 + b.phase) * 0.1;
      b.mesh.rotation.z = Math.sin(elapsedSec * 1.4 + b.phase) * 0.05;
    }
  }
  if (animHandles.seabirds) {
    for (const sb of animHandles.seabirds) {
      const ang = sb.phase + elapsedSec * sb.speed;
      sb.bird.position.set(
        sb.cx + Math.cos(ang) * sb.radius,
        sb.cy + Math.sin(elapsedSec * 1.6 + sb.phase) * 1.4,
        sb.cz + Math.sin(ang) * sb.radius
      );
      sb.bird.rotation.y = -ang;
      const flap = Math.sin(elapsedSec * 6.8 + sb.phase * 3.0) * 0.34;
      sb.leftWing.rotation.z = 0.18 + flap;
      sb.rightWing.rotation.z = -0.18 - flap;
    }
  }
  if (animHandles.seaGateFlames) {
    for (const sg of animHandles.seaGateFlames) {
      sg.flame.rotation.y = elapsedSec * 2.4;
      const flicker = sg.lit ? 1.15 + Math.sin(elapsedSec * 7.5 + sg.baseX) * 0.18 : 0.75;
      sg.flame.scale.set(0.85 * flicker, 1.55 * flicker, 0.85 * flicker);
    }
  }
  if (animHandles.thermalColumns) {
    for (const tc of animHandles.thermalColumns) {
      const speed = tc.ignited ? 0.28 : 0.14;
      for (const r of tc.rings) {
        const u = (r.phase + elapsedSec * speed) % 1;
        r.mesh.position.y = u * tc.spanY;
        const fade = Math.sin(u * Math.PI);
        r.mesh.scale.setScalar(0.82 + u * 0.42);
        r.mat.opacity = (tc.ignited ? 0.75 : 0.36) * fade;
      }
    }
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

export function setLandmarksDuskLighting(animHandles, duskBlend) {
  if (animHandles.windowGlowMat) {
    animHandles.windowGlowMat.emissiveIntensity = 0.75 + duskBlend * 2.15;
  }
  if (animHandles.lighthouseBeam) {
    animHandles.lighthouseBeam.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.opacity = 0.24 + duskBlend * 0.34;
      }
    });
  }
  if (animHandles.horizonMountainMat) {
    const cDay = new THREE.Color(0x6d8eb5);
    const cDusk = new THREE.Color(0x7c5378);
    animHandles.horizonMountainMat.color.copy(cDay).lerp(cDusk, duskBlend);
  }
}
