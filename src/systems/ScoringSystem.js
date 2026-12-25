export class ScoringSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.totalScore = 0;
    this.activeDriftScore = 0;
    this.combo = 1;
    this.driftGraceTimer = 0;
    this.nearMisses = 0;
  }

  updateDrift(dt, isDrifting, speedKmh, angleDeg) {
    if (isDrifting && speedKmh > 28) {
      const rate = (speedKmh * 0.65 + angleDeg * 2.4) * this.combo;
      this.activeDriftScore += rate * dt;
      this.driftGraceTimer = 1.1;
      this.combo = Math.min(5, +(this.combo + dt * 0.35).toFixed(2));
    } else if (this.driftGraceTimer > 0) {
      this.driftGraceTimer -= dt;
      if (this.driftGraceTimer <= 0) {
        this.bankDrift();
      }
    }
    return {
      activeDriftScore: Math.round(this.activeDriftScore),
      combo: Math.floor(this.combo),
      totalScore: Math.round(this.totalScore),
    };
  }

  bankDrift() {
    if (this.activeDriftScore > 20) {
      this.totalScore += this.activeDriftScore;
    }
    this.activeDriftScore = 0;
    this.combo = 1;
    this.driftGraceTimer = 0;
  }

  addNearMiss(speedKmh) {
    this.nearMisses += 1;
    this.totalScore += Math.round(120 + speedKmh * 1.4);
  }
}
