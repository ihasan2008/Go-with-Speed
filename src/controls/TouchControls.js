const STEERING_WHEEL_SVG = `
<svg class="wheel-svg" viewBox="0 0 160 160" aria-hidden="true">
  <defs>
    <linearGradient id="rimGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#303642" />
      <stop offset="50%" stop-color="#141820" />
      <stop offset="100%" stop-color="#252b36" />
    </linearGradient>
    <linearGradient id="spokeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7c8799" />
      <stop offset="55%" stop-color="#434b59" />
      <stop offset="100%" stop-color="#222731" />
    </linearGradient>
  </defs>
  <!-- Outer rim shadow -->
  <circle cx="80" cy="80" r="66" fill="none" stroke="#06080c" stroke-width="20" opacity="0.65" />
  <!-- Leather rim -->
  <circle cx="80" cy="80" r="66" fill="none" stroke="url(#rimGrad)" stroke-width="16" />
  <circle cx="80" cy="80" r="66" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
  <!-- Perforated side grip accents -->
  <path d="M 19 56 A 66 66 0 0 0 19 104" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="17" stroke-dasharray="2 5" />
  <path d="M 141 56 A 66 66 0 0 1 141 104" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="17" stroke-dasharray="2 5" />
  <!-- Red 12 o'clock centering stripe -->
  <rect x="75" y="6" width="10" height="16" rx="2" fill="#ef4444" />
  <!-- 3 brushed aluminum spokes -->
  <path d="M 22 76 L 62 72 L 62 88 L 22 88 Z" fill="url(#spokeGrad)" />
  <path d="M 138 76 L 98 72 L 98 88 L 138 88 Z" fill="url(#spokeGrad)" />
  <path d="M 70 96 L 90 96 L 95 142 L 65 142 Z" fill="url(#spokeGrad)" />
  <!-- Center airbag / horn hub -->
  <circle cx="80" cy="82" r="24" fill="#171c26" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
  <circle cx="80" cy="82" r="18" fill="none" stroke="#f59e0b" stroke-width="1.5" opacity="0.7" />
  <text x="80" y="86" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="1.2">GWS</text>
</svg>
`;

export class TouchControls {
  constructor(rootEl, steeringMode = 'wheel', onAction = null) {
    this.rootEl = rootEl;
    this.steeringMode = steeringMode === 'buttons' ? 'buttons' : 'wheel';
    this.onAction = onAction;
    this.visible = false;
    this.state = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
    this.wheelPointerId = null;
    this.isDraggingWheel = false;

    this.refs = {};
    this.container = document.createElement('div');
    this.container.className = 'touch-controls hidden';
    this.rootEl.appendChild(this.container);
    this.render();
  }

  static isTouchDevice() {
    return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  }

  setVisible(flag) {
    this.visible = flag;
    this.container.classList.toggle('hidden', !flag);
    if (!flag) {
      this.state = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
      this.isDraggingWheel = false;
      this.wheelPointerId = null;
    }
  }

  setSteeringMode(mode) {
    const next = mode === 'buttons' ? 'buttons' : 'wheel';
    if (next === this.steeringMode) return;
    this.steeringMode = next;
    this.render();
  }

  bindHold(btn, onDown, onUp) {
    const down = (e) => {
      e.preventDefault();
      try { btn.setPointerCapture?.(e.pointerId); } catch {}
      btn.classList.add('pressed');
      onDown();
    };
    const up = (e) => {
      e.preventDefault();
      btn.classList.remove('pressed');
      onUp();
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  }

  render() {
    this.container.innerHTML = '';
    this.refs = {};

    // Left Zone: Cockpit switches + Steering wheel / paddles
    const leftCluster = document.createElement('div');
    leftCluster.className = 'cockpit-left';

    const switchRow = document.createElement('div');
    switchRow.className = 'cockpit-switch-row';

    const makeSwitch = (id, html, label, onClick) => {
      const b = document.createElement('button');
      b.className = 'cockpit-switch';
      b.id = id;
      b.innerHTML = html;
      b.setAttribute('aria-label', label);
      b.title = label;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        onClick();
      });
      return b;
    };

    const sigL = makeSwitch('ck-sig-l', '<span class="ck-arrow">◄</span>', 'Left Turn Signal (Q)', () => this.onAction?.('signalLeft'));
    const hazBtn = makeSwitch('ck-haz', '<span class="ck-text">HAZ</span>', 'Hazard Lights (Z)', () => this.onAction?.('hazard'));
    const sigR = makeSwitch('ck-sig-r', '<span class="ck-arrow">►</span>', 'Right Turn Signal (E)', () => this.onAction?.('signalRight'));
    const lightsBtn = makeSwitch('ck-lights', '<span class="ck-text">LIGHT</span>', 'Headlights (L)', () => this.onAction?.('headlights'));

