import { CAR_CONFIGS } from '../vehicles/CarConfig.js';

const STORAGE_KEY = 'go_with_speed_save_v1';

export function createDefaultSave() {
  const upgrades = {};
  const customization = {};
  for (const car of CAR_CONFIGS) {
    upgrades[car.id] = { engine: 0, brakes: 0, handling: 0, grip: 0 };
    customization[car.id] = { paint: car.defaultColor, wheels: car.defaultWheel };
  }
  return {
    version: 2,
    coins: 2200,
    level: 1,
    xp: 0,
    points: 0,
    selectedCar: 'sports',
    unlockedCars: ['sports'],
    selectedTown: 'dhaka',
    unlockedTowns: ['dhaka'],
    dayTime: 10.5,
    upgrades,
    customization,
    records: {
      bestRaceTime: null,
      bestTimeTrial: null,
      bestDriftScore: 0,
      bestTrafficScore: 0,
      timeTrialLeaderboard: [],
    },
    stats: {
      totalDistanceKm: 0,
      totalDrifts: 0,
      racesWon: 0,
      racesCompleted: 0,
      challengesCompleted: 0,
      topSpeedKmh: 0,
      totalCollisions: 0,
    },
    settings: {
      quality: 'medium',
      sfxVolume: 0.75,
      musicVolume: 0.35,
      cameraSensitivity: 1.0,
      controlSensitivity: 1.0,
      trafficDensity: 'medium',
      mobileSteering: 'wheel',
      cockpitControls: 'auto',
      trafficRules: true,
      timeOfDay: 'day',
    },
  };
}

export class SaveSystem {
  constructor() {
    this.data = this.load();
  }

  mergeDefaults(raw) {
    const def = createDefaultSave();
    if (!raw || typeof raw !== 'object') return def;
    const out = {
      ...def,
      ...raw,
      coins: Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : def.coins,
      level: Number.isFinite(raw.level) && raw.level >= 1 ? Math.floor(raw.level) : def.level,
      xp: Number.isFinite(raw.xp) && raw.xp >= 0 ? Math.floor(raw.xp) : def.xp,
      points: Number.isFinite(raw.points) && raw.points >= 0 ? Math.floor(raw.points) : def.points,
      unlockedCars: Array.isArray(raw.unlockedCars) && raw.unlockedCars.length > 0
        ? Array.from(new Set(['sports', ...raw.unlockedCars]))
        : def.unlockedCars,
      unlockedTowns: Array.isArray(raw.unlockedTowns) && raw.unlockedTowns.length > 0
        ? Array.from(new Set(['dhaka', ...raw.unlockedTowns]))
        : def.unlockedTowns,
      dayTime: Number.isFinite(raw.dayTime) ? ((raw.dayTime % 24) + 24) % 24 : def.dayTime,
      upgrades: { ...def.upgrades, ...(raw.upgrades || {}) },
      customization: { ...def.customization, ...(raw.customization || {}) },
      records: { ...def.records, ...(raw.records || {}) },
      stats: { ...def.stats, ...(raw.stats || {}) },
      settings: { ...def.settings, ...(raw.settings || {}) },
    };
    if (!out.unlockedCars.includes(out.selectedCar)) out.selectedCar = 'sports';
    if (!out.unlockedTowns.includes(out.selectedTown)) out.selectedTown = 'dhaka';
    return out;
  }

  load() {
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      if (!text) return createDefaultSave();
      return this.mergeDefaults(JSON.parse(text));
    } catch {
      return createDefaultSave();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    this.data = createDefaultSave();
    this.save();
    return this.data;
  }

  exportJSON() {
    return JSON.stringify(this.data, null, 2);
  }

  importJSON(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      this.data = this.mergeDefaults(parsed);
      this.save();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid save JSON file.' };
    }
  }
}
