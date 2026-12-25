import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { clamp } from '../utils/MathUtils.js';
import { getSurfaceAt } from './SurfaceProperties.js';

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _vel = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _up = new THREE.Vector3();

/**
 * Real Rapier DynamicRayCastVehicleController with tuned suspension,
 * drifting handbrake, nitro boost, speed-sensitive steering, and anti-flip assist.
 */
export class VehicleController {
  constructor(physicsWorld, specs, spawn = { x: 0, y: 1.25, z: -20, yaw: 0 }) {
    this.physics = physicsWorld;
    this.world = physicsWorld.world;
    this.specs = specs;
    this.spawn = { ...spawn };

    // Dynamic chassis rigid body
    const half = spawn.yaw * 0.5;
    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawn.x, spawn.y, spawn.z)
      .setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) })
      .setLinearDamping(0.08)
      .setAngularDamping(1.15)
      .setCanSleep(false)
      .setCcdEnabled(true);

    this.chassisBody = this.world.createRigidBody(rbDesc);

    const chassisColDesc = RAPIER.ColliderDesc.cuboid(
      specs.dimensions.width * 0.46,
      specs.dimensions.height * 0.34,
      specs.dimensions.length * 0.46
    )
      .setMass(specs.weight)
      .setTranslation(0, 0.28, 0)
      .setFriction(0.28)
      .setRestitution(0.18);
    this.chassisCollider = this.world.createCollider(chassisColDesc, this.chassisBody);

    // Lower auxiliary ballast slightly to lower CoM for crisp cornering without flipping
    const ballastDesc = RAPIER.ColliderDesc.cuboid(0.55, 0.12, 1.2)
      .setMass(specs.weight * 0.38)
      .setTranslation(0, -0.18, 0.05)
      .setFriction(0.2);
    this.world.createCollider(ballastDesc, this.chassisBody);

    // Rapier raycast vehicle controller
    this.controller = this.world.createVehicleController(this.chassisBody);
    this.controller.indexUpAxis = 1;
    this.controller.setIndexForwardAxis = 2;

    const wX = specs.wheelbase.trackHalf;
    const wFrontZ = specs.wheelbase.frontZ;
    const wRearZ = specs.wheelbase.rearZ;
    const wY = specs.wheelbase.attachY;
    const radius = specs.wheelRadius;
    const restLen = specs.suspensionRestLength;

    const wheelCoords = [
      { x: wX, y: wY, z: wFrontZ, isFront: true },   // 0 Front Left (+X is left when facing +Z)
      { x: -wX, y: wY, z: wFrontZ, isFront: true },  // 1 Front Right
      { x: wX, y: wY, z: wRearZ, isFront: false },   // 2 Rear Left
      { x: -wX, y: wY, z: wRearZ, isFront: false },  // 3 Rear Right
    ];

    this.wheelCoords = wheelCoords;
    this.wheelStates = [];

    for (let i = 0; i < wheelCoords.length; i++) {
      const wc = wheelCoords[i];
      this.controller.addWheel(
        { x: wc.x, y: wc.y, z: wc.z },
        { x: 0, y: -1, z: 0 },
        { x: -1, y: 0, z: 0 },
        restLen,
        radius
      );
      this.controller.setWheelSuspensionStiffness(i, specs.suspensionStiffness);
      this.controller.setWheelSuspensionCompression(i, specs.suspensionCompression);
      this.controller.setWheelSuspensionRelaxation(i, specs.suspensionRelaxation);
      this.controller.setWheelMaxSuspensionTravel(i, 0.34);
      this.controller.setWheelMaxSuspensionForce(i, specs.weight * 38);
      this.controller.setWheelFrictionSlip(i, specs.grip * 2.3);
      this.controller.setWheelSideFrictionStiffness(i, specs.grip * 1.35);

      this.wheelStates.push({
        isFront: wc.isFront,
        radius,
        restLen,
        suspensionLength: restLen,
        rotation: 0,
        steering: 0,
        inContact: true,
        localPos: { x: wc.x, y: wc.y, z: wc.z },
      });
    }

    this.steerAngle = 0;
    this.nitro = 1.0;
    this.isNitroActive = false;
    this.isBraking = false;
    this.isDrifting = false;
    this.driftAngleDeg = 0;
    this.speedMs = 0;
    this.speedKmh = 0;
    this.forwardSpeedMs = 0;
    this.prevSpeedMs = 0;
    this.lastImpactIntensity = 0;
    this.spinAngles = [0, 0, 0, 0];
  }

  updateSpecs(specs) {
    this.specs = specs;
  }

  setSpawn(spawn) {
    this.spawn = { ...spawn };
  }

  reset(customSpawn = null) {
    const s = customSpawn || this.spawn;
    const half = s.yaw * 0.5;
    this.chassisBody.setTranslation({ x: s.x, y: s.y, z: s.z }, true);
    this.chassisBody.setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, true);
    this.chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.steerAngle = 0;
    this.speedMs = 0;
    this.speedKmh = 0;
    this.forwardSpeedMs = 0;
    this.prevSpeedMs = 0;
    this.isDrifting = false;
    this.driftAngleDeg = 0;
    this.nitro = 1.0;
  }

  step(dt, input, collisionTracker = null) {
    const pos = this.chassisBody.translation();
    const rot = this.chassisBody.rotation();
    const lin = this.chassisBody.linvel();
    const ang = this.chassisBody.angvel();

    _quat.set(rot.x, rot.y, rot.z, rot.w);
    _fwd.set(0, 0, 1).applyQuaternion(_quat);
    _right.set(1, 0, 0).applyQuaternion(_quat);
    _up.set(0, 1, 0).applyQuaternion(_quat);
    _vel.set(lin.x, lin.y, lin.z);

    this.forwardSpeedMs = _vel.dot(_fwd);
    const lateralSpeedMs = _vel.dot(_right);
    this.speedMs = Math.hypot(lin.x, lin.z);
    this.speedKmh = this.speedMs * 3.6;

    // Sudden deceleration collision detection
    const speedDrop = this.prevSpeedMs - this.speedMs;
    if (speedDrop > 5.2 && collisionTracker) {
      collisionTracker.recordImpact(speedDrop, pos, 'world');
    }
    this.lastImpactIntensity = speedDrop > 5.2 ? Math.min(1, speedDrop / 25) : 0;
    this.prevSpeedMs = this.speedMs;

    // Surface properties
    const surface = getSurfaceAt(pos.x, pos.z);
    const maxSpeedMs = this.specs.maxSpeedKmh / 3.6;

    // Smooth speed-sensitive steering
    const steerSensitivity = this.specs.steeringSensitivity * (input.sensitivity || 1);
    const highSpeedFactor = clamp(1 - this.speedMs / 68, 0.42, 1.0);
    const targetSteer = input.steer * 0.56 * steerSensitivity * highSpeedFactor;
    const steerRate = input.steer !== 0 ? 7.5 : 10.5;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, steerRate * dt);

    // Nitro handling
    const wantsNitro = input.nitro && input.throttle > 0.1 && this.nitro > 0.04;
    this.isNitroActive = wantsNitro;
    if (wantsNitro) {
      this.nitro = Math.max(0, this.nitro - dt * 0.28);
    } else {
      const regen = this.isDrifting ? 0.18 : 0.075;
      this.nitro = Math.min(1, this.nitro + dt * regen);
    }

    // Engine & braking forces
    const baseEngine = this.specs.engineForce;
    let engineForce = 0;
    let brakeForce = 0;
    this.isBraking = false;

    const topAllowed = wantsNitro ? maxSpeedMs * 1.24 : maxSpeedMs;

    if (input.throttle > 0.01) {
      if (this.forwardSpeedMs < -1.2) {
        brakeForce = this.specs.brakeForce * 1.25;
        this.isBraking = true;
      } else if (this.forwardSpeedMs < topAllowed) {
        const speedRatio = clamp(this.forwardSpeedMs / topAllowed, 0, 1);
        const torqueCurve = 1.0 - speedRatio * 0.55;
        engineForce = baseEngine * input.throttle * torqueCurve * (wantsNitro ? 1.48 : 1.0);
      }
    } else if (input.brake > 0.01) {
      if (this.forwardSpeedMs > 1.0) {
        brakeForce = this.specs.brakeForce * input.brake;
        this.isBraking = true;
      } else if (this.forwardSpeedMs > -18) {
        // Reverse gear
        engineForce = -baseEngine * 0.58 * input.brake;
      }
    } else {
      // Gentle engine braking
      brakeForce = 12;
    }

    const handbrake = !!input.handbrake;
    if (handbrake) {
      this.isBraking = true;
    }

    // Tire grip & drift tuning per wheel
    const driftFactor = handbrake ? 0.26 : 1.0;
    const baseGrip = this.specs.grip * surface.grip;

    for (let i = 0; i < 4; i++) {
      const isFront = i < 2;
      this.controller.setWheelSteering(i, isFront ? this.steerAngle : 0);

      // AWD/RWD feel: send power predominantly to rear with light front assist
      const driveRatio = isFront ? 0.38 : 0.62;
      this.controller.setWheelEngineForce(i, engineForce * driveRatio * (wantsNitro ? 1.15 : 1));

      const wheelBrake = handbrake ? (isFront ? 10 : this.specs.brakeForce * 1.45) : brakeForce;
      this.controller.setWheelBrake(i, wheelBrake);

      const sideGrip = isFront
        ? baseGrip * (handbrake ? 1.55 : 1.45)
        : baseGrip * (1.35 * driftFactor * (1 - this.specs.driftSlip * (Math.abs(input.steer) > 0.2 ? 0.16 : 0)));
      this.controller.setWheelSideFrictionStiffness(i, Math.max(0.28, sideGrip));
      this.controller.setWheelFrictionSlip(i, Math.max(0.8, baseGrip * (handbrake && !isFront ? 1.2 : 2.3)));
    }

    // Step Rapier vehicle controller
    this.controller.updateVehicle(dt);

    // Extra aerodynamic downforce + subtle nitro push for responsive arcade-real feel
    if (wantsNitro) {
      const boostImpulse = this.specs.weight * 12.5 * dt;
      this.chassisBody.applyImpulse(
        { x: _fwd.x * boostImpulse, y: 0, z: _fwd.z * boostImpulse },
        true
      );
    }

    // Off-road drag
    if (surface.drag > 0 && this.speedMs > 2) {
      const dragFactor = Math.max(0.92, 1 - surface.drag * dt * 1.4);
      this.chassisBody.setLinvel(
        { x: lin.x * dragFactor, y: lin.y, z: lin.z * dragFactor },
        true
      );
    }

    // Drift yaw assist when handbraking or hard cornering at speed
    let groundedWheels = 0;
    for (let i = 0; i < 4; i++) {
      if (this.controller.wheelIsInContact(i)) groundedWheels += 1;
    }

    if (groundedWheels >= 2) {
      // Soft downforce keeps car planted at high speed
      const df = -this.speedMs * this.specs.weight * 0.18 * dt;
      this.chassisBody.applyImpulse({ x: 0, y: df, z: 0 }, true);

      // Help rotate chassis smoothly into drift when handbrake is pulled
      if (handbrake && this.forwardSpeedMs > 6 && Math.abs(input.steer) > 0.1) {
        const yawTorque = input.steer * this.specs.weight * (3.6 + this.specs.driftFactor * 1.8) * dt;
        this.chassisBody.applyTorqueImpulse({ x: 0, y: yawTorque, z: 0 }, true);
      }

      // Gentle upright stabilization if chassis tilts too far
      if (_up.y < 0.72) {
        this.chassisBody.applyTorqueImpulse({
          x: (rot.x * -1) * this.specs.weight * 8 * dt,
          y: 0,
          z: (rot.z * -1) * this.specs.weight * 8 * dt,
        }, true);
      }
    }

    // Clamp extreme angular velocity for smooth control
    if (Math.abs(ang.y) > 3.2) {
      this.chassisBody.setAngvel({ x: ang.x, y: Math.sign(ang.y) * 3.2, z: ang.z }, true);
    }

    // Auto-recover if upside down for long or fallen out of world
    if (pos.y < -10) {
      this.reset();
    }

    // Drift detection
    const slipAngle = this.speedMs > 5.5
      ? Math.abs(Math.atan2(lateralSpeedMs, Math.max(2, Math.abs(this.forwardSpeedMs)))) * (180 / Math.PI)
      : 0;
    this.driftAngleDeg = slipAngle;
    this.isDrifting = groundedWheels >= 2 && this.speedKmh > 26 && (slipAngle > 13 || (handbrake && Math.abs(lateralSpeedMs) > 2.2));

    // Sync visual wheel telemetry
    for (let i = 0; i < 4; i++) {
      const ws = this.wheelStates[i];
      ws.inContact = this.controller.wheelIsInContact(i);
      const sl = this.controller.wheelSuspensionLength(i);
      ws.suspensionLength = sl !== null ? sl : ws.restLen;
      ws.steering = i < 2 ? this.steerAngle : 0;
      const wheelRot = this.controller.wheelRotation(i);
      if (wheelRot !== null && Number.isFinite(wheelRot)) {
        ws.rotation = wheelRot;
      } else {
        this.spinAngles[i] += (this.forwardSpeedMs / ws.radius) * dt;
        ws.rotation = this.spinAngles[i];
      }
    }
  }

  getPosition(target = new THREE.Vector3()) {
    const t = this.chassisBody.translation();
    return target.set(t.x, t.y, t.z);
  }

  getQuaternion(target = new THREE.Quaternion()) {
    const r = this.chassisBody.rotation();
    return target.set(r.x, r.y, r.z, r.w);
  }

  applyBoostSurge(strength = 18) {
    const f = this.getForward();
    const impulse = this.specs.weight * strength;
    this.chassisBody.applyImpulse({ x: f.x * impulse, y: 0, z: f.z * impulse }, true);
    this.nitro = Math.min(1, this.nitro + 0.45);
  }

  getForward(target = new THREE.Vector3()) {
    const r = this.chassisBody.rotation();
    _quat.set(r.x, r.y, r.z, r.w);
    return target.set(0, 0, 1).applyQuaternion(_quat).normalize();
  }

  dispose() {
    if (this.controller) {
      this.world.removeVehicleController(this.controller);
      this.controller = null;
    }
    if (this.chassisBody) {
      this.world.removeRigidBody(this.chassisBody);
      this.chassisBody = null;
    }
  }
}
