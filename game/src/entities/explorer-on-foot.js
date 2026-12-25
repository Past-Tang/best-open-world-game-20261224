// Articulated 3D explorer character with weighted momentum, sprint stamina, jump arc,
// steep alpine climb traction (up to 48 deg slopes), and footstep dust puffs.

import * as THREE from 'three';
import {
  sampleTerrainHeight,
  sampleTerrainSlopeAndNormal,
  WORLD_HALF_SIZE,
} from '../world/terrain-and-biomes.js';
import { queryRoadAndBridgeSurface } from '../world/roads-trails-and-viaduct.js';

export class ExplorerOnFoot {
  constructor(scene) {
    this.scene = scene;
    this.position = new THREE.Vector3(-47.6, 24.5, 246.4);
    this.velocity = new THREE.Vector3();
    this.yaw = 0.28; // Facing North-Northeast toward Helios Viaduct & Rover
    this.onGround = true;
    this.stamina = 100;
    this.stridePhase = 0;
    this.stepSoundTimer = 0;
    this.currentSurface = {
      surfaceLabel: 'OCHRE HIGHWAY · GRIP 100%',
      surfaceType: 'highway',
      groundY: 24.5,
      traction: 1.0,
    };
    this.currentSlopeDeg = 2;

    this.mesh = this.buildExplorerCharacterMesh();
    this.scene.add(this.mesh);

    this.dustPuffs = [];
    this.dustGroup = new THREE.Group();
    this.scene.add(this.dustGroup);
    this.dustGeo = new THREE.SphereGeometry(0.24, 7, 6);
    this.dustMat = new THREE.MeshBasicMaterial({
      color: 0xead8b8,
      transparent: true,
      opacity: 0.55,
    });

    this.snapToSurface(this.position.x, this.position.z);
  }

