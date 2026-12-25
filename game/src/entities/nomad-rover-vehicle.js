// Articulated Nomad 4x4 Expedition Rover with 4-corner spring-damper suspension lean,
// surface-dependent traction/fuel/hydro-drag physics, steering wheels, and tire dust trails.

import * as THREE from 'three';
import {
  sampleTerrainHeight,
  sampleTerrainSlopeAndNormal,
  WORLD_HALF_SIZE,
} from '../world/terrain-and-biomes.js';
import { queryRoadAndBridgeSurface } from '../world/roads-trails-and-viaduct.js';

function createTireTreadTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1c222b';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#2d3746';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(8, y, 48, 9);
    ctx.fillRect(72, y + 8, 48, 9);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}

export class NomadRoverVehicle {
  constructor(scene) {
    this.scene = scene;
    this.position = new THREE.Vector3(-41.0, 24.5, 243.4);
    this.yaw = -0.34; // Angled toward the descending Suncrest ochre switchback!
    this.speed = 0; // Longitudinal speed in m/s
    this.lateralVelocity = 0;
    this.verticalVelocity = 0;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.chassisRoll = 0;
    this.chassisPitch = 0;
    this.suspensionBounce = 0;
    this.fuel = 94;
    this.isBoosting = false;
    this.currentSlopeDeg = 2;
    this.currentSurface = {
      onBridge: false,
      groundY: 24.5,
      surfaceType: 'highway',
      surfaceLabel: 'OCHRE HIGHWAY · GRIP 100%',
      traction: 1.0,
      rollingDrag: 0.16,
    };

    this.wheelPivots = [];
    this.wheelMeshes = [];
    this.mesh = this.buildRoverMesh();
    this.scene.add(this.mesh);

    this.dustParticles = [];
    this.dustGroup = new THREE.Group();
    this.scene.add(this.dustGroup);
    this.dustGeo = new THREE.DodecahedronGeometry(0.38, 0);

    this.snapToGround(this.position.x, this.position.z, this.yaw);
  }

