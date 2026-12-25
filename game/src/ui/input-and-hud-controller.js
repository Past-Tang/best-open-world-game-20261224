// Keyboard & mouse controller for 4 traversal modes (Foot, 4x4 Rover, Sail-Skiff, Wingsail Glider),
// 5-Biome Cartographic Atlas [M], 8-Contract Gold Wax Stamp Ledger, and 3D horizon callouts.

import * as THREE from 'three';
import {
  LANDMARK_REGISTRY,
  getLandmarkWorldPosition,
} from '../world/horizon-landmarks.js';
import { classifySurfaceBiome } from '../world/terrain-and-biomes.js';
import {
  drawLiveMinimap,
  drawFullCartographicWorldMap,
  plotRouteWaypoint,
  screenClickToMapWorld,
} from '../navigation/world-map-and-route-planner.js';
import { EXPEDITION_CONTRACTS } from '../quests/expedition-tasks-and-discovery.js';
import { startAmbientSoundscapeOnGesture } from '../audio/procedural-webaudio-soundscape.js';

export class InputAndHudController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jumpHeld: false,
      jumpPressed: false,
    };
    this.isDraggingOrbit = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this.dom = {
      canvas: document.getElementById('world-canvas'),
      markersLayer: document.getElementById('world-markers-layer'),
      taskStagePill: document.getElementById('task-stage-pill'),
      discoveryCounter: document.getElementById('survey-discovery-counter'),
      taskTitle: document.getElementById('active-task-title'),
      taskDetail: document.getElementById('active-task-detail'),
      taskChecklist: document.getElementById('task-checklist'),
      routeDistance: document.getElementById('hud-route-distance'),
      routeElevation: document.getElementById('hud-route-elevation'),
      recommendedMode: document.getElementById('hud-recommended-mode'),
      compassCanvas: document.getElementById('compass-ribbon-canvas'),
      regionName: document.getElementById('current-region-name'),
      biomeBadge: document.getElementById('current-biome-badge'),
      minimapCanvas: document.getElementById('minimap-canvas'),
      openMapBtn: document.getElementById('open-map-btn'),
      toast: document.getElementById('landmark-discovery-toast'),
      toastKicker: document.getElementById('toast-kicker'),
      toastHeadline: document.getElementById('toast-headline'),
      toastSubline: document.getElementById('toast-subline'),
      modeSwitcher: document.getElementById('traversal-mode-switcher'),
      modeBadge: document.getElementById('traversal-mode-badge'),
      surfaceLabel: document.getElementById('surface-traction-label'),
      speedValue: document.getElementById('telemetry-speed-value'),
      speedUnit: document.getElementById('telemetry-speed-unit'),
      energyLabel: document.getElementById('primary-energy-label'),
      energyPct: document.getElementById('primary-energy-pct'),
      energyFill: document.getElementById('primary-energy-fill'),
      fuelPct: document.getElementById('rover-fuel-pct'),
      fuelFill: document.getElementById('rover-fuel-fill'),
      secondaryMetricLabel: document.getElementById('secondary-metric-label'),
      slopeDeg: document.getElementById('telemetry-slope-deg'),
      promptBox: document.getElementById('world-interaction-prompt'),
      promptKeycap: document.getElementById('interaction-keycap'),
      promptText: document.getElementById('interaction-prompt-text'),
      audioBtn: document.getElementById('audio-toggle-btn'),
      mapModal: document.getElementById('cartographic-map-modal'),
      worldMapCanvas: document.getElementById('world-map-canvas'),
      elevCanvas: document.getElementById('route-elevation-canvas'),
      routeSummary: document.getElementById('route-comparison-summary'),
      stampsGrid: document.getElementById('contract-stamps-grid'),
      landmarkButtons: document.getElementById('map-landmark-buttons'),
      closeMapBtn: document.getElementById('close-map-btn'),
      clearRouteBtn: document.getElementById('clear-route-btn'),
    };

    this.markerNodes = new Map();
    this.buildLandmarkQuickButtons();
    this.bindKeyboardAndMouseEvents();
  }

  buildLandmarkQuickButtons() {
    this.dom.landmarkButtons.innerHTML = '';
    // Show top 6 iconic destinations across all 5 biomes neatly in 2x3 grid
    const featured = LANDMARK_REGISTRY.slice(0, 6);
    for (const lm of featured) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'landmark-route-btn';
      btn.dataset.landmarkId = lm.id;
      btn.innerHTML = `<span>[${lm.keyNumber}] ${lm.shortName}</span><small>${lm.region}</small>`;
      btn.addEventListener('click', () => this.callbacks.onSelectLandmarkRoute(lm.id));
      this.dom.landmarkButtons.appendChild(btn);
    }
  }

  bindKeyboardAndMouseEvents() {
    const unlockAudio = () => {
      if (this.callbacks.audio) {
        startAmbientSoundscapeOnGesture(this.callbacks.audio);
        this.dom.audioBtn.textContent = this.callbacks.audio.muted ? 'AUDIO MUTED' : 'AUDIO ON';
      }
    };

    window.addEventListener('keydown', (e) => {
      unlockAudio();
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.input.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') this.input.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') this.input.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.input.sprint = true;
      if (code === 'Space') {
        if (!this.input.jumpHeld) this.input.jumpPressed = true;
        this.input.jumpHeld = true;
      }

      if (!e.repeat) {
        if (code === 'KeyE') this.callbacks.onInteractPressed();
        if (code === 'KeyF' && this.callbacks.onSurveyPulsePressed) {
          this.callbacks.onSurveyPulsePressed();
        }
        if (code === 'KeyG') this.callbacks.onGliderTogglePressed();
        if (code === 'KeyT' && this.callbacks.onToggleTimeOfDay) {
          this.callbacks.onToggleTimeOfDay();
        }
        if (code === 'KeyM' || (code === 'Escape' && this.callbacks.isMapOpen())) {
          this.callbacks.onToggleMap();
        }
        if (code === 'KeyR') this.callbacks.onRecoverPressed();
        if (code >= 'Digit1' && code <= 'Digit7') {
          const idx = Number(code.slice(-1)) - 1;
          if (LANDMARK_REGISTRY[idx]) {
            this.callbacks.onSelectLandmarkRoute(LANDMARK_REGISTRY[idx].id);
          }
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.input.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') this.input.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') this.input.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.input.sprint = false;
      if (code === 'Space') this.input.jumpHeld = false;
    });

    this.dom.canvas.addEventListener('mousedown', (e) => {
      unlockAudio();
      this.isDraggingOrbit = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });
    window.addEventListener('mouseup', () => {
      this.isDraggingOrbit = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === this.dom.canvas) {
        this.callbacks.onCameraOrbit(-e.movementX * 0.0032, e.movementY * 0.0024);
        return;
      }
      if (!this.isDraggingOrbit || this.callbacks.isMapOpen()) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.callbacks.onCameraOrbit(-dx * 0.0045, dy * 0.0034);
    });

    this.dom.openMapBtn.addEventListener('click', () => {
      unlockAudio();
      this.callbacks.onToggleMap();
    });
    this.dom.closeMapBtn.addEventListener('click', () => this.callbacks.onToggleMap());
    this.dom.clearRouteBtn.addEventListener('click', () => this.callbacks.onClearCustomRoute());
    this.dom.audioBtn.addEventListener('click', () => {
      unlockAudio();
      const active = this.callbacks.audio.toggleMute();
      this.dom.audioBtn.textContent = active ? 'AUDIO ON' : 'AUDIO MUTED';
    });

    this.dom.worldMapCanvas.addEventListener('click', (e) => {
      unlockAudio();
      const worldPt = screenClickToMapWorld(this.dom.worldMapCanvas, e.clientX, e.clientY);
      plotRouteWaypoint(
        this.callbacks.getPlanner(),
        worldPt.x,
        worldPt.z,
        e.shiftKey,
        this.callbacks.getActivePosition()
      );
    });
  }

  consumeFrameOneShots() {
    this.input.jumpPressed = false;
  }
}