  buildExplorerCharacterMesh() {
    const root = new THREE.Group();
    root.name = 'ExplorerCharacter';

    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x1d70b8, roughness: 0.55 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xffbf47, roughness: 0.42 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x283442, roughness: 0.78 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x8b4e24, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c39c, roughness: 0.65 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0xd97324, roughness: 0.6 });
    const cyanTipMat = new THREE.MeshStandardMaterial({
      color: 0x52fff0,
      emissive: 0x24d6c6,
      emissiveIntensity: 1.1,
    });

    // Subtle AO disc so real crisp directional sun shadow dominates on road & stone terrace
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 16),
      new THREE.MeshBasicMaterial({
        color: 0x09131d,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.04;
    root.add(shadowDisc);
    this.shadowDisc = shadowDisc;

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    this.bodyPivot = bodyPivot;

    // Articulated Left & Right Legs
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.2, 0.86, 0);
    const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.68, 8), pantsMat);
    lThigh.position.y = -0.34;
    lThigh.castShadow = true;
    const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.38), bootMat);
    lBoot.position.set(0, -0.74, 0.05);
    lBoot.castShadow = true;
    this.leftLeg.add(lThigh, lBoot);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.2, 0.86, 0);
    const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.68, 8), pantsMat);
    rThigh.position.y = -0.34;
    rThigh.castShadow = true;
    const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.38), bootMat);
    rBoot.position.set(0, -0.74, 0.05);
    rBoot.castShadow = true;
    this.rightLeg.add(rThigh, rBoot);

    bodyPivot.add(this.leftLeg, this.rightLeg);

    // Sculpted Stylized Explorer Tunic, Cross-Body Sash, Wide Sun-Brim Hat & Fluttering Golden Cape!
    const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.46, 14), jacketMat);
    tunicSkirt.position.y = 0.96;
    tunicSkirt.castShadow = true;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.56, 14), jacketMat);
    torso.position.y = 1.38;
    torso.castShadow = true;
    const sashBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.11, 14), bootMat);
    sashBelt.position.y = 1.14;
    const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), goldTrimMat);
    beltBuckle.position.set(0, 1.14, 0.29);
    bodyPivot.add(tunicSkirt, torso, sashBelt, beltBuckle);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.085, 10, 18), goldTrimMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.63;
    bodyPivot.add(scarf);

    // Animated Fluttering Saffron-Gold Survey Cape streaming behind the shoulders!
    const capeGeo = new THREE.PlaneGeometry(0.68, 0.96, 5, 7);
    capeGeo.translate(0, -0.48, 0);
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0xf6a628,
      emissive: 0x6e3908,
      emissiveIntensity: 0.18,
      roughness: 0.52,
      side: THREE.DoubleSide,
    });
    this.capeGeo = capeGeo;
    this.capeBasePos = Float32Array.from(capeGeo.attributes.position.array);
    this.surveyCape = new THREE.Mesh(capeGeo, capeMat);
    this.surveyCape.position.set(0, 1.59, -0.22);
    this.surveyCape.rotation.x = 0.24;
    this.surveyCape.castShadow = true;
    bodyPivot.add(this.surveyCape);

    // Warm Glowing Brass Belt Lantern on Left Hip
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b8,
      emissive: 0xffad32,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const hipLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.2, 8), lanternMat);
    hipLantern.position.set(-0.34, 1.05, 0.08);
    this.hipLanternMat = lanternMat;
    bodyPivot.add(hipLantern);

    // Head & Sculpted Wide Sun-Brim Cartographer Hat with Crimson Ribbon & Feather Pin
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 12), skinMat);
    head.castShadow = true;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.22, 14), pantsMat);
    hatCrown.position.y = 0.16;
    const hatRibbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.265, 0.06, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9482e, roughness: 0.5 })
    );
    hatRibbon.position.y = 0.095;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.035, 18), goldTrimMat);
    hatBrim.position.y = 0.07;
    hatBrim.rotation.x = -0.06;
    const featherPin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 5), cyanTipMat);
    featherPin.position.set(0.22, 0.24, -0.06);
    featherPin.rotation.z = -0.35;
    headGroup.add(head, hatCrown, hatRibbon, hatBrim, featherPin);
    bodyPivot.add(headGroup);

    // Articulated Arms
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.42, 1.54, 0);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.62, 8), jacketMat);
    lSleeve.position.y = -0.28;
    lSleeve.castShadow = true;
    this.leftArm.add(lSleeve);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.42, 1.54, 0);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.62, 8), jacketMat);
    rSleeve.position.y = -0.28;
    rSleeve.castShadow = true;
    this.rightArm.add(rSleeve);

    bodyPivot.add(this.leftArm, this.rightArm);

    // Cartographer Field Backpack + Rolled Map Cylinder + Glowing Astrolabe Survey Staff
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 1.35, -0.26);
    const mainPack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.24), packMat);
    mainPack.castShadow = true;
    const mapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.58, 10), goldTrimMat);
    mapRoll.rotation.z = Math.PI / 2;
    mapRoll.position.set(0, 0.33, 0);

    const antennaWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 6), pantsMat);
    antennaWhip.position.set(-0.22, 0.58, -0.02);
    const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16), goldTrimMat);
    staffRing.position.set(-0.22, 0.96, -0.02);
    const antennaBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), cyanTipMat);
    antennaBeacon.position.set(-0.22, 0.96, -0.02);
    this.antennaBeacon = antennaBeacon;

    // Folded saffron-gold Wingsail Glider tubes strapped diagonally across backpack
    this.foldedWingsail = new THREE.Group();
    for (const side of [-1, 1]) {
      const wingTube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.02, 7), goldTrimMat);
      wingTube.position.set(side * 0.21, 0.08, -0.14);
      wingTube.rotation.z = side * 0.24;
      this.foldedWingsail.add(wingTube);
    }

    packGroup.add(mainPack, mapRoll, antennaWhip, staffRing, antennaBeacon, this.foldedWingsail);
    bodyPivot.add(packGroup);

    this.capePhase = 1.15;
    this.updateCapeWave(0, 2.2);

    return root;
  }

  updateCapeWave(dt, planarSpeed = 0) {
    if (!this.capeGeo || !this.surveyCape) return;
    this.capePhase += dt * (3.6 + planarSpeed * 0.85);
    const pos = this.capeGeo.attributes.position;
    const base = this.capeBasePos;
    const billow = 0.22 + Math.min(0.48, planarSpeed * 0.055);
    this.surveyCape.rotation.x = billow;

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1]; // 0 at shoulders -> -0.96 at hem
      const drop = Math.min(1, -by / 0.96);
      const waveZ =
        Math.sin(this.capePhase - drop * 3.4 + bx * 2.2) * (0.05 + drop * (0.11 + planarSpeed * 0.012)) -
        drop * drop * 0.14;
      const swayX = Math.cos(this.capePhase * 0.7 - drop * 2.1) * drop * 0.045;
      pos.setXYZ(i, bx + swayX, by, waveZ);
    }
    pos.needsUpdate = true;
    this.capeGeo.computeVertexNormals();
  }

  snapToSurface(x, z, preferBridge = true) {
    const ty = sampleTerrainHeight(x, z);
    const probeY = preferBridge ? 999 : ty + 2.0;
    const surf = queryRoadAndBridgeSurface(x, z, ty, probeY);
    this.position.set(x, Math.max(-0.55, surf.groundY), z);
    this.velocity.set(0, 0, 0);
    this.currentSurface = surf;
    this.syncTransform();
  }

  setVisible(visible) {
    this.mesh.visible = visible;
  }

  syncTransform() {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
  }
}

