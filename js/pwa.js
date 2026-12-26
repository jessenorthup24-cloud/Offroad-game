// Installed-app layer: offline copy, updates, install button, back gesture. Everything here is optional; the game runs the same without it.
import { BUILD } from './version.js';
const $ = i => document.getElementById(i), can = 'serviceWorker' in navigator && isSecureContext && !!document.querySelector('link[rel=manifest]') && BUILD !== 'dev', sw = can ? navigator.serviceWorker : null;
const mq = q => matchMedia(`(display-mode: ${q})`).matches, wait = ms => new Promise(r => setTimeout(r, ms));
let app = null, reg = null, lastCheck = 0, applying = false;
export const pwa = {
  build: BUILD, supported: can, offline: false, update: false, progress: null, installed: navigator.standalone === true || mq('standalone') || mq('fullscreen') && !document.fullscreenElement,
  get canInstall() { return !!window.__install && !this.installed; },
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,

  // before the game loads: if a finished update is waiting, switch to it now, while nothing is running
  async settle(msg) {
    if (!can) return; try {
      reg = await Promise.race([sw.getRegistration(), wait(1500)]) || null; reg?.update().catch(() => { }); if (!reg?.waiting) return;   // look for a fix right away: a build that cannot finish loading must still be able to replace itself
      let n = 0; try { n = +(sessionStorage.getItem('deeprut.upd') || 0); sessionStorage.setItem('deeprut.upd', n + 1); } catch { } if (n > 1) return;    // never loop
      msg('Installing the update'); const swapped = new Promise(r => sw.addEventListener('controllerchange', () => r(true), { once: true })); reg.waiting.postMessage('apply'); if (await Promise.race([swapped, wait(6000)])) { location.reload(); await wait(20000); }
    } catch (e) { console.warn('update', e); }
  },
  // once the game is up: fetch the offline copy in the background, then look for updates now and then
  async start(a) {
    app = a; this._buttons(); if (!can) return; try { sessionStorage.removeItem('deeprut.upd'); } catch { }
    sw.addEventListener('message', e => { const m = e.data || {}; if (m.type === 'progress') { this.progress = m; this._redraw(); } if (m.type === 'offline-ready') { const first = !this.offline; this.offline = true; this.progress = null; if (first && !this._had) app.hud?.toast('Saved for offline play'); this._redraw(); } });
    this._had = !!sw.controller; sw.controller?.postMessage('heal');
    try { reg = await sw.register('./sw.js', { updateViaCache: 'none' }); lastCheck = Date.now(); if (reg.waiting && sw.controller) this._found(); const watch = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) this._found(); }); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing)); navigator.storage?.persist?.().catch(() => { }); } catch (e) { console.warn('offline copy', e); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.check(); });
  },
  check(force) { if (!reg || !force && Date.now() - lastCheck < 6e5) return Promise.resolve(); lastCheck = Date.now(); return reg.update().catch(() => { }); },
  _found() { if (this.update) return; this.update = true; const b = $('upd'); if (b) b.hidden = false; if (app?.hud && !app.paused) app.hud.toast('Update ready. It loads next time you open the game'); this._redraw(); },
  async apply() { if (applying) return; applying = true; app?.game?.save(); const w = reg?.waiting; if (!w) return location.reload(); sw.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('apply'); setTimeout(() => location.reload(), 5000); },
  async install() { const e = window.__install; if (!e) return; window.__install = null; e.prompt(); try { const r = await e.userChoice; if (r?.outcome === 'accepted') this.installed = true; } catch { } this._buttons(); this._redraw(); },
  _buttons() { const i = $('ins'), u = $('upd'); if (i) { i.hidden = !this.canInstall; i.onclick = () => this.install(); } if (u) u.onclick = () => this.apply(); },
  _redraw() { if (app?.menu?.isOpen && app.menu.tab === 'set') { const y = $('body').scrollTop; app.menu.draw(); $('body').scrollTop = y; } },

  // Android's back gesture opens the pause menu first; a second back leaves the game
  guard(a) { if (!this.installed || a._guard) return; a._guard = true; let armed = false; const arm = () => { if (!armed) try { history.pushState({ g: 1 }, ''); armed = true; } catch { } }, pause = a.pause.bind(a);
    arm(); a.pause = (b = !a.paused, t) => { pause(b, t); if (!a.paused) arm(); }; addEventListener('popstate', () => { armed = false; if (a.paused) a.game.save(); else pause(true); }); },

  section(h) { // block on the Settings page
    const out = [h('h3', { style: 'margin-top:18px' }, 'App')], s = !can ? 'Offline play is not available here.' : this.progress ? `Saving for offline play, ${this.progress.done} of ${this.progress.total} files.` : this.offline ? 'Saved on this device. Plays without a connection.' : 'The offline copy downloads while you play.';
    out.push(h('p', {}, `${this.installed ? 'Installed. ' : ''}${s}${can ? ` Version ${BUILD}.` : ''}`)); const row = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
    if (this.canInstall) row.append(h('button', { class: 'bt p', onclick: () => this.install() }, 'Install app')); else if (can && !this.installed) out.push(h('p', {}, this.ios ? 'To install: tap Share, then Add to Home Screen.' : 'To install: open the browser menu and choose Install app or Add to Home screen. If neither is there, this browser cannot install it, but offline play still works.'));
    if (this.update) row.append(h('button', { class: 'bt p', onclick: () => this.apply() }, 'Restart to update')); else if (can) row.append(h('button', { class: 'bt', onclick: async e => { const b = e.target; b.textContent = 'Checking'; await this.check(true); await wait(1500); if (!this.update && b.isConnected) b.textContent = reg?.installing ? 'Downloading the update' : 'Up to date'; } }, 'Check for updates'));
    if (row.childNodes.length) out.push(row); return out;
  },
};
addEventListener('can-install', () => { pwa._buttons(); pwa._redraw(); }); addEventListener('appinstalled', () => { pwa.installed = true; window.__install = null; pwa._buttons(); pwa._redraw(); });
