// Road splines, elevated Helios Span Viaduct deck collision & mesh, and steep alpine foot trails.
// Engineered so terrain-and-biomes.js grades grounded roadbeds smoothly while Cinnabar Gorge drops
// cleanly underneath the twin-arch canyon viaduct.

import * as THREE from 'three';

export const VIADUCT_SPAN = {
  ax: 14,
  az: 34,
  ay: 26.8,
  bx: 38,
  bz: -94,
  by: 29.8,
  deckHalfWidth: 6.4,
  curbHalfWidth: 7.3,
};

// Primary paved ochre highway from Verdant Windmill -> Suncrest Overlook -> Helios Viaduct -> Solis Trailhead
const MAIN_HIGHWAY_WAYPOINTS = [
  [-236, 31.0, 196],
  [-175, 28.4, 232],
  [-108, 26.2, 254],
  [-45, 24.5, 250],
  [2, 20.4, 212],
  [14, 16.8, 150],
  [11, 21.6, 92],
  [14, 26.8, 34],   // South viaduct abutment
  [26, 28.4, -30],  // Mid-span Helios Viaduct over Cinnabar Gorge
  [38, 29.8, -94],  // North viaduct abutment
  [44, 30.6, -112], // North Viaduct Plaza junction
  [104, 39.5, -154],
  [72, 47.8, -206],
  [126, 56.0, -246], // Solis Upper Trailhead parking plaza
];

// Northern coastal bluff spur from North Viaduct Plaza -> Pharos Tide-Gate Lighthouse
const PHAROS_BLUFF_SPUR_WAYPOINTS = [
  [44, 30.6, -112],
  [-8, 27.6, -124],
  [-68, 25.2, -128],
  [-124, 23.6, -122],
  [-175, 22.5, -115],
];

// Eastern beach & shallow turquoise sandbar ford to Basalt Arch Island
const SHOAL_FORD_SPUR_WAYPOINTS = [
  [14, 16.8, 150],
  [68, 9.4, 144],
  [126, 2.4, 134],
  [176, -0.42, 133],
  [218, -0.38, 135],
  [272, 15.5, 136],
];

// Foot-only steep alpine granite stairs & ridge trail from Upper Trailhead to Mount Solis Summit Mesa
const ALPINE_SUMMIT_FOOT_WAYPOINTS = [
  [126, 56.0, -246],
  [152, 69.0, -266],
  [175, 84.5, -254],
  [189, 100.5, -265],
  [197, 111.5, -273],
];

// Scenic canyon-rim foot shortcut from Suncrest east ridge to South Viaduct overlook
const CANYON_RIM_FOOT_WAYPOINTS = [
  [-24, 23.5, 232],
  [36, 22.0, 178],
  [54, 25.4, 102],
  [24, 26.8, 42],
];

// Maritime Sail-Skiff sea lanes linking Crescent Harbour Pier -> Coral Atoll -> Pharos Cove & Gorge Channel
const SEA_LANE_ATOLL_WAYPOINTS = [
  [-51, 0.1, 72],
  [-92, 0.1, 58],
  [-138, 0.1, 42],
  [-176, 0.1, 24],
  [-184, 0.1, -38],
  [-172, 0.1, -84],
];

const SEA_LANE_GORGE_WAYPOINTS = [
  [-51, 0.1, 72],
  [-48, 0.1, -18],
  [26, 0.1, -30],
  [124, 0.1, -22],
  [178, 0.1, 68],
];

function densifyPolyline3D(rawPoints, samplesPerSegment = 14) {
  const vectors = rawPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'centripetal', 0.35);
  const totalSamples = Math.max(24, (rawPoints.length - 1) * samplesPerSegment);
  const pts = curve.getPoints(totalSamples);
  let cumulative = 0;
  return pts.map((pt, idx) => {
    if (idx > 0) cumulative += pt.distanceTo(pts[idx - 1]);
    return { x: pt.x, y: pt.y, z: pt.z, s: cumulative };
  });
}

