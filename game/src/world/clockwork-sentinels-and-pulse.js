// Active Open-World Gameplay Systems: 3 Patrolling Obsidian Clockwork Reef/Ruin Sentinels,
// Interactive [F] Resonant Survey Pulse Shockwave, Shatterable Crystal Clusters, and 24 Chart-Shards.

import * as THREE from 'three';
import { sampleTerrainHeight, WATER_LEVEL_Y } from './terrain-and-biomes.js';
import { queryRoadAndBridgeSurface } from './roads-trails-and-viaduct.js';

export const CLOCKWORK_SENTINEL_PATROLS = [
  {
    id: 'sentinel_gorge',
    name: 'Cinnabar Viaduct Warden',
    cx: 15,
    cz: 42,
    orbitRadius: 13.5,
    hoverOffset: 3.4,
    angularSpeed: 0.62,
    phase0: 0.4,
    isAquatic: false,
  },
  {
    id: 'sentinel_strait',
    name: 'Turquoise Strait Reef-Warden',
    cx: -102,
    cz: 46,
    orbitRadius: 15.0,
    hoverOffset: 3.8,
    angularSpeed: 0.56,
    phase0: 2.15,
    isAquatic: true,
  },
  {
    id: 'sentinel_summit',
    name: 'Solis Observatory Warden',
    cx: 168,
    cz: -260,
    orbitRadius: 13.0,
    hoverOffset: 3.6,
    angularSpeed: 0.68,
    phase0: 3.9,
    isAquatic: false,
  },
];

// 24 Deterministic Chart-Shards distributed across all 5 biomes (highways, strait, canyon, windmill, summit)
export const CHART_SHARD_SITES = [
  { id: 'shard_01', x: 9, z: 98, hover: 1.4 },
  { id: 'shard_02', x: 13, z: 58, hover: 1.4 },
  { id: 'shard_03', x: 21, z: -4, hover: 1.5, onBridge: true },
  { id: 'shard_04', x: 31, z: -56, hover: 1.5, onBridge: true },
  { id: 'shard_05', x: 42, z: -104, hover: 1.4 },
  { id: 'shard_06', x: -24, z: -122, hover: 1.4 },
  { id: 'shard_07', x: -96, z: -126, hover: 1.4 },
  { id: 'shard_08', x: -158, z: -116, hover: 1.5 },
  { id: 'shard_09', x: -64, z: 64, hover: 1.6, onWater: true },
  { id: 'shard_10', x: -98, z: 52, hover: 1.6, onWater: true },
  { id: 'shard_11', x: -136, z: 38, hover: 1.6, onWater: true },
  { id: 'shard_12', x: -172, z: 26, hover: 1.6, onWater: true },
  { id: 'shard_13', x: -202, z: -26, hover: 1.6, onWater: true },
  { id: 'shard_14', x: -192, z: -72, hover: 1.6, onWater: true },
  { id: 'shard_15', x: -34, z: 162, hover: 1.4 },
  { id: 'shard_16', x: -92, z: 238, hover: 1.4 },
  { id: 'shard_17', x: -178, z: 226, hover: 1.4 },
  { id: 'shard_18', x: -228, z: 186, hover: 1.5 },
  { id: 'shard_19', x: 88, z: 136, hover: 1.4 },
  { id: 'shard_20', x: 186, z: 134, hover: 1.4 },
  { id: 'shard_21', x: 256, z: 135, hover: 1.5 },
  { id: 'shard_22', x: 94, z: -172, hover: 1.4 },
  { id: 'shard_23', x: 146, z: -258, hover: 1.5 },
  { id: 'shard_24', x: 186, z: -272, hover: 1.6 },
];

export class ClockworkSentinelAndPulseSystem {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'ClockworkSentinelsAndShards';
    this.scene.add(this.root);

    this.sentinels = [];
    this.shards = new Map();
    this.activePulses = [];
    this.pulseCooldown = 0;

