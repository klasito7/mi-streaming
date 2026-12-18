{
const $ = i => document.getElementById(i), B = document.body;
const MES = ['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
let modo = MODOS[new URLSearchParams(location.search).get('m')] ? new URLSearchParams(location.search).get('m') : leer('modo', 'antes');
let rotas = leer('rotas', {}), orden = 's', vol = leer('vol', 70);   // rotas: id → cuándo falló
let yt = null, lista = false, prendida = false, can = null, act = null, saltos = 0, osdT, sigT, turno = 0;
// dónde quedó cada canal. Mientras la página está abierta el tiempo corre, como en la tele; si la cerraste, sigue donde lo dejaste
const est = leer('est', {}); for (const k in est) est[k].at = Date.now();
const anda = c => !rotas[c.id] || Date.now() - rotas[c.id] > 7 * 864e5;   // a la semana le da otra oportunidad
<<<<<<< Updated upstream
const pasa = c => !c.prog && ((grupo === 'todo' && !suelta13(c)) || (grupo === 'acuerdo' ? acuerdo.has(c.id) : c.g === grupo));
const cola = (a = anio) => { const l = todas().filter(c => c.a === a && pasa(c) && anda(c)); if (grupo !== 'todo') return l;
  const g = {}; l.forEach(c => (g[c.g] ??= []).push(c)); const r = [], gs = Object.keys(GRUPOS).map(k => g[k]).filter(Boolean);   // en Todo se van alternando: un programa, un noticiero, una novela, una tanda…
  for (let i = 0; r.length < l.length; i++) gs.forEach(x => x[i] && r.push(x[i])); return r; };
const detalle = c => [c.c, (c.d ? c.d + ' de ' : '') + (c.m ? MES[c.m].toLowerCase() + ' de ' : '') + c.a].filter(Boolean).join(', ');
=======
const cola = c => c.items().filter(anda);
const detalle = c => [c.c, c.a && c.g ? (c.d ? c.d + ' de ' : '') + (c.m ? MES[c.m].toLowerCase() + ' de ' : '') + c.a : c.a].filter(Boolean).join(', ');
const titulo = () => act?.t || yt?.getVideoData?.().title || can?.nom || '';
>>>>>>> Stashed changes

function osd(t, ms = 2500) { $('osd').textContent = t; $('osd').classList.add('on'); clearTimeout(osdT); osdT = setTimeout(() => $('osd').classList.remove('on'), ms); }
const cx = $('nieve').getContext('2d'), im = cx.createImageData(160, 120); let nieveOn = 0, nieva = false;
// lo que tapa los cambios: lluvia en Antes, pantalla negra en los otros dos
function tapa(ms) { nieveOn = performance.now() + ms; $('nieve').classList.add('on'); if (nieva) return; nieva = true; const f = t => {
  if (modo === 'antes') { for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } cx.putImageData(im, 0, 0); } else { cx.fillStyle = '#000'; cx.fillRect(0, 0, 160, 120); }
  if (t < nieveOn) requestAnimationFrame(f); else { nieva = false; $('nieve').classList.remove('on'); } }; f(0); }
{ const c = document.createElement('canvas'), n = c.width = c.height = 192, x = c.getContext('2d'), d = x.createImageData(n, n);   // la lluviecita: un dibujo de ruido que salta de lugar (no cuesta nada)
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 40 + Math.random() * 130; } x.putImageData(d, 0, 0); $('grano').firstElementChild.style.backgroundImage = `url(${c.toDataURL()})`; }
const destapar = ms => { nieveOn = performance.now() + ms; };

<<<<<<< Updated upstream
function poner(c) {
  turno++; clearTimeout(sigT); act = c; if (c.a !== anio) { anio = c.a; guardar('anio', anio); } if (!pasa(c)) grupo = suelta13(c) ? c.g : 'todo';
  pintar(); if (!prendida) return;
  pausada(false); listo = tapando = null; nieve(8000); siseo(); osd(c.a + (c.c ? '\n' + c.c.toUpperCase() : '')); if (lista) yt.loadVideoById(c.id);
}
function paso(n) { if (act?.prog) return capitulo(n); const l = cola(); if (!l.length) return osd('SIN CASETES'); const i = act ? l.findIndex(c => c.id === act.id) : -1;
  poner(l[i < 0 ? 0 : (i + n + l.length) % l.length]); }
function irAnio(a) { if (act?.prog && GUIA[act.c]?.[a]) return sintonizar(act.c, a); anio = a; guardar('anio', a); saltos = 0; const l = cola(); if (l.length) poner(l[Math.floor(Math.random() * l.length)]); else { pintar(); osd(a + '\nSIN CASETES'); } }
function giro(n) { const l = anios(); if (act?.prog) return irAnio(DESDE + (anio - DESDE + n + 14) % 14); let i = l.indexOf(anio); for (const _ of l) { i = (i + n + l.length) % l.length; if (cola(l[i]).length) return irAnio(l[i]); } }

