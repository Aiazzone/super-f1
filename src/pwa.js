'use strict';
// ================= app installation (PWA) =================
// Works only when the game is served over http(s) (a web site, or the LAN server on
// localhost): browsers do not run service workers for pages opened from a file.
const PWA = { prompt: null, can: false };
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.isSecureContext) {
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker', e)); });
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.prompt = e; PWA.can = true; if (typeof refreshInstall === 'function') refreshInstall(); });
addEventListener('appinstalled', () => { PWA.prompt = null; PWA.can = false; if (typeof refreshInstall === 'function') refreshInstall(); });
function isStandalone() { return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true; }
// the "Installa app" button: always where installing is possible, not only when the browser has
// already offered it (Chrome sends that offer a moment after loading, never after you refused it
// recently or once the app is installed, and other browsers never send it)
function canInstall() { return !isStandalone() && (PWA.can || isIOS() || (window.isSecureContext && /^https?:$/.test(location.protocol))); }
function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
async function installApp() {
  if (PWA.prompt) { PWA.prompt.prompt(); try { await PWA.prompt.userChoice; } catch (e) { } PWA.prompt = null; PWA.can = false; return; }
  toast(isIOS() ? 'Safari: tocca Condividi, poi "Aggiungi alla schermata Home"' : 'Menu del browser → "Installa app" o "Aggiungi a schermata Home"');
}
