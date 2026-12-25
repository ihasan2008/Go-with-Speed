export class GameLoop {
  constructor({ onFixedUpdate, onUpdate, onRender, isSoftwareGl = false, getContext = null }) {
    this.onFixedUpdate = onFixedUpdate;
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.isSoftwareGl = isSoftwareGl;
    this.getContext = getContext;

    this.fixedStep = 1 / 60;
    this.accumulator = 0;
    this.maxDelta = 0.05;
    this.running = false;
    this.rafId = 0;
    this.timeoutId = 0;
    this.lastTime = 0;
    this.tick = this.tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.scheduleNext();
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.timeoutId) clearTimeout(this.timeoutId);
    this.rafId = 0;
    this.timeoutId = 0;
  }

  scheduleNext() {
    if (!this.running) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (this.running) this.tick();
      });
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  afterDraw(cb) {
    const gl = this.getContext ? this.getContext() : null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.timeoutId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!this.running) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(cb, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  tick() {
    if (!this.running) return;
    const now = performance.now();
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!Number.isFinite(dt) || dt < 0) dt = this.fixedStep;
    if (dt > this.maxDelta) dt = this.maxDelta;

    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= this.fixedStep && steps < 4) {
      this.onFixedUpdate(this.fixedStep);
      this.accumulator -= this.fixedStep;
      steps += 1;
    }

    const alpha = this.accumulator / this.fixedStep;
    this.onUpdate(dt, alpha);
    this.onRender();
    this.scheduleNext();
  }
}
