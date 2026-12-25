// 8 Expedition Contracts, Gold Wax Field Stamp Ledger, 4 Primary Horizon Relays,
// Tangible World-Shaping Landmark Activations, and Collectible Survey Caches.

import {
  LANDMARK_REGISTRY,
  SURVEY_CACHE_SITES,
  setRelayVisualCalibrated,
  setWorldShapingSeaGatesLit,
} from '../world/horizon-landmarks.js';
import { resolveNamedRegion } from '../world/terrain-and-biomes.js';

export const EXPEDITION_CONTRACTS = [
  { id: 'stamp_viaduct', code: 'I', name: 'Helios Gorge Relay', mode: '4X4 ROVER', effect: 'Ignites Canyon Thermals' },
  { id: 'stamp_atoll', code: 'II', name: 'Coral Atoll Sea-Gate', mode: 'SAIL-SKIFF', effect: 'Lights 4 Strait Braziers' },
  { id: 'stamp_pharos', code: 'III', name: 'Pharos Fresnel Beacon', mode: '4X4 / SKIFF', effect: 'Sweeps Sound Sea-Beams' },
  { id: 'stamp_zenith', code: 'IV', name: 'Zenith Summit Spire', mode: 'FOOT CLIMB', effect: 'Locks Sky Triangulation' },
  { id: 'stamp_glider', code: 'V', name: 'Thermal Sky-Glider', mode: 'GLIDER [G]', effect: 'Charts Aerial Updrafts' },
  { id: 'stamp_basalt', code: 'VI', name: 'Basalt Shoal Ford', mode: '4X4 FORD', effect: 'Charts Eastern Ruins' },
  { id: 'stamp_windmill', code: 'VII', name: 'Windmill Wheat Ridge', mode: 'ROVER / FOOT', effect: 'Charts Golden Terrace' },
  { id: 'stamp_caches', code: 'VIII', name: '24 Chart-Shards & Wardens', mode: 'PULSE [F]', effect: 'Disrupts Sentinels & Shards' },
];

export const EXPEDITION_TASK_STAGES = [
  {
    stageIndex: 1,
    targetRelayId: 'helios_viaduct',
    title: 'Contract I: Helios Viaduct & Gorge Thermals',
    detail:
      'Drive the Nomad 4x4 Rover [E] onto Helios Viaduct, or sail the Crescent Skiff [E] from Harbour Pier to Coral Atoll.',
    steps: [
      { id: 'drive_viaduct', label: 'Cross Helios Suspension Viaduct over Cinnabar Gorge' },
      { id: 'relay_helios', label: 'Calibrate Gorge Relay [E] to ignite Glider Thermals' },
    ],
  },
  {
    stageIndex: 2,
    targetRelayId: 'coral_atoll',
    title: 'Contract II: Sail Crescent Strait to Coral Atoll',
    detail:
      'Helm the Lateen Sail-Skiff [E] across Turquoise Strait, fire Survey Pulse [F] to stun the Reef-Warden & light 4 Sea-Gates.',
    steps: [
      { id: 'sail_strait', label: 'Sail Skiff & fire Survey Pulse [F] past Strait Warden' },
      { id: 'relay_atoll', label: 'Calibrate Coral Atoll Sanctuary Relay [E]' },
    ],
  },
  {
    stageIndex: 3,
    targetRelayId: 'pharos_lighthouse',
    title: 'Contract III: Pharos Tide-Gate Headland Beacon',
    detail:
      'Navigate the Pine Bluff highway or outer sea lane to synchronize the Pharos Fresnel Lighthouse.',
    steps: [
      { id: 'reach_pharos', label: 'Reach Pharos Tide-Gate Headland' },
      { id: 'relay_pharos', label: 'Calibrate Pharos Beacon Relay [E]' },
    ],
  },
  {
    stageIndex: 4,
    targetRelayId: 'zenith_spire',
    title: 'Contract IV: Mount Solis Summit & Sky-Glider',
    detail:
      'Park 4x4 at Trailhead (56m), climb steep granite stairs on foot to 112m, calibrate Zenith Spire & launch Glider [G]!',
    steps: [
      { id: 'reach_trailhead', label: 'Drive Rover to Solis Trailhead Outpost (56m)' },
      { id: 'relay_zenith', label: 'Climb on foot to 112m & calibrate Zenith Spire [E]' },
      { id: 'soar_glider', label: 'Launch Solis Wingsail Glider [G] into Canyon Thermals' },
    ],
  },
];