    const hornBtn = document.createElement('button');
    hornBtn.className = 'cockpit-switch cockpit-horn';
    hornBtn.id = 'ck-horn';
    hornBtn.innerHTML = '<span class="ck-text">HORN</span>';
    hornBtn.setAttribute('aria-label', 'Car Horn (H)');
    hornBtn.title = 'Car Horn (H)';
    this.bindHold(hornBtn, () => this.onAction?.('hornDown'), () => this.onAction?.('hornUp'));

    switchRow.append(sigL, hazBtn, sigR, lightsBtn, hornBtn);
    this.refs.sigL = sigL;
    this.refs.hazBtn = hazBtn;
    this.refs.sigR = sigR;
    this.refs.lightsBtn = lightsBtn;
    this.refs.hornBtn = hornBtn;

    const steerZone = document.createElement('div');
    steerZone.className = 'cockpit-steer-zone';

    if (this.steeringMode === 'wheel') {
      const wheelWrap = document.createElement('div');
      wheelWrap.className = 'cockpit-wheel-wrap';

      const wheel = document.createElement('div');
      wheel.className = 'cockpit-wheel';
      wheel.setAttribute('aria-label', 'Steering Wheel');
      wheel.innerHTML = STEERING_WHEEL_SVG;

      // Center horn pad shortcut inside steering wheel
      const hornPad = document.createElement('button');
      hornPad.className = 'wheel-horn-pad';
      hornPad.setAttribute('aria-label', 'Honk Horn');
      this.bindHold(
        hornPad,
        () => this.onAction?.('hornDown'),
        () => this.onAction?.('hornUp')
      );
      wheelWrap.append(wheel, hornPad);

      let startX = 0;
      wheel.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { wheel.setPointerCapture?.(e.pointerId); } catch {}
        this.wheelPointerId = e.pointerId;
        this.isDraggingWheel = true;
        wheel.classList.add('grabbing');
        startX = e.clientX;
      });
      wheel.addEventListener('pointermove', (e) => {
        if (this.wheelPointerId !== e.pointerId) return;
        const dx = e.clientX - startX;
        const norm = Math.max(-1, Math.min(1, -dx / 62));
        this.state.steer = norm;
        wheel.style.transform = `rotate(${-norm * 105}deg)`;
      });
      const release = (e) => {
        if (this.wheelPointerId !== e.pointerId) return;
        this.wheelPointerId = null;
        this.isDraggingWheel = false;
        this.state.steer = 0;
        wheel.classList.remove('grabbing');
        wheel.style.transform = 'rotate(0deg)';
      };
      wheel.addEventListener('pointerup', release);
      wheel.addEventListener('pointercancel', release);

      this.refs.wheel = wheel;
      steerZone.appendChild(wheelWrap);
    } else {
      const btnLeft = document.createElement('button');
      btnLeft.className = 'steer-paddle';
      btnLeft.innerHTML = '<span class="paddle-arrow">◄</span><span class="paddle-label">LEFT</span>';
      btnLeft.setAttribute('aria-label', 'Steer Left');
      this.bindHold(
        btnLeft,
        () => { this.state.steer = 1; },
        () => { if (this.state.steer > 0) this.state.steer = 0; }
      );

      const btnRight = document.createElement('button');
      btnRight.className = 'steer-paddle';
      btnRight.innerHTML = '<span class="paddle-arrow">►</span><span class="paddle-label">RIGHT</span>';
      btnRight.setAttribute('aria-label', 'Steer Right');
      this.bindHold(
        btnRight,
        () => { this.state.steer = -1; },
        () => { if (this.state.steer < 0) this.state.steer = 0; }
      );

      this.refs.btnLeft = btnLeft;
      this.refs.btnRight = btnRight;
      steerZone.append(btnLeft, btnRight);
    }

    leftCluster.append(switchRow, steerZone);

    // Right Zone: Handbrake + NOS + Real Car Brake & Gas Pedals
    const rightCluster = document.createElement('div');
    rightCluster.className = 'cockpit-right';

    const auxRow = document.createElement('div');
    auxRow.className = 'cockpit-aux-row';

    const btnDrift = document.createElement('button');
    btnDrift.className = 'cockpit-handbrake';
    btnDrift.innerHTML = '<span class="hb-grip"></span><span class="hb-label">DRIFT</span>';
    btnDrift.setAttribute('aria-label', 'Handbrake / Drift (Space)');
    this.bindHold(
      btnDrift,
      () => { this.state.handbrake = true; },
      () => { this.state.handbrake = false; }
    );

    const btnNitro = document.createElement('button');
    btnNitro.className = 'cockpit-nos';
    btnNitro.innerHTML = `
      <svg class="nos-ring" viewBox="0 0 68 68" aria-hidden="true">
        <circle cx="34" cy="34" r="30" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" />
        <circle id="cockpit-nos-arc" cx="34" cy="34" r="30" fill="none" stroke="#06b6d4" stroke-width="4" stroke-dasharray="188" stroke-dashoffset="0" stroke-linecap="round" />
      </svg>
      <span class="nos-text">NOS</span>
    `;
    btnNitro.setAttribute('aria-label', 'Nitro Boost (Shift)');
    this.bindHold(
      btnNitro,
      () => { this.state.nitro = true; },
      () => { this.state.nitro = false; }
    );

    auxRow.append(btnDrift, btnNitro);

    const pedalRow = document.createElement('div');
    pedalRow.className = 'cockpit-pedals';

    const btnBrake = document.createElement('button');
    btnBrake.className = 'car-pedal pedal-brake';
    btnBrake.innerHTML = `
      <span class="pedal-arm"></span>
      <span class="pedal-pad">
        <span class="pedal-rib"></span>
        <span class="pedal-rib"></span>
        <span class="pedal-rib"></span>
        <span class="pedal-tag">BRAKE / R</span>
      </span>
    `;
    btnBrake.setAttribute('aria-label', 'Brake or Reverse');
    this.bindHold(
      btnBrake,
      () => { this.state.brake = 1; },
      () => { this.state.brake = 0; }
    );

    const btnGas = document.createElement('button');
    btnGas.className = 'car-pedal pedal-gas';
    btnGas.innerHTML = `
      <span class="pedal-arm"></span>
      <span class="pedal-pad">
        <span class="pedal-slot"></span>
        <span class="pedal-slot"></span>
        <span class="pedal-slot"></span>
        <span class="pedal-slot"></span>
        <span class="pedal-tag">GAS</span>
      </span>
    `;
    btnGas.setAttribute('aria-label', 'Accelerator');
    this.bindHold(
      btnGas,
      () => { this.state.throttle = 1; },
      () => { this.state.throttle = 0; }
    );

    pedalRow.append(btnBrake, btnGas);
    rightCluster.append(auxRow, pedalRow);

    this.refs.btnDrift = btnDrift;
    this.refs.btnNitro = btnNitro;
    this.refs.nosArc = btnNitro.querySelector('#cockpit-nos-arc');
    this.refs.btnBrake = btnBrake;
    this.refs.btnGas = btnGas;

    this.container.append(leftCluster, rightCluster);
  }

  updateVisuals({ steer = 0, throttle = 0, brake = 0, handbrake = false, nitro = false, nitroLevel = 1, headlightsOn = false, leftSignal = false, rightSignal = false, hazardOn = false, blinkOn = false }) {
    if (!this.visible) return;

    // Mirror keyboard steering smoothly onto the on-screen steering wheel when not dragging
    if (this.refs.wheel && !this.isDraggingWheel) {
      this.refs.wheel.style.transform = `rotate(${-steer * 90}deg)`;
    }
    this.refs.btnLeft?.classList.toggle('pressed', steer > 0.1);
    this.refs.btnRight?.classList.toggle('pressed', steer < -0.1);
    this.refs.btnGas?.classList.toggle('pressed', throttle > 0.1);
    this.refs.btnBrake?.classList.toggle('pressed', brake > 0.1);
    this.refs.btnDrift?.classList.toggle('pressed', !!handbrake);
    this.refs.btnNitro?.classList.toggle('pressed', !!nitro);

    if (this.refs.nosArc) {
      const clamped = Math.max(0, Math.min(1, nitroLevel));
      this.refs.nosArc.style.strokeDashoffset = String(Math.round(188 * (1 - clamped)));
      this.refs.nosArc.style.stroke = nitro ? '#67e8f9' : clamped < 0.2 ? '#ef4444' : '#06b6d4';
    }

    this.refs.lightsBtn?.classList.toggle('active-blue', !!headlightsOn);
    this.refs.sigL?.classList.toggle('active-amber', !!leftSignal && !!blinkOn);
    this.refs.sigR?.classList.toggle('active-amber', !!rightSignal && !!blinkOn);
    this.refs.hazBtn?.classList.toggle('active-red', !!hazardOn && !!blinkOn);
  }

  getState() {
    return this.state;
  }

  dispose() {
    this.container.remove();
  }
}