/* ---------- La guía: canales, horarios y programas ---------- */
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9/ ]+/g, ' ').replace(/ +/g, ' ').trim();
const ahoraDia = () => ['d', 's', 's', 's', 's', 's', 'sa'][new Date(Date.now() - 5 * 36e5).getDay()];   // hasta las 5 de la mañana sigue siendo la trasnoche de ayer
const hoy = () => { const h = new Date(), p = n => String(n).padStart(2, '0'); return `${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}`; };
const minutos = h => { const [a, b] = h.split(':'); return ((+a + 19) % 24) * 60 + +b; };   // el día de la tele empieza a las 5
let gCanal = leer('gcanal', 'El Trece'), gDia = ahoraDia(), turno = 0, busq = leer('busq', {}), pos = leer('pos', {});
const canalesDe = a => Object.keys(GUIA).filter(c => GUIA[c][a]);
const filas = (c, a, d) => GUIA[c]?.[a]?.[d] || [];
function alAire(c, a, d = ahoraDia()) { const f = filas(c, a, d), n = new Date(), m = minutos(n.getHours() + ':' + n.getMinutes()); return f.filter(x => minutos(x[0]) <= m).at(-1) || f.at(-1) || Object.values(GUIA[c][a])[0][0]; }
const base = p => p.split('|')[0], clave = p => norm(base(p)), GENERICO = /^(cine|dibujos|peliculas|tarde de|sabado de cine|domingos para)/;
// qué hay para un programa: lista entera, videos sueltos, lo ya buscado o lo que esté en el archivo
function fuente(p, a) {
  const k = clave(p), k2 = ALIAS[k] || k, L = LISTAS[k2]; if (L) return { pl:L[0], n:L[1], partes:L[2] === 'p' };
  const C = CONOCIDOS[k2] || {}, v = C[a] || C['*']; if (typeof v === 'string') return { pl:v };
  const ids = [...(v || [])]; if (k2.length > 2) CINTAS.filter(c => c.a === a && c.g !== 'tanda' && !c.x && (' ' + norm(c.t) + ' ').includes(' ' + (k2 === 'futbol de primera' ? k2 : k2.replace(/^(el|la|los) /, '')) + ' ')).forEach(c => ids.includes(c.id) || ids.push(c.id));
  if (ids.length) return { ids }; const b = busq[k2 + '|' + a]; return b ? { ids:b, buscado:true } : null;
}
const etiqueta = (p, a) => { const f = fuente(p, a); if (f?.pl) return f.n ? (f.n > 200 ? 'más de 200' : f.n) + (f.partes ? ' partes' : ' capítulos') : 'capítulos'; if (f?.ids.length) return f.ids.length + (f.ids.length === 1 ? ' video' : ' videos'); return GENERICO.test(clave(p)) || f ? 'tandas de la época' : 'se busca al tocarlo'; };
const tandas = (c, a) => { const l = CINTAS.filter(x => x.a === a && x.g === 'tanda' && anda(x)), m = l.filter(x => x.c === c || (c === 'El Trece' && x.c === 'Canal 13')); return (m.length ? m : l).map(x => x.id); };

async function buscar(p, a, c) {   // con la clave de YouTube de FUNVS; cada programa se busca una sola vez
  let key = ''; try { key = JSON.parse(localStorage.getItem('hub2'))?.key || ''; } catch {} if (!key) return { error:'FALTA LA CLAVE\nDE YOUTUBE EN FUNVS' };
  const q = new URLSearchParams({ part:'snippet', type:'video', videoEmbeddable:'true', maxResults:'15', regionCode:'AR', relevanceLanguage:'es', q:`${base(p)} ${c === 'El Trece' ? 'canal 13' : c} ${a}`, key });
  try { const d = new Date(Date.now() - 8 * 36e5).toISOString().slice(0, 10); let x = JSON.parse(localStorage.getItem('ytq') || 'null'); if (x?.d !== d) x = { d, u:0, by:{} }; x.u += 100; x.by.search = (x.by.search || 0) + 100; localStorage.setItem('ytq', JSON.stringify(x)); } catch {}   // suma al medidor de cuota de FUNVS
  let j; try { j = await (await fetch('https://www.googleapis.com/youtube/v3/search?' + q)).json(); } catch { return { error:'SIN INTERNET' }; }
  if (j.error) return { error:/quota/i.test(j.error.message) ? 'SE TERMINÓ LA CUOTA\nDE YOUTUBE DE HOY' : 'YOUTUBE NO DEJÓ BUSCAR' };
  const pal = clave(p).split(' ').filter(w => w.length > 3), l = (j.items || []).map(i => ({ id:i.id.videoId, t:norm(new DOMParser().parseFromString(i.snippet.title, 'text/html').body.textContent + ' ' + i.snippet.description) })).filter(v => pal.length ? pal.every(w => v.t.includes(w)) : v.t.includes(clave(p)));
  const otro = v => { const ys = v.t.match(/\b(19|20)\d\d\b/g); return ys && !ys.includes(String(a)); };   // dice otro año: no es de esta época
  const ids = [...l.filter(v => v.t.includes(a)), ...l.filter(v => !v.t.includes(a) && !otro(v))].slice(0, 8).map(v => v.id); busq[(ALIAS[clave(p)] || clave(p)) + '|' + a] = ids; guardar('busq', busq); return { ids };
}
const listasVistas = {};
function idsDeLista(pl, t) { return listasVistas[pl] || new Promise(ok => { const antes = (yt.getPlaylist?.() || []).join(); yt.cuePlaylist({ listType:'playlist', list:pl }); let n = 0;
  const h = setInterval(() => { const l = yt.getPlaylist?.() || []; if (t !== turno) { clearInterval(h); ok(null); } else if (l.length && l.join() !== antes) { clearInterval(h); ok(listasVistas[pl] = [...l]); } else if (++n > 40) { clearInterval(h); ok([]); } }, 250); }); }