export const HIGHWAY_MAIN_SAMPLES = densifyPolyline3D(MAIN_HIGHWAY_WAYPOINTS, 18);
export const PHAROS_SPUR_SAMPLES = densifyPolyline3D(PHAROS_BLUFF_SPUR_WAYPOINTS, 16);
export const SHOAL_SPUR_SAMPLES = densifyPolyline3D(SHOAL_FORD_SPUR_WAYPOINTS, 16);
export const ALPINE_TRAIL_SAMPLES = densifyPolyline3D(ALPINE_SUMMIT_FOOT_WAYPOINTS, 16);
export const CANYON_TRAIL_SAMPLES = densifyPolyline3D(CANYON_RIM_FOOT_WAYPOINTS, 14);
export const SEA_LANE_ATOLL_SAMPLES = densifyPolyline3D(SEA_LANE_ATOLL_WAYPOINTS, 12);
export const SEA_LANE_GORGE_SAMPLES = densifyPolyline3D(SEA_LANE_GORGE_WAYPOINTS, 12);

export function sampleMaritimeSeaLanes() {
  return {
    atoll: SEA_LANE_ATOLL_SAMPLES,
    gorge: SEA_LANE_GORGE_SAMPLES,
  };
}

function nearestOnSampledPolyline(samples, x, z) {
  let bestDistSq = Infinity;
  let bestY = 0;
  let bestX = x;
  let bestZ = z;
  let bestS = 0;

  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    let t = lenSq > 1e-6 ? ((x - a.x) * abx + (z - a.z) * abz) / lenSq : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const dx = x - px;
    const dz = z - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestY = a.y + (b.y - a.y) * t;
      bestX = px;
      bestZ = pz;
      bestS = a.s + (b.s - a.s) * t;
    }
  }
  return {
    dist: Math.sqrt(bestDistSq),
    y: bestY,
    x: bestX,
    z: bestZ,
    s: bestS,
  };
}

/**
 * Evaluates whether (x, z) lies inside the elevated Helios Span Viaduct corridor (`0 <= u <= 1`).
 */
export function queryViaductSpanProjection(x, z) {
  const dx = VIADUCT_SPAN.bx - VIADUCT_SPAN.ax;
  const dz = VIADUCT_SPAN.bz - VIADUCT_SPAN.az;
  const lenSq = dx * dx + dz * dz;
  const u = ((x - VIADUCT_SPAN.ax) * dx + (z - VIADUCT_SPAN.az) * dz) / lenSq;
  const clampedU = Math.max(0, Math.min(1, u));
  const cx = VIADUCT_SPAN.ax + dx * clampedU;
  const cz = VIADUCT_SPAN.az + dz * clampedU;
  const lateralDist = Math.hypot(x - cx, z - cz);
  // Mild parabolic crown in the center of the bridge (+0.9m)
  const archCrown = Math.sin(clampedU * Math.PI) * 0.9;
  const deckY = VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * clampedU + archCrown;
  return {
    u,
    clampedU,
    cx,
    cz,
    lateralDist,
    deckY,
    isSuspendedSpan: u > 0.03 && u < 0.97,
  };
}

/**
 * Planar roadbed & trail grading query used by terrain-and-biomes.js to carve drivable road embankments
 * and stepped alpine ledges while leaving Cinnabar Gorge un-raised beneath Helios Span Viaduct.
 */
export function sampleRoadAndTrailGrading(x, z) {
  const viaduct = queryViaductSpanProjection(x, z);
  const mainHit = nearestOnSampledPolyline(HIGHWAY_MAIN_SAMPLES, x, z);
  const pharosHit = nearestOnSampledPolyline(PHAROS_SPUR_SAMPLES, x, z);
  const shoalHit = nearestOnSampledPolyline(SHOAL_SPUR_SAMPLES, x, z);
  const alpineHit = nearestOnSampledPolyline(ALPINE_TRAIL_SAMPLES, x, z);
  const canyonHit = nearestOnSampledPolyline(CANYON_TRAIL_SAMPLES, x, z);

  // Pick closest road corridor, suppressing main highway terrain fill over the suspended viaduct canyon
  let roadDist = Infinity;
  let roadY = 0;
  let roadKind = 'none';

  if (!viaduct.isSuspendedSpan || viaduct.lateralDist > 22) {
    let mainCutFade = 1;
    if (viaduct.u > -0.04 && viaduct.u < 1.04) {
      const edgeDist = Math.min(Math.abs(viaduct.u), Math.abs(1 - viaduct.u));
      if (viaduct.isSuspendedSpan) mainCutFade = 0;
      else mainCutFade = Math.min(1, edgeDist / 0.05);
    }
    if (mainCutFade > 0.01 && mainHit.dist < roadDist) {
      roadDist = mainHit.dist / mainCutFade;
      roadY = mainHit.y;
      roadKind = 'highway';
    }
  }

  if (pharosHit.dist < roadDist) {
    roadDist = pharosHit.dist;
    roadY = pharosHit.y;
    roadKind = 'highway';
  }

  if (shoalHit.dist < roadDist) {
    roadDist = shoalHit.dist;
    roadY = shoalHit.y;
    roadKind = 'shoal';
  }

  const trailHit = alpineHit.dist <= canyonHit.dist ? alpineHit : canyonHit;
  return {
    roadDist,
    roadY,
    roadKind,
    trailDist: trailHit.dist,
    trailY: trailHit.y,
    isAlpineTrail: alpineHit.dist <= canyonHit.dist && alpineHit.dist < 4.5,
  };
}

