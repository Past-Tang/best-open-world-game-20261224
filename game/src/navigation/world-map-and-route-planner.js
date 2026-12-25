// 1:1 Topographic Base Map renderer, top-right live Minimap, interactive [M] World Map &
// Multi-Waypoint Route Planner, live Route Elevation Profile, and 3D In-World Route Chevrons.

import * as THREE from 'three';
import {
  sampleTerrainHeight,
  sampleTerrainSlopeAndNormal,
  classifySurfaceBiome,
  WORLD_HALF_SIZE,
} from '../world/terrain-and-biomes.js';
import {
  sampleHighwaySpline,
  sampleAlpineFootTrail,
  sampleMaritimeSeaLanes,
  queryRoadAndBridgeSurface,
} from '../world/roads-trails-and-viaduct.js';
import {
  LANDMARK_REGISTRY,
  SURVEY_CACHE_SITES,
  getLandmarkWorldPosition,
} from '../world/horizon-landmarks.js';
import {
  CLOCKWORK_SENTINEL_PATROLS,
  CHART_SHARD_SITES,
} from '../world/clockwork-sentinels-and-pulse.js';
import { THERMAL_UPDRAFT_SITES } from '../entities/solis-wingsail-glider.js';

export const MAP_EXTENT = 420; // Displays [-420, +420]m heart of Aurelia Sound & Crown Peak clearly!

function worldToMapUV(x, z) {
  return {
    u: (x + MAP_EXTENT) / (MAP_EXTENT * 2),
    v: (z + MAP_EXTENT) / (MAP_EXTENT * 2),
  };
}

function mapUVToWorld(u, v) {
  return {
    x: (u - 0.5) * MAP_EXTENT * 2,
    z: (v - 0.5) * MAP_EXTENT * 2,
  };
}

/**
 * Renders the canonical 512x512 topographic parchment/satellite relief map directly from the
 * 3D heightfield, biome classifier, highway splines, viaduct, and alpine foot trails.
 */
