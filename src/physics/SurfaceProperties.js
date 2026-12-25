export const SURFACE_TYPES = {
  asphalt: { grip: 1.0, drag: 0.0, name: 'Asphalt' },
  circuit: { grip: 1.12, drag: 0.0, name: 'Circuit Asphalt' },
  sidewalk: { grip: 0.88, drag: 0.08, name: 'Concrete' },
  grass: { grip: 0.62, drag: 0.35, name: 'Grass' },
  drift: { grip: 0.72, drag: 0.0, name: 'Drift Pad' },
};

export function getSurfaceAt(x, z) {
  // Drift plaza in Racing Zone
  if (x > 130 && x < 245 && z > -245 && z < -130) {
    return SURFACE_TYPES.drift;
  }
  // Circuit track area
  if (x > 110 && x < 310 && z > -110 && z < 160) {
    return SURFACE_TYPES.circuit;
  }
  // Main roads and highway grid
  const onNSRoad =
    Math.abs(x) < 12 ||
    Math.abs(x - 100) < 10 ||
    Math.abs(x + 100) < 10 ||
    Math.abs(x + 210) < 12;
  const onEWRoad =
    Math.abs(z) < 12 ||
    Math.abs(z - 100) < 10 ||
    Math.abs(z + 100) < 10 ||
    Math.abs(z - 210) < 14 ||
    Math.abs(z + 210) < 12;
  if (onNSRoad || onEWRoad) {
    return SURFACE_TYPES.asphalt;
  }
  // Inside city core blocks (concrete)
  if (Math.abs(x) < 120 && Math.abs(z) < 120) {
    return SURFACE_TYPES.sidewalk;
  }
  return SURFACE_TYPES.grass;
}