    this.buildSentinels();
    this.buildChartShards();
  }

  buildSentinels() {
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x1b2230,
      roughness: 0.32,
      metalness: 0.68,
    });
    const brassGearMat = new THREE.MeshStandardMaterial({
      color: 0xf0b84a,
      emissive: 0x8a5210,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.74,
    });

    for (const def of CLOCKWORK_SENTINEL_PATROLS) {
      const group = new THREE.Group();

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xff3d5a,
        emissive: 0xff1e42,
        emissiveIntensity: 1.65,
        roughness: 0.18,
      });
      const vortexMat = new THREE.MeshBasicMaterial({
        color: 0xff4662,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      // Central glowing Warden eye core
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 1), coreMat);
      group.add(core);

      // 4 Floating armored obsidian monolith shields orbiting the core
      const shieldPivot = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const shield = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.75, 1.15), obsidianMat);
        shield.position.set(Math.cos(ang) * 2.15, 0, Math.sin(ang) * 2.15);
        shield.rotation.y = -ang;
        shield.castShadow = true;

        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 4), brassGearMat);
        fin.position.set(Math.cos(ang) * 2.15, 1.75, Math.sin(ang) * 2.15);
        shieldPivot.add(shield, fin);
      }
      group.add(shieldPivot);

      // Twin counter-rotating clockwork astrolabe rings
      const gearOuter = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.14, 8, 28), brassGearMat);
      const gearInner = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.11, 8, 24), brassGearMat);
      gearInner.rotation.x = Math.PI * 0.35;
      group.add(gearOuter, gearInner);

      // Ground / Sea-Surface Tidal Hazard Vortex Ring
      const vortexGroup = new THREE.Group();
      const outerVortex = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.65, 36), vortexMat);
      outerVortex.rotation.x = -Math.PI / 2;
      const innerVortex = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.95, 28), vortexMat);
      innerVortex.rotation.x = -Math.PI / 2;
      vortexGroup.add(outerVortex, innerVortex);

      this.root.add(group, vortexGroup);
      this.sentinels.push({
        def,
        group,
        vortexGroup,
        core,
        coreMat,
        vortexMat,
        shieldPivot,
        gearOuter,
        gearInner,
        position: new THREE.Vector3(def.cx, 4, def.cz),
        angle: def.phase0,
        stunTimer: 0,
      });
    }
  }

  buildChartShards() {
    const shardGeo = new THREE.OctahedronGeometry(0.56, 0);
    const ringGeo = new THREE.TorusGeometry(0.82, 0.06, 6, 18);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffa826,
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.35,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x58fff0,
      transparent: true,
      opacity: 0.65,
    });

    for (const s of CHART_SHARD_SITES) {
      const ty = sampleTerrainHeight(s.x, s.z);
      const surf = queryRoadAndBridgeSurface(s.x, s.z, ty, s.onBridge ? 999 : ty + 2.5);
      const baseY = s.onWater ? WATER_LEVEL_Y + 0.25 : Math.max(0.2, surf.groundY);

      const holder = new THREE.Group();
      holder.position.set(s.x, baseY + s.hover, s.z);

      const crystal = new THREE.Mesh(shardGeo, shardMat);
      crystal.scale.set(0.82, 1.48, 0.82);
      const halo = new THREE.Mesh(ringGeo, haloMat);
      halo.rotation.x = Math.PI * 0.5;
      holder.add(crystal, halo);

      this.root.add(holder);
      this.shards.set(s.id, {
        id: s.id,
        holder,
        crystal,
        halo,
        baseX: s.x,
        baseY: baseY + s.hover,
        baseZ: s.z,
        collected: false,
        magnetized: false,
      });
    }
  }
}

/**
 * Emits an expanding 3D Golden Astrolabe Survey Pulse [F] that disrupts nearby Clockwork Sentinels
 * and magnetizes hidden Chart-Shards within 38m!
 */
