// Solstice Crown v2: 4-Mode 3D Open-World Archipelago & Cartographer
// Seamless On-Foot, Nomad 4x4 Rover, Crescent Lateen Sail-Skiff, and Solis Wingsail Glider
// across 5 distinct biomes with world-shaping relays and 8 stamped expedition contracts.

import * as THREE from 'three';
import {
  buildArchipelagoTerrainMesh,
  buildStylizedOceanAndFoam,
  animateOceanWaves,
  sampleTerrainHeight,
} from './world/terrain-and-biomes.js';
import {
  buildRoadsTrailsAndViaduct,
  queryRoadAndBridgeSurface,
  setRoadNetworkDuskGlow,
} from './world/roads-trails-and-viaduct.js';
import {
  buildHorizonLandmarksAndCaches,
  animateLandmarkBeaconsAndSails,
  setRelayVisualCalibrated,
  setWorldShapingSeaGatesLit,
  setLandmarksDuskLighting,
} from './world/horizon-landmarks.js';
import {
  ClockworkSentinelAndPulseSystem,
  CHART_SHARD_SITES,
  triggerResonantSurveyPulse,
  setPulseVisualRadiusImmediate,
  updateSentinelsPulseAndShards,
} from './world/clockwork-sentinels-and-pulse.js';
import {
  ExplorerOnFoot,
  updateFootLocomotionAndClimb,
  animateExplorerStrideAndPack,
} from './entities/explorer-on-foot.js';
import {
  NomadRoverVehicle,
  updateVehiclePhysicsAndSuspension,
} from './entities/nomad-rover-vehicle.js';
import {
  CrescentSailSkiff,
  updateSailSkiffWindAndRudder,
  emitSkiffBowWakeAndFoam,
} from './entities/crescent-sail-skiff.js';
import {
  SolisWingsailGlider,
  syncExplorerInGliderHarness,
  updateWingsailLiftAndThermals,
  emitWingtipWindRibbons,
  stepGliderStreamDecayWhenStowed,
} from './entities/solis-wingsail-glider.js';
import {
  CartographicMapAndRoutePlanner,
  updateWorldRouteChevrons,
} from './navigation/world-map-and-route-planner.js';
import {
  ExpeditionTaskManager,
  evaluateDiscoveryAndRelayTasks,
  activateNearbyLandmarkRelay,
  collectNearbySurveyCaches,
} from './quests/expedition-tasks-and-discovery.js';
import {
  HorizonFramingCamera,
  updateHorizonFramingCamera,
} from './camera/horizon-framing-camera.js';
import {
  ProceduralOpenWorldAudio,
  updateEngineGravelAndWindAudio,
} from './audio/procedural-webaudio-soundscape.js';
import {
  InputAndHudController,
  syncHudPanelsAndWorldLabels,
} from './ui/input-and-hud-controller.js';

function createCloudBandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 256);

  const drawCloudCluster = (cx, cy, rx, ry) => {
    const puffs = [
      [0, 0, 1.0, 1.0],
      [-0.55, 0.14, 0.72, 0.75],
      [0.58, 0.12, 0.76, 0.72],
      [-0.95, 0.24, 0.48, 0.52],
      [0.98, 0.22, 0.52, 0.48],
    ];
    ctx.fillStyle = 'rgba(255, 196, 128, 0.46)';
    for (const [ox, oy, sx, sy] of puffs) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * rx, cy + oy * ry + 7, rx * sx, ry * sy * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 250, 238, 0.74)';
    for (const [ox, oy, sx, sy] of puffs) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * rx, cy + oy * ry, rx * sx, ry * sy * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  for (const [x, y, rx, ry] of [
    [110, 138, 62, 22],
    [295, 108, 78, 26],
    [485, 146, 68, 21],
    [680, 114, 84, 28],
    [885, 134, 72, 24],
  ]) {
    drawCloudCluster(x, y, rx, ry);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function updateSkyDomeColors(skyGeo, duskBlend) {
  const pos = skyGeo.attributes.position;
  let colorAttr = skyGeo.attributes.color;
  if (!colorAttr) {
    colorAttr = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    skyGeo.setAttribute('color', colorAttr);
  }
  const colors = colorAttr.array;
  const sunY = 185 * (1 - duskBlend * 0.62);
  const sunDir = new THREE.Vector3(-330, sunY, -820).normalize();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const yNorm = Math.max(-0.1, Math.min(1, vy / 1450));
    const sunAlign = Math.max(0, new THREE.Vector3(vx, vy, vz).normalize().dot(sunDir));

    let rD, gD, bD, rN, gN, bN;
    if (yNorm < 0.09) {
      const t = Math.max(0, (yNorm + 0.02) / 0.11);
      rD = 0.99 * (1 - t) + 0.48 * t;
      gD = 0.75 * (1 - t) + 0.72 * t;
      bD = 0.44 * (1 - t) + 0.92 * t;

      rN = 0.99 * (1 - t) + 0.78 * t;
      gN = 0.50 * (1 - t) + 0.34 * t;
      bN = 0.24 * (1 - t) + 0.54 * t;
    } else if (yNorm < 0.28) {
      const t = (yNorm - 0.09) / 0.19;
      rD = 0.48 * (1 - t) + 0.14 * t;
      gD = 0.72 * (1 - t) + 0.48 * t;
      bD = 0.92 * (1 - t) + 0.86 * t;

      rN = 0.78 * (1 - t) + 0.22 * t;
      gN = 0.34 * (1 - t) + 0.18 * t;
      bN = 0.54 * (1 - t) + 0.48 * t;
    } else {
      const t = Math.min(1, (yNorm - 0.28) / 0.55);
      rD = 0.14 * (1 - t) + 0.06 * t;
      gD = 0.48 * (1 - t) + 0.24 * t;
      bD = 0.86 * (1 - t) + 0.58 * t;

      rN = 0.22 * (1 - t) + 0.07 * t;
      gN = 0.18 * (1 - t) + 0.09 * t;
      bN = 0.48 * (1 - t) + 0.28 * t;
    }

    const r = rD * (1 - duskBlend) + rN * duskBlend;
    const g = gD * (1 - duskBlend) + gN * duskBlend;
    const b = bD * (1 - duskBlend) + bN * duskBlend;
    const glow = Math.pow(sunAlign, 6) * (0.42 + duskBlend * 0.32);

    colors[i * 3] = Math.min(1, r + glow * 1.15);
    colors[i * 3 + 1] = Math.min(1, g + glow * (0.76 - duskBlend * 0.22));
    colors[i * 3 + 2] = Math.min(1, b + glow * 0.22);
  }
  colorAttr.needsUpdate = true;
}

function createSunlitSkyDome() {
  const skyGeo = new THREE.SphereGeometry(1450, 36, 28);
  updateSkyDomeColors(skyGeo, 0.12);

  const dome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );

  const cloudMat = new THREE.MeshBasicMaterial({
    map: createCloudBandTexture(),
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const cloudCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(1280, 1280, 340, 40, 1, true),
    cloudMat
  );
  cloudCyl.position.y = 205;
  dome.add(cloudCyl);

  const coronaCanvas = document.createElement('canvas');
  coronaCanvas.width = 128;
  coronaCanvas.height = 128;
  const cctx = coronaCanvas.getContext('2d');
  const grad = cctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 248, 214, 1)');
  grad.addColorStop(0.28, 'rgba(255, 196, 102, 0.72)');
  grad.addColorStop(1, 'rgba(255, 140, 64, 0)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 128);

  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(265, 265),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(coronaCanvas),
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.position.set(-330, 168, -820);
  sunHalo.lookAt(0, 0, 0);
  dome.add(sunHalo);

  dome.userData = { skyGeo, cloudMat, sunHalo };
  return dome;
}

export function applyTimeOfDayAtmosphere(sim, duskBlend) {
  const b = THREE.MathUtils.clamp(duskBlend, 0, 1);
  sim.duskBlend = b;
  if (sim.skyDome?.userData) {
    updateSkyDomeColors(sim.skyDome.userData.skyGeo, b);
    sim.skyDome.userData.cloudMat.color.setRGB(1.0, 1.0 - b * 0.24, 1.0 - b * 0.42);
    sim.skyDome.userData.sunHalo.position.y = 182 * (1 - b * 0.56);
    sim.skyDome.userData.sunHalo.lookAt(0, 0, 0);
  }

  const dayFog = new THREE.Color(0xebd8bc);
  const duskFog = new THREE.Color(0xd1856c);
  sim.scene.fog.color.copy(dayFog).lerp(duskFog, b);
  sim.scene.fog.density = 0.00026 + b * 0.00038;

  const daySun = new THREE.Color(0xffe7bd);
  const duskSun = new THREE.Color(0xff9a4d);
  sim.sunLight.color.copy(daySun).lerp(duskSun, b);
  sim.sunLight.intensity = 2.75 - b * 0.62;

  if (sim.oceanMesh?.material) {
    sim.oceanMesh.material.emissive.setRGB(0.42 * b, 0.19 * b, 0.09 * b);
    sim.oceanMesh.material.emissiveIntensity = 0.55;
  }

  if (sim.hemiLight) {
    sim.hemiLight.intensity = 0.56 - b * 0.1;
  }
  if (sim.rover?.headlightBeamMat) {
    sim.rover.headlightBeamMat.opacity = 0.14 + b * 0.34;
  }
  if (sim.explorer?.hipLanternMat) {
    sim.explorer.hipLanternMat.emissiveIntensity = 1.25 + b * 1.65;
  }
  setRoadNetworkDuskGlow(sim.roadNetwork, b);
  setLandmarksDuskLighting(sim.landmarkHandles, b);
}

