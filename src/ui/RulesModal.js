export class RulesModal {
  constructor(rootEl, onClose) {
    this.rootEl = rootEl;
    this.onClose = onClose;
    this.el = document.createElement('div');
    this.el.className = 'panel-backdrop hidden';
    this.activeTab = 'traffic';
    this.rootEl.appendChild(this.el);
  }

  show() {
    this.el.classList.remove('hidden');
    this.render();
  }

  hide() {
    this.el.classList.add('hidden');
  }

  render() {
    const tab = this.activeTab;
    this.el.innerHTML = `
      <div class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Driving Rules & Controls</h2>
            <p class="panel-subtitle">Obey city road laws for clean-driving bonuses, or push flat out in the Racing Zone.</p>
          </div>
          <button class="gws-btn gws-btn-secondary" id="btn-rules-close">Close</button>
        </div>

        <div class="garage-tab-group" style="width: fit-content;">
          <button class="garage-tab ${tab === 'traffic' ? 'active' : ''}" data-tab="traffic">City Rules</button>
          <button class="garage-tab ${tab === 'modes' ? 'active' : ''}" data-tab="modes">Levels & Towns</button>
          <button class="garage-tab ${tab === 'controls' ? 'active' : ''}" data-tab="controls">Car Controls</button>
        </div>

        ${tab === 'traffic' ? `
          <div class="rules-grid">
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag amber">SPEED</span><strong>District Speed Limits</strong></div>
              <p>Stay within each district limit. Exceeding by 12+ km/h triggers a <strong>-25 CR</strong> ticket. Track & Drift zones are unlimited.</p>
              <div class="rule-limits">
                <span>Residential <b>60</b></span>
                <span>Waterfront <b>75</b></span>
                <span>Downtown <b>80</b></span>
                <span>Industrial <b>90</b></span>
                <span>Highway <b>140</b></span>
                <span>Track / Drift <b>UNL</b></span>
              </div>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag red">SIGNAL</span><strong>Traffic Lights</strong></div>
              <p>Crossing a red intersection above 26 km/h costs <strong>-40 CR</strong>. Stopping cleanly at a red light earns a <strong>+20 CR</strong> respect bonus.</p>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag cyan">AUTO TIME</span><strong>Day / Night & Lights</strong></div>
              <p>Day, Sunset, Night, and Dawn progress automatically. Headlights switch on at dusk — press <strong>L</strong> anytime to override.</p>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag red">SAFETY</span><strong>Crash Penalty</strong></div>
              <p>Hard collisions reset your clean streak and issue a <strong>-20 CR</strong> repair fine. Clean near-misses in traffic earn bonus points!</p>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag emerald">BONUS</span><strong>Clean Drive Streak</strong></div>
              <p>Drive safely for 24 seconds with no violations to earn <strong>+60 / +120 / +180 CR</strong> bonuses and raise your rating up to <strong>S</strong>.</p>
            </div>
          </div>
        ` : tab === 'modes' ? `
          <div class="rules-grid">
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag emerald">GOAL</span><strong>Level-Up Zone Beacons</strong></div>
              <p>Follow the tall green/gold light pillar and the top distance arrow to each <strong>Level-Up Zone</strong>. Driving in awards massive XP, Points, and Coins.</p>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag amber">POINTS</span><strong>City Point Markers</strong></div>
              <p>Glowing amber rings appear across every town. Collect them for instant <strong>Points, XP, and Coins</strong> — they respawn as you explore.</p>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag cyan">TOWNS</span><strong>Buy & Unlock Towns</strong></div>
              <p>Start in <strong>Dhaka Metro</strong>, then buy <strong>Chittagong Port Bay</strong> (1,000 CR), <strong>Sylhet Tea Hills</strong> (2,200 CR), and <strong>Cox's Marine Drive</strong> (3,800 CR) with higher reward multipliers.</p>
            </div>
            <div class="rule-card">
              <div class="rule-head"><span class="rule-tag amber">GARAGE</span><strong>Buy & Upgrade Cars</strong></div>
              <p>Spend your Coins in the Garage to unlock faster cars, repaint bodywork, swap rims, and upgrade Engine, Brakes, Handling, and Grip.</p>
            </div>
          </div>
        ` : `
          <div class="controls-table">
            <div class="ctrl-row"><span>Gas / Accelerate</span><kbd>W / ↑</kbd></div>
            <div class="ctrl-row"><span>Brake / Reverse</span><kbd>S / ↓</kbd></div>
            <div class="ctrl-row"><span>Steer Left / Right</span><kbd>A / D or ← / →</kbd></div>
            <div class="ctrl-row"><span>Handbrake / Drift</span><kbd>Space</kbd></div>
            <div class="ctrl-row"><span>Nitro Boost</span><kbd>Shift</kbd></div>
            <div class="ctrl-row"><span>Car Horn</span><kbd>H</kbd></div>
            <div class="ctrl-row"><span>Headlights On / Off</span><kbd>L</kbd></div>
            <div class="ctrl-row"><span>Left / Right Signal</span><kbd>Q / E</kbd></div>
            <div class="ctrl-row"><span>Hazard Lights</span><kbd>Z</kbd></div>
            <div class="ctrl-row"><span>Camera View</span><kbd>C</kbd></div>
            <div class="ctrl-row"><span>Full Town Map</span><kbd>M</kbd></div>
            <div class="ctrl-row"><span>Reset Car</span><kbd>R</kbd></div>
            <div class="ctrl-row"><span>Mute Audio</span><kbd>V</kbd></div>
            <div class="ctrl-row"><span>Pause</span><kbd>Esc</kbd></div>
          </div>
        `}
      </div>
    `;

    this.el.querySelector('#btn-rules-close').addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });
    this.el.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.render();
      });
    });
  }

  dispose() {
    this.el.remove();
  }
}
