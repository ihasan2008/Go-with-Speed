export class KeyboardControls {
  constructor(onAction) {
    this.onAction = onAction;
    this.keys = new Set();

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  handleKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'SELECT') {
        e.preventDefault();
      }
    }
    if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT') return;

    if (!this.keys.has(code)) {
      if (code === 'Escape') this.onAction?.('pause');
      else if (code === 'KeyC') this.onAction?.('camera');
      else if (code === 'KeyR') this.onAction?.('reset');
      else if (code === 'KeyL') this.onAction?.('headlights');
      else if (code === 'KeyQ') this.onAction?.('signalLeft');
      else if (code === 'KeyE') this.onAction?.('signalRight');
      else if (code === 'KeyZ') this.onAction?.('hazard');
      else if (code === 'KeyH') this.onAction?.('hornDown');
      else if (code === 'KeyM') this.onAction?.('map');
      else if (code === 'KeyV') this.onAction?.('mute');
    }
    this.keys.add(code);
  }

  handleKeyUp(e) {
    const code = e.code;
    if (code === 'KeyH' && this.keys.has('KeyH')) {
      this.onAction?.('hornUp');
    }
    this.keys.delete(code);
  }

  handleBlur() {
    if (this.keys.has('KeyH')) this.onAction?.('hornUp');
    this.keys.clear();
  }

  getState() {
    const throttle = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const brake = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    // +1 is left (rotate CCW around +Y when facing +Z), -1 is right
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0;
    const steer = left - right;
    const handbrake = this.keys.has('Space');
    const nitro = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    return { throttle, brake, steer, handbrake, nitro };
  }

  dispose() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