export function renderTopographicBaseMap(resolution = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = resolution;
  canvas.height = resolution;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(resolution, resolution);
  const data = img.data;

  for (let py = 0; py < resolution; py++) {
    for (let px = 0; px < resolution; px++) {
      const { x, z } = mapUVToWorld((px + 0.5) / resolution, (py + 0.5) / resolution);
      const h = sampleTerrainHeight(x, z);
      const { normal, slopeDeg } = sampleTerrainSlopeAndNormal(x, z, 2.2);
      const biome = classifySurfaceBiome(x, z, h, slopeDeg);

      let r = biome.rgb[0];
      let g = biome.rgb[1];
      let b = biome.rgb[2];

      if (h < 0) {
        // Depth-shaded turquoise shoals to deep azure sound
        const depth = Math.min(1, -h / 11.5);
        r = 0.25 * (1 - depth) + 0.05 * depth;
        g = 0.85 * (1 - depth) + 0.36 * depth;
        b = 0.84 * (1 - depth) + 0.58 * depth;
        if (h > -0.68) {
          r = r * 0.45 + 0.5;
          g = g * 0.45 + 0.53;
          b = b * 0.45 + 0.54;
        }
      } else {
        // Northwest hillshade + crisp 10m topographic contour lines!
        const sunShade = Math.max(0.58, Math.min(1.24, 0.88 + (-normal.x * 0.45 - normal.z * 0.45)));
        r *= sunShade;
        g *= sunShade;
        b *= sunShade;

        const mod10 = ((h % 10) + 10) % 10;
        if (mod10 < 0.55 && h > 2.0) {
          r *= 0.74;
          g *= 0.75;
          b *= 0.74;
        }
      }

      const idx = (py * resolution + px) * 4;
      data[idx] = Math.min(255, Math.max(0, Math.round(r * 255)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(g * 255)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(b * 255)));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Overlay exact road network splines, Helios Span Viaduct casing, and dashed alpine foot trails!
  const roads = sampleHighwaySpline();
  const trails = sampleAlpineFootTrail();

  const strokeSampledPath = (samples, color, width, dash = []) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const uv = worldToMapUV(samples[i].x, samples[i].z);
      const cx = uv.u * resolution;
      const cy = uv.v * resolution;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.restore();
  };

  // Highway dark casing + vibrant ochre fill
  strokeSampledPath(roads.main, 'rgba(22, 16, 10, 0.85)', 8.5);
  strokeSampledPath(roads.pharos, 'rgba(22, 16, 10, 0.85)', 7.5);
  strokeSampledPath(roads.shoal, 'rgba(25, 42, 48, 0.72)', 6.5);

  strokeSampledPath(roads.main, '#f39c42', 5.2);
  strokeSampledPath(roads.pharos, '#f39c42', 4.6);
  strokeSampledPath(roads.shoal, '#f3d184', 3.8, [6, 4]);

  // Bold ivory bridge rails along Helios Span Viaduct
  const vStart = worldToMapUV(roads.viaduct.ax, roads.viaduct.az);
  const vEnd = worldToMapUV(roads.viaduct.bx, roads.viaduct.bz);
  ctx.save();
  ctx.strokeStyle = '#fff8e2';
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.moveTo(vStart.u * resolution, vStart.v * resolution);
  ctx.lineTo(vEnd.u * resolution, vEnd.v * resolution);
  ctx.stroke();
  ctx.strokeStyle = '#eb8834';
  ctx.lineWidth = 5.4;
  ctx.stroke();
  ctx.restore();

  // Dashed crisp white foot-only alpine & canyon trails
  strokeSampledPath(trails.alpine, 'rgba(12, 22, 34, 0.8)', 4.4);
  strokeSampledPath(trails.alpine, '#ffffff', 2.4, [4, 4]);
  strokeSampledPath(trails.canyon, 'rgba(12, 22, 34, 0.7)', 3.8);
  strokeSampledPath(trails.canyon, '#e8f4ff', 2.0, [4, 4]);

  // Dashed cyan Maritime Sail-Skiff Sea Lanes across Crescent Strait & Gorge River!
  const seaLanes = sampleMaritimeSeaLanes();
  strokeSampledPath(seaLanes.atoll, 'rgba(6, 30, 44, 0.75)', 5.2);
  strokeSampledPath(seaLanes.atoll, '#54fff2', 2.6, [7, 5]);
  strokeSampledPath(seaLanes.gorge, 'rgba(6, 30, 44, 0.65)', 4.4);
  strokeSampledPath(seaLanes.gorge, '#7ef7ff', 2.1, [6, 6]);

  // Golden concentric Glider Thermal Updraft Rings on the 1:1 Cartographic Atlas!
  for (const th of THERMAL_UPDRAFT_SITES) {
    const tuv = worldToMapUV(th.x, th.z);
    const tx = tuv.u * resolution;
    const ty = tuv.v * resolution;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 214, 92, 0.88)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(tx, ty, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tx, ty, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle lat/long survey grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  for (let g = 1; g < 8; g++) {
    const pos = (g / 8) * resolution;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, resolution);
    ctx.moveTo(0, pos);
    ctx.lineTo(resolution, pos);
    ctx.stroke();
  }

  return canvas;
}

/**
 * Builds an intelligent highway-and-trail-following route polyline from (startX, startZ)
 * through any custom intermediate stops to (destX, destZ) so plotted routes trace real roads,
 * Helios Span Viaduct, and alpine switchbacks cleanly!
 */
function buildSmartNavigationPolyline(startPos, waypoints) {
  if (waypoints.length === 0) return [];
  const roads = sampleHighwaySpline();
  const trails = sampleAlpineFootTrail();

  // Key road, trail & maritime sea-lane graph nodes for multi-modal open-world routing
  const navNodes = [
    { id: 'windmill', x: -236, z: 196 },
    { id: 'w_bend', x: -155, z: 240 },
    { id: 'suncrest', x: -45, z: 250 },
    { id: 'bay_curve', x: 8, z: 198 },
    { id: 'bay_jct', x: 14, z: 150 },
    { id: 's_ramp', x: 12, z: 92 },
    { id: 'harbour_pier', x: -48, z: 76 },
    { id: 'strait_mid', x: -124, z: 46 },
    { id: 'coral_atoll', x: -206, z: 20 },
    { id: 'viaduct_s', x: 14, z: 34 },
    { id: 'viaduct_mid', x: 26, z: -30 },
    { id: 'viaduct_n', x: 38, z: -94 },
    { id: 'n_plaza', x: 44, z: -112 },
    { id: 'bluff_mid', x: -68, z: -128 },
    { id: 'pharos', x: -175, z: -115 },
    { id: 'foothill_1', x: 104, z: -154 },
    { id: 'foothill_2', x: 72, z: -206 },
    { id: 'trailhead', x: 126, z: -246 },
    { id: 'alpine_1', x: 154, z: -268 },
    { id: 'alpine_2', x: 178, z: -253 },
    { id: 'alpine_3', x: 190, z: -265 },
    { id: 'summit', x: 197, z: -273 },
    { id: 'cove_beach', x: 126, z: 134 },
    { id: 'sandbar', x: 198, z: 134 },
    { id: 'basalt', x: 272, z: 136 },
  ];

  const edges = [
    ['windmill', 'w_bend'],
    ['w_bend', 'suncrest'],
    ['suncrest', 'bay_curve'],
    ['bay_curve', 'bay_jct'],
    ['bay_jct', 's_ramp'],
    ['s_ramp', 'harbour_pier'],
    ['harbour_pier', 'strait_mid'],
    ['strait_mid', 'coral_atoll'],
    ['coral_atoll', 'pharos'],
    ['s_ramp', 'viaduct_s'],
    ['viaduct_s', 'viaduct_mid'],
    ['viaduct_mid', 'viaduct_n'],
    ['viaduct_n', 'n_plaza'],
    ['n_plaza', 'bluff_mid'],
    ['bluff_mid', 'pharos'],
    ['n_plaza', 'foothill_1'],
    ['foothill_1', 'foothill_2'],
    ['foothill_2', 'trailhead'],
    ['trailhead', 'alpine_1'],
    ['alpine_1', 'alpine_2'],
    ['alpine_2', 'alpine_3'],
    ['alpine_3', 'summit'],
    ['bay_jct', 'cove_beach'],
    ['cove_beach', 'sandbar'],
    ['sandbar', 'basalt'],
  ];

  const adj = new Map(navNodes.map((n) => [n.id, []]));
  const byId = new Map(navNodes.map((n) => [n.id, n]));
  for (const [a, b] of edges) {
    const na = byId.get(a);
    const nb = byId.get(b);
    const w = Math.hypot(na.x - nb.x, na.z - nb.z);
    adj.get(a).push({ to: b, cost: w });
    adj.get(b).push({ to: a, cost: w });
  }

  const nearestNode = (px, pz) => {
    let best = null;
    let bestD = Infinity;
    for (const n of navNodes) {
      const d = Math.hypot(n.x - px, n.z - pz);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return { node: best, dist: bestD };
  };

  const shortestNodeChain = (startId, goalId) => {
    const dist = new Map(navNodes.map((n) => [n.id, Infinity]));
    const prev = new Map();
    const visited = new Set();
    dist.set(startId, 0);

    while (visited.size < navNodes.length) {
      let cur = null;
      let curCost = Infinity;
      for (const [id, d] of dist) {
        if (!visited.has(id) && d < curCost) {
          curCost = d;
          cur = id;
        }
      }
      if (!cur || cur === goalId) break;
      visited.add(cur);
      for (const edge of adj.get(cur)) {
        const nd = curCost + edge.cost;
        if (nd < dist.get(edge.to)) {
          dist.set(edge.to, nd);
          prev.set(edge.to, cur);
        }
      }
    }

    const chain = [];
    let walk = goalId;
    while (walk) {
      chain.unshift(byId.get(walk));
      walk = prev.get(walk);
    }
    return chain;
  };

  const fullPoints = [{ x: startPos.x, z: startPos.z }];
  let cursor = { x: startPos.x, z: startPos.z };

  for (const wp of waypoints) {
    if (wp.useRoadSnap !== false) {
      const nearA = nearestNode(cursor.x, cursor.z);
      const nearB = nearestNode(wp.x, wp.z);
      const directDist = Math.hypot(wp.x - cursor.x, wp.z - cursor.z);
      if (nearA.dist < 95 && nearB.dist < 95 && directDist > 55) {
        const chain = shortestNodeChain(nearA.node.id, nearB.node.id);
        for (const cn of chain) {
          fullPoints.push({ x: cn.x, z: cn.z });
        }
      }
    }
    fullPoints.push({ x: wp.x, z: wp.z });
    cursor = { x: wp.x, z: wp.z };
  }

  // Subdivide smoothly every ~11m and sample surface/bridge deck elevation for 3D route chevrons!
  const dense = [];
  for (let i = 0; i < fullPoints.length - 1; i++) {
    const a = fullPoints[i];
    const b = fullPoints[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    if (segLen < 1.5) continue;
    const steps = Math.max(1, Math.ceil(segLen / 11));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const px = a.x + (b.x - a.x) * t;
      const pz = a.z + (b.z - a.z) * t;
      const ty = sampleTerrainHeight(px, pz);
      const surf = queryRoadAndBridgeSurface(px, pz, ty, 40);
      dense.push({
        x: px,
        y: Math.max(0.25, surf.groundY),
        z: pz,
        surfaceType: surf.surfaceType,
      });
    }
  }
  const last = fullPoints[fullPoints.length - 1];
  const lastTy = sampleTerrainHeight(last.x, last.z);
  const lastSurf = queryRoadAndBridgeSurface(last.x, last.z, lastTy, 40);
  dense.push({
    x: last.x,
    y: Math.max(0.25, lastSurf.groundY),
    z: last.z,
    surfaceType: lastSurf.surfaceType,
  });

  // preserve unused spline refs cleanly
  void roads;
  void trails;
  return dense;
}

export class CartographicMapAndRoutePlanner {
  constructor(scene) {
    this.scene = scene;
    this.baseMapCanvas = renderTopographicBaseMap(512);
    this.isMapOpen = false;
    this.waypoints = [];
    this.activeLandmarkId = 'helios_viaduct';
    this.routeSamples = [];
    this.routeMetrics = {
      totalDistance: 0,
      elevationDelta: 0,
      maxSlopeDeg: 0,
      recommendedMode: '4x4 ROVER',
    };

    this.buildWorldRouteVisuals();
  }

  buildWorldRouteVisuals() {
    this.routeGroup = new THREE.Group();
    this.routeGroup.name = 'WorldRouteGuidance';
    this.scene.add(this.routeGroup);

    // 32 reusable glowing cyan-gold 3D route chevrons hovering along the active route!
    this.chevronCount = 34;
    this.chevrons = [];
    const chevShape = new THREE.Shape();
    chevShape.moveTo(0, 0.95);
    chevShape.lineTo(0.88, -0.45);
    chevShape.lineTo(0.45, -0.68);
    chevShape.lineTo(0, 0.12);
    chevShape.lineTo(-0.45, -0.68);
    chevShape.lineTo(-0.88, -0.45);
    chevShape.closePath();

    const chevGeo = new THREE.ExtrudeGeometry(chevShape, { depth: 0.14, bevelEnabled: false });
    chevGeo.rotateX(-Math.PI / 2);

    this.chevronBaseMat = new THREE.MeshBasicMaterial({
      color: 0x4df7ea,
      transparent: true,
      opacity: 0.88,
    });

    for (let i = 0; i < this.chevronCount; i++) {
      const m = new THREE.Mesh(chevGeo, this.chevronBaseMat.clone());
      m.visible = false;
      this.routeGroup.add(m);
      this.chevrons.push(m);
    }

    // Destination skyward waypoint beacon pillar & ground target ring
    this.destMarkerGroup = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 3.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0x4df7ea,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.28;

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 62, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4df7ea,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    pillar.position.y = 31;

    this.destRing = ring;
    this.destMarkerGroup.add(ring, pillar);
    this.routeGroup.add(this.destMarkerGroup);
  }

  setDestinationLandmark(landmarkId, originPos) {
    const lm = LANDMARK_REGISTRY.find((item) => item.id === landmarkId);
    if (!lm) return;
    this.activeLandmarkId = lm.id;
    this.waypoints = [{ x: lm.x, z: lm.z, label: lm.shortName, useRoadSnap: true }];
    this.rebuildRouteFrom(originPos);
  }

  rebuildRouteFrom(originPos) {
    this.routeSamples = buildSmartNavigationPolyline(originPos, this.waypoints);
    this.routeMetrics = computeRouteElevationAndModeAdvice(this.routeSamples);
  }
}

export function plotRouteWaypoint(planner, worldX, worldZ, appendMultiStop, originPos) {
  const clampedX = Math.max(-MAP_EXTENT + 12, Math.min(MAP_EXTENT - 12, worldX));
  const clampedZ = Math.max(-MAP_EXTENT + 12, Math.min(MAP_EXTENT - 12, worldZ));
  const wp = {
    x: clampedX,
    z: clampedZ,
    label: `WP ${appendMultiStop ? planner.waypoints.length + 1 : 1}`,
    useRoadSnap: !appendMultiStop,
  };

  if (appendMultiStop && planner.waypoints.length < 5) {
    planner.waypoints.push(wp);
  } else {
    planner.activeLandmarkId = null;
    planner.waypoints = [wp];
  }
  planner.rebuildRouteFrom(originPos);
}

export function computeRouteElevationAndModeAdvice(routeSamples) {
  if (routeSamples.length < 2) {
    return {
      totalDistance: 0,
      elevationDelta: 0,
      maxSlopeDeg: 0,
      recommendedMode: 'FREE ROAM',
    };
  }

  let dist = 0;
  let maxSlope = 0;
  let hasFootTrail = false;
  let hasSea = false;
  let hasFord = false;

  for (let i = 1; i < routeSamples.length; i++) {
    const a = routeSamples[i - 1];
    const b = routeSamples[i];
    const segPlanar = Math.hypot(b.x - a.x, b.z - a.z);
    dist += Math.hypot(segPlanar, b.y - a.y);
    if (segPlanar > 0.5) {
      const slope = (Math.atan2(Math.abs(b.y - a.y), segPlanar) * 180) / Math.PI;
      if (slope > maxSlope) maxSlope = slope;
    }
    if (b.surfaceType === 'foot_trail' || b.y > 62) hasFootTrail = true;
    if (b.surfaceType === 'water_shoal') hasSea = true;
    if (b.surfaceType === 'ford') hasFord = true;
  }

  const elevDelta = Math.round(routeSamples[routeSamples.length - 1].y - routeSamples[0].y);
  let recommendedMode = '4X4 ROVER';
  if (hasSea && hasFootTrail) recommendedMode = 'SKIFF + GLIDER';
  else if (hasSea) recommendedMode = 'SAIL-SKIFF';
  else if (hasFootTrail || maxSlope > 28) recommendedMode = '4X4 + FOOT / GLIDE';
  else if (hasFord) recommendedMode = '4X4 FORD';

  return {
    totalDistance: Math.round(dist),
    elevationDelta: elevDelta,
    maxSlopeDeg: Math.round(maxSlope),
    recommendedMode,
  };
}

/**
 * Animates the 3D glowing route chevrons along the road/trail ahead of the player/rover.
 */
export function updateWorldRouteChevrons(planner, activePos, elapsedSec) {
  const samples = planner.routeSamples;
  if (samples.length < 2) {
    for (const c of planner.chevrons) c.visible = false;
    planner.destMarkerGroup.visible = false;
    return;
  }

  // Find closest index along route so chevrons always lead forward from current position!
  let startIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < samples.length - 1; i++) {
    const d = Math.hypot(samples[i].x - activePos.x, samples[i].z - activePos.z);
    if (d < bestDist) {
      bestDist = d;
      startIdx = i;
    }
  }

  const remaining = samples.length - 1 - startIdx;
  const stride = Math.max(1, Math.min(2, Math.floor(remaining / planner.chevronCount) || 1));

  for (let c = 0; c < planner.chevronCount; c++) {
    const mesh = planner.chevrons[c];
    const idx = startIdx + 1 + c * stride;
    if (idx >= samples.length) {
      mesh.visible = false;
      continue;
    }
    const cur = samples[idx];
    const prev = samples[Math.max(0, idx - 1)];
    const yaw = Math.atan2(cur.x - prev.x, cur.z - prev.z);

    const wave = Math.sin(elapsedSec * 4.2 - c * 0.55);
    mesh.visible = true;
    mesh.position.set(cur.x, cur.y + 0.62 + wave * 0.12, cur.z);
    mesh.rotation.y = yaw;
    const isFootOnly = cur.surfaceType === 'foot_trail' || cur.y > 60;
    mesh.material.color.setHex(wave > 0.35 ? 0xfff078 : isFootOnly ? 0xff9f5a : 0x35fff0);
    mesh.material.opacity = 0.84 + (wave + 1) * 0.08;
    mesh.scale.setScalar(1.38 + (wave > 0.4 ? 0.2 : 0));
  }

  const dest = samples[samples.length - 1];
  planner.destMarkerGroup.visible = true;
  planner.destMarkerGroup.position.set(dest.x, dest.y, dest.z);
  planner.destRing.scale.setScalar(1.0 + Math.sin(elapsedSec * 3.2) * 0.15);
}

/**
 * Draws the zoomed live Top-Right Minimap (`212x212`) with route, rover, landmarks, and FOV cone.
 */
export function drawLiveMinimap(
  planner,
  canvas,
  activePos,
  activeYaw,
  cameraYaw,
  roverPos,
  skiffPos,
  taskManager
) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const baseSize = planner.baseMapCanvas.width;

  const zoomWorldSpan = 350; // 350m x 350m crisp neighborhood window
  const uvCenter = worldToMapUV(activePos.x, activePos.z);
  const uvSpan = zoomWorldSpan / (MAP_EXTENT * 2);

  const sx = (uvCenter.u - uvSpan * 0.5) * baseSize;
  const sy = (uvCenter.v - uvSpan * 0.5) * baseSize;
  const sw = uvSpan * baseSize;

  ctx.fillStyle = '#0a3954';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(planner.baseMapCanvas, sx, sy, sw, sw, 0, 0, w, h);

  const toLocal = (wx, wz) => ({
    px: ((wx - activePos.x) / zoomWorldSpan + 0.5) * w,
    py: ((wz - activePos.z) / zoomWorldSpan + 0.5) * h,
  });

  // Plotted Route glow & dashed line
  if (planner.routeSamples.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(9, 28, 38, 0.9)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    planner.routeSamples.forEach((pt, i) => {
      const p = toLocal(pt.x, pt.z);
      if (i === 0) ctx.moveTo(p.px, p.py);
      else ctx.lineTo(p.px, p.py);
    });
    ctx.stroke();

    ctx.strokeStyle = '#48f7e8';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // Camera horizon FOV cone
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(-cameraYaw);
  ctx.fillStyle = 'rgba(255, 236, 168, 0.17)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 56, -Math.PI * 0.5 - 0.48, -Math.PI * 0.5 + 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Landmark pins
  for (const lm of LANDMARK_REGISTRY) {
    const p = toLocal(lm.x, lm.z);
    const clampedX = Math.max(10, Math.min(w - 10, p.px));
    const clampedY = Math.max(10, Math.min(h - 10, p.py));
    const done = taskManager.calibratedRelays.has(lm.id);
    ctx.fillStyle = done ? '#4ce08a' : lm.isPrimaryRelay ? '#ffbe4f' : '#d8e8f8';
    ctx.strokeStyle = '#091521';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(clampedX, clampedY, lm.isPrimaryRelay ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Parked / Driven Rover icon (Amber square) & Crescent Sail-Skiff icon (Cyan boat diamond)
  const rp = toLocal(roverPos.x, roverPos.z);
  ctx.fillStyle = '#ff7838';
  ctx.strokeStyle = '#fff5e4';
  ctx.lineWidth = 1.8;
  ctx.fillRect(rp.px - 4.5, rp.py - 4.5, 9, 9);
  ctx.strokeRect(rp.px - 4.5, rp.py - 4.5, 9, 9);

  if (skiffPos) {
    const sp = toLocal(skiffPos.x, skiffPos.z);
    ctx.save();
    ctx.translate(sp.px, sp.py);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#3cf2ff';
    ctx.strokeStyle = '#071b29';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }

  // Active Explorer / Vehicle directional arrow at center
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(Math.PI - activeYaw);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#081826';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -8.5);
  ctx.lineTo(6.5, 6.5);
  ctx.lineTo(0, 3.2);
  ctx.lineTo(-6.5, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // North indicator badge
  ctx.fillStyle = 'rgba(10, 22, 36, 0.86)';
  ctx.fillRect(6, 6, 20, 18);
  ctx.fillStyle = '#ffbe4f';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('N', 11.5, 19);
}

/**
 * Draws the full Interactive [M] Cartographic World Map & Route Elevation Profile.
 */
export function drawFullCartographicWorldMap(
  planner,
  mapCanvas,
  elevCanvas,
  activePos,
  activeYaw,
  roverPos,
  skiffPos,
  traversalMode,
  taskManager
) {
  const ctx = mapCanvas.getContext('2d');
  const w = mapCanvas.width;
  const h = mapCanvas.height;
  ctx.drawImage(planner.baseMapCanvas, 0, 0, w, h);

  const toMapPx = (wx, wz) => {
    const uv = worldToMapUV(wx, wz);
    return { x: uv.u * w, y: uv.v * h };
  };

  // Plotted multi-stop route polyline & numbered waypoint badges
  if (planner.routeSamples.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(8, 22, 34, 0.92)';
    ctx.lineWidth = 7.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    planner.routeSamples.forEach((pt, idx) => {
      const p = toMapPx(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    ctx.strokeStyle = '#47efe2';
    ctx.lineWidth = 3.8;
    ctx.setLineDash([9, 5]);
    ctx.stroke();
    ctx.restore();
  }

  // Survey Cache & 24 Chart-Shard markers + 3 Clockwork Sentinel Patrol Zones!
  for (const s of CLOCKWORK_SENTINEL_PATROLS) {
    const p = toMapPx(s.cx, s.cz);
    const stunned = taskManager.disruptedSentinels && taskManager.disruptedSentinels.has(s.name);
    ctx.save();
    ctx.strokeStyle = stunned ? 'rgba(84, 255, 240, 0.85)' : 'rgba(255, 72, 98, 0.88)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const sh of CHART_SHARD_SITES) {
    const p = toMapPx(sh.x, sh.z);
    const got = taskManager.collectedShards && taskManager.collectedShards.has(sh.id);
    ctx.fillStyle = got ? '#4ce08a' : '#ffe066';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const cache of SURVEY_CACHE_SITES) {
    const p = toMapPx(cache.x, cache.z);
    const found = taskManager.collectedCaches.has(cache.id);
    ctx.fillStyle = found ? '#4ce08a' : '#74fff2';
    ctx.strokeStyle = '#091a28';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Landmark Diamonds & Clean Non-Overlapping Map Callout Labels (top 7 geographic anchors)
  ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const mapLabelIds = new Set([
    'helios_viaduct',
    'coral_atoll',
    'pharos_lighthouse',
    'zenith_spire',
    'crescent_harbour',
    'verdant_windmill',
    'basalt_arch',
  ]);
  for (const lm of LANDMARK_REGISTRY) {
    const p = toMapPx(lm.x, lm.z);
    const calibrated = taskManager.calibratedRelays.has(lm.id);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = calibrated ? '#4ce08a' : lm.isPrimaryRelay ? '#ffbe4f' : '#d8ecff';
    ctx.strokeStyle = '#081522';
    ctx.lineWidth = 2;
    const r = lm.isPrimaryRelay ? 6.2 : 4.2;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    if (!mapLabelIds.has(lm.id)) continue;
    const label = `[${lm.keyNumber}] ${lm.shortName}`;
    const tw = ctx.measureText(label).width + 8;
    const ly = lm.id === 'crescent_harbour' ? p.y + 18 : p.y - 12;
    ctx.fillStyle = 'rgba(9, 21, 35, 0.88)';
    ctx.fillRect(p.x - tw * 0.5, ly - 10, tw, 13);
    ctx.fillStyle = calibrated ? '#84ffba' : '#fff6df';
    ctx.fillText(label, p.x, ly);
  }

  // Custom Waypoint Numbered Pins
  planner.waypoints.forEach((wp, idx) => {
    const p = toMapPx(wp.x, wp.z);
    ctx.fillStyle = '#47efe2';
    ctx.strokeStyle = '#061a24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#041821';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.fillText(String(idx + 1), p.x, p.y + 3.2);
  });

  // Nomad 4x4 Rover & Crescent Sail-Skiff markers
  const rp = toMapPx(roverPos.x, roverPos.z);
  ctx.fillStyle = '#ff7a3d';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.fillRect(rp.x - 5.5, rp.y - 5.5, 11, 11);
  ctx.strokeRect(rp.x - 5.5, rp.y - 5.5, 11, 11);

  if (skiffPos) {
    const sp = toMapPx(skiffPos.x, skiffPos.z);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#3cf2ff';
    ctx.strokeStyle = '#061824';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.strokeRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // Explorer / Active Player directional marker
  const ap = toMapPx(activePos.x, activePos.z);
  ctx.save();
  ctx.translate(ap.x, ap.y);
  ctx.rotate(Math.PI - activeYaw);
  ctx.fillStyle = traversalMode === 'glider' ? '#ffe066' : traversalMode === 'rover' ? '#ffb347' : '#ffffff';
  ctx.strokeStyle = '#071422';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 7);
  ctx.lineTo(0, 3.5);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Draw Route Elevation Profile Canvas
  const ectx = elevCanvas.getContext('2d');
  const ew = elevCanvas.width;
  const eh = elevCanvas.height;
  ectx.clearRect(0, 0, ew, eh);

  const samples = planner.routeSamples;
  if (samples.length < 2) return;

  const maxH = 128;
  ectx.fillStyle = 'rgba(71, 239, 226, 0.16)';
  ectx.beginPath();
  ectx.moveTo(14, eh - 12);
  for (let i = 0; i < samples.length; i++) {
    const x = 14 + (i / (samples.length - 1)) * (ew - 28);
    const y = eh - 12 - (Math.max(0, samples[i].y) / maxH) * (eh - 34);
    ectx.lineTo(x, y);
  }
  ectx.lineTo(ew - 14, eh - 12);
  ectx.closePath();
  ectx.fill();

  // Color-code segments: Cyan/Amber for 4x4 drivable road/ford, Coral for steep foot-only ascent
  for (let i = 1; i < samples.length; i++) {
    const x0 = 14 + ((i - 1) / (samples.length - 1)) * (ew - 28);
    const y0 = eh - 12 - (Math.max(0, samples[i - 1].y) / maxH) * (eh - 34);
    const x1 = 14 + (i / (samples.length - 1)) * (ew - 28);
    const y1 = eh - 12 - (Math.max(0, samples[i].y) / maxH) * (eh - 34);
    const isFoot = samples[i].surfaceType === 'foot_trail' || samples[i].y > 60;
    ectx.strokeStyle = isFoot ? '#ff8854' : '#47efe2';
    ectx.lineWidth = 2.6;
    ectx.beginPath();
    ectx.moveTo(x0, y0);
    ectx.lineTo(x1, y1);
    ectx.stroke();
  }

  ectx.fillStyle = '#d4e4f2';
  ectx.font = 'bold 9.5px sans-serif';
  ectx.fillText(`START ${Math.round(samples[0].y)}m`, 14, 15);
  ectx.textAlign = 'right';
  ectx.fillText(`TARGET ${Math.round(samples[samples.length - 1].y)}m`, ew - 14, 15);
  ectx.textAlign = 'left';
}

export function screenClickToMapWorld(mapCanvas, clientX, clientY) {
  const rect = mapCanvas.getBoundingClientRect();
  const u = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const v = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  return mapUVToWorld(u, v);
}

export { getLandmarkWorldPosition, WORLD_HALF_SIZE };
