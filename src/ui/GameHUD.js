import { ROAD_NETWORK } from '../world/Road.js';
import { formatNumber } from '../utils/MathUtils.js';

export class GameHUD {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;

    this.el = document.createElement('div');
    this.el.className = 'hud-root hidden';
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-top-left">
          <div class="hud-map-block">
            <div class="hud-minimap-wrap" id="hud-minimap-btn" role="button" tabindex="0" title="Open Full Map (M)" aria-label="Open Full Town Map">
              <canvas id="hud-minimap" width="160" height="160"></canvas>
              <span class="minimap-compass" aria-hidden="true">N</span>
              <span class="minimap-hint" aria-hidden="true">MAP</span>
            </div>
            <div class="hud-location-row">
              <div class="hud-speed-sign" id="hud-speed-sign" title="District Speed Limit">80</div>
              <div class="hud-district-meta">
                <div class="hud-district" id="hud-district">Motijheel Core</div>
                <div class="hud-rule-meta tabular" id="hud-rule-meta">Dhaka Metro &middot; Grade A</div>
              </div>
            </div>
          </div>
        </div>

        <div class="hud-top-center">
          <div class="hud-progress-strip">
            <div class="hud-prog-cell">
              <span class="hud-metric-label">Level</span>
              <span class="hud-metric-value accent tabular" id="hud-level">Lv 1</span>
              <div class="hud-xp-mini"><div class="hud-xp-mini-fill" id="hud-xp-bar"></div></div>
            </div>
            <div class="hud-prog-divider"></div>
            <div class="hud-prog-cell">
              <span class="hud-metric-label">Points</span>
              <span class="hud-metric-value tabular" id="hud-points">0</span>
            </div>
            <div class="hud-prog-divider"></div>
            <div class="hud-prog-cell">
              <span class="hud-metric-label">Coins</span>
              <span class="hud-metric-value tabular" id="hud-coins">0</span>
            </div>
          </div>

          <div class="hud-goal-bar" id="hud-goal-bar">
            <span class="goal-arrow" id="hud-goal-arrow">↑</span>
            <span class="goal-label" id="hud-goal-label">Level-Up Zone</span>
            <span class="goal-dist tabular" id="hud-goal-dist">0m</span>
          </div>

          <div class="hud-drift-banner hidden" id="hud-drift-banner"></div>
        </div>

        <div class="hud-top-right">
          <div class="hud-clock tabular" id="hud-clock" title="Automatic Day/Night Cycle">10:30 &middot; Day</div>
          <button class="hud-icon-btn" id="btn-hud-map" title="Open Full Town Map (M)" aria-label="Open Map">MAP</button>
          <button class="hud-icon-btn" id="btn-hud-pad" title="Toggle Car Pedals & Wheel" aria-label="Toggle On-Screen Controls">PAD</button>
          <button class="hud-icon-btn" id="btn-hud-cam" title="Change Camera (C)" aria-label="Change Camera">CAM</button>
          <button class="hud-icon-btn" id="btn-hud-mute" title="Mute Audio (V)" aria-label="Toggle Audio">SFX</button>
          <button class="hud-icon-btn" id="btn-hud-fs" title="Fullscreen" aria-label="Toggle Fullscreen">FS</button>
          <button class="hud-icon-btn hud-icon-btn-accent" id="btn-hud-pause" title="Pause (Esc)" aria-label="Pause Game">II</button>
        </div>
      </div>

      <div class="hud-event-toast" id="hud-event-toast"></div>
      <div class="hud-levelup-banner" id="hud-levelup-banner" aria-live="polite">
        <span class="lu-kicker">LEVEL UP</span>
        <strong class="lu-title" id="lu-title">LEVEL 2</strong>
        <span class="lu-sub" id="lu-sub">City Cruiser &middot; +300 CR</span>
      </div>

      <div class="hud-bottom">
        <div class="hud-hints">
          <span><kbd>WASD</kbd> Drive</span>
          <span><kbd>Space</kbd> Drift</span>
          <span><kbd>Shift</kbd> NOS</span>
          <span><kbd>H</kbd> Horn</span>
          <span><kbd>L</kbd> Lights</span>
          <span><kbd>Q</kbd><kbd>E</kbd> Signal</span>
          <span><kbd>C</kbd> Cam</span>
          <span><kbd>R</kbd> Reset</span>
        </div>