  buildRoverMesh() {
    const root = new THREE.Group();
    root.name = 'Nomad4x4Rover';

    const bodyAmberMat = new THREE.MeshStandardMaterial({
      color: 0xf07829,
      roughness: 0.36,
      metalness: 0.18,
    });
    const roofIvoryMat = new THREE.MeshStandardMaterial({
      color: 0xf8f2e4,
      roughness: 0.45,
    });
    const trimSlateMat = new THREE.MeshStandardMaterial({
      color: 0x222d3a,
      roughness: 0.65,
      metalness: 0.35,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7fd8ef,
      roughness: 0.16,
      metalness: 0.55,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      map: createTireTreadTexture(),
      color: 0x242c36,
      roughness: 0.82,
    });
    const rimGoldMat = new THREE.MeshStandardMaterial({
      color: 0xefc063,
      roughness: 0.32,
      metalness: 0.68,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff8d2,
      emissive: 0xffe07d,
      emissiveIntensity: 1.55,
    });
    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0xff3b2f,
      emissive: 0xd91e18,
      emissiveIntensity: 0.8,
    });

    // Subtle under-chassis ambient contact occlusion (lets real crisp directional sun shadow shine!)
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 4.2),
      new THREE.MeshBasicMaterial({
        color: 0x071019,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    root.add(shadow);

    // Suspended Chassis Group (rolls & pitches on 4-wheel springs!)
    this.chassisGroup = new THREE.Group();
    this.chassisGroup.position.y = 0.72;
    root.add(this.chassisGroup);

    // Lower armored skid-plate & rocker sill
    const underFrame = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.36, 4.35), trimSlateMat);
    underFrame.position.y = 0.12;
    underFrame.castShadow = true;
    this.chassisGroup.add(underFrame);

    // Main tangerine-amber 4x4 body tub
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.72, 4.22), bodyAmberMat);
    mainBody.position.y = 0.56;
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    this.chassisGroup.add(mainBody);

    // Sculpted hood bulge
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 1.35), bodyAmberMat);
    hood.position.set(0, 0.96, 1.28);
    hood.castShadow = true;
    this.chassisGroup.add(hood);

    // Upper cabin & crisp ivory expedition roof
    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.64, 2.25), glassMat);
    cabinGlass.position.set(0, 1.18, -0.32);
    cabinGlass.castShadow = true;
    this.chassisGroup.add(cabinGlass);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 2.38), roofIvoryMat);
    roofCap.position.set(0, 1.54, -0.34);
    roofCap.castShadow = true;
    this.chassisGroup.add(roofCap);

    // Pillars & Expedition Roof Rack with cargo crates & survey radar dish
    const rackRail = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 2.05), trimSlateMat);
    rackRail.position.set(0, 1.67, -0.36);
    this.chassisGroup.add(rackRail);

    const cargoBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.28, 1.18),
      new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.55 })
    );
    cargoBox.position.set(-0.38, 1.84, -0.45);
    cargoBox.castShadow = true;
    this.chassisGroup.add(cargoBox);

    const radarDish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.12, 0.24, 12),
      roofIvoryMat
    );
    radarDish.position.set(0.46, 1.88, -0.2);
    radarDish.rotation.x = 0.35;
    radarDish.castShadow = true;

    const jerryCan = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.42, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xc9382b, roughness: 0.48 })
    );
    jerryCan.position.set(0.54, 1.86, -0.92);
    jerryCan.castShadow = true;

    const sideAwning = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 2.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x425669, roughness: 0.6 })
    );
    sideAwning.rotation.x = Math.PI / 2;
    sideAwning.position.set(-0.96, 1.66, -0.35);
    this.chassisGroup.add(radarDish, jerryCan, sideAwning);

    // Stylized External Tubular Steel Roll-Cage & Twin Roof Spotlight Pods!
    for (const sx of [-0.97, 0.97]) {
      const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 7), trimSlateMat);
      aPillar.position.set(sx, 1.24, 0.82);
      aPillar.rotation.x = -0.22;
      const cPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.86, 7), trimSlateMat);
      cPillar.position.set(sx, 1.24, -1.46);
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.35, 7), trimSlateMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(sx, 1.64, -0.34);
      const rockSlider = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.95, 7), trimSlateMat);
      rockSlider.rotation.x = Math.PI / 2;
      rockSlider.position.set(sx * 1.12, 0.22, 0.02);
      this.chassisGroup.add(aPillar, cPillar, topBar, rockSlider);
    }
    const roofLightBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 0.14), trimSlateMat);
    roofLightBar.position.set(0, 1.68, 0.78);
    this.chassisGroup.add(roofLightBar);
    for (const lx of [-0.52, -0.18, 0.18, 0.52]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.14, 10), headlightMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(lx, 1.75, 0.84);
      this.chassisGroup.add(pod);
    }

    // Front bullbar, twin glowing headlights & warm volumetric headlight beams (brighten dynamically at dusk!)
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.42, 0.28), trimSlateMat);
    bullbar.position.set(0, 0.38, 2.2);
    bullbar.castShadow = true;
    this.chassisGroup.add(bullbar);

    const beamConeMat = new THREE.MeshBasicMaterial({
      color: 0xffe9a6,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.headlightBeamMat = beamConeMat;
    this.headlightMat = headlightMat;

    for (const side of [-0.72, 0.72]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), headlightMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(side, 0.64, 2.13);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 6.2, 12, 1, true), beamConeMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(side, 0.52, 5.2);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.1), this.taillightMat);
      tail.position.set(side, 0.64, -2.13);
      this.chassisGroup.add(lamp, cone, tail);
    }

    // Rear-mounted full-size spare tire
    const spareGroup = new THREE.Group();
    spareGroup.position.set(0, 0.88, -2.26);
    const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.32, 16), tireMat);
    spareTire.rotation.x = Math.PI / 2;
    const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 12), rimGoldMat);
    spareRim.rotation.x = Math.PI / 2;
    spareGroup.add(spareTire, spareRim);
    this.chassisGroup.add(spareGroup);

    // 4 Articulated Off-Road Wheels with Fender Flares
    const wheelOffsets = [
      { x: -1.12, z: 1.36, isFront: true },
      { x: 1.12, z: 1.36, isFront: true },
      { x: -1.12, z: -1.34, isFront: false },
      { x: 1.12, z: -1.34, isFront: false },
    ];

    for (const w of wheelOffsets) {
      // Fender flare attached to chassis
      const flare = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 1.12), trimSlateMat);
      flare.position.set(w.x * 0.92, 0.36, w.z);
      this.chassisGroup.add(flare);

      // Wheel steer/suspension pivot attached to root
      const steerPivot = new THREE.Group();
      steerPivot.position.set(w.x, 0.52, w.z);
      root.add(steerPivot);

      const spinGroup = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 18), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.44, 10), rimGoldMat);
      rim.rotation.z = Math.PI / 2;

      const lugBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), trimSlateMat);
      spinGroup.add(tire, rim, lugBar);
      steerPivot.add(spinGroup);

      this.wheelPivots.push({ pivot: steerPivot, baseX: w.x, baseZ: w.z, isFront: w.isFront });
      this.wheelMeshes.push(spinGroup);
    }

    return root;
  }

  snapToGround(x, z, yaw = this.yaw, preferBridge = true) {
    const ty = sampleTerrainHeight(x, z);
    const probeY = preferBridge ? 999 : ty + 2.5;
    const surf = queryRoadAndBridgeSurface(x, z, ty, probeY);
    this.position.set(x, surf.groundY, z);
    this.yaw = yaw;
    this.speed = 0;
    this.lateralVelocity = 0;
    this.verticalVelocity = 0;
    this.currentSurface = surf;
    this.alignToGroundSlope(1.0);
  }

  alignToGroundSlope(blend = 0.2) {
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const sampleWheelY = (wx, wz) => {
      const ty = sampleTerrainHeight(wx, wz);
      const s = queryRoadAndBridgeSurface(wx, wz, ty, this.position.y + 1.5);
      return Math.max(-0.62, s.groundY);
    };

    const frontY = sampleWheelY(this.position.x + fwdX * 1.5, this.position.z + fwdZ * 1.5);
    const backY = sampleWheelY(this.position.x - fwdX * 1.5, this.position.z - fwdZ * 1.5);
    const rightY = sampleWheelY(this.position.x + rightX * 1.1, this.position.z + rightZ * 1.1);
    const leftY = sampleWheelY(this.position.x - rightX * 1.1, this.position.z - rightZ * 1.1);

    const groundPitch = -Math.atan2(frontY - backY, 3.0);
    const groundRoll = Math.atan2(leftY - rightY, 2.2);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.order = 'YXZ';
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.x += (groundPitch - this.mesh.rotation.x) * blend;
    this.mesh.rotation.z += (groundRoll - this.mesh.rotation.z) * blend;
  }
}