function programa(p, a, c, hora) {
  turno++; clearTimeout(sigT); saltos = 0; anio = a; guardar('anio', a); gCanal = c; guardar('gcanal', c); listo = tapando = null;
  act = { prog:true, id:null, p, t:base(p), a, c, h:hora, m:0, d:0, ids:null, i:0 }; pintar(); if (!prendida) return prender(); if (lista) cargar(act);
}
async function cargar(x) {
  const t = turno, osdTxt = `${x.c.toUpperCase()}\n${x.h} ${x.t.toUpperCase()}`; pausada(false); try { yt.stopVideo?.(); } catch {} nieve(15000); siseo(); osd(osdTxt, 5000);
  let f = fuente(x.p, x.a), error = ''; if (!f && !GENERICO.test(clave(x.p))) { osd(osdTxt + '\nBUSCANDO', 9000); const b = await buscar(x.p, x.a, x.c); if (t !== turno) return; error = b.error || ''; f = b.ids?.length ? b : null; }
  let ids = f?.pl ? await idsDeLista(f.pl, t) : f?.ids; if (t !== turno) return; ids = (ids || []).filter(id => anda({ id })); x.lista = !!f?.pl;
  if (!ids.length) { ids = tandas(x.c, x.a); x.tanda = true; if (!ids.length) { nieve(1500); pintar(); return osd(error || 'SIN SEÑAL', 8000); } osd((error ? error + '\n' : '') + 'YA VOLVEMOS\nDESPUÉS DE LA TANDA', 7000); }
  x.ids = ids; const k = clave(x.p) + '|' + x.a; x.i = x.lista ? Math.min(pos[k] || 0, ids.length - 1) : Math.floor(Math.random() * ids.length); emitir(x);
}
function emitir(x) { x.id = x.ids[x.i]; if (x.lista) { pos[clave(x.p) + '|' + x.a] = x.i; guardar('pos', pos); } listo = tapando = null; nieve(8000); yt.loadVideoById(x.id); pintar(); }
function capitulo(n) { const x = act; if (!x.ids?.length) return; x.i = n === 'azar' ? Math.floor(Math.random() * x.ids.length) : (x.i + n + x.ids.length) % x.ids.length; siseo(); osd(x.tanda ? 'TANDA' : `${x.t.toUpperCase()}\n${x.i + 1} DE ${x.ids.length}`); turno++; emitir(x); }
function sintonizar(c, a = anio) { const f = alAire(c, a), l = f[1].filter(p => fuente(p, a)), de = l.length ? l : f[1]; programa(de[Math.floor(Math.random() * de.length)], a, c, f[0]); }   // lo que daban a esta hora
function canal(n) { if (!act?.prog) return paso(n); const l = canalesDe(anio); sintonizar(l[(l.indexOf(act.c) + n + l.length) % l.length]); }
function guia() {
  const l = canalesDe(anio); $('gtit').textContent = l.length ? 'La guía de ' + anio : 'La guía'; $('gcan').hidden = $('gdias').hidden = !l.length; $('vivo').hidden = !l.length;
  if (!l.length) { $('gfilas').textContent = 'La guía va de 2000 a 2013.'; return; } const c = l.includes(gCanal) ? gCanal : l[0], foco = document.activeElement?.dataset?.f;
  const D = { s:'Lunes a viernes', sa:'Sábado', d:'Domingo' }, d = filas(c, anio, gDia).length ? gDia : Object.keys(D).find(k => filas(c, anio, k).length);
  const b = (t, on, f, id) => { const x = boton(t, on, f); x.dataset.f = id; return x; };
  $('gcan').replaceChildren(...l.map(x => b(x, x === c, () => { gCanal = x; guardar('gcanal', x); guia(); }, 'c' + x)));
  $('gdias').replaceChildren(...Object.keys(D).filter(k => filas(c, anio, k).length).map(k => b(D[k], k === d, () => { gDia = k; guia(); }, 'd' + k)));
  const al = d === ahoraDia() ? alAire(c, anio) : null;
  $('gfilas').replaceChildren(...filas(c, anio, d).map(f => { const li = document.createElement('li'), h = document.createElement('time'), w = document.createElement('div'); h.textContent = f[0]; if (f === al) { li.className = 'al'; h.append(Object.assign(document.createElement('small'), { textContent:'a esta hora' })); }
    f[1].forEach(p => { const x = document.createElement('button'), t = document.createElement('strong'), s = document.createElement('small'), nota = p.split('|')[1]; t.textContent = base(p); s.textContent = [nota, etiqueta(p, anio)].filter(Boolean).join(', '); x.append(t, s); x.dataset.f = 'p' + f[0] + p; x.className = fuente(p, anio) ? 'hay' : ''; x.setAttribute('aria-pressed', !!act?.prog && act.p === p && act.a === anio && act.c === c && act.h === f[0]); x.onclick = () => { programa(p, anio, c, f[0]); scrollTo({ top:0, behavior:'smooth' }); }; w.append(x); }); li.append(h, w); return li; }));
  $('vivo').replaceChildren(Object.assign(document.createElement('span'), { textContent:'A esta hora en ' + anio }), ...l.slice(0, 5).map(x => { const y = b('', !!act?.prog && act.c === x, () => sintonizar(x), 'v' + x), s = document.createElement('b'); s.textContent = x; y.append(s, ' ' + alAire(x, anio)[1].map(base).join(' / ')); return y; }));
  if (foco && !document.activeElement?.dataset?.f) document.querySelector(`[data-f="${CSS.escape(foco)}"]`)?.focus({ preventScroll:true });
}
=======
/* ---------- sintonía ---------- */
const enVivo = () => !!(act?.vivo || yt?.getVideoData?.().isLive);
let listo = null, desde = 0, tapando = null, carga = 0;
function anotar() { if (!can || !act) return; const ok = lista && listo === act.id; est[can.id] = { id:act.id, t:ok ? yt.getCurrentTime?.() || 0 : desde, d:(ok && yt.getDuration?.()) || act.d || 0, at:Date.now(), ...(enVivo() ? { vivo:1 } : {}) }; guardar('est', est); }
async function sintonizar(c, item) {
  anotar(); clearTimeout(sigT); grafOff(); const yo = ++turno; can = c; act = null; saltos = 0; guardar('can_' + modo, c.id);
  if (c.cargar) { if (prendida) { tapa(60e3); listo = null; try { yt?.stopVideo?.(); } catch {} osd('CANAL ' + (c.n ?? c.anio) + '\nBUSCANDO SEÑAL', 60e3); } pintar();
    try { await c.cargar(); } catch (e) { if (yo !== turno) return; osd(modo === 'futbol' ? 'SIN PARTIDOS\nABRÍ UNA VEZ FÚTBOL RETRO EN FUNVS' : 'SIN SEÑAL', 12e3); return pintar(); } if (yo !== turno) return; }
  const l = cola(c); if (!l.length) { osd('SIN SEÑAL', 6000); return pintar(); }
  let i = 0, t = 0; const e = est[c.id], k = e ? l.findIndex(x => x.id === e.id) : -1;
  if (item) i = Math.max(0, l.findIndex(x => x.id === item.id));
  else if (k >= 0) { i = k; t = e.vivo ? 0 : e.t + (Date.now() - e.at) / 1000; let d = e.d || l[i].d || 0; while (d && t > d - 3 && !e.vivo) { t -= d; i = (i + 1) % l.length; d = l[i].d || 0; if (!d) t = 0; } if (t < 3) t = 0; }
  ver(l[i], t, true);
}
function ver(v, t = 0, cambio) {
  clearTimeout(sigT); grafOff(); act = v; desde = t; listo = tapando = null; carga = Date.now(); pintar(); if (!prendida) return;
  tapa(20e3); if (cambio) { siseo(); osd((can.n ? 'CANAL ' + can.n : can.anio) + '\n' + can.nom.toUpperCase(), 4000); }
  if (lista) { yt.setVolume(0); yt.loadVideoById({ videoId:v.id, startSeconds:Math.floor(t) }); }
}
function paso(n) { if (!can) return; const l = cola(can); if (!l.length) return osd('SIN SEÑAL'); const i = act ? l.findIndex(c => c.id === act.id) : -1; ver(l[i < 0 ? 0 : (i + n + l.length) % l.length]); }
function zap(n) { const l = canalesDe(modo); if (!l.length) return; const i = l.findIndex(c => c.id === can?.id); sintonizar(l[i < 0 ? (n > 0 ? 0 : l.length - 1) : (i + n + l.length) % l.length]); }
function irAnio(a) { sintonizar(canalAnio(modo, a)); }
function giro(n) { const l = aniosDe(modo).filter(a => cola(canalAnio(modo, a)).length); if (!l.length) return; const i = l.indexOf(can?.anio ?? act?.a); irAnio(l[i < 0 ? 0 : (i + n + l.length) % l.length]); }
let num = '', numT; function digito(d) { num = (num + d).slice(-3); osd('CANAL ' + num + '_', 2000); clearTimeout(numT); numT = setTimeout(() => { const n = +num; num = ''; const l = canalesDe(modo), c = l.find(x => x.n === n); c ? sintonizar(c) : osd('CANAL ' + n + '\nSIN SEÑAL'); }, 1200); }
>>>>>>> Stashed changes

