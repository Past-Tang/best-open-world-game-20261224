// Playable Crescent Lateen Sail-Skiff with wind-point efficiency, hull heel physics,
// sun-emblem billowed canvas sail, articulated rudder, and 3D white V-wake foam trails.

import * as THREE from 'three';
import { sampleTerrainHeight, WATER_LEVEL_Y, WORLD_HALF_SIZE } from '../world/terrain-and-biomes.js';
import { sampleTradeWindAndGustVector } from '../world/wind-currents-and-harbour.js';

function createSunEmblemSailTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fbf4e2';
  ctx.fillRect(0, 0, 256, 256);

  // Warm coral-terracotta nautical stripes
  ctx.fillStyle = '#d95334';
  ctx.fillRect(0, 22, 256, 20);
  ctx.fillRect(0, 212, 256, 24);

  // Canvas seam lines
  ctx.strokeStyle = 'rgba(120, 86, 48, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 48; y < 210; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Golden Solstice Crown compass-sun emblem in center of sail
  ctx.fillStyle = '#f2a92c';
  ctx.beginPath();
  ctx.arc(118, 128, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c94b2c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(118, 128, 44, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CrescentSailSkiff {
  constructor(scene) {
    this.scene = scene;
    // Moored right off the seaward end of Crescent Harbour Village Pier (-60.5, 49.0), bow pointing out to sea
    this.position = new THREE.Vector3(-60.5, WATER_LEVEL_Y + 0.08, 49.0);
    this.yaw = -2.22; // Pointing WNW out toward Solis Coral Atoll with sunlit broadside sail!
    this.speed = 0; // m/s (1 m/s = 1.944 knots)
    this.rudderAngle = 0;
    this.heelAngle = 0;
    this.pitchBob = 0;
    this.sailTrim = 0.52;
    this.isBoosting = false;
    this.windEfficiency = 1.0;

    this.mesh = this.buildSailSkiffMesh();
    this.scene.add(this.mesh);

    this.foamPuffs = [];
    this.foamGroup = new THREE.Group();
    this.scene.add(this.foamGroup);
    this.foamGeo = new THREE.DodecahedronGeometry(0.36, 0);

    this.syncTransform(0);
  }

  buildSailSkiffMesh() {
    const root = new THREE.Group();
    root.name = 'CrescentSailSkiff';

    const hullTeakMat = new THREE.MeshStandardMaterial({ color: 0x8d4326, roughness: 0.56 });
    const trimIvoryMat = new THREE.MeshStandardMaterial({ color: 0xf8f1e0, roughness: 0.48 });
    const coralStripeMat = new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.48 });
    const sparWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3f21, roughness: 0.72 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b8,
      emissive: 0xffb838,
      emissiveIntensity: 1.4,
    });
    const sailTex = createSunEmblemSailTexture();
    const sailMat = new THREE.MeshStandardMaterial({
      map: sailTex,
      emissive: 0xffe6b8,
      emissiveMap: sailTex,
      emissiveIntensity: 0.28,
      roughness: 0.54,
      side: THREE.DoubleSide,
    });

    this.hullPivot = new THREE.Group();
    root.add(this.hullPivot);

    // Sculpted hull body, tapered bow, ivory gunwales & thwarts
    const keelHull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.85, 5.6), hullTeakMat);
    keelHull.position.y = 0.42;
    keelHull.castShadow = true;
    keelHull.receiveShadow = true;

    const bowCone = new THREE.Mesh(new THREE.ConeGeometry(1.22, 2.35, 4), hullTeakMat);
    bowCone.rotation.x = Math.PI / 2;
    bowCone.rotation.z = Math.PI / 4;
    bowCone.position.set(0, 0.48, 3.85);
    bowCone.castShadow = true;

    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.18, 5.75), trimIvoryMat);
    gunwale.position.y = 0.86;

    const coralBand = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.16, 5.66), coralStripeMat);
    coralBand.position.y = 0.68;

    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.4, 7), sparWoodMat);
    bowsprit.rotation.x = Math.PI / 2 - 0.18;
    bowsprit.position.set(0, 0.96, 4.9);

    const bowLantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), lanternMat);
    bowLantern.position.set(0, 1.26, 5.9);

    // Carved Golden Sun-Scroll Prow Figurehead & Masthead Lantern
    const brassProwMat = new THREE.MeshStandardMaterial({
      color: 0xffc84a,
      roughness: 0.28,
      metalness: 0.68,
    });
    const prowCrest = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16, Math.PI * 1.35), brassProwMat);
    prowCrest.rotation.y = Math.PI / 2;
    prowCrest.position.set(0, 0.94, 4.65);

    const mastLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternMat);
    mastLantern.position.set(0, 9.15, 0.55);

    // Taut Rope Rigging Stays & Shrouds connecting Masthead to Bowsprit & Gunwales!
    const ropeMat = new THREE.MeshBasicMaterial({ color: 0xe8d5b0 });
    const addRiggingLine = (ax, ay, az, bx, by, bz) => {
      const pA = new THREE.Vector3(ax, ay, az);
      const pB = new THREE.Vector3(bx, by, bz);
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, dir.length(), 5), ropeMat);
      line.position.copy(pA).addScaledVector(dir, 0.5);
      line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      this.hullPivot.add(line);
    };
    addRiggingLine(0, 8.95, 0.55, 0, 1.18, 5.65); // Forestay to bowsprit
    addRiggingLine(0, 8.95, 0.55, -1.18, 0.92, 0.2); // Port shroud
    addRiggingLine(0, 8.95, 0.55, 1.18, 0.92, 0.2); // Starboard shroud
    addRiggingLine(0, 8.95, 0.55, 0, 0.95, -2.7); // Backstay
    this.hullPivot.add(prowCrest, mastLantern);

    for (const tz of [-1.4, 0.4, 1.8]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 0.42), sparWoodMat);
      bench.position.set(0, 0.72, tz);
      this.hullPivot.add(bench);
    }

    // Articulated stern rudder & wooden tiller
    this.rudderPivot = new THREE.Group();
    this.rudderPivot.position.set(0, 0.55, -2.88);
    const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.85), sparWoodMat);
    rudderBlade.position.set(0, -0.2, -0.36);
    const tiller = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.2), trimIvoryMat);
    tiller.position.set(0, 0.42, 0.55);
    this.rudderPivot.add(rudderBlade, tiller);

    // Tall mast & rotating billowed Lateen Sun-Sail
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 8.8, 8), sparWoodMat);
    mast.position.set(0, 4.7, 0.55);
    mast.castShadow = true;

    this.sailPivot = new THREE.Group();
    this.sailPivot.position.set(0, 4.8, 0.55);

    const yardarm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 8.8, 7), sparWoodMat);
    yardarm.rotation.x = 0.62;
    yardarm.position.set(0, 0.9, -0.3);
    yardarm.castShadow = true;

    // Curved billowed lateen triangular-quad sail mesh
    const sailGeo = new THREE.PlaneGeometry(4.8, 7.4, 10, 10);
    const sp = sailGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const u = (sp.getX(i) + 2.4) / 4.8; // 0..1 aft-to-fore
      const v = (sp.getY(i) + 3.7) / 7.4; // 0..1 bottom-to-top
      // Taper upper peak into classic lateen silhouette + aerodynamic wind belly!
      const taperX = sp.getX(i) * (1 - v * 0.68);
      const bellyZ = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.85;
      sp.setX(i, taperX);
      sp.setZ(i, bellyZ);
    }
    sailGeo.computeVertexNormals();
    const sailMesh = new THREE.Mesh(sailGeo, sailMat);
    sailMesh.rotation.y = Math.PI / 2;
    sailMesh.position.set(0.15, 0.2, -0.85);
    sailMesh.castShadow = true;
    this.sailPivot.add(yardarm, sailMesh);

    this.hullPivot.add(
      keelHull,
      bowCone,
      gunwale,
      coralBand,
      bowsprit,
      bowLantern,
      this.rudderPivot,
      mast,
      this.sailPivot
    );

    // Built-in 3D White V-Wake Ribbons trailing on water surface (scales dynamically with speed!)
    this.wakeGroup = new THREE.Group();
    this.wakeGroup.position.y = 0.06;
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xf2ffff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.wakeMat = wakeMat;
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 12.2), wakeMat);
      arm.rotation.x = -Math.PI / 2;
      arm.rotation.z = side * 0.27;
      arm.position.set(side * 2.15, 0, -3.4);
      // Sculpted curling white bow-splash crest on port & starboard prow!
      const bowCrest = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 5), wakeMat);
      bowCrest.rotation.x = -Math.PI * 0.42;
      bowCrest.rotation.z = -side * 0.48;
      bowCrest.position.set(side * 1.38, 0.28, 3.1);
      this.wakeGroup.add(arm, bowCrest);
    }
    root.add(this.wakeGroup);

    return root;
  }

  getKnots() {
    return Math.round(Math.abs(this.speed) * 1.944);
  }

  syncTransform(elapsedSec = 0) {
    const bob = Math.sin(elapsedSec * 2.1) * 0.07;
    this.mesh.position.set(this.position.x, WATER_LEVEL_Y + 0.08 + bob, this.position.z);
    this.mesh.rotation.y = this.yaw;
    this.hullPivot.rotation.z = this.heelAngle;
    this.hullPivot.rotation.x = this.pitchBob + Math.cos(elapsedSec * 1.8) * 0.025;
    this.rudderPivot.rotation.y = -this.rudderAngle * 1.2;
    this.sailPivot.rotation.y = this.sailTrim;

    const speedRatio = Math.min(1, Math.abs(this.speed) / 11.5);
    this.wakeMat.opacity = speedRatio * 0.72;
    this.wakeGroup.scale.set(0.75 + speedRatio * 0.55, 1, 0.5 + speedRatio * 0.95);
  }
}

