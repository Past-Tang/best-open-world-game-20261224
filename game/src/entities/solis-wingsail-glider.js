// Playable Solis Wingsail Hang-Glider with pitch/bank aerodynamics, canyon thermal updraft columns,
// procedural saffron-and-cerulean canopy texture, and twin wingtip vortex wind-stream ribbons.

import * as THREE from 'three';
import { sampleTerrainHeight, WATER_LEVEL_Y, WORLD_HALF_SIZE } from '../world/terrain-and-biomes.js';
import { queryRoadAndBridgeSurface } from '../world/roads-trails-and-viaduct.js';

export const THERMAL_UPDRAFT_SITES = [
  { id: 'thermal_gorge', name: 'Cinnabar Gorge Thermal', x: 10, z: -24, radius: 28, baseY: 4, topY: 96, lift: 5.8 },
  { id: 'thermal_atoll', name: 'Coral Strait Thermal', x: -124, z: 46, radius: 30, baseY: 2, topY: 86, lift: 5.2 },
  { id: 'thermal_solis', name: 'Solis Ridge Thermal', x: 146, z: -196, radius: 27, baseY: 38, topY: 132, lift: 5.6 },
];

function createWingsailCanopyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Chordwise gradient (y=0 leading edge -> y=256 trailing edge):
  // Saffron-gold leading edge -> sunlit ivory center -> royal cerulean trailing edge!
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#ffb42b');
  grad.addColorStop(0.24, '#ffd36b');
  grad.addColorStop(0.30, '#fff8e6');
  grad.addColorStop(0.66, '#f6eed8');
  grad.addColorStop(0.72, '#2898dc');
  grad.addColorStop(1.0, '#145a96');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Coral-crimson outer wingtip flash (u > 0.84 -> x > 430)
  ctx.fillStyle = '#e54d2e';
  ctx.fillRect(430, 0, 82, 256);
  ctx.fillStyle = '#ffbe3d';
  ctx.fillRect(416, 0, 14, 256);

  // Solstice Sun-Crest medallion near inner wing root (u ~ 0.16..0.38)
  ctx.fillStyle = '#f59f24';
  ctx.beginPath();
  ctx.arc(136, 122, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9482b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(136, 122, 54, 0, Math.PI * 2);
  ctx.stroke();

  // Structural carbon/bamboo batten ribs across span
  ctx.strokeStyle = 'rgba(22, 34, 48, 0.36)';
  ctx.lineWidth = 4;
  for (let x = 56; x < 480; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function sampleCanyonThermalUpdraft(x, y, z, thermalsUnlocked = true) {
  const strengthScale = thermalsUnlocked ? 1.0 : 0.45;
  for (const t of THERMAL_UPDRAFT_SITES) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d <= t.radius && y >= t.baseY - 4 && y <= t.topY + 12) {
      const radialFactor = 1 - (d / t.radius) * 0.45;
      return { inThermal: true, lift: t.lift * radialFactor * strengthScale, site: t };
    }
  }
  return { inThermal: false, lift: 0, site: null };
}

export class SolisWingsailGlider {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.airspeed = 16.5;
    this.verticalSpeed = -1.4;
    this.bankAngle = 0;
    this.pitchAngle = -0.06;
    this.inThermal = false;

    this.mesh = this.buildGliderMesh();
    this.mesh.visible = false;
    this.scene.add(this.mesh);