/* ---------- el video, sin nada de YouTube ----------
   1) El reproductor es más alto que la pantalla: el título, el logo y la barra quedan afuera del recorte.  2) Los toques no le llegan.
   3) Todo cambio pasa tapado hasta que hay imagen.  4) Corta un segundo antes del final, sin videos sugeridos.  5) No hay pausa: si algo lo frena, sigue solo. */
function estado(n) {
  if (!act) return;
  if (n === 1) { saltos = 0; sinSub(); $('tubo').classList.add('anda'); if (listo !== act.id && tapando !== act.id) { const id = act.id; tapando = id; setTimeout(() => { if (act?.id !== id) return; listo = id; tapando = null; sinSub(); yt.unMute?.(); yt.setVolume(vol); destapar(250); if (!act.t) pintar(); }, 900); } }
  if (n === 2 && !suelta) setTimeout(() => { if (yt.getPlayerState?.() === 2 && !suelta) yt.playVideo(); }, 150);
  if (n === 0 && listo === act.id) { listo = null; tapa(20e3); paso(1); }
}
let mitad = null, vivoT = 0;
setInterval(() => { if (!lista || !act || suelta) return; const s = yt.getPlayerState?.();
  if (listo !== act.id) { if (prendida && Date.now() - carga > 9000 && s !== 1 && s !== 3 && !$('nieve').dataset.aviso) { $('nieve').dataset.aviso = 1; osd('TOCÁ LA PANTALLA', 6000); } return; }
  delete $('nieve').dataset.aviso; const d = yt.getDuration?.() || 0, t = yt.getCurrentTime?.() || 0;
  if (enVivo()) { if (Date.now() - vivoT > 6e5) { vivoT = Date.now(); graf(); } return; }
  if (d > 12 && t >= d / 2 && t < d / 2 + 20 && mitad !== can.id + act.id) { mitad = can.id + act.id; graf(); }   // "Estás viendo", a la mitad del video
  if (d > 5 && d - t < 1.1) { listo = null; tapa(20e3); paso(1); } }, 250);
