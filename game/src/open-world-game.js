// Solstice Crown: 3D Open-World Cartographer & Rover Expedition
// Main simulation orchestrator: sunlit sky & directional lighting, terrain & ocean,
// road/viaduct/trail network, 5 horizon landmarks, seamless foot & 4x4 rover traversal,
// 1:1 cartographic route planner, and deterministic playable staging presets (?shot=1..4).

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
} from './world/roads-trails-and-viaduct.js';
import {
  buildHorizonLandmarksAndCaches,
  animateLandmarkBeaconsAndSails,
  setRelayVisualCalibrated,
} from './world/horizon-landmarks.js';
import {
  ExplorerOnFoot,
  updateFootLocomotionAndClimb,
  animateExplorerStrideAndPack,
} from './entities/explorer-on-foot.js';
import {
  NomadRoverVehicle,
  updateVehiclePhysicsAndSuspension,
  emitRoverTireDustAndTrails,
} from './entities/nomad-rover-vehicle.js';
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

function createSunlitSkyDome() {
  const skyGeo = new THREE.SphereGeometry(1450, 32, 20);
  const pos = skyGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const yNorm = Math.max(-0.15, Math.min(1, pos.getY(i) / 1450));
    // Crisp azure zenith -> warm sunlit turquoise-ivory horizon band!
    let r;
    let g;
    let b;
    if (yNorm < 0.22) {
      const t = Math.max(0, (yNorm + 0.05) / 0.27);
      r = 0.96 * (1 - t) + 0.44 * t;
      g = 0.86 * (1 - t) + 0.74 * t;
      b = 0.68 * (1 - t) + 0.93 * t;
    } else {
      const t = Math.min(1, (yNorm - 0.22) / 0.78);
      r = 0.44 * (1 - t) + 0.14 * t;
      g = 0.74 * (1 - t) + 0.45 * t;
      b = 0.93 * (1 - t) + 0.82 * t;
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  dome.name = 'SunlitSkyDome';

  // Glowing golden sun disc in the Northwest-West golden-hour sky
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(46, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4, depthWrite: false })
  );
  sunDisc.position.set(-540, 460, -760);
  sunDisc.lookAt(0, 0, 0);
  dome.add(sunDisc);

  return dome;
}

export function toggleFootAndVehicleTraversal(sim) {
  if (sim.isDriving) {
    // Dismount Rover onto safe left/right road shoulder
    const rightX = Math.cos(sim.rover.yaw);
    const rightZ = -Math.sin(sim.rover.yaw);
    const exitX = sim.rover.position.x - rightX * 2.45;
    const exitZ = sim.rover.position.z - rightZ * 2.45;
    const ty = sampleTerrainHeight(exitX, exitZ);
    const surf = queryRoadAndBridgeSurface(exitX, exitZ, ty, sim.rover.position.y + 1.5);

    sim.isDriving = false;
    sim.explorer.position.set(exitX, Math.max(-0.5, surf.groundY), exitZ);
    sim.explorer.velocity.set(0, 0, 0);
    sim.explorer.yaw = sim.rover.yaw;
    sim.explorer.setVisible(true);
    sim.explorer.syncTransform();
    return;
  }

  const dist = sim.explorer.position.distanceTo(sim.rover.position);
  if (dist <= 6.8) {
    sim.isDriving = true;
    sim.explorer.setVisible(false);
    sim.cameraCtrl.manualOrbitHoldTimer = 0;
  }
}

/**
 * Deterministic playable staging presets (?shot=1..4) so real browser renders capture
 * four distinct, readable gameplay moments while remaining 100% live and interactive.
 */