export class ExpeditionTaskManager {
  constructor(landmarkAnimHandles) {
    this.animHandles = landmarkAnimHandles;
    this.calibratedRelays = new Set();
    this.collectedCaches = new Set();
    this.collectedShards = new Set();
    this.disruptedSentinels = new Set();
    this.earnedStamps = new Set();
    this.discoveredRegions = new Set(['SUNCREST COASTAL MEADOW']);
    this.completedSubsteps = new Set();
    this.currentStageIdx = 0;
    this.toastState = { visibleUntil: 0, kicker: '', headline: '', subline: '' };
  }

  get totalPrimaryRelays() {
    return 4;
  }

  getCurrentStage() {
    if (this.currentStageIdx >= EXPEDITION_TASK_STAGES.length) {
      return {
        stageIndex: 4,
        targetRelayId: null,
        title: 'Archipelago Master Cartographer — All Relays Online',
        detail:
          'All 4 Horizon Relays & Sky Triangulation Beams active! Soar on the Wingsail Glider [G] or collect remaining stamps.',
        steps: [
          { id: 'relay_helios', label: 'Helios Viaduct & Gorge Thermals Ignited' },
          { id: 'relay_atoll', label: 'Coral Atoll & Strait Sea-Gates Lit' },
          { id: 'relay_zenith', label: 'Zenith Spire & Sky Triangulation Locked' },
        ],
      };
    }
    return EXPEDITION_TASK_STAGES[this.currentStageIdx];
  }

  awardStamp(stampId, nowSec, announce = true) {
    if (this.earnedStamps.has(stampId)) return;
    this.earnedStamps.add(stampId);
    const c = EXPEDITION_CONTRACTS.find((item) => item.id === stampId);
    if (c && announce && nowSec > this.toastState.visibleUntil) {
      this.triggerDiscoveryToast(
        `GOLD WAX FIELD STAMP ${this.earnedStamps.size} / ${EXPEDITION_CONTRACTS.length}`,
        `STAMP ${c.code}: ${c.name.toUpperCase()}`,
        `${c.effect} (${c.mode})`,
        nowSec,
        3.8
      );
    }
  }

  triggerDiscoveryToast(kicker, headline, subline, nowSec, duration = 4.5) {
    this.toastState = { visibleUntil: nowSec + duration, kicker, headline, subline };
  }