export function getActiveWorldPosition(sim) {
  if (sim.traversalMode === 'rover') return sim.rover.position;
  if (sim.traversalMode === 'skiff') return sim.skiff.position;
  if (sim.traversalMode === 'glider') return sim.glider.position;
  return sim.explorer.position;
}

export function toggleFootAndVehicleTraversal(sim) {
  if (sim.traversalMode === 'rover') {
    const rightX = Math.cos(sim.rover.yaw);
    const rightZ = -Math.sin(sim.rover.yaw);
    const exitX = sim.rover.position.x - rightX * 2.45;
    const exitZ = sim.rover.position.z - rightZ * 2.45;
    const ty = sampleTerrainHeight(exitX, exitZ);
    const surf = queryRoadAndBridgeSurface(exitX, exitZ, ty, sim.rover.position.y + 1.5);

    sim.traversalMode = 'foot';
    sim.explorer.position.set(exitX, Math.max(-0.5, surf.groundY), exitZ);
    sim.explorer.velocity.set(0, 0, 0);
    sim.explorer.yaw = sim.rover.yaw;
    sim.explorer.setVisible(true);
    sim.explorer.foldedWingsail.visible = true;
    sim.explorer.syncTransform();
    return;
  }

  if (sim.traversalMode === 'skiff') {
    // Step ashore onto Crescent Harbour Pier or nearest sandy atoll/beach
    const nearPier = Math.hypot(sim.skiff.position.x + 48, sim.skiff.position.z - 76) < 16;
    const exitX = nearPier ? -46.0 : sim.skiff.position.x + Math.sin(sim.skiff.yaw) * 4.2;
    const exitZ = nearPier ? 84.0 : sim.skiff.position.z + Math.cos(sim.skiff.yaw) * 4.2;
    const ty = sampleTerrainHeight(exitX, exitZ);
    if (nearPier || ty > -0.65) {
      sim.traversalMode = 'foot';
      sim.explorer.position.set(exitX, nearPier ? 1.55 : Math.max(0.15, ty), exitZ);
      sim.explorer.velocity.set(0, 0, 0);
      sim.explorer.mesh.rotation.z = 0;
      sim.explorer.bodyPivot.rotation.x = 0;
      if (sim.explorer.shadowDisc) sim.explorer.shadowDisc.visible = true;
      sim.explorer.setVisible(true);
      sim.explorer.foldedWingsail.visible = true;
      sim.explorer.syncTransform();
    }
    return;
  }

  if (sim.traversalMode === 'glider') {
    toggleWingsailGlider(sim);
    return;
  }

  const roverDist = sim.explorer.position.distanceTo(sim.rover.position);
  const skiffDist = sim.explorer.position.distanceTo(sim.skiff.position);

  if (roverDist <= 7.0 && roverDist <= skiffDist) {
    sim.traversalMode = 'rover';
    sim.explorer.setVisible(false);
    sim.cameraCtrl.manualOrbitHoldTimer = 0;
  } else if (skiffDist <= 11.0) {
    sim.traversalMode = 'skiff';
    sim.explorer.setVisible(true);
    if (sim.explorer.shadowDisc) sim.explorer.shadowDisc.visible = false;
    sim.cameraCtrl.manualOrbitHoldTimer = 0;
  }
}

