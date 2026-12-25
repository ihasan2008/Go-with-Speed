import * as THREE from 'three';
import { buildWheelGroup } from './Wheels.js';

/**
 * Builds a composite 10+ part realistic stylized vehicle THREE.Group.
 * Forward is +Z, Up is +Y, Left is +X.
 */
export class Car {
  constructor(config, { paintHex, wheelStyleId, contactShadowTex = null, isPlayer = false } = {}) {
    this.config = config;
    this.paintHex = paintHex || config.defaultColor;
    this.wheelStyleId = wheelStyleId || config.defaultWheel;
    this.isPlayer = isPlayer;

    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    this.wheelGroups = [];
    this.paintMaterials = [];
    this.brakeLightMaterials = [];
    this.headlightMaterials = [];
    this.headlightBeams = [];
    this.nitroFlames = [];
    this.leftSignalMaterials = [];
    this.rightSignalMaterials = [];

    this.buildChassis(contactShadowTex);
    this.buildWheels();
  }

  buildChassis(contactShadowTex) {
    const { width, height, length } = this.config.dimensions;
    const halfW = width * 0.5;
    const halfL = length * 0.5;
    const style = this.config.bodyStyle;

    // Materials with varied roughness/metalness for crisp PBR contrast
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.paintHex),
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.09,
    });
    this.paintMaterials.push(paintMat);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.62,
      metalness: 0.35,
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x1b2029,
      roughness: 0.38,
      metalness: 0.55,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x101826,
      metalness: 0.2,
      roughness: 0.06,
      clearcoat: 1.0,
      opacity: 0.88,
      transparent: true,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd9e1ec,
      metalness: 0.94,
      roughness: 0.14,
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.4,
      roughness: 0.1,
    });
    this.headlightMaterials.push(headlightMat);

    const brakeMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xef4444,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    });
    this.brakeLightMaterials.push(brakeMat);

    // 1. Primary sculpted side-profile extruded chassis
    const shape = new THREE.Shape();
    const noseZ = halfL;
    const tailZ = -halfL;
    const lowY = 0.24;
    const beltY = style === 'muscle' ? 0.86 : 0.76;
    const roofY = height;

    // Profile drawn in XY where X = z (forward right), Y = height
    shape.moveTo(tailZ + 0.12, lowY);
    shape.lineTo(noseZ - 0.16, lowY);
    shape.lineTo(noseZ, lowY + 0.14);
    shape.lineTo(noseZ - 0.08, style === 'hypercar' ? beltY - 0.16 : beltY - 0.06);
    shape.lineTo(noseZ * 0.42, beltY + 0.04);
    if (style === 'muscle') {
      shape.lineTo(noseZ * 0.12, roofY);
      shape.lineTo(tailZ * 0.42, roofY);
      shape.lineTo(tailZ * 0.76, beltY + 0.04);
    } else if (style === 'supercar' || style === 'hypercar') {
      shape.lineTo(noseZ * 0.26, roofY);
      shape.lineTo(tailZ * 0.24, roofY - 0.02);
      shape.lineTo(tailZ * 0.86, beltY + 0.02);
    } else {
      shape.lineTo(noseZ * 0.14, roofY);
      shape.lineTo(tailZ * 0.34, roofY - 0.02);
      shape.lineTo(tailZ * 0.78, beltY + 0.03);
    }
    shape.lineTo(tailZ, beltY - 0.05);
    shape.lineTo(tailZ, lowY + 0.16);
    shape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: width - 0.24,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 3,
    });
    // Rotate so extrusion axis aligns along X and profile forward X aligns along +Z
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate((width - 0.24) * 0.5, 0, 0);
    const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    this.bodyGroup.add(bodyMesh);

    // 2. Dark lower underbody splitter / side skirts
    const skirtGeo = new THREE.BoxGeometry(width + 0.06, 0.14, length * 0.94);
    const skirt = new THREE.Mesh(skirtGeo, trimMat);
    skirt.position.set(0, 0.23, 0);
    skirt.castShadow = true;
    this.bodyGroup.add(skirt);

    // Front aero splitter lip
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.06, 0.42), carbonMat);
    splitter.position.set(0, 0.19, halfL - 0.06);
    this.bodyGroup.add(splitter);

    // Rear diffuser
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.16, 0.28), carbonMat);
    diffuser.position.set(0, 0.28, -halfL + 0.04);
    this.bodyGroup.add(diffuser);

    // 3. Recessed cockpit glass canopy
    const cabinW = width * 0.78;
    const cabinL = length * (style === 'muscle' ? 0.44 : 0.48);
    const cabinGeo = new THREE.BoxGeometry(cabinW, roofY - beltY + 0.08, cabinL);
    const cabin = new THREE.Mesh(cabinGeo, glassMat);
    cabin.position.set(0, (beltY + roofY) * 0.5 - 0.02, style === 'supercar' || style === 'hypercar' ? 0.08 : -0.14);
    this.bodyGroup.add(cabin);

    // Center windshield roof cap (gives crisp painted pillars)
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(cabinW + 0.04, 0.07, cabinL * 0.62), paintMat);
    roofCap.position.set(0, roofY + 0.04, cabin.position.z - 0.06);
    this.bodyGroup.add(roofCap);

    // 4. Hood accent stripe / scoop
    const hoodAccent = new THREE.Mesh(
      new THREE.BoxGeometry(width * (style === 'muscle' ? 0.28 : 0.42), 0.05, length * 0.28),
      carbonMat
    );
    hoodAccent.position.set(0, beltY + 0.04, halfL * 0.54);
    hoodAccent.rotation.x = 0.08;
    this.bodyGroup.add(hoodAccent);

    // 5. Rear wing / spoiler
    if (this.config.spoilerHeight > 0.05) {
      const spY = beltY + this.config.spoilerHeight;
      const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, 0.055, 0.28), carbonMat);
      wingBlade.position.set(0, spY, -halfL + 0.22);
      wingBlade.castShadow = true;
      this.bodyGroup.add(wingBlade);

      const wingEndGeo = new THREE.BoxGeometry(0.05, 0.18, 0.34);
      const endL = new THREE.Mesh(wingEndGeo, paintMat);
      endL.position.set(width * 0.48, spY, -halfL + 0.22);
      const endR = endL.clone();
      endR.position.x = -width * 0.48;
      this.bodyGroup.add(endL, endR);

      const strutGeo = new THREE.BoxGeometry(0.05, this.config.spoilerHeight + 0.06, 0.14);
      const strutL = new THREE.Mesh(strutGeo, trimMat);
      strutL.position.set(width * 0.24, beltY + this.config.spoilerHeight * 0.5, -halfL + 0.26);
      const strutR = strutL.clone();
      strutR.position.x = -width * 0.24;
      this.bodyGroup.add(strutL, strutR);
    }

    // 6. Side mirrors
    const mirrorGeo = new THREE.BoxGeometry(0.24, 0.1, 0.16);
    const mirL = new THREE.Mesh(mirrorGeo, paintMat);
    mirL.position.set(halfW + 0.05, beltY + 0.08, halfL * 0.22);
    const mirR = mirL.clone();
    mirR.position.x = -halfW - 0.05;
    this.bodyGroup.add(mirL, mirR);

    // 7. LED Headlights + Front Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.54, 0.22, 0.08), trimMat);
    grille.position.set(0, 0.42, halfL + 0.04);
    this.bodyGroup.add(grille);

    const hlGeo = new THREE.BoxGeometry(0.36, 0.1, 0.08);
    const hlL = new THREE.Mesh(hlGeo, headlightMat);
    hlL.position.set(halfW - 0.28, 0.56, halfL + 0.02);
    const hlR = hlL.clone();
    hlR.position.x = -(halfW - 0.28);
    this.bodyGroup.add(hlL, hlR);

    // 8. Full-width LED tail light strip
    const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.1, 0.07), brakeMat);
    tailStrip.position.set(0, beltY - 0.12, -halfL - 0.04);
    this.bodyGroup.add(tailStrip);

    // 8b. Front & rear amber turn signal indicators
    const leftSigMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      emissive: 0xf59e0b,
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const rightSigMat = leftSigMat.clone();
    this.leftSignalMaterials.push(leftSigMat);
    this.rightSignalMaterials.push(rightSigMat);

    const sigGeo = new THREE.BoxGeometry(0.18, 0.085, 0.09);
    const flSig = new THREE.Mesh(sigGeo, leftSigMat);
    flSig.position.set(halfW - 0.14, 0.48, halfL + 0.03);
    const frSig = new THREE.Mesh(sigGeo, rightSigMat);
    frSig.position.set(-(halfW - 0.14), 0.48, halfL + 0.03);
    const rlSig = new THREE.Mesh(sigGeo, leftSigMat);
    rlSig.position.set(halfW - 0.18, beltY - 0.12, -halfL - 0.05);
    const rrSig = new THREE.Mesh(sigGeo, rightSigMat);
    rrSig.position.set(-(halfW - 0.18), beltY - 0.12, -halfL - 0.05);
    this.bodyGroup.add(flSig, frSig, rlSig, rrSig);

    // 9. Twin chrome exhaust tips & Nitro flame cones
    const exGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10);
    exGeo.rotateX(Math.PI / 2);
    const flameGeo = new THREE.ConeGeometry(0.085, 0.85, 10);
    flameGeo.rotateX(-Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (const side of [-1, 1]) {
      const ex = new THREE.Mesh(exGeo, chromeMat);
      ex.position.set(side * (width * 0.26), 0.29, -halfL - 0.06);
      this.bodyGroup.add(ex);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(side * (width * 0.26), 0.29, -halfL - 0.52);
      flame.visible = false;
      this.bodyGroup.add(flame);
      this.nitroFlames.push(flame);
    }

    // 10. Optional player headlights (visible especially at night)
    if (this.isPlayer) {
      const spot = new THREE.SpotLight(0xfff7e6, 0, 55, Math.PI / 5.5, 0.55, 1.5);
      spot.position.set(0, 0.65, halfL + 0.15);
      spot.target.position.set(0, 0.1, halfL + 28);
      this.bodyGroup.add(spot, spot.target);
      this.headlightBeams.push(spot);
    }

    // 11. Soft radial contact shadow directly beneath chassis
    if (contactShadowTex) {
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(width * 1.48, length * 1.24),
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.58,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.035;
      this.root.add(shadowPlane);
    }
  }

  buildWheels() {
    const wb = this.config.wheelbase;
    const coords = [
      { x: wb.trackHalf, y: wb.attachY - 0.18, z: wb.frontZ },
      { x: -wb.trackHalf, y: wb.attachY - 0.18, z: wb.frontZ },
      { x: wb.trackHalf, y: wb.attachY - 0.18, z: wb.rearZ },
      { x: -wb.trackHalf, y: wb.attachY - 0.18, z: wb.rearZ },
    ];
    for (const c of coords) {
      const wg = buildWheelGroup(this.config.wheelRadius, this.wheelStyleId);
      wg.position.set(c.x, c.y, c.z);
      this.root.add(wg);
      this.wheelGroups.push(wg);
    }
  }

  setPaintColor(hex) {
    this.paintHex = hex;
    for (const mat of this.paintMaterials) {
      mat.color.set(hex);
    }
  }

  setNightMode(isNight) {
    const hlIntensity = isNight ? 3.2 : 1.1;
    for (const m of this.headlightMaterials) m.emissiveIntensity = hlIntensity;
    for (const spot of this.headlightBeams) spot.intensity = isNight ? 18 : 0;
  }

  syncWithPhysics(controller, { braking = false, nitro = false, isNight = false, headlightsOn = null, leftSignal = false, rightSignal = false, blinkOn = false } = {}) {
    const pos = controller.getPosition();
    const quat = controller.getQuaternion();
    this.root.position.copy(pos);
    this.root.quaternion.copy(quat);

    for (let i = 0; i < 4; i++) {
      const ws = controller.wheelStates[i];
      const wg = this.wheelGroups[i];
      if (!ws || !wg) continue;
      wg.position.set(ws.localPos.x, ws.localPos.y - ws.suspensionLength, ws.localPos.z);
      wg.rotation.y = ws.steering;
      if (wg.userData.spinGroup) {
        wg.userData.spinGroup.rotation.x = ws.rotation;
      }
    }

    const lightsActive = headlightsOn !== null ? headlightsOn : isNight;
    const hlIntensity = lightsActive ? (isNight ? 3.5 : 2.2) : 0.45;
    for (const m of this.headlightMaterials) m.emissiveIntensity = hlIntensity;
    for (const spot of this.headlightBeams) spot.intensity = lightsActive ? (isNight ? 20 : 6) : 0;

    const brakeIntensity = braking ? 3.4 : lightsActive ? 1.15 : 0.45;
    for (const m of this.brakeLightMaterials) {
      m.emissiveIntensity = brakeIntensity;
    }

    const leftGlow = leftSignal && blinkOn ? 3.6 : 0;
    const rightGlow = rightSignal && blinkOn ? 3.6 : 0;
    for (const m of this.leftSignalMaterials) m.emissiveIntensity = leftGlow;
    for (const m of this.rightSignalMaterials) m.emissiveIntensity = rightGlow;

    for (const flame of this.nitroFlames) {
      flame.visible = !!nitro;
      if (nitro) {
        const flicker = 0.8 + Math.random() * 0.55;
        flame.scale.set(1, flicker, 1);
      }
    }
  }

  dispose() {
    this.root.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material?.dispose?.();
      }
    });
  }
}
