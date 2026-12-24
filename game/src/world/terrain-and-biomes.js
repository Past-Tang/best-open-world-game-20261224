// Continuous deterministic 3D terrain heightfield, roadbed carving, biome classifier,
// stylized contour-shaded archipelago mesh, and animated turquoise ocean with shoreline foam.

import * as THREE from 'three';
import { sampleRoadAndTrailGrading } from './roads-trails-and-viaduct.js';

export const WORLD_HALF_SIZE = 540;
export const WATER_LEVEL_Y = 0;

function gaussian2D(x, z, cx, cz, rx, rz) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function deterministicRidgeFbm(x, z) {
  const n1 = Math.sin(x * 0.013 + 0.7) * Math.cos(z * 0.012 - 0.4);
  const n2 = Math.sin((x + z) * 0.027 + 1.9) * Math.cos((x - z) * 0.024 - 1.1);
  const n3 = Math.sin(x * 0.061 - z * 0.053 + 2.4);
  return n1 * 3.8 + n2 * 1.65 + n3 * 0.55;
}

/**
 * Raw un-graded archipelago terrain elevation across Aurelia Sound & Crown Peak.
 */
export function sampleRawArchipelagoHeight(x, z) {
  // Base island landmass shelf fading into surrounding ocean past ~430m radius
  const radial = Math.hypot(x * 0.94, (z + 20) * 0.92);
  let h = 16.5 - smoothstep(235, 455, radial) * 32.0;

  // Suncrest Overlook & southern coastal plateau
  h += 12.5 * gaussian2D(x, z, -42, 248, 125, 92);

  // Verdant Windmill rolling southwestern hills
  h += 21.0 * gaussian2D(x, z, -236, 196, 108, 95);

  // Pharos Tide-Gate northwestern rocky headland
  h += 19.5 * gaussian2D(x, z, -175, -115, 78, 56);
  h += 12.0 * gaussian2D(x, z, -65, -126, 95, 54);

  // Northern pine foothills & Helios north canyon bluff
  h += 21.5 * gaussian2D(x, z, 52, -135, 130, 88);

  // Mount Solis majestic alpine massif & snow-crowned summit (Northeast horizon icon!)
  const solisFoothill = 36.0 * gaussian2D(x, z, 155, -245, 145, 120);
  const solisPeak = 64.0 * gaussian2D(x, z, 205, -285, 76, 68);
  const solisRidge = 22.0 * gaussian2D(x, z, 248, -215, 68, 82);
  h += solisFoothill + solisPeak + solisRidge;

  // Crescent Turquoise Bay (carved west of the highway between Suncrest & Pharos Headland)
  h -= 24.5 * gaussian2D(x, z, -118, 72, 112, 92);
  h -= 18.0 * gaussian2D(x, z, -235, 38, 105, 86);

  // Cinnabar River Gorge cutting East-West directly underneath Helios Span Viaduct
  const gorgeCenterZ = -30 + 16 * Math.sin(x * 0.0085);
  const gorgeDist = Math.abs(z - gorgeCenterZ);
  const gorgeReach = 1 - smoothstep(185, 320, Math.abs(x - 10));
  const gorgeCarve = (1 - smoothstep(14, 56, gorgeDist)) * 31.5 * gorgeReach;
  h -= gorgeCarve;

  // South viaduct promontory & North viaduct bluff shoulders so bridge abutments sit on bold cliffs
  h += 11.5 * gaussian2D(x, z, 14, 44, 44, 30);
  h += 10.5 * gaussian2D(x, z, 38, -102, 46, 32);

  // Eastern Coral Cove, Shallow Turquoise Sandbar Ford, and Basalt Arch Island
  h -= 17.5 * gaussian2D(x, z, 188, 134, 90, 96);
  // Shallow drivable sandbar ridge across the turquoise shoal
  const sandbarBand = gaussian2D(x, z, 196, 134, 58, 19);
  h += sandbarBand * 6.4;
  // Basalt Arch Offshore Island rising boldly beyond the sandbar ford
  h += 25.5 * gaussian2D(x, z, 276, 136, 56, 52);

  // Multi-octave deterministic ridge & coastal rock detail (attenuated in shallow bay/sandbar)
  const detailScale = 0.35 + 0.65 * smoothstep(2, 34, Math.abs(h));
  h += deterministicRidgeFbm(x, z) * detailScale;

  return h;
}

