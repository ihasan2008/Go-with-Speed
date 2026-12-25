import * as THREE from 'three';

export const LIGHTING_PRESETS = {
  day: {
    sky: 0x8fb8de,
    fog: 0x9fc2e2,
    fogDensity: 0.00175,
    sunColor: 0xfff3dc,
    sunIntensity: 2.35,
    hemiSky: 0xbfdcf7,
    hemiGround: 0x3b424d,
    hemiIntensity: 0.95,
    rimColor: 0x8fb6e8,
    rimIntensity: 0.45,
    exposure: 1.06,
    windowEmissive: 0.08,
    streetLightIntensity: 0,
    topColor: 0x2f6fb3,
    horizonColor: 0xc2dbf0,
    groundColor: 0x6c879e,
    orbColor: 0xfff6d1,
    cloudColor: 0xffffff,
    cloudOpacity: 0.42,
    starOpacity: 0,
  },
  sunset: {
    sky: 0xc97b5d,
    fog: 0xb76f57,
    fogDensity: 0.00215,
    sunColor: 0xffb36b,
    sunIntensity: 2.2,
    hemiSky: 0xe69f7f,
    hemiGround: 0x2c2b3d,
    hemiIntensity: 0.78,
    rimColor: 0x6b84c7,
    rimIntensity: 0.65,
    exposure: 1.04,
    windowEmissive: 0.65,
    streetLightIntensity: 1.25,
    topColor: 0x324578,
    horizonColor: 0xe88a55,
    groundColor: 0x523438,
    orbColor: 0xffcb7d,
    cloudColor: 0xffc99e,
    cloudOpacity: 0.38,
    starOpacity: 0.25,
  },
  night: {
    sky: 0x0b1220,
    fog: 0x0e1628,
    fogDensity: 0.00245,
    sunColor: 0x7ea1d6,
    sunIntensity: 0.7,
    hemiSky: 0x1e3050,
    hemiGround: 0x0e1218,
    hemiIntensity: 0.58,
    rimColor: 0x3c5f96,
    rimIntensity: 0.5,
    exposure: 1.2,
    windowEmissive: 1.5,
    streetLightIntensity: 2.2,
    topColor: 0x050914,
    horizonColor: 0x16243d,
    groundColor: 0x0a0e18,
    orbColor: 0xdbeafe,
    cloudColor: 0x334155,
    cloudOpacity: 0.08,
    starOpacity: 0.88,
  },
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _cOut = new THREE.Color();

function lerpHex(targetColor, hexA, hexB, t) {
  _cA.setHex(hexA);
  _cB.setHex(hexB);
  _cOut.lerpColors(_cA, _cB, t);
  targetColor.copy(_cOut);
}

function lerpNum(a, b, t) {
  return a + (b - a) * t;
}

export class Lighting {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.preset = 'day';
    this.dayTime = 10.5; // 24h clock (starts crisp morning)
    this.cycleSpeedHoursPerSec = 24 / 180; // full 24h cycle every 3 minutes
    this.fogScale = 1.0;

    this.hemi = new THREE.HemisphereLight(0xbfdcf7, 0x3b424d, 0.95);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff3dc, 2.35);
    this.sun.castShadow = quality !== 'low';
    const mapSize = quality === 'high' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(mapSize, mapSize);
    const d = 82;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.sun.position.set(75, 115, 55);
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.rim = new THREE.DirectionalLight(0x8fb6e8, 0.45);
    this.rim.position.set(-70, 50, -80);
    scene.add(this.rim);

    this.windowMaterials = [];
    this.streetLampMaterials = [];
    this.sunOffset = new THREE.Vector3(75, 115, 55);

    this.buildSkyDome();
    this.buildClouds();
    this.buildStars();
  }

  buildSkyDome() {
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x2f6fb3) },
      horizonColor: { value: new THREE.Color(0xbdd7ee) },
      groundColor: { value: new THREE.Color(0x526478) },
    };
    const skyGeo = new THREE.SphereGeometry(760, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 groundColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.52))
            : mix(horizonColor, groundColor, clamp(-h * 3.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    this.orbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false });
    this.sunOrbOffset = new THREE.Vector3(220, 260, -190);
    this.sunOrb = new THREE.Mesh(new THREE.SphereGeometry(22, 16, 12), this.orbMat);
    this.sunOrb.position.copy(this.sunOrbOffset);
    this.scene.add(this.sunOrb);
  }

  buildClouds() {
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      fog: true,
      depthWrite: false,
    });
    this.cloudMat = cloudMat;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const spots = [
      [-180, 130, -240, 75, 10, 38],
      [140, 145, -180, 90, 12, 42],
      [-260, 155, 120, 82, 11, 36],
      [210, 138, 190, 68, 9, 32],
      [0, 165, 290, 96, 11, 44],
      [-80, 152, -320, 72, 9, 34],
      [310, 142, -40, 78, 10, 36],
      [-320, 148, -140, 84, 10, 40],
    ];
    for (const [x, y, z, sx, sy, sz] of spots) {
      const m = new THREE.Mesh(geo, cloudMat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      this.cloudGroup.add(m);
    }
    this.scene.add(this.cloudGroup);
  }

  buildStars() {
    const count = 320;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.18 + Math.random() * 0.82);
      const r = 680;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 2.6,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.starPoints = new THREE.Points(g, m);
    this.scene.add(this.starPoints);
  }

  registerWindowMaterial(mat) {
    this.windowMaterials.push(mat);
  }

  registerStreetLampMaterial(mat) {
    this.streetLampMaterials.push(mat);
  }

  applyTownTheme(town) {
    this.fogScale = town?.fogScale || 1.0;
  }

  setDayTime(hours) {
    this.dayTime = ((hours % 24) + 24) % 24;
  }

  getClockState() {
    const h = Math.floor(this.dayTime) % 24;
    const m = Math.floor((this.dayTime - Math.floor(this.dayTime)) * 60);
    const clockText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    let phaseLabel = 'Day';
    if (this.dayTime >= 5 && this.dayTime < 7.5) phaseLabel = 'Dawn';
    else if (this.dayTime >= 7.5 && this.dayTime < 17) phaseLabel = 'Day';
    else if (this.dayTime >= 17 && this.dayTime < 19.6) phaseLabel = 'Sunset';
    else phaseLabel = 'Night';
    const isNight = this.dayTime < 6.0 || this.dayTime >= 19.2;
    return { clockText, phaseLabel, isNight, dayTime: this.dayTime };
  }

  updateCycle(dt, rendererInstance) {
    this.dayTime = (this.dayTime + dt * this.cycleSpeedHoursPerSec) % 24;

    // Pick blend pair across Day / Sunset / Night / Dawn
    const h = this.dayTime;
    let pA = LIGHTING_PRESETS.day;
    let pB = LIGHTING_PRESETS.day;
    let t = 0;

    if (h >= 7.5 && h < 16.5) {
      pA = LIGHTING_PRESETS.day; pB = LIGHTING_PRESETS.day; t = 0;
      this.preset = 'day';
    } else if (h >= 16.5 && h < 18.4) {
      pA = LIGHTING_PRESETS.day; pB = LIGHTING_PRESETS.sunset;
      t = (h - 16.5) / 1.9;
      this.preset = t > 0.5 ? 'sunset' : 'day';
    } else if (h >= 18.4 && h < 20.0) {
      pA = LIGHTING_PRESETS.sunset; pB = LIGHTING_PRESETS.night;
      t = (h - 18.4) / 1.6;
      this.preset = t > 0.5 ? 'night' : 'sunset';
    } else if (h >= 20.0 || h < 4.8) {
      pA = LIGHTING_PRESETS.night; pB = LIGHTING_PRESETS.night; t = 0;
      this.preset = 'night';
    } else if (h >= 4.8 && h < 6.2) {
      pA = LIGHTING_PRESETS.night; pB = LIGHTING_PRESETS.sunset;
      t = (h - 4.8) / 1.4;
      this.preset = t > 0.5 ? 'sunset' : 'night';
    } else {
      pA = LIGHTING_PRESETS.sunset; pB = LIGHTING_PRESETS.day;
      t = (h - 6.2) / 1.3;
      this.preset = t > 0.5 ? 'day' : 'sunset';
    }

    // Blend scene & light colors smoothly
    lerpHex(this.scene.background, pA.sky, pB.sky, t);
    lerpHex(this.scene.fog.color, pA.fog, pB.fog, t);
    this.scene.fog.density = lerpNum(pA.fogDensity, pB.fogDensity, t) * this.fogScale;

    lerpHex(this.sun.color, pA.sunColor, pB.sunColor, t);
    this.sun.intensity = lerpNum(pA.sunIntensity, pB.sunIntensity, t);
    lerpHex(this.hemi.color, pA.hemiSky, pB.hemiSky, t);
    lerpHex(this.hemi.groundColor, pA.hemiGround, pB.hemiGround, t);
    this.hemi.intensity = lerpNum(pA.hemiIntensity, pB.hemiIntensity, t);
    lerpHex(this.rim.color, pA.rimColor, pB.rimColor, t);
    this.rim.intensity = lerpNum(pA.rimIntensity, pB.rimIntensity, t);

    // Move sun/moon orb in a smooth arc across the sky
    const isNightOrb = h < 5.6 || h >= 19.6;
    const arcT = isNightOrb
      ? ((h >= 19.6 ? h - 19.6 : h + 4.4) / 10.0)
      : ((h - 5.6) / 14.0);
    const angle = arcT * Math.PI;
    const sx = Math.cos(angle) * 280;
    const sy = Math.max(38, Math.sin(angle) * 280);
    this.sunOrbOffset.set(sx, sy, -190);
    this.sunOrb.position.copy(this.sunOrbOffset);
    this.sunOffset.set(sx * 0.35, Math.max(46, sy * 0.48), -75);

    if (this.skyUniforms) {
      lerpHex(this.skyUniforms.topColor.value, pA.topColor, pB.topColor, t);
      lerpHex(this.skyUniforms.horizonColor.value, pA.horizonColor, pB.horizonColor, t);
      lerpHex(this.skyUniforms.groundColor.value, pA.groundColor, pB.groundColor, t);
      lerpHex(this.orbMat.color, pA.orbColor, pB.orbColor, t);
      lerpHex(this.cloudMat.color, pA.cloudColor, pB.cloudColor, t);
      this.cloudMat.opacity = lerpNum(pA.cloudOpacity, pB.cloudOpacity, t);
      this.starPoints.material.opacity = lerpNum(pA.starOpacity, pB.starOpacity, t);
    }

    if (rendererInstance) {
      rendererInstance.toneMappingExposure = lerpNum(pA.exposure, pB.exposure, t);
    }

    const winEm = lerpNum(pA.windowEmissive, pB.windowEmissive, t);
    const lampEm = lerpNum(pA.streetLightIntensity, pB.streetLightIntensity, t);
    for (const mat of this.windowMaterials) mat.emissiveIntensity = winEm;
    for (const mat of this.streetLampMaterials) mat.emissiveIntensity = Math.max(0.15, lampEm);

    return this.getClockState();
  }

  applyPreset(name, rendererInstance) {
    if (name === 'night') this.dayTime = 22.5;
    else if (name === 'sunset') this.dayTime = 18.0;
    else this.dayTime = 10.5;
    this.updateCycle(0, rendererInstance);
  }

  followTarget(targetPos) {
    this.sun.position.copy(targetPos).add(this.sunOffset);
    this.sun.target.position.copy(targetPos);
    if (this.skyDome) this.skyDome.position.set(targetPos.x, 0, targetPos.z);
    if (this.starPoints) this.starPoints.position.set(targetPos.x, 0, targetPos.z);
    if (this.sunOrb && this.sunOrbOffset) {
      this.sunOrb.position.set(
        targetPos.x + this.sunOrbOffset.x,
        this.sunOrbOffset.y,
        targetPos.z + this.sunOrbOffset.z
      );
    }
    if (this.cloudGroup) {
      this.cloudGroup.position.x = targetPos.x + Math.sin(performance.now() * 0.00004) * 35;
      this.cloudGroup.position.z = targetPos.z;
    }
  }

  applyQuality(quality) {
    this.sun.castShadow = quality !== 'low';
  }
}
