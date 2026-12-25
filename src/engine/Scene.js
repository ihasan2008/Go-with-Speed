import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export class GameScene {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x94b8da);
    this.scene.fog = new THREE.FogExp2(0x94b8da, 0.00185);

    const pmrem = new THREE.PMREMGenerator(renderer.instance);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();
  }

  add(...objects) {
    this.scene.add(...objects);
  }

  remove(...objects) {
    this.scene.remove(...objects);
  }

  dispose() {
    if (this.envRenderTarget) this.envRenderTarget.dispose();
  }
}