/**
 * Runtime surface & bridge deck collision query for both Nomad 4x4 Rover and Explorer on foot.
 * Supports true 3D over/under viaduct traversal: entities near or above deck level ride smoothly
 * on the bridge deck with curbs, while entities down in Cinnabar Gorge pass freely underneath!
 */
export function queryRoadAndBridgeSurface(x, z, terrainY, entityY = terrainY) {
  const viaduct = queryViaductSpanProjection(x, z);
  if (
    viaduct.u >= -0.02 &&
    viaduct.u <= 1.02 &&
    viaduct.lateralDist <= VIADUCT_SPAN.curbHalfWidth &&
    entityY >= viaduct.deckY - 6.5
  ) {
    return {
      onBridge: true,
      groundY: viaduct.deckY,
      surfaceType: 'viaduct',
      surfaceLabel: 'HELIOS VIADUCT · GRIP 100%',
      traction: 1.0,
      rollingDrag: 0.14,
      lateralDist: viaduct.lateralDist,
      bridgeCenterX: viaduct.cx,
      bridgeCenterZ: viaduct.cz,
      bridgeHalfWidth: VIADUCT_SPAN.deckHalfWidth,
    };
  }

  const mainHit = nearestOnSampledPolyline(HIGHWAY_MAIN_SAMPLES, x, z);
  const pharosHit = nearestOnSampledPolyline(PHAROS_SPUR_SAMPLES, x, z);
  const pavedDist = Math.min(
    viaduct.isSuspendedSpan ? Infinity : mainHit.dist,
    pharosHit.dist
  );

  if (pavedDist <= 5.6) {
    return {
      onBridge: false,
      groundY: terrainY,
      surfaceType: 'highway',
      surfaceLabel: 'OCHRE HIGHWAY · GRIP 100%',
      traction: 1.0,
      rollingDrag: 0.16,
      lateralDist: pavedDist,
    };
  }

  const shoalHit = nearestOnSampledPolyline(SHOAL_SPUR_SAMPLES, x, z);
  if (shoalHit.dist <= 5.2) {
    const inShallowFord = terrainY < 0.25;
    return {
      onBridge: false,
      groundY: terrainY,
      surfaceType: inShallowFord ? 'ford' : 'sand_road',
      surfaceLabel: inShallowFord ? 'SANDBAR FORD · HYDRO DRAG' : 'COASTAL TRACK · GRIP 88%',
      traction: inShallowFord ? 0.74 : 0.88,
      rollingDrag: inShallowFord ? 0.62 : 0.26,
      lateralDist: shoalHit.dist,
    };
  }

  const alpineHit = nearestOnSampledPolyline(ALPINE_TRAIL_SAMPLES, x, z);
  const canyonHit = nearestOnSampledPolyline(CANYON_TRAIL_SAMPLES, x, z);
  if (Math.min(alpineHit.dist, canyonHit.dist) <= 2.9) {
    return {
      onBridge: false,
      groundY: terrainY,
      surfaceType: 'foot_trail',
      surfaceLabel: 'ALPINE FOOT TRAIL · STEEP',
      traction: 0.64,
      rollingDrag: 0.48,
      lateralDist: Math.min(alpineHit.dist, canyonHit.dist),
    };
  }

  if (terrainY < -0.15) {
    return {
      onBridge: false,
      groundY: terrainY,
      surfaceType: 'water_shoal',
      surfaceLabel: 'TIDAL SHOAL · HIGH DRAG',
      traction: 0.55,
      rollingDrag: 0.95,
      lateralDist: 99,
    };
  }

  return {
    onBridge: false,
    groundY: terrainY,
    surfaceType: 'offroad',
    surfaceLabel: terrainY > 58 ? 'ALPINE GRANITE · GRIP 68%' : 'OFF-ROAD TURF · GRIP 80%',
    traction: terrainY > 58 ? 0.68 : 0.8,
    rollingDrag: 0.34,
    lateralDist: 99,
  };
}

