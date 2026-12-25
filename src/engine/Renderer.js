import * as THREE from 'three';

export function detectSoftwareWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class Renderer {
  constructor(container, quality = 'high') {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.quality = quality;

    this.instance = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && quality !== 'low',
      powerPreference: 'high-performance',
    });

    this.instance.outputColorSpace = THREE.SRGBColorSpace;
    this.instance.toneMapping = THREE.ACESFilmicToneMapping;
    this.instance.toneMappingExposure = 1.08;
    this.instance.shadowMap.type = THREE.PCFSoftShadowMap;

    this.applyQuality(quality);
    this.resize();
    this.container.appendChild(this.instance.domElement);

    this.onContextLost = this.onContextLost.bind(this);
    this.onContextRestored = this.onContextRestored.bind(this);
    this.instance.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.instance.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  onContextLost(e) {
    e.preventDefault();
  }

  onContextRestored() {
    this.resize();
  }

  applyQuality(quality) {
    this.quality = quality;
    const dprCap = this.isSoftwareGl ? 1 : quality === 'low' ? 1 : quality === 'medium' ? 1.5 : Math.min(window.devicePixelRatio || 1, 2);
    this.instance.setPixelRatio(dprCap);
    this.instance.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.instance.setSize(w, h, false);
  }

  render(scene, camera) {
    this.instance.render(scene, camera);
  }

  getMaxAnisotropy() {
    return this.instance.capabilities.getMaxAnisotropy();
  }

  getContext() {
    return this.instance.getContext();
  }

  dispose() {
    this.instance.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.instance.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.instance.dispose();
  }
}
