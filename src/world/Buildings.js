import * as THREE from 'three';
import { seededRandom } from '../utils/MathUtils.js';

export class BuildingsBuilder {
  constructor(scene, physicsWorld, assetLoader, lighting) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.assetLoader = assetLoader;
    this.lighting = lighting;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.facadeMats = [];
    this.build();
  }

  getFacadeMaterial(index) {
    if (this.facadeMats[index]) return this.facadeMats[index];
    const tex = this.assetLoader.getBuildingFacadeTexture(index);
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex.emissiveMap,
      emissiveIntensity: 0.08,
      roughness: 0.46,
      metalness: 0.28,
    });
    this.lighting.registerWindowMaterial(mat);
    this.facadeMats[index] = mat;
    return mat;
  }

  addTower(x, z, w, d, h, paletteIdx, addPhysics = true, hasCrown = false) {
    const mat = this.getFacadeMaterial(paletteIdx);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x202632, roughness: 0.85, metalness: 0.2 });

    const group = new THREE.Group();
    const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    main.position.y = h * 0.5;
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    // Podium ledge & parapet roof cap
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.8, d + 0.8), roofMat);
    roof.position.y = h + 0.4;
    group.add(roof);

    if (hasCrown) {
      const upperW = w * 0.68;
      const upperD = d * 0.68;
      const upperH = Math.min(18, h * 0.26);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), mat);
      upper.position.y = h + upperH * 0.5;
      upper.castShadow = true;
      group.add(upper);

      // Spire antenna
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.42, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
      );
      spire.position.y = h + upperH + 5;
      group.add(spire);
    }

    group.position.set(x, 0, z);
    this.group.add(group);

    if (addPhysics) {
      this.physics.createStaticBox(x, h * 0.5, z, w * 0.5, h * 0.5, d * 0.5);
    }
  }

  addWarehouse(x, z, w, d, h) {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x525866, roughness: 0.78, metalness: 0.28 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.6, metalness: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(x, h * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.7, d + 1), roofMat);
    roof.position.set(x, h + 0.35, z);
    this.group.add(roof);

    // Industrial roll-up bay door accent
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(6, 4.5, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55, metalness: 0.2 })
    );
    door.position.set(x, 2.25, z + d * 0.5 + 0.08);
    this.group.add(door);

    this.physics.createStaticBox(x, h * 0.5, z, w * 0.5, h * 0.5, d * 0.5);
  }

  addHouse(x, z, colorHex, rotY = 0) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(14, 7.2, 12),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 })
    );
    wall.position.y = 3.6;
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(11.4, 4.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x3f2e2b, roughness: 0.88 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 9.3;
    roof.castShadow = true;
    g.add(roof);

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    this.group.add(g);
    this.physics.createStaticBox(x, 3.6, z, 7, 3.6, 6, 0.85, rotY);
  }

  build() {
    const rand = seededRandom(77);

    // 1. DOWNTOWN CORE — Skyscrapers in the 4 inner blocks around (0,0)
    const dtBlocks = [
      { cx: -50, cz: -50 },
      { cx: 50, cz: -50 },
      { cx: -50, cz: 50 },
      { cx: 50, cz: 50 },
    ];
    for (const b of dtBlocks) {
      this.addTower(b.cx - 16, b.cz - 15, 22, 22, 44 + rand() * 44, Math.floor(rand() * 4), true, true);
      this.addTower(b.cx + 16, b.cz - 14, 18, 22, 32 + rand() * 32, Math.floor(rand() * 4), true, false);
      this.addTower(b.cx - 14, b.cz + 16, 20, 18, 28 + rand() * 26, Math.floor(rand() * 4), true, false);
      this.addTower(b.cx + 16, b.cz + 16, 22, 20, 38 + rand() * 38, Math.floor(rand() * 4), true, rand() > 0.4);
    }

    // Mid-rise commercial blocks between z = -200..-120 and z = 120..190
    const midBlocks = [
      { cx: -50, cz: -155 },
      { cx: 50, cz: -155 },
      { cx: -50, cz: 155 },
      { cx: 50, cz: 155 },
    ];
    for (const b of midBlocks) {
      this.addTower(b.cx - 16, b.cz, 24, 24, 22 + rand() * 22, Math.floor(rand() * 4), true, false);
      this.addTower(b.cx + 16, b.cz, 24, 22, 18 + rand() * 24, Math.floor(rand() * 4), true, rand() > 0.5);
    }

    // 2. INDUSTRIAL AREA — NW quadrant (x: -190..-125, z: -190..-120)
    this.addWarehouse(-156, -156, 36, 26, 12);
    this.addWarehouse(-156, -54, 34, 22, 11);

    // Industrial silos
    const siloMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.72, roughness: 0.34 });
    for (let i = 0; i < 3; i++) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 18, 16), siloMat);
      silo.position.set(-182, 9, -182 + i * 11);
      silo.castShadow = true;
      this.group.add(silo);
      this.physics.createStaticBox(-182, 9, -182 + i * 11, 4, 9, 4);
    }

    // Smokestack
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 3.2, 34, 14),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
    );
    stack.position.set(-128, 17, -184);
    stack.castShadow = true;
    this.group.add(stack);
    this.physics.createStaticBox(-128, 17, -184, 2.5, 17, 2.5);

    // 3. RESIDENTIAL AREA — SW quadrant (x: -190..-120, z: 25..185)
    const houseColors = [0xb6a99a, 0x8d99ae, 0xc7bba8, 0x7c8f88, 0xa89f91];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const hx = -172 + col * 36;
        const hz = 32 + row * 46 + (row >= 2 ? 18 : 0);
        this.addHouse(hx, hz, houseColors[(row + col) % houseColors.length], col === 0 ? Math.PI : 0);
      }
    }

    // 4. RACING ZONE GRANDSTANDS
    const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.2 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const stand = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 52), standMat);
    stand.position.set(132, 4.5, 25);
    stand.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 54), canopyMat);
    canopy.position.set(134, 11, 25);
    this.group.add(stand, canopy);
    this.physics.createStaticBox(132, 4.5, 25, 5, 4.5, 26);

    // Drift Zone barrier walls (outer edge safety)
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(116, 1.0, 1.2), barrierMat);
    b1.position.set(188, 0.5, -130);
    this.group.add(b1);
    this.physics.createStaticBox(188, 0.5, -130, 58, 0.8, 0.6);
  }

  applyTownTheme(town) {
    if (!town) return;
    const tint = town.buildingTint ?? 0xffffff;
    for (const mat of this.facadeMats) {
      if (mat) mat.color.setHex(tint);
    }
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