export function computeSurfaceTractionAndDrag(rover) {
  const ty = sampleTerrainHeight(rover.position.x, rover.position.z);
  const surf = queryRoadAndBridgeSurface(
    rover.position.x,
    rover.position.z,
    ty,
    rover.position.y
  );
  const { slopeDeg } = sampleTerrainSlopeAndNormal(rover.position.x, rover.position.z);
  rover.currentSurface = surf;
  rover.currentSlopeDeg = surf.onBridge ? 3 : Math.round(slopeDeg);
  return { surf, slopeDeg, terrainY: ty };
}

export function emitRoverTireDustAndTrails(rover, count = 2, isWaterSpray = false) {
  const fwdX = Math.sin(rover.yaw);
  const fwdZ = Math.cos(rover.yaw);
  const rightX = Math.cos(rover.yaw);
  const rightZ = -Math.sin(rover.yaw);

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1.05 : 1.05;
    const wx = rover.position.x - fwdX * 1.55 + rightX * side + (Math.random() - 0.5) * 0.35;
    const wz = rover.position.z - fwdZ * 1.55 + rightZ * side + (Math.random() - 0.5) * 0.35;
    const mat = new THREE.MeshBasicMaterial({
      color: isWaterSpray ? 0xbafaff : rover.isBoosting ? 0xffcb74 : 0xe5c596,
      transparent: true,
      opacity: isWaterSpray ? 0.72 : 0.54,
    });
    const puff = new THREE.Mesh(rover.dustGeo, mat);
    puff.position.set(wx, rover.position.y + 0.38, wz);
    const baseScale = 0.55 + Math.random() * 0.45;
    puff.scale.setScalar(baseScale);
    rover.dustGroup.add(puff);
    rover.dustParticles.push({
      mesh: puff,
      age: 0,
      life: 0.62 + Math.random() * 0.25,
      vx: -fwdX * 2.2 + (Math.random() - 0.5) * 1.4,
      vy: (isWaterSpray ? 2.4 : 1.45) + Math.random() * 0.9,
      vz: -fwdZ * 2.2 + (Math.random() - 0.5) * 1.4,
      startScale: baseScale,
    });
  }
}