export function spawnFootstepDustPuffs(explorer, count = 1) {
  for (let i = 0; i < count; i++) {
    const puff = new THREE.Mesh(explorer.dustGeo, explorer.dustMat.clone());
    puff.position.set(
      explorer.position.x + (Math.random() - 0.5) * 0.4,
      explorer.position.y + 0.16,
      explorer.position.z + (Math.random() - 0.5) * 0.4
    );
    explorer.dustGroup.add(puff);
    explorer.dustPuffs.push({
      mesh: puff,
      age: 0,
      life: 0.48,
      vy: 0.6 + Math.random() * 0.4,
    });
  }
}

export function animateExplorerStrideAndPack(explorer, dt, planarSpeed, isSprinting) {
  if (planarSpeed > 0.25 && explorer.onGround) {
    const rate = isSprinting ? 13.5 : 9.2;
    explorer.stridePhase += dt * rate * Math.min(1.35, planarSpeed / 5.5);
    const swing = Math.sin(explorer.stridePhase) * Math.min(0.75, planarSpeed * 0.11);
    explorer.leftLeg.rotation.x = swing;
    explorer.rightLeg.rotation.x = -swing;
    explorer.leftArm.rotation.x = -swing * 0.85;
    explorer.rightArm.rotation.x = swing * 0.85;
    explorer.bodyPivot.position.y = Math.abs(Math.cos(explorer.stridePhase)) * 0.07;
    explorer.bodyPivot.rotation.x = Math.min(0.22, planarSpeed * 0.022 + explorer.currentSlopeDeg * 0.004);
  } else {
    explorer.leftLeg.rotation.x *= 0.84;
    explorer.rightLeg.rotation.x *= 0.84;
    explorer.leftArm.rotation.x *= 0.84;
    explorer.rightArm.rotation.x *= 0.84;
    explorer.bodyPivot.position.y *= 0.85;
    explorer.bodyPivot.rotation.x *= 0.85;
  }

  explorer.updateCapeWave(dt, planarSpeed);

  // Update footstep dust particles
  for (let i = explorer.dustPuffs.length - 1; i >= 0; i--) {
    const p = explorer.dustPuffs[i];
    p.age += dt;
    if (p.age >= p.life) {
      explorer.dustGroup.remove(p.mesh);
      explorer.dustPuffs.splice(i, 1);
      continue;
    }
    const t = p.age / p.life;
    p.mesh.position.y += p.vy * dt;
    p.mesh.scale.setScalar(0.7 + t * 1.4);
    p.mesh.material.opacity = 0.5 * (1 - t);
  }
}

/**
 * Updates weighted third-person foot movement, jump physics, and steep alpine trail climbing.
 */
