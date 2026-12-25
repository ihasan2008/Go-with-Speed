export const GameScreen = Object.freeze({
  LOADING: 'loading',
  MENU: 'menu',
  GARAGE: 'garage',
  SETTINGS: 'settings',
  STATS: 'stats',
  PLAYING: 'playing',
  PAUSED: 'paused',
});

export const GameModeId = Object.freeze({
  FREE_DRIVE: 'free_drive',
});

export class GameState {
  constructor(events) {
    this.events = events;
    this.screen = GameScreen.LOADING;
    this.previousScreen = GameScreen.MENU;
    this.mode = GameModeId.FREE_DRIVE;
    this.timeOfDay = 'day'; // 'day' | 'sunset' | 'night'
    this.district = 'Downtown';
    this.speedKmh = 0;
    this.rpm = 0;
    this.gear = 'N';
    this.nitro = 1;
    this.isDrifting = false;
    this.driftAngleDeg = 0;
  }

  setScreen(next) {
    if (this.screen === next) return;
    this.previousScreen = this.screen;
    this.screen = next;
    this.events.emit('screen:change', { screen: next, previous: this.previousScreen });
  }

  setMode(mode) {
    this.mode = mode;
    this.events.emit('mode:change', { mode });
  }

  setTimeOfDay(tod) {
    this.timeOfDay = tod;
    this.events.emit('time:change', { timeOfDay: tod });
  }
}