function stepRoverParticles(rover, dt) {
  for (let i = rover.dustParticles.length - 1; i >= 0; i--) {
    const p = rover.dustParticles[i];
    p.age += dt;
    if (p.age >= p.life) {
      rover.dustGroup.remove(p.mesh);
      rover.dustParticles.splice(i, 1);
      continue;
    }
    const t = p.age / p.life;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.scale.setScalar(p.startScale * (1 + t * 2.1));
    p.mesh.material.opacity = 0.55 * (1 - t);
  }
}

/**
 * Steps 4-wheel vehicle physics, suspension roll/pitch lean, bridge curb containment,
 * steep alpine slope stall trade-off, and dust/spray particle emission.
 */
export function updateVehiclePhysicsAndSuspension(rover, inputState, isOccupied, dt) {
  const { surf, slopeDeg, terrainY } = computeSurfaceTractionAndDrag(rover);

  const throttle = isOccupied ? (inputState.forward ? 1 : 0) - (inputState.backward ? 1 : 0) : 0;
  const steerInput = isOccupied ? (inputState.left ? 1 : 0) - (inputState.right ? 1 : 0) : 0;
  const handbrake = isOccupied ? inputState.jumpHeld : true;
  const wantsBoost = isOccupied && inputState.sprint && throttle > 0 && rover.fuel > 3;

  rover.isBoosting = wantsBoost;
  if (wantsBoost) {
    rover.fuel = Math.max(0, rover.fuel - dt * 4.5);
  } else if (Math.abs(throttle) > 0) {
    rover.fuel = Math.max(0, rover.fuel - dt * 0.75 * (1 + surf.rollingDrag));
  } else {
    // Solar expedition trickle-recharge while parked!
    rover.fuel = Math.min(100, rover.fuel + dt * 1.4);
  }

  // Smooth steering wheel response attenuated slightly at top highway speed for stability
  const speedRatio = Math.min(1, Math.abs(rover.speed) / 26);
  const maxSteer = 0.52 * (1 - speedRatio * 0.34);
  rover.steerAngle += (steerInput * maxSteer - rover.steerAngle) * Math.min(1, dt * 8.5);

  // Engine drive force modulated by surface traction & turbo boost
  const engineForce = throttle * (throttle > 0 ? (wantsBoost ? 28.5 : 20.5) : 14.0) * surf.traction;

  // Longitudinal uphill/downhill gravity pull (stalls 4x4 above ~30 deg alpine stairs!)
  const fwdX = Math.sin(rover.yaw);
  const fwdZ = Math.cos(rover.yaw);
  let slopePull = 0;
  if (!surf.onBridge) {
    const hAhead = sampleTerrainHeight(rover.position.x + fwdX * 2.0, rover.position.z + fwdZ * 2.0);
    const hBehind = sampleTerrainHeight(rover.position.x - fwdX * 2.0, rover.position.z - fwdZ * 2.0);
    const gradeSin = (hAhead - hBehind) / 4.0;
    const steepPenalty = slopeDeg > 28 ? 1.85 : 1.0;
    slopePull = -gradeSin * 21.5 * steepPenalty;
  }

  rover.speed += (engineForce + slopePull) * dt;

  // Rolling resistance & aerodynamic drag
  const dragCoeff = handbrake ? 4.8 : 0.48 + surf.rollingDrag * 1.35;
  rover.speed *= Math.max(0, 1 - dragCoeff * dt);

  const topCap = wantsBoost ? 28.0 : 23.5;
  rover.speed = Math.max(-11.5, Math.min(topCap, rover.speed));
  if (!isOccupied && Math.abs(rover.speed) < 0.15) rover.speed = 0;

  // Turning angular velocity & subtle lateral drift slip
  const turnRate = rover.steerAngle * (rover.speed / 3.15) * (handbrake ? 1.32 : 1.0);
  rover.yaw += turnRate * dt;

  const targetLateral = -turnRate * rover.speed * (handbrake || surf.traction < 0.85 ? 0.16 : 0.05);
  rover.lateralVelocity += (targetLateral - rover.lateralVelocity) * Math.min(1, dt * 6.5);

  const rightX = Math.cos(rover.yaw);
  const rightZ = -Math.sin(rover.yaw);
  const bound = WORLD_HALF_SIZE - 20;

  let nextX = rover.position.x + (fwdX * rover.speed + rightX * rover.lateralVelocity) * dt;
  let nextZ = rover.position.z + (fwdZ * rover.speed + rightZ * rover.lateralVelocity) * dt;
  nextX = Math.max(-bound, Math.min(bound, nextX));
  nextZ = Math.max(-bound, Math.min(bound, nextZ));

  // Keep rover safely inside Helios Span Viaduct stone parapet guardrails while on the bridge
  if (surf.onBridge && surf.lateralDist > surf.bridgeHalfWidth - 0.5) {
    const pushBackX = (surf.bridgeCenterX - nextX) * 0.24;
    const pushBackZ = (surf.bridgeCenterZ - nextZ) * 0.24;
    nextX += pushBackX;
    nextZ += pushBackZ;
    rover.speed *= 0.92;
  }

  // Prevent driving into deep water (> 0.9m deep), while allowing shallow turquoise sandbar fords!
  const nextTerrainY = sampleTerrainHeight(nextX, nextZ);
  const nextSurf = queryRoadAndBridgeSurface(nextX, nextZ, nextTerrainY, rover.position.y);
  if (!nextSurf.onBridge && nextTerrainY < -0.95) {
    rover.speed *= -0.35;
  } else {
    rover.position.x = nextX;
    rover.position.z = nextZ;
  }

  // Vertical ground/deck tracking
  const targetGroundY = Math.max(-0.62, nextSurf.groundY);
  if (rover.position.y <= targetGroundY + 0.08) {
    rover.position.y = targetGroundY;
    rover.verticalVelocity = 0;
  } else {
    rover.verticalVelocity -= 22.0 * dt;
    rover.position.y = Math.max(targetGroundY, rover.position.y + rover.verticalVelocity * dt);
  }

  // 4-Corner Suspension Roll & Acceleration Squat / Brake Dive!
  const targetRoll = THREE.MathUtils.clamp(turnRate * rover.speed * 0.018, -0.17, 0.17);
  const targetPitch = THREE.MathUtils.clamp(
    (handbrake && Math.abs(rover.speed) > 2 ? 0.075 : 0) - throttle * 0.048,
    -0.11,
    0.11
  );
  rover.chassisRoll += (targetRoll - rover.chassisRoll) * Math.min(1, dt * 9.0);
  rover.chassisPitch += (targetPitch - rover.chassisPitch) * Math.min(1, dt * 8.5);
  rover.suspensionBounce += dt * (4 + Math.abs(rover.speed) * 0.85);

  const offroadJiggle =
    !nextSurf.onBridge && nextSurf.surfaceType !== 'highway'
      ? Math.sin(rover.suspensionBounce * 2.4) * Math.min(0.045, Math.abs(rover.speed) * 0.003)
      : 0;

  rover.chassisGroup.rotation.z = rover.chassisRoll;
  rover.chassisGroup.rotation.x = rover.chassisPitch;
  rover.chassisGroup.position.y = 0.72 + offroadJiggle;

  // Taillight brake glow
  rover.taillightMat.emissiveIntensity = handbrake || throttle < 0 ? 1.85 : 0.65;

  // Spin & steer all 4 wheels + individual wheel suspension travel
  rover.wheelSpin += (rover.speed / 0.52) * dt;
  for (let i = 0; i < rover.wheelPivots.length; i++) {
    const wp = rover.wheelPivots[i];
    wp.pivot.rotation.y = wp.isFront ? rover.steerAngle : 0;
    const wheelJiggle =
      offroadJiggle * (i % 2 === 0 ? 1 : -1) - wp.baseX * Math.sin(rover.chassisRoll) * 0.35;
    wp.pivot.position.y = 0.52 + wheelJiggle;
    rover.wheelMeshes[i].rotation.x = rover.wheelSpin;
  }

  rover.alignToGroundSlope(Math.min(1, dt * 11.0));

  // Emit golden tire dust or turquoise sandbar water spray when moving at speed or drifting
  const inWaterFord = !nextSurf.onBridge && terrainY < 0.05;
  const shouldEmitDust =
    Math.abs(rover.speed) > 4.8 &&
    (inWaterFord ||
      handbrake ||
      wantsBoost ||
      Math.abs(rover.steerAngle) > 0.18 ||
      nextSurf.surfaceType !== 'highway');
  if (shouldEmitDust && Math.random() < Math.min(0.95, Math.abs(rover.speed) * 0.06)) {
    emitRoverTireDustAndTrails(rover, wantsBoost || handbrake ? 2 : 1, inWaterFord);
  }

  stepRoverParticles(rover, dt);
}
