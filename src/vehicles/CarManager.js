import { CAR_CONFIGS, getCarConfig, getUpgradedSpecs } from './CarConfig.js';
import { Car } from './Car.js';
import { CarCustomization } from './CarCustomization.js';
import { Transmission } from './Transmission.js';
import { VehicleController } from '../physics/VehicleController.js';

export class CarManager {
  constructor(scene, physicsWorld, assetLoader) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.assetLoader = assetLoader;
    this.transmission = new Transmission();
    this.activeCar = null;
    this.controller = null;
    this.activeConfig = CAR_CONFIGS[0];
    this.activeSpecs = CAR_CONFIGS[0];
  }

  spawnPlayerCar(carId, saveData, spawn = { x: 0, y: 1.25, z: -20, yaw: 0 }) {
    if (this.activeCar) {
      this.scene.remove(this.activeCar.root);
      this.activeCar.dispose();
      this.activeCar = null;
    }
    if (this.controller) {
      this.controller.dispose();
      this.controller = null;
    }

    const baseConfig = getCarConfig(carId);
    const custom = saveData.customization?.[carId] || {};
    const upgrades = saveData.upgrades?.[carId] || {};
    this.activeConfig = baseConfig;
    this.activeSpecs = getUpgradedSpecs(baseConfig, upgrades);

    const paintHex = CarCustomization.getPaintHex(custom.paint, baseConfig.defaultColor);
    const wheelStyleId = custom.wheels || baseConfig.defaultWheel;

    this.activeCar = new Car(baseConfig, {
      paintHex,
      wheelStyleId,
      contactShadowTex: this.assetLoader.getContactShadowTexture(),
      isPlayer: true,
    });
    this.scene.add(this.activeCar.root);

    this.controller = new VehicleController(this.physicsWorld, this.activeSpecs, spawn);
    this.activeCar.syncWithPhysics(this.controller);
    return { car: this.activeCar, controller: this.controller };
  }

  updateLiveSpecs(carId, saveData) {
    const baseConfig = getCarConfig(carId);
    const upgrades = saveData.upgrades?.[carId] || {};
    this.activeSpecs = getUpgradedSpecs(baseConfig, upgrades);
    if (this.controller) {
      this.controller.updateSpecs(this.activeSpecs);
    }
  }

  setNightMode(isNight) {
    if (this.activeCar) this.activeCar.setNightMode(isNight);
  }

  dispose() {
    if (this.activeCar) {
      this.scene.remove(this.activeCar.root);
      this.activeCar.dispose();
      this.activeCar = null;
    }
    if (this.controller) {
      this.controller.dispose();
      this.controller = null;
    }
  }
}