export function triggerResonantSurveyPulse(pulseSys, originPos, taskManager, nowSec, audio, forceVisual = false) {
  if (!forceVisual && pulseSys.pulseCooldown > 0) return false;
  pulseSys.pulseCooldown = 1.65;

  const pulseGroup = new THREE.Group();
  const ringY = Math.max(WATER_LEVEL_Y + 0.32, originPos.y + 0.35);
  pulseGroup.position.set(originPos.x, ringY, originPos.z);

  const waveMat = new THREE.MeshBasicMaterial({
    color: 0xffdf6b,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cyanMat = new THREE.MeshBasicMaterial({
    color: 0x54fff0,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Concentric golden & cyan astrolabe shockwave rings + 16 perimeter compass rune sparks (zero sky grid!)
  const mainRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 56), waveMat);
  mainRing.rotation.x = -Math.PI / 2;
  const midRing = new THREE.Mesh(new THREE.RingGeometry(0.64, 0.71, 48), cyanMat);
  midRing.rotation.x = -Math.PI / 2;
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.41, 40), waveMat);
  innerRing.rotation.x = -Math.PI / 2;

  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfff099,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const sparkGroup = new THREE.Group();
  const sparkGeo = new THREE.OctahedronGeometry(0.045, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sp = new THREE.Mesh(sparkGeo, sparkMat);
    sp.scale.set(0.8, 2.4, 0.8);
    sp.position.set(Math.cos(a) * 0.94, 0.08, Math.sin(a) * 0.94);
    sparkGroup.add(sp);
  }
  pulseGroup.add(mainRing, midRing, innerRing, sparkGroup);
  pulseSys.root.add(pulseGroup);

  const pulseEntry = {
    group: pulseGroup,
    waveMat,
    cyanMat,
    domeMat: sparkMat,
    age: 0,
    duration: 1.25,
    maxRadius: 42.0,
  };
  pulseSys.activePulses.push(pulseEntry);

  // Disrupt any Clockwork Sentinel within 44m!
  let disruptedName = null;
  for (const s of pulseSys.sentinels) {
    const d = Math.hypot(s.position.x - originPos.x, s.position.z - originPos.z);
    if (d <= 44.0) {
      s.stunTimer = 15.0;
      s.coreMat.color.setHex(0x56fff0);
      s.coreMat.emissive.setHex(0x1ce0cf);
      s.vortexMat.color.setHex(0x56fff0);
      disruptedName = s.def.name;
    }
  }

  // Magnetize any Chart-Shard within 28m!
  for (const [, sh] of pulseSys.shards) {
    if (sh.collected) continue;
    const d = Math.hypot(sh.baseX - originPos.x, sh.baseZ - originPos.z);
    if (d <= 28.0) sh.magnetized = true;
  }

  if (disruptedName && taskManager && !forceVisual) {
    taskManager.disruptedSentinels.add(disruptedName);
    taskManager.triggerDiscoveryToast(
      'RESONANT SURVEY PULSE [F] · WARDEN HARMONIZED',
      `${disruptedName.toUpperCase()} STUNNED (15s)`,
      'Vortex barrier neutralized & nearby Chart-Shards magnetized!',
      nowSec,
      3.4
    );
  }

  if (audio && audio.playSurveyPulseResonance) {
    audio.playSurveyPulseResonance();
  }
  return true;
}

export function setPulseVisualRadiusImmediate(pulseEntry, radiusMeters, opacityScale = 1.0) {
  pulseEntry.group.scale.set(radiusMeters, Math.min(9.5, radiusMeters * 0.28), radiusMeters);
  pulseEntry.waveMat.opacity = 0.92 * opacityScale;
  pulseEntry.cyanMat.opacity = 0.84 * opacityScale;
  pulseEntry.domeMat.opacity = 0.88 * opacityScale;
}

/**
 * Updates patrolling Sentinels, gentle vortex knockback when un-stunned, expanding [F] Pulse waves,
 * and 24 Chart-Shard pickups.
 */
