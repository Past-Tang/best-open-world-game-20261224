// Keyboard & mouse input manager, interactive cartographic map bindings,
// compass bearing ribbon renderer, and 3D world-to-screen landmark callout synchronizer.

import * as THREE from 'three';
import {
  LANDMARK_REGISTRY,
  SURVEY_CACHE_SITES,
  getLandmarkWorldPosition,
} from '../world/horizon-landmarks.js';
import { classifySurfaceBiome } from '../world/terrain-and-biomes.js';
import {
  drawLiveMinimap,
  drawFullCartographicWorldMap,
  plotRouteWaypoint,
  screenClickToMapWorld,
} from '../navigation/world-map-and-route-planner.js';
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
      modeBadge: document.getElementById('traversal-mode-badge'),
      surfaceLabel: document.getElementById('surface-traction-label'),
      speedValue: document.getElementById('telemetry-speed-value'),
      speedUnit: document.getElementById('telemetry-speed-unit'),
      energyLabel: document.getElementById('primary-energy-label'),
      energyPct: document.getElementById('primary-energy-pct'),
      energyFill: document.getElementById('primary-energy-fill'),
      fuelPct: document.getElementById('rover-fuel-pct'),
      fuelFill: document.getElementById('rover-fuel-fill'),
      slopeDeg: document.getElementById('telemetry-slope-deg'),
      promptBox: document.getElementById('world-interaction-prompt'),
      promptText: document.getElementById('interaction-prompt-text'),
      audioBtn: document.getElementById('audio-toggle-btn'),
      mapModal: document.getElementById('cartographic-map-modal'),
      worldMapCanvas: document.getElementById('world-map-canvas'),
      elevCanvas: document.getElementById('route-elevation-canvas'),
      routeSummary: document.getElementById('route-comparison-summary'),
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
    for (const lm of LANDMARK_REGISTRY) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'landmark-route-btn';
      btn.dataset.landmarkId = lm.id;
      btn.innerHTML = `<span>[${lm.keyNumber}] ${lm.name}</span><small>${lm.region}</small>`;
      btn.addEventListener('click', () => {
        this.callbacks.onSelectLandmarkRoute(lm.id);
      });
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
        if (code === 'KeyM' || (code === 'Escape' && this.callbacks.isMapOpen())) {
          this.callbacks.onToggleMap();
        }
        if (code === 'KeyR') this.callbacks.onRecoverPressed();
        if (code >= 'Digit1' && code <= 'Digit5') {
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

    // Mouse drag or pointer-lock camera orbit on the 3D world canvas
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

    // Click anywhere on the interactive Cartographic World Map to plot single or multi-stop routes!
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

  // Camera forward heading azimuth: 0 = North (-Z), +PI/2 = East (+X)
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
    if (Math.abs(diff) > fovSpan * 0.55) continue;
    const x = w * 0.5 + (diff / fovSpan) * w;
    ctx.fillStyle = c.gold ? '#ffbe4f' : '#bfd2e2';
    ctx.font = c.gold ? 'bold 12px sans-serif' : 'bold 10.5px sans-serif';
    ctx.fillText(c.label, x, 16);
    ctx.fillRect(x - 1, 21, 2, 6);
  }

  // Landmark bearing pips along compass bottom rail
  for (const lm of LANDMARK_REGISTRY) {
    if (!lm.isPrimaryRelay) continue;
    const brg = Math.atan2(lm.x - activePos.x, -(lm.z - activePos.z));
    const diff = angleDiff(brg, heading);
    const clamped = Math.max(-0.48, Math.min(0.48, diff / fovSpan));
    const x = w * 0.5 + clamped * w;
    ctx.fillStyle = '#47efe2';
    ctx.beginPath();
    ctx.arc(x, 29, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center heading tick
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
    if (!lm.isPrimaryRelay) continue;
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

    // Avoid overlapping top-left task card, top-right minimap, or bottom telemetry panels!
    const inTopLeftHud = sx < 365 && sy < 292;
    const inTopRightHud = sx > vw - 275 && sy < 304;
    const inBottomHud = sy > vh - 128;
    if (sx < 40 || sx > vw - 40 || sy < 48 || inTopLeftHud || inTopRightHud || inBottomHud) {
      el.style.display = 'none';
      continue;
    }

    const dist = Math.round(Math.hypot(item.x - activePos.x, item.z - activePos.z));
    const cls = item.isCompleted
      ? 'marker-badge is-completed'
      : item.isWaypoint
        ? 'marker-badge is-waypoint'
        : 'marker-badge';
    const prefix = item.isCompleted ? '✓ ' : item.isWaypoint ? '◆ ' : '▲ ';
    el.style.display = 'flex';
    el.style.left = `${sx.toFixed(1)}px`;
    el.style.top = `${sy.toFixed(1)}px`;
    el.innerHTML = `<div class="${cls}"><span>${prefix}${item.label}</span><span class="marker-dist">${dist}m</span></div><div class="marker-stem"></div>`;
  }

  for (const [k, node] of hud.markerNodes) {
    if (!activeKeys.has(k)) node.style.display = 'none';
  }
}

