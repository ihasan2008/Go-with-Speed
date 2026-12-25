import * as THREE from 'three';
import { WHEEL_STYLES } from './CarConfig.js';

export function buildWheelGroup(radius = 0.37, styleId = 'sport') {
  const style = WHEEL_STYLES.find((s) => s.id === styleId) || WHEEL_STYLES[0];
  const group = new THREE.Group();
  const spinGroup = new THREE.Group();
  group.add(spinGroup);

  const width = radius * 0.72;

  // Rubber tire
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.86,
    metalness: 0.08,
  });
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spinGroup.add(tire);

  // Sidewall lip ring
  const rimMat = new THREE.MeshStandardMaterial({
    color: style.rimColor,
    roughness: 0.24,
    metalness: 0.88,
  });
  const rimOuterGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.015, 18);
  rimOuterGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimOuterGeo, rimMat);
  spinGroup.add(rim);

  // Dark inner drum
  const drumMat = new THREE.MeshStandardMaterial({
    color: 0x12151a,
    roughness: 0.55,
    metalness: 0.45,
  });
  const drumGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.025, 14);
  drumGeo.rotateZ(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeo, drumMat);
  spinGroup.add(drum);

  // Alloy spokes on both sides
  const spokeGeo = new THREE.BoxGeometry(width + 0.04, radius * 0.095, radius * 1.14);
  const spokeCount = Math.min(style.spokeCount, 8);
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i / spokeCount) * Math.PI;
    spinGroup.add(spoke);
  }

  // Center hub nut
  const hubGeo = new THREE.CylinderGeometry(radius * 0.14, radius * 0.14, width + 0.06, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({
    color: style.caliperColor,
    roughness: 0.35,
    metalness: 0.6,
  });
  spinGroup.add(new THREE.Mesh(hubGeo, hubMat));

  // Fixed brake caliper (does not spin)
  const caliperGeo = new THREE.BoxGeometry(width * 0.55, radius * 0.34, radius * 0.24);
  const caliper = new THREE.Mesh(
    caliperGeo,
    new THREE.MeshStandardMaterial({ color: style.caliperColor, roughness: 0.4, metalness: 0.5 })
  );
  caliper.position.set(0, radius * 0.16, -radius * 0.28);
  group.add(caliper);

  group.userData.spinGroup = spinGroup;
  return group;
}