export function emitSkiffBowWakeAndFoam(skiff, count = 2) {
  const fwdX = Math.sin(skiff.yaw);
  const fwdZ = Math.cos(skiff.yaw);
  const rightX = Math.cos(skiff.yaw);
  const rightZ = -Math.sin(skiff.yaw);

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1.15 : 1.15;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0x9ef9ff : 0xffffff,
      transparent: true,
      opacity: 0.78,
    });
    const puff = new THREE.Mesh(skiff.foamGeo, mat);
    puff.position.set(
      skiff.position.x - fwdX * 2.6 + rightX * side + (Math.random() - 0.5) * 0.5,
      WATER_LEVEL_Y + 0.16,
      skiff.position.z - fwdZ * 2.6 + rightZ * side + (Math.random() - 0.5) * 0.5
    );
    const s0 = 0.55 + Math.random() * 0.45;
    puff.scale.set(s0 * 1.3, s0 * 0.45, s0 * 1.3);
    skiff.foamGroup.add(puff);
    skiff.foamPuffs.push({
      mesh: puff,
      age: 0,
      life: 0.75 + Math.random() * 0.3,
      vx: (-fwdX * 1.8 + rightX * side * 1.4) * (0.7 + Math.random() * 0.4),
      vz: (-fwdZ * 1.8 + rightZ * side * 1.4) * (0.7 + Math.random() * 0.4),
      s0,
    });
  }
}

