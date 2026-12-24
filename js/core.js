/* =========================================================
   Núcleo: datos guardados, sincronización, utilidades, avisos
   ========================================================= */
const HOST = location.hostname || 'localhost';
const $ = id => document.getElementById(id);
const S = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
// 📋 imágenes copiadas: del evento "pegar" (Ctrl+V) o leyendo el portapapeles (botón Pegar, sirve en el celu)
// bajar un archivo: en la app del celu va a Descargas/FUNVS (la app no baja blobs); en el navegador, descarga normal
async function saveFile(blob, name) {
  const N = window.FUNVSNative;
  if (N && N.save) { const b64 = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.readAsDataURL(blob); });
    const where = N.save(b64, name, blob.type || 'application/octet-stream'); if (where) { toast(`<b>💾 Guardado</b><small>${esc(where)}</small>`, { ms:5000 }); return true; } toast('<b>No pude guardar el archivo</b>', { cls:'info' }); return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
function pastedImages(e) { return [...(e.clipboardData?.items || [])].filter(i => i.kind === 'file' && i.type.startsWith('image/')).map(i => i.getAsFile()).filter(Boolean); }
async function clipImages() {
  if (!navigator.clipboard?.read) throw new Error('Este navegador no deja leer el portapapeles: usá Ctrl+V o mantené apretado y Pegar');
  const out = [];
  for (const it of await navigator.clipboard.read()) { const ty = it.types.find(t => t.startsWith('image/')); if (ty) { const b = await it.getType(ty); out.push(new File([b], 'pegada.' + ty.split('/')[1], { type:ty })); } }
  if (!out.length) throw new Error('No hay ninguna imagen copiada');
  return out;
}
function uid() { return Math.random().toString(36).slice(2, 10); }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const fmtH = d => new Date(d).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
function ago(d) {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'recién';
  if (m < 60) return 'hace ' + m + ' min';
  const h = Math.round(m / 60);
  if (h < 24) return 'hace ' + h + ' h';
  const dd = Math.round(h / 24);
  return dd === 1 ? 'ayer' : 'hace ' + dd + ' días';
}

// Dirección de los datos que junta GitHub (noticias): https://raw.githubusercontent.com/<usuario>/<repo>/datos/
const REPO = (() => {
  const owner = HOST.endsWith('.github.io') ? HOST.split('.')[0] : 'klasito7';
  const repo = HOST.endsWith('.github.io') ? (location.pathname.split('/')[1] || 'mi-streaming') : 'mi-streaming';
  return { owner, repo, data:`https://raw.githubusercontent.com/${owner}/${repo}/datos/` };
})();

/* ---------- Datos ---------- */
const DEVICE = S.get('deviceId', null) || (() => { const d = 'd' + Math.random().toString(36).slice(2, 8); S.set('deviceId', d); return d; })();
const SYNC_KEYS = ['cats', 'chans', 'key', 'refresh', 'radios', 'radiosAR', 'futbol', 'news', 'velez', 'programs', 'motor', 'music', 'prode', 'moments', 'programones', 'stats', 'rap', 'oauth', 'boxeo', 'series', 'juegos', 'diario', 'tg', 'servicios', 'nav', 'peliculas', 'truecrime', 'retro', 'radEdit', 'radPedido', 'secUse', 'secUseSince', 'resume', 'recs', 'remote', 'flashSeen', 'radGeo', 'geo', 'estGeo', 'resWidgets', 'grillaIcal', 't420m', 'humor', 'ytq', 'ytShare', 'plan', 'tandas', 'vacaFotos', 'grafStyle', 'paseos', 'vaca', 'fechas', 'figusGist', 'vistos', 'notifs', 'nichos', 'frago', 'skin', 'nichosSeed', 'gta6Chans', 'barrio', 'espiral', 'torrevs', 'agenda', 'gustos', 'alminuto', 'cuentas', 'icsGist', 'fijvs', 'cv', 'grilla', 'casos'];
// 🔔 qué avisos querés ver (se elige en Ajustes → Notificaciones)
const NOTIFS = { fulbito:['⚽', 'Goles y resultados de los partidos que elegiste', true], avisos:['🔔', 'Programas, radios y cosas que marcaste con la campanita', true], viaje:['🚆', 'Avisos del viaje (tren y colectivo)', true], efem:['💙', 'Efemérides de Vélez (a las 13)', true], porteno:['🎻', 'Modo porteño: datos de Buenos Aires', true], figus:['🦴', 'Colección: cuando Vaca vuelve del reparto', true], pais:['🌎', 'Último país en pie: qué país quedó afuera (9 y 21 h)', true], mg:['📍', 'MG News (las noticias de Monte Grande igual quedan en su sección)', false] };
const notifOn = k => !k || !NOTIFS[k] ? true : ((db.notifs || {})[k] ?? NOTIFS[k][2]);
const DEFAULTS = () => ({
  cats:['Fútbol', 'Streamers'], chans:[], key:'', refresh:5,
  radios:[], radiosAR:0, radEdit:{}, radPedido:0, radGeo:{}, geo:{}, estGeo:{},
  futbol:{ leagues:['arg.1', 'arg.copa', 'conmebol.libertadores', 'conmebol.sudamericana'],
           teams:['Vélez Sarsfield'], scope:'teams', sound:false, notif:false },
  news:{ topics:[], sources:[], setup:false },
  velez:{ streamCat:'' },
  programs:[],
  motor:{ drivers:['Canapino', 'Colapinto', 'Jorge Martín'], practice:false },
  music:{ items:[] },
  prode:{ preds:{}, res:{} },
  moments:[],
  programones:[],   // 🏆 el orden es el ranking
  stats:{},
  rap:{ sources:[], alias:{}, fixes:{} },
  oauth:{ clientId:'' },
  boxeo:{ fav:[] },
  series:{ title:'Series', icon:'📼', groups:['Series'], chans:[] },
  juegos:{ rec:{}, wiki:{} },
  diario:{ log:{}, gens:[], repro:{} },
  servicios:['dgo', 'disney', 'prime']
});
let db = S.get('hub2', null);
if (!db) {
  db = DEFAULTS();
  S.get('favs', []).forEach(f => db.chans.push({ uid:uid(), platform:f.platform, ref:f.platform === 'youtube' ? { video:f.id } : { name:f.id }, name:f.name || f.id, cat:f.cat || '' }));
  db.chans.forEach(c => { if (c.cat && !db.cats.includes(c.cat)) db.cats.push(c.cat); });
}
(function fill() {
  const D = DEFAULTS();
  SYNC_KEYS.forEach(k => { if (db[k] === undefined) db[k] = D[k]; });
  ['futbol', 'news', 'velez', 'motor', 'music', 'prode'].forEach(k => Object.keys(D[k]).forEach(x => { if (db[k][x] === undefined) db[k][x] = D[k][x]; }));
  if (!db.sync) db.sync = { token:'', gistId:null };
})();

