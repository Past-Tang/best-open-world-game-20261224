// Weighted third-person orbit & chase camera that frames distant horizon landmarks,
// reacts to vehicle speed/boost with dynamic FOV, and prevents terrain clipping.

import * as THREE from 'three';
import { sampleTerrainHeight } from '../world/terrain-and-biomes.js';
import { queryRoadAndBridgeSurface } from '../world/roads-trails-and-viaduct.js';

export class HorizonFramingCamera {
  constructor(aspect) {
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.4, 1850);
    this.yaw = -0.18; // Slightly negative yaw looks North-Northeast across bay, viaduct & peak
    this.pitch = 0.16; // Mild downward tilt that keeps the upper skyline & landmarks spacious!
    this.distance = 8.4;
    this.currentPos = new THREE.Vector3(-50, 29, 255);
    this.currentLook = new THREE.Vector3(-42, 26, 235);
    this.manualOrbitHoldTimer = 0;
  }

  applyOrbitDelta(deltaYaw, deltaPitch) {
    this.yaw += deltaYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaPitch, -0.14, 0.68);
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
    this.pitch = THREE.MathUtils.clamp(Math.atan2(camPos.y - lookTarget.y, horiz), -0.14, 0.68);
  }
}

export function resolveTerrainCameraOcclusion(camX, camY, camZ) {
  const ty = sampleTerrainHeight(camX, camZ);
  const surf = queryRoadAndBridgeSurface(camX, camZ, ty, camY);
  const minClearY = Math.max(0.9, surf.groundY + 1.35);
  return Math.max(camY, minClearY);
}

/**
 * Updates weighted chase/orbit camera framing for either On-Foot Explorer or Nomad 4x4 Rover.
 */
export function updateHorizonFramingCamera(camCtrl, state, dt) {
  const { isDriving, explorer, rover } = state;

  if (camCtrl.manualOrbitHoldTimer > 0) {
    camCtrl.manualOrbitHoldTimer = Math.max(0, camCtrl.manualOrbitHoldTimer - dt);
  }

  let anchorPos;
  let targetDist;
  let lookOffsetY;
  let lookAheadX = 0;
  let lookAheadZ = 0;
  let targetFov = 54;

  if (isDriving) {
    anchorPos = rover.position;
    const absSpeed = Math.abs(rover.speed);
    targetDist = 9.8 + Math.min(2.6, absSpeed * 0.085);
    lookOffsetY = 2.65;
    targetFov = 55 + Math.min(11.5, absSpeed * 0.36) + (rover.isBoosting ? 3.2 : 0);

    const fwdX = Math.sin(rover.yaw);
    const fwdZ = Math.cos(rover.yaw);
    lookAheadX = fwdX * (3.8 + rover.speed * 0.16);
    lookAheadZ = fwdZ * (3.8 + rover.speed * 0.16);

    // Smooth auto-align chase yaw behind rover velocity when player isn't actively orbiting mouse
    if (camCtrl.manualOrbitHoldTimer <= 0 && absSpeed > 1.4) {
      const desiredChaseYaw = rover.speed >= -0.5 ? rover.yaw + Math.PI : rover.yaw;
      let diff = desiredChaseYaw - camCtrl.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      camCtrl.yaw += diff * Math.min(1, dt * 3.6);

      const desiredPitch = 0.17;
      camCtrl.pitch += (desiredPitch - camCtrl.pitch) * Math.min(1, dt * 2.2);
    }
  } else {
    anchorPos = explorer.position;
    const footSpeed = Math.hypot(explorer.velocity.x, explorer.velocity.z);
    targetDist = 6.9 + Math.min(0.9, footSpeed * 0.08);
    lookOffsetY = 2.15;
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

  const posFollow = Math.min(1, dt * 9.5);
  const lookFollow = Math.min(1, dt * 11.5);
  camCtrl.currentPos.lerp(new THREE.Vector3(desiredCamX, safeCamY, desiredCamZ), posFollow);
  camCtrl.currentLook.lerp(desiredLook, lookFollow);

  camCtrl.camera.position.copy(camCtrl.currentPos);
  camCtrl.camera.lookAt(camCtrl.currentLook);
}