function drawCompassRibbon(canvas, cameraYaw, activePos) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const heading = -cameraYaw;
  const fovSpan = 1.65;
  const angleDiff = (a, b) => {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  ctx.fillStyle = 'rgba(8, 19, 32, 0.72)';
  ctx.fillRect(0, 0, w, h);

  const cardinals = [
    { label: 'N', ang: 0, gold: true },
    { label: 'NE', ang: Math.PI * 0.25, gold: false },
    { label: 'E', ang: Math.PI * 0.5, gold: false },
    { label: 'SE', ang: Math.PI * 0.75, gold: false },
    { label: 'S', ang: Math.PI, gold: false },
    { label: 'SW', ang: -Math.PI * 0.75, gold: false },
    { label: 'W', ang: -Math.PI * 0.5, gold: false },
    { label: 'NW', ang: -Math.PI * 0.25, gold: false },
  ];

  ctx.textAlign = 'center';
  for (const c of cardinals) {
    const diff = angleDiff(c.ang, heading);
    const x = w * 0.5 + (diff / fovSpan) * w;
    if (x < 22 || x > w - 22) continue;
    ctx.fillStyle = c.gold ? '#ffbe4f' : '#bfd2e2';
    ctx.font = c.gold ? 'bold 12px sans-serif' : 'bold 10.5px sans-serif';
    ctx.fillText(c.label, x, 16);
    ctx.fillRect(x - 1, 21, 2, 6);
  }

  for (const lm of LANDMARK_REGISTRY) {
    if (!lm.isPrimaryRelay) continue;
    const brg = Math.atan2(lm.x - activePos.x, -(lm.z - activePos.z));
    const diff = angleDiff(brg, heading);
    const x = Math.max(20, Math.min(w - 20, w * 0.5 + (diff / fovSpan) * w));
    ctx.fillStyle = '#47efe2';
    ctx.beginPath();
    ctx.arc(x, 29, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(w * 0.5 - 1, 0, 2, 7);
}

function updateScreenSpaceWorldMarkers(hud, camera, activePos, planner, taskManager) {
  if (planner.isMapOpen) {
    hud.dom.markersLayer.style.display = 'none';
    return;
  }
  hud.dom.markersLayer.style.display = 'block';

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const items = [];

  for (const lm of LANDMARK_REGISTRY) {
    if (!lm.showHorizonTag) continue;
    const wp = getLandmarkWorldPosition(lm);
    items.push({
      key: lm.id,
      label: lm.shortName,
      x: wp.x,
      y: wp.y + lm.markerHeight,
      z: wp.z,
      isWaypoint: planner.activeLandmarkId === lm.id,
      isCompleted: taskManager.calibratedRelays.has(lm.id),
    });
  }

  if (!planner.activeLandmarkId && planner.routeSamples.length > 1) {
    const dest = planner.routeSamples[planner.routeSamples.length - 1];
    items.push({
      key: 'custom_wp',
      label: 'PLOTTED WAYPOINT',
      x: dest.x,
      y: dest.y + 12,
      z: dest.z,
      isWaypoint: true,
      isCompleted: false,
    });
  }

  const activeKeys = new Set();
  const proj = new THREE.Vector3();

  for (const item of items) {
    activeKeys.add(item.key);
    proj.set(item.x, item.y, item.z).project(camera);

    let el = hud.markerNodes.get(item.key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'landmark-screen-marker';
      hud.dom.markersLayer.appendChild(el);
      hud.markerNodes.set(item.key, el);
    }

    if (proj.z > 1 || proj.z < -1) {
      el.style.display = 'none';
      continue;
    }

    const sx = (proj.x * 0.5 + 0.5) * vw;
    const sy = (-proj.y * 0.5 + 0.5) * vh;

    const inTopLeftHud = sx < 358 && sy < 302;
    const inTopRightHud = sx > vw - 248 && sy < 312;
    const inBottomHud = sy > vh - 146;
    if (sx < 44 || sx > vw - 44 || sy < 54 || inTopLeftHud || inTopRightHud || inBottomHud) {
      el.style.display = 'none';
      continue;
    }

    // Clamp pill center X so wide callout badges never clip under top-left Contract card or top-right Minimap!
    const minSafeX = sy < 316 ? 446 : 92;
    const maxSafeX = sy < 324 ? vw - 338 : vw - 92;
    const clampedSx = Math.max(minSafeX, Math.min(maxSafeX, sx));

    const dist = Math.round(Math.hypot(item.x - activePos.x, item.z - activePos.z));
    const cls = item.isCompleted
      ? 'marker-badge is-completed'
      : item.isWaypoint
        ? 'marker-badge is-waypoint'
        : 'marker-badge';
    const prefix = item.isCompleted ? '✓ ' : item.isWaypoint ? '◆ ' : '▲ ';
    el.style.display = 'flex';
    el.style.left = `${clampedSx.toFixed(1)}px`;
    el.style.top = `${sy.toFixed(1)}px`;
    el.innerHTML = `<div class="${cls}"><span>${prefix}${item.label}</span><span class="marker-dist">${dist}m</span></div><div class="marker-stem"></div>`;
  }

  for (const [k, node] of hud.markerNodes) {
    if (!activeKeys.has(k)) node.style.display = 'none';
  }
}

export function syncHudPanelsAndWorldLabels(hud, sim) {
  const {
    traversalMode,
    explorer,
    rover,
    skiff,
    glider,
    planner,
    taskManager,
    cameraCtrl,
    currentRegion,
    elapsedSec,
  } = sim;

  const activePos =
    traversalMode === 'rover'
      ? rover.position
      : traversalMode === 'skiff'
        ? skiff.position
        : traversalMode === 'glider'
          ? glider.position
          : explorer.position;
  const activeYaw =
    (traversalMode === 'rover'
      ? rover.yaw
      : traversalMode === 'skiff'
        ? skiff.yaw
        : traversalMode === 'glider'
          ? glider.yaw
          : explorer.yaw) + Math.PI;

  // 1. Contract & Gold Wax Stamp Panel
  const stage = taskManager.getCurrentStage();
  const roman = ['I', 'II', 'III', 'IV'];
  hud.dom.taskStagePill.textContent =
    taskManager.calibratedRelays.size >= 4
      ? 'ALL 4 RELAYS ONLINE'
      : `CONTRACT ${roman[stage.stageIndex - 1] || 'I'} / IV`;
  hud.dom.discoveryCounter.textContent = `RELAYS ${taskManager.calibratedRelays.size}/4 · STAMPS ${taskManager.earnedStamps.size}/8 · SHARDS ${taskManager.collectedShards.size}/24`;
  hud.dom.taskTitle.textContent = stage.title;
  hud.dom.taskDetail.textContent = stage.detail;
  hud.dom.taskChecklist.innerHTML = stage.steps
    .map((s) => {
      const done = taskManager.completedSubsteps.has(s.id);
      return `<div class="task-step-item ${done ? 'done' : ''}"><span class="step-dot"></span><span>${s.label}</span></div>`;
    })
    .join('');

  const metrics = planner.routeMetrics;
  hud.dom.routeDistance.textContent = `${metrics.totalDistance} m`;
  const sign = metrics.elevationDelta >= 0 ? '+' : '';
  hud.dom.routeElevation.textContent = `${sign}${metrics.elevationDelta} m`;
  hud.dom.recommendedMode.textContent = metrics.recommendedMode;

  // 2. Compass & 5-Biome Region Badge
  drawCompassRibbon(hud.dom.compassCanvas, cameraCtrl.yaw, activePos);
  hud.dom.regionName.textContent = currentRegion;
  const activeSlope = traversalMode === 'rover' ? rover.currentSlopeDeg : explorer.currentSlopeDeg;
  const biome = classifySurfaceBiome(activePos.x, activePos.z, activePos.y, activeSlope);
  const todTag = sim.duskBlend > 0.52 ? 'LANTERN DUSK' : sim.duskBlend > 0.25 ? 'AMBER SUNSET' : 'GOLDEN HOUR';
  hud.dom.biomeBadge.textContent = `${biome.label} · ${Math.max(0, Math.round(activePos.y))}m · ${todTag}`;

  // 3. 4-Mode Switcher Pills & Mode-Specific Telemetry
  for (const chip of hud.dom.modeSwitcher.children) {
    chip.classList.toggle('active', chip.dataset.mode === traversalMode);
  }

  if (traversalMode === 'rover') {
    hud.dom.modeBadge.textContent = rover.isBoosting ? 'NOMAD 4X4 · TURBO' : 'NOMAD 4X4 ROVER';
    hud.dom.modeBadge.className = 'mode-badge mode-rover';
    hud.dom.speedValue.textContent = String(Math.round(Math.abs(rover.speed) * 3.6));
    hud.dom.speedUnit.textContent = 'KM/H';
    hud.dom.surfaceLabel.textContent = rover.currentSurface.surfaceLabel;
    hud.dom.energyLabel.textContent = 'TIRE TRACTION';
    const gripPct = Math.round(rover.currentSurface.traction * 100);
    hud.dom.energyPct.textContent = `${gripPct}%`;
    hud.dom.energyFill.style.width = `${gripPct}%`;
    hud.dom.secondaryMetricLabel.textContent = 'SLOPE';
    hud.dom.slopeDeg.textContent = `${rover.currentSlopeDeg}°`;
  } else if (traversalMode === 'skiff') {
    hud.dom.modeBadge.textContent = skiff.isBoosting ? 'SAIL-SKIFF · GUST BOOST' : 'CRESCENT SAIL-SKIFF';
    hud.dom.modeBadge.className = 'mode-badge mode-skiff';
    hud.dom.speedValue.textContent = String(skiff.getKnots());
    hud.dom.speedUnit.textContent = 'KTS';
    hud.dom.surfaceLabel.textContent = 'TURQUOISE STRAIT · LATEEN REACH';
    hud.dom.energyLabel.textContent = 'WIND FILL';
    const windPct = Math.min(100, Math.round(skiff.windEfficiency * 86));
    hud.dom.energyPct.textContent = `${windPct}%`;
    hud.dom.energyFill.style.width = `${windPct}%`;
    hud.dom.secondaryMetricLabel.textContent = 'HEEL';
    hud.dom.slopeDeg.textContent = `${Math.round(Math.abs((skiff.heelAngle * 180) / Math.PI))}°`;
  } else if (traversalMode === 'glider') {
    hud.dom.modeBadge.textContent = glider.inThermal ? 'WINGSAIL · THERMAL LIFT' : 'SOLIS WINGSAIL GLIDER';
    hud.dom.modeBadge.className = 'mode-badge mode-glider';
    hud.dom.speedValue.textContent = String(Math.round(glider.airspeed * 3.6));
    hud.dom.speedUnit.textContent = 'KM/H';
    hud.dom.surfaceLabel.textContent = glider.inThermal
      ? 'GOLDEN UPDRAFT · CLIMBING'
      : 'AERIAL GLIDE · BANK A/D';
    hud.dom.energyLabel.textContent = 'GLIDE LIFT';
    const liftPct = glider.inThermal ? 100 : 76;
    hud.dom.energyPct.textContent = glider.verticalSpeed >= 0
      ? `+${glider.verticalSpeed.toFixed(1)} m/s`
      : `${glider.verticalSpeed.toFixed(1)} m/s`;
    hud.dom.energyFill.style.width = `${liftPct}%`;
    hud.dom.secondaryMetricLabel.textContent = 'ALT';
    hud.dom.slopeDeg.textContent = `${Math.round(glider.position.y)}m`;
  } else {
    hud.dom.modeBadge.textContent = 'ON FOOT · EXPLORER';
    hud.dom.modeBadge.className = 'mode-badge mode-foot';
    hud.dom.speedValue.textContent = String(
      Math.round(Math.hypot(explorer.velocity.x, explorer.velocity.z) * 3.6)
    );
    hud.dom.speedUnit.textContent = 'KM/H';
    hud.dom.surfaceLabel.textContent = explorer.currentSurface.surfaceLabel;
    hud.dom.energyLabel.textContent = 'STAMINA & CLIMB';
    const stam = Math.round(explorer.stamina);
    hud.dom.energyPct.textContent = `${stam}%`;
    hud.dom.energyFill.style.width = `${stam}%`;
    hud.dom.secondaryMetricLabel.textContent = 'SLOPE';
    hud.dom.slopeDeg.textContent = `${explorer.currentSlopeDeg}°`;
  }

  const fuelPct = Math.round(rover.fuel);
  hud.dom.fuelPct.textContent = `${fuelPct}%`;
  hud.dom.fuelFill.style.width = `${fuelPct}%`;

  // 4. Contextual Prompt ([E] Relay / Rover / Skiff or [G] Wingsail Glider off cliff ramps!)
  const nearRelay = taskManager.findNearbyRelay(activePos);
  const roverDist = explorer.position.distanceTo(rover.position);
  const skiffDist = explorer.position.distanceTo(skiff.position);
  const nearSkyRamp =
    Math.hypot(activePos.x - 189, activePos.z + 266) < 16 ||
    Math.hypot(activePos.x - 48, activePos.z - 58) < 14;
  let nearActiveWarden = null;
  if (sim.pulseSystem) {
    for (const s of sim.pulseSystem.sentinels) {
      if (s.stunTimer <= 0) {
        const wd = Math.hypot(activePos.x - s.position.x, activePos.z - s.position.z);
        if (wd < 28) nearActiveWarden = { name: s.def.name, dist: wd };
      }
    }
  }

  if (planner.isMapOpen) {
    hud.dom.promptBox.classList.add('hidden');
  } else if (nearRelay) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptKeycap.textContent = 'E';
    hud.dom.promptText.textContent = `Calibrate ${nearRelay.landmark.name} (${nearRelay.distance.toFixed(1)} m)`;
  } else if (nearActiveWarden) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptKeycap.textContent = 'F';
    hud.dom.promptText.textContent = `Survey Pulse to Stun ${nearActiveWarden.name} (${nearActiveWarden.dist.toFixed(0)} m)`;
  } else if (traversalMode === 'foot' && roverDist <= 6.8) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptKeycap.textContent = 'E';
    hud.dom.promptText.textContent = `Enter Nomad 4x4 Rover (${roverDist.toFixed(1)} m)`;
  } else if (traversalMode === 'foot' && skiffDist <= 10.5) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptKeycap.textContent = 'E';
    hud.dom.promptText.textContent = `Helm Crescent Sail-Skiff (${skiffDist.toFixed(1)} m)`;
  } else if (traversalMode === 'foot' && nearSkyRamp) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptKeycap.textContent = 'G';
    hud.dom.promptText.textContent = 'Launch Solis Wingsail Glider from Sky-Ramp';
  } else {
    hud.dom.promptBox.classList.add('hidden');
  }

  // 5. Toast Banner
  if (elapsedSec < taskManager.toastState.visibleUntil && !planner.isMapOpen) {
    hud.dom.toast.classList.remove('hidden');
    hud.dom.toastKicker.textContent = taskManager.toastState.kicker;
    hud.dom.toastHeadline.textContent = taskManager.toastState.headline;
    hud.dom.toastSubline.textContent = taskManager.toastState.subline;
  } else {
    hud.dom.toast.classList.add('hidden');
  }

  // 6. Top-Right Minimap (shows Highways, Sea Lanes, Thermal Rings, Rover & Skiff!)
  drawLiveMinimap(
    planner,
    hud.dom.minimapCanvas,
    activePos,
    activeYaw,
    cameraCtrl.yaw,
    rover.position,
    skiff.position,
    taskManager
  );

  // 7. Interactive [M] 5-Biome Atlas & 8-Contract Gold Wax Stamp Ledger
  document.body.classList.toggle('map-modal-open', planner.isMapOpen);
  if (planner.isMapOpen) {
    hud.dom.mapModal.classList.remove('hidden');
    drawFullCartographicWorldMap(
      planner,
      hud.dom.worldMapCanvas,
      hud.dom.elevCanvas,
      activePos,
      activeYaw,
      rover.position,
      skiff.position,
      traversalMode,
      taskManager
    );
    hud.dom.routeSummary.innerHTML = `
      <div class="summary-box"><span>PLOTTED ROUTE</span><strong>${metrics.totalDistance} m (${planner.waypoints.length} stop${planner.waypoints.length === 1 ? '' : 's'})</strong></div>
      <div class="summary-box ${metrics.maxSlopeDeg > 28 ? 'warn' : ''}"><span>BEST TRAVERSAL</span><strong>${metrics.recommendedMode}</strong></div>
      <div class="summary-box"><span>ELEVATION DELTA</span><strong>${sign}${metrics.elevationDelta} m</strong></div>
      <div class="summary-box"><span>WORLD PROGRESS</span><strong>${taskManager.calibratedRelays.size}/4 Relays · ${taskManager.earnedStamps.size}/8 Stamps · ${taskManager.collectedShards.size}/24 Shards</strong></div>
    `;
    hud.dom.stampsGrid.innerHTML = EXPEDITION_CONTRACTS.map((c) => {
      const earned = taskManager.earnedStamps.has(c.id);
      return `<div class="wax-stamp-card ${earned ? 'stamped' : ''}">
        <span class="wax-seal">${earned ? '★' : c.code}</span>
        <div><strong>${c.name}</strong><br/><span>${c.effect}</span></div>
      </div>`;
    }).join('');
    for (const btn of hud.dom.landmarkButtons.children) {
      btn.classList.toggle('active', btn.dataset.landmarkId === planner.activeLandmarkId);
    }
  } else {
    hud.dom.mapModal.classList.add('hidden');
  }

  // 8. 3D Horizon Landmark Screen Callouts
  updateScreenSpaceWorldMarkers(hud, cameraCtrl.camera, activePos, planner, taskManager);
}
