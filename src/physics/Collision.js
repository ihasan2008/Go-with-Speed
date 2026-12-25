export class CollisionTracker {
  constructor(events) {
    this.events = events;
    this.lastImpactTime = 0;
    this.totalCollisions = 0;
  }

  recordImpact(intensity, position, type = 'world') {
    const now = performance.now();
    if (intensity < 3.5 || now - this.lastImpactTime < 180) return;
    this.lastImpactTime = now;
    this.totalCollisions += 1;
    this.events?.emit('vehicle:collision', {
      intensity: Math.min(1, intensity / 28),
      position,
      type,
      count: this.totalCollisions,
    });
  }

  reset() {
    this.totalCollisions = 0;
    this.lastImpactTime = 0;
  }
}