export function updateSentinelsPulseAndShards(pulseSys, sim, activePos, dt, elapsedSec) {
  if (pulseSys.pulseCooldown > 0) {
    pulseSys.pulseCooldown = Math.max(0, pulseSys.pulseCooldown - dt);
  }

  // 1. Step Sentinel circular patrols, gear rotations & active vortex repulsion
  for (const s of pulseSys.sentinels) {
    if (s.stunTimer > 0) {
      s.stunTimer = Math.max(0, s.stunTimer - dt);
      if (s.stunTimer === 0) {
        s.coreMat.color.setHex(0xff3d5a);
        s.coreMat.emissive.setHex(0xff1e42);
        s.vortexMat.color.setHex(0xff4662);
      }
    } else if (!sim.freezePresetMotion) {
      s.angle += s.def.angularSpeed * dt;
    }

    const wx = s.def.cx + Math.cos(s.angle) * s.def.orbitRadius;
    const wz = s.def.cz + Math.sin(s.angle) * s.def.orbitRadius;
    const ty = sampleTerrainHeight(wx, wz);
    const surf = queryRoadAndBridgeSurface(wx, wz, ty, 38);
    const surfaceY = s.def.isAquatic ? WATER_LEVEL_Y + 0.14 : Math.max(WATER_LEVEL_Y + 0.14, surf.groundY + 0.12);
    const bob = Math.sin(elapsedSec * 2.5 + s.def.phase0) * 0.38;

    s.position.set(wx, surfaceY + s.def.hoverOffset + bob, wz);
    s.group.position.copy(s.position);
    s.vortexGroup.position.set(wx, surfaceY + 0.08, wz);
    s.vortexGroup.rotation.y = elapsedSec * (s.stunTimer > 0 ? 0.5 : 1.9);

    const spinRate = s.stunTimer > 0 ? 0.45 : 2.1;
    s.shieldPivot.rotation.y += spinRate * dt;
    s.gearOuter.rotation.z = elapsedSec * spinRate;
    s.gearInner.rotation.y = -elapsedSec * spinRate * 1.3;
    const expand = s.stunTimer > 0 ? 1.24 : 1.0;
    s.shieldPivot.scale.setScalar(expand);

    // Active Vortex Repulsion when un-stunned & player enters 7.6m hazard ring!
    if (s.stunTimer <= 0 && !sim.freezePresetMotion && sim.traversalMode !== 'glider') {
      const dx = activePos.x - wx;
      const dz = activePos.z - wz;
      const dist = Math.hypot(dx, dz);
      if (dist < 7.6 && dist > 0.05 && Math.abs(activePos.y - surfaceY) < 6.5) {
        const push = ((7.6 - dist) / 7.6) * 18.0 * dt;
        const nx = dx / dist;
        const nz = dz / dist;
        if (sim.traversalMode === 'rover') {
          sim.rover.position.x += nx * push;
          sim.rover.position.z += nz * push;
          sim.rover.speed *= 0.88;
        } else if (sim.traversalMode === 'skiff') {
          sim.skiff.position.x += nx * push;
          sim.skiff.position.z += nz * push;
          sim.skiff.speed *= 0.88;
        } else {
          sim.explorer.position.x += nx * push;
          sim.explorer.position.z += nz * push;
        }
      }
    }
  }

  // 2. Step expanding [F] Survey Pulse rings
  if (!sim.freezePresetMotion) {
    for (let i = pulseSys.activePulses.length - 1; i >= 0; i--) {
      const p = pulseSys.activePulses[i];
      p.age += dt;
      if (p.age >= p.duration) {
        pulseSys.root.remove(p.group);
        pulseSys.activePulses.splice(i, 1);
        continue;
      }
      const t = p.age / p.duration;
      const ease = 1 - Math.pow(1 - t, 2.2);
      const radius = 1.5 + ease * p.maxRadius;
      setPulseVisualRadiusImmediate(p, radius, 1 - t);
    }
  }

  // 3. Spin & collect 24 Chart-Shards
  for (const [, sh] of pulseSys.shards) {
    if (sh.collected) continue;
    sh.crystal.rotation.y = elapsedSec * 2.4 + sh.baseX * 0.1;
    sh.halo.rotation.z = elapsedSec * 1.8;

    if (sh.magnetized && !sim.freezePresetMotion) {
      sh.holder.position.lerp(
        new THREE.Vector3(activePos.x, activePos.y + 1.2, activePos.z),
        Math.min(1, dt * 8.5)
      );
    } else {
      sh.holder.position.y = sh.baseY + Math.sin(elapsedSec * 3.1 + sh.baseZ) * 0.22;
    }

    const d = sh.holder.position.distanceTo(activePos);
    if (d < 5.4 && !sim.freezePresetMotion) {
      sh.collected = true;
      sh.holder.visible = false;
      sim.taskManager.collectedShards.add(sh.id);
      if (sim.rover.fuel < 100) sim.rover.fuel = Math.min(100, sim.rover.fuel + 4);
      if (sim.audio) sim.audio.playCacheDiscoveryChime();
    }
  }
}
