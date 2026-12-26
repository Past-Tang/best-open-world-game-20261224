// Spatial Archipelago Trade-Wind & Canyon-Gust Field, Whitewashed Mediterranean
// Crescent Harbour Village & Stone Quay, Moored Fishing Dories, and Soaring Seabird Flocks.

import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain-and-biomes.js';

export const ARCHIPELAGO_TRADE_WINDS = {
  prevailingDirX: -0.78,
  prevailingDirZ: -0.62,
  baseSpeedMps: 9.4,
  straitVenturiBoost: 1.28,
  gorgeUpdraftBoost: 1.22,
};

/**
 * Samples local 3D wind vector and gust strength across Aurelia Sound & Crown Peak,
 * feeding Lateen Sail-Skiff point-of-sail trim and Solis Wingsail Glider ridge lift.
 */
export function sampleTradeWindAndGustVector(x, y, z, elapsedSec = 0) {
  const gustWave = 1.0 + Math.sin(elapsedSec * 0.9 + x * 0.015 - z * 0.012) * 0.14;
  const inStrait = Math.hypot(x + 125, z - 40) < 95 ? ARCHIPELAGO_TRADE_WINDS.straitVenturiBoost : 1.0;
  const altitudeBoost = 1.0 + Math.min(0.35, Math.max(0, y) / 260);
  const speed = ARCHIPELAGO_TRADE_WINDS.baseSpeedMps * gustWave * inStrait * altitudeBoost;

  return {
    wx: ARCHIPELAGO_TRADE_WINDS.prevailingDirX * speed,
    wz: ARCHIPELAGO_TRADE_WINDS.prevailingDirZ * speed,
    speed,
    gustFactor: gustWave * inStrait,
  };
}

/**
 * Builds the whitewashed Mediterranean Crescent Harbour Village, dressed sandstone quay promenade,
 * wooden harbour pier, moored cerulean fishing dories, and soaring white coastal sea-birds
 * positioned on the sunlit bay shore (-34, 60) clearly visible from the coastal highway overlook.
 */
