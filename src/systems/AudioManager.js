/**
 * Procedural Web Audio synthesizer — zero external audio file dependencies.
 * Generates engine note, RPM pitch, gear shift blip, tire screech, nitro whoosh,
 * collision impact, countdown beeps, UI clicks, and a driving bassline music loop.
 */
export class AudioManager {
  constructor(settings = {}) {
    this.ctx = null;
    this.masterSfx = null;
    this.masterMusic = null;
    this.sfxVolume = settings.sfxVolume ?? 0.75;
    this.musicVolume = settings.musicVolume ?? 0.35;
    this.muted = false;
    this.initialized = false;

    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;

    this.skidGain = null;
    this.skidFilter = null;
    this.nitroGain = null;

    this.musicTimer = null;
    this.musicStep = 0;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window['webkitAudioContext'];
      if (!AC) return;
      this.ctx = new AC();

      this.masterSfx = this.ctx.createGain();
      this.masterSfx.gain.value = this.muted ? 0 : this.sfxVolume;
      this.masterSfx.connect(this.ctx.destination);

      this.masterMusic = this.ctx.createGain();
      this.masterMusic.gain.value = this.muted ? 0 : this.musicVolume;
      this.masterMusic.connect(this.ctx.destination);

      this.initEngine();
      this.initSkidAndNitro();
      this.startMusicLoop();
      this.initialized = true;
    } catch {
      // Ignore audio failures in restricted environments
    }
  }

  initEngine() {
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 360;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 65;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 130;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterSfx);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  initSkidAndNitro() {
    const bufferSize = this.ctx.sampleRate * 1.5;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    // Tire skid noise
    const skidSrc = this.ctx.createBufferSource();
    skidSrc.buffer = noiseBuffer;
    skidSrc.loop = true;
    this.skidFilter = this.ctx.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.value = 1450;
    this.skidFilter.Q.value = 5.5;
    this.skidGain = this.ctx.createGain();
    this.skidGain.gain.value = 0;
    skidSrc.connect(this.skidFilter);
    this.skidFilter.connect(this.skidGain);
    this.skidGain.connect(this.masterSfx);
    skidSrc.start();

    // Nitro boost roar
    const nitroSrc = this.ctx.createBufferSource();
    nitroSrc.buffer = noiseBuffer;
    nitroSrc.loop = true;
    const nitroFilter = this.ctx.createBiquadFilter();
    nitroFilter.type = 'bandpass';
    nitroFilter.frequency.value = 420;
    nitroFilter.Q.value = 1.2;
    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0;
    nitroSrc.connect(nitroFilter);
    nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.masterSfx);
    nitroSrc.start();
  }

  startMusicLoop() {
    const bassNotes = [55, 55, 65.41, 55, 73.42, 65.41, 49, 49];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.musicVolume <= 0.01 || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = bassNotes[this.musicStep % bassNotes.length];
      this.musicStep += 1;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(420, now);
      f.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

      osc.connect(f);
      f.connect(g);
      g.connect(this.masterMusic);
      osc.start(now);
      osc.stop(now + 0.24);
    }, 260);
  }

  setVolumes(sfx, music) {
    this.sfxVolume = sfx;
    this.musicVolume = music;
    if (this.masterSfx) this.masterSfx.gain.value = this.muted ? 0 : sfx;
    if (this.masterMusic) this.masterMusic.gain.value = this.muted ? 0 : music;
  }

  toggleMute() {
    this.muted = !this.muted;
    this.setVolumes(this.sfxVolume, this.musicVolume);
    return this.muted;
  }

  updateDriving({ active, rpm = 0.14, throttle = 0, drifting = false, nitro = false }) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetVol = active ? 0.09 + throttle * 0.09 + (nitro ? 0.05 : 0) : 0;
    const baseFreq = 58 + rpm * 165 + (nitro ? 40 : 0);

    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(280 + rpm * 1100, now, 0.06);

    this.skidGain.gain.setTargetAtTime(active && drifting ? 0.085 : 0, now, 0.05);
    this.nitroGain.gain.setTargetAtTime(active && nitro ? 0.14 : 0, now, 0.04);
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.14) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.masterSfx);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playClick() {
    this.playTone(620, 0.055, 'triangle', 0.08);
  }

  playGearShift() {
    this.playTone(190, 0.06, 'sawtooth', 0.06);
  }

  playCountdown(isGo = false) {
    this.playTone(isGo ? 880 : 440, isGo ? 0.34 : 0.16, 'triangle', 0.18);
  }

  playCheckpoint() {
    this.playTone(720, 0.08, 'sine', 0.12);
    window.setTimeout(() => this.playTone(980, 0.12, 'sine', 0.12), 70);
  }

  playNearMiss() {
    this.playTone(540, 0.1, 'triangle', 0.1);
  }

  playCoin() {
    this.playTone(880, 0.08, 'sine', 0.11);
    window.setTimeout(() => this.playTone(1320, 0.12, 'sine', 0.11), 65);
  }

  playBoost() {
    this.playTone(260, 0.22, 'sawtooth', 0.11);
    window.setTimeout(() => this.playTone(520, 0.26, 'triangle', 0.12), 70);
  }

  playCollision(intensity = 0.5) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    g.gain.setValueAtTime(0.28 * Math.min(1, intensity + 0.2), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterSfx);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  startHorn() {
    if (!this.initialized || !this.ctx || this.muted || this.hornActive) return;
    this.hornActive = true;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1850;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);

    const o1 = this.ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 410;
    const o2 = this.ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 515;

    o1.connect(filter);
    o2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterSfx);
    o1.start(now);
    o2.start(now);
    this.hornNodes = { o1, o2, gain };
  }

  stopHorn() {
    if (!this.hornActive) return;
    this.hornActive = false;
    const nodes = this.hornNodes;
    this.hornNodes = null;
    if (nodes && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setValueAtTime(Math.max(0.001, nodes.gain.gain.value), now);
        nodes.gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        nodes.o1.stop(now + 0.06);
        nodes.o2.stop(now + 0.06);
      } catch {
        // Ignore already-stopped nodes
      }
    }
  }

  playIndicatorTick(on = true) {
    this.playTone(on ? 980 : 780, 0.028, 'triangle', 0.04);
  }

  playRuleFine() {
    this.playTone(260, 0.14, 'sawtooth', 0.12);
    window.setTimeout(() => this.playTone(190, 0.2, 'sawtooth', 0.12), 110);
  }

  dispose() {
    this.stopHorn();
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.ctx) this.ctx.close().catch(() => {});
  }
}
