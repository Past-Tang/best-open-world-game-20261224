// 4-mode weighted third-person camera (On-Foot, Nomad 4x4 Rover, Crescent Sail-Skiff,
// and Solis Wingsail Glider) framing distant horizon landmarks with terrain anti-clipping.

import * as THREE from 'three';
import { sampleTerrainHeight } from '../world/terrain-and-biomes.js';
import { queryRoadAndBridgeSurface } from '../world/roads-trails-and-viaduct.js';

export class HorizonFramingCamera {
  constructor(aspect) {
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.4, 1850);
    this.yaw = -0.18;
    this.pitch = 0.16;
    this.distance = 8.4;
    this.currentPos = new THREE.Vector3(-50, 29, 255);
    this.currentLook = new THREE.Vector3(-42, 26, 235);
    this.manualOrbitHoldTimer = 0;
  }

  applyOrbitDelta(deltaYaw, deltaPitch) {
    this.yaw += deltaYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaPitch, -0.18, 0.72);
    this.manualOrbitHoldTimer = 2.6;
  }

  setImmediatePose(camPos, lookTarget, fov = 54) {
    this.currentPos.copy(camPos);
    this.currentLook.copy(lookTarget);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(camPos);
    this.camera.lookAt(lookTarget);

    const dx = camPos.x - lookTarget.x;
    const dz = camPos.z - lookTarget.z;
    const horiz = Math.hypot(dx, dz) || 1;
    this.yaw = Math.atan2(dx, dz);
    this.pitch = THREE.MathUtils.clamp(Math.atan2(camPos.y - lookTarget.y, horiz), -0.18, 0.72);
  }
}

export function resolveTerrainCameraOcclusion(camX, camY, camZ) {
  const ty = sampleTerrainHeight(camX, camZ);
  const surf = queryRoadAndBridgeSurface(camX, camZ, ty, camY);
  const minClearY = Math.max(1.1, surf.groundY + 1.35);
  return Math.max(camY, minClearY);
}

export function updateHorizonFramingCamera(camCtrl, state, dt) {
  const { traversalMode, explorer, rover, skiff, glider } = state;

  if (camCtrl.manualOrbitHoldTimer > 0) {
    camCtrl.manualOrbitHoldTimer = Math.max(0, camCtrl.manualOrbitHoldTimer - dt);
  }

  let anchorPos = explorer.position;
  let targetDist = 6.9;
  let lookOffsetY = 2.15;
  let lookAheadX = 0;
  let lookAheadZ = 0;
  let targetFov = 54;

  const autoChaseYaw = (headingYaw, desiredPitch, rate = 3.4) => {
    if (camCtrl.manualOrbitHoldTimer > 0) return;
    let diff = headingYaw + Math.PI - camCtrl.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    camCtrl.yaw += diff * Math.min(1, dt * rate);
    camCtrl.pitch += (desiredPitch - camCtrl.pitch) * Math.min(1, dt * 2.2);
  };

  if (traversalMode === 'rover') {
    anchorPos = rover.position;
    const absSpeed = Math.abs(rover.speed);
    targetDist = 9.8 + Math.min(2.6, absSpeed * 0.085);
    lookOffsetY = 2.65;
    targetFov = 55 + Math.min(11.5, absSpeed * 0.36) + (rover.isBoosting ? 3.2 : 0);
    lookAheadX = Math.sin(rover.yaw) * (3.8 + rover.speed * 0.16);
    lookAheadZ = Math.cos(rover.yaw) * (3.8 + rover.speed * 0.16);
    if (absSpeed > 1.4) autoChaseYaw(rover.speed >= -0.5 ? rover.yaw : rover.yaw + Math.PI, 0.17);
  } else if (traversalMode === 'skiff') {
    anchorPos = skiff.position;
    const absSpeed = Math.abs(skiff.speed);
    targetDist = 12.2 + Math.min(2.8, absSpeed * 0.18);
    lookOffsetY = 3.4;
    targetFov = 56 + Math.min(8.5, absSpeed * 0.55);
    lookAheadX = Math.sin(skiff.yaw) * (4.2 + skiff.speed * 0.25);
    lookAheadZ = Math.cos(skiff.yaw) * (4.2 + skiff.speed * 0.25);
    if (absSpeed > 0.8) autoChaseYaw(skiff.yaw, 0.19, 2.8);
  } else if (traversalMode === 'glider') {
    anchorPos = glider.position;
    targetDist = 9.4;
    lookOffsetY = 1.35;
    targetFov = 58 + Math.min(9.0, (glider.airspeed - 12) * 0.7) + (glider.inThermal ? 2.5 : 0);
    lookAheadX = Math.sin(glider.yaw) * 6.5;
    lookAheadZ = Math.cos(glider.yaw) * 6.5;
    autoChaseYaw(glider.yaw, 0.22, 4.2);
  } else {
    const footSpeed = Math.hypot(explorer.velocity.x, explorer.velocity.z);
    targetDist = 6.9 + Math.min(0.9, footSpeed * 0.08);
    targetFov = 53.5 + Math.min(4.0, footSpeed * 0.32);
    lookAheadX = -Math.sin(camCtrl.yaw) * 2.4;
    lookAheadZ = -Math.cos(camCtrl.yaw) * 2.4;
  }

  camCtrl.distance += (targetDist - camCtrl.distance) * Math.min(1, dt * 6.5);
  camCtrl.camera.fov += (targetFov - camCtrl.camera.fov) * Math.min(1, dt * 5.5);
  camCtrl.camera.updateProjectionMatrix();

  const cosPitch = Math.cos(camCtrl.pitch);
  const desiredCamX = anchorPos.x + Math.sin(camCtrl.yaw) * cosPitch * camCtrl.distance;
  const desiredCamZ = anchorPos.z + Math.cos(camCtrl.yaw) * cosPitch * camCtrl.distance;
  const rawCamY = anchorPos.y + 1.45 + Math.sin(camCtrl.pitch) * camCtrl.distance;
  const safeCamY = resolveTerrainCameraOcclusion(desiredCamX, rawCamY, desiredCamZ);

  const desiredLook = new THREE.Vector3(
    anchorPos.x + lookAheadX,
    anchorPos.y + lookOffsetY,
    anchorPos.z + lookAheadZ
  );

  camCtrl.currentPos.lerp(new THREE.Vector3(desiredCamX, safeCamY, desiredCamZ), Math.min(1, dt * 9.5));
  camCtrl.currentLook.lerp(desiredLook, Math.min(1, dt * 11.5));

  camCtrl.camera.position.copy(camCtrl.currentPos);
  camCtrl.camera.lookAt(camCtrl.currentLook);
}
