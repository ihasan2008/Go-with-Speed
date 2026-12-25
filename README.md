# GO WITH SPEED (GWS)

**Drive • Race • Drift • Win**

A 3D open-world single-player car racing game built with **Vanilla JavaScript (ES6+)**, **Three.js**, **Rapier.js** (`@dimforge/rapier3d-compat`), **Web Audio API**, and **LocalStorage**, packaged as an offline-ready **Progressive Web App (PWA)**.

Developed by **HaSaN**.

---

## Features

- **Real Rapier3D Vehicle Physics** — Dynamic rigid-body chassis with 4-wheel raycast suspension, steering, braking, reverse gear, surface-dependent grip, handbrake drifting, nitro boost, collisions, and vehicle reset.
- **6-District Open World City** — Explore Downtown skyscrapers, Residential neighborhood, Highway expressway with jump ramps, Industrial warehouses & silos, Waterfront boardwalk & lighthouse, and the Racing Zone (circuit + Drift Plaza).
- **5 Playable Vehicles** — Veloce GT-R (Sports Car, unlocked), Ironhawk V8 (Muscle), Kuro S-Spec (Drift), Stratos V10 (Supercar), and Aether X1 (Hypercar).
- **5 Game Modes** — Free Drive, Race Mode (3 laps vs AI rivals), Traffic Mode (near-miss scoring), Time Trial (checkpoint sprint + local leaderboard), and Drift Challenge.
- **3D Garage & Customization** — Orbitable turntable preview, 8 paint colors, 4 wheel styles, and 4 upgrade tracks (Engine, Brakes, Handling, Tire Grip) using in-game coins.
- **Day / Sunset / Night Lighting** — Switchable sky, fog, emissive building windows, street lights, and player headlights.
- **Procedural Audio** — Web Audio API engine RPM synthesis, gear shift blips, tire skid, nitro roar, collision impacts, UI tones, and synth music loop.
- **Desktop & Mobile Controls** — Keyboard (WASD/Arrows, Space, Shift, C, R, L, M, Esc) plus responsive multi-touch mobile controls (button or steering-wheel mode).
- **Local Save & PWA Offline Support** — Auto-saved to `localStorage` with JSON export/import/reset, Service Worker caching, Web App Manifest, and in-app install prompt.

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Accelerate | `W` / `Arrow Up` | `GAS` |
| Brake / Reverse | `S` / `Arrow Down` | `BRK` |
| Steer Left / Right | `A` / `D` or `Arrows` | `◄` / `►` or Wheel |
| Handbrake / Drift | `Space` | `HB` |
| Nitro Boost | `Shift` | `NOS` |
| Change Camera | `C` | `CAM` |
| Reset Vehicle | `R` | Pause → Restart |
| Day / Sunset / Night | `L` | `SKY` |
| Mute Audio | `M` | `SFX` |
| Pause | `Esc` | `II` |

## Development

```bash
npm install
npm run dev
npm run build
```

Note: The initial download and Service Worker asset caching require an internet connection; once cached, the game launches and runs offline with all saves stored locally.
