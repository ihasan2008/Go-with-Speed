import { formatNumber } from '../utils/MathUtils.js';
import { getTownConfig } from '../world/TownConfig.js';
import { xpForLevel, getRankTitle } from '../systems/ProgressionSystem.js';

export class MainMenu {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;

    this.loadingEl = document.createElement('div');
    this.loadingEl.className = 'loading-screen';
    this.loadingEl.innerHTML = `
      <div class="loading-brand">
        <div class="loading-title">GO WITH <span>SPEED</span></div>
        <div class="loading-tagline">Drive &bull; Explore &bull; Level Up &bull; Own</div>
      </div>
      <div class="loading-bar-wrap">
        <div class="loading-bar-track"><div class="loading-bar-fill" id="loading-fill"></div></div>
        <div class="loading-status" id="loading-status">Initializing 3D engine...</div>
      </div>
    `;
    this.rootEl.appendChild(this.loadingEl);

    this.menuEl = document.createElement('div');
    this.menuEl.className = 'menu-overlay hidden';
    this.rootEl.appendChild(this.menuEl);

    this.statsEl = document.createElement('div');
    this.statsEl.className = 'panel-backdrop hidden';
    this.rootEl.appendChild(this.statsEl);

    this.installPromptEvent = null;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.installPromptEvent = e;
      if (!this.menuEl.classList.contains('hidden')) {
        const btn = this.menuEl.querySelector('#btn-pwa-install');
        if (btn) btn.classList.remove('hidden');
      }
    });
  }

  setLoading(percent, statusText) {
    const fill = this.loadingEl.querySelector('#loading-fill');
    const st = this.loadingEl.querySelector('#loading-status');
    if (fill) fill.style.width = `${Math.min(100, Math.max(4, percent))}%`;
    if (st) st.textContent = statusText;
  }

  hideLoading() {
    this.loadingEl.classList.add('fade-out');
    window.setTimeout(() => {
      this.loadingEl.classList.add('hidden');
    }, 340);
  }

  showMenu(saveData, clockState = null) {
    this.hideStats();
    this.menuEl.classList.remove('hidden');
    const canInstall = !!this.installPromptEvent;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches;
    const town = getTownConfig(saveData.selectedTown);
    const level = saveData.level || 1;
    const nextXp = xpForLevel(level);
    const xpPct = Math.min(100, Math.round(((saveData.xp || 0) / nextXp) * 100));
    const timeLabel = clockState ? `${clockState.clockText} · ${clockState.phaseLabel}` : 'Auto Time';

    this.menuEl.innerHTML = `
      <div class="menu-topbar">
        <div class="menu-brand-mark">GWS <span>RACING</span></div>
        <div class="menu-top-stats">
          <span class="tabular" style="color: var(--text-secondary); font-size: 12px;">${timeLabel}</span>
          <span class="tabular" style="color: #6ee7b7; font-weight: 700;">Lv ${level} &middot; ${getRankTitle(level)}</span>
          <span class="menu-coins tabular">${formatNumber(saveData.coins)} CR</span>
        </div>
      </div>

      <div class="menu-main">
        <div>
          <h1 class="menu-hero-title">GO WITH <span class="accent">SPEED</span></h1>
          <p class="menu-tagline">${town.name} &middot; Open World</p>
          <p class="menu-summary tabular">${formatNumber(saveData.points || 0)} PTS &middot; ${saveData.unlockedCars.length}/5 Cars &middot; ${(saveData.unlockedTowns || ['dhaka']).length}/4 Towns</p>
          <div class="menu-xp-bar" title="XP ${saveData.xp || 0} / ${nextXp}">
            <div class="menu-xp-fill" style="width:${xpPct}%"></div>
          </div>
        </div>

        <div class="menu-actions">
          <button class="gws-btn gws-btn-primary menu-btn-hero" id="btn-play">
            <span>Play ${town.name}</span>
            <span aria-hidden="true">→</span>
          </button>
          <div class="menu-actions-grid">
            <button class="gws-btn gws-btn-secondary" id="btn-towns">Buy Towns</button>
            <button class="gws-btn gws-btn-secondary" id="btn-garage">Buy Cars</button>
            <button class="gws-btn gws-btn-secondary" id="btn-rules">Rules</button>
            <button class="gws-btn gws-btn-secondary" id="btn-stats">Stats</button>
          </div>
          <button class="gws-btn gws-btn-secondary" id="btn-settings">Settings</button>
        </div>
      </div>

      <div class="menu-footer">
        <span>Developed by HaSaN &middot; Offline Open World</span>
        <div class="menu-footer-actions">
          <button class="gws-btn gws-btn-secondary ${canInstall && !isStandalone ? '' : 'hidden'}" id="btn-pwa-install" style="min-height: 36px; padding: 6px 14px; font-size: 12px;">
            Install App
          </button>
        </div>
      </div>
    `;

    this.menuEl.querySelector('#btn-play').addEventListener('click', () => this.handlers.onPlay());
    this.menuEl.querySelector('#btn-towns').addEventListener('click', () => this.handlers.onOpenTowns?.());
    this.menuEl.querySelector('#btn-garage').addEventListener('click', () => this.handlers.onOpenGarage());
    this.menuEl.querySelector('#btn-rules').addEventListener('click', () => this.handlers.onOpenRules?.());
    this.menuEl.querySelector('#btn-stats').addEventListener('click', () => this.handlers.onOpenStats());
    this.menuEl.querySelector('#btn-settings').addEventListener('click', () => this.handlers.onOpenSettings());

    const installBtn = this.menuEl.querySelector('#btn-pwa-install');
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!this.installPromptEvent) return;
        this.installPromptEvent.prompt();
        await this.installPromptEvent.userChoice.catch(() => {});
        this.installPromptEvent = null;
        installBtn.classList.add('hidden');
      });
    }
  }

  hideMenu() {
    this.menuEl.classList.add('hidden');
  }

  showStats(saveData) {
    this.hideMenu();
    this.statsEl.classList.remove('hidden');
    const s = saveData.stats;
    const level = saveData.level || 1;
    const nextXp = xpForLevel(level);

    this.statsEl.innerHTML = `
      <div class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Driver Profile</h2>
            <p class="panel-subtitle">Progress saved locally on this device.</p>
          </div>
          <button class="gws-btn gws-btn-secondary" id="btn-stats-back">Back</button>
        </div>
        <div class="stats-grid">
          <div class="stat-tile"><span class="stat-label">Driver Level</span><span class="stat-value tabular">Lv ${level}</span></div>
          <div class="stat-tile"><span class="stat-label">Rank Title</span><span class="stat-value" style="font-size:15px;">${getRankTitle(level)}</span></div>
          <div class="stat-tile"><span class="stat-label">XP Progress</span><span class="stat-value tabular">${saveData.xp || 0} / ${nextXp}</span></div>
          <div class="stat-tile"><span class="stat-label">Total Points</span><span class="stat-value tabular">${formatNumber(saveData.points || 0)}</span></div>
          <div class="stat-tile"><span class="stat-label">Coins Balance</span><span class="stat-value tabular">${formatNumber(saveData.coins)} CR</span></div>
          <div class="stat-tile"><span class="stat-label">Towns Owned</span><span class="stat-value tabular">${(saveData.unlockedTowns || ['dhaka']).length} / 4</span></div>
          <div class="stat-tile"><span class="stat-label">Cars Owned</span><span class="stat-value tabular">${saveData.unlockedCars.length} / 5</span></div>
          <div class="stat-tile"><span class="stat-label">Top Speed</span><span class="stat-value tabular">${Math.round(s.topSpeedKmh)} km/h</span></div>
          <div class="stat-tile"><span class="stat-label">Distance Driven</span><span class="stat-value tabular">${s.totalDistanceKm.toFixed(1)} km</span></div>
        </div>
      </div>
    `;
    this.statsEl.querySelector('#btn-stats-back').addEventListener('click', () => this.handlers.onBackToMenu());
  }

  hideStats() {
    this.statsEl.classList.add('hidden');
  }

  dispose() {
    this.loadingEl.remove();
    this.menuEl.remove();
    this.statsEl.remove();
  }
}