    this.streamPuffs = [];
    this.streamGroup = new THREE.Group();
    this.scene.add(this.streamGroup);
    this.streamGeo = new THREE.BoxGeometry(0.14, 0.08, 1.35);
  }

  buildGliderMesh() {
    const root = new THREE.Group();
    root.name = 'SolisWingsailGlider';

    const canopyTex = createWingsailCanopyTexture();
    const canopyMat = new THREE.MeshStandardMaterial({
      map: canopyTex,
      emissive: 0xffffff,
      emissiveMap: canopyTex,
      emissiveIntensity: 0.26,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    const sparBrassMat = new THREE.MeshStandardMaterial({
      color: 0xffca52,
      roughness: 0.26,
      metalness: 0.58,
    });
    const frameDarkMat = new THREE.MeshStandardMaterial({ color: 0x22303f, roughness: 0.55 });

    // Pivot directly at central keel height (y=1.92) so banking rolls cleanly around the spine!
    this.airframePivot = new THREE.Group();
    this.airframePivot.position.y = 1.92;
    root.add(this.airframePivot);

    // Swept delta-rogallo left & right wings (6.5m wingspan, nose pointing +Z forward in direction of flight!)
    const buildWingHalf = (side) => {
      const geo = new THREE.BufferGeometry();
      // 4 quad corners in local (X, Y, Z) with +Z = forward nose, -Z = swept trailing wingtips:
      // p0: Nose apex (0, 0.08, +1.82)
      // p1: Center keel trailing notch (0, 0.0, -0.68)
      // p2: Outer trailing corner (side * 2.72, 0.0, -1.78)
      // p3: Swept leading wingtip (side * 3.28, 0.06, -0.92)
      const positions = new Float32Array([
        0, 0.08, 1.82,
        0, 0.0, -0.68,
        side * 2.72, 0.0, -1.78,
        side * 3.28, 0.06, -0.92,
      ]);
      // UV: u = 0 at center keel -> 1 at wingtip; v = 1 at leading edge -> 0 at trailing edge
      const uvs = new Float32Array([
        0.02, 0.98,
        0.02, 0.04,
        0.88, 0.04,
        0.98, 0.88,
      ]);
      const indices = side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const wingHolder = new THREE.Group();
      const wing = new THREE.Mesh(geo, canopyMat);
      wing.castShadow = true;
      wingHolder.add(wing);

      // Bold golden leading-edge tubular spar from +Z nose apex to swept wingtip
      const nose = new THREE.Vector3(0, 0.09, 1.82);
      const tip = new THREE.Vector3(side * 3.28, 0.07, -0.92);
      const edgeVec = new THREE.Vector3().subVectors(tip, nose);
      const spar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.055, edgeVec.length(), 8),
        sparBrassMat
      );
      spar.position.copy(nose).addScaledVector(edgeVec, 0.5);
      spar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), edgeVec.clone().normalize());
      wingHolder.add(spar);

      wingHolder.rotation.z = side * 0.085; // Graceful upward gull-wing dihedral!
      wingHolder.position.y = 0.14;
      return wingHolder;
    };

    this.airframePivot.add(buildWingHalf(-1), buildWingHalf(1));

    // Central keel boom, dorsal kingpost, twin V-tail feathers & pilot trapeze control bar
    const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 3.85, 8), sparBrassMat);
    keel.rotation.x = Math.PI / 2;
    keel.position.set(0, 0.12, 0.02);

    const kingpost = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.82, 6), sparBrassMat);
    kingpost.position.set(0, 0.56, 0.05);

    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.12, 6), frameDarkMat);
      strut.position.set(side * 0.36, -0.38, 0.38);
      strut.rotation.z = side * 0.28;

      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.78), canopyMat);
      tailFin.position.set(side * 0.38, 0.22, -1.72);
      tailFin.rotation.z = side * 0.38;
      this.airframePivot.add(strut, tailFin);
    }

    const controlBar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.32, 6), sparBrassMat);
    controlBar.rotation.z = Math.PI / 2;
    controlBar.position.set(0, -0.88, 0.38);
    this.airframePivot.add(keel, kingpost, controlBar);

    return root;
  }

  deployFrom(originPos, headingYaw, initialBoost = 17.5) {
    this.active = true;
    this.position.set(originPos.x, originPos.y + 0.85, originPos.z);
    this.yaw = headingYaw;
    this.airspeed = initialBoost;
    this.verticalSpeed = -0.9;
    this.bankAngle = 0;
    this.pitchAngle = -0.05;
    this.mesh.visible = true;
    this.syncTransform();
  }

  stow() {
    this.active = false;
    this.mesh.visible = false;
  }

  syncTransform() {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.order = 'YXZ';
    this.mesh.rotation.y = this.yaw;
    this.airframePivot.rotation.z = -this.bankAngle;
    this.airframePivot.rotation.x = this.pitchAngle;
  }
}

export function syncExplorerInGliderHarness(glider, explorer) {
  const fwdX = Math.sin(glider.yaw);
  const fwdZ = Math.cos(glider.yaw);
  explorer.position.copy(glider.position);
  explorer.yaw = glider.yaw;
  if (explorer.shadowDisc) explorer.shadowDisc.visible = false;
  // Offset feet slightly aft (-0.52m) so prone body (tilted +0.92 rad forward) centers hands & chest right on trapeze bar!
  explorer.mesh.position.set(
    glider.position.x - fwdX * 0.52,
    glider.position.y + 0.18,
    glider.position.z - fwdZ * 0.52
  );
  explorer.mesh.rotation.order = 'YXZ';
  explorer.mesh.rotation.y = glider.yaw;
  explorer.mesh.rotation.z = -glider.bankAngle * 0.55;
  explorer.bodyPivot.rotation.x = 0.92;
}

