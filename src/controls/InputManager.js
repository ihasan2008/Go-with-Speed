import { KeyboardControls } from './KeyboardControls.js';
import { TouchControls } from './TouchControls.js';

export class InputManager {
  constructor(uiRoot, onAction) {
    this.keyboard = new KeyboardControls(onAction);
    this.touch = new TouchControls(uiRoot, 'wheel', onAction);
    this.sensitivity = 1.0;
    this.cockpitMode = 'auto'; // 'auto' | 'always' | 'hidden'
    this.isPlaying = false;
    this.locked = false;
  }

  shouldShowCockpit() {
    if (!this.isPlaying) return false;
    if (this.cockpitMode === 'always') return true;
    if (this.cockpitMode === 'hidden') return false;
    return TouchControls.isTouchDevice();
  }

  setCockpitMode(mode) {
    this.cockpitMode = mode || 'auto';
    this.touch.setVisible(this.shouldShowCockpit());
  }

  setTouchActive(flag) {
    this.isPlaying = !!flag;
    this.touch.setVisible(this.shouldShowCockpit());
  }

  setSteeringMode(mode) {
    this.touch.setSteeringMode(mode);
  }

  setSensitivity(value) {
    this.sensitivity = value;
  }

  setLocked(flag) {
    this.locked = flag;
  }

  updateCockpitVisuals(state) {
    this.touch.updateVisuals(state);
  }

  getDrivingInput() {
    if (this.locked) {
      return { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false, sensitivity: this.sensitivity };
    }
    const k = this.keyboard.getState();
    const t = this.touch.getState();
    return {
      throttle: Math.max(k.throttle, t.throttle),
      brake: Math.max(k.brake, t.brake),
      steer: k.steer !== 0 ? k.steer : t.steer,
      handbrake: k.handbrake || t.handbrake,
      nitro: k.nitro || t.nitro,
      sensitivity: this.sensitivity,
    };
  }

  dispose() {
    this.keyboard.dispose();
    this.touch.dispose();
  }
}