const changeHooks = [];             // funciones que redibujan cuando cambian los datos
const onChange = f => changeHooks.push(f);
const fireChange = () => changeHooks.forEach(f => { try { f(); } catch (e) { console.error(e); } });
const saveLocal = () => S.set('hub2', db);
// Guardar un cambio hecho por vos: lo marca como nuevo y lo sube a la nube
const save = () => { db.updatedAt = Date.now(); saveLocal(); schedulePush(); };

/* ---------- Sincronización entre dispositivos (Gist privado de GitHub) ---------- */
const SYNC_FILE = 'mi-streaming.json';
let pushTimer = null, syncInfo = { ok:null, at:null, err:'' };
async function gh(path, opts = {}) {
  const r = await fetch('https://api.github.com' + path, { signal:AbortSignal.timeout(25000), ...opts, headers:{
    Authorization:'Bearer ' + db.sync.token, Accept:'application/vnd.github+json',
    ...(opts.body ? { 'Content-Type':'application/json' } : {}) } });
  if (!r.ok) {
    const e = new Error(r.status === 401 ? 'El token de GitHub no es válido o venció.'
      : r.status === 403 || (r.status === 404 && path === '/gists') ? 'El token no tiene permiso de "gist".'
      : 'GitHub respondió con error ' + r.status + '.');
    e.status = r.status; throw e;
  }
  return r.json();
}
const payload = () => { const o = { v:2, updatedAt:db.updatedAt || 0 }; SYNC_KEYS.forEach(k => o[k] = db[k]); return JSON.stringify(o, null, 1); };
function sameCh(a, b) {
  if (a.platform !== b.platform) return false;
  const A = a.ref, B = b.ref;
  return !!((A.name && A.name === B.name) || (A.video && A.video === B.video) || (A.channelId && A.channelId === B.channelId)
    || (A.handle && B.handle && A.handle.toLowerCase() === B.handle.toLowerCase()));
}
// Suma lo de otro lado a lo tuyo sin borrar nada (al conectar por primera vez y al importar)
function mergeInto(r) {
  let n = 0;
  (r.cats || []).forEach(k => { if (!db.cats.includes(k)) db.cats.push(k); });
  (r.chans || []).forEach(c => {
    if (!c || !c.platform || !c.ref) return;
    if (!db.chans.some(x => sameCh(x, c))) { db.chans.push({ ...c, uid:c.uid || uid() }); n++; }
  });
  (r.radios || []).forEach(x => { if (x && x.url && !db.radios.some(y => y.url === x.url)) { db.radios.push(x); n++; } });
  if (r.futbol) {
    (r.futbol.leagues || []).forEach(l => { if (!db.futbol.leagues.includes(l)) db.futbol.leagues.push(l); });
    (r.futbol.teams || []).forEach(t => { if (!db.futbol.teams.some(x => norm(x) === norm(t))) db.futbol.teams.push(t); });
  }
  if (r.news && r.news.setup && !db.news.setup) db.news = r.news;
  if (r.velez && r.velez.streamCat && !db.velez.streamCat) db.velez = r.velez;
  ((r.music && r.music.items) || []).forEach(x => { if (x && x.ref && !db.music.items.some(y => y.ref === x.ref)) { db.music.items.push(x); n++; } });
  (r.programs || []).forEach(x => { if (x && x.name && !db.programs.some(y => y.id === x.id || norm(y.name) === norm(x.name))) { db.programs.push(x); n++; } });
  if (r.prode) { Object.assign(db.prode.res, r.prode.res || {}); Object.entries(r.prode.preds || {}).forEach(([k, v]) => { if (!db.prode.preds[k]) db.prode.preds[k] = v; }); }
  if (r.rap) { (r.rap.sources || []).forEach(x => { if (!db.rap.sources.some(y => y.id === x.id)) db.rap.sources.push(x); }); Object.assign(db.rap.alias, r.rap.alias || {}); Object.assign(db.rap.fixes, r.rap.fixes || {}); }
  (r.moments || []).forEach(x => { if (x && x.id && !db.moments.some(y => y.id === x.id)) { db.moments.push(x); n++; } });
  (r.programones || []).forEach(x => { if (x && x.id && !db.programones.some(y => y.id === x.id)) { db.programones.push(x); n++; } });
  Object.entries(r.stats || {}).forEach(([d, v]) => { if (d !== DEVICE) db.stats[d] = v; });
  if (r.series) { (r.series.chans || []).forEach(x => { if (!db.series.chans.some(y => y.id === x.id)) db.series.chans.push(x); }); (r.series.groups || []).forEach(g => { if (!db.series.groups.includes(g)) db.series.groups.push(g); }); }
  if (r.fijvs) db.fijvs = Fij.merge(db.fijvs, r.fijvs);
  if (r.boxeo) (r.boxeo.fav || []).forEach(f => { if (!db.boxeo.fav.some(x => norm(x) === norm(f))) db.boxeo.fav.push(f); });
  if (r.oauth && r.oauth.clientId && !db.oauth.clientId) db.oauth = r.oauth;
  if (r.key && !db.key) db.key = r.key;
  return n;
}
/* 🔀 Mezcla de 3 vías por sección: cada aparato recuerda cómo estaba cada sección la última vez que sincronizó (la "base").
   Si solo cambió de un lado, gana ese lado; si cambiaron los dos (ej. agregaste canales en la compu mientras la tele guardaba
   otra cosa), se juntan: listas por id/canal sin duplicar, y en lo demás gana lo de este aparato.
   Antes ganaba el último que guardaba TODO, y la tele podía borrar lo que agregaste en la compu. */
