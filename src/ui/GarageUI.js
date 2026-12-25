import { CAR_CONFIGS, PAINT_COLORS, WHEEL_STYLES, MAX_UPGRADE_LEVEL, getUpgradedSpecs } from '../vehicles/CarConfig.js';
import { formatNumber } from '../utils/MathUtils.js';

export class GarageUI {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;
    this.activeTab = 'cars';
    this.previewCarId = 'sports';
    this.el = document.createElement('div');
    this.el.className = 'garage-overlay hidden';
    this.rootEl.appendChild(this.el);
  }

  show(saveData, garageSystem, previewCarId = null) {
    this.previewCarId = previewCarId || saveData.selectedCar;
    this.el.classList.remove('hidden');
    this.render(saveData, garageSystem);
  }

  hide() {
    this.el.classList.add('hidden');
  }

  render(saveData, garageSystem, message = '', tone = 'emerald') {
    const car = CAR_CONFIGS.find((c) => c.id === this.previewCarId) || CAR_CONFIGS[0];
    const unlocked = garageSystem.isUnlocked(car.id);
    const equipped = saveData.selectedCar === car.id;
    const custom = saveData.customization[car.id] || { paint: car.defaultColor, wheels: car.defaultWheel };
    const upgrades = saveData.upgrades[car.id] || { engine: 0, brakes: 0, handling: 0, grip: 0 };
    const specs = getUpgradedSpecs(car, upgrades);

    let tabBody = '';
    if (this.activeTab === 'cars') {
      tabBody = `
        <div class="car-strip">
          ${CAR_CONFIGS.map((c) => {
            const owned = garageSystem.isUnlocked(c.id);
            const active = c.id === car.id;
            return `
              <button class="car-chip ${active ? 'active' : ''}" data-car="${c.id}">
                <span class="car-chip-name">${c.name}</span>
                <span class="car-chip-price">${owned ? (saveData.selectedCar === c.id ? 'Equipped' : 'Owned') : `${formatNumber(c.price)} CR`}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.activeTab === 'paint') {
      tabBody = `
        <div class="swatch-row">
          ${PAINT_COLORS.map((p) => `
            <button class="color-swatch ${custom.paint === p.hex ? 'active' : ''}" data-paint="${p.hex}" title="${p.name}" aria-label="${p.name}" style="background:${p.hex}"></button>
          `).join('')}
        </div>
      `;
    } else if (this.activeTab === 'wheels') {
      tabBody = `
        <div class="car-strip">
          ${WHEEL_STYLES.map((w) => `
            <button class="car-chip ${custom.wheels === w.id ? 'active' : ''}" data-wheel="${w.id}">
              <span class="car-chip-name">${w.name}</span>
              <span class="car-chip-price">${w.spokeCount} Spoke</span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (this.activeTab === 'upgrades') {
      const tracks = [
        { key: 'engine', label: 'Engine' },
        { key: 'brakes', label: 'Brakes' },
        { key: 'handling', label: 'Handling' },
        { key: 'grip', label: 'Tire Grip' },
      ];
      tabBody = `
        <div class="upgrade-grid">
          ${tracks.map((t) => {
            const lv = upgrades[t.key] || 0;
            const cost = garageSystem.getUpgradeCost(car.id, t.key);
            const canBuy = unlocked && cost !== null && saveData.coins >= cost;
            return `
              <div class="upgrade-item">
                <div class="upgrade-head">
                  <span>${t.label}</span>
                  <span class="tabular">Lv ${lv}/${MAX_UPGRADE_LEVEL}</span>
                </div>
                <div class="spec-bar-track"><div class="spec-bar-fill" style="width:${(lv / MAX_UPGRADE_LEVEL) * 100}%"></div></div>
                <button class="gws-btn gws-btn-secondary" data-upgrade="${t.key}" style="min-height: 36px; padding: 6px 12px; font-size: 12px;" ${canBuy ? '' : 'disabled'}>
                  ${!unlocked ? 'Unlock Car First' : cost === null ? 'Maxed' : `Upgrade · ${formatNumber(cost)} CR`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const speedPct = Math.min(100, (specs.maxSpeedKmh / 360) * 100);
      const accelPct = Math.min(100, (specs.engineForce / 32000) * 100);
      const brakePct = Math.min(100, (specs.brakeForce / 300) * 100);
      const gripPct = Math.min(100, (specs.grip / 1.75) * 100);
      tabBody = `
        <div class="spec-grid">
          <div class="spec-bar-item"><div class="spec-bar-label"><span>Top Speed</span><span class="tabular">${specs.maxSpeedKmh} km/h</span></div><div class="spec-bar-track"><div class="spec-bar-fill" style="width:${speedPct}%"></div></div></div>
          <div class="spec-bar-item"><div class="spec-bar-label"><span>Power</span><span class="tabular">${specs.engineForce} N</span></div><div class="spec-bar-track"><div class="spec-bar-fill" style="width:${accelPct}%"></div></div></div>
          <div class="spec-bar-item"><div class="spec-bar-label"><span>Braking</span><span class="tabular">${specs.brakeForce}</span></div><div class="spec-bar-track"><div class="spec-bar-fill" style="width:${brakePct}%"></div></div></div>
          <div class="spec-bar-item"><div class="spec-bar-label"><span>Grip</span><span class="tabular">${specs.grip}</span></div><div class="spec-bar-track"><div class="spec-bar-fill" style="width:${gripPct}%"></div></div></div>
          <div class="spec-bar-item"><div class="spec-bar-label"><span>Weight</span><span class="tabular">${specs.weight} kg</span></div><div class="spec-bar-track"><div class="spec-bar-fill" style="width:${Math.min(100, (specs.weight / 1800) * 100)}%"></div></div></div>
        </div>
      `;
    }

    const primaryAction = unlocked
      ? (equipped
          ? `<button class="gws-btn gws-btn-primary" id="btn-garage-drive">Drive Now</button>`
          : `<button class="gws-btn gws-btn-primary" id="btn-garage-equip">Equip Car</button>`)
      : `<button class="gws-btn gws-btn-primary" id="btn-garage-buy">Buy Car · ${formatNumber(car.price)} CR</button>`;

    this.el.innerHTML = `
      <div class="garage-top">
        <div class="garage-title-group">
          <span class="garage-car-name">${car.name}</span>
          <span class="garage-car-meta">${car.category} &middot; Drag view to orbit</span>
        </div>
        <div class="garage-top-right">
          <div class="garage-title-group" style="flex-direction: row; align-items: center; gap: 10px;">
            <span class="menu-coins tabular">${formatNumber(saveData.coins)} CR</span>
          </div>
          <button class="gws-btn gws-btn-secondary" id="btn-garage-back">Back</button>
        </div>
      </div>

      <div class="garage-dock">
        ${message ? `<div class="shop-status-msg tone-${tone}">${message}</div>` : ''}
        <div class="garage-tabs">
          <div class="garage-tab-group">
            ${['cars', 'paint', 'wheels', 'upgrades', 'specs'].map((tab) => `
              <button class="garage-tab ${this.activeTab === tab ? 'active' : ''}" data-tab="${tab}">${tab}</button>
            `).join('')}
          </div>
          <div>${primaryAction}</div>
        </div>
        <div class="garage-content-row">${tabBody}</div>
      </div>
    `;

    this.el.querySelector('#btn-garage-back').addEventListener('click', () => this.handlers.onClose());
    this.el.querySelector('#btn-garage-drive')?.addEventListener('click', () => this.handlers.onDrive());
    this.el.querySelector('#btn-garage-equip')?.addEventListener('click', () => this.handlers.onEquip(car.id));
    this.el.querySelector('#btn-garage-buy')?.addEventListener('click', () => this.handlers.onBuy(car.id));

    this.el.querySelectorAll('.garage-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.render(saveData, garageSystem);
      });
    });
    this.el.querySelectorAll('[data-car]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.previewCarId = btn.dataset.car;
        this.handlers.onPreviewCar(this.previewCarId);
      });
    });
    this.el.querySelectorAll('[data-paint]').forEach((btn) => {
      btn.addEventListener('click', () => this.handlers.onPaint(car.id, btn.dataset.paint));
    });
    this.el.querySelectorAll('[data-wheel]').forEach((btn) => {
      btn.addEventListener('click', () => this.handlers.onWheels(car.id, btn.dataset.wheel));
    });
    this.el.querySelectorAll('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => this.handlers.onUpgrade(car.id, btn.dataset.upgrade));
    });
  }

  dispose() {
    this.el.remove();
  }
}
