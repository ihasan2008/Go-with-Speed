import * as THREE from 'three';

export function xpForLevel(level) {
  return 320 + Math.max(0, level - 1) * 180;
}

const RANK_TITLES = [
  'Street Rookie',
  'City Cruiser',
  'Metro Runner',
  'Drift Ace',
  'Highway Pro',
  'Port Legend',
  'Valley King',
  'Marine Champion',
  'Speed Master',
  'Grand Master',
];

export function getRankTitle(level) {
  const idx = Math.max(0, Math.min(RANK_TITLES.length - 1, (level || 1) - 1));
  return RANK_TITLES[idx];
}

/**
 * Manages Player Level, XP, Points, 3D Level-Up Goal Beacon,
 * and collectible City Point Markers in the active town.
 */
export class ProgressionSystem {
  constructor(scene, saveSystem, events) {
    this.scene = scene;
    this.saveSystem = saveSystem;
    this.events = events;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.town = null;
    this.goalIndex = 0;
    this.goalPos = new THREE.Vector3();
    this.goalLabel = '';
    this.pointNodes = [];

    this.buildGoalBeacon();
  }

  buildGoalBeacon() {
    this.beaconGroup = new THREE.Group();

    // Tall semi-transparent emerald/gold light pillar visible across town
    const pillarGeo = new THREE.CylinderGeometry(4.2, 5.4, 58, 20, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
    this.pillarMesh.position.y = 29;
    this.beaconGroup.add(this.pillarMesh);

    // Outer ground ring
    const ringGeo = new THREE.RingGeometry(5.6, 6.8, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.outerRing = new THREE.Mesh(ringGeo, ringMat);
    this.outerRing.position.y = 0.14;
    this.beaconGroup.add(this.outerRing);

    // Inner bright ring
    const innerGeo = new THREE.RingGeometry(3.1, 4.0, 28);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });
    this.innerRing = new THREE.Mesh(innerGeo, innerMat);
    this.innerRing.position.y = 0.18;
    this.beaconGroup.add(this.innerRing);

    // Floating rotating crystal marker above road
    const diamondGeo = new THREE.OctahedronGeometry(1.6, 0);
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      metalness: 0.7,
      roughness: 0.2,
    });
    this.diamond = new THREE.Mesh(diamondGeo, diamondMat);
    this.diamond.position.y = 6.2;
    this.beaconGroup.add(this.diamond);

    this.group.add(this.beaconGroup);
  }

  loadTown(town) {
    this.town = town;
    this.goalIndex = 0;

    // Clear old point markers
    for (const node of this.pointNodes) {
      this.group.remove(node.mesh);
      node.mesh.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose?.();
          child.material?.dispose?.();
        }
      });
    }
    this.pointNodes = [];

    // Build collectible Point Markers across this town
    for (const p of town.points) {
      const g = new THREE.Group();

      const ringGeo = new THREE.RingGeometry(2.8, 3.6, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.12;
      g.add(ring);

      const orbGeo = new THREE.OctahedronGeometry(0.95, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        metalness: 0.8,
        roughness: 0.18,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.y = 2.0;
      g.add(orb);

      g.position.set(p.x, 0, p.z);
      this.group.add(g);
      this.pointNodes.push({
        mesh: g,
        orb,
        x: p.x,
        z: p.z,
        value: p.value,
        xp: p.xp,
        coins: p.coins,
        respawn: 0,
      });
    }

    this.setGoalZone(0);
  }

  setGoalZone(index) {
    if (!this.town || !this.town.levelZones.length) return;
    this.goalIndex = index % this.town.levelZones.length;
    const z = this.town.levelZones[this.goalIndex];
    this.goalPos.set(z.x, 0, z.z);
    this.goalLabel = z.label;
    this.beaconGroup.position.set(z.x, 0, z.z);
  }

  addReward({ xp = 0, points = 0, coins = 0, silent = false } = {}) {
    const d = this.saveSystem.data;
    d.xp = (d.xp || 0) + Math.round(xp);
    d.points = (d.points || 0) + Math.round(points);
    d.coins = Math.max(0, (d.coins || 0) + Math.round(coins));

    let leveledUp = false;
    let levelBonusCoins = 0;
    while (d.xp >= xpForLevel(d.level || 1)) {
      d.xp -= xpForLevel(d.level || 1);
      d.level = (d.level || 1) + 1;
      leveledUp = true;
      const bonus = d.level * 150;
      levelBonusCoins += bonus;
      d.coins += bonus;
    }

    this.saveSystem.save();

    if (leveledUp && !silent) {
      this.events.emit('progression:levelup', {
        level: d.level,
        bonusCoins: levelBonusCoins,
      });
    }

    return { leveledUp, level: d.level, levelBonusCoins };
  }

  getActiveGoalInfo(playerPos, playerFwd) {
    if (!this.town || !playerPos) return null;
    const dx = this.goalPos.x - playerPos.x;
    const dz = this.goalPos.z - playerPos.z;
    const distM = Math.round(Math.hypot(dx, dz));

    let arrow = '↑';
    if (playerFwd && distM > 5) {
      const targetAngle = Math.atan2(dx, dz);
      const fwdAngle = Math.atan2(playerFwd.x, playerFwd.z);
      let diff = targetAngle - fwdAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      // Note: +X is left when facing +Z in our coordinate system
      if (diff > 0.45 && diff < 2.3) arrow = '↖';
      else if (diff >= 2.3 || diff <= -2.3) arrow = '↓';
      else if (diff < -0.45 && diff > -2.3) arrow = '↗';
      else arrow = '↑';
    }

    return {
      x: this.goalPos.x,
      z: this.goalPos.z,
      label: this.goalLabel,
      distM,
      arrow,
    };
  }

  getAvailablePoints() {
    return this.pointNodes.filter((n) => n.respawn <= 0);
  }

  getAllZones() {
    return this.town?.levelZones || [];
  }

  getActiveZoneIndex() {
    return this.goalIndex;
  }

  selectZone(index) {
    if (!this.town || !this.town.levelZones?.length) return;
    this.setGoalZone(index);
  }

  update(dt, playerPos) {
    const t = performance.now() * 0.0028;

    // Animate Level-Up Goal Beacon
    this.diamond.rotation.y += dt * 1.9;
    this.diamond.position.y = 6.2 + Math.sin(t * 1.2) * 0.9;
    const pulse = 1 + Math.sin(t * 1.6) * 0.08;
    this.outerRing.scale.set(pulse, pulse, 1);

    // Check reaching Level-Up Zone
    if (playerPos && this.town) {
      const distGoal = Math.hypot(playerPos.x - this.goalPos.x, playerPos.z - this.goalPos.z);
      if (distGoal < 7.8) {
        const mult = this.town.speedBonus || 1;
        const level = this.saveSystem.data.level || 1;
        const xpGain = Math.round(xpForLevel(level) * 0.62 * mult);
        const ptsGain = Math.round(250 * mult);
        const coinGain = Math.round(120 * mult);
        const res = this.addReward({ xp: xpGain, points: ptsGain, coins: coinGain });
        this.events.emit('progression:goal', {
          label: this.goalLabel,
          xp: xpGain,
          points: ptsGain,
          coins: coinGain,
          leveledUp: res.leveledUp,
        });
        this.setGoalZone(this.goalIndex + 1);
      }
    }

    // Animate & check Point Markers
    for (const node of this.pointNodes) {
      if (node.respawn > 0) {
        node.respawn -= dt;
        if (node.respawn <= 0) node.mesh.visible = true;
        continue;
      }
      node.orb.rotation.y += dt * 2.2;
      node.orb.position.y = 2.0 + Math.sin(t + node.x * 0.1) * 0.35;

      if (playerPos && Math.hypot(playerPos.x - node.x, playerPos.z - node.z) < 4.5) {
        node.mesh.visible = false;
        node.respawn = 22;
        const mult = this.town?.speedBonus || 1;
        const pts = Math.round(node.value * mult);
        const xp = Math.round(node.xp * mult);
        const coins = Math.round(node.coins * mult);
        this.addReward({ xp, points: pts, coins });
        this.events.emit('progression:point', { points: pts, xp, coins });
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
        child.material?.dispose?.();
      }
    });
  }
}