const hJ = v => { const t = JSON.stringify(v ?? null); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + t.length; };
const syncBase = () => S.get('syncBase', {});
const setBase = () => { const b = {}; SYNC_KEYS.forEach(k => b[k] = hJ(db[k])); S.set('syncBase', b); };
const idOf = x => x && typeof x === 'object' ? (x.uid || x.id || x.url || (x.ref && (x.ref.channelId || x.ref.handle || x.ref.name || x.ref.video || x.ref)) || null) : x;
function combine(k, a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    const out = [...a];
    for (const x of b) {
      const ix = idOf(x);
      const dup = k === 'chans' ? out.some(y => y && x && x.platform && y.platform && sameCh(y, x)) : ix != null && typeof ix !== 'object' ? out.some(y => idOf(y) === ix) : out.some(y => JSON.stringify(y) === JSON.stringify(x));
      if (!dup) out.push(x);
    }
    return out;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const out = { ...b, ...a };
    for (const kk of Object.keys(b)) if (kk in a) out[kk] = combine(k, a[kk], b[kk]);
    return out;
  }
  return a === undefined ? b : a;
}
// mezcla lo remoto (r) en db; devuelve true si db cambió
function merge3(r) {
  const base = syncBase(), D = DEFAULTS(); let ch = false;
  for (const k of SYNC_KEYS) {
    if (r[k] === undefined) continue;
    const hl = hJ(db[k]), hr = hJ(r[k]); if (hl === hr) continue;
    const lc = base[k] !== hl, rc = base[k] !== hr;
    if (k === 'fijvs') { db.fijvs = Fij.merge(db.fijvs, r.fijvs); ch = true; continue; }   // 🎯 pick por pick: gana la edición más nueva
    if (k === 'stats') { const mine = db.stats?.[DEVICE]; db.stats = { ...(r.stats || {}), ...(mine ? { [DEVICE]:mine } : {}) }; ch = true; continue; }
    if (rc && !lc) { db[k] = r[k]; ch = true; }
    else if (rc && lc) { db[k] = combine(k, db[k] ?? D[k], r[k]); ch = true; }
  }
  return ch;
}
let syncBusy = null;
async function findGist() {
  for (let p = 1; p <= 5; p++) {
    const list = await gh(`/gists?per_page=100&page=${p}`);
    const g = list.find(g => g.files && g.files[SYNC_FILE]);
    if (g) return { id:g.id, created:false };
    if (list.length < 100) break;
  }
  if (!db.updatedAt) db.updatedAt = Date.now();
  const g = await gh('/gists', { method:'POST', body:JSON.stringify({
    description:'Mi Centro de Streaming – sincronización (no borrar)', public:false,
    files:{ [SYNC_FILE]:{ content:payload() } } }) });
  return { id:g.id, created:true };
}
async function pull(firstTime = false) {
  if (!db.sync.token) return;
  try {
    if (!db.sync.gistId) {
      const f = await findGist();
      db.sync.gistId = f.id; saveLocal();
      if (f.created) { syncDone(); return; }
      firstTime = true;
    }
    let g;
    try { g = await gh('/gists/' + db.sync.gistId); }
    catch (e) { if (e.status === 404) { db.sync.gistId = null; saveLocal(); return pull(true); } throw e; }
    if (g.owner && g.owner.login && db.sync.owner !== g.owner.login) { db.sync.owner = g.owner.login; saveLocal(); }
    const f = g.files[SYNC_FILE];
    if (!f) { await push(); return; }
    // 🔒 el calendario (.ics) ya no va en este Gist: quien tenía el link del calendario podía leer tus datos de al lado. Va en uno aparte.
    if (g.files[ICS_FILE] && !db.sync.icsInMain) { db.sync.icsInMain = true; saveLocal(); schedulePush(); }
    if (!db.icsGist && db.programs && db.programs.length) schedulePush();
    const r = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
    if (firstTime) {
      mergeInto(r); if (r.refresh) db.refresh = r.refresh;
      db.updatedAt = Date.now(); saveLocal(); await push(r); fireChange();
    } else {
      const changed = merge3(r);
      // si acá hay algo que allá no está (o se juntaron cambios de los dos lados), lo subo; si no, quedo igual que allá
      const differ = SYNC_KEYS.some(k => r[k] !== undefined && hJ(db[k]) !== hJ(r[k]));
      if (differ) { db.updatedAt = Math.max(Date.now(), (r.updatedAt || 0) + 1); saveLocal(); await push(r); }
      else { db.updatedAt = r.updatedAt || db.updatedAt; saveLocal(); setBase(); }
      if (changed) fireChange();
    }
    syncDone();
  } catch (e) { syncFail(e); }
}
// 🗓️ Tus programas como calendario (.ics) dentro del mismo Gist privado: Google Calendar lo lee y se actualiza solo
const ICS_FILE = 'funvs-programas.ics';
function programsIcs() {
  const pad = n => String(n).padStart(2, '0'), BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const tx = t => String(t || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FUNVS//Programas//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:FUNVS · Mis programas', 'X-WR-TIMEZONE:America/Argentina/Buenos_Aires', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'BEGIN:VTIMEZONE', 'TZID:America/Argentina/Buenos_Aires', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  for (const p of db.programs || []) {
    if (!p || !p.time || !(p.days || []).length) continue;
    const [h, m] = p.time.split(':').map(Number), d0 = Math.min(...p.days), dur = +p.dur || 60;
    const end = h * 60 + m + dur, c = (db.chans || []).find(x => x.uid === p.chan);
    // semana de referencia: domingo 4/1/2026 + día
    const dt = (mm, extra) => { const dd = new Date(Date.UTC(2026, 0, 4 + d0 + extra)); return `${dd.getUTCFullYear()}${pad(dd.getUTCMonth() + 1)}${pad(dd.getUTCDate())}T${pad(Math.floor(mm / 60) % 24)}${pad(mm % 60)}00`; };
    L.push('BEGIN:VEVENT', `UID:${p.id}@funvs`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=America/Argentina/Buenos_Aires:${dt(h * 60 + m, 0)}`, `DTEND;TZID=America/Argentina/Buenos_Aires:${dt(end, Math.floor(end / 1440))}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${[...p.days].sort().map(d => BY[d]).join(',')}`,
      `SUMMARY:${tx('📺 ' + p.name)}`, `DESCRIPTION:${tx([c ? 'Canal: ' + c.name : '', p.notes || '', ...(p.links || []), 'Ver en FUNVS: https://klasito7.github.io/mi-streaming/'].filter(Boolean).join('\n'))}`,
      'URL:https://klasito7.github.io/mi-streaming/',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tx(p.name)}`, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}
// link fijo al .ics (sin número de versión, así siempre trae el último)
const icsUrl = () => db.icsGist && db.icsGist.id && db.icsGist.owner ? `https://gist.githubusercontent.com/${db.icsGist.owner}/${db.icsGist.id}/raw/${ICS_FILE}` : '';
// 📅 el calendario en su propio Gist (solo el .ics, nada más)
async function pushIcs() {
  if (!(db.programs || []).length) return;
  const ics = programsIcs(), h = hJ(ics.replace(/DTSTAMP:\S+/g, ''));
  if (db.icsGist?.id && S.get('icsHash', '') === h) return;
  if (!db.icsGist?.id) {
    const g = await gh('/gists', { method:'POST', body:JSON.stringify({ description:'FUNVS · calendario de programas (solo el .ics)', public:false, files:{ [ICS_FILE]:{ content:ics } } }) });
    db.icsGist = { id:g.id, owner:g.owner?.login || db.sync.owner }; db.updatedAt = Date.now(); saveLocal();
  } else await gh('/gists/' + db.icsGist.id, { method:'PATCH', body:JSON.stringify({ files:{ [ICS_FILE]:{ content:ics } } }) });
  S.set('icsHash', h);
}
async function push(fresh) {
  if (!db.sync.token) return;
  clearTimeout(pushTimer); pushTimer = null;
  try {
    if (!db.sync.gistId) { await pull(); return; }
    // 🔀 antes de subir, miro qué hay allá: si otro aparato guardó algo mientras tanto, lo junto con lo mío (no lo piso)
    if (!fresh) try {
      const g0 = await gh('/gists/' + db.sync.gistId), f0 = g0.files?.[SYNC_FILE];
      if (f0) { const r0 = JSON.parse(f0.truncated ? await (await fetch(f0.raw_url)).text() : f0.content); if (merge3(r0)) { saveLocal(); fireChange(); } }
    } catch (e) { if (e.status === 401 || e.status === 403) throw e; }
    try { await pushIcs(); } catch (e) { console.warn('ics', e); }
    const files = { [SYNC_FILE]:{ content:payload() } };
    if (db.sync.icsInMain) files[ICS_FILE] = null;   // lo saco del Gist de datos (una sola vez)
    const g = await gh('/gists/' + db.sync.gistId, { method:'PATCH', body:JSON.stringify({ files }) });
    if (db.sync.icsInMain) { db.sync.icsInMain = false; saveLocal(); if ((db.programs || []).length) toast('<b>📅 Cambió el link del calendario de tus programas</b><small>Por seguridad ahora vive aparte. En Calendario tocá 📅 para agregarlo de nuevo a Google Calendar (y borrá el viejo).</small>', { cls:'info', ms:15000, force:true }); }
    setBase();
    if (g && g.owner && g.owner.login && db.sync.owner !== g.owner.login) { db.sync.owner = g.owner.login; saveLocal(); }
    syncDone();
  } catch (e) { syncFail(e); }
}
// ☁ Sincronizar ya: trae lo de los otros aparatos y sube lo de este (tocando "☁ Sincronizado" arriba o en Ajustes)
async function syncNow(msg) {
  if (!db.sync.token) { if (msg) toast('Para sincronizar falta el token de GitHub (⚙ Ajustes → Datos)', { cls:'info' }); return; }
  if (syncBusy) return syncBusy;
  const n0 = (db.chans || []).length;
  syncInfo = { ok:null }; showSync();
  syncBusy = (async () => { await pull(); if (pushTimer) await push(); })().finally(() => { syncBusy = null; });
  await syncBusy;
  if (msg) { const d = (db.chans || []).length - n0; toast(syncInfo.ok ? `<b>☁ Sincronizado</b><small>${d > 0 ? `Llegaron ${d} canal${d === 1 ? '' : 'es'} nuevo${d === 1 ? '' : 's'}` : 'Todo al día en este aparato'}</small>` : `<b>☁ No se pudo sincronizar</b><small>${esc(syncInfo.err || '')}</small>`, { cls:'info', ms:4000 }); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && db.sync?.token && Date.now() - (syncInfo.at || 0) > 60e3) syncNow(); });
setInterval(() => { if (!document.hidden && db.sync?.token && !pushTimer) syncNow(); }, 3 * 60e3);
// 🛟 recuperar canales que se perdieron: revisa las versiones viejas del archivo de sincronización y suma los que falten
async function recoverChans() {
  if (!db.sync.token || !db.sync.gistId) return toast('Falta conectar la sincronización', { cls:'info' });
  toast('<b>🛟 Buscando canales en versiones anteriores…</b>', { cls:'info', ms:3000 });
  try {
    const hist = (await gh('/gists/' + db.sync.gistId)).history || [];
    let n = 0, r = 0;
    for (const h of hist.slice(0, 40)) {
      try {
        const g = await gh('/gists/' + db.sync.gistId + '/' + h.version), f = g.files?.[SYNC_FILE]; if (!f) continue;
        const x = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content); r++;
        (x.cats || []).forEach(k => { if (!db.cats.includes(k)) db.cats.push(k); });
        (x.chans || []).forEach(c => { if (c && c.platform && c.ref && !db.chans.some(y => sameCh(y, c))) { db.chans.push({ ...c, uid:c.uid || uid() }); n++; } });
      } catch {}
    }
    if (n) { save(); fireChange(); }
    toast(`<b>🛟 ${n ? `Recuperé ${n} canal${n === 1 ? '' : 'es'}` : 'No faltaba ningún canal'}</b><small>Revisé ${r} versiones anteriores${n ? '. Si alguno lo habías borrado a propósito, sacalo de nuevo.' : ''}</small>`, { cls:'info', ms:8000 });
  } catch (e) { toast(`<b>No pude revisar</b><small>${esc(e.message)}</small>`, { cls:'info' }); }
}
function schedulePush() { if (db.sync && db.sync.token) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500); } }
function syncDone() { syncInfo = { ok:true, at:new Date(), err:'' }; showSync(); }
function syncFail(e) { syncInfo = { ok:false, at:new Date(), err: e instanceof TypeError ? 'Sin conexión con GitHub.' : e.message }; showSync(); }
function showSync() {
  const t = !db.sync.token ? '' : syncInfo.ok ? '☁ Sincronizado' : syncInfo.ok === false ? '☁ ⚠ ' + niceErr(syncInfo.err) : '☁ Conectando…';
  $('sync').textContent = t;
  $('sync').style.color = syncInfo.ok === false ? '#ffb020' : '';
  $('sync').classList.toggle('err', syncInfo.ok === false);
  const s = $('syncState');
  if (s) { s.textContent = !db.sync.token ? 'No conectado: cada dispositivo tiene su propia lista.' : t; s.className = 'msg ' + (syncInfo.ok ? 'ok' : syncInfo.ok === false ? 'err' : ''); }
}