/**
 * Synchronizes all expedition HUD cards, minimap, world map folio, interaction prompts, and discovery toasts.
 */
export function syncHudPanelsAndWorldLabels(hud, sim) {
  const {
    isDriving,
    explorer,
    rover,
    planner,
    taskManager,
    cameraCtrl,
    currentRegion,
    elapsedSec,
  } = sim;

  const activePos = isDriving ? rover.position : explorer.position;
  const activeYaw = isDriving ? rover.yaw + Math.PI : explorer.yaw + Math.PI;
  const activeSurf = isDriving ? rover.currentSurface : explorer.currentSurface;
  const activeSlope = isDriving ? rover.currentSlopeDeg : explorer.currentSlopeDeg;

  // 1. Expedition Task Panel
  const stage = taskManager.getCurrentStage();
  hud.dom.taskStagePill.textContent =
    taskManager.calibratedRelays.size >= 3
      ? 'EXPEDITION COMPLETE · 3 / 3'
      : `EXPEDITION TASK ${stage.stageIndex} / 3`;
  hud.dom.discoveryCounter.textContent = `RELAYS ${taskManager.calibratedRelays.size}/3 · CACHES ${taskManager.collectedCaches.size}/${SURVEY_CACHE_SITES.length}`;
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

  // 2. Compass & Current Region / Altitude
  drawCompassRibbon(hud.dom.compassCanvas, cameraCtrl.yaw, activePos);
  hud.dom.regionName.textContent = currentRegion;
  const biome = classifySurfaceBiome(activePos.x, activePos.z, activePos.y, activeSlope);
  hud.dom.biomeBadge.textContent = `${biome.label} · ${Math.max(0, Math.round(activePos.y))}m ASL`;

  // 3. Traversal Telemetry Panel
  if (isDriving) {
    hud.dom.modeBadge.textContent = rover.isBoosting ? 'NOMAD 4X4 · TURBO BOOST' : 'NOMAD 4X4 ROVER';
    hud.dom.modeBadge.className = 'mode-badge mode-rover';
    const kmh = Math.round(Math.abs(rover.speed) * 3.6);
    hud.dom.speedValue.textContent = String(kmh);
    hud.dom.speedUnit.textContent = 'KM/H';
    hud.dom.energyLabel.textContent = 'SUSPENSION GRIP';
    const gripPct = Math.round(activeSurf.traction * 100);
    hud.dom.energyPct.textContent = `${gripPct}%`;
    hud.dom.energyFill.style.width = `${gripPct}%`;
  } else {
    hud.dom.modeBadge.textContent = 'ON FOOT · EXPLORER';
    hud.dom.modeBadge.className = 'mode-badge mode-foot';
    const kmh = Math.round(Math.hypot(explorer.velocity.x, explorer.velocity.z) * 3.6);
    hud.dom.speedValue.textContent = String(kmh);
    hud.dom.speedUnit.textContent = 'KM/H';
    hud.dom.energyLabel.textContent = 'STAMINA & CLIMB';
    const stam = Math.round(explorer.stamina);
    hud.dom.energyPct.textContent = `${stam}%`;
    hud.dom.energyFill.style.width = `${stam}%`;
  }

  hud.dom.surfaceLabel.textContent = activeSurf.surfaceLabel;
  const fuelPct = Math.round(rover.fuel);
  hud.dom.fuelPct.textContent = `${fuelPct}%`;
  hud.dom.fuelFill.style.width = `${fuelPct}%`;
  hud.dom.slopeDeg.textContent = `${activeSlope}°`;

  // 4. Contextual [E] Interaction Prompt (Relay Calibration vs Seamless Enter/Exit Rover)
  const nearRelay = taskManager.findNearbyRelay(activePos);
  const roverDist = explorer.position.distanceTo(rover.position);

  if (planner.isMapOpen) {
    hud.dom.promptBox.classList.add('hidden');
  } else if (nearRelay) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptText.textContent = `Calibrate ${nearRelay.landmark.name} (${nearRelay.distance.toFixed(1)} m)`;
  } else if (!isDriving && roverDist <= 6.8) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptText.textContent = `Enter Nomad 4x4 Rover (${roverDist.toFixed(1)} m)`;
  } else if (isDriving && Math.abs(rover.speed) < 3.5 && activePos.y > 50) {
    hud.dom.promptBox.classList.remove('hidden');
    hud.dom.promptText.textContent = 'Exit Rover on Foot for Steep Summit Trail';
  } else {
    hud.dom.promptBox.classList.add('hidden');
  }

  // 5. Discovery & Relay Toast
  if (elapsedSec < taskManager.toastState.visibleUntil && !planner.isMapOpen) {
    hud.dom.toast.classList.remove('hidden');
    hud.dom.toastKicker.textContent = taskManager.toastState.kicker;
    hud.dom.toastHeadline.textContent = taskManager.toastState.headline;
    hud.dom.toastSubline.textContent = taskManager.toastState.subline;
  } else {
    hud.dom.toast.classList.add('hidden');
  }

  // 6. Top-Right Minimap
  drawLiveMinimap(
    planner,
    hud.dom.minimapCanvas,
    activePos,
    activeYaw,
    cameraCtrl.yaw,
    rover.position,
    taskManager
  );

  // 7. Interactive [M] World Map & Route Planner Modal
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
      isDriving,
      taskManager
    );
    hud.dom.routeSummary.innerHTML = `
      <div class="summary-box"><span>TOTAL ROUTE</span><strong>${metrics.totalDistance} m (${planner.waypoints.length} stop${planner.waypoints.length === 1 ? '' : 's'})</strong></div>
      <div class="summary-box ${metrics.maxSlopeDeg > 28 ? 'warn' : ''}"><span>PEAK INCLINE</span><strong>${metrics.maxSlopeDeg}° (${metrics.recommendedMode})</strong></div>
      <div class="summary-box"><span>ELEVATION GAIN</span><strong>${sign}${metrics.elevationDelta} m</strong></div>
      <div class="summary-box"><span>SURVEY PROGRESS</span><strong>${taskManager.calibratedRelays.size}/3 Relays · ${taskManager.collectedCaches.size}/6 Caches</strong></div>
    `;
    for (const btn of hud.dom.landmarkButtons.children) {
      btn.classList.toggle('active', btn.dataset.landmarkId === planner.activeLandmarkId);
    }
  } else {
    hud.dom.mapModal.classList.add('hidden');
  }

  // 8. 3D Horizon Landmark Screen Callouts
  updateScreenSpaceWorldMarkers(hud, cameraCtrl.camera, activePos, planner, taskManager);
}