setInterval(() => { if (lista && listo === act?.id) anotar(); }, 10e3); addEventListener('pagehide', anotar);
let suelta = 0, grafT;
function graf(ms = 10e3) { if (!act) return; $('gtit').textContent = titulo(); $('osd').classList.remove('on'); $('placa').classList.add('on'); clearTimeout(grafT); grafT = setTimeout(grafOff, ms); }
function grafOff() { clearTimeout(grafT); $('placa').classList.remove('on'); }
function tocar() { if (!lista) return; if (yt.getPlayerState?.() !== 1) yt.playVideo(); if (listo === act?.id) graf(6000); controles(); }
function soltar() { clearTimeout(suelta); $('tubo').classList.remove('anda'); destapar(0); osd('TOCÁ EL VIDEO', 3000); suelta = setTimeout(() => { suelta = 0; $('tubo').classList.add('anda'); }, 15000); }
function fallo(e) {   // borrado, privado o que no deja verse afuera de YouTube
<<<<<<< Updated upstream
  if (!act?.id) return; if ([100, 101, 150].includes(e.data)) { rotas[act.id] = Date.now(); guardar('rotas', rotas); }
  nieve(1600); osd('SIN SEÑAL'); if (act.prog) { const t = turno, x = act; x.ids = x.ids.filter(i => i !== x.id); if (++saltos > 6 || !x.ids.length) return osd('SIN SEÑAL\nPROBÁ OTRO PROGRAMA', 8000); x.i %= x.ids.length; sigT = setTimeout(() => t === turno && emitir(x), 1500); return; }
  pintar(); const id = act.id, i = todas().filter(c => c.a === anio && pasa(c)).findIndex(c => c.id === id);
  if (++saltos > 5) return osd('SIN SEÑAL\nPROBÁ OTRO AÑO', 8000);
  sigT = setTimeout(() => { const l = cola().filter(c => c.id !== id); if (l.length) poner(l[Math.max(0, i) % l.length]); else osd('SIN SEÑAL\nPROBÁ OTRO AÑO', 8000); }, 1500);
}
function prender() {
  $('prender').hidden = true; prendida = true; nieve(6000); if (!act) { const l = cola(); act = l[Math.floor(Math.random() * l.length)] || cola(2005)[0]; pintar(); }
  osd('CARGANDO', 9000);
  window.onYouTubeIframeAPIReady = () => { yt = new YT.Player('yt', { host:'https://www.youtube-nocookie.com', ...(act.id ? { videoId:act.id } : {}), playerVars:{ autoplay:1, controls:0, disablekb:1, fs:0, iv_load_policy:3, playsinline:1, rel:0, hl:'es', origin:location.origin },
    events:{ onReady:() => { lista = true; yt.setVolume(0); if (act.prog) return cargar(act); if (yt.getVideoData?.().video_id !== act.id) yt.loadVideoById(act.id); yt.playVideo(); osd(act.a + (act.c ? '\n' + act.c.toUpperCase() : '')); },
      onStateChange:e => { estado(e.data); }, onError:fallo, onApiChange:sinSub } }); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { osd('SIN INTERNET', 6000); prendida = false; $('prender').hidden = false; s.remove(); }; document.head.append(s);
=======
  if (!act) return; const id = act.id, l0 = can.items(), i0 = l0.findIndex(c => c.id === id); if ([100, 101, 150].includes(e.data)) { rotas[id] = Date.now(); guardar('rotas', rotas); }
  tapa(20e3); osd('SIN SEÑAL', 1600); if (++saltos > 8) return osd('SIN SEÑAL\nPROBÁ OTRO CANAL', 8000);
  sigT = setTimeout(() => { const s = [...l0.slice(i0 + 1), ...l0.slice(0, Math.max(0, i0))].find(c => c.id !== id && anda(c)); s ? ver(s) : osd('SIN SEÑAL\nPROBÁ OTRO CANAL', 8000); }, 1200);
}
async function prender() {
  if (prendida) return; $('prender').hidden = true; prendida = true; tapa(60e3); osd('CARGANDO', 9000);
  window.onYouTubeIframeAPIReady = () => { const v = act; yt = new YT.Player('yt', { host:'https://www.youtube-nocookie.com', ...(v ? { videoId:v.id } : {}), playerVars:{ autoplay:1, controls:0, disablekb:1, fs:0, iv_load_policy:3, playsinline:1, rel:0, cc_load_policy:0, hl:'es', origin:location.origin, ...(v && desde ? { start:Math.floor(desde) } : {}) },
    events:{ onReady:() => { lista = true; yt.setVolume(0); if (!act) return; carga = Date.now(); if (!v || yt.getVideoData?.().video_id !== act.id) yt.loadVideoById({ videoId:act.id, startSeconds:Math.floor(desde) }); yt.playVideo(); }, onStateChange:e => estado(e.data), onError:fallo, onApiChange:sinSub } }); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { osd('SIN INTERNET', 6000); prendida = false; destapar(0); $('prender').hidden = false; s.remove(); }; document.head.append(s);
  if (!act) sintonizar(can); else osd((can.n ? 'CANAL ' + can.n : can.anio) + '\n' + can.nom.toUpperCase(), 5000);
>>>>>>> Stashed changes
}
function volumen(n) { vol = Math.max(0, Math.min(100, vol + n)); guardar('vol', vol); if (lista) { yt.unMute(); if (listo === act?.id) yt.setVolume(vol); } osd('VOL ' + '|'.repeat(vol / 10) + '.'.repeat(10 - vol / 10)); }
function sinSub() { for (const m of ['captions', 'cc']) { try { yt.setOption(m, 'track', {}); } catch {} try { yt.unloadModule(m); } catch {} } }
// sonido de la lluvia (arranca en silencio)
let lluvia = leer('lluvia', 0), ac;
function siseo() { if (!lluvia || modo !== 'antes') return; try { ac ??= new AudioContext(); ac.resume(); const n = ac.sampleRate * .4 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .1 * (lluvia / 100) ** 1.5; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch {} }

/* ---------- pantalla completa y sillón ---------- */
async function pantalla() { if (document.fullscreenElement) return document.exitFullscreen(); try { await $('pieza').requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => {}); } catch { osd('NO SE PUEDE ACÁ'); } }
function sillon(si = !B.classList.contains('pov')) { B.classList.toggle('pov', si); guardar('pov', si); $('sillon').setAttribute('aria-pressed', si); if (si) { Cuarto.poner($('pieza'), modo); scrollTo(0, 0); } controles(); }
let uiT; function controles() { $('pieza').classList.add('ui'); clearTimeout(uiT); uiT = setTimeout(() => { if (!$('pieza').querySelector('#panel:focus-within,#panel:hover')) $('pieza').classList.remove('ui'); }, 3500); }
$('pieza').addEventListener('pointermove', controles); addEventListener('keydown', controles);
document.addEventListener('fullscreenchange', () => { document.querySelector('[data-a=fs]').textContent = document.fullscreenElement ? 'Salir' : 'Pantalla completa'; });
const reloj = () => { const h = new Date(); $('hora').textContent = h.toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' }); $('fecha').textContent = h.toLocaleDateString('es-AR', { weekday:'long', day:'numeric', month:'long' }); }; reloj(); setInterval(reloj, 1000);

/* ---------- ajustes: se guardan por modo ---------- */
const TELES = { plata:'Plateado', negro:'Negro con perilla', madera:'De madera', blanca:'Blanca de cocina', lcd:'LCD con pie', led:'LED con patitas', pared:'Colgada en la pared' }, CHATAS = ['lcd', 'led', 'pared'];
const DE = { antes:{ tele:'plata', fondo:'#0b2f86' }, futbol:{ tele:'lcd', fondo:'#4f8fc9' }, hoy:{ tele:'lcd', fondo:'#2b2f3a' } };
const FONDOS = { '#0b2f86':'Azul', '#4f8fc9':'Celeste', '#2b2f3a':'Gris', '#0a0b0f':'Negro', '#e7dfcf':'Crema', '#2f5d4a':'Verde', '#7a2e2e':'Bordó' };
let aj; const cargarAj = () => { aj = { luz:100, brillo:100, grano:40, formato:0, ...DE[modo], ...leer('aj_' + modo, modo === 'antes' && leer('tele') ? { tele:leer('tele') } : {}) }; if (!TELES[aj.tele]) aj.tele = DE[modo].tele; };
function ajustar(c = {}) { Object.assign(aj, c); guardar('aj_' + modo, aj); B.dataset.tele = aj.tele; const chata = CHATAS.includes(aj.tele); B.classList.toggle('chata', chata);
  const s = $('pieza').style; s.setProperty('--fondo', aj.fondo); s.setProperty('--sombra', 1 - aj.luz / 100); s.setProperty('--oscuro', 1 - aj.brillo / 100);
  // ancho del video dentro de la pantalla: 4:3 en una tele chata va con franjas a los costados; "llenar" lo agranda
  s.setProperty('--vw', (chata ? (modo === 'antes') === !aj.formato ? 75 : 100 : aj.formato ? 133.4 : 100) + '%');
  for (const b of $('modelo').children) b.setAttribute('aria-pressed', b.dataset.m === aj.tele); for (const b of $('fondos').children) if (b.dataset.c) b.setAttribute('aria-pressed', b.dataset.c === aj.fondo);
  $('color').value = aj.fondo; $('grano2').value = aj.grano; $('granov').textContent = aj.grano ? aj.grano + ' %' : 'Sin lluvia'; const gr = modo === 'antes' || !chata; $('gra').hidden = !gr; $('grano').hidden = !gr || !aj.grano; s.setProperty('--grano', aj.grano / 100); $('luz').value = aj.luz; $('luzv').textContent = aj.luz + ' %'; $('brillo').value = aj.brillo; $('brillov').textContent = aj.brillo + ' %'; $('formato').setAttribute('aria-pressed', !!aj.formato); $('llu').hidden = modo !== 'antes'; }
$('modelo').append(...Object.entries(TELES).map(([k, v]) => { const b = boton(v, false, () => ajustar({ tele:k })); b.dataset.m = k; return b; }));
$('fondos').prepend(...Object.entries(FONDOS).map(([k, v]) => { const b = boton('', false, () => ajustar({ fondo:k }), 'muestra'); b.dataset.c = k; b.style.setProperty('--c', k); b.title = v; b.setAttribute('aria-label', 'Fondo ' + v); return b; }));
$('grano2').oninput = e => ajustar({ grano:+e.target.value }); $('color').oninput = e => ajustar({ fondo:e.target.value }); $('luz').oninput = e => ajustar({ luz:+e.target.value }); $('brillo').oninput = e => ajustar({ brillo:+e.target.value }); $('formato').onclick = () => ajustar({ formato:aj.formato ? 0 : 1 });
const verLluvia = () => { $('lluvia').value = lluvia; $('lluviav').textContent = lluvia ? lluvia + ' %' : 'Sin sonido'; }; $('lluvia').oninput = e => { lluvia = +e.target.value; verLluvia(); }; $('lluvia').onchange = () => { guardar('lluvia', lluvia); siseo(); }; verLluvia();

/* ---------- modos y guía ---------- */
const TITULO = { antes:'t<b>V</b>nostalgia<b>S</b>', futbol:'t<b>V</b>fútbo<b>L</b>', hoy:'t<b>V</b>ho<b>Y</b>' };
const inicial = () => { const l = canalesDe(modo), g = leer('can_' + modo); return l.find(c => c.id === g) || (/^f?a\d{4}$/.test(g) ? canalAnio(modo, +g.slice(-4)) : null) || (modo === 'antes' ? canalAnio('antes', leer('anio', 2005)) : modo === 'hoy' ? l.find(c => c.ch === CUNA.ch) : l[0]); };
function ponerModo(m) { if (can) anotar(); modo = m; guardar('modo', m); B.dataset.modo = m; $('marca').innerHTML = TITULO[m]; for (const b of $('modos').children) b.setAttribute('aria-pressed', b.dataset.m === m); cargarAj(); ajustar(); if (B.classList.contains('pov')) Cuarto.poner($('pieza'), m);
  can = act = null; const c = inicial(); if (prendida) sintonizar(c); else { can = c; if (!c.cargar) { const l = cola(c), e = est[c.id], k = e ? l.findIndex(x => x.id === e.id) : -1; act = l[Math.max(0, k)] || null; desde = k >= 0 && !e.vivo ? e.t : 0; } pintar(); } }
$('modos').append(...Object.entries(MODOS).map(([k, v]) => { const b = boton(v, false, () => modo !== k && ponerModo(k)); b.dataset.m = k; return b; }));
let volver; async function guia(si = $('guia').hidden) {
  $('guia').hidden = !si; if (!si) return volver?.focus?.({ preventScroll:true }); $('ajustes').classList.remove('on'); volver = document.activeElement; pintarGuia();
  if (modo === 'futbol' && !partidos) { try { await cargarPartidos(); pintarGuia(); pintar(); } catch {} }
}
function pintarGuia() { let b0 = ''; const r = []; canalesDe(modo).forEach(c => { if (c.b !== b0) { b0 = c.b; const h = document.createElement('h3'); h.textContent = b0; r.push(h); }
    const on = c.id === can?.id, b = boton('', on, () => { guia(false); if (!on || !prendida) sintonizar(c); if (!prendida) prender(); }, 'gc'), n = document.createElement('b'), t = document.createElement('strong'), s = document.createElement('small');
    n.textContent = c.n; t.textContent = c.nom; const e = est[c.id], v = on ? act : e && c.items().find(x => x.id === e.id), k = c.items().length; s.textContent = v?.t || (k ? k + (k === 1 ? ' video' : modo === 'futbol' ? ' partidos' : ' videos') : 'Tocá para verlo'); b.append(n, t, s); r.push(b); });
  $('glista').replaceChildren(...r); const g = $('glista'), o = g.querySelector('[aria-pressed=true]') || g.querySelector('button'); if (o) { o.focus({ preventScroll:true }); g.scrollTop = o.offsetTop - g.offsetTop - g.clientHeight / 2; } }
$('gx').onclick = () => guia(false);
const verAj = () => { const p = $('ajustes'); p.classList.toggle('on'); guia.cerrada = $('guia').hidden = true; }; $('ax').onclick = verAj;

function boton(txt, on, f, cls) { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-pressed', on); b.onclick = f; if (cls) b.className = cls; return b; }
function pintar() {
<<<<<<< Updated upstream
  const n = todas().length, AN = anios(), paso1 = 270 / (AN.length - 1); $('cuenta').textContent = `${n} cintas, de ${DESDE} a ${HASTA}`; $('anio').textContent = anio;
  $('perilla').style.setProperty('--g', AN.indexOf(anio) * paso1 - 135 + 'deg'); $('marcas').replaceChildren(...AN.map((a, i) => { const s = document.createElement('span'), r = (i * paso1 - 225) * Math.PI / 180; s.textContent = String(a).slice(2); s.style.left = 50 + 45 * Math.cos(r) + '%'; s.style.top = 50 + 45 * Math.sin(r) + '%'; if (a === anio) s.className = 'on'; return s; }));
  if (act) { $('tit').textContent = act.t; $('det').textContent = act.prog ? [act.c, act.h, act.a, act.tanda ? 'tanda' : act.ids ? `${act.i + 1} de ${act.ids.length}` : ''].filter(Boolean).join(', ') : detalle(act); $('enyt').hidden = !act.id; $('caps').hidden = !(act.prog && act.ids?.length > 1); $('saltar').hidden = !prendida; $('enyt').href = 'https://www.youtube.com/watch?v=' + act.id; }
  $('acuerdo').disabled = !act?.id; $('acuerdo').setAttribute('aria-pressed', !!act && acuerdo.has(act.id));
  const foco = document.activeElement?.dataset?.f;
  $('casetes').replaceChildren(...AN.map(a => { const b = boton('', a === anio, () => irAnio(a), 'cas'), s = document.createElement('span'); s.textContent = a; b.append(s); b.dataset.f = 'a' + a; b.disabled = !cola(a).length && !canalesDe(a).length; b.title = cola(a).length + ' cintas'; return b; }));
  const gs = { todo:'Todo', ...GRUPOS, acuerdo:'Me acuerdo' };
  $('filtros').replaceChildren(...Object.entries(gs).map(([k, v]) => { const b = boton(v, k === grupo && !act?.prog, () => { if (act?.prog) { act = null; turno++; } grupo = k; if (k === 'todo' && (anio < DESDE || anio > HASTA)) return irAnio(2005); if (cola().length) { if (!act || !pasa(act)) paso(1); else pintar(); } else { const a = AN.find(x => cola(x).length); if (a) irAnio(a); else pintar(); } }); b.dataset.f = 'g' + k; b.disabled = k === 'acuerdo' && !acuerdo.size; return b; }));
  if (foco) document.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll:true });
  guia(); archivo();
}
function archivo() {
  const q = norm($('buscar').value.trim());
  const l = todas().filter(c => !q || norm([c.t, c.c, c.a, GRUPOS[c.g], MES[c.m]].join(' ')).includes(q));
=======
  const AN = aniosDe(modo), anio = can?.anio ?? (AN.includes(act?.a) ? act.a : AN[0]), paso1 = AN.length > 1 ? 270 / (AN.length - 1) : 0;
  $('cuenta').textContent = modo === 'antes' ? `${todas().length} cintas, de ${DESDE} a ${HASTA}` : modo === 'futbol' ? (partidos ? `${partidos.length} partidos enteros` : 'Partidos enteros') : `${canalesDe(modo).length} ${canalesDe(modo).length === 1 ? 'canal' : 'canales'}`;
  $('anio').textContent = can?.n ? 'C ' + can.n : anio ?? '';
  $('perilla').style.setProperty('--g', Math.max(0, AN.indexOf(anio)) * paso1 - 135 + 'deg'); $('marcas').replaceChildren(...AN.map((a, i) => { const s = document.createElement('span'), r = (i * paso1 - 225) * Math.PI / 180; s.textContent = String(a).slice(2); s.style.left = 50 + 45 * Math.cos(r) + '%'; s.style.top = 50 + 45 * Math.sin(r) + '%'; if (a === anio) s.className = 'on'; return s; }));
  $('tit').textContent = act ? titulo() : can ? can.nom : 'Elegí un canal'; $('det').textContent = [can && (can.n ? `Canal ${can.n}, ${can.nom}` : can.nom), act && detalle(act)].filter(Boolean).join(' · ');
  $('enyt').hidden = !act; if (act) $('enyt').href = 'https://www.youtube.com/watch?v=' + act.id; $('saltar').hidden = $('otro').hidden = !prendida || !act;
  $('acuerdo').hidden = modo !== 'antes'; $('acuerdo').disabled = !act; $('acuerdo').setAttribute('aria-pressed', !!act && acuerdo.has(act.id));
  const foco = document.activeElement?.dataset?.f; $('casetes').hidden = !AN.length;
  $('casetes').replaceChildren(...AN.map(a => { const b = boton('', a === can?.anio, () => { irAnio(a); if (!prendida) prender(); }, 'cas'), s = document.createElement('span'), k = cola(canalAnio(modo, a)).length; s.textContent = a; b.append(s); b.dataset.f = 'a' + a; b.disabled = !k; b.title = k + ' videos'; return b; }));
  if (foco) document.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll:true });
  $('archivo').hidden = modo !== 'antes'; if (modo === 'antes') archivo();
}
function archivo() {
  const q = norm($('buscar').value.trim()), l = todas().filter(c => !q || norm([c.t, c.c, c.a, GRUPOS[c.g], MES[c.m]].join(' ')).includes(q));
>>>>>>> Stashed changes
  const clave = c => orden === 's' ? c.s.slice(0, 7) : c.a + '-' + String(c.m).padStart(2, '0'), gr = {}; l.forEach(c => (gr[clave(c)] ??= []).push(c));
  const ks = Object.keys(gr).sort(); if (orden === 's') ks.reverse();
  $('lista').replaceChildren(...ks.map(k => { const sec = document.createElement('section'), h = document.createElement('h3'), sm = document.createElement('small'), ul = document.createElement('ul'), [a, m] = k.split('-');
    h.textContent = +m ? `${MES[+m]} de ${a}` : `${a}, sin mes`; sm.textContent = gr[k].length + (gr[k].length === 1 ? ' cinta' : ' cintas'); h.append(sm);
    gr[k].sort((x, y) => orden === 's' ? y.s.localeCompare(x.s) || x.a - y.a || x.m - y.m : x.d - y.d).forEach(c => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('strong'), d = document.createElement('small');
      b.className = 'it' + (anda(c) ? '' : ' rota'); n.textContent = c.a; t.textContent = c.t; d.textContent = [GRUPOS[c.g], detalle(c), orden === 's' ? `sumada el ${+c.s.slice(8)}/${+c.s.slice(5, 7)}` : '', anda(c) ? '' : 'sin señal'].filter(Boolean).join(' · ');
      b.append(n, t, d); b.onclick = () => { delete rotas[c.id]; guardar('rotas', rotas); const y = canalAnio('antes', c.a); sintonizar(y.items().some(x => x.id === c.id) ? y : canalesDe('antes').find(x => x.items().some(z => z.id === c.id)) || y, c); if (!prendida) prender(); scrollTo({ top:0, behavior:'smooth' }); }; li.append(b);
      if (mias.includes(c)) { const x = document.createElement('button'); x.className = 'sacar'; x.textContent = 'Sacar'; x.onclick = () => { mias = mias.filter(y => y !== c); guardar('mias', mias); pintar(); }; li.append(x); } ul.append(li); });
    sec.append(h, ul); return sec; }));
  if (!ks.length) $('lista').textContent = 'No hay nada con eso. Podés sumarlo acá abajo.';
}