        <div class="hud-cluster" id="hud-cluster">
          <div class="hud-telltales" aria-label="Dashboard Indicators">
            <span class="tt-item" id="tt-sig-l" title="Left Signal (Q)">◄</span>
            <span class="tt-item" id="tt-lights" title="Headlights (L)">LIGHT</span>
            <span class="tt-item" id="tt-hb" title="Handbrake (Space)">BRAKE</span>
            <span class="tt-item" id="tt-abs" title="Speed Limit Status">OK</span>
            <span class="tt-item" id="tt-sig-r" title="Right Signal (E)">►</span>
          </div>
          <div class="hud-tach-row">
            <svg class="hud-tach-svg" viewBox="0 0 80 50" aria-hidden="true">
              <path d="M 8 44 A 32 32 0 0 1 72 44" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="7" stroke-linecap="round" />
              <path id="hud-tach-arc" d="M 8 44 A 32 32 0 0 1 72 44" fill="none" stroke="#f59e0b" stroke-width="7" stroke-linecap="round" stroke-dasharray="101" stroke-dashoffset="85" />
            </svg>
            <div class="hud-speed-row">
              <div class="hud-speed-group">
                <span class="hud-speed-val tabular" id="hud-speed">0</span>
                <span class="hud-speed-unit">KM/H</span>
              </div>
              <div class="hud-gear-box" id="hud-gear">N</div>
            </div>
          </div>
          <div class="hud-bars-row">
            <div class="hud-bar-group">
              <div class="hud-bar-label"><span>RPM</span><span class="tabular" id="hud-rpm-pct">14%</span></div>
              <div class="hud-bar-track"><div class="hud-bar-rpm" id="hud-rpm-bar"></div></div>
            </div>
            <div class="hud-bar-group">
              <div class="hud-bar-label"><span>NOS</span><span class="tabular" id="hud-nitro-pct">100%</span></div>
              <div class="hud-bar-track"><div class="hud-bar-nitro" id="hud-nitro-bar"></div></div>
            </div>
          </div>
        </div>
      </div>
    `;
    this.rootEl.appendChild(this.el);

    this.speedEl = this.el.querySelector('#hud-speed');
    this.gearEl = this.el.querySelector('#hud-gear');
    this.rpmBar = this.el.querySelector('#hud-rpm-bar');
    this.rpmPct = this.el.querySelector('#hud-rpm-pct');
    this.nitroBar = this.el.querySelector('#hud-nitro-bar');
    this.nitroPct = this.el.querySelector('#hud-nitro-pct');
    this.districtEl = this.el.querySelector('#hud-district');
    this.speedSignEl = this.el.querySelector('#hud-speed-sign');
    this.ruleMetaEl = this.el.querySelector('#hud-rule-meta');
    this.levelEl = this.el.querySelector('#hud-level');
    this.xpBar = this.el.querySelector('#hud-xp-bar');
    this.pointsEl = this.el.querySelector('#hud-points');
    this.coinsEl = this.el.querySelector('#hud-coins');
    this.goalArrow = this.el.querySelector('#hud-goal-arrow');
    this.goalLabel = this.el.querySelector('#hud-goal-label');
    this.goalDist = this.el.querySelector('#hud-goal-dist');
    this.clockEl = this.el.querySelector('#hud-clock');
    this.driftBanner = this.el.querySelector('#hud-drift-banner');
    this.tachArc = this.el.querySelector('#hud-tach-arc');
    this.toastEl = this.el.querySelector('#hud-event-toast');
    this.padBtn = this.el.querySelector('#btn-hud-pad');
    this.levelUpBanner = this.el.querySelector('#hud-levelup-banner');
    this.luTitle = this.el.querySelector('#lu-title');
    this.luSub = this.el.querySelector('#lu-sub');
    this.ttSigL = this.el.querySelector('#tt-sig-l');
    this.ttSigR = this.el.querySelector('#tt-sig-r');
    this.ttLights = this.el.querySelector('#tt-lights');
    this.ttHb = this.el.querySelector('#tt-hb');
    this.ttAbs = this.el.querySelector('#tt-abs');
    this.toastTimer = 0;
    this.levelUpTimer = 0;

    this.minimapCanvas = this.el.querySelector('#hud-minimap');
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    this.speedLinesEl = document.getElementById('speed-lines');

    this.el.querySelector('#hud-minimap-btn').addEventListener('click', () => this.handlers.onOpenMap?.());
    this.el.querySelector('#btn-hud-map').addEventListener('click', () => this.handlers.onOpenMap?.());
    this.padBtn.addEventListener('click', () => this.handlers.onToggleControls?.());
    this.el.querySelector('#btn-hud-fs').addEventListener('click', () => this.handlers.onFullscreen?.());
    this.el.querySelector('#btn-hud-cam').addEventListener('click', () => this.handlers.onCamera());
    this.el.querySelector('#btn-hud-mute').addEventListener('click', () => this.handlers.onMute());
    this.el.querySelector('#btn-hud-pause').addEventListener('click', () => this.handlers.onPause());
  }

  showLevelUp(level, rankTitle, bonusCoins) {
    if (!this.levelUpBanner) return;
    this.luTitle.textContent = `LEVEL ${level}`;
    this.luSub.textContent = `${rankTitle} · +${formatNumber(bonusCoins)} CR`;
    this.levelUpBanner.classList.add('visible');
    if (this.levelUpTimer) clearTimeout(this.levelUpTimer);
    this.levelUpTimer = window.setTimeout(() => {
      this.levelUpBanner?.classList.remove('visible');
    }, 3200);
  }

  setCockpitVisible(flag) {
    this.el.classList.toggle('cockpit-on', !!flag);
    this.padBtn?.classList.toggle('is-active', !!flag);
  }

  showToast(text, tone = 'amber') {
    if (!this.toastEl) return;
    this.toastEl.textContent = text;
    this.toastEl.className = `hud-event-toast visible tone-${tone}`;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl?.classList.remove('visible');
    }, tone === 'red' ? 1800 : tone === 'emerald' ? 2000 : 1250);
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
    if (this.speedLinesEl) this.speedLinesEl.style.opacity = '0';
  }

  setMuted(muted) {
    const btn = this.el.querySelector('#btn-hud-mute');
    if (btn) btn.textContent = muted ? 'OFF' : 'SFX';
  }

  update({
    speedKmh,
    gear,
    rpm,
    nitro,
    townName,
    district,
    speedLimit,
    isSpeeding,
    violations = 0,
    rating = 'A',
    rulesEnabled = true,
    level = 1,
    xpPct = 0,
    points = 0,
    coins = 0,
    clockText = '10:30',
    phaseLabel = 'Day',
    goalInfo = null,
    pointMarkers = null,
    headlightsOn = false,
    handbrake = false,
    leftSignal = false,
    rightSignal = false,
    blinkOn = false,
    driftScore = 0,
    driftCombo = 1,
    playerPos,
    playerYaw,
    traffic,
    boostPads,
    worldCoins,
  }) {
    this.speedEl.textContent = String(Math.round(speedKmh));
    this.gearEl.textContent = gear;
    this.gearEl.classList.toggle('reverse', gear === 'R');

    const rpmVal = Math.round(rpm * 100);
    this.rpmBar.style.width = `${rpmVal}%`;
    this.rpmPct.textContent = `${rpmVal}%`;
    if (this.tachArc) {
      this.tachArc.style.strokeDashoffset = String(Math.round(101 - rpm * 101));
      this.tachArc.style.stroke = rpm > 0.84 ? '#ef4444' : rpm > 0.62 ? '#f59e0b' : '#10b981';
    }

    const nitroVal = Math.round(nitro * 100);
    this.nitroBar.style.width = `${nitroVal}%`;
    this.nitroPct.textContent = `${nitroVal}%`;

    this.districtEl.textContent = district;

    if (this.speedSignEl) {
      if (speedLimit === null) {
        this.speedSignEl.textContent = 'UNL';
        this.speedSignEl.className = 'hud-speed-sign unlimited';
      } else {
        this.speedSignEl.textContent = String(speedLimit);
        this.speedSignEl.className = `hud-speed-sign${isSpeeding && rulesEnabled ? ' speeding' : ''}`;
      }
    }

    if (this.ruleMetaEl) {
      this.ruleMetaEl.textContent = rulesEnabled
        ? `${townName} · ${rating} (${violations})`
        : `${townName} · Rules Off`;
    }

    this.levelEl.textContent = `Lv ${level}`;
    this.xpBar.style.width = `${Math.min(100, Math.max(0, xpPct))}%`;
    this.pointsEl.textContent = formatNumber(points);
    this.coinsEl.textContent = formatNumber(coins);
    this.clockEl.textContent = `${clockText} · ${phaseLabel}`;

    if (goalInfo) {
      this.goalArrow.textContent = goalInfo.arrow;
      this.goalLabel.textContent = goalInfo.label;
      this.goalDist.textContent = `${goalInfo.distM}m`;
    }

    // Dashboard tell-tales
    this.ttSigL?.classList.toggle('on-amber', leftSignal && blinkOn);
    this.ttSigR?.classList.toggle('on-amber', rightSignal && blinkOn);
    this.ttLights?.classList.toggle('on-blue', !!headlightsOn);
    this.ttHb?.classList.toggle('on-red', !!handbrake);
    if (this.ttAbs) {
      if (isSpeeding && rulesEnabled) {
        this.ttAbs.textContent = 'SLOW';
        this.ttAbs.className = 'tt-item on-red';
      } else {
        this.ttAbs.textContent = 'OK';
        this.ttAbs.className = 'tt-item';
      }
    }

    if (this.speedLinesEl) {
      const alpha = speedKmh > 135 ? Math.min(0.85, (speedKmh - 135) / 110) : 0;
      this.speedLinesEl.style.opacity = alpha.toFixed(2);
    }

    if (driftScore > 20) {
      this.driftBanner.classList.remove('hidden');
      this.driftBanner.textContent = `DRIFT ${formatNumber(driftScore)}  ×${driftCombo}`;
    } else {
      this.driftBanner.classList.add('hidden');
    }

    this.drawMinimap(playerPos, playerYaw, traffic, goalInfo, pointMarkers, boostPads, worldCoins);
  }

  drawMinimap(playerPos, playerYaw, traffic, goalInfo, pointMarkers, boostPads, worldCoins) {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0d131d';
    ctx.fillRect(0, 0, w, h);

    const mapX = (x) => ((x + 255) / 565) * w;
    const mapZ = (z) => ((z + 255) / 520) * h;

    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, w, mapZ(-238));

    ctx.fillStyle = '#332b1c';
    ctx.fillRect(mapX(130), mapZ(-245), mapX(245) - mapX(130), mapZ(-130) - mapZ(-245));

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.strokeRect(mapX(152), mapZ(-76), mapX(264) - mapX(152), mapZ(126) - mapZ(-76));

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    for (const rx of ROAD_NETWORK.nsRoads) {
      ctx.beginPath();
      ctx.moveTo(mapX(rx), mapZ(-225));
      ctx.lineTo(mapX(rx), mapZ(225));
      ctx.stroke();
    }
    for (const rz of ROAD_NETWORK.ewRoads) {
      ctx.beginPath();
      ctx.moveTo(mapX(-225), mapZ(rz));
      ctx.lineTo(mapX(rz === 210 || rz === -210 ? 290 : 120), mapZ(rz));
      ctx.stroke();
    }

    if (boostPads) {
      ctx.fillStyle = '#06b6d4';
      for (const pad of boostPads) {
        ctx.fillRect(mapX(pad.x) - 2, mapZ(pad.z) - 2, 4, 4);
      }
    }

    if (worldCoins) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
      for (const c of worldCoins) {
        if (c.respawn > 0) continue;
        ctx.beginPath();
        ctx.arc(mapX(c.x), mapZ(c.z), 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Collectible Point Markers (bright amber squares)
    if (pointMarkers) {
      ctx.fillStyle = '#f59e0b';
      for (const p of pointMarkers) {
        ctx.beginPath();
        ctx.arc(mapX(p.x), mapZ(p.z), 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (traffic) {
      ctx.fillStyle = '#94a3b8';
      for (const v of traffic) {
        ctx.fillRect(mapX(v.x) - 1.5, mapZ(v.z) - 1.5, 3, 3);
      }
    }

    // Level-Up Zone Goal Beacon (bright emerald target circle)
    if (goalInfo) {
      const gx = mapX(goalInfo.x);
      const gz = mapZ(goalInfo.z);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gz, 6.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(gx, gz, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (playerPos) {
      const px = mapX(playerPos.x);
      const pz = mapZ(playerPos.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-playerYaw + Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  dispose() {
    this.el.remove();
  }
}
