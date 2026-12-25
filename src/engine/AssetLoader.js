import * as THREE from 'three';
import { seededRandom } from '../utils/MathUtils.js';

/**
 * Zero-404 procedural texture generator + modular GLTF fallback hook.
 */
export class AssetLoader {
  constructor(maxAnisotropy = 4) {
    this.maxAnisotropy = Math.max(1, maxAnisotropy);
    this.textures = new Map();
  }

  configureTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAnisotropy;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  getAsphaltTexture(hasCenterLine = true, repeatY = 1) {
    const key = `asphalt_${hasCenterLine}_${repeatY}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const rand = seededRandom(42);

    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, size, size);

    // Fine aggregate noise
    for (let i = 0; i < 6500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = Math.floor(30 + rand() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle tire track darkening
    ctx.fillStyle = 'rgba(12, 14, 18, 0.24)';
    ctx.fillRect(size * 0.19, 0, size * 0.12, size);
    ctx.fillRect(size * 0.69, 0, size * 0.12, size);

    // Solid outer edge markings
    ctx.fillStyle = '#d4d8df';
    ctx.fillRect(16, 0, 8, size);
    ctx.fillRect(size - 24, 0, 8, size);

    // Dashed amber center divider
    if (hasCenterLine) {
      ctx.fillStyle = '#eab308';
      for (let y = 16; y < size; y += 96) {
        ctx.fillRect(size / 2 - 5, y, 10, 52);
      }
    }

    const tex = this.configureTexture(c, { repeatX: 1, repeatY, isColor: true });
    this.textures.set(key, tex);
    return tex;
  }

  getGrassTexture(repeat = 24) {
    const key = `grass_${repeat}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const rand = seededRandom(123);

    ctx.fillStyle = '#334d36';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const g = Math.floor(66 + rand() * 34);
      const r = Math.floor(g * 0.68);
      const b = Math.floor(g * 0.56);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 3, 3);
    }

    const tex = this.configureTexture(c, { repeatX: repeat, repeatY: repeat, isColor: true });
    this.textures.set(key, tex);
    return tex;
  }

  getSidewalkTexture(repeat = 8) {
    const key = `sidewalk_${repeat}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#7b828e';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#5e6570';
    ctx.lineWidth = 4;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }

    const tex = this.configureTexture(c, { repeatX: repeat, repeatY: repeat, isColor: true });
    this.textures.set(key, tex);
    return tex;
  }

  getBuildingFacadeTexture(paletteIndex = 0) {
    const key = `facade_${paletteIndex}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const palettes = [
      { base: '#2b3444', trim: '#1d2430', win: '#a5d8ff', lit: '#ffe08a' },
      { base: '#3d414a', trim: '#252930', win: '#93c5fd', lit: '#ffd27d' },
      { base: '#4a453f', trim: '#2e2a26', win: '#cbd5e1', lit: '#fcd34d' },
      { base: '#273a42', trim: '#172329', win: '#67e8f9', lit: '#fde68a' },
    ];
    const p = palettes[paletteIndex % palettes.length];
    const rand = seededRandom(200 + paletteIndex * 37);

    const w = 256;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, w, h);

    // Subtle concrete bands
    ctx.fillStyle = p.trim;
    for (let y = 0; y < h; y += 32) {
      ctx.fillRect(0, y, w, 4);
    }

    // Window grid
    const cols = 6;
    const rows = 14;
    const padX = 10;
    const cellW = w / cols;
    const cellH = h / rows;

    const ec = document.createElement('canvas');
    ec.width = w;
    ec.height = h;
    const ectx = ec.getContext('2d');
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cellW + padX * 0.5;
        const y = r * cellH + 8;
        const ww = cellW - padX;
        const wh = cellH - 14;
        const isLit = rand() > 0.56;
        ctx.fillStyle = isLit ? p.lit : p.win;
        ctx.fillRect(x, y, ww, wh);
        if (isLit) {
          ectx.fillStyle = p.lit;
          ectx.fillRect(x, y, ww, wh);
        }
      }
    }

    const result = {
      map: this.configureTexture(c, { isColor: true }),
      emissiveMap: this.configureTexture(ec, { isColor: true }),
    };
    this.textures.set(key, result);
    return result;
  }

  getContactShadowTexture() {
    const key = 'contact_shadow';
    if (this.textures.has(key)) return this.textures.get(key);

    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = this.configureTexture(c, { isColor: true });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    this.textures.set(key, tex);
    return tex;
  }

  getSmokeTexture() {
    const key = 'smoke';
    if (this.textures.has(key)) return this.textures.get(key);

    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(235, 240, 246, 0.72)');
    grad.addColorStop(0.5, 'rgba(210, 218, 228, 0.34)');
    grad.addColorStop(1, 'rgba(200, 208, 220, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = this.configureTexture(c, { isColor: true });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    this.textures.set(key, tex);
    return tex;
  }

  getCheckerTexture() {
    const key = 'checker';
    if (this.textures.has(key)) return this.textures.get(key);

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    const s = 32;
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#111620';
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
    const tex = this.configureTexture(c, { repeatX: 2, repeatY: 1, isColor: true });
    this.textures.set(key, tex);
    return tex;
  }

  dispose() {
    for (const val of this.textures.values()) {
      if (val?.dispose) val.dispose();
      else {
        val?.map?.dispose?.();
        val?.emissiveMap?.dispose?.();
      }
    }
    this.textures.clear();
  }
}
