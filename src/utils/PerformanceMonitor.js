export class PerformanceMonitor {
  constructor() {
    this.frames = 0;
    this.elapsed = 0;
    this.fps = 60;
    this.frameMs = 16.6;
  }

  sample(dt) {
    this.frames += 1;
    this.elapsed += dt;
    this.frameMs = dt * 1000;
    if (this.elapsed >= 0.5) {
      this.fps = Math.round(this.frames / this.elapsed);
      this.frames = 0;
      this.elapsed = 0;
    }
    return this.fps;
  }
}