export function toggleWingsailGlider(sim) {
  if (sim.traversalMode === 'glider') {
    sim.glider.stow();
    sim.traversalMode = 'foot';
    sim.explorer.mesh.rotation.z = 0;
    sim.explorer.bodyPivot.rotation.x = 0;
    if (sim.explorer.shadowDisc) sim.explorer.shadowDisc.visible = true;
    sim.explorer.foldedWingsail.visible = true;
    const ty = sampleTerrainHeight(sim.explorer.position.x, sim.explorer.position.z);
    if (ty < -0.6) {
      sim.explorer.snapToSurface(-45.5, 86.0, true);
    } else {
      sim.explorer.velocity.set(0, 0, 0);
      sim.explorer.syncTransform();
    }
    return;
  }

  if (sim.traversalMode !== 'foot') return;
  const nearSkyRamp =
    Math.hypot(sim.explorer.position.x - 189, sim.explorer.position.z + 266) < 18 ||
    Math.hypot(sim.explorer.position.x - 48, sim.explorer.position.z - 58) < 16;

  if (nearSkyRamp || sim.explorer.position.y > 11.5 || !sim.explorer.onGround) {
    const launchPos = sim.explorer.position.clone();
    if (nearSkyRamp) launchPos.y += 2.4;
    const launchHeading = Math.atan2(-Math.sin(sim.cameraCtrl.yaw), -Math.cos(sim.cameraCtrl.yaw));
    sim.traversalMode = 'glider';
    sim.explorer.setVisible(true);
    if (sim.explorer.shadowDisc) sim.explorer.shadowDisc.visible = false;
    sim.explorer.foldedWingsail.visible = false;
    sim.glider.deployFrom(launchPos, launchHeading, 18.2);
    sim.cameraCtrl.manualOrbitHoldTimer = 0;
  }
}

