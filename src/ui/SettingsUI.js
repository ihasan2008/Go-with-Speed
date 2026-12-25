export class SettingsUI {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;
    this.el = document.createElement('div');
    this.el.className = 'panel-backdrop hidden';
    this.rootEl.appendChild(this.el);
  }

  show(settings) {
    this.el.classList.remove('hidden');
    this.el.innerHTML = `
      <div class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Settings</h2>
            <p class="panel-subtitle">Graphics, audio, controls, and local save management.</p>
          </div>
          <button class="gws-btn gws-btn-secondary" id="btn-settings-close">Done</button>
        </div>

        <div>
          <div class="setting-row">
            <div class="setting-label"><strong>Graphics Quality</strong><span>Balances shadows and pixel density</span></div>
            <div class="setting-control">
              <select id="set-quality">
                <option value="low" ${settings.quality === 'low' ? 'selected' : ''}>Low</option>
                <option value="medium" ${settings.quality === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${settings.quality === 'high' ? 'selected' : ''}>High</option>
              </select>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Day & Night Cycle</strong><span>Automatic sunrise, day, sunset, and night</span></div>
            <div class="setting-control">
              <span style="font-size: 12px; font-weight: 700; color: var(--accent-amber-bright);">Auto</span>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Sound Effects Volume</strong><span>Engine, tires, collisions, UI</span></div>
            <div class="setting-control">
              <input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${settings.sfxVolume}" />
              <span class="tabular" id="set-sfx-val" style="width: 34px; font-size: 12px;">${Math.round(settings.sfxVolume * 100)}%</span>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Music Volume</strong><span>Procedural synth driving loop</span></div>
            <div class="setting-control">
              <input id="set-music" type="range" min="0" max="1" step="0.05" value="${settings.musicVolume}" />
              <span class="tabular" id="set-music-val" style="width: 34px; font-size: 12px;">${Math.round(settings.musicVolume * 100)}%</span>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Camera Sensitivity</strong><span>Follow camera responsiveness</span></div>
            <div class="setting-control">
              <input id="set-cam" type="range" min="0.5" max="1.6" step="0.1" value="${settings.cameraSensitivity}" />
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Steering Sensitivity</strong><span>Input responsiveness multiplier</span></div>
            <div class="setting-control">
              <input id="set-ctrl" type="range" min="0.6" max="1.5" step="0.1" value="${settings.controlSensitivity}" />
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Traffic Density</strong><span>Free Drive AI vehicles</span></div>
            <div class="setting-control">
              <select id="set-traffic">
                <option value="off" ${settings.trafficDensity === 'off' ? 'selected' : ''}>Off</option>
                <option value="low" ${settings.trafficDensity === 'low' ? 'selected' : ''}>Low</option>
                <option value="medium" ${settings.trafficDensity === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${settings.trafficDensity === 'high' ? 'selected' : ''}>High</option>
              </select>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>City Traffic Rules</strong><span>Speed limits, red lights, clean-drive bonuses</span></div>
            <div class="setting-control">
              <select id="set-rules">
                <option value="on" ${settings.trafficRules !== false ? 'selected' : ''}>On</option>
                <option value="off" ${settings.trafficRules === false ? 'selected' : ''}>Off</option>
              </select>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>Steering Style</strong><span>Wheel with horn pad or steering paddles</span></div>
            <div class="setting-control">
              <select id="set-mobile-steer">
                <option value="wheel" ${settings.mobileSteering !== 'buttons' ? 'selected' : ''}>Steering Wheel</option>
                <option value="buttons" ${settings.mobileSteering === 'buttons' ? 'selected' : ''}>Left / Right Paddles</option>
              </select>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-label"><strong>On-Screen Car Controls</strong><span>Show real-car wheel & pedals on screen</span></div>
            <div class="setting-control">
              <select id="set-cockpit">
                <option value="auto" ${settings.cockpitControls === 'auto' ? 'selected' : ''}>Auto (Touch)</option>
                <option value="always" ${settings.cockpitControls === 'always' ? 'selected' : ''}>Always Show</option>
                <option value="hidden" ${settings.cockpitControls === 'hidden' ? 'selected' : ''}>Hide</option>
              </select>
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding-top: 6px;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="gws-btn gws-btn-secondary" id="btn-save-export" style="min-height: 38px; padding: 6px 14px; font-size: 12px;">Export Save</button>
            <button class="gws-btn gws-btn-secondary" id="btn-save-import" style="min-height: 38px; padding: 6px 14px; font-size: 12px;">Import Save</button>
            <input type="file" id="input-save-import" accept="application/json" class="hidden" />
          </div>
          <button class="gws-btn gws-btn-danger" id="btn-save-reset" style="min-height: 38px; padding: 6px 14px; font-size: 12px;">Reset Save Data</button>
        </div>
        <p id="settings-msg" style="font-size: 12px; color: var(--accent-amber-bright); min-height: 16px;"></p>
      </div>
    `;

    const msgEl = this.el.querySelector('#settings-msg');
    const emit = (patch) => this.handlers.onChange(patch);

    this.el.querySelector('#btn-settings-close').addEventListener('click', () => this.handlers.onClose());
    this.el.querySelector('#set-quality').addEventListener('change', (e) => emit({ quality: e.target.value }));
    this.el.querySelector('#set-traffic').addEventListener('change', (e) => emit({ trafficDensity: e.target.value }));
    this.el.querySelector('#set-rules').addEventListener('change', (e) => emit({ trafficRules: e.target.value === 'on' }));
    this.el.querySelector('#set-mobile-steer').addEventListener('change', (e) => emit({ mobileSteering: e.target.value }));
    this.el.querySelector('#set-cockpit').addEventListener('change', (e) => emit({ cockpitControls: e.target.value }));
    this.el.querySelector('#set-cam').addEventListener('input', (e) => emit({ cameraSensitivity: Number(e.target.value) }));
    this.el.querySelector('#set-ctrl').addEventListener('input', (e) => emit({ controlSensitivity: Number(e.target.value) }));

    this.el.querySelector('#set-sfx').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      this.el.querySelector('#set-sfx-val').textContent = `${Math.round(val * 100)}%`;
      emit({ sfxVolume: val });
    });
    this.el.querySelector('#set-music').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      this.el.querySelector('#set-music-val').textContent = `${Math.round(val * 100)}%`;
      emit({ musicVolume: val });
    });

    this.el.querySelector('#btn-save-export').addEventListener('click', () => {
      this.handlers.onExportSave();
      msgEl.textContent = 'Save file downloaded.';
    });

    const fileInput = this.el.querySelector('#input-save-import');
    this.el.querySelector('#btn-save-import').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = this.handlers.onImportSave(String(reader.result || ''));
        msgEl.textContent = res.ok ? 'Save imported successfully.' : res.error;
      };
      reader.readAsText(file);
    });

    let resetArmed = false;
    const resetBtn = this.el.querySelector('#btn-save-reset');
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = 'Confirm Reset';
        msgEl.textContent = 'Click Confirm Reset again to clear local progress.';
        return;
      }
      this.handlers.onResetSave();
      resetArmed = false;
      resetBtn.textContent = 'Reset Save Data';
      msgEl.textContent = 'Save data reset to defaults.';
    });
  }

  hide() {
    this.el.classList.add('hidden');
  }

  dispose() {
    this.el.remove();
  }
}