/* ---------- No molestar (por dispositivo) ---------- */
/* ---------- Barras horizontales: flechas ◀ ▶ y rueda del mouse sin Shift ---------- */
const HScroll = (() => {
  function update(el) {
    const w = el && el.parentElement; if (!w || !w.classList.contains('hsw')) return;
    w.classList.toggle('canL', el.scrollLeft > 4);
    w.classList.toggle('canR', el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }
  function attach(el) {
    if (!el || el.parentElement.classList.contains('hsw')) return;
    const w = document.createElement('div'); w.className = 'hsw'; el.parentElement.insertBefore(w, el); w.appendChild(el);
    const mk = (cls, dir, t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hsa ' + cls; b.textContent = t; b.title = dir < 0 ? 'Ver anteriores' : 'Ver más';
      b.onclick = () => el.scrollBy({ left:dir * Math.max(160, el.clientWidth * .7), behavior:'smooth' }); w.appendChild(b); };
    mk('l', -1, '‹'); mk('r', 1, '›');
    el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { e.preventDefault(); el.scrollBy({ left:e.deltaY, behavior:'instant' }); } }, { passive:false });
    el.addEventListener('scroll', () => update(el), { passive:true });
    new ResizeObserver(() => update(el)).observe(el);
    new MutationObserver(() => update(el)).observe(el, { childList:true });
    setTimeout(() => update(el), 50);
  }
  return { attach, update };
})();