/**
 * Samples highway network points for route-planning assistance and 2D cartographic map rendering.
 */
export function sampleHighwaySpline() {
  return {
    main: HIGHWAY_MAIN_SAMPLES,
    pharos: PHAROS_SPUR_SAMPLES,
    shoal: SHOAL_SPUR_SAMPLES,
    viaduct: VIADUCT_SPAN,
  };
}

export function sampleAlpineFootTrail() {
  return {
    alpine: ALPINE_TRAIL_SAMPLES,
    canyon: CANYON_TRAIL_SAMPLES,
  };
}

function createRibbonGeometry(samples, halfWidth, heightFn, yOffset, skipFn = null) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vertCount = 0;

  for (let i = 0; i < samples.length; i++) {
    const cur = samples[i];
    if (skipFn && skipFn(cur)) {
      vertCount = 0;
      continue;
    }
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(samples.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    const nx = -tz;
    const nz = tx;

    const lx = cur.x - nx * halfWidth;
    const lz = cur.z - nz * halfWidth;
    const rx = cur.x + nx * halfWidth;
    const rz = cur.z + nz * halfWidth;

    const ly = heightFn(lx, lz, cur.y) + yOffset;
    const ry = heightFn(rx, rz, cur.y) + yOffset;

    const baseIdx = positions.length / 3;
    positions.push(lx, ly, lz, rx, ry, rz);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, cur.s * 0.08, 1, cur.s * 0.08);

    if (vertCount > 0) {
      const a = baseIdx - 2;
      const b = baseIdx - 1;
      const c = baseIdx;
      const d = baseIdx + 1;
      indices.push(a, b, c, b, d, c);
    }
    vertCount++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPavedHighwayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich warm sandstone-ochre highway base
  ctx.fillStyle = '#d48236';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dual-lane tire-track wear grooves for realistic road feel
  const drawTireTrack = (cx) => {
    const grad = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
    grad.addColorStop(0, 'rgba(92, 46, 16, 0)');
    grad.addColorStop(0.32, 'rgba(84, 42, 15, 0.22)');
    grad.addColorStop(0.5, 'rgba(92, 46, 16, 0.08)');
    grad.addColorStop(0.68, 'rgba(84, 42, 15, 0.22)');
    grad.addColorStop(1, 'rgba(92, 46, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 46, 0, 92, 512);
  };
  drawTireTrack(148);
  drawTireTrack(364);

  // Aggregate stone grit & warm strata flecks
  for (let i = 0; i < 1200; i++) {
    const gx = (i * 149 + (i % 19) * 13) & 511;
    const gy = (i * 277 + (i % 31) * 7) & 511;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 188, 0.18)' : 'rgba(96, 46, 14, 0.18)';
    ctx.fillRect(gx, gy, 4, 4);
  }

  // Dressed sandstone outer shoulder curbing + crisp ivory edge lines
  ctx.fillStyle = '#b96928';
  ctx.fillRect(0, 0, 20, 512);
  ctx.fillRect(492, 0, 20, 512);
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(20, 0, 22, 512);
  ctx.fillRect(470, 0, 22, 512);

  // Crisp bright white-ivory dashed highway centerline with dark contrast border
  for (const yStart of [28, 284]) {
    ctx.fillStyle = 'rgba(72, 34, 10, 0.45)';
    ctx.fillRect(245, yStart - 3, 22, 178);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(248, yStart, 16, 172);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHeliosViaductMesh(sampleTerrainHeight, beaconGoldMat) {
  const group = new THREE.Group();
  group.name = 'HeliosSpanViaduct';

  const dx = VIADUCT_SPAN.bx - VIADUCT_SPAN.ax;
  const dz = VIADUCT_SPAN.bz - VIADUCT_SPAN.az;
  const spanLen = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xe6c89f,
    roughness: 0.75,
    metalness: 0.08,
  });
  const archTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc96c3b,
    roughness: 0.65,
    metalness: 0.14,
  });
  const ironCableMat = new THREE.MeshStandardMaterial({
    color: 0x2b3948,
    roughness: 0.45,
    metalness: 0.55,
  });

  // Curved viaduct deck segments with stone parapets and glowing edge lanterns
  const segCount = 24;
  const roadTex = createPavedHighwayTexture();
  const deckRoadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.68,
    metalness: 0.05,
  });

  for (let i = 0; i < segCount; i++) {
    const u0 = i / segCount;
    const u1 = (i + 1) / segCount;
    const um = (u0 + u1) * 0.5;
    const x = VIADUCT_SPAN.ax + dx * um;
    const z = VIADUCT_SPAN.az + dz * um;
    const y0 = VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * u0 + Math.sin(u0 * Math.PI) * 0.9;
    const y1 = VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * u1 + Math.sin(u1 * Math.PI) * 0.9;
    const ym = (y0 + y1) * 0.5;
    const segLen = spanLen / segCount + 0.35;
    const pitch = Math.atan2(y1 - y0, spanLen / segCount);

    const segHolder = new THREE.Group();
    segHolder.position.set(x, ym, z);
    segHolder.rotation.y = yaw;
    segHolder.rotation.x = -pitch;

    // Structural stone deck box
    const underDeck = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.2, segLen), stoneMat);
    underDeck.position.y = -1.12;
    underDeck.castShadow = true;
    underDeck.receiveShadow = true;
    segHolder.add(underDeck);

    // Ochre roadway surface
    const topDeck = new THREE.Mesh(new THREE.PlaneGeometry(11.6, segLen), deckRoadMat);
    topDeck.rotation.x = -Math.PI / 2;
    topDeck.position.y = 0.03;
    topDeck.receiveShadow = true;
    segHolder.add(topDeck);

    // Left and right stone parapet guardrails
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, segLen), archTrimMat);
      curb.position.set(side * 6.55, 0.55, 0);
      curb.castShadow = true;
      segHolder.add(curb);
    }

    group.add(segHolder);
  }

  // Monumental canyon piers & twin soaring arches spanning Cinnabar Gorge
  const pierFractions = [0.02, 0.34, 0.66, 0.98];
  for (let p = 0; p < pierFractions.length; p++) {
    const u = pierFractions[p];
    const px = VIADUCT_SPAN.ax + dx * u;
    const pz = VIADUCT_SPAN.az + dz * u;
    const deckY = VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * u + Math.sin(u * Math.PI) * 0.9;
    const floorY = Math.min(deckY - 4, sampleTerrainHeight(px, pz) - 2.5);
    const pierHeight = deckY - floorY;

    const pier = new THREE.Mesh(new THREE.BoxGeometry(15.2, pierHeight, 5.4), stoneMat);
    pier.position.set(px, floorY + pierHeight * 0.5 - 1.0, pz);
    pier.rotation.y = yaw;
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    // Twin gateway arch towers at the two mid-gorge piers so Helios Viaduct reads unmistakably on the horizon!
    if (p === 1 || p === 2) {
      const gateGroup = new THREE.Group();
      gateGroup.position.set(px, deckY, pz);
      gateGroup.rotation.y = yaw;

      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.4, 19.5, 3.2), stoneMat);
        pylon.position.set(side * 6.6, 9.5, 0);
        pylon.castShadow = true;
        gateGroup.add(pylon);

        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), beaconGoldMat);
        lantern.position.set(side * 6.6, 20.4, 0);
        gateGroup.add(lantern);
      }

      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(16.4, 2.5, 3.4), archTrimMat);
      crossBeam.position.set(0, 17.6, 0);
      crossBeam.castShadow = true;
      gateGroup.add(crossBeam);

      group.add(gateGroup);
    }
  }

  // Three graceful under-deck structural arches across the three bays
  const archBays = [
    [0.02, 0.34],
    [0.34, 0.66],
    [0.66, 0.98],
  ];
  for (const [ua, ub] of archBays) {
    const archSegments = 12;
    for (let s = 0; s < archSegments; s++) {
      const t = (s + 0.5) / archSegments;
      const u = ua + (ub - ua) * t;
      const ax = VIADUCT_SPAN.ax + dx * u;
      const az = VIADUCT_SPAN.az + dz * u;
      const deckY = VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * u + Math.sin(u * Math.PI) * 0.9;
      const archRise = Math.sin(t * Math.PI);
      const ay = deckY - 16.5 + archRise * 14.2;
      const segLen = (spanLen * (ub - ua)) / archSegments + 0.6;

      const rib = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.7, segLen), archTrimMat);
      rib.position.set(ax, ay, az);
      rib.rotation.y = yaw;
      rib.rotation.x = -Math.cos(t * Math.PI) * 0.58;
      rib.castShadow = true;
      group.add(rib);

      // Vertical spandrel columns connecting arch rib to viaduct deck
      const colH = Math.max(0.6, deckY - 1.5 - ay);
      for (const side of [-4.6, 4.6]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, colH, 0.75), ironCableMat);
        col.position.set(
          ax + Math.cos(yaw) * side,
          ay + colH * 0.5,
          az - Math.sin(yaw) * side
        );
        col.castShadow = true;
        group.add(col);
      }
    }
  }

  // Catenary suspension cables, vertical hanger rods & ornate glowing bridge lampposts!
  const cableSpans = [
    { u0: 0.02, h0: 2.2, u1: 0.34, h1: 19.2, sag: 5.5 },
    { u0: 0.34, h0: 19.2, u1: 0.66, h1: 19.2, sag: 9.8 },
    { u0: 0.66, h0: 19.2, u1: 0.98, h1: 2.2, sag: 5.5 },
  ];
  for (const side of [-6.55, 6.55]) {
    const latX = Math.cos(yaw) * side;
    const latZ = -Math.sin(yaw) * side;

    for (const sp of cableSpans) {
      const steps = 10;
      let prevPt = null;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = sp.u0 + (sp.u1 - sp.u0) * t;
        const deckY =
          VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * u + Math.sin(u * Math.PI) * 0.9;
        const cy =
          deckY + sp.h0 * (1 - t) + sp.h1 * t - Math.sin(t * Math.PI) * sp.sag;
        const cx = VIADUCT_SPAN.ax + dx * u + latX;
        const cz = VIADUCT_SPAN.az + dz * u + latZ;
        const curPt = new THREE.Vector3(cx, cy, cz);

        if (prevPt) {
          const segVec = new THREE.Vector3().subVectors(curPt, prevPt);
          const len = segVec.length();
          const cable = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.16, len, 6),
            ironCableMat
          );
          cable.position.copy(prevPt).addScaledVector(segVec, 0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), segVec.normalize());
          cable.castShadow = true;
          group.add(cable);
        }

        if (i > 0 && i < steps && cy > deckY + 1.4) {
          const hangerH = cy - (deckY + 0.9);
          const hanger = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07, 0.07, hangerH, 5),
            ironCableMat
          );
          hanger.position.set(cx, deckY + 0.9 + hangerH * 0.5, cz);
          group.add(hanger);
        }
        prevPt = curPt;
      }
    }

    // Glowing golden-hour bridge lampposts along both stone parapets
    for (let k = 1; k <= 7; k++) {
      const u = k / 8;
      if (Math.abs(u - 0.34) < 0.04 || Math.abs(u - 0.66) < 0.04) continue;
      const deckY =
        VIADUCT_SPAN.ay + (VIADUCT_SPAN.by - VIADUCT_SPAN.ay) * u + Math.sin(u * Math.PI) * 0.9;
      const lx = VIADUCT_SPAN.ax + dx * u + latX;
      const lz = VIADUCT_SPAN.az + dz * u + latZ;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.3, 6), ironCableMat);
      post.position.set(lx, deckY + 2.4, lz);
      post.castShadow = true;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), beaconGoldMat);
      lamp.position.set(lx, deckY + 4.15, lz);
      group.add(post, lamp);
    }
  }

  return group;
}