export function applyDeterministicStagePreset(sim, shotParam) {
  if (!shotParam) return;

  if (shotParam === '1') {
    // Cover: Explorer on foot beside Nomad 4x4 Rover at Bayview Turnout framing Turquoise Bay, Ochre Road, Viaduct & 3 Landmarks!
    sim.isDriving = false;
    sim.explorer.setVisible(true);
    sim.explorer.snapToSurface(7.6, 121.6, true);
    sim.explorer.yaw = 2.42;
    sim.explorer.syncTransform();

    sim.rover.snapToGround(12.5, 118.2, 2.78, true);
    sim.taskManager.discoveredRegions.add('AURELIA SOUND PENINSULA');
    sim.taskManager.collectedCaches.add('cache_overlook');
    const c0 = sim.landmarkHandles.cacheMeshes.get('cache_overlook');
    if (c0) c0.group.visible = false;

    sim.planner.setDestinationLandmark('helios_viaduct', sim.explorer.position);
    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(6.2, sim.explorer.position.y + 4.5, 130.8),
      new THREE.Vector3(14.5, 22.8, -22.0),
      58
    );
  } else if (shotParam === '2') {
    // Shot 2: Driving Nomad 4x4 Rover at 84 km/h ON Helios Span Viaduct deck above turquoise Cinnabar Gorge!
    sim.isDriving = true;
    sim.explorer.setVisible(false);

    sim.rover.snapToGround(18.6, 11.5, 2.95, true);
    sim.rover.speed = 23.4; // ~84 KM/H!
    sim.rover.isBoosting = true;
    sim.rover.fuel = 86;
    sim.rover.steerAngle = -0.24;
    sim.rover.chassisRoll = -0.12;
    sim.rover.chassisPitch = -0.045;
    sim.rover.chassisGroup.rotation.z = sim.rover.chassisRoll;
    sim.rover.chassisGroup.rotation.x = sim.rover.chassisPitch;
    for (const wp of sim.rover.wheelPivots) {
      if (wp.isFront) wp.pivot.rotation.y = sim.rover.steerAngle;
    }

    // Seed real golden tire dust clouds trailing behind rear tires across the bridge deck
    for (let i = 0; i < 10; i++) {
      emitRoverTireDustAndTrails(sim.rover, 2, false);
      for (const p of sim.rover.dustParticles) {
        p.mesh.position.x -= Math.sin(sim.rover.yaw) * 0.95;
        p.mesh.position.z -= Math.cos(sim.rover.yaw) * 0.95;
        p.mesh.position.y += 0.16;
      }
    }

    sim.taskManager.discoveredRegions.add('HELIOS SPAN & CINNABAR GORGE');
    sim.taskManager.completedSubsteps.add('drive_viaduct');
    sim.taskManager.collectedCaches.add('cache_overlook');
    sim.taskManager.collectedCaches.add('cache_cove');
    sim.planner.setDestinationLandmark('zenith_spire', sim.rover.position);

    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(14.6, sim.rover.position.y + 4.3, 24.2),
      new THREE.Vector3(38.0, sim.rover.position.y + 3.2, -88.0),
      61
    );
    sim.cameraCtrl.manualOrbitHoldTimer = 99;
  } else if (shotParam === '3') {
    // Shot 3: Interactive Cartographic World Map & Multi-Stop Route Planner [M] alongside 3D Viaduct & Peak vista!
    sim.isDriving = false;
    sim.explorer.setVisible(true);
    sim.explorer.snapToSurface(46.0, -114.0, true);
    sim.rover.snapToGround(50.5, -118.5, 2.35, true);

    sim.taskManager.calibratedRelays.add('helios_viaduct');
    setRelayVisualCalibrated(sim.landmarkHandles, 'helios_viaduct', true);
    sim.taskManager.currentStageIdx = 2;
    sim.taskManager.completedSubsteps.add('drive_viaduct');
    sim.taskManager.completedSubsteps.add('relay_helios');
    sim.taskManager.collectedCaches.add('cache_overlook');
    sim.taskManager.collectedCaches.add('cache_cove');

    sim.planner.activeLandmarkId = 'zenith_spire';
    sim.planner.waypoints = [
      { x: 126, z: -246, label: 'TRAILHEAD', useRoadSnap: true },
      { x: 205, z: -285, label: 'ZENITH SPIRE', useRoadSnap: true },
    ];
    sim.planner.rebuildRouteFrom(sim.explorer.position);
    sim.planner.isMapOpen = true;

    // Frame Helios Viaduct, Cinnabar Gorge & Mount Solis on the uncovered right side of the 1280x800 viewport!
    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(-48.0, 46.0, 48.0),
      new THREE.Vector3(145.0, 38.0, -165.0),
      56
    );
    sim.cameraCtrl.manualOrbitHoldTimer = 99;
  } else if (shotParam === '4') {
    // Shot 4: On-Foot Alpine Summit Discovery & Landmark Relay Task Completion looking back across the entire world!
    sim.isDriving = false;
    sim.explorer.setVisible(true);
    // Park Rover visibly down at Solis Upper Trailhead while Explorer stands on the elevated 111.5m Crown Summit Mesa!
    sim.rover.snapToGround(126.0, -246.0, 2.5, true);
    sim.explorer.snapToSurface(193.2, -271.2, true);
    sim.explorer.yaw = -2.48; // Facing Southwest across the glowing relay & grand archipelago vista!
    sim.explorer.syncTransform();

    for (const id of ['helios_viaduct', 'pharos_lighthouse', 'zenith_spire']) {
      sim.taskManager.calibratedRelays.add(id);
      setRelayVisualCalibrated(sim.landmarkHandles, id, true);
    }
    for (const s of ['drive_viaduct', 'relay_helios', 'reach_pharos', 'relay_pharos', 'reach_trailhead', 'climb_summit', 'relay_zenith']) {
      sim.taskManager.completedSubsteps.add(s);
    }
    for (const cid of ['cache_overlook', 'cache_cove', 'cache_gorge_rim', 'cache_trailhead']) {
      sim.taskManager.collectedCaches.add(cid);
    }
    sim.taskManager.currentStageIdx = 3;
    sim.taskManager.triggerDiscoveryToast(
      'ARCHIPELAGO SURVEY COMPLETE · 3/3 RELAYS',
      'ZENITH ASTRAL SPIRE CALIBRATED (112m)',
      'Horizon triangulation locked across Helios Viaduct, Pharos Beacon & Aurelia Sound',
      0,
      99
    );

    sim.planner.setDestinationLandmark('helios_viaduct', sim.explorer.position);

    // Summit Mesa cliff-rim camera framing Explorer + glowing Astrolabe Relay overlooking Trailhead Rover, Switchbacks, Helios Viaduct, Bay & Pharos Lighthouse!
    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(201.8, 118.2, -278.8),
      new THREE.Vector3(24.0, 18.0, -24.0),
      59
    );
    sim.cameraCtrl.manualOrbitHoldTimer = 99;
  }
}