$('prender').onclick = prender; $('toque').onclick = tocar; $('saltar').onclick = soltar; $('otro').onclick = () => paso(1); $('sillon').onclick = () => sillon(); $('perilla').onclick = () => giro(1);
$('perilla').addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > 5 && !giro.t) { giro(e.deltaY > 0 ? 1 : -1); giro.t = setTimeout(() => giro.t = 0, 250); } }, { passive:false });
<<<<<<< Updated upstream
const ACC = { cm:() => canal(-1), cp:() => canal(1), vm:() => volumen(-10), vp:() => volumen(10), fs:pantalla, am:() => giro(-1), ap:() => giro(1) };
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { saltos = 0; ACC[b.dataset.a](); } });
for (const b of $('caps').children) b.onclick = () => { saltos = 0; capitulo(b.dataset.n === 'azar' ? 'azar' : +b.dataset.n); };
$('acuerdo').onclick = () => { if (!act?.id) return; if (act.prog && !acuerdo.has(act.id) && !todas().some(c => c.id === act.id)) { mias.push({ id:act.id, t:act.t + (act.ids.length > 1 && !act.tanda ? ` (${act.i + 1})` : ''), a:act.a, m:0, d:0, c:act.c, g:act.tanda ? 'tanda' : act.lista ? 'series' : 'prog', s:hoy() }); guardar('mias', mias); } acuerdo.has(act.id) ? acuerdo.delete(act.id) : acuerdo.add(act.id); guardar('acuerdo', [...acuerdo]); if (grupo === 'acuerdo' && !acuerdo.size) grupo = 'todo'; pintar(); };
=======
const ACC = { cm:() => zap(-1), cp:() => zap(1), vm:() => volumen(-10), vp:() => volumen(10), fs:pantalla, am:() => giro(-1), ap:() => giro(1), gu:() => guia(), aj:verAj, pov:() => sillon() };
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { saltos = 0; ACC[b.dataset.a](); } });
$('abrirguia').onclick = () => guia();
$('acuerdo').onclick = () => { if (!act) return; acuerdo.has(act.id) ? acuerdo.delete(act.id) : acuerdo.add(act.id); guardar('acuerdo', [...acuerdo]); pintar(); };
>>>>>>> Stashed changes
$('orden').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; orden = b.dataset.o; for (const x of $('orden').children) x.setAttribute('aria-pressed', x === b); archivo(); };
$('buscar').oninput = archivo;
const op = (v, t) => new Option(t, v); $('fa').append(...Array.from({ length:new Date().getFullYear() - 1989 }, (_, i) => op(1990 + i, 1990 + i))); $('fa').value = 2005; $('fm').append(op(0, 'No sé'), ...MES.slice(1).map((m, i) => op(i + 1, m))); $('fg').append(...Object.entries(GRUPOS).map(([k, v]) => op(k, v)));
$('sumar').onsubmit = e => { e.preventDefault(); const id = $('fl').value.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?![\w-])/)?.[1];
  if (!id) return $('msg').textContent = 'Ese link no parece de un video de YouTube. Copialo desde el botón Compartir.';
  if (todas().some(c => c.id === id)) return $('msg').textContent = 'Ese video ya está en el archivo.';
  mias.push({ id, t:$('ft').value.trim(), a:+$('fa').value, m:+$('fm').value, d:0, c:'', g:$('fg').value, s:hoy() });
  guardar('mias', mias); $('fl').value = $('ft').value = ''; $('msg').textContent = 'Listo, ya está en el archivo.'; pintar(); };
