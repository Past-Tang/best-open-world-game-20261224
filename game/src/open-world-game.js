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
    // Warm apricot-gold underside shading
    ctx.fillStyle = 'rgba(255, 196, 128, 0.46)';
    for (const [ox, oy, sx, sy] of puffs) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * rx, cy + oy * ry + 7, rx * sx, ry * sy * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp sunlit ivory cloud tops
    ctx.fillStyle = 'rgba(255, 250, 238, 0.74)';
    for (const [ox, oy, sx, sy] of puffs) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * rx, cy + oy * ry, rx * sx, ry * sy * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const clusters = [
    [110, 138, 62, 22],
    [295, 108, 78, 26],
    [485, 146, 68, 21],
    [680, 114, 84, 28],
    [885, 134, 72, 24],
  ];
  for (const [x, y, rx, ry] of clusters) drawCloudCluster(x, y, rx, ry);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunlitSkyDome() {
  const skyGeo = new THREE.SphereGeometry(1450, 36, 28);
  const pos = skyGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sunDir = new THREE.Vector3(-330, 185, -820).normalize();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const yNorm = Math.max(-0.1, Math.min(1, vy / 1450));
    const vDir = new THREE.Vector3(vx, vy, vz).normalize();
    const sunAlign = Math.max(0, vDir.dot(sunDir));

    // Golden-hour palette: warm apricot-gold horizon -> turquoise-azure mid-sky -> deep cerulean zenith!
    let r;
    let g;
    let b;
    if (yNorm < 0.085) {
      const t = Math.max(0, (yNorm + 0.02) / 0.105);
      r = 0.99 * (1 - t) + 0.48 * t;
      g = 0.75 * (1 - t) + 0.72 * t;
      b = 0.44 * (1 - t) + 0.92 * t;
    } else if (yNorm < 0.26) {
      const t = (yNorm - 0.085) / 0.175;
      r = 0.48 * (1 - t) + 0.14 * t;
      g = 0.72 * (1 - t) + 0.48 * t;
      b = 0.92 * (1 - t) + 0.86 * t;
    } else {
      const t = Math.min(1, (yNorm - 0.26) / 0.55);
      r = 0.14 * (1 - t) + 0.06 * t;
      g = 0.48 * (1 - t) + 0.24 * t;
      b = 0.86 * (1 - t) + 0.58 * t;
    }

    // Warm golden solar scatter glow around the Northwest golden-hour sun
    const glow = Math.pow(sunAlign, 7) * 0.42;
    colors[i * 3] = Math.min(1, r + glow * 1.1);
    colors[i * 3 + 1] = Math.min(1, g + glow * 0.78);
    colors[i * 3 + 2] = Math.min(1, b + glow * 0.25);
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const dome = new THREE.Mesh(skyGeo, skyMat);
  dome.name = 'SunlitSkyDome';

  // Stylized Golden-Hour Cloud Ribbon Cylinder ringing the horizon skyline
  const cloudCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(1280, 1280, 340, 40, 1, true),
    new THREE.MeshBasicMaterial({
      map: createCloudBandTexture(),
      transparent: true,
      opacity: 0.88,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  cloudCyl.position.y = 205;
  dome.add(cloudCyl);

  // Visible Glowing Golden-Hour Sun Disc & Soft Corona Halo in the Northwest sky
  const sunPos = new THREE.Vector3(-330, 185, -820);
  const coronaCanvas = document.createElement('canvas');
  coronaCanvas.width = 128;
  coronaCanvas.height = 128;
  const cctx = coronaCanvas.getContext('2d');
  const grad = cctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
  grad.addColorStop(0.28, 'rgba(255, 214, 128, 0.65)');
  grad.addColorStop(1, 'rgba(255, 180, 88, 0)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 128);

  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(coronaCanvas),
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.position.copy(sunPos);
  sunHalo.lookAt(0, 0, 0);
  dome.add(sunHalo);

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
    // Park Rover visibly down at Solis Upper Trailhead while Explorer stands clearly beside the Astrolabe on the stone Summit Terrace!
    sim.rover.snapToGround(126.0, -246.0, 2.5, true);
    sim.explorer.snapToSurface(199.4, -269.2, true);
    sim.explorer.position.y += 0.78; // Stand atop the stone-and-brass summit terrace slab
    sim.explorer.yaw = -2.35;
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
      'Horizon triangulation beams locked across Helios Viaduct & Pharos Beacon',
      0,
      99
    );

    sim.planner.setDestinationLandmark('helios_viaduct', sim.explorer.position);

    // Elevated Summit Terrace camera angled down so stone parapet, Explorer & sleek triangulation beams frame the crystal-clear valley, Rover, Viaduct & Bay!
    sim.cameraCtrl.setImmediatePose(
      new THREE.Vector3(203.2, 123.4, -279.6),
      new THREE.Vector3(32.0, 11.0, -16.0),
      58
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

  // Center directional golden-hour shadow frustum on the camera's near/mid vista for crisp real shadows!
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
  // Warm golden-hour atmospheric distance mist that keeps far peaks & lighthouse richly legible!
  scene.fog = new THREE.FogExp2(0xebd8bc, 0.00024);

  scene.add(createSunlitSkyDome());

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
