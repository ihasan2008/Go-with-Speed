import RAPIER from '@dimforge/rapier3d-compat';

export class PhysicsWorld {
  constructor() {
    this.RAPIER = RAPIER;
    this.world = null;
    this.eventQueue = null;
    this.staticBodies = [];
    this.ready = false;
  }

  async init() {
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.integrationParameters.dt = 1 / 60;
    this.eventQueue = new RAPIER.EventQueue(true);
    this.ready = true;
  }

  createStaticBox(x, y, z, hx, hy, hz, friction = 0.85, rotationY = 0) {
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z);
    if (rotationY !== 0) {
      const half = rotationY * 0.5;
      desc.setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) });
    }
    const body = this.world.createRigidBody(desc);
    const col = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setFriction(friction)
      .setRestitution(0.08);
    this.world.createCollider(col, body);
    this.staticBodies.push(body);
    return body;
  }

  createGroundPlane(halfSize = 550) {
    return this.createStaticBox(0, -1, 0, halfSize, 1, halfSize, 1.0);
  }

  createRamp(x, y, z, hx, hy, hz, pitchRad = 0, yawRad = 0) {
    // Quaternion from YXZ euler (yaw then pitch)
    const cy = Math.cos(yawRad * 0.5);
    const sy = Math.sin(yawRad * 0.5);
    const cp = Math.cos(pitchRad * 0.5);
    const sp = Math.sin(pitchRad * 0.5);
    const q = {
      x: cy * sp,
      y: sy * cp,
      z: -sy * sp,
      w: cy * cp,
    };
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(q);
    const body = this.world.createRigidBody(desc);
    const col = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.95);
    this.world.createCollider(col, body);
    this.staticBodies.push(body);
    return body;
  }

  step(dt) {
    if (!this.ready) return;
    this.world.timestep = dt;
    this.world.step(this.eventQueue);
  }

  dispose() {
    if (this.eventQueue) this.eventQueue.free();
    if (this.world) this.world.free();
    this.world = null;
    this.eventQueue = null;
    this.ready = false;
  }
}
