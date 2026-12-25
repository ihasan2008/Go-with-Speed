import { Game } from './core/Game.js';

// Register Service Worker for offline PWA support
function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    });
  }
}

// Offline status toast
function setupOfflineIndicator() {
  const toast = document.createElement('div');
  toast.className = 'offline-toast hidden';
  toast.textContent = 'Offline Mode — Playing with cached assets';
  document.body.appendChild(toast);

  const update = () => {
    toast.classList.toggle('hidden', navigator.onLine);
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

registerServiceWorker();
setupOfflineIndicator();

const game = new Game();
game.init().catch((err) => {
  console.error('Failed to initialize GO WITH SPEED:', err);
  const st = document.getElementById('loading-status');
  if (st) st.textContent = 'Unable to start WebGL engine. Please reload.';
});

window.addEventListener('beforeunload', () => {
  game.saveSystem?.save();
  game.dispose();
});
