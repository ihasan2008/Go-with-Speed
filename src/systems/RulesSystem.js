export const DISTRICT_SPEED_LIMITS = {
  residential: 60,
  waterfront: 75,
  downtown: 80,
  industrial: 90,
  highway: 140,
  drift: null,
  racing: null,
  'Residential Area': 60,
  Waterfront: 75,
  Downtown: 80,
  'Industrial Area': 90,
  Highway: 140,
  'Drift Plaza': null,
  'Racing Zone': null,
};

const SIGNAL_INTERSECTIONS = [
  { x: 0, z: 0 },
  { x: 0, z: -100 },
  { x: 0, z: 100 },
  { x: -100, z: 0 },
  { x: 100, z: 0 },
];

export class RulesSystem {
  constructor() {
    this.enabled = true;
    this.reset();
  }

  reset() {
    this.speedingTimer = 0;
    this.speedFineCooldown = 0;
    this.redLightCooldown = 0;
    this.greenRespectCooldown = 0;
    this.lightsWarnTimer = 0;
    this.lightsFineCooldown = 0;
    this.cleanTimer = 0;
    this.cleanStreak = 0;
    this.violations = 0;
    this.finesTotal = 0;
    this.bonusesTotal = 0;
    this.isSpeeding = false;
    this.lastIntersectionKey = '';
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (!this.enabled) {
      this.isSpeeding = false;
      this.speedingTimer = 0;
      this.lightsWarnTimer = 0;
    }
  }

  getSpeedLimit(district) {
    return Object.prototype.hasOwnProperty.call(DISTRICT_SPEED_LIMITS, district)
      ? DISTRICT_SPEED_LIMITS[district]
      : 80;
  }

  getRating() {
    if (this.violations === 0 && this.cleanStreak >= 2) return 'S';
    if (this.violations <= 1) return 'A';
    if (this.violations <= 3) return 'B';
    return 'C';
  }

  recordCollision(intensity, mode) {
    if (!this.enabled || intensity < 0.36) return null;
    if (mode !== 'free_drive' && mode !== 'traffic') return null;

    this.cleanTimer = 0;
    this.cleanStreak = 0;
    this.violations += 1;
    const fine = 20;
    this.finesTotal += fine;
    return { type: 'crash', text: `CRASH PENALTY -${fine} CR`, fine, tone: 'red' };
  }

  update(dt, { speedKmh, district, mode, pos, fwd, trafficPhase, isNight, headlightsOn }) {
    const events = [];
    const limit = this.getSpeedLimit(district);
    this.isSpeeding = limit !== null && speedKmh > limit + 10;

    if (!this.enabled || !pos || !fwd) {
      return { limit, isSpeeding: false, violations: this.violations, rating: this.getRating(), events };
    }

    const enforceCityRules = mode === 'free_drive' || mode === 'traffic';
    if (!enforceCityRules) {
      return { limit, isSpeeding: this.isSpeeding, violations: this.violations, rating: this.getRating(), events };
    }

    if (this.speedFineCooldown > 0) this.speedFineCooldown -= dt;
    if (this.redLightCooldown > 0) this.redLightCooldown -= dt;
    if (this.greenRespectCooldown > 0) this.greenRespectCooldown -= dt;
    if (this.lightsFineCooldown > 0) this.lightsFineCooldown -= dt;

    let hadViolation = false;

    // 1. District speed limit check (grace window: 2.2s above limit + 12 km/h)
    if (limit !== null && speedKmh > limit + 12) {
      this.speedingTimer += dt;
      if (this.speedingTimer >= 2.2 && this.speedFineCooldown <= 0) {
        this.speedingTimer = 0;
        this.speedFineCooldown = 9;
        this.violations += 1;
        const fine = 25;
        this.finesTotal += fine;
        hadViolation = true;
        events.push({ type: 'speeding', text: `SPEED LIMIT ${limit} — FINE -${fine} CR`, fine, tone: 'red' });
      }
    } else {
      this.speedingTimer = Math.max(0, this.speedingTimer - dt * 1.6);
    }

    // 2. Traffic light signal check at signalized intersections
    for (const inter of SIGNAL_INTERSECTIONS) {
      const dx = pos.x - inter.x;
      const dz = pos.z - inter.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 10.5 && speedKmh > 26 && this.redLightCooldown <= 0) {
        const travelingNS = Math.abs(fwd.z) >= Math.abs(fwd.x);
        const isRed = (travelingNS && trafficPhase === 'ew') || (!travelingNS && trafficPhase === 'ns');
        const key = `${inter.x},${inter.z},${trafficPhase}`;
        if (isRed && this.lastIntersectionKey !== key) {
          this.lastIntersectionKey = key;
          this.redLightCooldown = 6;
          this.violations += 1;
          const fine = 40;
          this.finesTotal += fine;
          hadViolation = true;
          events.push({ type: 'red_light', text: `RED LIGHT — FINE -${fine} CR`, fine, tone: 'red' });
          break;
        }
      } else if (dist >= 12 && dist <= 22 && speedKmh < 6 && this.greenRespectCooldown <= 0) {
        // Respecting a red light by coming to a full stop earns a courtesy bonus
        const travelingNS = Math.abs(fwd.z) >= Math.abs(fwd.x);
        const isRed = (travelingNS && trafficPhase === 'ew') || (!travelingNS && trafficPhase === 'ns');
        const key = `stop_${inter.x},${inter.z},${trafficPhase}`;
        if (isRed && this.lastIntersectionKey !== key) {
          this.lastIntersectionKey = key;
          this.greenRespectCooldown = 10;
          const bonus = 20;
          this.bonusesTotal += bonus;
          events.push({ type: 'signal_stop', text: `SIGNAL OBEYED +${bonus} CR`, bonus, tone: 'emerald' });
        }
      }
    }

    // 3. Night headlights rule
    if (isNight && !headlightsOn && speedKmh > 22) {
      this.lightsWarnTimer += dt;
      if (this.lightsWarnTimer >= 3.0 && this.lightsFineCooldown <= 0) {
        this.lightsWarnTimer = 0;
        this.lightsFineCooldown = 12;
        events.push({ type: 'headlights', text: 'TURN ON HEADLIGHTS [L]', fine: 0, tone: 'amber' });
      }
    } else {
      this.lightsWarnTimer = 0;
    }

    // 4. Clean driving streak & bonus
    if (hadViolation) {
      this.cleanTimer = 0;
      this.cleanStreak = 0;
    } else if (speedKmh > 18 && !this.isSpeeding && (!isNight || headlightsOn)) {
      this.cleanTimer += dt;
      if (this.cleanTimer >= 24) {
        this.cleanTimer = 0;
        this.cleanStreak = Math.min(3, this.cleanStreak + 1);
        const bonus = 60 * this.cleanStreak;
        this.bonusesTotal += bonus;
        events.push({
          type: 'clean_drive',
          text: `CLEAN DRIVE ×${this.cleanStreak} +${bonus} CR`,
          bonus,
          tone: 'emerald',
        });
      }
    }

    return {
      limit,
      isSpeeding: this.isSpeeding,
      violations: this.violations,
      rating: this.getRating(),
      cleanStreak: this.cleanStreak,
      events,
    };
  }
}
