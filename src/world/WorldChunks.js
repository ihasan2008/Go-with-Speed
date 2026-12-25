/**
 * Lightweight distance-based visibility chunk controller for open-world performance.
 */
export class WorldChunks {
  constructor() {
    this.chunks = [];
    this.drawDistance = 420;
  }

  register(object3d, x, z, radius = 60) {
    this.chunks.push({ object3d, x, z, radius });
  }

  setDrawDistance(dist) {
    this.drawDistance = dist;
  }

  update(playerPos) {
    const maxSq = this.drawDistance * this.drawDistance;
    for (const c of this.chunks) {
      const dx = c.x - playerPos.x;
      const dz = c.z - playerPos.z;
      const visible = dx * dx + dz * dz <= (maxSq + c.radius * c.radius);
      if (c.object3d.visible !== visible) c.object3d.visible = visible;
    }
  }
}
