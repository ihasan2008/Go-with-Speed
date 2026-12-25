import { getCarConfig, MAX_UPGRADE_LEVEL, UPGRADE_COST_TABLE } from '../vehicles/CarConfig.js';

export class GarageSystem {
  constructor(saveSystem) {
    this.saveSystem = saveSystem;
  }

  isUnlocked(carId) {
    return this.saveSystem.data.unlockedCars.includes(carId);
  }

  selectCar(carId) {
    if (!this.isUnlocked(carId)) return { ok: false, reason: 'Car is locked' };
    this.saveSystem.data.selectedCar = carId;
    this.saveSystem.save();
    return { ok: true };
  }

  buyCar(carId) {
    const cfg = getCarConfig(carId);
    if (this.isUnlocked(carId)) return { ok: false, reason: 'Already owned' };
    if (this.saveSystem.data.coins < cfg.price) return { ok: false, reason: 'Not enough coins' };
    this.saveSystem.data.coins -= cfg.price;
    this.saveSystem.data.unlockedCars.push(carId);
    this.saveSystem.data.selectedCar = carId;
    this.saveSystem.save();
    return { ok: true };
  }

  setPaint(carId, hex) {
    if (!this.saveSystem.data.customization[carId]) {
      this.saveSystem.data.customization[carId] = { paint: hex, wheels: 'sport' };
    } else {
      this.saveSystem.data.customization[carId].paint = hex;
    }
    this.saveSystem.save();
  }

  setWheels(carId, wheelId) {
    if (!this.saveSystem.data.customization[carId]) {
      this.saveSystem.data.customization[carId] = { paint: '#dc2626', wheels: wheelId };
    } else {
      this.saveSystem.data.customization[carId].wheels = wheelId;
    }
    this.saveSystem.save();
  }

  getUpgradeLevel(carId, key) {
    return this.saveSystem.data.upgrades[carId]?.[key] || 0;
  }

  getUpgradeCost(carId, key) {
    const lv = this.getUpgradeLevel(carId, key);
    if (lv >= MAX_UPGRADE_LEVEL) return null;
    return UPGRADE_COST_TABLE[lv];
  }

  buyUpgrade(carId, key) {
    const cost = this.getUpgradeCost(carId, key);
    if (cost === null) return { ok: false, reason: 'Max level' };
    if (this.saveSystem.data.coins < cost) return { ok: false, reason: 'Not enough coins' };
    this.saveSystem.data.coins -= cost;
    if (!this.saveSystem.data.upgrades[carId]) {
      this.saveSystem.data.upgrades[carId] = { engine: 0, brakes: 0, handling: 0, grip: 0 };
    }
    this.saveSystem.data.upgrades[carId][key] = (this.saveSystem.data.upgrades[carId][key] || 0) + 1;
    this.saveSystem.save();
    return { ok: true };
  }
}