const DND = (() => {
  let st = S.get('dnd', { on:false, sched:false, from:'00:00', to:'08:00' }), missed = [];
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function inSched() {
    if (!st.sched) return false;
    const n = new Date(), now = n.getHours() * 60 + n.getMinutes(), a = mins(st.from), b = mins(st.to);
    return a <= b ? now >= a && now < b : now >= a || now < b;     // ej: 23:00 a 08:00
  }
  const active = () => st.on || inSched();
  function paint() {
    const b = $('btnDnd'); if (!b) return;
    b.textContent = (active() ? '🔕' : '🔔') + (missed.length ? ' ' + missed.length : '');
    b.dataset.lb = active() ? 'No molestar (activado)' : missed.length ? `Avisos guardados (${missed.length})` : 'No molestar';
    b.title = active() ? 'No molestar activado (tocá para desactivar)' : 'Activar No molestar';
    b.classList.toggle('on', active());
  }
  function toggle() {
    const was = active();
    if (!was && missed.length) {   // con avisos guardados: el primer toque los muestra
      const list = missed.slice(-8).map(h => `<div class="dndi">${h}</div>`).join(''); missed = []; paint();
      return toast(`<b>Avisos guardados</b>${list}`, { cls:'info dndsum', ms:25000, force:true });
    }
    st.on = !was; if (was && inSched()) st.sched = false;   // si lo apagás a mano dentro del horario, se apaga el horario
    S.set('dnd', st); paint();
    if (was && missed.length) {
      const list = missed.slice(-6).map(h => `<div class="dndi">${h}</div>`).join('');
      missed = []; paint();
      toast(`<b>Mientras estabas en No molestar</b>${list}`, { cls:'info dndsum', ms:25000, force:true });
    }
  }
  return { active, toggle, paint, add(h) { missed.push(h); if (missed.length > 30) missed.shift(); paint(); }, get st() { return st; }, set(v) { st = { ...st, ...v }; S.set('dnd', st); paint(); } };
})();
setInterval(() => DND.paint(), 60e3);

