import * as THREE from 'three';

export class GameScene {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x94b8da);
    this.scene.fog = new THREE.FogExp2(0x94b8da, 0.00185);

    // Skip the synchronous RoomEnvironment/PMREM render during startup.
    // The scene remains fully lit by the game's hemisphere and directional lights.
    this.envRenderTarget = null;
  }

  add(...objects) {
    this.scene.add(...objects);
  }

  remove(...objects) {
    this.scene.remove(...objects);
  }

  dispose() {
    this.envRenderTarget?.dispose();
  }
}
