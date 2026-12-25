import * as THREE from 'three';
import { seededRandom } from '../utils/MathUtils.js';
import { ROAD_NETWORK } from './Road.js';

export class EnvironmentBuilder {
  constructor(scene, lighting, assetLoader) {
    this.scene = scene;
    this.lighting = lighting;
    this.assetLoader = assetLoader;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.trafficLightBulbs = [];
    this.trafficLightTimer = 0;
    this.trafficPhase = 'ns'; // 'ns' green or 'ew' green

    // Pooled smoke particle system
    this.smokePool = [];
    this.smokeCursor = 0;

    // Pooled asphalt skid marks
    this.skidPool = [];
    this.skidCursor = 0;

    // Turbo boost pads & collectible coins
    this.boostPads = [];
    this.boostCooldown = 0;
    this.coins = [];

    this.buildTrees();
    this.buildStreetLights();
    this.buildTrafficLights();
    this.buildWaterfront();
    this.buildPerimeterHills();
    this.buildSmokePool();
    this.buildSkidPool();
    this.buildBoostPads();
    this.buildCoins();
  }

  buildTrees() {
    const rand = seededRandom(305);
    const positions = [];

    // Along Downtown & Residential sidewalks
    for (const z of [-192, -165, -135, -68, -32, 32, 68, 132, 168]) {
      for (const x of [-114, -86, -14, 14, 86, 114]) {
        positions.push({ x: x + (rand() - 0.5) * 1.5, z: z + (rand() - 0.5) * 1.5, s: 0.85 + rand() * 0.45 });
      }
    }
    // Park groves & Waterfront promenade palms/trees
    for (let i = 0; i < 65; i++) {
      const x = -230 + rand() * 480;
      const z = -236 + (rand() - 0.5) * 6;
      if (Math.abs(x - -210) < 12 || Math.abs(x + 100) < 12 || Math.abs(x) < 14 || Math.abs(x - 100) < 12) continue;
      positions.push({ x, z, s: 0.9 + rand() * 0.45 });
    }
    // Outer greenbelt scattering
    for (let i = 0; i < 80; i++) {
      const x = -340 + rand() * 680;
      const z = 250 + rand() * 90;
      positions.push({ x, z, s: 1.0 + rand() * 0.55 });
    }

    const count = positions.length;
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.4, 7);
    trunkGeo.translate(0, 1.7, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    trunks.castShadow = false;

    const crownGeo = new THREE.DodecahedronGeometry(2.3, 1);
    crownGeo.translate(0, 4.9, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
    this.treeCrownMat = crownMat;
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
    crowns.castShadow = false;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const greens = [0x2d5a34, 0x386641, 0x416e3a, 0x2a5239];

    for (let i = 0; i < count; i++) {
      const p = positions[i];
      dummy.position.set(p.x, 0, p.z);
      dummy.scale.set(p.s, p.s * (0.9 + rand() * 0.25), p.s);
      dummy.rotation.y = rand() * Math.PI * 2;
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      crowns.setMatrixAt(i, dummy.matrix);
      color.setHex(greens[Math.floor(rand() * greens.length)]);
      crowns.setColorAt(i, color);
    }

    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.group.add(trunks, crowns);
  }

  buildStreetLights() {
    const poleCoords = [];
    for (const z of [-180, -135, -60, -25, 25, 60, 135, 180]) {
      poleCoords.push({ x: -12, z, rot: 0 });
      poleCoords.push({ x: 12, z, rot: Math.PI });
    }
    for (const x of [-180, -60, 60, 180]) {
      poleCoords.push({ x, z: 196, rot: Math.PI / 2 });
      poleCoords.push({ x, z: -222, rot: -Math.PI / 2 });
    }

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.72, roughness: 0.35 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffd166,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    this.lighting.registerStreetLampMaterial(bulbMat);

    const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 8.2, 6);
    poleGeo.translate(0, 4.1, 0);
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCoords.length);

    const armGeo = new THREE.BoxGeometry(2.4, 0.16, 0.2);
    armGeo.translate(1.1, 8.1, 0);
    const arms = new THREE.InstancedMesh(armGeo, poleMat, poleCoords.length);

