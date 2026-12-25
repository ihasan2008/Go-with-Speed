import { ROAD_NETWORK } from '../world/Road.js';
import { formatNumber } from '../utils/MathUtils.js';
import { getRankTitle, xpForLevel } from '../systems/ProgressionSystem.js';

/**
 * Interactive full-screen Town Map modal.
 * Shows roads, localized districts, all Level-Up Zones (clickable GPS waypoint),
 * collectible Point Markers, boost pads, traffic, and live player position.
 */
export class MapUI {
  constructor(rootEl, handlers) {
    this.rootEl = rootEl;
    this.handlers = handlers;
    this.visible = false;
    this.zoneHitTargets = [];

    this.el = document.createElement('div');
    this.el.className = 'panel-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card map-panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title" id="map-town-title">Town Map</h2>
            <p class="panel-subtitle" id="map-town-sub">Tap any numbered Level-Up Zone to set your GPS route.</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button class="gws-btn gws-btn-secondary" id="btn-map-close" style="min-height:38px; padding:6px 14px; font-size:12px;">Close</button>
          </div>
        </div>

        <div class="map-layout">
          <div class="map-canvas-wrap">
            <canvas id="full-map-canvas" width="640" height="520"></canvas>
          </div>

          <div class="map-sidebar">
            <div class="map-card">
              <span class="map-card-label">Driver Level</span>
              <div class="map-level-row">
                <strong class="tabular" id="map-level-val">Lv 1</strong>
                <span class="map-rank-pill" id="map-rank-name">Street Rookie</span>
              </div>
              <div class="map-xp-track"><div class="map-xp-fill" id="map-xp-fill"></div></div>
              <span class="map-card-meta tabular" id="map-xp-text">0 / 320 XP</span>
            </div>

            <div class="map-card">
              <span class="map-card-label">Active Level-Up Zone</span>
              <strong id="map-goal-name">Motijheel Circle</strong>
              <span class="map-card-meta tabular" id="map-goal-dist">0m away</span>
            </div>

            <div class="map-card">
              <span class="map-card-label">Map Legend</span>
              <div class="map-legend-list">
                <span><i class="lg-dot lg-player"></i>Your Car</span>
                <span><i class="lg-dot lg-goal"></i>Level-Up Zone (Big XP)</span>
                <span><i class="lg-dot lg-point"></i>Point Marker (+PTS/+CR)</span>
                <span><i class="lg-dot lg-boost"></i>Nitro Boost Pad</span>
              </div>
            </div>

            <div class="map-actions">
              <button class="gws-btn gws-btn-primary" id="btn-map-towns" style="min-height:40px; font-size:13px;">Buy Towns & Maps</button>
              <button class="gws-btn gws-btn-secondary" id="btn-map-cars" style="min-height:40px; font-size:13px;">Buy Cars & Garage</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.rootEl.appendChild(this.el);

    this.canvas = this.el.querySelector('#full-map-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.townTitle = this.el.querySelector('#map-town-title');
    this.townSub = this.el.querySelector('#map-town-sub');
    this.levelVal = this.el.querySelector('#map-level-val');
    this.rankName = this.el.querySelector('#map-rank-name');
    this.xpFill = this.el.querySelector('#map-xp-fill');
    this.xpText = this.el.querySelector('#map-xp-text');
    this.goalName = this.el.querySelector('#map-goal-name');
    this.goalDist = this.el.querySelector('#map-goal-dist');

    this.el.querySelector('#btn-map-close').addEventListener('click', () => this.handlers.onClose?.());
    this.el.querySelector('#btn-map-towns').addEventListener('click', () => this.handlers.onOpenTowns?.());
    this.el.querySelector('#btn-map-cars').addEventListener('click', () => this.handlers.onOpenGarage?.());

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      for (const hit of this.zoneHitTargets) {
        if (Math.hypot(x - hit.sx, y - hit.sy) <= 22) {
          this.handlers.onSelectZone?.(hit.index);
          break;
        }
      }
    });
  }

  show() {
    this.visible = true;
    this.el.classList.remove('hidden');
  }

  hide() {
    this.visible = false;
    this.el.classList.add('hidden');
  }

  isOpen() {
    return this.visible;
  }

  render({ town, saveData, playerPos, playerYaw, goalInfo, zones, activeZoneIndex, pointMarkers, traffic, boostPads }) {
    if (!this.visible || !town) return;

    const level = saveData.level || 1;
    const xp = saveData.xp || 0;
    const nextXp = xpForLevel(level);
    const pct = Math.min(100, Math.round((xp / nextXp) * 100));

    this.townTitle.textContent = `${town.name} — Live Map`;
    this.townSub.textContent = `${town.subtitle} · Tap any numbered zone to route.`;
    this.levelVal.textContent = `Lv ${level}`;
    this.rankName.textContent = getRankTitle(level);
    this.xpFill.style.width = `${pct}%`;
    this.xpText.textContent = `${formatNumber(xp)} / ${formatNumber(nextXp)} XP · ${formatNumber(saveData.points || 0)} PTS`;
    if (goalInfo) {
      this.goalName.textContent = `${goalInfo.label} (${activeZoneIndex + 1}/${zones.length})`;
      this.goalDist.textContent = `${goalInfo.distM}m away`;
    }

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Theme-matched terrain base
    const groundPalette = {
      dhaka: '#141d29',
      chittagong: '#10242c',
      sylhet: '#10261c',
      coxs: '#1e2420',
    };
    const waterPalette = {
      dhaka: '#0c4a6e',
      chittagong: '#0369a1',
      sylhet: '#0f766e',
      coxs: '#0891b2',
    };

    ctx.fillStyle = groundPalette[town.id] || '#141d29';
    ctx.fillRect(0, 0, w, h);

    const mapX = (x) => ((x + 265) / 585) * w;
    const mapZ = (z) => ((z + 265) / 540) * h;

    // Subtle map grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let gx = -200; gx <= 250; gx += 50) {
      ctx.beginPath();
      ctx.moveTo(mapX(gx), 0);
      ctx.lineTo(mapX(gx), h);
      ctx.stroke();
    }
    for (let gz = -200; gz <= 200; gz += 50) {
      ctx.beginPath();
      ctx.moveTo(0, mapZ(gz));
      ctx.lineTo(w, mapZ(gz));
      ctx.stroke();
    }

    // Waterfront sea / bay
    ctx.fillStyle = waterPalette[town.id] || '#0c4a6e';
    ctx.fillRect(0, 0, w, mapZ(-236));

    // Drift area pad
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(mapX(130), mapZ(-245), mapX(245) - mapX(130), mapZ(-130) - mapZ(-245));
    ctx.strokeRect(mapX(130), mapZ(-245), mapX(245) - mapX(130), mapZ(-130) - mapZ(-245));

    // Racing circuit loop
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 14;
    ctx.strokeRect(mapX(152), mapZ(-76), mapX(264) - mapX(152), mapZ(126) - mapZ(-76));
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(mapX(152), mapZ(-76), mapX(264) - mapX(152), mapZ(126) - mapZ(-76));
    ctx.setLineDash([]);

    // City Road network
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 11;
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

    // Road center markings
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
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
    ctx.setLineDash([]);

    // District labels localized to active town
    const d = town.districts;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.fillText(d.waterfront, mapX(-20), mapZ(-250));
    ctx.fillText(d.downtown, mapX(0), mapZ(40));
    ctx.fillText(d.residential, mapX(-145), mapZ(110));
    ctx.fillText(d.industrial, mapX(-145), mapZ(-115));
    ctx.fillText(d.highway, mapX(40), mapZ(236));
    ctx.fillText(d.drift, mapX(188), mapZ(-188));
    ctx.fillText(d.racing, mapX(208), mapZ(25));

    // Boost pads
    if (boostPads) {
      ctx.fillStyle = '#06b6d4';
      for (const pad of boostPads) {
        ctx.fillRect(mapX(pad.x) - 4, mapZ(pad.z) - 4, 8, 8);
      }
    }

    // Traffic dots
    if (traffic) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      for (const v of traffic) {
        ctx.beginPath();
        ctx.arc(mapX(v.x), mapZ(v.z), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Route line from player to active Level-Up Zone
    if (playerPos && goalInfo) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(mapX(playerPos.x), mapZ(playerPos.z));
      ctx.lineTo(mapX(goalInfo.x), mapZ(goalInfo.z));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Collectible Point Markers
    if (pointMarkers) {
      ctx.fillStyle = '#f59e0b';
      for (const p of pointMarkers) {
        const px = mapX(p.x);
        const pz = mapZ(p.z);
        ctx.beginPath();
        ctx.arc(px, pz, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // All Level-Up Zones (clickable)
    this.zoneHitTargets = [];
    if (zones) {
      zones.forEach((z, idx) => {
        const sx = mapX(z.x);
        const sy = mapZ(z.z);
        const isActive = idx === activeZoneIndex;
        this.zoneHitTargets.push({ index: idx, sx, sy });

        ctx.beginPath();
        ctx.arc(sx, sy, isActive ? 15 : 11, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? '#10b981' : 'rgba(16, 185, 129, 0.25)';
        ctx.fill();
        ctx.strokeStyle = isActive ? '#fef08a' : '#34d399';
        ctx.lineWidth = isActive ? 3 : 1.5;
        ctx.stroke();

        ctx.fillStyle = isActive ? '#064e3b' : '#d1fae5';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), sx, sy + 0.5);
      });
    }

    // Player car marker
    if (playerPos) {
      const px = mapX(playerPos.x);
      const pz = mapZ(playerPos.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-playerYaw + Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 8);
      ctx.lineTo(0, 4);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  dispose() {
    this.el.remove();
  }
}
