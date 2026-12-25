import * as THREE from 'three';
import { EventManager } from './EventManager.js';
import { GameLoop } from './GameLoop.js';
import { GameModeId, GameScreen, GameState } from './GameState.js';
import { Renderer } from '../engine/Renderer.js';
import { GameScene } from '../engine/Scene.js';
import { GameCamera } from '../engine/Camera.js';
import { Lighting } from '../engine/Lighting.js';
import { AssetLoader } from '../engine/AssetLoader.js';
import { PhysicsWorld } from '../physics/PhysicsWorld.js';
import { CollisionTracker } from '../physics/Collision.js';
import { CarManager } from '../vehicles/CarManager.js';
import { City } from '../world/City.js';
import { getDistrictAt, getDistrictKey } from '../world/Road.js';
import { getTownConfig, TOWNS } from '../world/TownConfig.js';
import { FollowCamera } from '../camera/FollowCamera.js';
import { InputManager } from '../controls/InputManager.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { AudioManager } from '../systems/AudioManager.js';
import { ScoringSystem } from '../systems/ScoringSystem.js';
import { GarageSystem } from '../systems/GarageSystem.js';
import { RulesSystem } from '../systems/RulesSystem.js';
import { ProgressionSystem, xpForLevel, getRankTitle } from '../systems/ProgressionSystem.js';
import { MainMenu } from '../ui/MainMenu.js';
import { GarageUI } from '../ui/GarageUI.js';
import { TownsUI } from '../ui/TownsUI.js';
import { MapUI } from '../ui/MapUI.js';
import { GameHUD } from '../ui/GameHUD.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SettingsUI } from '../ui/SettingsUI.js';
import { RulesModal } from '../ui/RulesModal.js';
import { PerformanceMonitor } from '../utils/PerformanceMonitor.js';

const _carPos = new THREE.Vector3();
const _carFwd = new THREE.Vector3();
const _wheelL = new THREE.Vector3();
const _wheelR = new THREE.Vector3();