export function emitWingtipWindRibbons(glider) {
  const fwdX = Math.sin(glider.yaw);
  const fwdZ = Math.cos(glider.yaw);
  const rightX = Math.cos(glider.yaw);
  const rightZ = -Math.sin(glider.yaw);
  const cosB = Math.cos(glider.bankAngle);
  const sinB = Math.sin(glider.bankAngle);

  for (const side of [-1, 1]) {
    const span = side * 3.12;
    const wx = glider.position.x - fwdX * 1.32 + rightX * span * cosB;
    const wy = glider.position.y + 2.08 + span * sinB;
    const wz = glider.position.z - fwdZ * 1.32 + rightZ * span * cosB;

    const mat = new THREE.MeshBasicMaterial({
      color: glider.inThermal ? 0xffe47a : 0xe8fbff,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const streak = new THREE.Mesh(glider.streamGeo, mat);
    streak.position.set(wx, wy, wz);
    streak.rotation.y = glider.yaw;
    streak.rotation.z = -glider.bankAngle;
    glider.streamGroup.add(streak);
    glider.streamPuffs.push({ mesh: streak, age: 0, life: 0.58 });
  }
}

/**
 * Updates Wingsail Glider flight aerodynamics, canyon thermal updraft climb, wingtip trails,
 * and automatic soft ground/water touchdown back to On-Foot mode.
 */
export function updateWingsailLiftAndThermals(glider, explorer, inputState, thermalsUnlocked, dt) {
  if (!glider.active) return false;

  const pitchInput = (inputState.forward ? 1 : 0) - (inputState.backward ? 1 : 0);
  const steerInput = (inputState.left ? 1 : 0) - (inputState.right ? 1 : 0);
  const speedTrim = inputState.sprint;

  // Pitch nose down (W) to accelerate, flare nose up (S) to trade speed for glide lift
  const targetPitch = pitchInput * 0.24 + (speedTrim ? 0.08 : -0.04);
  glider.pitchAngle += (targetPitch - glider.pitchAngle) * Math.min(1, dt * 5.0);

  const targetBank = steerInput * 0.56;
  glider.bankAngle += (targetBank - glider.bankAngle) * Math.min(1, dt * 6.0);

  glider.yaw += glider.bankAngle * 1.18 * dt;

  const targetAirspeed = 16.5 + glider.pitchAngle * 19.0 + (speedTrim ? 4.2 : 0);
  glider.airspeed += (targetAirspeed - glider.airspeed) * Math.min(1, dt * 3.8);
  glider.airspeed = THREE.MathUtils.clamp(glider.airspeed, 11.5, 24.0);

  // Sample golden canyon/strait thermal updraft columns!
  const thermal = sampleCanyonThermalUpdraft(
    glider.position.x,
    glider.position.y,
    glider.position.z,
    thermalsUnlocked
  );
  glider.inThermal = thermal.inThermal;

  const naturalSink = -1.55 - Math.max(0, glider.pitchAngle) * 4.5 + (glider.pitchAngle < 0 ? 0.35 : 0);
  const targetVy = naturalSink + thermal.lift;
  glider.verticalSpeed += (targetVy - glider.verticalSpeed) * Math.min(1, dt * 4.5);

  const bound = WORLD_HALF_SIZE - 20;
  glider.position.x = THREE.MathUtils.clamp(
    glider.position.x + Math.sin(glider.yaw) * glider.airspeed * dt,
    -bound,
    bound
  );
  glider.position.z = THREE.MathUtils.clamp(
    glider.position.z + Math.cos(glider.yaw) * glider.airspeed * dt,
    -bound,
    bound
  );
  glider.position.y = Math.min(165, glider.position.y + glider.verticalSpeed * dt);

  glider.syncTransform();

  // Keep Explorer suspended cleanly in flying harness right under the Wingsail trapeze bar!
  syncExplorerInGliderHarness(glider, explorer);

  if (Math.random() < 0.85) emitWingtipWindRibbons(glider);

  for (let i = glider.streamPuffs.length - 1; i >= 0; i--) {
    const s = glider.streamPuffs[i];
    s.age += dt;
    if (s.age >= s.life) {
      glider.streamGroup.remove(s.mesh);
      glider.streamPuffs.splice(i, 1);
      continue;
    }
    const t = s.age / s.life;
    s.mesh.material.opacity = 0.65 * (1 - t);
    s.mesh.scale.x = 1 - t * 0.5;
  }

  // Soft landing check on terrain, bridge deck, or shallow shore
  const ty = sampleTerrainHeight(glider.position.x, glider.position.z);
  const surf = queryRoadAndBridgeSurface(glider.position.x, glider.position.z, ty, glider.position.y);
  const floorY = Math.max(WATER_LEVEL_Y + 0.1, surf.groundY);
  if (glider.position.y <= floorY + 0.25) {
    glider.stow();
    explorer.mesh.rotation.z = 0;
    explorer.bodyPivot.rotation.x = 0;
    if (explorer.shadowDisc) explorer.shadowDisc.visible = true;
    explorer.snapToSurface(
      ty < -0.6 ? -36 : glider.position.x,
      ty < -0.6 ? 94 : glider.position.z,
      true
    );
    return true; // Landed!
  }
  return false;
}

export function stepGliderStreamDecayWhenStowed(glider, dt) {
  for (let i = glider.streamPuffs.length - 1; i >= 0; i--) {
    const s = glider.streamPuffs[i];
    s.age += dt;
    if (s.age >= s.life) {
      glider.streamGroup.remove(s.mesh);
      glider.streamPuffs.splice(i, 1);
    } else {
      s.mesh.material.opacity = 0.65 * (1 - s.age / s.life);
    }
  }
}