/**
 * Canonical 3D terrain elevation at (x, z), seamlessly blending drivable roadbeds
 * and carved alpine foot-trail ledges into the archipelago landmass.
 */
export function sampleTerrainHeight(x, z) {
  let h = sampleRawArchipelagoHeight(x, z);
  const grade = sampleRoadAndTrailGrading(x, z);

  if (grade.roadDist < 18.0) {
    const inner = grade.roadKind === 'shoal' ? 5.2 : 6.4;
    const blend = 1 - smoothstep(inner, 18.0, grade.roadDist);
    h = h * (1 - blend) + (grade.roadY - 0.24) * blend;
  }

  if (grade.trailDist < 7.5) {
    const trailBlend = (1 - smoothstep(2.4, 7.5, grade.trailDist)) * 0.92;
    h = h * (1 - trailBlend) + (grade.trailY - 0.16) * trailBlend;
  }

  // Elevated panoramic Crown Summit Mesa (111.5m) atop Mount Solis towering above every surrounding ridge!
  const summitDist = Math.hypot(x - 202, z + 282);
  if (summitDist < 36) {
    const plazaBlend = 1 - smoothstep(18, 36, summitDist);
    h = h * (1 - plazaBlend) + 111.5 * plazaBlend;
  }

  return h;
}

/**
 * Computes terrain surface normal and slope angle in degrees using central differences.
 */
export function sampleTerrainSlopeAndNormal(x, z, step = 1.1) {
  const hL = sampleTerrainHeight(x - step, z);
  const hR = sampleTerrainHeight(x + step, z);
  const hD = sampleTerrainHeight(x, z - step);
  const hU = sampleTerrainHeight(x, z + step);

  const nx = hL - hR;
  const ny = 2 * step;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  const normal = { x: nx / len, y: ny / len, z: nz / len };
  const slopeRad = Math.acos(Math.max(-1, Math.min(1, normal.y)));
  const slopeDeg = (slopeRad * 180) / Math.PI;
  return { normal, slopeDeg };
}

/**
 * Classifies surface biome & named world region for both 3D vertex coloring, cartographic map matching,
 * and region discovery banners.
 */
export function classifySurfaceBiome(x, z, height = sampleTerrainHeight(x, z), slopeDeg = 0) {
  if (height < -2.6) return { id: 'deep_water', label: 'AURELIA SOUND', rgb: [0.06, 0.43, 0.62] };
  if (height < 0.05) return { id: 'turquoise_shoal', label: 'TURQUOISE SHOAL', rgb: [0.16, 0.78, 0.76] };
  if (height < 3.2 && slopeDeg < 22) return { id: 'golden_cove', label: 'GOLDEN SAND COVE', rgb: [0.93, 0.8, 0.49] };

  // Warm cinnabar canyon rock walls along the central gorge
  const gorgeCenterZ = -30 + 16 * Math.sin(x * 0.0085);
  if (Math.abs(z - gorgeCenterZ) < 64 && height < 29 && slopeDeg > 17) {
    return { id: 'cinnabar_canyon', label: 'CINNABAR GORGE', rgb: [0.77, 0.33, 0.19] };
  }

  if (height >= 76) {
    return slopeDeg > 34
      ? { id: 'alpine_granite', label: 'MOUNT SOLIS CRAGS', rgb: [0.46, 0.52, 0.6] }
      : { id: 'summit_snow', label: 'CROWN SNOWCAP', rgb: [0.96, 0.98, 1.0] };
  }

  if (height >= 53 || slopeDeg > 28) {
    return { id: 'alpine_granite', label: 'GRANITE HIGHLANDS', rgb: [0.45, 0.5, 0.56] };
  }

  if (slopeDeg > 19) {
    return { id: 'warm_cliff', label: 'TERRACOTTA BLUFFS', rgb: [0.69, 0.43, 0.27] };
  }

  if (height > 30) {
    return { id: 'pine_ridge', label: 'EMERALD PINE RIDGE', rgb: [0.14, 0.46, 0.25] };
  }

  return { id: 'coastal_meadow', label: 'COASTAL TERRACE', rgb: [0.22, 0.58, 0.28] };
}