/* ---------- Avisos ---------- */
// 🧯 los errores técnicos, en criollo (nada de "Unexpected end of JSON input")
function niceErr(t) {
  t = String(t ?? '');
  const R = [[/Failed to execute 'json'[^.]*|Unexpected end of JSON input|Unexpected token[^.]*|JSON\.parse[^.]*/gi, 'la respuesta llegó vacía o cortada (probá en un rato)'],
    [/Failed to fetch|NetworkError[^.]*|Load failed|net::ERR_[A-Z_]+/gi, 'no hay conexión con el servidor'], [/quota(Exceeded)?|exceeded your quota[^.]*/gi, 'se terminó la cuota de YouTube de hoy (mañana vuelve)'],
    [/(?:HTTP|status|→)\s*403\b/g, 'no hay permiso (403)'], [/(?:HTTP|status|→)\s*404\b/g, 'no se encontró (404)'], [/(?:HTTP|status|→)\s*5\d\d\b/g, 'el servidor anda mal'],
    [/TypeError: |Error: /g, ''], [/Cannot read properties of (undefined|null)[^.]*/gi, 'faltan datos']];
  for (const [re, x] of R) t = t.replace(re, x);
  return t;
}
function warn(t) { $('warns').innerHTML = `<div class="warn">${esc(niceErr(t))}<button data-warnx>OK</button></div>`; }
// 🔒 sin código en el HTML (la regla de seguridad CSP no lo deja): cerrar avisos y esconder imágenes rotas, desde acá
document.addEventListener('click', e => { const b = e.target.closest?.('[data-warnx]'); if (b) b.parentNode.remove(); });
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.dataset && t.dataset.err) { if (t.dataset.err === 'rm') t.remove(); else t.style.visibility = 'hidden'; } }, true);
/* ⛅ Clima: Open-Meteo combinando tres modelos (ECMWF europeo, GFS de EE.UU. e ICON alemán) y promediándolos.
   El promedio de varios modelos suele acertar más que uno solo. Si algo falla, cae al pronóstico normal de Open-Meteo. */
const METEO_MODELS = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'];
// ⛅ Íconos de clima precisos: el "código de tiempo" de un solo modelo a veces dice nublado con sol pleno.
// Si hay lluvia/tormenta/niebla en la mayoría de los modelos, uso ese código; si no, lo saco de la nubosidad PROMEDIO.
// La nubosidad "total" cuenta los cirros altos y finitos, que con sol pleno igual dan 60-80 %: por eso uso nubes bajas y
// medias (las que tapan el sol) y los altos con poco peso, y la MEDIANA de los modelos (si uno delira, no manda).
// Para el día entero: qué parte del día hubo sol (horas de sol / horas de luz).
// También pido la lluvia en milímetros: un modelo puede poner "llovizna" sin que caiga una gota; si no hay mm, no hay llovizna.
const CLOUD_OF = { current:['cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'precipitation'], hourly:['cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'precipitation'], daily:['sunshine_duration', 'daylight_duration', 'precipitation_sum', 'precipitation_hours'] };
const median = a => { const n = a.filter(x => typeof x === 'number').sort((x, y) => x - y); return n.length ? (n.length % 2 ? n[n.length >> 1] : (n[n.length / 2 - 1] + n[n.length / 2]) / 2) : null; };
// wetOk: ¿los modelos dan lluvia de verdad? (ahora/por hora: ≥ 0,1 mm; el día: ≥ 2 h de lluvia o ≥ 1 mm). null = no se sabe.
function wxCode(codes, cover, wetOk = null) {
  const c = codes.filter(x => x != null); if (!c.length) return null;
  const need = c.length >= 2 ? 2 : 1;
  let wet = c.filter(x => x >= 45);
  // lluvia/llovizna/tormenta sin milímetros = falsa alarma de los modelos: la saco y decido por las nubes
  if (wetOk === false) wet = wet.filter(x => x === 45 || x === 48);
  if (wet.length >= need) { const f = {}; wet.forEach(x => f[x] = (f[x] || 0) + 1); return +Object.entries(f).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]; }
  if (cover == null) return Math.min(...c);
  return cover < 25 ? 0 : cover < 50 ? 1 : cover < 80 ? 2 : 3;
}
// "cuánto tapa" cada modelo (0-100)
const rainOf = (sec, get) => sec === 'daily'
  ? (() => { const h = get('precipitation_hours'), s = get('precipitation_sum'); return h == null && s == null ? null : (h || 0) >= 2 || (s || 0) >= 1; })()
  : (() => { const r = get('precipitation'); return r == null ? null : r >= 0.1; })();
const coverOf = (sec, get) => sec === 'daily'
  ? (() => { const s = get('sunshine_duration'), d = get('daylight_duration'); return s != null && d ? Math.max(0, Math.min(100, 100 - s / d * 100 * 1.15)) : null; })()
  : (() => { const l = get('cloud_cover_low'), m = get('cloud_cover_mid'), h = get('cloud_cover_high'); return l == null && m == null ? null : Math.min(100, Math.max(l || 0, (m || 0) * .8) + (h || 0) * .15); })();
/* 🛫 Clima OBSERVADO (no pronosticado): el parte METAR de los aeropuertos, que miden cada hora qué está pasando de verdad
   (llovizna, lluvia, niebla, nubes, temperatura). Ezeiza (SAEZ) está a ~12 km de Monte Grande; Aeroparque (SABE) para CABA.
   Si el lugar está a menos de 40 km de un aeropuerto y el parte tiene menos de 100 min, el "ahora" sale de ahí.
   Si no se puede leer (sin internet, el servicio no responde), queda el pronóstico de los modelos. */
