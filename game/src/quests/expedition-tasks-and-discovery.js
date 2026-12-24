// Multi-stage open-world expedition tasks, landmark relay calibration,
// named region discovery notifications, and collectible field survey caches.

import {
  LANDMARK_REGISTRY,
  SURVEY_CACHE_SITES,
  setRelayVisualCalibrated,
} from '../world/horizon-landmarks.js';
import { resolveNamedRegion } from '../world/terrain-and-biomes.js';

export const EXPEDITION_TASK_STAGES = [
  {
    stageIndex: 1,
    targetRelayId: 'helios_viaduct',
    title: 'Cross Helios Viaduct & Calibrate Gorge Relay',
    detail:
      'Board the Nomad 4x4 Rover [E] and drive north along the ochre switchbacks onto Helios Span Viaduct.',
    steps: [
      { id: 'drive_viaduct', label: 'Reach Helios Span Viaduct across Cinnabar Gorge' },
      { id: 'relay_helios', label: 'Calibrate Mid-Span Gorge Relay [E]' },
    ],
  },
  {
    stageIndex: 2,
    targetRelayId: 'pharos_lighthouse',
    title: 'Coastal Beacon: Pharos Tide-Gate Headland',
    detail:
      'Follow the Northern Pine Bluff Road west above Crescent Bay to synchronize the Pharos Lighthouse Fresnel Relay.',
    steps: [
      { id: 'reach_pharos', label: 'Navigate western bluff road to Pharos Headland' },
      { id: 'relay_pharos', label: 'Calibrate Pharos Tide-Gate Relay [E]' },
    ],
  },
  {
    stageIndex: 3,
    targetRelayId: 'zenith_spire',
    title: 'Summit Ascent: Zenith Astral Observatory Spire',
    detail:
      'Drive up the mountain switchbacks to Solis Upper Trailhead (56m), dismount on foot [E], and climb the steep alpine stairs.',
    steps: [
      { id: 'reach_trailhead', label: 'Drive Rover to Solis Upper Trailhead (56m)' },
      { id: 'climb_summit', label: 'Ascend steep Mount Solis granite trail on foot (96m)' },
      { id: 'relay_zenith', label: 'Calibrate Zenith Astral Spire Relay [E]' },
    ],
  },
];

export class ExpeditionTaskManager {
  constructor(landmarkAnimHandles) {
    this.animHandles = landmarkAnimHandles;
    this.calibratedRelays = new Set();
    this.collectedCaches = new Set();
    this.discoveredRegions = new Set(['SUNCREST OVERLOOK']);
    this.completedSubsteps = new Set();
    this.currentStageIdx = 0;
    this.toastState = {
      visibleUntil: 0,
      kicker: '',
      headline: '',
      subline: '',
    };
  }

  getCurrentStage() {
    if (this.currentStageIdx >= EXPEDITION_TASK_STAGES.length) {
      return {
        stageIndex: 3,
        targetRelayId: null,
        title: 'Archipelago Survey Complete — Free Horizon Roam',
        detail:
          'All 3 primary horizon relays calibrated! Ford the turquoise sandbar to Basalt Arch Island or collect remaining survey caches.',
        steps: [
          { id: 'relay_helios', label: 'Helios Span Gorge Relay Synchronized' },
          { id: 'relay_pharos', label: 'Pharos Tide-Gate Beacon Synchronized' },
          { id: 'relay_zenith', label: 'Zenith Astral Summit Spire Synchronized' },
        ],
      };
    }
    return EXPEDITION_TASK_STAGES[this.currentStageIdx];
  }

  triggerDiscoveryToast(kicker, headline, subline, nowSec, duration = 4.5) {
    this.toastState = {
      visibleUntil: nowSec + duration,
      kicker,
      headline,
      subline,
    };
  }

  findNearbyRelay(activePos) {
    let closest = null;
    let bestDist = Infinity;
    for (const [lmId, relay] of this.animHandles.relayPedestals) {
      if (this.calibratedRelays.has(lmId)) continue;
      const d = Math.hypot(activePos.x - relay.x, activePos.z - relay.z);
      if (d < 9.5 && Math.abs(activePos.y - relay.y) < 6.0 && d < bestDist) {
        bestDist = d;
        const lm = LANDMARK_REGISTRY.find((item) => item.id === lmId);
        closest = { landmark: lm, relay, distance: d };
      }
    }
    return closest;
  }
}

