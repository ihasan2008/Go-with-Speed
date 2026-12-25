import * as THREE from 'three';

const TRAFFIC_COLORS = [0x94a3b8, 0x3b82f6, 0xe2e8f0, 0x10b981, 0xf97316, 0x64748b, 0xef4444, 0xeab308];

function createTrafficMesh(colorHex, isVan = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.45, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x17191f, roughness: 0.85 });

  const h = isVan ? 1.75 : 1.1;
  const l = isVan ? 4.9 : 4.2;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, h * 0.55, l), bodyMat);
  base.position.y = 0.35 + h * 0.275;
  base.castShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, isVan ? h * 0.5 : 0.62, isVan ? l * 0.72 : l * 0.48),
    isVan ? bodyMat : glassMat
  );
  cabin.position.set(0, base.position.y + (isVan ? h * 0.42 : 0.48), isVan ? -0.15 : -0.1);
  g.add(cabin);

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.26, 12);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[0.9, 1.3], [-0.9, 1.3], [0.9, -1.3], [-0.9, -1.3]]) {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    g.add(w);
  }

  // Headlights & taillights
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
  hl.position.set(0, 0.65, l * 0.5 + 0.04);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  tl.position.set(0, 0.68, -l * 0.5 - 0.04);
  g.add(hl, tl);

  return g;
}

export class TrafficSystem {
  constructor(scene, environment, events) {
    this.scene = scene;
    this.environment = environment;
    this.events = events;
    this.vehicles = [];
    this.enabled = true;
    this.nearMissCooldown = 0;

    // Predefined two-lane city & highway routes
    this.routes = [
      { axis: 'z', coord: 4.5, min: -200, max: 200, dir: 1 },
      { axis: 'z', coord: -4.5, min: -200, max: 200, dir: -1 },
      { axis: 'z', coord: -95.5, min: -200, max: 200, dir: 1 },
      { axis: 'z', coord: 104.5, min: -200, max: 200, dir: -1 },
      { axis: 'x', coord: 4.5, min: -200, max: 110, dir: -1 },
      { axis: 'x', coord: -4.5, min: -200, max: 110, dir: 1 },
      { axis: 'x', coord: 204.5, min: -200, max: 260, dir: 1 },
      { axis: 'x', coord: 215.5, min: -200, max: 260, dir: -1 },
      { axis: 'x', coord: -205.5, min: -200, max: 240, dir: 1 },
    ];
  }

  setDensity(density) {
    // density: 'off' | 'low' | 'medium' | 'high'
    this.clear();
    const target = density === 'off' ? 0 : density === 'low' ? 10 : density === 'high' ? 28 : 18;
    if (target === 0) return;

    for (let i = 0; i < target; i++) {
      const route = this.routes[i % this.routes.length];
      const t = (Math.floor(i / this.routes.length) * 0.29 + Math.random() * 0.18) % 1;
      const travelPos = route.min + (route.max - route.min) * t;
      const isVan = i % 5 === 0;
      const color = TRAFFIC_COLORS[i % TRAFFIC_COLORS.length];
      const mesh = createTrafficMesh(color, isVan);
      this.scene.add(mesh);

      const v = {
        mesh,
        route,
        posAlong: travelPos,
        speed: isVan ? 9 + Math.random() * 4 : 11 + Math.random() * 7,
        currentSpeed: 10,
        length: isVan ? 4.9 : 4.2,
        x: 0,
        z: 0,
        nearMissFlag: false,
      };
      this.syncMesh(v);
      this.vehicles.push(v);
    }
  }

  syncMesh(v) {
    if (v.route.axis === 'z') {
      v.x = v.route.coord;
      v.z = v.posAlong;
      v.mesh.position.set(v.x, 0, v.z);
      v.mesh.rotation.y = v.route.dir > 0 ? 0 : Math.PI;
    } else {
      v.x = v.posAlong;
      v.z = v.route.coord;
      v.mesh.position.set(v.x, 0, v.z);
      v.mesh.rotation.y = v.route.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  update(dt, playerController = null, collisionTracker = null) {
    if (!this.enabled || this.vehicles.length === 0) return;
    if (this.nearMissCooldown > 0) this.nearMissCooldown -= dt;

    const pPos = playerController ? playerController.getPosition() : null;
    const pSpeed = playerController ? playerController.speedKmh : 0;

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      let targetSpeed = v.speed;

      // Obey central intersection traffic lights
      if (this.environment) {
        const approachingOrigin =
          (v.route.axis === 'z' && v.route.dir > 0 && v.posAlong > -22 && v.posAlong < -12) ||
          (v.route.axis === 'z' && v.route.dir < 0 && v.posAlong < 22 && v.posAlong > 12);
        const approachingOriginEW =
          (v.route.axis === 'x' && v.route.dir > 0 && v.posAlong > -22 && v.posAlong < -12) ||
          (v.route.axis === 'x' && v.route.dir < 0 && v.posAlong < 22 && v.posAlong > 12);

        if (approachingOrigin && this.environment.trafficPhase !== 'ns') targetSpeed = 0;
        if (approachingOriginEW && this.environment.trafficPhase !== 'ew') targetSpeed = 0;
      }

      // Simple headway spacing between traffic cars on same route
      for (let j = 0; j < this.vehicles.length; j++) {
        if (i === j) continue;
        const other = this.vehicles[j];
        if (other.route !== v.route) continue;
        const ahead = (other.posAlong - v.posAlong) * v.route.dir;
        if (ahead > 0 && ahead < 13) {
          targetSpeed = Math.min(targetSpeed, ahead < 8 ? 0 : other.currentSpeed * 0.7);
        }
      }

      v.currentSpeed += (targetSpeed - v.currentSpeed) * Math.min(1, dt * 4);
      v.posAlong += v.currentSpeed * v.route.dir * dt;

      if (v.route.dir > 0 && v.posAlong > v.route.max) v.posAlong = v.route.min;
      if (v.route.dir < 0 && v.posAlong < v.route.min) v.posAlong = v.route.max;

      this.syncMesh(v);

      // Player collision & near-miss check
      if (pPos) {
        const dx = pPos.x - v.x;
        const dz = pPos.z - v.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 2.95) {
          // Physical pushback impulse on player chassis
          const nx = dx / Math.max(0.1, dist);
          const nz = dz / Math.max(0.1, dist);
          const body = playerController.chassisBody;
          const lin = body.linvel();
          body.setTranslation({ x: pPos.x + nx * 0.35, y: pPos.y, z: pPos.z + nz * 0.35 }, true);
          body.setLinvel({ x: lin.x * 0.45 + nx * 7, y: Math.max(0.6, lin.y), z: lin.z * 0.45 + nz * 7 }, true);
          collisionTracker?.recordImpact(Math.max(8, pSpeed * 0.28), pPos, 'traffic');
        } else if (dist < 5.6 && pSpeed > 55 && !v.nearMissFlag && this.nearMissCooldown <= 0) {
          v.nearMissFlag = true;
          this.nearMissCooldown = 0.45;
          this.events?.emit('traffic:nearmiss', { speedKmh: pSpeed });
        } else if (dist > 14 && v.nearMissFlag) {
          v.nearMissFlag = false;
        }
      }
    }
  }

  clear() {
    for (const v of this.vehicles) {
      this.scene.remove(v.mesh);
    }
    this.vehicles = [];
  }

  dispose() {
    this.clear();
  }
}