export function applyDeterministicStagePreset(sim, shotParam) {
  if (!shotParam) return;

  if (shotParam === '1') {
    // Cover: Foot + 4x4 Rover above Crescent Harbour Pier & Boardable Sun-Emblem Sail-Skiff, Coral Atoll, Viaduct & Mount Solis!
    sim.traversalMode = 'foot';
    sim.explorer.setVisible(true);
    sim.explorer.snapToSurface(6.4, 121.4, true);
    sim.explorer.yaw = 2.42;
    sim.explorer.syncTransform();

    sim.rover.snapToGround(11.6, 118.2, 2.48, true);
    sim.skiff.position.set(-47.5, 0.08, 68.5);
    sim.skiff.yaw = -2.25;
    sim.skiff.sailTrim = 0.58;
    sim.skiff.syncTransform(0);

    sim.taskManager.discoveredRegions.add('SUNCREST COASTAL MEADOW');
    sim.taskManager.discoveredRegions.add('CRESCENT HARBOUR VILLAGE');
    sim.taskManager.collectedCaches.add('cache_overlook');
    sim.taskManager.collectedShards.add('shard_01');
    sim.taskManager.collectedShards.add('shard_15');
    sim.taskManager.earnedStamps.add('stamp_windmill');
    const c0 = sim.landmarkHandles.cacheMeshes.get('cache_overlook');
    if (c0) c0.group.visible = false;

    applyTimeOfDayAtmosphere(sim, 0.12);
    sim.explorer.updateCapeWave(0.25, 4.8);
    sim.planner.setDestinationLandmark('helios_viaduct', sim.explorer.position);
    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(7.6, sim.explorer.position.y + 4.8, 131.5),
      new THREE.Vector3(-0.8, 21.6, -22.0),
      61
    );
  } else if (shotParam === '2') {
    // Shot 2: Sailing the Lateen Sail-Skiff (24 KTS) firing a Golden [F] Survey Pulse ring to stun the Strait Clockwork Reef-Warden!
    sim.traversalMode = 'skiff';
    sim.explorer.setVisible(true);
    if (sim.explorer.shadowDisc) sim.explorer.shadowDisc.visible = false;
    sim.rover.snapToGround(-38.0, 96.0, -0.5, true);

    sim.skiff.position.set(-70.0, 0.08, 56.5);
    sim.skiff.yaw = -1.86;
    sim.skiff.speed = 12.4; // 24 KTS!
    sim.skiff.isBoosting = true;
    sim.skiff.heelAngle = -0.18;
    sim.skiff.sailTrim = 0.82;
    sim.skiff.syncTransform(1.4);

    const fwdX = Math.sin(sim.skiff.yaw);
    const fwdZ = Math.cos(sim.skiff.yaw);
    sim.explorer.position.set(
      sim.skiff.position.x - fwdX * 1.65,
      0.86,
      sim.skiff.position.z - fwdZ * 1.65
    );
    sim.explorer.yaw = sim.skiff.yaw;
    sim.explorer.updateCapeWave(0.2, 8.5);
    sim.explorer.syncTransform();

    for (let i = 0; i < 12; i++) {
      emitSkiffBowWakeAndFoam(sim.skiff, 2);
      for (const p of sim.skiff.foamPuffs) {
        p.mesh.position.x -= fwdX * 1.1;
        p.mesh.position.z -= fwdZ * 1.1;
      }
    }

    // Stage Strait Clockwork Sentinel right off starboard bow & fire expanding [F] Golden Survey Pulse!
    const straitWarden = sim.pulseSystem.sentinels.find((s) => s.def.id === 'sentinel_strait');
    if (straitWarden) {
      straitWarden.angle = -0.58;
      updateSentinelsPulseAndShards(sim.pulseSystem, sim, sim.skiff.position, 0.016, 1.4);
    }
    const pulseOrigin = new THREE.Vector3(-76.5, 0.12, 52.0);
    triggerResonantSurveyPulse(sim.pulseSystem, pulseOrigin, sim.taskManager, 0, null, true);
    const activePulse = sim.pulseSystem.activePulses[0];
    if (activePulse) {
      setPulseVisualRadiusImmediate(activePulse, 17.2, 0.94);
    }
    sim.taskManager.disruptedSentinels.add('Turquoise Strait Reef-Warden');
    for (let k = 0; k < 8; k++) sim.taskManager.collectedShards.add(CHART_SHARD_SITES[k].id);

    applyTimeOfDayAtmosphere(sim, 0.34);
    setWorldShapingSeaGatesLit(sim.landmarkHandles, true);
    sim.taskManager.calibratedRelays.add('helios_viaduct');
    setRelayVisualCalibrated(sim.landmarkHandles, 'helios_viaduct', true);
    sim.taskManager.earnedStamps.add('stamp_viaduct');
    sim.taskManager.earnedStamps.add('stamp_windmill');
    sim.taskManager.currentStageIdx = 1;
    sim.taskManager.completedSubsteps.add('sail_strait');
    sim.taskManager.discoveredRegions.add('CRESCENT HARBOUR VILLAGE');
    sim.taskManager.discoveredRegions.add('SOLIS CORAL ATOLL');
    sim.planner.setDestinationLandmark('coral_atoll', sim.skiff.position);

    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(-58.2, 5.4, 64.2),
      new THREE.Vector3(-194.0, 9.4, 11.0),
      60
    );
    sim.cameraCtrl.manualOrbitHoldTimer = 99;
  } else if (shotParam === '3') {
    // Shot 3: Upgraded 5-Biome [M] Cartographic Atlas (Land + Sea Lanes + Thermals + Sentinel Patrols + 16/24 Shards)!
    sim.traversalMode = 'foot';
    sim.explorer.setVisible(true);
    sim.explorer.snapToSurface(46.0, -114.0, true);
    sim.rover.snapToGround(50.5, -118.5, 2.35, true);
    sim.skiff.position.set(-178.0, 0.08, 22.0);
    sim.skiff.syncTransform(0);

    for (const id of ['helios_viaduct', 'coral_atoll', 'pharos_lighthouse']) {
      sim.taskManager.calibratedRelays.add(id);
      setRelayVisualCalibrated(sim.landmarkHandles, id, true);
    }
    for (const st of ['stamp_viaduct', 'stamp_atoll', 'stamp_pharos', 'stamp_windmill', 'stamp_basalt']) {
      sim.taskManager.earnedStamps.add(st);
    }
    for (let k = 0; k < 16; k++) {
      sim.taskManager.collectedShards.add(CHART_SHARD_SITES[k].id);
    }
    sim.taskManager.disruptedSentinels.add('Turquoise Strait Reef-Warden');
    sim.taskManager.currentStageIdx = 3;
    sim.taskManager.collectedCaches.add('cache_overlook');
    sim.taskManager.collectedCaches.add('cache_cove');
    sim.taskManager.collectedCaches.add('cache_trailhead');

    applyTimeOfDayAtmosphere(sim, 0.28);
    sim.planner.activeLandmarkId = 'zenith_spire';
    sim.planner.waypoints = [
      { x: 126, z: -246, label: 'TRAILHEAD', useRoadSnap: true },
      { x: 195, z: -286, label: 'ZENITH SPIRE', useRoadSnap: true },
    ];
    sim.planner.rebuildRouteFrom(sim.explorer.position);
    sim.planner.isMapOpen = true;

    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(-48.0, 46.0, 48.0),
      new THREE.Vector3(145.0, 38.0, -165.0),
      56
    );
    sim.cameraCtrl.manualOrbitHoldTimer = 99;
  } else if (shotParam === '4') {
    // Shot 4: Epic Amber Sunset / Lantern Dusk Wingsail Glider soaring off Mount Solis 115m Sky-Ramp over all 5 illuminated biomes!
    sim.rover.snapToGround(126.0, -246.0, 2.5, true);
    sim.skiff.position.set(-51.5, 0.08, 72.0);
    sim.skiff.syncTransform(0);

    for (const id of ['helios_viaduct', 'coral_atoll', 'pharos_lighthouse', 'zenith_spire']) {
      sim.taskManager.calibratedRelays.add(id);
      setRelayVisualCalibrated(sim.landmarkHandles, id, true);
    }
    setWorldShapingSeaGatesLit(sim.landmarkHandles, true);
    for (const sub of ['relay_helios', 'relay_atoll', 'relay_zenith', 'soar_glider']) {
      sim.taskManager.completedSubsteps.add(sub);
    }
    for (const st of [
      'stamp_viaduct',
      'stamp_atoll',
      'stamp_pharos',
      'stamp_zenith',
      'stamp_glider',
      'stamp_windmill',
      'stamp_basalt',
      'stamp_caches',
    ]) {
      sim.taskManager.earnedStamps.add(st);
    }
    for (let k = 0; k < 22; k++) {
      sim.taskManager.collectedShards.add(CHART_SHARD_SITES[k].id);
    }
    for (const cid of ['cache_overlook', 'cache_cove', 'cache_gorge_rim', 'cache_trailhead']) {
      sim.taskManager.collectedCaches.add(cid);
    }
    sim.taskManager.currentStageIdx = 4;

    applyTimeOfDayAtmosphere(sim, 0.74);
    const summitWarden = sim.pulseSystem.sentinels.find((s) => s.def.id === 'sentinel_summit');
    if (summitWarden) {
      summitWarden.angle = 2.28;
    }

    sim.traversalMode = 'glider';
    sim.explorer.setVisible(true);
    sim.explorer.foldedWingsail.visible = false;
    sim.glider.deployFrom(new THREE.Vector3(180.5, 114.6, -257.4), -0.58, 19.2);
    sim.glider.bankAngle = 0.22;
    sim.glider.pitchAngle = 0.14;
    sim.glider.inThermal = true;
    sim.glider.verticalSpeed = 4.2;
    sim.glider.syncTransform();
    syncExplorerInGliderHarness(sim.glider, sim.explorer);
    sim.explorer.updateCapeWave(0.25, 14.0);

    const gFwdX = Math.sin(sim.glider.yaw);
    const gFwdZ = Math.cos(sim.glider.yaw);
    for (let i = 0; i < 9; i++) {
      emitWingtipWindRibbons(sim.glider);
      for (const s of sim.glider.streamPuffs) {
        s.mesh.position.x -= gFwdX * 1.15;
        s.mesh.position.z -= gFwdZ * 1.15;
        s.mesh.position.y += 0.12;
      }
    }

    sim.taskManager.triggerDiscoveryToast(
      'LANTERN DUSK SKY-GLIDE · 4/4 RELAYS · 8/8 STAMPS · 22/24 SHARDS',
      'SOARING OFF MOUNT SOLIS SKY-RAMP (115m)',
      'Sunset Fresnel Beam, Blazing Sea-Gates, Viaduct Lamps & Sky Triangulation Active',
      0,
      99
    );
    sim.planner.setDestinationLandmark('helios_viaduct', sim.glider.position);

    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(189.2, 122.4, -266.6),
      new THREE.Vector3(22.0, 10.0, -14.0),
      61
    );
    sim.cameraCtrl.manualOrbitHoldTimer = 99;
  }
}

