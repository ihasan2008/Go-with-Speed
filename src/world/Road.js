import * as THREE from 'three';

export const ROAD_NETWORK = {
  nsRoads: [-210, -100, 0, 100],
  ewRoads: [-210, -100, 0, 100, 210],
  roadWidth: 20,
  highwayWidth: 24,
  minBound: -245,
  maxBound: 265,
};

export function getDistrictKey(x, z) {
  if (z < -228) return 'waterfront';
  if (x > 118 && z > -255 && z < -120) return 'drift';
  if (x > 115) return 'racing';
  if (z > 165) return 'highway';
  if (x < -118 && z < -80) return 'industrial';
  if (x < -118) return 'residential';
  return 'downtown';
}

export function getDistrictAt(x, z, town = null) {
  const key = getDistrictKey(x, z);
  const d = town?.districts;
  if (d && d[key]) return d[key];
  const fallback = {
    waterfront: 'Waterfront',
    drift: 'Drift Plaza',
    racing: 'Racing Zone',
    highway: 'Highway',
    industrial: 'Industrial Area',
    residential: 'Residential Area',
    downtown: 'Downtown',
  };
  return fallback[key];
}

export class RoadBuilder {
  constructor(scene, physicsWorld, assetLoader) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.assetLoader = assetLoader;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.build();
  }

  addRoadStrip(x, z, width, length, isEW = false, yOffset = 0.04, repeatLen = 10) {
    const tex = this.assetLoader.getAsphaltTexture(true, repeatLen);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const geo = new THREE.PlaneGeometry(width, length);
    geo.rotateX(-Math.PI / 2);
    if (isEW) geo.rotateY(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, yOffset, z);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  build() {
    // Extended grassy terrain base beyond playable bounds (no floating box)
    const grassTex = this.assetLoader.getGrassTexture(36);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.groundMat = groundMat;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Physical ground slab in Rapier
    this.physics.createGroundPlane(550);

    // Sidewalk base grid under Downtown core for urban realism
    const sidewalkTex = this.assetLoader.getSidewalkTexture(18);
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    const corePlaza = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), sidewalkMat);
    corePlaza.rotation.x = -Math.PI / 2;
    corePlaza.position.set(0, 0.015, 0);
    corePlaza.receiveShadow = true;
    this.group.add(corePlaza);

    // North-South roads (from z = -225 to z = 225)
    for (const rx of ROAD_NETWORK.nsRoads) {
      const w = rx === -210 ? 22 : ROAD_NETWORK.roadWidth;
      this.addRoadStrip(rx, 0, w, 460, false, 0.045, 16);
    }

    // East-West roads (from x = -225 to x = 120, highway extends to x = 290)
    for (const rz of ROAD_NETWORK.ewRoads) {
      const isHighway = rz === 210;
      const w = isHighway ? ROAD_NETWORK.highwayWidth : ROAD_NETWORK.roadWidth;
      const len = isHighway || rz === -210 ? 520 : 360;
      const cx = isHighway || rz === -210 ? 35 : -55;
      this.addRoadStrip(cx, rz, w, len, true, isHighway ? 0.055 : 0.05, Math.round(len / 28));
    }

    // Intersection asphalt patches to cover dashed divider crossings cleanly
    const patchMat = new THREE.MeshStandardMaterial({
      color: 0x262b33,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    for (const rx of ROAD_NETWORK.nsRoads) {
      for (const rz of ROAD_NETWORK.ewRoads) {
        const pw = (rx === -210 ? 22 : 20) + 0.2;
        const ph = (rz === 210 ? 24 : 20) + 0.2;
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), patchMat);
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(rx, 0.062, rz);
        patch.receiveShadow = true;
        this.group.add(patch);
      }
    }

    // Racing Zone: Dedicated Asphalt Pad & Circuit Loop (x: 130..280, z: -100..150)
    const circuitMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.82,
      metalness: 0.05,
    });
    const circuitBase = new THREE.Mesh(new THREE.PlaneGeometry(175, 255), new THREE.MeshStandardMaterial({
      color: 0x2e4a35,
      roughness: 0.92,
    }));
    circuitBase.rotation.x = -Math.PI / 2;
    circuitBase.position.set(208, 0.02, 25);
    circuitBase.receiveShadow = true;
    this.group.add(circuitBase);

    // Circuit loop straights & curves built from road strips
    this.addRoadStrip(152, 25, 18, 210, false, 0.058, 9);
    this.addRoadStrip(264, 25, 18, 210, false, 0.058, 9);
    this.addRoadStrip(208, -76, 18, 130, true, 0.06, 6);
    this.addRoadStrip(208, 126, 18, 130, true, 0.06, 6);

    // Checkered Start/Finish line on Racing Zone straight
    const checkerMat = new THREE.MeshStandardMaterial({
      map: this.assetLoader.getCheckerTexture(),
      roughness: 0.7,
    });
    const finishLine = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.2), checkerMat);
    finishLine.rotation.x = -Math.PI / 2;
    finishLine.position.set(152, 0.072, 10);
    this.group.add(finishLine);

    // Start/Finish Gantry Arch
    this.buildGantry(152, 10, 21);

    // Red/White Apex Curbs around Racing Zone
    this.buildCurb(141, 25, 1.2, 200, 0xef4444);
    this.buildCurb(275, 25, 1.2, 200, 0xef4444);
    this.buildCurb(208, -87, 130, 1.2, 0xef4444);
    this.buildCurb(208, 137, 130, 1.2, 0xef4444);

    // Dedicated Drift Plaza (NE corner: x=130..245, z=-245..-130)
    const driftPad = new THREE.Mesh(new THREE.PlaneGeometry(116, 116), circuitMat);
    driftPad.rotation.x = -Math.PI / 2;
    driftPad.position.set(188, 0.045, -188);
    driftPad.receiveShadow = true;
    this.group.add(driftPad);

    // Painted concentric drift rings on Drift Plaza
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    for (const r of [16, 30, 44]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r + 0.35, 48), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(188, 0.06, -188);
      this.group.add(ring);
    }

    // Highway stunt jump ramps (playable fun!)
    this.buildJumpRamp(48, 210, 8, 14, 2.2, -0.18, Math.PI / 2);
    this.buildJumpRamp(-45, 210, 8, 14, 2.2, 0.18, Math.PI / 2);
    // Waterfront boardwalk jump ramp
    this.buildJumpRamp(-50, -210, 8, 14, 1.8, -0.14, Math.PI / 2);

    // Highway side guardrails on south edge
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.4 });
    const railGeo = new THREE.BoxGeometry(490, 0.85, 0.55);
    const southRail = new THREE.Mesh(railGeo, railMat);
    southRail.position.set(25, 0.42, 224.5);
    southRail.castShadow = true;
    this.group.add(southRail);
    this.physics.createStaticBox(25, 0.5, 224.5, 245, 0.9, 0.35);

    // Waterfront boardwalk seawall along north edge (z = -238)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
    const seawall = new THREE.Mesh(new THREE.BoxGeometry(580, 1.2, 2.5), wallMat);
    seawall.position.set(0, 0.6, -242);
    this.group.add(seawall);
    this.physics.createStaticBox(0, 0.7, -242, 290, 1.0, 1.25);

    // East perimeter subtle guardrail beyond Racing Zone
    const eastRail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 480), railMat);
    eastRail.position.set(295, 0.45, 0);
    this.group.add(eastRail);
    this.physics.createStaticBox(295, 0.5, 0, 0.4, 1.0, 240);

    // West perimeter guardrail beyond Residential
    const westRail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 480), railMat);
    westRail.position.set(-245, 0.45, 0);
    this.group.add(westRail);
    this.physics.createStaticBox(-245, 0.5, 0, 0.4, 1.0, 240);
  }

  buildCurb(x, z, w, l, color) {
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.22, l),
      new THREE.MeshStandardMaterial({ color, roughness: 0.72 })
    );
    curb.position.set(x, 0.11, z);
    curb.receiveShadow = true;
    this.group.add(curb);
  }

  buildGantry(x, z, span) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.35 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.2 });
    const poleGeo = new THREE.BoxGeometry(0.8, 9, 0.8);
    const p1 = new THREE.Mesh(poleGeo, poleMat);
    p1.position.set(x - span * 0.5, 4.5, z);
    const p2 = p1.clone();
    p2.position.x = x + span * 0.5;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 1.2, 1.35, 0.9), bannerMat);
    beam.position.set(x, 8.6, z);
    beam.castShadow = true;
    this.group.add(p1, p2, beam);
  }

  buildJumpRamp(x, z, width, length, height, pitch, yaw) {
    const rampMat = new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      roughness: 0.75,
      metalness: 0.2,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, length), rampMat);
    mesh.position.set(x, height * 0.38, z);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw;
    mesh.rotation.x = pitch;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.group.add(mesh);

    // Caution amber edge stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, 0.14, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
    );
    stripe.position.set(0, 0.26, length * 0.45);
    mesh.add(stripe);

    this.physics.createRamp(x, height * 0.38, z, width * 0.5, 0.25, length * 0.5, pitch, yaw);
  }

  applyTownTheme(town) {
    if (!town) return;
    if (this.groundMat) {
      this.groundMat.color.setHex(town.groundColor);
    }
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