export function updateFootLocomotionAndClimb(explorer, inputState, cameraYaw, dt, audio) {
  const moveForward = (inputState.forward ? 1 : 0) - (inputState.backward ? 1 : 0);
  const moveRight = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);

  let wishX = 0;
  let wishZ = 0;
  const hasInput = moveForward !== 0 || moveRight !== 0;

  if (hasInput) {
    // Camera yaw defines where the camera sits around the target; forward look direction is (-sin(yaw), -cos(yaw))
    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    wishX = fwdX * moveForward + rightX * moveRight;
    wishZ = fwdZ * moveForward + rightZ * moveRight;
    const len = Math.hypot(wishX, wishZ) || 1;
    wishX /= len;
    wishZ /= len;
  }

  const wantsSprint = inputState.sprint && hasInput && explorer.stamina > 6;
  if (wantsSprint) {
    explorer.stamina = Math.max(0, explorer.stamina - dt * 18);
  } else {
    explorer.stamina = Math.min(100, explorer.stamina + dt * 22);
  }

  const { normal, slopeDeg } = sampleTerrainSlopeAndNormal(explorer.position.x, explorer.position.z);
  explorer.currentSlopeDeg = explorer.currentSurface.onBridge ? 2 : Math.round(slopeDeg);

  // Explorer can climb steep 48 deg alpine trails where 4x4 tires lose grip, with realistic uphill effort
  const climbFactor = explorer.currentSurface.onBridge
    ? 1.0
    : slopeDeg > 49
      ? 0.25
      : 1.0 - Math.max(0, slopeDeg - 16) * 0.011;

  const waterWadingFactor = explorer.position.y < -0.15 ? 0.65 : 1.0;
  const maxSpeed = (wantsSprint ? 9.6 : 6.1) * climbFactor * waterWadingFactor;

  const targetVx = wishX * maxSpeed;
  const targetVz = wishZ * maxSpeed;
  const accel = explorer.onGround ? (hasInput ? 18.0 : 12.5) : 5.5;
  const blend = Math.min(1, accel * dt);

  explorer.velocity.x += (targetVx - explorer.velocity.x) * blend;
  explorer.velocity.z += (targetVz - explorer.velocity.z) * blend;

  // Slide down ultra-steep sheer cliffs (> 50 deg)
  if (!explorer.currentSurface.onBridge && slopeDeg > 50 && explorer.onGround) {
    explorer.velocity.x += normal.x * 11 * dt;
    explorer.velocity.z += normal.z * 11 * dt;
  }

  if (inputState.jumpPressed && explorer.onGround) {
    explorer.velocity.y = 7.6;
    explorer.onGround = false;
    spawnFootstepDustPuffs(explorer, 3);
    if (audio) audio.playFootstepImpact(true);
  }

  explorer.velocity.y -= 20.5 * dt;

  const bound = WORLD_HALF_SIZE - 18;
  explorer.position.x = Math.max(-bound, Math.min(bound, explorer.position.x + explorer.velocity.x * dt));
  explorer.position.z = Math.max(-bound, Math.min(bound, explorer.position.z + explorer.velocity.z * dt));
  explorer.position.y += explorer.velocity.y * dt;

  const terrainY = sampleTerrainHeight(explorer.position.x, explorer.position.z);
  const surf = queryRoadAndBridgeSurface(
    explorer.position.x,
    explorer.position.z,
    terrainY,
    explorer.position.y
  );
  explorer.currentSurface = surf;

  // Prevent wading into deep open ocean beyond chest depth (-0.85m)
  const floorY = Math.max(-0.85, surf.groundY);
  if (explorer.position.y <= floorY) {
    explorer.position.y = floorY;
    explorer.velocity.y = 0;
    explorer.onGround = true;
  } else {
    explorer.onGround = false;
  }

  if (terrainY < -1.15 && !surf.onBridge) {
    // Gently push back onto shallow shoal
    explorer.velocity.x *= -0.35;
    explorer.velocity.z *= -0.35;
  }

  const planarSpeed = Math.hypot(explorer.velocity.x, explorer.velocity.z);
  if (planarSpeed > 0.35) {
    const desiredYaw = Math.atan2(explorer.velocity.x, explorer.velocity.z);
    let diff = desiredYaw - explorer.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    explorer.yaw += diff * Math.min(1, dt * 12.0);
  }

  explorer.stepSoundTimer -= dt * (wantsSprint ? 1.45 : 1.0);
  if (explorer.onGround && planarSpeed > 1.2 && explorer.stepSoundTimer <= 0) {
    explorer.stepSoundTimer = 0.38;
    spawnFootstepDustPuffs(explorer, 1);
    if (audio) audio.playFootstepImpact(false);
  }

  animateExplorerStrideAndPack(explorer, dt, planarSpeed, wantsSprint);
  explorer.syncTransform();
}
