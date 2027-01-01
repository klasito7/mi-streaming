/* Radiovs: lo mínimo de FUNVS que la radio necesita para andar sola. */
const $ = id => document.getElementById(id);
// 'rv:' adelante: comparte dirección con FUNVS y así no se pisan los datos
const S = {
  get(k, d) { try { const v = localStorage.getItem('rv:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rv:' + k, JSON.stringify(v)); } catch {} }
};
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function ago(d) { const h = Math.round((Date.now() - new Date(d)) / 36e5); return h < 1 ? 'recién' : h < 24 ? 'hace ' + h + ' h' : h < 48 ? 'ayer' : 'hace ' + Math.round(h / 24) + ' días'; }
const REPO = { data:'https://raw.githubusercontent.com/klasito7/mi-streaming/datos/' };
const db = { radios:[], radiosAR:0, radEdit:{}, ...S.get('db', {}) };
const save = () => S.set('db', db);
// la primera vez trae tus radios de FUNVS, si las usaste en este mismo navegador (solo lee, no toca nada)
if (!S.get('db', null)) { try { const f = JSON.parse(localStorage.getItem('hub2')); if (Array.isArray(f?.radios) && f.radios.length) { db.radios = f.radios; db.radiosAR = f.radiosAR || 0; db.radEdit = f.radEdit || {}; } } catch {} save(); }
const onChange = () => {};
function toast(html, { cls = '', ms = 5000 } = {}) {
  if (!window.Puente) return;   // mientras arranca, sin carteles
  const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = html; d.onclick = () => d.remove();
  const t = $('toasts'); t.appendChild(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), ms);
}
const libs = {};
function loadScript(src) {
  if (/hls\.min\.js/.test(src)) src = 'js/hls.min.js';   // viene adentro de la app
  return libs[src] = libs[src] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete libs[src]; no(new Error('No cargó ' + src)); }; document.head.appendChild(s); });
}
const need = () => Promise.reject(new Error('no está en Radiovs'));
// partes de FUNVS que acá no existen
const Lite = { tv:false }, Device = { mode:'celu' }, Nav = { current:'radios' }, Player = { slots:[] };
const TV = { open() {}, refresh() {} }, InfoBar = { forRadio() {} }, Momentos = { capture() {} }, Avisos = { has:() => false, toggle() {} };
const AudioMgr = { s:{}, register(k, o) { this.s[k] = o; }, sink(k) { return this.s[k]; }, focus(k) { this.s[k]?.unmute(); }, get active() { return 'radio'; } };
/* 🌙 Apagado automático (la tecla SLEEP): el último minuto baja de a poco */
const Reloj = (() => {
  let at = 0, total = 0, base = null;
  const vol = () => AudioMgr.sink('radio');
  const vuelve = () => { if (base != null) vol().setVol(base); base = null; };
  function sleepIn(min) {
    vuelve(); at = min ? Date.now() + min * 60e3 : 0; total = min || 0; Radio.sleepChanged();
    toast(min ? `🌙 Se apaga en ${min} minutos` : '🌙 Apagado automático cancelado', { ms:2500 }); Pocket.zz();
  }
  setInterval(() => {
    if (!at) return; const left = at - Date.now();
    if (left <= 0) { at = total = 0; Radio.stop(); vuelve(); const a = Radio.audio; if (a._am) AM.sleepRamp(a, 0); Pocket.sync(); }
    else if (left < 60e3) { if (base == null) base = vol().getVol(); vol().setVol(Math.max(0, base * left / 60e3)); }
    Pocket.zz();
  }, 1000);
  return { sleepIn, get sleepAt() { return at; }, get sleepTotal() { return total; }, get sleepLeft() { return at ? Math.max(1, Math.ceil((at - Date.now()) / 60e3)) : 0; } };
})();