export function stepOpenWorldSimulation(sim, dt) {
  sim.elapsedSec += dt;
  const thermalsIgnited = sim.taskManager.calibratedRelays.has('helios_viaduct');

  if (!sim.planner.isMapOpen && !sim.freezePresetMotion) {
    if (sim.traversalMode === 'rover') {
      updateVehiclePhysicsAndSuspension(sim.rover, sim.hud.input, true, dt);
      updateSailSkiffWindAndRudder(sim.skiff, sim.hud.input, false, dt, sim.elapsedSec);
      stepGliderStreamDecayWhenStowed(sim.glider, dt);
      sim.explorer.position.copy(sim.rover.position);
    } else if (sim.traversalMode === 'skiff') {
      updateSailSkiffWindAndRudder(sim.skiff, sim.hud.input, true, dt, sim.elapsedSec);
      updateVehiclePhysicsAndSuspension(sim.rover, sim.hud.input, false, dt);
      stepGliderStreamDecayWhenStowed(sim.glider, dt);
      // Keep Explorer standing at the stern tiller steering the Sail-Skiff!
      const fx = Math.sin(sim.skiff.yaw);
      const fz = Math.cos(sim.skiff.yaw);
      sim.explorer.position.set(sim.skiff.position.x - fx * 1.65, 0.86, sim.skiff.position.z - fz * 1.65);
      sim.explorer.yaw = sim.skiff.yaw;
      sim.explorer.mesh.rotation.z = sim.skiff.heelAngle * 0.7;
      sim.explorer.updateCapeWave(dt, Math.abs(sim.skiff.speed));
      sim.explorer.syncTransform();
    } else if (sim.traversalMode === 'glider') {
      const landed = updateWingsailLiftAndThermals(
        sim.glider,
        sim.explorer,
        sim.hud.input,
        thermalsIgnited,
        dt
      );
      sim.explorer.updateCapeWave(dt, sim.glider.airspeed * 0.75);
      if (landed) {
        sim.traversalMode = 'foot';
        sim.explorer.foldedWingsail.visible = true;
      }
      updateVehiclePhysicsAndSuspension(sim.rover, sim.hud.input, false, dt);
      updateSailSkiffWindAndRudder(sim.skiff, sim.hud.input, false, dt, sim.elapsedSec);
    } else {
      updateFootLocomotionAndClimb(sim.explorer, sim.hud.input, sim.cameraCtrl.yaw, dt, sim.audio);
      updateVehiclePhysicsAndSuspension(sim.rover, sim.hud.input, false, dt);
      updateSailSkiffWindAndRudder(sim.skiff, sim.hud.input, false, dt, sim.elapsedSec);
      stepGliderStreamDecayWhenStowed(sim.glider, dt);
    }
    updateHorizonFramingCamera(sim.cameraCtrl, sim, dt);
  } else if (sim.freezePresetMotion) {
    const inp = sim.hud.input;
    if (inp.forward || inp.backward || inp.left || inp.right || inp.jumpPressed) {
      sim.freezePresetMotion = false;
      sim.cameraCtrl.manualOrbitHoldTimer = 0;
    } else if (sim.traversalMode === 'foot') {
      animateExplorerStrideAndPack(sim.explorer, dt, 0, false);
    }
  }

  animateOceanWaves(sim.oceanMesh, sim.elapsedSec);
  animateLandmarkBeaconsAndSails(sim.landmarkHandles, sim.elapsedSec);

  if (!sim.freezePresetMotion && Math.abs(sim.targetDuskBlend - sim.duskBlend) > 0.002) {
    applyTimeOfDayAtmosphere(
      sim,
      sim.duskBlend + (sim.targetDuskBlend - sim.duskBlend) * Math.min(1, dt * 2.6)
    );
  }

  const activePos = getActiveWorldPosition(sim);
  updateSentinelsPulseAndShards(sim.pulseSystem, sim, activePos, dt, sim.elapsedSec);
  sim.routeRefreshTimer -= dt;
  if (sim.routeRefreshTimer <= 0) {
    sim.routeRefreshTimer = 0.45;
    sim.planner.rebuildRouteFrom(activePos);
  }

  updateWorldRouteChevrons(sim.planner, activePos, sim.elapsedSec);
  collectNearbySurveyCaches(sim.taskManager, activePos, sim.elapsedSec, sim.audio);
  sim.currentRegion = evaluateDiscoveryAndRelayTasks(sim.taskManager, sim, activePos, sim.elapsedSec);
  updateEngineGravelAndWindAudio(sim.audio, sim);
  syncHudPanelsAndWorldLabels(sim.hud, sim);
  sim.hud.consumeFrameOneShots();

  const camDir = new THREE.Vector3();
  sim.cameraCtrl.camera.getWorldDirection(camDir);
  const shadowFocus = sim.cameraCtrl.camera.position.clone().addScaledVector(camDir, 36);
  shadowFocus.y = activePos.y;
  sim.sunLight.position.set(shadowFocus.x - 155, shadowFocus.y + 92, shadowFocus.z - 125);
  sim.sunLight.target.position.copy(shadowFocus);
  sim.sunLight.target.updateMatrixWorld();

  sim.renderer.render(sim.scene, sim.cameraCtrl.camera);
}

