import * as THREE from 'three';
import { damp, clamp } from '../utils/MathUtils.js';

const _targetPos = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

export const CAMERA_VIEWS = [
  { id: 'chase', label: 'Chase', distance: 8.6, height: 3.6, lookAhead: 5.5, fovAdd: 14 },
  { id: 'far', label: 'Wide Chase', distance: 12.2, height: 4.9, lookAhead: 6.0, fovAdd: 16 },
  { id: 'hood', label: 'Hood', distance: -0.2, height: 1.55, lookAhead: 16, fovAdd: 18 },
  { id: 'orbit', label: 'Cinematic', distance: 9.5, height: 3.1, lookAhead: 1.5, fovAdd: 8 },
];

export class FollowCamera {
  constructor(gameCamera) {
    this.gameCamera = gameCamera;
    this.camera = gameCamera.camera;
    this.viewIndex = 0;
    this.currentPos = new THREE.Vector3(0, 6, -32);
    this.currentLook = new THREE.Vector3(0, 1.5, -20);
    this.shakeAmount = 0;
    this.sensitivity = 1.0;
    this.orbitAngle = 0.65;
    this.distanceOffset = 0;
    this.heightOffset = 0;
  }

  cycleView() {
    this.viewIndex = (this.viewIndex + 1) % CAMERA_VIEWS.length;
    return CAMERA_VIEWS[this.viewIndex];
  }

  getCurrentView() {
    return CAMERA_VIEWS[this.viewIndex];
  }

  triggerShake(intensity = 0.5) {
    this.shakeAmount = Math.min(1.0, Math.max(this.shakeAmount, intensity));
  }

  snapToTarget(controller) {
    controller.getPosition(_targetPos);
    controller.getForward(_fwd);
    const v = CAMERA_VIEWS[this.viewIndex];
    this.currentPos.copy(_targetPos)
      .addScaledVector(_fwd, -(v.distance + this.distanceOffset))
      .add(new THREE.Vector3(0, v.height + this.heightOffset, 0));
    this.currentLook.copy(_targetPos).addScaledVector(_fwd, v.lookAhead);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  updateMenuShowcase(dt, carPos) {
    this.orbitAngle += dt * 0.22;
    const radius = 8.4;
    _desiredCam.set(
      carPos.x + Math.sin(this.orbitAngle) * radius,
      carPos.y + 2.9,
      carPos.z + Math.cos(this.orbitAngle) * radius
    );
    this.currentPos.x = damp(this.currentPos.x, _desiredCam.x, 4.5, dt);
    this.currentPos.y = damp(this.currentPos.y, _desiredCam.y, 4.5, dt);
    this.currentPos.z = damp(this.currentPos.z, _desiredCam.z, 4.5, dt);
    _lookAt.set(carPos.x, carPos.y + 1.0, carPos.z);
    this.currentLook.lerp(_lookAt, 1 - Math.exp(-5 * dt));
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
    this.gameCamera.setFov(52);
  }

  updateGarageTurntable(dt, carPos, userYawOffset = 0) {
    const angle = userYawOffset;
    const radius = 6.9;
    _desiredCam.set(
      carPos.x + Math.sin(angle) * radius,
      carPos.y + 2.3,
      carPos.z + Math.cos(angle) * radius
    );
    this.currentPos.x = damp(this.currentPos.x, _desiredCam.x, 8, dt);
    this.currentPos.y = damp(this.currentPos.y, _desiredCam.y, 8, dt);
    this.currentPos.z = damp(this.currentPos.z, _desiredCam.z, 8, dt);
    _lookAt.set(carPos.x, carPos.y + 0.5, carPos.z);
    this.currentLook.lerp(_lookAt, 1 - Math.exp(-8 * dt));
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
    this.gameCamera.setFov(46);
  }

  updateGameplay(dt, controller) {
    controller.getPosition(_targetPos);
    controller.getForward(_fwd);
    const v = CAMERA_VIEWS[this.viewIndex];
    const speedRatio = clamp(controller.speedKmh / 240, 0, 1);

    if (v.id === 'orbit') {
      this.orbitAngle += dt * 0.45;
      _desiredCam.set(
        _targetPos.x + Math.sin(this.orbitAngle) * v.distance,
        _targetPos.y + v.height,
        _targetPos.z + Math.cos(this.orbitAngle) * v.distance
      );
      _lookAt.set(_targetPos.x, _targetPos.y + 1.1, _targetPos.z);
    } else if (v.id === 'hood') {
      _desiredCam.copy(_targetPos)
        .addScaledVector(_fwd, 0.85)
        .add(new THREE.Vector3(0, v.height, 0));
      _lookAt.copy(_targetPos)
        .addScaledVector(_fwd, v.lookAhead)
        .add(new THREE.Vector3(0, 1.1, 0));
    } else {
      const dist = v.distance + this.distanceOffset + speedRatio * 1.4;
      const height = Math.max(1.8, v.height + this.heightOffset + speedRatio * 0.25);
      _desiredCam.set(
        _targetPos.x - _fwd.x * dist,
        Math.max(1.2, _targetPos.y + height),
        _targetPos.z - _fwd.z * dist
      );
      _lookAt.set(
        _targetPos.x + _fwd.x * v.lookAhead,
        _targetPos.y + 1.25,
        _targetPos.z + _fwd.z * v.lookAhead
      );
    }

    const lambda = v.id === 'hood' ? 28 : 6.5 * this.sensitivity;
    this.currentPos.x = damp(this.currentPos.x, _desiredCam.x, lambda, dt);
    this.currentPos.y = damp(this.currentPos.y, _desiredCam.y, lambda * 1.1, dt);
    this.currentPos.z = damp(this.currentPos.z, _desiredCam.z, lambda, dt);
    this.currentLook.x = damp(this.currentLook.x, _lookAt.x, lambda * 1.6, dt);
    this.currentLook.y = damp(this.currentLook.y, _lookAt.y, lambda * 1.6, dt);
    this.currentLook.z = damp(this.currentLook.z, _lookAt.z, lambda * 1.6, dt);

    // Clamp above ground plane (collision avoidance)
    if (this.currentPos.y < 0.85) this.currentPos.y = 0.85;

    // Impact shake decay
    let sx = 0;
    let sy = 0;
    if (this.shakeAmount > 0.01) {
      sx = (Math.random() - 0.5) * this.shakeAmount * 0.85;
      sy = (Math.random() - 0.5) * this.shakeAmount * 0.65;
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 2.8);
    }

    this.camera.position.set(this.currentPos.x + sx, this.currentPos.y + sy, this.currentPos.z);
    this.camera.lookAt(this.currentLook);

    const targetFov = this.gameCamera.baseFov + speedRatio * v.fovAdd + (controller.isNitroActive ? 6 : 0);
    const nextFov = damp(this.camera.fov, targetFov, 6, dt);
    this.gameCamera.setFov(nextFov);
  }
}
