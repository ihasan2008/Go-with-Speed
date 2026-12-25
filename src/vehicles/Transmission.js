export class Transmission {
  constructor() {
    this.gear = 1;
    this.rpm = 0.14;
    this.displayGear = '1';
    this.lastGear = 1;
    this.gearRatios = [0, 42, 78, 118, 162, 212, 340];
  }

  update(speedKmh, forwardSpeedMs, throttle, maxSpeedKmh = 240) {
    if (forwardSpeedMs < -0.6) {
      this.displayGear = 'R';
      this.rpm = Math.min(0.95, 0.22 + Math.abs(speedKmh) / 65);
      return { gear: this.displayGear, rpm: this.rpm, shifted: false };
    }
    if (speedKmh < 1.2 && throttle < 0.05) {
      this.displayGear = 'N';
      this.rpm = 0.14;
      this.lastGear = 1;
      return { gear: this.displayGear, rpm: this.rpm, shifted: false };
    }

    const scale = maxSpeedKmh / 240;
    let nextGear = 1;
    for (let g = 1; g < this.gearRatios.length; g++) {
      if (speedKmh >= this.gearRatios[g] * scale) nextGear = g + 1;
    }
    nextGear = Math.min(6, Math.max(1, nextGear));

    const low = this.gearRatios[nextGear - 1] * scale;
    const high = this.gearRatios[nextGear] * scale;
    const ratio = (speedKmh - low) / Math.max(15, high - low);
    const shifted = nextGear !== this.lastGear;
    this.lastGear = nextGear;
    this.gear = nextGear;
    this.displayGear = String(nextGear);
    this.rpm = Math.max(0.18, Math.min(0.99, ratio * 0.85 + 0.15 + throttle * 0.06));

    return { gear: this.displayGear, rpm: this.rpm, shifted };
  }
}
