import { TOWNS } from '../world/TownConfig.js';
import { formatNumber } from '../utils/MathUtils.js';

export class TownsUI {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;
    this.el = document.createElement('div');
    this.el.className = 'panel-backdrop hidden';
    this.rootEl.appendChild(this.el);
  }

  show(saveData) {
    this.el.classList.remove('hidden');
    this.render(saveData);
  }

  hide() {
    this.el.classList.add('hidden');
  }

  render(saveData, message = '', tone = 'emerald') {
    const owned = saveData.unlockedTowns || ['dhaka'];
    const activeTown = saveData.selectedTown || 'dhaka';
    const coins = saveData.coins || 0;

    this.el.innerHTML = `
      <div class="panel-card towns-panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Buy Towns & Maps</h2>
            <p class="panel-subtitle">Unlock realistic towns anytime with your Coins — each town has its own map theme, districts, and reward multiplier.</p>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span class="menu-coins tabular">${formatNumber(coins)} CR</span>
            <button class="gws-btn gws-btn-secondary" id="btn-towns-close">Back</button>
          </div>
        </div>

        ${message ? `<div class="shop-status-msg tone-${tone}">${message}</div>` : ''}

        <div class="towns-grid">
          ${TOWNS.map((t) => {
            const isOwned = owned.includes(t.id);
            const isSelected = activeTown === t.id;
            const canAfford = coins >= t.price;

            let actionHtml = '';
            if (isOwned) {
              actionHtml = isSelected
                ? `<button class="gws-btn gws-btn-primary" data-drive-town="${t.id}">Drive Now</button>`
                : `<button class="gws-btn gws-btn-secondary" data-select-town="${t.id}">Select & Drive</button>`;
            } else {
              actionHtml = `<button class="gws-btn gws-btn-primary" data-buy-town="${t.id}" ${canAfford ? '' : 'title="Collect more coins by driving through points & Level-Up Zones"'}>Buy Town · ${formatNumber(t.price)} CR</button>`;
            }

            return `
              <div class="town-card ${isSelected ? 'is-selected' : ''}">
                <div class="town-preview">${t.svg}</div>
                <div class="town-body">
                  <div class="town-head">
                    <strong>${t.name}</strong>
                    <span class="town-bonus tabular">${Math.round(t.speedBonus * 100)}% Rewards</span>
                  </div>
                  <p class="town-desc">${t.subtitle}</p>
                  <p class="town-meta">
                    ${isOwned ? (isSelected ? 'Active Town' : 'Owned') : `${formatNumber(t.price)} CR`}
                    &middot; ${t.levelZones.length} Level Zones
                    &middot; ${t.points.length} Point Markers
                  </p>
                  <div class="town-action">${actionHtml}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    this.el.querySelector('#btn-towns-close').addEventListener('click', () => this.handlers.onClose?.());
    this.el.querySelectorAll('[data-buy-town]').forEach((b) => {
      b.addEventListener('click', () => this.handlers.onBuyTown?.(b.dataset.buyTown));
    });
    this.el.querySelectorAll('[data-select-town]').forEach((b) => {
      b.addEventListener('click', () => this.handlers.onSelectTown?.(b.dataset.selectTown));
    });
    this.el.querySelectorAll('[data-drive-town]').forEach((b) => {
      b.addEventListener('click', () => this.handlers.onSelectTown?.(b.dataset.driveTown));
    });
  }

  dispose() {
    this.el.remove();
  }
}