/**
 * Builds the complete 3D road ribbons, coastal sandbar track, foot-only alpine stairs & bollards,
 * and the monumental Helios Span Viaduct.
 */
export function buildRoadsTrailsAndViaduct(sampleTerrainHeight) {
  const networkGroup = new THREE.Group();
  networkGroup.name = 'RoadsTrailsAndViaduct';

  const highwayMat = new THREE.MeshStandardMaterial({
    map: createPavedHighwayTexture(),
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const shoalTrackMat = new THREE.MeshStandardMaterial({
    color: 0xe6be7e,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const footTrailMat = new THREE.MeshStandardMaterial({
    color: 0xf0ebe1,
    roughness: 0.82,
    metalness: 0.05,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  // Grounded highway ribbons (skipping the suspended viaduct middle span, which has its own 3D bridge deck)
  const skipViaduct = (pt) => {
    const v = queryViaductSpanProjection(pt.x, pt.z);
    return v.u > 0.025 && v.u < 0.975 && v.lateralDist < 10;
  };

  const mainRoadGeo = createRibbonGeometry(
    HIGHWAY_MAIN_SAMPLES,
    5.4,
    (x, z) => sampleTerrainHeight(x, z),
    0.34,
    skipViaduct
  );
  const mainRoadMesh = new THREE.Mesh(mainRoadGeo, highwayMat);
  mainRoadMesh.receiveShadow = true;
  networkGroup.add(mainRoadMesh);

  const pharosRoadGeo = createRibbonGeometry(
    PHAROS_SPUR_SAMPLES,
    4.9,
    (x, z) => sampleTerrainHeight(x, z),
    0.34
  );
  const pharosRoadMesh = new THREE.Mesh(pharosRoadGeo, highwayMat);
  pharosRoadMesh.receiveShadow = true;
  networkGroup.add(pharosRoadMesh);

  const shoalRoadGeo = createRibbonGeometry(
    SHOAL_SPUR_SAMPLES,
    4.4,
    (x, z) => Math.max(-0.18, sampleTerrainHeight(x, z)),
    0.26
  );
  const shoalRoadMesh = new THREE.Mesh(shoalRoadGeo, shoalTrackMat);
  shoalRoadMesh.receiveShadow = true;
  networkGroup.add(shoalRoadMesh);

  // Steep alpine summit foot trail + carved stone steps & wooden trailhead bollards
  const alpineGeo = createRibbonGeometry(
    ALPINE_TRAIL_SAMPLES,
    2.2,
    (x, z) => sampleTerrainHeight(x, z),
    0.28
  );
  networkGroup.add(new THREE.Mesh(alpineGeo, footTrailMat));

  const canyonGeo = createRibbonGeometry(
    CANYON_TRAIL_SAMPLES,
    1.8,
    (x, z) => sampleTerrainHeight(x, z),
    0.26
  );
  networkGroup.add(new THREE.Mesh(canyonGeo, footTrailMat));

  // Timber guide posts along the alpine foot-only summit switchbacks
  const postMat = new THREE.MeshStandardMaterial({ color: 0x7c4c29, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x47efe2,
    emissive: 0x1ba8a0,
    emissiveIntensity: 0.45,
  });
  for (let i = 0; i < ALPINE_TRAIL_SAMPLES.length; i += 4) {
    const pt = ALPINE_TRAIL_SAMPLES[i];
    const y = sampleTerrainHeight(pt.x + 2.1, pt.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.5, 6), postMat);
    post.position.set(pt.x + 2.1, y + 0.72, pt.z);
    post.castShadow = true;
    networkGroup.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), capMat);
    cap.position.set(pt.x + 2.1, y + 1.52, pt.z);
    networkGroup.add(cap);
  }

  const beaconGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffe082,
    emissive: 0xff9d2e,
    emissiveIntensity: 0.85,
    roughness: 0.26,
  });

  // Roadside wooden delineator posts with Leyline amber reflectors + lush wildflower tufts & mile-markers!
  const roadsidePosts = [];
  const flowerGoldPts = [];
  const flowerCoralPts = [];
  const grassTuftPts = [];

  for (let i = 2; i < HIGHWAY_MAIN_SAMPLES.length - 2; i += 2) {
    const cur = HIGHWAY_MAIN_SAMPLES[i];
    if (skipViaduct(cur)) continue;
    const prev = HIGHWAY_MAIN_SAMPLES[i - 1];
    const next = HIGHWAY_MAIN_SAMPLES[i + 1];
    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    const nx = -tz;
    const nz = tx;

    if (i % 4 === 2) {
      for (const side of [-1, 1]) {
        const px = cur.x + nx * side * 6.0;
        const pz = cur.z + nz * side * 6.0;
        roadsidePosts.push({ x: px, y: sampleTerrainHeight(px, pz), z: pz });
      }
    }

    // Lush roadside grass tufts & marigold/poppy wildflowers framing the highway shoulders
    for (const side of [-1, 1]) {
      const off = 6.9 + Math.abs(Math.sin(i * 3.7 + side)) * 3.6;
      const fx = cur.x + nx * side * off + tx * Math.cos(i * 2.3) * 1.4;
      const fz = cur.z + nz * side * off + tz * Math.sin(i * 2.3) * 1.4;
      const fy = sampleTerrainHeight(fx, fz);
      if (fy > 1.8 && fy < 66) {
        grassTuftPts.push({ x: fx, y: fy, z: fz, s: 0.75 + (i % 3) * 0.25 });
        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          flowerGoldPts.push({ x: fx + 0.25, y: fy, z: fz - 0.2 });
        } else {
          flowerCoralPts.push({ x: fx - 0.22, y: fy, z: fz + 0.22 });
        }
      }
    }
  }

  const hPostMat = new THREE.MeshStandardMaterial({ color: 0x744524, roughness: 0.82 });
  const hReflMat = new THREE.MeshStandardMaterial({
    color: 0xffd56b,
    emissive: 0xf0941d,
    emissiveIntensity: 0.75,
  });
  const postInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 1.15, 0.24),
    hPostMat,
    roadsidePosts.length
  );
  const reflInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.29, 0.2, 0.29),
    hReflMat,
    roadsidePosts.length
  );
  postInst.castShadow = true;
  const dObj = new THREE.Object3D();
  roadsidePosts.forEach((p, idx) => {
    dObj.rotation.set(0, 0, 0);
    dObj.scale.set(1, 1, 1);
    dObj.position.set(p.x, p.y + 0.55, p.z);
    dObj.updateMatrix();
    postInst.setMatrixAt(idx, dObj.matrix);
    dObj.position.set(p.x, p.y + 1.06, p.z);
    dObj.updateMatrix();
    reflInst.setMatrixAt(idx, dObj.matrix);
  });
  networkGroup.add(postInst, reflInst);

  // Instanced lush multi-blade roadside grass clusters, golden/coral wildflowers & stone lantern mile-markers
  if (grassTuftPts.length > 0) {
    const grassInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0x3b8c32, roughness: 0.86 }),
      grassTuftPts.length
    );
    grassTuftPts.forEach((g, idx) => {
      dObj.position.set(g.x, g.y + 0.18, g.z);
      dObj.rotation.set(0.15, idx * 1.1, -0.1);
      dObj.scale.set(g.s * 1.35, g.s * 0.65, g.s * 1.25);
      dObj.updateMatrix();
      grassInst.setMatrixAt(idx, dObj.matrix);
    });
    networkGroup.add(grassInst);
  }
  if (flowerGoldPts.length > 0) {
    const goldFlowerInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.18, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0xffcf38, emissive: 0x704800, emissiveIntensity: 0.22, roughness: 0.55 }),
      flowerGoldPts.length
    );
    flowerGoldPts.forEach((f, idx) => {
      dObj.position.set(f.x, f.y + 0.36, f.z);
      dObj.scale.set(1.2, 0.72, 1.2);
      dObj.updateMatrix();
      goldFlowerInst.setMatrixAt(idx, dObj.matrix);
    });
    networkGroup.add(goldFlowerInst);
  }
  if (flowerCoralPts.length > 0) {
    const coralFlowerInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.17, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0xf46042, emissive: 0x59180c, emissiveIntensity: 0.2, roughness: 0.55 }),
      flowerCoralPts.length
    );
    flowerCoralPts.forEach((f, idx) => {
      dObj.position.set(f.x, f.y + 0.35, f.z);
      dObj.scale.set(1.2, 0.72, 1.2);
      dObj.updateMatrix();
      coralFlowerInst.setMatrixAt(idx, dObj.matrix);
    });
    networkGroup.add(coralFlowerInst);
  }

  // Helios Span Viaduct across Cinnabar Gorge
  networkGroup.add(buildHeliosViaductMesh(sampleTerrainHeight, beaconGoldMat));

  networkGroup.userData.duskMaterials = {
    viaductLampMat: beaconGoldMat,
    highwayReflectorMat: hReflMat,
    trailCapMat: capMat,
  };

  return networkGroup;
}

export function setRoadNetworkDuskGlow(roadNetwork, duskBlend) {
  const mats = roadNetwork?.userData?.duskMaterials;
  if (!mats) return;
  mats.viaductLampMat.emissiveIntensity = 0.75 + duskBlend * 1.95;
  mats.highwayReflectorMat.emissiveIntensity = 0.65 + duskBlend * 1.85;
  mats.trailCapMat.emissiveIntensity = 0.45 + duskBlend * 1.45;
}