export function bootSolsticeOpenWorld() {
  const canvas = document.getElementById('world-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xebd8bc, 0.00024);
  const skyDome = createSunlitSkyDome();
  scene.add(skyDome);

  const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x4b5932, 0.54);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe7bd, 2.75);
  sunLight.position.set(-165, 96, -125);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 8;
  sunLight.shadow.camera.far = 420;
  const d = 92;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;
  scene.add(sunLight, sunLight.target);

  const terrainMesh = buildArchipelagoTerrainMesh(256);
  const oceanMesh = buildStylizedOceanAndFoam(192);
  const roadNetwork = buildRoadsTrailsAndViaduct(sampleTerrainHeight);
  const { root: landmarksRoot, animHandles: landmarkHandles } = buildHorizonLandmarksAndCaches();
  scene.add(terrainMesh, oceanMesh, roadNetwork, landmarksRoot);

  const explorer = new ExplorerOnFoot(scene);
  const rover = new NomadRoverVehicle(scene);
  const skiff = new CrescentSailSkiff(scene);
  const glider = new SolisWingsailGlider(scene);
  const pulseSystem = new ClockworkSentinelAndPulseSystem(scene);
  const planner = new CartographicMapAndRoutePlanner(scene);
  const taskManager = new ExpeditionTaskManager(landmarkHandles);
  const cameraCtrl = new HorizonFramingCamera(window.innerWidth / window.innerHeight);
  const audio = new ProceduralOpenWorldAudio();

  const sim = {
    renderer,
    scene,
    skyDome,
    hemiLight,
    sunLight,
    oceanMesh,
    roadNetwork,
    landmarkHandles,
    explorer,
    rover,
    skiff,
    glider,
    pulseSystem,
    planner,
    taskManager,
    cameraCtrl,
    audio,
    hud: null,
    traversalMode: 'foot',
    duskBlend: 0.12,
    targetDuskBlend: 0.12,
    elapsedSec: 0,
    routeRefreshTimer: 0,
    currentRegion: 'SUNCREST COASTAL MEADOW',
    freezePresetMotion: false,
  };

  applyTimeOfDayAtmosphere(sim, 0.12);

  sim.taskManager.discoveredRegions.add('CRESCENT HARBOUR VILLAGE');
  explorer.snapToSurface(6.4, 121.4, true);
  explorer.yaw = 2.42;
  explorer.syncTransform();
  rover.snapToGround(12.0, 118.0, 2.78, true);
  planner.setDestinationLandmark('helios_viaduct', explorer.position);
  cameraCtrl.setImmediatePose(
    new THREE.Vector3(7.6, explorer.position.y + 4.8, 131.5),
    new THREE.Vector3(-0.8, 21.6, -22.0),
    61
  );

  sim.hud = new InputAndHudController({
    audio,
    isMapOpen: () => sim.planner.isMapOpen,
    getPlanner: () => sim.planner,
    getActivePosition: () => getActiveWorldPosition(sim),
    onCameraOrbit: (dYaw, dPitch) => {
      sim.freezePresetMotion = false;
      sim.cameraCtrl.applyOrbitDelta(dYaw, dPitch);
    },
    onInteractPressed: () => {
      sim.freezePresetMotion = false;
      const activePos = getActiveWorldPosition(sim);
      if (activateNearbyLandmarkRelay(sim.taskManager, activePos, sim.planner, sim.elapsedSec, sim.audio)) {
        return;
      }
      toggleFootAndVehicleTraversal(sim);
    },
    onSurveyPulsePressed: () => {
      sim.freezePresetMotion = false;
      triggerResonantSurveyPulse(
        sim.pulseSystem,
        getActiveWorldPosition(sim),
        sim.taskManager,
        sim.elapsedSec,
        sim.audio
      );
    },
    onGliderTogglePressed: () => {
      sim.freezePresetMotion = false;
      toggleWingsailGlider(sim);
    },
    onToggleTimeOfDay: () => {
      sim.freezePresetMotion = false;
      sim.targetDuskBlend = sim.targetDuskBlend < 0.3 ? 0.42 : sim.targetDuskBlend < 0.65 ? 0.78 : 0.12;
    },
    onToggleMap: () => {
      sim.planner.isMapOpen = !sim.planner.isMapOpen;
    },
    onClearCustomRoute: () => {
      const target = sim.taskManager.getCurrentStage().targetRelayId || 'helios_viaduct';
      sim.planner.setDestinationLandmark(target, getActiveWorldPosition(sim));
    },
    onSelectLandmarkRoute: (landmarkId) => {
      sim.planner.setDestinationLandmark(landmarkId, getActiveWorldPosition(sim));
    },
    onRecoverPressed: () => {
      sim.freezePresetMotion = false;
      if (sim.traversalMode === 'glider') sim.glider.stow();
      sim.traversalMode = 'foot';
      sim.explorer.setVisible(true);
      sim.explorer.foldedWingsail.visible = true;
      sim.explorer.snapToSurface(6.8, 121.4, true);
      sim.rover.snapToGround(12.2, 118.0, 2.78, true);
    },
  });

  const shotParam = new URLSearchParams(window.location.search).get('shot');
  if (shotParam) {
    applyDeterministicStagePreset(sim, shotParam);
    sim.freezePresetMotion = true;
  }

  window.addEventListener('resize', () => {
    sim.cameraCtrl.camera.aspect = window.innerWidth / window.innerHeight;
    sim.cameraCtrl.camera.updateProjectionMatrix();
    sim.renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let lastTime = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    stepOpenWorldSimulation(sim, dt);
    requestAnimationFrame(frame);
  };

  stepOpenWorldSimulation(sim, 0.016);
  window.__solsticeSim = sim;
  requestAnimationFrame(frame);
}

bootSolsticeOpenWorld();