const OBS_ST = [['SAEZ', -34.822, -58.536, 'Ezeiza'], ['SABE', -34.559, -58.416, 'Aeroparque']];
const kmBetween = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; };
function parseMetar(raw) {
  const T = String(raw || '').trim().split(/\s+/); if (T.length < 3) return null;
  let code = null, sky = -1, t = null, at = null;
  const sev = x => x.startsWith('+') ? 2 : x.startsWith('-') ? 0 : 1;
  for (const k of T) {
    if (k === 'RMK' || k === 'TEMPO' || k === 'BECMG' || k === 'NOSIG') break;          // de acá en adelante es pronóstico, no lo que pasa
    let m;
    if ((m = k.match(/^(\d{2})(\d{2})(\d{2})Z$/))) { const n = new Date(); const d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), +m[1], +m[2], +m[3])); if (d - n > 864e5) d.setUTCMonth(d.getUTCMonth() - 1); at = d.getTime(); continue; }
    if ((m = k.match(/^(M?\d{2})\/(M?\d{2})?$/))) { t = +m[1].replace('M', '-'); continue; }
    if (/^(CAVOK|NSC|SKC|CLR|NCD)$/.test(k)) { sky = Math.max(sky, 0); continue; }
    if ((m = k.match(/^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)/))) {
      const base = +m[2] || 0, high = base >= 200;                                        // cirros altos (más de 6 km) casi no tapan el sol
      const v = m[1] === 'FEW' ? 1 : m[1] === 'SCT' ? (high ? 1 : 2) : m[1] === 'BKN' ? (high ? 2 : 3) : 3;
      sky = Math.max(sky, v); continue;
    }
    if (/^(\+|-)?(SH|TS|FZ|MI|BC|PR|DR|BL)?(DZ|RA|SN|SG|PL|GR|GS|FG|BR|HZ|UP)+$/.test(k) || /^(\+|-)?TS$/.test(k)) {
      let c = null, s = sev(k);
      if (/TS/.test(k)) c = 95;
      else if (/SN|SG|PL/.test(k)) c = [71, 73, 75][s];
      else if (/SH/.test(k) && /RA|GS|GR/.test(k)) c = [80, 81, 82][s];
      else if (/RA/.test(k)) c = [61, 63, 65][s];
      else if (/DZ/.test(k)) c = [51, 53, 55][s];
      else if (/FG/.test(k) && !/^(MI|BC|PR)/.test(k.replace(/^[+-]/, ''))) c = 45;     // niebla de verdad (no bancos sueltos)
      if (c != null && (code == null || c > code)) code = c;                              // BR (neblina) y HZ (bruma) no cambian el ícono
    }
  }
  if (code == null) code = sky < 0 ? null : sky;
  return code == null && t == null ? null : { c:code, t, at };
}
async function metarObs() {
  const K = 'metarObs', old = S.get(K, null);
  if (old && Date.now() - old.got < (old.fail ? 30 : 15) * 60e3) return old.fail ? null : old.st;
  try {
    const ac = new AbortController(); setTimeout(() => ac.abort(), 7000);
    const r = await fetch('https://aviationweather.gov/api/data/metar?ids=' + OBS_ST.map(x => x[0]).join(',') + '&format=json&hours=2', { signal:ac.signal });
    const arr = await r.json(), st = {};
    for (const x of Array.isArray(arr) ? arr : []) {
      const id = x.icaoId, o = parseMetar(x.rawOb); if (!id || !o) continue;
      if (x.obsTime) o.at = x.obsTime * 1000;
      if (typeof x.temp === 'number') o.t = Math.round(x.temp * 10) / 10;
      if (!st[id] || (o.at || 0) > (st[id].at || 0)) st[id] = o;
    }
    if (!Object.keys(st).length) throw 0;
    S.set(K, { got:Date.now(), st }); return st;
  } catch { S.set(K, { got:Date.now(), fail:true }); return null; }
}
async function applyObs(j) {
  const Ls = (Array.isArray(j) ? j : [j]).filter(L => L && L.current && 'weather_code' in L.current && typeof L.latitude === 'number');
  if (!Ls.length) return;
  const st = await metarObs(); if (!st) return;
  for (const L of Ls) {
    const near = OBS_ST.map(s => ({ s, km:kmBetween(L.latitude, L.longitude, s[1], s[2]) })).filter(x => x.km < 40 && st[x.s[0]]).sort((a, b) => a.km - b.km)[0];
    if (!near) continue;
    const o = st[near.s[0]]; if (!o.at || Date.now() - o.at > 100 * 60e3) continue;
    if (o.c != null) L.current.weather_code = o.c;
    if (o.t != null && 'temperature_2m' in L.current) L.current.temperature_2m = o.t;
    L.current._obs = near.s[3];
  }
}
async function meteo(q, opts = {}) {
  const base = 'https://api.open-meteo.com/v1/forecast?';
  const p = new URLSearchParams(q);
  for (const sec of ['current', 'hourly', 'daily']) { const v = p.get(sec); if (v && /weather_code/.test(v)) p.set(sec, [...new Set([...v.split(','), ...CLOUD_OF[sec]])].join(',')); }
  const fix = (o, sec, want, models) => {
    for (const k of want) {
      const vals = models ? models.map(m => o[k + '_' + m]).filter(v => v != null && !(Array.isArray(v) && v.every(x => x == null))) : [o[k]];
      if (!vals.length || vals[0] == null) continue;
      if (/weather_code/.test(k)) continue;
      const pick = /sunrise|sunset/.test(k);
      const avg = arr => { const n = arr.filter(x => typeof x === 'number'); return n.length ? Math.round(n.reduce((a, x) => a + x, 0) / n.length * 10) / 10 : (arr.find(x => x != null) ?? null); };
      o[k] = Array.isArray(vals[0]) ? vals[0].map((_, i) => pick ? (vals.map(v => v[i]).find(x => x != null) ?? null) : avg(vals.map(v => v[i]))) : (pick ? vals[0] : avg(vals));
    }
    if (want.includes('weather_code')) {
      const M = models || [null], raw = (k, m) => o[m ? k + '_' + m : k];
      const codes = M.map(m => raw('weather_code', m)).filter(v => v != null); if (!codes.length) return;
      const at = (v, i) => Array.isArray(v) ? v[i] : v;
      const cov = i => median(M.map(m => coverOf(sec, k => at(raw(k, m), i))));
      // ¿llueve? lo deciden la mayoría de los modelos (si 2 de 3 dan milímetros)
      const wetOk = i => { const r = M.map(m => rainOf(sec, k => at(raw(k, m), i))).filter(x => x != null); return r.length ? r.filter(Boolean).length >= Math.max(1, Math.ceil(r.length / 2 + .01)) : null; };
      o.weather_code = Array.isArray(codes[0]) ? codes[0].map((_, i) => wxCode(codes.map(v => v?.[i]), cov(i), wetOk(i))) : wxCode(codes, cov(0), wetOk(0));
      o._cover = Array.isArray(codes[0]) ? codes[0].map((_, i) => cov(i)) : cov(0);
    }
  };
  const run = (j, models) => { for (const L of Array.isArray(j) ? j : [j]) for (const sec of ['current', 'hourly', 'daily']) { const o = L[sec]; if (o) fix(o, sec, (p.get(sec) || '').split(',').filter(Boolean), models); } return j; };
  try {
    p.set('models', METEO_MODELS.join(','));
    const j = await (await fetch(base + p, opts)).json(); if (j.error) throw 0;
    run(j, METEO_MODELS); await applyObs(j);
    const first = Array.isArray(j) ? j[0] : j;
    if (first.current && first.current.temperature_2m == null && p.get('current')) throw 0;
    if (!Array.isArray(j)) j._models = METEO_MODELS; return j;
  } catch { p.delete('models'); const j = run(await (await fetch(base + p, opts)).json(), null); await applyObs(j); return j; }
}
/* 🙈 Temas silenciados en las noticias (FUNVS al minuto, Noticias, Último momento, Actualidad). Se editan en ⚙ Ajustes. */
const MUTE_DEF = ['boca', 'river', 'xeneize', 'millonario', 'millonarios', 'riquelme', 'bombonera'];
function muted(text) {
  const L = db.news?.mute ?? MUTE_DEF; if (!L.length || !text) return false;
  const t = ' ' + norm(text).replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
  return L.some(w => { const k = norm(w).replace(/[^a-z0-9ñ ]+/g, ' ').trim(); return k && t.includes(' ' + k + ' '); });
}
// 📶 con datos móviles (o ahorro de datos) los archivos pesados se renuevan 3 veces menos seguido
const netSlow = () => { try { const c = navigator.connection; return !!c && (c.saveData || c.type === 'cellular' || /(^|-)(2g|3g)$/.test(c.effectiveType || '')); } catch { return false; } };
const ttl = min => min * (netSlow() ? 3 : 1) * 60e3;
let lastInput = 0;
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { capture:true, passive:true }));
function toast(html, { cls = '', ms = 9000, onclick, force } = {}) {
  html = niceErr(html);
  // 🔔 carteles con criterio: si no lo pediste recién (no tocaste nada en los últimos 4 s) y no es urgente (gol, carrera, vivo, Vélez…),
  // no sale en pantalla: se guarda en 🔔 para leerlo cuando quieras
  if (!force && !onclick && Date.now() - lastInput > 4000 && !/goal|race|live|soon|velez|sleep|zapt|box|off|bpwx|dndsum|urgent/.test(cls)) { DND.add(html, true); return; }
  if (!force && /goal|race/.test(cls) && DND.active()) { DND.add(html); return; }   // No molestar: se guarda para después
  // en la Pantalla TV los avisos salen en la barra de abajo (no tapan el video); el cartelito del zapping sigue igual
  if (document.body.classList.contains('tvlock') && !/zapt/.test(cls) && typeof Grafismo !== 'undefined') return Grafismo.barPop(/race/.test(cls) ? '🏁 MOTOR' : /goal/.test(cls) ? '⚽ GOL' : 'FUNVS', html, { cls, ms:Math.min(ms, 12000), onclick });
  const d = document.createElement('div');
  d.className = 'toast ' + cls; d.innerHTML = html;
  d.onclick = () => { if (onclick) onclick(); d.remove(); };
  $('toasts').appendChild(d);
  const max = Device.mode === 'pc' ? 4 : 2;   // en la tele y el celu, más de 2 carteles juntos tapan media pantalla
  while ($('toasts').children.length > max) $('toasts').firstChild.remove();
  setTimeout(() => d.remove(), ms);
}
// Sonido corto generado (no necesita archivos). El navegador lo habilita después de tu primer toque.
let actx = null;
document.addEventListener('pointerdown', () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {} }, { once:true });
function beep() {
  if (!actx) return;
  const t = actx.currentTime;
  [[880, 0], [1175, .16], [1568, .32]].forEach(([f, d]) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; o.type = 'triangle';
    g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.25, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + .35);
    o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .4);
  });
}

/* ---------- Carga de librerías externas, una sola vez ---------- */
const libs = {};
// ⚡ partes que casi nunca se usan: se cargan recién cuando las abrís (así FUNVS arranca más rápido)
const need = name => loadScript('js/' + name + '.js?v=' + ((document.querySelector('script[src^="js/core.js"]')?.getAttribute('src') || '').split('v=')[1] || Date.now()));
function loadScript(src) {
  if (!libs[src]) libs[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = () => res(); s.onerror = () => { delete libs[src]; rej(new Error('No cargó ' + src)); };
    document.head.appendChild(s);
  });
  return libs[src];
}
