import { RoadBuilder } from './Road.js';
import { BuildingsBuilder } from './Buildings.js';
import { EnvironmentBuilder } from './Environment.js';
import { TrafficSystem } from './Traffic.js';
import { WorldChunks } from './WorldChunks.js';

export class City {
  constructor(scene, physicsWorld, assetLoader, lighting, events) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.assetLoader = assetLoader;
    this.lighting = lighting;
    this.events = events;

    this.roads = new RoadBuilder(scene, physicsWorld, assetLoader);
    this.buildings = new BuildingsBuilder(scene, physicsWorld, assetLoader, lighting);
    this.environment = new EnvironmentBuilder(scene, lighting, assetLoader);
    this.traffic = new TrafficSystem(scene, this.environment, events);
    this.chunks = new WorldChunks();
  }

  setTrafficDensity(density) {
    this.traffic.setDensity(density);
  }

  applyTownTheme(town) {
    if (!town) return;
    this.roads.applyTownTheme(town);
    this.buildings.applyTownTheme(town);
    this.environment.applyTownTheme(town);
    this.lighting.applyTownTheme(town);
    this.traffic.setDensity(town.trafficDensity || 'medium');
  }

  update(dt, camera, playerController, collisionTracker) {
    const pPos = playerController ? playerController.getPosition() : null;
    this.environment.update(dt, camera, pPos, playerController ? this.events : null);
    this.traffic.update(dt, playerController, collisionTracker);
    if (pPos) {
      this.chunks.update(pPos);
    }
  }

  dispose() {
    this.traffic.dispose();
    this.environment.dispose();
    this.buildings.dispose();
    this.roads.dispose();
  }
}