export function stepOpenWorldSimulation(sim, dt) {
  sim.elapsedSec += dt;

  if (!sim.planner.isMapOpen && !sim.freezePresetMotion) {
    if (sim.isDriving) {
      updateVehiclePhysicsAndSuspension(sim.rover, sim.hud.input, true, dt);
      sim.explorer.position.copy(sim.rover.position);
    } else {
      updateFootLocomotionAndClimb(
        sim.explorer,
        sim.hud.input,
        sim.cameraCtrl.yaw,
        dt,
        sim.audio
      );
      updateVehiclePhysicsAndSuspension(sim.rover, sim.hud.input, false, dt);
    }
    updateHorizonFramingCamera(sim.cameraCtrl, sim, dt);
  } else if (sim.freezePresetMotion) {
    // Release preset camera freeze as soon as player presses any movement key!
    const inp = sim.hud.input;
    if (inp.forward || inp.backward || inp.left || inp.right || inp.jumpPressed) {
      sim.freezePresetMotion = false;
      sim.cameraCtrl.manualOrbitHoldTimer = 0;
    } else {
      animateExplorerStrideAndPack(sim.explorer, dt, 0, false);
    }
  }

  animateOceanWaves(sim.oceanMesh, sim.elapsedSec);
  animateLandmarkBeaconsAndSails(sim.landmarkHandles, sim.elapsedSec);

  const activePos = sim.isDriving ? sim.rover.position : sim.explorer.position;
  sim.routeRefreshTimer -= dt;
  if (sim.routeRefreshTimer <= 0) {
    sim.routeRefreshTimer = 0.45;
    sim.planner.rebuildRouteFrom(activePos);
  }

  updateWorldRouteChevrons(sim.planner, activePos, sim.elapsedSec);
  collectNearbySurveyCaches(sim.taskManager, activePos, sim.elapsedSec, sim.audio);
  sim.currentRegion = evaluateDiscoveryAndRelayTasks(sim.taskManager, activePos, sim.elapsedSec);
  updateEngineGravelAndWindAudio(sim.audio, sim);
  syncHudPanelsAndWorldLabels(sim.hud, sim);
  sim.hud.consumeFrameOneShots();

  // Keep directional shadow frustum centered around active player/rover for razor-sharp shadows
  sim.sunLight.position.set(activePos.x - 135, activePos.y + 175, activePos.z + 95);
  sim.sunLight.target.position.copy(activePos);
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
  // Crisp sunlit coastal clarity that keeps far horizon peaks & beacons bold at 256x160!
  scene.fog = new THREE.FogExp2(0xd2ecfa, 0.00028);

  scene.add(createSunlitSkyDome());

  const hemiLight = new THREE.HemisphereLight(0xdff4ff, 0x3b5c30, 0.68);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.38);
  sunLight.position.set(-160, 195, 110);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 420;
  const d = 115;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const terrainMesh = buildArchipelagoTerrainMesh(224);
  const oceanMesh = buildStylizedOceanAndFoam(150);
  const roadNetwork = buildRoadsTrailsAndViaduct(sampleTerrainHeight);
  const { root: landmarksRoot, animHandles: landmarkHandles } = buildHorizonLandmarksAndCaches();

  scene.add(terrainMesh, oceanMesh, roadNetwork, landmarksRoot);

  const explorer = new ExplorerOnFoot(scene);
  const rover = new NomadRoverVehicle(scene);
  const planner = new CartographicMapAndRoutePlanner(scene);
  const taskManager = new ExpeditionTaskManager(landmarkHandles);
  const cameraCtrl = new HorizonFramingCamera(window.innerWidth / window.innerHeight);
  const audio = new ProceduralOpenWorldAudio();

  const sim = {
    renderer,
    scene,
    sunLight,
    oceanMesh,
    landmarkHandles,
    explorer,
    rover,
    planner,
    taskManager,
    cameraCtrl,
    audio,
    hud: null,
    isDriving: false,
    elapsedSec: 0,
    routeRefreshTimer: 0,
    currentRegion: 'SUNCREST OVERLOOK',
    freezePresetMotion: false,
  };

  // Default opening state: Suncrest Bayview Turnout overlooking Crescent Bay, Helios Viaduct & 3 Landmarks
  explorer.snapToSurface(7.2, 121.6, true);
  explorer.yaw = 2.42;
  explorer.syncTransform();
  rover.snapToGround(12.2, 118.4, 2.74, true);
  planner.setDestinationLandmark('helios_viaduct', explorer.position);
  cameraCtrl.setImmediatePose(
    new THREE.Vector3(6.8, explorer.position.y + 4.35, 130.8),
    new THREE.Vector3(2.5, 22.8, -22.0),
    58
  );

  sim.hud = new InputAndHudController({
    audio,
    isMapOpen: () => sim.planner.isMapOpen,
    getPlanner: () => sim.planner,
    getActivePosition: () => (sim.isDriving ? sim.rover.position : sim.explorer.position),
    onCameraOrbit: (dYaw, dPitch) => {
      sim.freezePresetMotion = false;
      sim.cameraCtrl.applyOrbitDelta(dYaw, dPitch);
    },
    onInteractPressed: () => {
      sim.freezePresetMotion = false;
      const activePos = sim.isDriving ? sim.rover.position : sim.explorer.position;
      if (activateNearbyLandmarkRelay(sim.taskManager, activePos, sim.planner, sim.elapsedSec, sim.audio)) {
        return;
      }
      toggleFootAndVehicleTraversal(sim);
    },
    onToggleMap: () => {
      sim.planner.isMapOpen = !sim.planner.isMapOpen;
    },
    onClearCustomRoute: () => {
      const target = sim.taskManager.getCurrentStage().targetRelayId || 'helios_viaduct';
      const activePos = sim.isDriving ? sim.rover.position : sim.explorer.position;
      sim.planner.setDestinationLandmark(target, activePos);
    },
    onSelectLandmarkRoute: (landmarkId) => {
      const activePos = sim.isDriving ? sim.rover.position : sim.explorer.position;
      sim.planner.setDestinationLandmark(landmarkId, activePos);
    },
    onRecoverPressed: () => {
      sim.freezePresetMotion = false;
      if (sim.isDriving) {
        sim.rover.snapToGround(-42.1, 243.6, 2.55);
      } else {
        sim.explorer.snapToSurface(-47.4, 246.2);
      }
    },
  });

  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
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

  // Run one deterministic initial render step immediately so first painted frame is 100% populated
  stepOpenWorldSimulation(sim, 0.016);
  window.__solsticeSim = sim;
  requestAnimationFrame(frame);
}

bootSolsticeOpenWorld();