/**
 * Steps Lateen Sail-Skiff wind propulsion, rudder turning, hull wind-heeling, and shallow beach collision.
 */
export function updateSailSkiffWindAndRudder(skiff, inputState, isOccupied, dt, elapsedSec) {
  const throttle = isOccupied ? (inputState.forward ? 1 : 0) - (inputState.backward ? 1 : 0) : 0;
  const steer = isOccupied ? (inputState.left ? 1 : 0) - (inputState.right ? 1 : 0) : 0;
  const gustBoost = isOccupied && inputState.sprint && throttle > 0;
  skiff.isBoosting = gustBoost;

  const fwdX = Math.sin(skiff.yaw);
  const fwdZ = Math.cos(skiff.yaw);

  // Sample dynamic spatial trade-wind & strait Venturi gust boost!
  const wind = sampleTradeWindAndGustVector(skiff.position.x, 2.0, skiff.position.z, elapsedSec);
  const windDot = fwdX * 0.76 + fwdZ * -0.65;
  skiff.windEfficiency = (0.86 + (1 - Math.abs(windDot) * 0.44) * 0.28) * Math.min(1.18, wind.gustFactor);

  skiff.rudderAngle += (steer * 0.55 - skiff.rudderAngle) * Math.min(1, dt * 7.5);
  const targetSailTrim = 0.34 * (windDot >= 0 ? 1 : -1) + skiff.rudderAngle * 0.35;
  skiff.sailTrim += (targetSailTrim - skiff.sailTrim) * Math.min(1, dt * 4.5);

  const driveAccel =
    throttle > 0
      ? (gustBoost ? 17.5 : 12.2) * skiff.windEfficiency
      : throttle < 0
        ? -6.5
        : 0;

  skiff.speed += driveAccel * dt;
  const waterDrag = isOccupied && Math.abs(throttle) > 0 ? 0.85 : 1.75;
  skiff.speed *= Math.max(0, 1 - waterDrag * dt);
  skiff.speed = THREE.MathUtils.clamp(skiff.speed, -4.5, gustBoost ? 13.5 : 10.2);
  if (!isOccupied && Math.abs(skiff.speed) < 0.08) skiff.speed = 0;

  const turnRate = skiff.rudderAngle * (0.45 + Math.abs(skiff.speed) * 0.14) * (skiff.speed >= -0.2 ? 1 : -1);
  skiff.yaw += turnRate * dt;

  const bound = WORLD_HALF_SIZE - 24;
  const nextX = THREE.MathUtils.clamp(skiff.position.x + Math.sin(skiff.yaw) * skiff.speed * dt, -bound, bound);
  const nextZ = THREE.MathUtils.clamp(skiff.position.z + Math.cos(skiff.yaw) * skiff.speed * dt, -bound, bound);

  // Allow sailing across all bays, straits & Cinnabar Gorge river; cushion gently against sandy beaches
  const bedY = sampleTerrainHeight(nextX, nextZ);
  if (bedY > -0.18) {
    skiff.speed *= -0.25;
  } else {
    skiff.position.x = nextX;
    skiff.position.z = nextZ;
  }

  // Dynamic wind-heel roll & bow-rise pitch!
  const targetHeel = THREE.MathUtils.clamp(
    (isOccupied ? 0.08 : 0.02) * (gustBoost ? 1.65 : 1.0) + turnRate * skiff.speed * 0.025,
    -0.23,
    0.23
  );
  skiff.heelAngle += (targetHeel - skiff.heelAngle) * Math.min(1, dt * 5.5);
  skiff.pitchBob += (-Math.max(0, skiff.speed) * 0.008 - skiff.pitchBob) * Math.min(1, dt * 6.0);

  if (Math.abs(skiff.speed) > 2.4 && Math.random() < Math.min(0.95, Math.abs(skiff.speed) * 0.09)) {
    emitSkiffBowWakeAndFoam(skiff, gustBoost ? 2 : 1);
  }

  for (let i = skiff.foamPuffs.length - 1; i >= 0; i--) {
    const p = skiff.foamPuffs[i];
    p.age += dt;
    if (p.age >= p.life) {
      skiff.foamGroup.remove(p.mesh);
      skiff.foamPuffs.splice(i, 1);
      continue;
    }
    const t = p.age / p.life;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.scale.set(p.s0 * (1.3 + t * 2.4), p.s0 * 0.35, p.s0 * (1.3 + t * 2.4));
    p.mesh.material.opacity = 0.72 * (1 - t);
  }

  skiff.syncTransform(elapsedSec);
}