export function buildHarbourVillageAndQuay(animHandles) {
  const group = new THREE.Group();
  group.name = 'CrescentHarbourVillageAndQuay';

  const stuccoIvoryMat = new THREE.MeshStandardMaterial({ color: 0xfbf6ea, roughness: 0.56 });
  const roofTerracottaMat = new THREE.MeshStandardMaterial({ color: 0xd65432, roughness: 0.54 });
  const shutterCeruleanMat = new THREE.MeshStandardMaterial({ color: 0x1e7ec2, roughness: 0.5 });
  const quayStoneMat = new THREE.MeshStandardMaterial({ color: 0xd8c3a0, roughness: 0.78 });
  const timberOakMat = new THREE.MeshStandardMaterial({ color: 0x7c4a27, roughness: 0.78 });
  const brassLampMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffad33,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });

  // 1. Dressed Sandstone Harbour Quay Wall & Sunlit Waterfront Promenade
  const quayWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.8, 30.0), quayStoneMat);
  quayWall.position.set(-37.5, 1.35, 60.0);
  quayWall.rotation.y = -0.24;
  quayWall.castShadow = true;
  quayWall.receiveShadow = true;
  group.add(quayWall);

  const quayCurb = new THREE.Mesh(
    new THREE.BoxGeometry(12.1, 0.35, 30.6),
    new THREE.MeshStandardMaterial({ color: 0xf2e5cc, roughness: 0.68 })
  );
  quayCurb.position.set(-37.5, 3.32, 60.0);
  quayCurb.rotation.y = -0.24;
  quayCurb.receiveShadow = true;
  group.add(quayCurb);

  // 2. Wooden Harbour Pier extending West-Northwest into vivid turquoise Crescent Bay
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-42.0, 0, 57.5);
  pierGroup.rotation.y = -1.18; // Extends seaward (-X, -Z) out to (-58, 50)

  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.36, 19.5), timberOakMat);
  pierDeck.position.set(0, 1.55, 8.5);
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  pierGroup.add(pierDeck);

  for (let pz = 0.5; pz <= 17.5; pz += 4.2) {
    for (const sx of [-1.8, 1.8]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.8, 7), timberOakMat);
      piling.position.set(sx, 0.15, pz);
      piling.castShadow = true;
      pierGroup.add(piling);
    }
  }

  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.3, 6), timberOakMat);
  lampPost.position.set(1.65, 2.75, 17.2);
  const pierLantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), brassLampMat);
  pierLantern.position.set(1.65, 3.98, 17.2);
  pierGroup.add(lampPost, pierLantern);
  group.add(pierGroup);

  // 3. Four Charming Whitewashed Mediterranean Harbour Cottages (terracotta roofs & blue shutters!)
  const cottages = [
    { x: -32.0, z: 66.5, yaw: -0.28, w: 6.4, d: 5.0, h: 4.2 },
    { x: -34.8, z: 55.2, yaw: -0.16, w: 5.8, d: 4.6, h: 3.9 },
    { x: -24.5, z: 59.5, yaw: -0.35, w: 6.8, d: 5.2, h: 4.6 },
    { x: -27.5, z: 74.0, yaw: 0.12, w: 5.4, d: 4.4, h: 3.7 },
  ];

  for (const c of cottages) {
    const baseY = Math.max(3.15, sampleTerrainHeight(c.x, c.z));
    const cg = new THREE.Group();
    cg.position.set(c.x, baseY, c.z);
    cg.rotation.y = c.yaw;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.5, 1.2, c.d + 0.5), quayStoneMat);
    plinth.position.y = 0.35;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const walls = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), stuccoIvoryMat);
    walls.position.y = 0.85 + c.h * 0.5;
    walls.castShadow = true;
    walls.receiveShadow = true;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(c.w * 0.78, 2.55, 4), roofTerracottaMat);
    roof.position.y = 0.85 + c.h + 1.18;
    roof.rotation.y = Math.PI * 0.25;
    roof.castShadow = true;

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.6, 0.72), stuccoIvoryMat);
    chimney.position.set(c.w * 0.24, 0.85 + c.h + 1.55, -0.45);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.9), roofTerracottaMat);
    chimneyCap.position.set(c.w * 0.24, 0.85 + c.h + 2.4, -0.45);

    // Cerulean Mediterranean shutters & arched doorway
    for (const wx of [-c.w * 0.26, c.w * 0.26]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, c.d + 0.14), shutterCeruleanMat);
      win.position.set(wx, 0.85 + c.h * 0.56, 0);
      cg.add(win);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.14, 1.65, 1.05), shutterCeruleanMat);
    door.position.set(0, 1.68, 0);

    cg.add(plinth, walls, roof, chimney, chimneyCap, door);
    group.add(cg);
  }

  // 4. Moored Cerulean-and-Ivory Harbour Fishing Dory & Distant Horizon Sloop
  animHandles.sailboats = [];
  const dory = new THREE.Group();
  dory.position.set(-53.5, 0.1, 63.0);
  dory.rotation.y = -0.65;
  const doryHull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 4.1), shutterCeruleanMat);
  doryHull.position.y = 0.28;
  const doryTrim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 4.22), stuccoIvoryMat);
  doryTrim.position.y = 0.62;
  dory.add(doryHull, doryTrim);
  group.add(dory);
  animHandles.sailboats.push({ mesh: dory, baseY: 0.1, phase: 0.8 });

  const distantSloop = new THREE.Group();
  distantSloop.position.set(-148, 0.14, -42);
  distantSloop.rotation.y = 0.52;
  const sHull = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.9, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xc94a32, roughness: 0.55 })
  );
  sHull.position.y = 0.35;
  const sSail = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6.8, 3), stuccoIvoryMat);
  sSail.position.set(0, 4.1, 0.2);
  distantSloop.add(sHull, sSail);
  group.add(distantSloop);
  animHandles.sailboats.push({ mesh: distantSloop, baseY: 0.14, phase: 2.1 });

  // 5. Soaring White Coastal Sea-Birds circling Crescent Harbour & Helios Gorge
  animHandles.seabirds = [];
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const flocks = [
    { cx: -28, cy: 31, cz: 36, r: 22, count: 5 },
    { cx: 20, cy: 42, cz: -26, r: 25, count: 5 },
  ];
  for (const fl of flocks) {
    for (let i = 0; i < fl.count; i++) {
      const bird = new THREE.Group();
      const lw = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.24), gullMat);
      lw.position.x = -0.39;
      const rw = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.24), gullMat);
      rw.position.x = 0.39;
      bird.add(lw, rw);
      group.add(bird);
      animHandles.seabirds.push({
        bird,
        leftWing: lw,
        rightWing: rw,
        cx: fl.cx,
        cy: fl.cy + (i % 3) * 2.4,
        cz: fl.cz,
        radius: fl.r + (i % 2) * 4.5,
        phase: (i / fl.count) * Math.PI * 2,
        speed: 0.44 + (i % 3) * 0.07,
      });
    }
  }

  return group;
}

export function animateHarbourBoatsAndSeabirds(animHandles, elapsedSec) {
  if (animHandles.sailboats) {
    for (const b of animHandles.sailboats) {
      b.mesh.position.y = b.baseY + Math.sin(elapsedSec * 1.8 + b.phase) * 0.09;
      b.mesh.rotation.z = Math.sin(elapsedSec * 1.4 + b.phase) * 0.045;
    }
  }
  if (animHandles.seabirds) {
    for (const sb of animHandles.seabirds) {
      const ang = sb.phase + elapsedSec * sb.speed;
      sb.bird.position.set(
        sb.cx + Math.cos(ang) * sb.radius,
        sb.cy + Math.sin(elapsedSec * 1.5 + sb.phase) * 1.2,
        sb.cz + Math.sin(ang) * sb.radius
      );
      sb.bird.rotation.y = -ang;
      const flap = Math.sin(elapsedSec * 6.5 + sb.phase * 3.0) * 0.32;
      sb.leftWing.rotation.z = 0.16 + flap;
      sb.rightWing.rotation.z = -0.16 - flap;
    }
  }
}