export function resolveNamedRegion(x, z) {
  if (Math.hypot(x - 205, z + 285) < 115) return 'MOUNT SOLIS SUMMIT';
  if (Math.hypot(x + 175, z + 115) < 95) return 'PHAROS TIDE-GATE HEADLAND';
  if (Math.hypot(x - 26, z + 30) < 95) return 'HELIOS SPAN & CINNABAR GORGE';
  if (Math.hypot(x - 272, z - 136) < 95) return 'BASALT ARCH ISLAND';
  if (Math.hypot(x + 236, z - 196) < 105) return 'VERDANT WINDMILL TERRACE';
  if (Math.hypot(x + 45, z - 250) < 105) return 'SUNCREST OVERLOOK';
  return 'AURELIA SOUND PENINSULA';
}

function createTerrainDetailCanvasTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Neutral-warm base (~0.95 luminance) so vertex biome colors stay vibrant while gaining crisp micro-detail
  ctx.fillStyle = '#f2f0e8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle diagonal sandstone/granite strata bands
  for (let y = 0; y < 512; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255, 250, 236, 0.22)' : 'rgba(120, 110, 92, 0.08)';
    ctx.fillRect(0, y, 512, 3);
  }

  // Deterministic grass-blade tufts, pebble grain & tiny sunlit wildflower speckles
  for (let i = 0; i < 3400; i++) {
    const px = (i * 173 + (i % 37) * 29) & 511;
    const py = (i * 293 + (i % 53) * 17) & 511;
    if (i % 19 === 0) {
      // Warm golden-ivory wildflower / mica speckle
      ctx.fillStyle = 'rgba(255, 246, 200, 0.55)';
      ctx.fillRect(px, py, 3, 3);
    } else if (i % 3 === 0) {
      // Crisp dark turf blade / rock pore
      ctx.fillStyle = 'rgba(65, 78, 58, 0.16)';
      ctx.fillRect(px, py, 2, 5);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(px, py, 2, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOceanShimmerTextures() {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    for (let x = 0; x < size; x += 4) {
      const wave =
        Math.sin((x / size) * Math.PI * 8 + Math.cos((y / size) * Math.PI * 4) * 1.4) * 0.5 +
        Math.cos((y / size) * Math.PI * 12 + (x / size) * Math.PI * 2) * 0.5;
      const lum = Math.round(128 + wave * 95);
      bctx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bctx.fillRect(x, y, 4, 3);
    }
  }

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(46, 46);
  return bumpTex;
}

/**
 * Generates the high-resolution textured & vertex-colored archipelago terrain mesh with topographic
 * contour bands and procedural grass/strata CanvasTexture so terrain never looks like flat clay.
 */
export function buildArchipelagoTerrainMesh(segments = 256) {
  const size = WORLD_HALF_SIZE * 2;
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const uvs = geo.attributes.uv;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleTerrainHeight(x, z);
    pos.setY(i, y);
    uvs.setXY(i, (x + WORLD_HALF_SIZE) / size, (z + WORLD_HALF_SIZE) / size);
  }

  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = Math.max(-1, Math.min(1, norm.getY(i)));
    const slopeDeg = (Math.acos(ny) * 180) / Math.PI;

    const biome = classifySurfaceBiome(x, z, y, slopeDeg);
    let [r, g, b] = biome.rgb;

    // Micro-dithered organic color variation + 7m contour relief shading
    const micro = Math.sin(x * 0.19 + z * 0.17) * 0.045 + Math.cos(x * 0.07 - z * 0.11) * 0.035;
    r += micro * 0.6;
    g += micro * 0.85;
    b += micro * 0.4;

    if (y > 1.5 && y < 86) {
      const contour = Math.abs((((y % 7) + 7) % 7) - 3.5);
      const bandBoost = contour < 0.34 ? 0.88 : 1.0 + y * 0.0011;
      r *= bandBoost;
      g *= bandBoost;
      b *= bandBoost;
    }

    // Warm gravel shoulder blend beside paved highways
    const grade = sampleRoadAndTrailGrading(x, z);
    if (grade.roadDist < 9.2 && y > 0.2) {
      const shoulder = 1 - smoothstep(5.4, 9.2, grade.roadDist);
      r = r * (1 - shoulder * 0.6) + 0.78 * (shoulder * 0.6);
      g = g * (1 - shoulder * 0.6) + 0.63 * (shoulder * 0.6);
      b = b * (1 - shoulder * 0.6) + 0.43 * (shoulder * 0.6);
    }

    colors[i * 3] = Math.min(1, Math.max(0, r));
    colors[i * 3 + 1] = Math.min(1, Math.max(0, g));
    colors[i * 3 + 2] = Math.min(1, Math.max(0, b));
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    map: createTerrainDetailCanvasTexture(),
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.02,
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArchipelagoTerrain';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/**
 * Builds the specular golden-hour ocean plane with ripple bump-shimmer and multi-ring white shoreline foam.
 */
export function buildStylizedOceanAndFoam(segments = 192) {
  const oceanSize = WORLD_HALF_SIZE * 3.4;
  const geo = new THREE.PlaneGeometry(oceanSize, oceanSize, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const baseDepths = new Float32Array(pos.count);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const clampedX = Math.max(-WORLD_HALF_SIZE, Math.min(WORLD_HALF_SIZE, x));
    const clampedZ = Math.max(-WORLD_HALF_SIZE, Math.min(WORLD_HALF_SIZE, z));
    const groundY =
      Math.abs(x) > WORLD_HALF_SIZE || Math.abs(z) > WORLD_HALF_SIZE
        ? -16
        : sampleTerrainHeight(clampedX, clampedZ);
    const depth = Math.max(0, WATER_LEVEL_Y - groundY);
    baseDepths[i] = depth;

    // Bright white shoreline surf contour -> luminous tropical turquoise shoal -> rich cobalt-cerulean sea
    let r = 0.05;
    let g = 0.42;
    let b = 0.66;

    if (depth < 1.15 && groundY <= 0.45) {
      r = 0.96;
      g = 0.99;
      b = 1.0;
    } else if (depth < 2.3 && groundY <= 0.2 && Math.sin(depth * 9.5) > 0.15) {
      // Secondary outer surf ripple line!
      r = 0.76;
      g = 0.96;
      b = 0.97;
    } else if (depth < 4.5) {
      const t = (depth - 1.15) / 3.35;
      r = 0.18 * (1 - t) + 0.08 * t;
      g = 0.85 * (1 - t) + 0.58 * t;
      b = 0.84 * (1 - t) + 0.74 * t;
    } else {
      const t = Math.min(1, (depth - 4.5) / 11.0);
      r = 0.08 * (1 - t) + 0.04 * t;
      g = 0.58 * (1 - t) + 0.33 * t;
      b = 0.74 * (1 - t) + 0.58 * t;
    }

    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.userData.baseDepths = baseDepths;

  const waveBump = createOceanShimmerTextures();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: waveBump,
    bumpScale: 0.38,
    roughness: 0.13,
    metalness: 0.26,
    transparent: true,
    opacity: 0.92,
  });

  const oceanMesh = new THREE.Mesh(geo, mat);
  oceanMesh.position.y = WATER_LEVEL_Y;
  oceanMesh.name = 'AureliaOcean';
  oceanMesh.receiveShadow = true;
  oceanMesh.userData.waveBump = waveBump;
  return oceanMesh;
}

export function animateOceanWaves(oceanMesh, elapsedSec) {
  const geo = oceanMesh.geometry;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const swell =
      Math.sin(x * 0.038 + elapsedSec * 1.6) * 0.12 +
      Math.cos(z * 0.044 - elapsedSec * 1.3) * 0.09;
    pos.setY(i, swell);
  }
  pos.needsUpdate = true;
  if (oceanMesh.userData.waveBump) {
    oceanMesh.userData.waveBump.offset.set(elapsedSec * 0.018, elapsedSec * 0.012);
  }
}