    const bulbGeo = new THREE.BoxGeometry(1.1, 0.14, 0.42);
    bulbGeo.translate(2.0, 7.98, 0);
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, poleCoords.length);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < poleCoords.length; i++) {
      const p = poleCoords[i];
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      arms.setMatrixAt(i, dummy.matrix);
      bulbs.setMatrixAt(i, dummy.matrix);
    }
    poles.computeBoundingSphere();
    arms.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    this.group.add(poles, arms, bulbs);
  }

  buildTrafficLights() {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    const intersections = [
      { x: 0, z: 0 },
      { x: 0, z: -100 },
      { x: 0, z: 100 },
      { x: -100, z: 0 },
      { x: 100, z: 0 },
    ];

    for (const inter of intersections) {
      const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.2, 6), postMat);
      post.position.set(inter.x + 12.2, 3.1, inter.z + 12.2);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), housingMat);
      box.position.set(inter.x + 12.2, 6.2, inter.z + 12.2);

      const nsBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), greenMat);
      nsBulb.position.set(inter.x + 12.2, 6.2, inter.z + 12.56);
      const ewBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), redMat);
      ewBulb.position.set(inter.x + 12.56, 6.2, inter.z + 12.2);

      this.group.add(post, box, nsBulb, ewBulb);
      this.trafficLightBulbs.push({ nsBulb, ewBulb, greenMat, redMat });
    }
  }

  buildWaterfront() {
    // Shimmering ocean bay along north side (z < -242)
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e4f78,
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1100, 320), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.35, -402);
    this.group.add(water);
    this.waterMat = waterMat;
    this.waterMesh = water;

    // Wooden pier jutting into the bay
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.6, 48),
      new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.9 })
    );
    pier.position.set(0, 0.65, -267);
    this.group.add(pier);

    // Coastal lighthouse beacon on east pier corner
    const lhBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 4.2, 24, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    lhBase.position.set(118, 12, -268);
    lhBase.castShadow = true;
    const lhStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.8, 5, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
    );
    lhStripe.position.set(118, 16, -268);
    const lhTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 3, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.5 })
    );
    lhTop.position.set(118, 25.5, -268);
    this.group.add(lhBase, lhStripe, lhTop);
  }

  buildPerimeterHills() {
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x2c4232, roughness: 0.95 });
    this.hillMat = hillMat;
    const hillGeo = new THREE.ConeGeometry(95, 42, 7);
    const coords = [
      [-370, 120, 1.3], [-380, -40, 1.1], [-340, 290, 1.4],
      [-120, 350, 1.5], [100, 360, 1.2], [320, 310, 1.4],
      [395, 140, 1.25], [390, -80, 1.2],
    ];
    for (const [x, z, s] of coords) {
      const m = new THREE.Mesh(hillGeo, hillMat);
      m.position.set(x, 18 * s, z);
      m.scale.set(s, s, s);
      this.group.add(m);
    }
  }

  buildSmokePool() {
    const tex = this.assetLoader.getSmokeTexture();
    const poolSize = 48;
    const geo = new THREE.PlaneGeometry(1.15, 1.15);
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.smokePool.push({
        mesh,
        mat,
        life: 0,
        maxLife: 0.65,
        vy: 1.2,
      });
    }
  }

  spawnSmoke(x, y, z, scale = 1.0) {
    const p = this.smokePool[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokePool.length;
    p.life = p.maxLife;
    p.mesh.position.set(x + (Math.random() - 0.5) * 0.25, y + 0.12, z + (Math.random() - 0.5) * 0.25);
    p.mesh.scale.setScalar(scale * (0.75 + Math.random() * 0.35));
    p.mesh.visible = true;
    p.mat.opacity = 0.52;
  }

  buildSkidPool() {
    const geo = new THREE.PlaneGeometry(0.42, 1.35);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0b0d12,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const poolSize = 180;
    for (let i = 0; i < poolSize; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      this.scene.add(m);
      this.skidPool.push(m);
    }
  }

  spawnSkidMark(x, z, yaw) {
    const m = this.skidPool[this.skidCursor];
    this.skidCursor = (this.skidCursor + 1) % this.skidPool.length;
    m.position.set(x, 0.085, z);
    m.rotation.set(0, yaw, 0);
    m.visible = true;
  }

  buildBoostPads() {
    const padCoords = [
      { x: 0, z: 48, yaw: 0 },
      { x: -12, z: 210, yaw: Math.PI / 2 },
      { x: 118, z: 210, yaw: Math.PI / 2 },
      { x: 264, z: 32, yaw: Math.PI },
      { x: 0, z: -158, yaw: Math.PI },
      { x: -100, z: -40, yaw: 0 },
    ];
    const baseMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const chevronMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });

    for (const p of padCoords) {
      const g = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 8.5), baseMat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = 0.095;
      g.add(plate);

      for (const offset of [-2.0, 0, 2.0]) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), chevronMat);
        bar.rotation.x = -Math.PI / 2;
        bar.position.set(0, 0.105, offset);
        g.add(bar);
      }
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.yaw;
      this.group.add(g);
      this.boostPads.push({ x: p.x, z: p.z, group: g, mat: baseMat });
    }
  }

  buildCoins() {
    const spots = [
      [0, 18], [0, 82], [0, 160],
      [-55, 0], [55, 0], [-100, 60], [100, -50],
      [-150, 210], [55, 210], [160, 210],
      [-60, -210], [45, -210],
      [188, -162], [212, -188], [188, -212], [162, -188],
      [152, 55], [264, 80], [264, -30], [208, 126],
    ];
    const geo = new THREE.TorusGeometry(0.95, 0.24, 8, 18);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.2,
    });

    for (const [x, z] of spots) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, 1.5, z);
      this.group.add(m);
      this.coins.push({ mesh: m, x, z, respawn: 0 });
    }
  }

  update(dt, camera, playerPos = null, events = null) {
    // Traffic light cycle every 7 seconds
    this.trafficLightTimer += dt;
    if (this.trafficLightTimer >= 7) {
      this.trafficLightTimer = 0;
      this.trafficPhase = this.trafficPhase === 'ns' ? 'ew' : 'ns';
      for (const tl of this.trafficLightBulbs) {
        if (this.trafficPhase === 'ns') {
          tl.nsBulb.material = tl.greenMat;
          tl.ewBulb.material = tl.redMat;
        } else {
          tl.nsBulb.material = tl.redMat;
          tl.ewBulb.material = tl.greenMat;
        }
      }
    }

    // Billboard smoke particles
    if (camera) {
      for (const p of this.smokePool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
          continue;
        }
        p.mesh.position.y += p.vy * dt;
        p.mesh.scale.addScalar(dt * 1.45);
        p.mesh.quaternion.copy(camera.quaternion);
        p.mat.opacity = (p.life / p.maxLife) * 0.45;
      }
    }

    // Subtle ocean ripple shimmer
    if (this.waterMesh) {
      this.waterMesh.position.y = -0.35 + Math.sin(performance.now() * 0.0012) * 0.06;
    }

    // Boost pads check
    if (this.boostCooldown > 0) this.boostCooldown -= dt;
    if (playerPos && events) {
      if (this.boostCooldown <= 0) {
        for (const pad of this.boostPads) {
          if (Math.hypot(playerPos.x - pad.x, playerPos.z - pad.z) < 4.8) {
            this.boostCooldown = 1.6;
            events.emit('world:boost', { x: pad.x, z: pad.z });
            break;
          }
        }
      }
    }

    // Spinning collectible coins
    const t = performance.now() * 0.003;
    for (const c of this.coins) {
      if (c.respawn > 0) {
        c.respawn -= dt;
        if (c.respawn <= 0) c.mesh.visible = true;
        continue;
      }
      c.mesh.rotation.y += dt * 2.4;
      c.mesh.position.y = 1.45 + Math.sin(t + c.x * 0.1) * 0.25;
      if (playerPos && events && Math.hypot(playerPos.x - c.x, playerPos.z - c.z) < 3.4) {
        c.mesh.visible = false;
        c.respawn = 28;
        events.emit('world:coin', { amount: 50, x: c.x, z: c.z });
      }
    }
  }

  applyTownTheme(town) {
    if (!town) return;
    if (this.waterMat) this.waterMat.color.setHex(town.waterColor);
    if (this.hillMat) this.hillMat.color.setHex(town.hillColor);
    if (this.treeCrownMat) this.treeCrownMat.color.setHex(town.treeTint ?? 0xffffff);
  }

  dispose() {
    this.scene.remove(this.group);
    for (const p of this.smokePool) {
      this.scene.remove(p.mesh);
      p.mat.dispose();
    }
    for (const m of this.skidPool) {
      this.scene.remove(m);
    }
  }
}

export { ROAD_NETWORK };