  findNearbyRelay(activePos) {
    let closest = null;
    let bestDist = Infinity;
    for (const [lmId, relay] of this.animHandles.relayPedestals) {
      if (this.calibratedRelays.has(lmId)) continue;
      const d = Math.hypot(activePos.x - relay.x, activePos.z - relay.z);
      if (d < 10.5 && Math.abs(activePos.y - relay.y) < 7.0 && d < bestDist) {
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
    if (d < 5.6 && Math.abs(activePos.y - handle.y) < 5.0) {
      taskManager.collectedCaches.add(cache.id);
      handle.collected = true;
      handle.group.visible = false;
      if (taskManager.collectedCaches.size >= 4) {
        taskManager.awardStamp('stamp_caches', nowSec, false);
      }
      taskManager.triggerDiscoveryToast(
        `FIELD SURVEY CACHE (${taskManager.collectedCaches.size}/${SURVEY_CACHE_SITES.length})`,
        cache.name.toUpperCase(),
        'Topographic ledger updated & Rover solar cells topped up',
        nowSec,
        3.4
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

  if (lm.id === 'helios_viaduct') {
    taskManager.completedSubsteps.add('relay_helios');
    taskManager.awardStamp('stamp_viaduct', nowSec, false);
  } else if (lm.id === 'coral_atoll') {
    taskManager.completedSubsteps.add('relay_atoll');
    taskManager.awardStamp('stamp_atoll', nowSec, false);
    setWorldShapingSeaGatesLit(taskManager.animHandles, true);
  } else if (lm.id === 'pharos_lighthouse') {
    taskManager.completedSubsteps.add('relay_pharos');
    taskManager.awardStamp('stamp_pharos', nowSec, false);
  } else if (lm.id === 'zenith_spire') {
    taskManager.completedSubsteps.add('relay_zenith');
    taskManager.awardStamp('stamp_zenith', nowSec, false);
  }

  while (
    taskManager.currentStageIdx < EXPEDITION_TASK_STAGES.length &&
    taskManager.calibratedRelays.has(
      EXPEDITION_TASK_STAGES[taskManager.currentStageIdx].targetRelayId
    )
  ) {
    taskManager.currentStageIdx++;
  }

  const count = taskManager.calibratedRelays.size;
  const allDone = count >= taskManager.totalPrimaryRelays;
  taskManager.triggerDiscoveryToast(
    allDone
      ? `ALL 4 HORIZON RELAYS ONLINE · STAMPS ${taskManager.earnedStamps.size}/8`
      : `WORLD-SHAPING RELAY CALIBRATED (${count}/4) · STAMP SEALED`,
    `${lm.name.toUpperCase()} ACTIVATED`,
    allDone
      ? 'Full archipelago sky triangulation, sea-gates & canyon thermals unlocked!'
      : `Next contract plotted: ${taskManager.getCurrentStage().title}`,
    nowSec,
    5.2
  );

  if (!allDone) {
    const nextTarget = taskManager.getCurrentStage().targetRelayId;
    if (nextTarget) planner.setDestinationLandmark(nextTarget, activePos);
  }

  if (audio) audio.playRelayCalibrationHarmonic();
  return true;
}

export function evaluateDiscoveryAndRelayTasks(taskManager, sim, activePos, nowSec) {
  const region = resolveNamedRegion(activePos.x, activePos.z);
  if (!taskManager.discoveredRegions.has(region)) {
    taskManager.discoveredRegions.add(region);
    if (nowSec > taskManager.toastState.visibleUntil) {
      taskManager.triggerDiscoveryToast(
        'NEW BIOME & REGION CHARTED',
        region,
        `Regions explored: ${taskManager.discoveredRegions.size} / 8`,
        nowSec,
        3.0
      );
    }
  }

  if (Math.hypot(activePos.x - 26, activePos.z + 30) < 42 && activePos.y > 22) {
    taskManager.completedSubsteps.add('drive_viaduct');
  }
  if (sim.traversalMode === 'skiff' && Math.hypot(activePos.x + 125, activePos.z - 45) < 75) {
    taskManager.completedSubsteps.add('sail_strait');
    setWorldShapingSeaGatesLit(taskManager.animHandles, true);
  }
  if (sim.traversalMode === 'glider') {
    taskManager.completedSubsteps.add('soar_glider');
    if (sim.glider.inThermal) taskManager.awardStamp('stamp_glider', nowSec, true);
  }
  if (Math.hypot(activePos.x + 175, activePos.z + 115) < 34) {
    taskManager.completedSubsteps.add('reach_pharos');
  }
  if (Math.hypot(activePos.x - 126, activePos.z + 246) < 26) {
    taskManager.completedSubsteps.add('reach_trailhead');
  }
  if (Math.hypot(activePos.x - 272, activePos.z - 136) < 28) {
    taskManager.awardStamp('stamp_basalt', nowSec, true);
  }
  if (Math.hypot(activePos.x + 236, activePos.z - 196) < 28) {
    taskManager.awardStamp('stamp_windmill', nowSec, true);
  }
  if (taskManager.collectedShards.size >= 12 || (taskManager.disruptedSentinels.size >= 1 && taskManager.collectedCaches.size >= 3)) {
    taskManager.awardStamp('stamp_caches', nowSec, true);
  }

  return region;
}
