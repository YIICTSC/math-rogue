import React from 'react';
import ReactDOM from 'react-dom/client';
import './src/styles.css';
import { registerWebServiceWorker } from './src/services/webAssetCacheService';
import { deferredScreen } from './src/utils/deferredScreen';
import { clearQuizLocation, invitationFromLocation } from './src/quiz-show/invite';
import { Capacitor } from '@capacitor/core';
import { DEBUG_FEATURES_ENABLED, DISTRIBUTION_PLATFORM, PAID_EDITION, OFFLINE_DISTRIBUTABLE } from './src/config/runtime';

import { insideEntryFromSearch } from './src/mini-games/inside-line/insideProfile';

const insideEntry = DISTRIBUTION_PLATFORM === 'web' && !PAID_EDITION && !OFFLINE_DISTRIBUTABLE
    && /^https?:$/.test(location.protocol) && !Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'web'
    && !(window as Window & { learningRogue?: { isElectron?: boolean } }).learningRogue?.isElectron
    ? insideEntryFromSearch(location.search) : undefined;
const quizInvite = invitationFromLocation();
const bellParams = new URLSearchParams(location.search);
const starlitBellPreview = DEBUG_FEATURES_ENABLED && DISTRIBUTION_PLATFORM === 'web' && !PAID_EDITION && !OFFLINE_DISTRIBUTABLE && !Capacitor.isNativePlatform() && /^https?:$/.test(location.protocol) && [...bellParams].length === 2 && bellParams.get('adminDebug') === '1' && bellParams.get('play') === 'starlit-bell';
function standaloneGame(): 'star-rescue' | 'arduboy' | null {
  if (!DEBUG_FEATURES_ENABLED || DISTRIBUTION_PLATFORM !== 'web' || PAID_EDITION || OFFLINE_DISTRIBUTABLE
      || !/^https?:$/.test(location.protocol) || location.hostname === 'math-rogue.vercel.app'
      || (window as Window & { learningRogue?: { isElectron?: boolean } }).learningRogue?.isElectron
      || Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'web') return null;
  // Accept only the dedicated link or the exact pair previously shared.
  // Invites, authentication, preview switches and ambiguous keys belong to the host.
  const q = new URLSearchParams(location.search);
  const count = [...q].length;
  if (count === 0 && /\/gakuro-pocket\.html$/.test(location.pathname)) return 'arduboy';
  if (count === 1 && q.get('play') === 'arduboy') return 'arduboy';
  if (count === 1 && q.get('play') === 'star-rescue') return 'star-rescue';
  if (count !== 2 || q.get('adminDebug') !== '1' || q.get('miniGame') !== 'star-rescue') return null;
  try { history.replaceState(history.state, '', location.pathname + '?play=star-rescue' + location.hash); }
  catch { /* It is still safe to stay inside the standalone root. */ }
  return 'star-rescue';
}
const standalone = standaloneGame();
if (standalone) {
  // Preserve the ordinary Learning Rogue metadata on native, store and
  // disabled builds. The same strict entry check controls the shortcut.
  const manifest = document.querySelector<HTMLLinkElement>('#shortcut-manifest');
  const favicon = document.querySelector<HTMLLinkElement>('#shortcut-favicon');
  const touchIcon = document.querySelector<HTMLLinkElement>('#shortcut-touch-icon');
  const appleTitle = document.querySelector<HTMLMetaElement>('#shortcut-apple-title');
  const asset = (relative:string) => new URL(relative, location.href).href;
  if (manifest) manifest.href = asset('manifest-' + standalone + '.webmanifest');
  if (favicon) favicon.href = asset('shortcut-icons/' + standalone + '-192.png');
  if (touchIcon) touchIcon.href = asset('shortcut-icons/' + standalone + '-180.png');
  if (appleTitle) appleTitle.content = standalone === 'arduboy' ? 'GAKURO POCKET' : document.title;
}

// Render a small, usable loading shell before fetching the game and question
// banks. The worker can start protecting downloads on the first visit, too.
const cacheReady = standalone || insideEntry || starlitBellPreview ? Promise.resolve() : registerWebServiceWorker().then(async registration => {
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
  if (starlitBellPreview) return import('./src/mini-games/starlit-bell/StarlitBell');
  if (insideEntry) {
    const {default: Standalone} = await import('./src/RescueOnly');
    return {default: () => <Standalone mode="inside-line" inviteCode={insideEntry.inviteCode}/>};
  }
  if (standalone) {
    const {default: Standalone} = await import('./src/RescueOnly');
    return {default: () => <Standalone mode={standalone}/>};
  }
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
