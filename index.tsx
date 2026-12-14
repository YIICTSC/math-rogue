import React from 'react';
import ReactDOM from 'react-dom/client';
import './src/styles.css';
import { registerWebServiceWorker } from './src/services/webAssetCacheService';
import { deferredScreen } from './src/utils/deferredScreen';
import { clearQuizLocation, invitationFromLocation } from './src/quiz-show/invite';
import { Capacitor } from '@capacitor/core';
import { DEBUG_FEATURES_ENABLED, DISTRIBUTION_PLATFORM, PAID_EDITION, OFFLINE_DISTRIBUTABLE } from './src/config/runtime';

const quizInvite = invitationFromLocation();
function rescueOnly() {
  if (!DEBUG_FEATURES_ENABLED || DISTRIBUTION_PLATFORM !== 'web' || PAID_EDITION || OFFLINE_DISTRIBUTABLE
      || !/^https?:$/.test(location.protocol) || location.hostname === 'math-rogue.vercel.app'
      || (window as Window & { learningRogue?: { isElectron?: boolean } }).learningRogue?.isElectron
      || Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'web') return false;
  // Accept only the dedicated link or the exact pair previously shared.
  // Invites, authentication, preview switches and ambiguous keys belong to the host.
  const q = new URLSearchParams(location.search);
  const count = [...q].length;
  if (count === 1 && q.get('play') === 'star-rescue') return true;
  if (count !== 2 || q.get('adminDebug') !== '1' || q.get('miniGame') !== 'star-rescue') return false;
  try { history.replaceState(history.state, '', location.pathname + '?play=star-rescue' + location.hash); }
  catch { /* It is still safe to stay inside the standalone root. */ }
  return true;
}
const standalone = rescueOnly();

// Render a small, usable loading shell before fetching the game and question
// banks. The worker can start protecting downloads on the first visit, too.
const cacheReady = standalone ? Promise.resolve() : registerWebServiceWorker().then(async registration => {
  if (!registration) return;
  if (!navigator.serviceWorker.controller || registration.installing || registration.waiting) await new Promise<void>(resolve => {
    navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
  });
  navigator.serviceWorker.controller?.postMessage({ type: 'WARM_SHELL' });
}).catch(() => undefined);
const App = deferredScreen(async () => {
  let timer: ReturnType<typeof setTimeout>;
  try {
    // Allow the worker to retry the first game download, but never require
    // offline storage or an installed worker in order to start the game.
    await Promise.race([cacheReady, new Promise(resolve => { timer = setTimeout(resolve, 1800); })]);
  } finally { clearTimeout(timer!); }
  window.dispatchEvent(new Event('learning-rogue-module-ready'));
  if (standalone) return import('./src/RescueOnly');
  if (quizInvite) {
    const {default: QuizShow} = await import('./src/quiz-show/QuizShow');
    return {default: () => <QuizShow direct onBack={() => { clearQuizLocation(); location.reload(); }} />};
  }
  return import('./src/App');
}, { startup: true });

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const appPlatform = String(import.meta.env.VITE_APP_PLATFORM || '').toLowerCase();
if (appPlatform === 'ios' || appPlatform === 'steam') {
  document.documentElement.classList.add(`app-platform-${appPlatform}`);
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