export function collectNearbySurveyCaches(taskManager, activePos, nowSec, audio) {
  for (const cache of SURVEY_CACHE_SITES) {
    if (taskManager.collectedCaches.has(cache.id)) continue;
    const handle = taskManager.animHandles.cacheMeshes.get(cache.id);
    if (!handle) continue;
    const d = Math.hypot(activePos.x - handle.x, activePos.z - handle.z);
    if (d < 5.4 && Math.abs(activePos.y - handle.y) < 4.5) {
      taskManager.collectedCaches.add(cache.id);
      handle.collected = true;
      handle.group.visible = false;
      taskManager.triggerDiscoveryToast(
        `FIELD SURVEY CACHE (${taskManager.collectedCaches.size}/${SURVEY_CACHE_SITES.length})`,
        cache.name.toUpperCase(),
        'Topographic survey data logged & Rover solar cells topped up',
        nowSec,
        3.6
      );
      if (audio) audio.playCacheDiscoveryChime();
    }
  }
}

export function activateNearbyLandmarkRelay(taskManager, activePos, planner, nowSec, audio) {
  const hit = taskManager.findNearbyRelay(activePos);
  if (!hit) return false;

  const lm = hit.landmark;
  taskManager.calibratedRelays.add(lm.id);
  setRelayVisualCalibrated(taskManager.animHandles, lm.id, true);

  if (lm.id === 'helios_viaduct') taskManager.completedSubsteps.add('relay_helios');
  if (lm.id === 'pharos_lighthouse') taskManager.completedSubsteps.add('relay_pharos');
  if (lm.id === 'zenith_spire') taskManager.completedSubsteps.add('relay_zenith');

  // Advance active task stage to next uncalibrated primary relay
  while (
    taskManager.currentStageIdx < EXPEDITION_TASK_STAGES.length &&
    taskManager.calibratedRelays.has(
      EXPEDITION_TASK_STAGES[taskManager.currentStageIdx].targetRelayId
    )
  ) {
    taskManager.currentStageIdx++;
  }

  const allDone = taskManager.calibratedRelays.size >= 3;
  taskManager.triggerDiscoveryToast(
    allDone ? 'ARCHIPELAGO SURVEY COMPLETE · 3/3 RELAYS' : `HORIZON RELAY CALIBRATED (${taskManager.calibratedRelays.size}/3)`,
    `${lm.name.toUpperCase()} ONLINE`,
    allDone
      ? 'Full Aurelia Sound & Crown Peak triangulation achieved!'
      : `Next survey target plotted: ${taskManager.getCurrentStage().title}`,
    nowSec,
    5.4
  );

  if (!allDone) {
    const nextTarget = taskManager.getCurrentStage().targetRelayId;
    if (nextTarget) planner.setDestinationLandmark(nextTarget, activePos);
  }

  if (audio) audio.playRelayCalibrationHarmonic();
  return true;
}

export function evaluateDiscoveryAndRelayTasks(taskManager, activePos, nowSec) {
  const region = resolveNamedRegion(activePos.x, activePos.z);
  if (!taskManager.discoveredRegions.has(region)) {
    taskManager.discoveredRegions.add(region);
    if (nowSec > taskManager.toastState.visibleUntil) {
      taskManager.triggerDiscoveryToast(
        'NEW REGION CHARTED',
        region,
        `Regions explored: ${taskManager.discoveredRegions.size} / 7`,
        nowSec,
        3.2
      );
    }
  }

  if (Math.hypot(activePos.x - 26, activePos.z + 30) < 42 && activePos.y > 22) {
    taskManager.completedSubsteps.add('drive_viaduct');
  }
  if (Math.hypot(activePos.x + 175, activePos.z + 115) < 34) {
    taskManager.completedSubsteps.add('reach_pharos');
  }
  if (Math.hypot(activePos.x - 126, activePos.z + 246) < 26) {
    taskManager.completedSubsteps.add('reach_trailhead');
  }
  if (Math.hypot(activePos.x - 205, activePos.z + 285) < 24 && activePos.y > 88) {
    taskManager.completedSubsteps.add('climb_summit');
  }

  return region;
}