export class Game {
  constructor() {
    this.canvasContainer = document.getElementById('canvas-container');
    this.uiLayer = document.getElementById('ui-layer');
    this.impactFlash = document.getElementById('impact-flash');

    this.events = new EventManager();
    this.state = new GameState(this.events);
    this.saveSystem = new SaveSystem();
    this.garageSystem = new GarageSystem(this.saveSystem);
    this.audio = new AudioManager(this.saveSystem.data.settings);
    this.scoring = new ScoringSystem();
    this.rules = new RulesSystem();
    this.rules.setEnabled(this.saveSystem.data.settings.trafficRules !== false);
    this.collisionTracker = new CollisionTracker(this.events);
    this.perf = new PerformanceMonitor();

    // Real-car cockpit electrical state
    this.headlightsOn = false;
    this.lastAutoNight = null;
    this.leftSignal = false;
    this.rightSignal = false;
    this.hazardOn = false;
    this.blinkTimer = 0;
    this.blinkOn = false;

    this.rulesReturnScreen = GameScreen.MENU;
    this.townsReturnScreen = GameScreen.MENU;
    this.garageReturnScreen = GameScreen.MENU;
    this.settingsReturnScreen = GameScreen.MENU;

    this.garageYaw = 0.65;
    this.isDraggingGarage = false;
    this.lastDragX = 0;
    this.smokeTimer = 0;
    this.saveTimer = 0;
    this.activeTown = getTownConfig(this.saveSystem.data.selectedTown);

    this.rulesModal = new RulesModal(this.uiLayer, () => {
      this.audio.playClick();
      if (this.rulesReturnScreen === GameScreen.PAUSED) {
        this.state.setScreen(GameScreen.PAUSED);
        this.pauseMenu.show();
      } else {
        this.returnToMenu();
      }
    });

    this.townsUI = new TownsUI(this.uiLayer, {
      onClose: () => {
        this.audio.playClick();
        this.townsUI.hide();
        if (this.townsReturnScreen === GameScreen.PAUSED) {
          this.state.setScreen(GameScreen.PAUSED);
          this.pauseMenu.show();
        } else if (this.townsReturnScreen === GameScreen.PLAYING) {
          this.state.setScreen(GameScreen.PLAYING);
          this.hud.show();
          this.inputManager.setTouchActive(true);
          this.hud.setCockpitVisible(this.inputManager.shouldShowCockpit());
        } else {
          this.returnToMenu();
        }
      },
      onBuyTown: (townId) => {
        const res = this.buyTown(townId);
        if (res.ok) {
          this.audio.playCheckpoint();
          this.townsUI.render(this.saveSystem.data, `Bought ${res.town.name}! Tap Drive Now to explore.`, 'emerald');
        } else if (res.reason) {
          this.townsUI.render(this.saveSystem.data, res.reason, 'red');
        }
      },
      onSelectTown: (townId) => {
        this.audio.playClick();
        this.selectTown(townId);
        this.townsUI.hide();
        this.startDrive();
      },
    });

    this.mapUI = new MapUI(this.uiLayer, {
      onClose: () => {
        this.audio.playClick();
        this.closeMap();
      },
      onSelectZone: (zoneIdx) => {
        this.audio.playClick();
        this.progression?.selectZone(zoneIdx);
        this.renderMap();
        const zones = this.progression?.getAllZones() || [];
        if (zones[zoneIdx]) {
          this.hud.showToast(`GPS SET: ${zones[zoneIdx].label.toUpperCase()}`, 'emerald');
        }
      },
      onOpenTowns: () => {
        this.audio.playClick();
        this.mapUI.hide();
        this.openTowns(GameScreen.PLAYING);
      },
      onOpenGarage: () => {
        this.audio.playClick();
        this.mapUI.hide();
        this.openGarage(GameScreen.PLAYING);
      },
    });

    this.mainMenu = new MainMenu(this.uiLayer, {
      onPlay: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.startDrive();
      },
      onOpenTowns: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.openTowns(GameScreen.MENU);
      },
      onOpenGarage: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.openGarage(GameScreen.MENU);
      },
      onOpenRules: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.openRules(GameScreen.MENU);
      },
      onOpenStats: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.state.setScreen(GameScreen.STATS);
        this.mainMenu.showStats(this.saveSystem.data);
      },
      onOpenSettings: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.openSettings(GameScreen.MENU);
      },
      onBackToMenu: () => {
        this.audio.playClick();
        this.returnToMenu();
      },
    });

    this.garageUI = new GarageUI(this.uiLayer, {
      onClose: () => {
        this.audio.playClick();
        this.carManager.spawnPlayerCar(this.saveSystem.data.selectedCar, this.saveSystem.data);
        if (this.garageReturnScreen === GameScreen.PAUSED) {
          this.garageUI.hide();
          this.state.setScreen(GameScreen.PAUSED);
          this.pauseMenu.show();
        } else if (this.garageReturnScreen === GameScreen.PLAYING) {
          this.garageUI.hide();
          this.state.setScreen(GameScreen.PLAYING);
          this.hud.show();
          this.inputManager.setTouchActive(true);
          this.hud.setCockpitVisible(this.inputManager.shouldShowCockpit());
        } else {
          this.returnToMenu();
        }
      },
      onDrive: () => {
        this.audio.playClick();
        this.startDrive();
      },
      onPreviewCar: (carId) => {
        this.audio.playClick();
        this.carManager.spawnPlayerCar(carId, this.saveSystem.data);
        this.garageUI.render(this.saveSystem.data, this.garageSystem);
      },
      onEquip: (carId) => {
        this.audio.playClick();
        this.garageSystem.selectCar(carId);
        this.garageUI.render(this.saveSystem.data, this.garageSystem);
      },
      onBuy: (carId) => {
        const res = this.garageSystem.buyCar(carId);
        if (res.ok) {
          this.audio.playCheckpoint();
          this.carManager.spawnPlayerCar(carId, this.saveSystem.data);
          this.garageUI.render(this.saveSystem.data, this.garageSystem, `Purchased ${this.carManager.activeConfig.name}! Ready to drive.`, 'emerald');
        } else if (res.reason) {
          this.garageUI.render(this.saveSystem.data, this.garageSystem, res.reason, 'red');
        }
      },
      onPaint: (carId, hex) => {
        this.audio.playClick();
        this.garageSystem.setPaint(carId, hex);
        if (this.carManager.activeCar) this.carManager.activeCar.setPaintColor(hex);
        this.garageUI.render(this.saveSystem.data, this.garageSystem);
      },
      onWheels: (carId, wheelId) => {
        this.audio.playClick();
        this.garageSystem.setWheels(carId, wheelId);
        this.carManager.spawnPlayerCar(carId, this.saveSystem.data);
        this.garageUI.render(this.saveSystem.data, this.garageSystem);
      },
      onUpgrade: (carId, key) => {
        const res = this.garageSystem.buyUpgrade(carId, key);
        if (res.ok) {
          this.audio.playCheckpoint();
          this.carManager.updateLiveSpecs(carId, this.saveSystem.data);
          this.garageUI.render(this.saveSystem.data, this.garageSystem, `${key.toUpperCase()} upgraded!`, 'emerald');
        } else if (res.reason) {
          this.garageUI.render(this.saveSystem.data, this.garageSystem, res.reason, 'red');
        }
      },
    });

    this.hud = new GameHUD(this.uiLayer, {
      onOpenMap: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.toggleMap();
      },
      onToggleControls: () => {
        this.audio.unlock();
        this.audio.playClick();
        const currentlyVisible = this.inputManager?.shouldShowCockpit();
        this.applySettingsPatch({ cockpitControls: currentlyVisible ? 'hidden' : 'always' });
      },
      onFullscreen: () => this.toggleFullscreen(),
      onCamera: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.followCamera?.cycleView();
      },
      onMute: () => {
        this.audio.unlock();
        const muted = this.audio.toggleMute();
        this.hud.setMuted(muted);
      },
      onPause: () => {
        this.audio.playClick();
        this.pauseGame();
      },
    });

    this.pauseMenu = new PauseMenu(this.uiLayer, {
      onResume: () => {
        this.audio.playClick();
        this.resumeGame();
      },
      onMap: () => {
        this.audio.playClick();
        this.pauseMenu.hide();
        this.state.setScreen(GameScreen.PLAYING);
        this.openMap();
      },
      onTowns: () => {
        this.audio.playClick();
        this.openTowns(GameScreen.PAUSED);
      },
      onGarage: () => {
        this.audio.playClick();
        this.openGarage(GameScreen.PAUSED);
      },
      onRules: () => {
        this.audio.playClick();
        this.openRules(GameScreen.PAUSED);
      },
      onSettings: () => {
        this.audio.playClick();
        this.openSettings(GameScreen.PAUSED);
      },
      onMainMenu: () => {
        this.audio.playClick();
        this.returnToMenu();
      },
    });

    this.settingsUI = new SettingsUI(this.uiLayer, {
      onChange: (patch) => this.applySettingsPatch(patch),
      onClose: () => {
        this.audio.playClick();
        this.settingsUI.hide();
        if (this.settingsReturnScreen === GameScreen.PAUSED) {
          this.state.setScreen(GameScreen.PAUSED);
          this.pauseMenu.show();
        } else {
          this.returnToMenu();
        }
      },
      onExportSave: () => {
        const blob = new Blob([this.saveSystem.exportJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'go-with-speed-save.json';
        a.click();
        URL.revokeObjectURL(url);
      },
      onImportSave: (text) => {
        const res = this.saveSystem.importJSON(text);
        if (res.ok) {
          this.applySettingsPatch(this.saveSystem.data.settings);
          this.selectTown(this.saveSystem.data.selectedTown);
          this.carManager.spawnPlayerCar(this.saveSystem.data.selectedCar, this.saveSystem.data);
        }
        return res;
      },
      onResetSave: () => {
        this.saveSystem.reset();
        this.applySettingsPatch(this.saveSystem.data.settings);
        this.selectTown('dhaka');
        this.carManager.spawnPlayerCar(this.saveSystem.data.selectedCar, this.saveSystem.data);
      },
    });

    // Gameplay events
    this.events.on('vehicle:collision', (e) => {
      this.audio.playCollision(e.intensity);
      this.followCamera?.triggerShake(e.intensity * 0.9);
      this.saveSystem.data.stats.totalCollisions += 1;
      navigator.vibrate?.(Math.round(35 + e.intensity * 65));
      const penalty = this.rules.recordCollision(e.intensity, GameModeId.FREE_DRIVE);
      if (penalty && this.state.screen === GameScreen.PLAYING) {
        this.saveSystem.data.coins = Math.max(0, this.saveSystem.data.coins - penalty.fine);
        this.saveSystem.save();
        this.hud.showToast(penalty.text, 'red');
      }
      if (this.impactFlash) {
        this.impactFlash.style.opacity = String(Math.min(0.9, e.intensity));
        window.setTimeout(() => {
          if (this.impactFlash) this.impactFlash.style.opacity = '0';
        }, 120);
      }
    });

    this.events.on('traffic:nearmiss', (e) => {
      const mult = this.activeTown?.speedBonus || 1;
      const pts = Math.round((80 + e.speedKmh * 1.1) * mult);
      this.scoring.addNearMiss(e.speedKmh);
      this.progression?.addReward({ xp: 25, points: pts, coins: 15 });
      this.audio.playNearMiss();
      this.hud.showToast(`NEAR MISS +${pts} PTS`, 'amber');
      navigator.vibrate?.(22);
    });

    this.events.on('world:boost', () => {
      this.carManager?.controller?.applyBoostSurge(20);
      this.audio.playBoost();
      this.followCamera?.triggerShake(0.32);
      this.hud.showToast('TURBO BOOST!', 'cyan');
      navigator.vibrate?.([25, 20, 45]);
    });

    this.events.on('world:coin', (e) => {
      this.progression?.addReward({ xp: 18, points: 25, coins: e.amount });
      this.audio.playCoin();
      this.hud.showToast(`+${e.amount} CR · +25 PTS`, 'amber');
      navigator.vibrate?.(18);
    });

    this.events.on('progression:point', (e) => {
      this.audio.playCoin();
      this.hud.showToast(`+${e.points} PTS · +${e.xp} XP`, 'amber');
      navigator.vibrate?.(20);
    });

    this.events.on('progression:goal', (e) => {
      this.audio.playCheckpoint();
      if (!e.leveledUp) {
        this.hud.showToast(`${e.label.toUpperCase()} +${e.xp} XP · +${e.coins} CR`, 'emerald');
      }
      navigator.vibrate?.([30, 25, 40]);
    });

    this.events.on('progression:levelup', (e) => {
      this.audio.playBoost();
      window.setTimeout(() => this.audio.playCheckpoint(), 140);
      this.hud.showLevelUp(e.level, getRankTitle(e.level), e.bonusCoins);
      navigator.vibrate?.([40, 30, 60, 30, 60]);
    });

    this.handleResize = this.handleResize.bind(this);
    window.addEventListener('resize', this.handleResize);
    this.bindGarageDrag();
  }

  async init() {
    const s = this.saveSystem.data.settings;
    this.mainMenu.setLoading(18, 'Initializing WebGL renderer...');
    this.renderer = new Renderer(this.canvasContainer, s.quality);
    this.gameScene = new GameScene(this.renderer);
    this.gameCamera = new GameCamera(this.canvasContainer);
    this.lighting = new Lighting(this.gameScene.scene, s.quality);
    this.lighting.setDayTime(this.saveSystem.data.dayTime ?? 10.5);
    this.assetLoader = new AssetLoader(this.renderer.getMaxAnisotropy());

    this.mainMenu.setLoading(42, 'Loading Rapier physics engine...');
    this.physicsWorld = new PhysicsWorld();
    await this.physicsWorld.init();

    this.mainMenu.setLoading(66, 'Building realistic open-world town...');
    this.city = new City(this.gameScene.scene, this.physicsWorld, this.assetLoader, this.lighting, this.events);
    this.progression = new ProgressionSystem(this.gameScene.scene, this.saveSystem, this.events);
    this.selectTown(this.saveSystem.data.selectedTown || 'dhaka', false);

    this.mainMenu.setLoading(84, 'Spawning vehicle and cockpit...');
    this.carManager = new CarManager(this.gameScene.scene, this.physicsWorld, this.assetLoader);
    this.carManager.spawnPlayerCar(this.saveSystem.data.selectedCar, this.saveSystem.data);

    this.followCamera = new FollowCamera(this.gameCamera);
    this.followCamera.sensitivity = s.cameraSensitivity;
    this.followCamera.snapToTarget(this.carManager.controller);

    this.inputManager = new InputManager(this.uiLayer, (action) => this.handleAction(action));
    this.inputManager.setSensitivity(s.controlSensitivity);
    this.inputManager.setSteeringMode(s.mobileSteering);
    this.inputManager.setCockpitMode(s.cockpitControls || 'auto');

    // Sync initial lighting clock immediately
    const initialClock = this.lighting.updateCycle(0, this.renderer.instance);
    this.headlightsOn = initialClock.isNight;
    this.lastAutoNight = initialClock.isNight;

    if (!this.renderer.isSoftwareGl) {
      this.renderer.instance.compile(this.gameScene.scene, this.gameCamera.camera);
    }

    this.loop = new GameLoop({
      onFixedUpdate: (dt) => this.fixedUpdate(dt),
      onUpdate: (dt) => this.update(dt),
      onRender: () => this.render(),
      isSoftwareGl: this.renderer.isSoftwareGl,
      getContext: () => this.renderer.getContext(),
    });
    this.loop.start();

    this.mainMenu.setLoading(100, 'Ready to drive');
    window.setTimeout(() => {
      this.mainMenu.hideLoading();
      this.returnToMenu();
    }, 280);
  }

  buyTown(townId) {
    const town = TOWNS.find((t) => t.id === townId);
    if (!town) return { ok: false, reason: 'Town not found.' };
    if (this.saveSystem.data.unlockedTowns.includes(townId)) return { ok: false, reason: 'Already owned.' };
    if (this.saveSystem.data.coins < town.price) return { ok: false, reason: `Need ${town.price - this.saveSystem.data.coins} more CR to buy ${town.name}.` };

    this.saveSystem.data.coins -= town.price;
    this.saveSystem.data.unlockedTowns.push(townId);
    this.saveSystem.data.selectedTown = townId;
    this.saveSystem.save();
    this.selectTown(townId);
    return { ok: true, town };
  }

  selectTown(townId, save = true) {
    const town = getTownConfig(townId);
    this.activeTown = town;
    if (save) {
      this.saveSystem.data.selectedTown = town.id;
      this.saveSystem.save();
    }
    this.city?.applyTownTheme(town);
    this.progression?.loadTown(town);
    this.rules.reset();
    this.resetPlayer({ x: 0, y: 1.25, z: -20, yaw: 0 });
  }

  bindGarageDrag() {
    this.canvasContainer.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== GameScreen.GARAGE) return;
      this.isDraggingGarage = true;
      this.lastDragX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDraggingGarage) return;
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.garageYaw -= dx * 0.008;
    });
    window.addEventListener('pointerup', () => {
      this.isDraggingGarage = false;
    });
  }

  applySettingsPatch(patch) {
    Object.assign(this.saveSystem.data.settings, patch);
    this.saveSystem.save();
    const s = this.saveSystem.data.settings;
    if (patch.quality) {
      this.renderer.applyQuality(s.quality);
      this.lighting.applyQuality(s.quality);
    }
    if (patch.sfxVolume !== undefined || patch.musicVolume !== undefined) {
      this.audio.setVolumes(s.sfxVolume, s.musicVolume);
    }
    if (patch.cameraSensitivity !== undefined) this.followCamera.sensitivity = s.cameraSensitivity;
    if (patch.controlSensitivity !== undefined) this.inputManager.setSensitivity(s.controlSensitivity);
    if (patch.trafficDensity !== undefined) this.city.setTrafficDensity(s.trafficDensity);
    if (patch.mobileSteering !== undefined) this.inputManager.setSteeringMode(s.mobileSteering);
    if (patch.cockpitControls !== undefined) {
      this.inputManager.setCockpitMode(s.cockpitControls);
      this.hud.setCockpitVisible(this.inputManager.shouldShowCockpit());
    }
    if (patch.trafficRules !== undefined) {
      this.rules.setEnabled(s.trafficRules !== false);
    }
  }

  resetPlayer(spawn = null) {
    if (!this.carManager?.controller) return;
    this.carManager.controller.reset(spawn);
    this.followCamera?.snapToTarget(this.carManager.controller);
  }

  startDrive() {
    this.mainMenu.hideMenu();
    this.mainMenu.hideStats();
    this.garageUI.hide();
    this.townsUI.hide();
    this.mapUI?.hide();
    this.pauseMenu.hide();
    this.settingsUI.hide();
    this.rulesModal.hide();

    if (this.carManager.activeConfig.id !== this.saveSystem.data.selectedCar) {
      this.carManager.spawnPlayerCar(this.saveSystem.data.selectedCar, this.saveSystem.data);
    }

    this.state.setMode(GameModeId.FREE_DRIVE);
    this.rules.reset();
    this.scoring.reset();
    this.leftSignal = false;
    this.rightSignal = false;
    this.hazardOn = false;
    this.resetPlayer({ x: 0, y: 1.25, z: -20, yaw: 0 });
    this.state.setScreen(GameScreen.PLAYING);
    this.hud.show();
    this.inputManager.setTouchActive(true);
    this.hud.setCockpitVisible(this.inputManager.shouldShowCockpit());
    this.collisionTracker.reset();
  }

  openTowns(returnTo) {
    this.townsReturnScreen = returnTo;
    this.mainMenu.hideMenu();
    this.pauseMenu.hide();
    this.mapUI?.hide();
    this.rulesModal.hide();
    this.settingsUI.hide();
    this.hud.hide();
    this.inputManager.setTouchActive(false);
    this.hud.setCockpitVisible(false);
    this.townsUI.show(this.saveSystem.data);
  }

  openGarage(returnTo = GameScreen.MENU) {
    this.garageReturnScreen = returnTo;
    this.mainMenu.hideMenu();
    this.pauseMenu.hide();
    this.mapUI?.hide();
    this.hud.hide();
    this.townsUI.hide();
    this.rulesModal.hide();
    this.settingsUI.hide();
    this.inputManager.setTouchActive(false);
    this.hud.setCockpitVisible(false);
    this.garageYaw = 0.65;
    this.carManager.controller.reset({ x: 0, y: 1.25, z: -20, yaw: 0 });
    this.state.setScreen(GameScreen.GARAGE);
    this.garageUI.show(this.saveSystem.data, this.garageSystem, this.saveSystem.data.selectedCar);
  }

  openRules(returnTo) {
    this.rulesReturnScreen = returnTo;
    this.mainMenu.hideMenu();
    this.pauseMenu.hide();
    this.mapUI?.hide();
    this.rulesModal.show();
  }

  openSettings(returnTo) {
    this.settingsReturnScreen = returnTo;
    this.mainMenu.hideMenu();
    this.pauseMenu.hide();
    this.mapUI?.hide();
    this.rulesModal.hide();
    this.state.setScreen(GameScreen.SETTINGS);
    this.settingsUI.show(this.saveSystem.data.settings);
  }

  pauseGame() {
    if (this.state.screen !== GameScreen.PLAYING) return;
    this.mapUI?.hide();
    this.state.setScreen(GameScreen.PAUSED);
    this.inputManager.setTouchActive(false);
    this.hud.setCockpitVisible(false);
    this.audio.stopHorn();
    this.pauseMenu.show();
    this.audio.updateDriving({ active: false });
  }

  resumeGame() {
    if (this.state.screen !== GameScreen.PAUSED) return;
    this.pauseMenu.hide();
    this.rulesModal.hide();
    this.townsUI.hide();
    this.state.setScreen(GameScreen.PLAYING);
    this.inputManager.setTouchActive(true);
    this.hud.setCockpitVisible(this.inputManager.shouldShowCockpit());
  }

  toggleMap() {
    if (this.mapUI.isOpen()) this.closeMap();
    else if (this.state.screen === GameScreen.PLAYING) this.openMap();
  }

  openMap() {
    if (this.state.screen !== GameScreen.PLAYING) return;
    this.mapUI.show();
    this.inputManager.setTouchActive(false);
    this.hud.setCockpitVisible(false);
    this.renderMap();
  }

  closeMap() {
    this.mapUI.hide();
    if (this.state.screen === GameScreen.PLAYING) {
      this.inputManager.setTouchActive(true);
      this.hud.setCockpitVisible(this.inputManager.shouldShowCockpit());
    }
  }

  renderMap() {
    if (!this.mapUI?.isOpen()) return;
    const ctrl = this.carManager?.controller;
    if (!ctrl) return;
    ctrl.getPosition(_carPos);
    ctrl.getForward(_carFwd);
    const yaw = Math.atan2(_carFwd.x, _carFwd.z);
    this.mapUI.render({
      town: this.activeTown,
      saveData: this.saveSystem.data,
      playerPos: _carPos,
      playerYaw: yaw,
      goalInfo: this.progression.getActiveGoalInfo(_carPos, _carFwd),
      zones: this.progression.getAllZones(),
      activeZoneIndex: this.progression.getActiveZoneIndex(),
      pointMarkers: this.progression.getAvailablePoints(),
      traffic: this.city.traffic.vehicles,
      boostPads: this.city.environment.boostPads,
    });
  }

  returnToMenu() {
    this.hud.hide();
    this.pauseMenu.hide();
    this.garageUI.hide();
    this.townsUI.hide();
    this.mapUI.hide();
    this.settingsUI.hide();
    this.rulesModal.hide();
    this.inputManager.setTouchActive(false);
    this.hud.setCockpitVisible(false);
    this.audio.stopHorn();
    this.audio.updateDriving({ active: false });
    this.carManager.controller?.reset({ x: 0, y: 1.25, z: -20, yaw: 0 });
    this.state.setScreen(GameScreen.MENU);
    this.mainMenu.showMenu(this.saveSystem.data, this.lighting.getClockState());
  }

  toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().then(() => {
          screen.orientation?.lock?.('landscape')?.catch?.(() => {});
        }).catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen restrictions
    }
  }

  handleAction(action) {
    if (action === 'pause') {
      if (this.mapUI.isOpen()) {
        this.closeMap();
      } else if (!this.rulesModal.el.classList.contains('hidden')) {
        this.rulesModal.hide();
        this.rulesModal.onClose?.();
      } else if (!this.townsUI.el.classList.contains('hidden')) {
        this.townsUI.handlers.onClose?.();
      } else if (this.state.screen === GameScreen.SETTINGS) {
        this.settingsUI.handlers.onClose?.();
      } else if (this.state.screen === GameScreen.GARAGE) {
        this.garageUI.handlers.onClose?.();
      } else if (this.state.screen === GameScreen.PLAYING) {
        this.pauseGame();
      } else if (this.state.screen === GameScreen.PAUSED) {
        this.resumeGame();
      } else if (this.state.screen === GameScreen.STATS) {
        this.returnToMenu();
      }
    } else if (action === 'map') {
      this.toggleMap();
    } else if (action === 'camera' && this.state.screen === GameScreen.PLAYING) {
      this.followCamera.cycleView();
    } else if (action === 'reset' && this.state.screen === GameScreen.PLAYING) {
      const pos = this.carManager.controller.getPosition();
      const fwd = this.carManager.controller.getForward();
      const yaw = Math.atan2(fwd.x, fwd.z);
      this.resetPlayer({ x: pos.x, y: 1.8, z: pos.z, yaw });
    } else if (action === 'headlights' && this.state.screen === GameScreen.PLAYING) {
      this.audio.unlock();
      this.audio.playClick();
      this.headlightsOn = !this.headlightsOn;
      this.hud.showToast(this.headlightsOn ? 'HEADLIGHTS ON' : 'HEADLIGHTS OFF', this.headlightsOn ? 'cyan' : 'amber');
    } else if (action === 'signalLeft' && this.state.screen === GameScreen.PLAYING) {
      this.audio.unlock();
      this.hazardOn = false;
      this.rightSignal = false;
      this.leftSignal = !this.leftSignal;
      if (this.leftSignal) { this.blinkOn = true; this.blinkTimer = 0; this.audio.playIndicatorTick(true); }
    } else if (action === 'signalRight' && this.state.screen === GameScreen.PLAYING) {
      this.audio.unlock();
      this.hazardOn = false;
      this.leftSignal = false;
      this.rightSignal = !this.rightSignal;
      if (this.rightSignal) { this.blinkOn = true; this.blinkTimer = 0; this.audio.playIndicatorTick(true); }
    } else if (action === 'hazard' && this.state.screen === GameScreen.PLAYING) {
      this.audio.unlock();
      this.hazardOn = !this.hazardOn;
      this.leftSignal = this.hazardOn;
      this.rightSignal = this.hazardOn;
      if (this.hazardOn) { this.blinkOn = true; this.blinkTimer = 0; this.audio.playIndicatorTick(true); }
    } else if (action === 'hornDown' && this.state.screen === GameScreen.PLAYING) {
      this.audio.unlock();
      this.audio.startHorn();
    } else if (action === 'hornUp') {
      this.audio.stopHorn();
    } else if (action === 'mute') {
      const muted = this.audio.toggleMute();
      this.hud.setMuted(muted);
    }
  }

  fixedUpdate(dt) {
    if (!this.physicsWorld?.ready || !this.carManager?.controller) return;
    if (this.state.screen === GameScreen.PAUSED || this.state.screen === GameScreen.SETTINGS) {
      return;
    }

    if (this.state.screen === GameScreen.PLAYING) {
      const input = this.inputManager.getDrivingInput();
      this.carManager.controller.step(dt, input, this.collisionTracker);
    }

    this.physicsWorld.step(dt);
  }

  update(dt) {
    this.perf.sample(dt);
    const ctrl = this.carManager?.controller;
    const car = this.carManager?.activeCar;
    if (!ctrl || !car) return;

    // Automatic continuous Day -> Sunset -> Night -> Dawn cycle
    const clock = this.lighting.updateCycle(dt, this.renderer.instance);
    if (this.lastAutoNight !== clock.isNight) {
      this.lastAutoNight = clock.isNight;
      this.headlightsOn = clock.isNight;
      if (this.state.screen === GameScreen.PLAYING) {
        this.hud.showToast(clock.isNight ? 'NIGHTFALL · AUTO LIGHTS ON' : 'SUNRISE · DAYLIGHT', 'cyan');
      }
    }

    const isPlaying = this.state.screen === GameScreen.PLAYING;
    const isNight = clock.isNight;
    const input = isPlaying ? this.inputManager.getDrivingInput() : { throttle: 0 };

    car.syncWithPhysics(ctrl, {
      braking: isPlaying && ctrl.isBraking,
      nitro: isPlaying && ctrl.isNitroActive,
      isNight,
      headlightsOn: this.headlightsOn,
      leftSignal: isPlaying && (this.leftSignal || this.hazardOn),
      rightSignal: isPlaying && (this.rightSignal || this.hazardOn),
      blinkOn: this.blinkOn,
    });

    ctrl.getPosition(_carPos);
    ctrl.getForward(_carFwd);
    this.lighting.followTarget(_carPos);

    if (this.state.screen === GameScreen.MENU || this.state.screen === GameScreen.STATS) {
      this.city.update(dt, this.gameCamera.camera, null, null);
      this.progression.update(dt, null);
      this.followCamera.updateMenuShowcase(dt, _carPos);
      return;
    }

    if (this.state.screen === GameScreen.GARAGE) {
      this.city.environment.update(dt, this.gameCamera.camera);
      this.followCamera.updateGarageTurntable(dt, _carPos, this.garageYaw);
      return;
    }

    if (!isPlaying) return;

    // Gameplay simulation updates
    this.city.update(dt, this.gameCamera.camera, ctrl, this.collisionTracker);
    this.progression.update(dt, _carPos);
    this.followCamera.updateGameplay(dt, ctrl);

    // Transmission & audio
    const trans = this.carManager.transmission.update(
      ctrl.speedKmh,
      ctrl.forwardSpeedMs,
      input.throttle || 0,
      this.carManager.activeSpecs.maxSpeedKmh
    );
    if (trans.shifted && ctrl.speedKmh > 20) {
      this.audio.playGearShift();
    }
    this.audio.updateDriving({
      active: true,
      rpm: trans.rpm,
      throttle: input.throttle || 0,
      drifting: ctrl.isDrifting,
      nitro: ctrl.isNitroActive,
    });

    // Drift scoring -> awards Points + XP + Coins when banked!
    const prevTotalScore = this.scoring.totalScore;
    this.scoring.updateDrift(dt, ctrl.isDrifting, ctrl.speedKmh, ctrl.driftAngleDeg || 0);
    if (this.scoring.totalScore > prevTotalScore) {
      const gained = Math.round(this.scoring.totalScore - prevTotalScore);
      if (gained >= 25) {
        this.progression.addReward({
          xp: Math.round(gained * 0.25),
          points: gained,
          coins: Math.round(gained * 0.12),
        });
      }
    }

    // Drift smoke + skid marks
    this.smokeTimer += dt;
    const isSkidding = ctrl.isDrifting || (input.handbrake && ctrl.speedKmh > 18);
    if (isSkidding && this.smokeTimer > 0.04) {
      this.smokeTimer = 0;
      const rearL = car.wheelGroups[2];
      const rearR = car.wheelGroups[3];
      if (rearL && rearR) {
        rearL.getWorldPosition(_wheelL);
        rearR.getWorldPosition(_wheelR);
        this.city.environment.spawnSmoke(_wheelL.x, 0.05, _wheelL.z, 1.05);
        this.city.environment.spawnSmoke(_wheelR.x, 0.05, _wheelR.z, 1.05);
        const skidYaw = Math.atan2(_carFwd.x, _carFwd.z);
        this.city.environment.spawnSkidMark(_wheelL.x, _wheelL.z, skidYaw);
        this.city.environment.spawnSkidMark(_wheelR.x, _wheelR.z, skidYaw);
      }
    }

    // Track stats & periodic save (including dayTime)
    const stats = this.saveSystem.data.stats;
    stats.totalDistanceKm += (ctrl.speedMs * dt) / 1000;
    if (ctrl.speedKmh > stats.topSpeedKmh) stats.topSpeedKmh = ctrl.speedKmh;
    this.saveSystem.data.dayTime = clock.dayTime;
    this.saveTimer += dt;
    if (this.saveTimer >= 6) {
      this.saveTimer = 0;
      this.saveSystem.save();
    }

    // Blinker relay timer
    const signalActive = this.leftSignal || this.rightSignal || this.hazardOn;
    if (signalActive) {
      this.blinkTimer += dt;
      if (this.blinkTimer >= 0.44) {
        this.blinkTimer = 0;
        this.blinkOn = !this.blinkOn;
        this.audio.playIndicatorTick(this.blinkOn);
      }
    } else {
      this.blinkOn = false;
      this.blinkTimer = 0;
    }

    const zoneKey = getDistrictKey(_carPos.x, _carPos.z);
    const district = getDistrictAt(_carPos.x, _carPos.z, this.activeTown);
    this.state.district = district;
    const yaw = Math.atan2(_carFwd.x, _carFwd.z);

    // City driving rules enforcement
    const ruleState = this.rules.update(dt, {
      speedKmh: ctrl.speedKmh,
      district: zoneKey,
      mode: GameModeId.FREE_DRIVE,
      pos: _carPos,
      fwd: _carFwd,
      trafficPhase: this.city.environment.trafficPhase,
      isNight,
      headlightsOn: this.headlightsOn,
    });
    for (const ev of ruleState.events) {
      if (ev.fine > 0) {
        this.saveSystem.data.coins = Math.max(0, this.saveSystem.data.coins - ev.fine);
        this.saveSystem.save();
        this.audio.playRuleFine();
        navigator.vibrate?.([40, 30, 40]);
      } else if (ev.bonus > 0) {
        this.progression.addReward({ xp: 45, points: 60, coins: ev.bonus });
        this.audio.playCoin();
      }
      this.hud.showToast(ev.text, ev.tone || 'amber');
    }

    this.inputManager.updateCockpitVisuals({
      steer: input.steer || 0,
      throttle: input.throttle || 0,
      brake: input.brake || 0,
      handbrake: !!input.handbrake,
      nitro: !!ctrl.isNitroActive,
      nitroLevel: ctrl.nitro,
      headlightsOn: this.headlightsOn,
      leftSignal: this.leftSignal || this.hazardOn,
      rightSignal: this.rightSignal || this.hazardOn,
      hazardOn: this.hazardOn,
      blinkOn: this.blinkOn,
    });

    const d = this.saveSystem.data;
    const level = d.level || 1;
    const xpPct = Math.round(((d.xp || 0) / xpForLevel(level)) * 100);

    this.hud.update({
      speedKmh: ctrl.speedKmh,
      gear: trans.gear,
      rpm: trans.rpm,
      nitro: ctrl.nitro,
      townName: this.activeTown.name,
      district,
      speedLimit: ruleState.limit,
      isSpeeding: ruleState.isSpeeding,
      violations: ruleState.violations,
      rating: ruleState.rating,
      rulesEnabled: this.rules.enabled,
      level,
      xpPct,
      points: d.points || 0,
      coins: d.coins || 0,
      clockText: clock.clockText,
      phaseLabel: clock.phaseLabel,
      goalInfo: this.progression.getActiveGoalInfo(_carPos, _carFwd),
      pointMarkers: this.progression.getAvailablePoints(),
      headlightsOn: this.headlightsOn,
      handbrake: !!input.handbrake,
      leftSignal: this.leftSignal || this.hazardOn,
      rightSignal: this.rightSignal || this.hazardOn,
      blinkOn: this.blinkOn,
      driftScore: Math.round(this.scoring.activeDriftScore),
      driftCombo: Math.floor(this.scoring.combo),
      playerPos: _carPos,
      playerYaw: yaw,
      traffic: this.city.traffic.vehicles,
      boostPads: this.city.environment.boostPads,
      worldCoins: this.city.environment.coins,
    });

    if (this.mapUI.isOpen()) {
      this.renderMap();
    }
  }

  render() {
    if (!this.renderer || !this.gameScene || !this.gameCamera) return;
    this.renderer.render(this.gameScene.scene, this.gameCamera.camera);
  }

  handleResize() {
    this.renderer?.resize();
    this.gameCamera?.resize(this.canvasContainer);
  }

  dispose() {
    this.loop?.stop();
    window.removeEventListener('resize', this.handleResize);
    this.inputManager?.dispose();
    this.carManager?.dispose();
    this.progression?.dispose();
    this.city?.dispose();
    this.physicsWorld?.dispose();
    this.assetLoader?.dispose();
    this.gameScene?.dispose();
    this.renderer?.dispose();
    this.audio?.dispose();
    this.mainMenu?.dispose();
    this.garageUI?.dispose();
    this.townsUI?.dispose();
    this.mapUI?.dispose();
    this.hud?.dispose();
    this.pauseMenu?.dispose();
    this.settingsUI?.dispose();
    this.rulesModal?.dispose();
  }
}