<<<<<<< Updated upstream
$('copiar').onclick = async () => { const b = $('copiar'); try { if (!mias.length && !Object.keys(busq).length) b.textContent = 'Todavía no sumaste nada'; else { await navigator.clipboard.writeText(JSON.stringify({ mias, encontrados:busq })); b.textContent = 'Copiado'; } } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => b.textContent = 'Copiar lo mío', 2500); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return;
  const tv = document.fullscreenElement, k = e.key.toLowerCase();   // las flechas solo mandan en pantalla completa; si no, sirven para moverse por la página
  const f = { n:ACC.cp, p:ACC.cm, f:pantalla, ' ':e.target.closest('button,a') ? null : tocar, '+':ACC.vp, '-':ACC.vm }[k] || (tv && { arrowup:ACC.cp, arrowdown:ACC.cm, arrowright:() => giro(1), arrowleft:() => giro(-1) }[k]); if (f) { e.preventDefault(); saltos = 0; f(); } });
pintar(); setInterval(() => { if (!document.hidden) guia(); }, 3e5);
=======
$('copiar').onclick = async () => { const b = $('copiar'); try { if (!mias.length) b.textContent = 'Todavía no sumaste nada'; else { await navigator.clipboard.writeText(JSON.stringify(mias)); b.textContent = 'Copiado'; } } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => b.textContent = 'Copiar lo mío', 2500); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return; const k = e.key.toLowerCase();
  if (!$('guia').hidden) { const l = [...$('glista').querySelectorAll('button')], i = l.indexOf(document.activeElement);
    if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); l[(i + (k === 'arrowdown' ? 1 : -1) + l.length) % l.length]?.focus(); } else if (k === 'escape' || k === 'g' || k === 'contextmenu') { e.preventDefault(); guia(false); } if (k !== 'f') return; }
  if (/^\d$/.test(k)) return digito(k);
  const tv = document.fullscreenElement || B.classList.contains('pov'), btn = e.target.closest('button,a');   // las flechas solo mandan mirando la tele; si no, sirven para moverse por la página
  const f = { n:() => paso(1), p:() => paso(-1), f:pantalla, g:() => guia(), a:verAj, s:() => sillon(), i:() => graf(6000), ' ':btn ? null : tocar, '+':ACC.vp, '-':ACC.vm, channelup:ACC.cp, channeldown:ACC.cm, mediatracknext:() => paso(1), mediatrackprevious:() => paso(-1) }[k]
    || (tv && !btn && { arrowup:ACC.cp, arrowdown:ACC.cm, arrowright:() => paso(1), arrowleft:() => paso(-1), enter:() => guia() }[k]); if (f) { e.preventDefault(); saltos = 0; f(); } });
ponerModo(modo); if (leer('pov', false)) sillon(true);
window.TVN = { get act() { return act; }, get can() { return can; }, get listo() { return listo; }, est, sintonizar, canalesDe, graf, ponerModo, ajustar, guia };
>>>>>>> Stashed changes
}
