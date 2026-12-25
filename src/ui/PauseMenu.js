export class PauseMenu {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;
    this.el = document.createElement('div');
    this.el.className = 'panel-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card panel-card-narrow">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Paused</h2>
            <p class="panel-subtitle">Resume driving or switch cars & towns.</p>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <button class="gws-btn gws-btn-primary" id="btn-pause-resume">Resume</button>
          <button class="gws-btn gws-btn-secondary" id="btn-pause-map">Live Town Map</button>
          <button class="gws-btn gws-btn-secondary" id="btn-pause-towns">Buy Towns & Maps</button>
          <button class="gws-btn gws-btn-secondary" id="btn-pause-garage">Buy Cars & Garage</button>
          <button class="gws-btn gws-btn-secondary" id="btn-pause-rules">Rules & Controls</button>
          <button class="gws-btn gws-btn-secondary" id="btn-pause-settings">Settings</button>
          <button class="gws-btn gws-btn-danger" id="btn-pause-menu">Return to Main Menu</button>
        </div>
      </div>
    `;
    this.rootEl.appendChild(this.el);

    this.el.querySelector('#btn-pause-resume').addEventListener('click', () => this.handlers.onResume());
    this.el.querySelector('#btn-pause-map').addEventListener('click', () => this.handlers.onMap?.());
    this.el.querySelector('#btn-pause-towns').addEventListener('click', () => this.handlers.onTowns?.());
    this.el.querySelector('#btn-pause-garage').addEventListener('click', () => this.handlers.onGarage?.());
    this.el.querySelector('#btn-pause-rules').addEventListener('click', () => this.handlers.onRules?.());
    this.el.querySelector('#btn-pause-settings').addEventListener('click', () => this.handlers.onSettings());
    this.el.querySelector('#btn-pause-menu').addEventListener('click', () => this.handlers.onMainMenu());
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  dispose() {
    this.el.remove();
  }
}
