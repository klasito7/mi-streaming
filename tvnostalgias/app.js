{
const $ = i => document.getElementById(i), B = document.body;
const MES = ['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
let modo = MODOS[new URLSearchParams(location.search).get('m')] ? new URLSearchParams(location.search).get('m') : leer('modo', 'antes');
if (!leer('rotas2', 0)) { guardar('rotas', {}); guardar('rotas2', 1); }   // lo que quedó marcado con la versión anterior se vuelve a probar
let rotas = leer('rotas', {}), orden = 's', vol = leer('vol', 70), mudo = false, apagada = false, grafM = leer('graf', 'todo');   // rotas: id → cuándo falló
let yt = null, lista = false, prendida = false, can = null, act = null, saltos = 0, osdT, sigT, turno = 0;
// dónde quedó cada canal. Mientras la página está abierta el tiempo corre, como en la tele; si la cerraste, sigue donde lo dejaste
const est = leer('est', {}); for (const k in est) est[k].at = Date.now();
const anda = c => !rotas[c.id] || Date.now() - rotas[c.id] > 7 * 864e5;   // a la semana le da otra oportunidad
const cola = c => c.items().filter(anda);
const salida = () => apagada || mudo ? 0 : vol;   // volumen que sale por el parlante
const detalle = c => [c.c, c.a && c.g ? (c.d ? c.d + ' de ' : '') + (c.m ? MES[c.m].toLowerCase() + ' de ' : '') + c.a : c.a].filter(Boolean).join(', ');
const titulo = () => act?.t || yt?.getVideoData?.().title || can?.nom || '';

function osd(t, ms = 2500) { if (apagada) return; $('osd').textContent = t; $('osd').classList.add('on'); clearTimeout(osdT); osdT = setTimeout(() => $('osd').classList.remove('on'), ms); }
const cx = $('nieve').getContext('2d'), im = cx.createImageData(160, 120); let nieveOn = 0, nieva = false;
// lo que tapa los cambios: lluvia en Antes, pantalla negra en los otros dos
function tapa(ms) { nieveOn = performance.now() + ms; $('nieve').classList.add('on'); if (nieva) return; nieva = true; const f = t => {
  if (modo === 'antes') { for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } cx.putImageData(im, 0, 0); } else { cx.fillStyle = '#000'; cx.fillRect(0, 0, 160, 120); }
  if (t < nieveOn) requestAnimationFrame(f); else { nieva = false; $('nieve').classList.remove('on'); } }; f(0); }
{ const c = document.createElement('canvas'), n = c.width = c.height = 192, x = c.getContext('2d'), d = x.createImageData(n, n);   // la lluviecita: un dibujo de ruido que salta de lugar (no cuesta nada)
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 40 + Math.random() * 130; } x.putImageData(d, 0, 0); $('grano').firstElementChild.style.backgroundImage = `url(${c.toDataURL()})`; }
const destapar = ms => { nieveOn = performance.now() + ms; };

/* ---------- sintonía ---------- */
const enVivo = () => !!(act?.vivo || yt?.getVideoData?.().isLive);
let listo = null, desde = 0, tapando = null, carga = 0;
function anotar() { if (!can || !act) return; const ok = lista && listo === act.id; est[can.id] = { id:act.id, t:ok ? yt.getCurrentTime?.() || 0 : desde, d:(ok && yt.getDuration?.()) || largo(act), at:Date.now(), ...(enVivo() ? { vivo:1 } : {}) }; guardar('est', est); }
const rotulo = () => can.prog ? (can.tanda ? 'YA VOLVEMOS\nDESPUÉS DE LA TANDA' : `${can.canal.toUpperCase()}\n${can.h} ${can.nom.toUpperCase()}`) : (can.n ? 'CANAL ' + can.n : can.anio) + '\n' + can.nom.toUpperCase();
// Es televisión, como las series 24/7 de FUNVS: cada canal tiene su programación y corre por el reloj, la mires o no.
// Todos los aparatos que tengan las mismas listas ven lo mismo a la misma hora. Si no se sabe cuánto dura algo, se calcula.
// Quedan afuera los vivos, lo que elegís de una lista (c.libre) y El Quinto Escalón y Tres Acordes (c.cero): esos van siempre desde el principio.
const alVivo = c => modo === 'hoy' && !!c?.items()[0]?.vivo, esTele = c => !!c && !c.libre && !c.cero && !alVivo(c);
const DUR = leer('dur', {}), CALC = { tanda:240, celu:60, noti:1200, prog:1800, series:2400, futbol:900, velez:600, historia:600, chicos:600, motor:600 }; let durV = 0;   // DUR: cuánto dura cada video (segundos; -1 = YouTube no lo dice)
const largo = x => (x.g ? 0 : x.d) || Math.max(0, DUR[x.id] || 0), dura = x => largo(x) || x.dd || CALC[x.g] || (modo === 'futbol' ? 7200 : 1200);   // en las cintas del archivo, d es el día del mes
const sinMedir = c => conClave() && esTele(c) && modo !== 'futbol' ? c.items().filter(x => !x.vivo && !largo(x) && !DUR[x.id]).map(x => x.id).slice(0, 1000) : [];
async function medir(ids) {   // 1 unidad de cuota cada 50 videos, una sola vez por aparato; de paso saca los que ya no están
  try { for (let i = 0; i < ids.length; i += 50) { const t = ids.slice(i, i + 50), l = (await api('videos', { part:'contentDetails,status', id:t.join(',') })).items || [], h = new Map(l.map(v => [v.id, v]));
    t.forEach(id => { const v = h.get(id); DUR[id] = v && segs(v.contentDetails?.duration) || -1; if (!v || v.status?.embeddable === false) rotas[id] = Date.now(); }); durV++; } } catch {}
  guardar('dur', DUR); guardar('rotas', rotas); }
const hhmm = t => new Date(t).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hour12:false });
function alAireF(c, ahora = Date.now()) { const src = c.items(), v = durV + '/' + Object.keys(rotas).length, m = alAireF.m ??= new Map(); let g = m.get(c.id); if (g?.src !== src || g.v !== v) { const l = src.filter(anda); m.set(c.id, g = { src, v, l, tot:l.reduce((a, x) => a + dura(x), 0) }); } if (!g.l.length) return null; const l = g.l;
  let t = ahora / 1000 % g.tot, i = 0; while (t >= dura(l[i])) t -= dura(l[i++]); return { l, i, t, x:l[i], desde:ahora - t * 1000, hasta:ahora + (dura(l[i]) - t) * 1000, sig:l[(i + 1) % l.length] }; }
function sigueTele() { const g = alAireF(can); if (!g) return osd('SIN SEÑAL'); const k = g.l.findIndex(x => x.id === act?.id); if (g.i !== k && anda(g.x)) return ver(g.x, g.t < 90 ? 0 : g.t); for (let n = 1; n < g.l.length; n++) { const x = g.l[(k + n) % g.l.length]; if (anda(x)) return ver(x, 0); } }   // terminó un partido: sigue lo que toca
const despues = () => { const g = alAireF(can); if (g) osd(`DESPUÉS, ${hhmm(g.hasta)}\n${(g.sig.t || 'OTRO PARTIDO').toUpperCase()}`, 6000); };
const otroVideo = n => { if (modo === 'futbol' && esTele(can)) return despues(); if (can) can.libre = true; paso(n); };   // en la tele no se adelanta: se ve qué viene
let elegido;   // lo que elegiste de una lista: arranca desde el principio y sigue en orden
async function sintonizar(c, item) {
  if (apagada) encendida(true);
  anotar(); clearTimeout(sigT); grafOff(); const yo = ++turno; can = c; c.libre = !!item; elegido = item; act = null; saltos = 0; guardar('can_' + modo, c.id);
  if (c.cargar) { if (prendida) { tapa(60e3); listo = null; try { yt?.stopVideo?.(); } catch {} osd(rotulo() + (c.prog ? '\nBUSCANDO' : '\nBUSCANDO SEÑAL'), 60e3); } pintar();
    try { await c.cargar(); } catch (e) { if (yo !== turno) return; osd(c.prog || c.dia || c.noti ? e.message : 'SIN SEÑAL', 12e3); return pintar(); } if (yo !== turno) return; }
  const faltan = sinMedir(c); if (faltan.length) { if (prendida) { tapa(60e3); osd(rotulo() + '\nBUSCANDO SEÑAL', 60e3); } await Promise.race([medir(faltan), new Promise(k => setTimeout(k, 6000))]); if (yo !== turno) return; }   // para saber por dónde va
  const l = cola(c); if (!l.length) { osd('SIN SEÑAL', 6000); return pintar(); }
  if (!item && alVivo(c) && anda(c.items()[0])) return ver(c.items()[0], 0, true);
  if (!item && c.cero) return ver(alAireF(c).x, 0, true);
  if (esTele(c)) { const g = alAireF(c); if (anda(g.x)) return ver(g.x, g.t < 5 ? 0 : g.t, true); act = g.x; tapa(20e3); osd(rotulo(), 4000); return sigueTele(); }
  let i = c.azar ? Math.floor(Math.random() * l.length) : 0, t = 0; const e = est[c.id], k = e ? l.findIndex(x => x.id === e.id) : -1;
  if (item) i = Math.max(0, l.findIndex(x => x.id === item.id));
  else if (k >= 0) { i = k; t = e.vivo ? 0 : e.t + (Date.now() - e.at) / 1000; let d = e.d || l[i].d || 0; while (d && t > d - 3 && !e.vivo) { t -= d; i = (i + 1) % l.length; d = l[i].d || 0; if (!d) t = 0; } if (t < 3) t = 0; }
  ver(l[i], t, true);
}
function ver(v, t = 0, cambio) {
  clearTimeout(sigT); grafOff(); act = v; desde = t; listo = tapando = null; carga = Date.now(); pintar(); if (!prendida) return;
  tapa(20e3); if (cambio) { siseo(); osd(rotulo(), 4000); }
  if (lista) { yt.setVolume(0); yt.loadVideoById({ videoId:v.id, startSeconds:Math.floor(t) }); }
}
function paso(n) { if (!can) return; const l = cola(can); if (!l.length) return osd('SIN SEÑAL'); const i = act ? l.findIndex(c => c.id === act.id) : -1; if (can.noti && n > 0 && i === l.length - 1 && can.nt > 1) return irNoti(can, { tanda:(can.sel.tanda + 1) % can.nt }); if (esTele(can)) return sigueTele(); ver(l[i < 0 ? 0 : (i + n + l.length) % l.length]); }
function azar() { if (apagada) encendida(true); const l = can ? cola(can) : []; if (l.length) ver(l[Math.floor(Math.random() * l.length)]); }
function zap(n) { if (can?.prog) { const g = gCanales(can.anio); return aEstaHora(g[(g.indexOf(can.canal) + n + g.length) % g.length], can.anio); } const l = canalesDe(modo); if (!l.length) return; const i = l.findIndex(c => c.id === can?.id); sintonizar(l[i < 0 ? (n > 0 ? 0 : l.length - 1) : (i + n + l.length) % l.length]); }
function irAnio(a) { if (apagada) encendida(true); if (can?.prog) return aEstaHora(gCanales(a).includes(can.canal) ? can.canal : gCanales(a)[0], a); sintonizar(canalAnio(modo, a)); }
function giro(n) { if (can?.noti) { const l = can.anios(), i = l.indexOf(can.sel.a); return irNoti(can, { a:l[(i + n + l.length) % l.length], tanda:0 }); } const l = aniosDe(modo).filter(a => cola(canalAnio(modo, a)).length); if (!l.length) return; const i = l.indexOf(can?.anio ?? act?.a); irAnio(l[i < 0 ? 0 : (i + n + l.length) % l.length]); }
let num = '', numT; function digito(d) { num = (num + d).slice(-3); osd('CANAL ' + num + '_', 2000); clearTimeout(numT); numT = setTimeout(() => { const n = +num; num = ''; const l = canalesDe(modo), c = l.find(x => x.n === n); c ? sintonizar(c) : osd('CANAL ' + n + '\nSIN SEÑAL'); }, 1200); }

/* ---------- programación de El Trece, Telefe y los demás, por año, día y hora (guia.js) ---------- */
const normP = s => norm(s).replace(/[^a-z0-9/ ]+/g, ' ').replace(/ +/g, ' ').trim();
const ahoraDia = () => ['d', 's', 's', 's', 's', 's', 'sa'][new Date(Date.now() - 5 * 36e5).getDay()];   // hasta las 5 de la mañana sigue siendo la trasnoche de ayer
const hoy = () => { const h = new Date(), p = n => String(n).padStart(2, '0'); return `${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}`; };
const minutos = h => { const [a, b] = h.split(':'); return ((+a + 19) % 24) * 60 + +b; };   // el día de la tele empieza a las 5
let gCanal = leer('gcanal', 'El Trece'), gDia = ahoraDia(), busq = leer('busq', {});
const NUM = { 'América':8, 'Azul TV':9, 'TV Pública':10, 'Telefe':11, 'El Trece':12 };
const gCanales = a => Object.keys(GUIA).filter(c => GUIA[c][a]);
const anioAct = () => { const a = can?.anio ?? act?.a ?? leer('anio', 2005); return a >= DESDE && a <= HASTA ? a : 2005; };
const filas = (c, a, d) => GUIA[c]?.[a]?.[d] || [];
function alAire(c, a, d = ahoraDia()) { const f = filas(c, a, d), n = new Date(), m = minutos(n.getHours() + ':' + n.getMinutes()); return f.filter(x => minutos(x[0]) <= m).at(-1) || f.at(-1) || Object.values(GUIA[c][a])[0][0]; }
const base = p => p.split('|')[0], clave = p => normP(base(p)), GENERICO = /^(cine|dibujos|peliculas|tarde de|sabado de cine|domingos para)/;
// qué hay para un programa: lista entera, videos sueltos, lo ya buscado o lo que esté en el archivo
function fuente(p, a) {   // si de ese año no hay nada, vale la repetición: lo más nuevo de años anteriores
  const f = propia(p, a); if (NOTI.test(clave(p)) ? f?.ids?.some(id => ENTEROS.has(id)) : (f && (f.pl || f.ids.length)) || /showmatch/.test(clave(p))) return f;
  if (NOTI.test(clave(p))) { for (let n = 1; n < 14; n++) for (const y of [a - n, a + n]) { const g = propia(p, y); if (g?.ids?.some(id => ENTEROS.has(id))) return { ...g, rep:y }; } return f; }   // noticieros: si no hay de ese año, la emisión entera del año más cercano
  for (let y = a - 1; y >= 2000; y--) { const g = propia(p, y); if (g && (g.pl || g.ids.length)) return { ...g, rep:y }; } return f;
}
const NOTI = /notici|telenoche$|sintesis|medianoche|arriba argentinos/, NOTI_ES = { 'sintesis':'en sintesis', 'sintesis del mediodia':'en sintesis', 'noticiero trece':'telenoche', 'el noticiero del trece':'telenoche', 'el noticiero de santo':'el noticiero de santo' };   // los del 13 sin emisión propia usan otra del mismo canal
function propia(p, a) {
  const k = clave(p), k2 = NOTI_ES[k] || ALIAS[k] || k, L = LISTAS[k2]; if (L) return { pl:L[0], n:L[1], partes:L[2] === 'p' };
  const C = CONOCIDOS[k2] || {}, v = C[a] || C['*']; if (typeof v === 'string') return { pl:v };
  const ids = [...(v || [])]; if (k2.length > 2) CINTAS.filter(c => c.a === a && c.g !== 'tanda' && !c.x && (' ' + normP(c.t) + ' ').includes(' ' + (k2 === 'futbol de primera' ? k2 : k2.replace(/^(el|la|los) /, '')) + ' ')).forEach(c => ids.includes(c.id) || ids.push(c.id));
  const ent = ids.filter(id => ENTEROS.has(id)); if (ent.length) return { ids:ent };
  if (ids.length) return { ids }; const b = busq[k2 + '|' + a]; return b ? { ids:b, buscado:true } : null;
}
const etiqueta = (p, a) => { const f = fuente(p, a); if (f?.rep) return (NOTI.test(clave(p)) ? 'edición de ' : 'repetición de ') + f.rep; if (f?.pl) return f.n ? (f.n > 200 ? 'más de 200' : f.n) + (f.partes ? ' partes' : ' capítulos') : 'capítulos'; if (f?.ids.length) return f.ids.length + (f.ids.length === 1 ? ' video' : ' videos'); return GENERICO.test(clave(p)) || f ? 'tandas de la época' : 'se busca al tocarlo'; };
const tandas = (c, a) => { const l = CINTAS.filter(x => x.a === a && x.g === 'tanda' && anda(x)), m = l.filter(x => x.c === c || (c === 'El Trece' && x.c === 'Canal 13')); return (m.length ? m : l).map(x => x.id); };

async function buscar(p, a, c) {   // con la clave de YouTube de FUNVS; cada programa se busca una sola vez
  let key = ''; try { key = JSON.parse(localStorage.getItem('hub2'))?.key || ''; } catch {} if (!key) return { error:'FALTA LA CLAVE\nDE YOUTUBE EN FUNVS' };
  const q = new URLSearchParams({ part:'snippet', type:'video', videoEmbeddable:'true', maxResults:'15', regionCode:'AR', relevanceLanguage:'es', q:`${base(p)} ${c === 'El Trece' ? 'canal 13' : c} ${a}`, key });
  try { const d = new Date(Date.now() - 8 * 36e5).toISOString().slice(0, 10); let x = JSON.parse(localStorage.getItem('ytq') || 'null'); if (x?.d !== d) x = { d, u:0, by:{} }; x.u += 100; x.by.search = (x.by.search || 0) + 100; localStorage.setItem('ytq', JSON.stringify(x)); } catch {}   // suma al medidor de cuota de FUNVS
  let j; try { j = await (await fetch('https://www.googleapis.com/youtube/v3/search?' + q)).json(); } catch { return { error:'SIN INTERNET' }; }
  if (j.error) return { error:/quota/i.test(j.error.message) ? 'SE TERMINÓ LA CUOTA\nDE YOUTUBE DE HOY' : 'YOUTUBE NO DEJÓ BUSCAR' };
  const pal = clave(p).split(' ').filter(w => w.length > 3), l = (j.items || []).map(i => ({ id:i.id.videoId, t:normP(new DOMParser().parseFromString(i.snippet.title, 'text/html').body.textContent + ' ' + i.snippet.description) })).filter(v => pal.length ? pal.every(w => v.t.includes(w)) : v.t.includes(clave(p)));
  const otro = v => { const ys = v.t.match(/\b(19|20)\d\d\b/g); return ys && !ys.includes(String(a)); };   // dice otro año: no es de esta época
  const ids = [...l.filter(v => v.t.includes(a)), ...l.filter(v => !v.t.includes(a) && !otro(v))].slice(0, 8).map(v => v.id); busq[(ALIAS[clave(p)] || clave(p)) + '|' + a] = ids; guardar('busq', busq); return { ids };
}
window.leerLista = pl => prendida ? idsDeLista(pl, () => true) : [];
addEventListener('partidos', () => { if (modo === 'futbol') pintar(); });
const listasVistas = {}; let avisoListo; const reproductor = new Promise(ok => avisoListo = ok);   // las listas las lee el propio reproductor
async function idsDeLista(pl, sigo) { if (listasVistas[pl]) return listasVistas[pl]; await reproductor; const antes = (yt.getPlaylist?.() || []).join(); yt.cuePlaylist({ listType:'playlist', list:pl });
  for (let n = 0; n < 40; n++) { await new Promise(r => setTimeout(r, 250)); if (!sigo()) return []; const l = yt.getPlaylist?.() || []; if (l.length && l.join() !== antes) return listasVistas[pl] = [...l]; } return []; }
// un programa es un canal más: corre por el reloj, como todo lo demás
function programa(p, a, c, h) { const o = { id:['p', c, a, h, p].join('~'), prog:true, p, anio:a, canal:c, h, nom:base(p), ids:[], items:() => o.ids.map((id, i) => ({ id, t:o.nom + (o.ids.length > 1 && !o.tanda ? `, ${i + 1} de ${o.ids.length}` : ''), a, c, i })),
  async cargar() { if (o.ids.length) return; let f = fuente(p, a), error = ''; if (!f && !GENERICO.test(clave(p))) { const b = await buscar(p, a, c); error = b.error || ''; f = b.ids?.length ? b : null; }
    let ids = f?.pl ? await idsDeLista(f.pl, () => can === o) : f?.ids || []; ids = ids.filter(id => anda({ id })); o.azar = !f?.pl || /showmatch|policias/.test(clave(p)); o.lista = !!f?.pl;
    if (!ids.length) { ids = tandas(c, a); o.tanda = o.azar = true; } if (!ids.length) throw new Error(error || 'SIN SEÑAL'); o.ids = ids; } }; return o; }
const verPrograma = (p, a, c, h) => { if (apagada) encendida(true); gCanal = c; guardar('gcanal', c); sintonizar(programa(p, a, c, h)); if (!prendida) prender(); };
const tocaAhora = (c, a) => { const f = alAire(c, a), l = f[1].filter(p => fuente(p, a)), de = l.length ? l : f[1]; return [de[Math.floor(Math.random() * de.length)], f[0]]; };
function aEstaHora(c, a) { if (apagada) encendida(true); const [p, h] = tocaAhora(c, a); verPrograma(p, a, c, h); }   // lo que daban a esta hora
function grilla() {
  const si = modo === 'antes', anio = anioAct(); $('grilla').hidden = $('vivo').hidden = !si; if (!si) return; const l = gCanales(anio); $('grtit').textContent = 'Programación de ' + anio;
  const c = l.includes(gCanal) ? gCanal : l[0], foco = document.activeElement?.dataset?.f;
  const D = { s:'Lunes a viernes', sa:'Sábado', d:'Domingo' }, d = filas(c, anio, gDia).length ? gDia : Object.keys(D).find(k => filas(c, anio, k).length);
  const b = (t, on, f, id) => { const x = boton(t, on, f); x.dataset.f = id; return x; };
  $('gcan').replaceChildren(...l.map(x => b(x, x === c, () => { gCanal = x; guardar('gcanal', x); grilla(); }, 'c' + x)));
  $('gdias').replaceChildren(...Object.keys(D).filter(k => filas(c, anio, k).length).map(k => b(D[k], k === d, () => { gDia = k; grilla(); }, 'd' + k)));
  const al = d === ahoraDia() ? alAire(c, anio) : null;
  $('gfilas').replaceChildren(...filas(c, anio, d).map(f => { const li = document.createElement('li'), h = document.createElement('time'), w = document.createElement('div'); h.textContent = f[0]; if (f === al) { li.className = 'al'; h.append(Object.assign(document.createElement('small'), { textContent:'a esta hora' })); }
    f[1].forEach(p => { const x = document.createElement('button'), t = document.createElement('strong'), s = document.createElement('small'), nota = p.split('|')[1]; t.textContent = base(p); s.textContent = [nota, etiqueta(p, anio)].filter(Boolean).join(', '); x.append(t, s); x.dataset.f = 'p' + f[0] + p; x.className = fuente(p, anio) ? 'hay' : ''; x.setAttribute('aria-pressed', !!can?.prog && can.p === p && can.anio === anio && can.canal === c && can.h === f[0]); x.onclick = () => { verPrograma(p, anio, c, f[0]); scrollTo({ top:0, behavior:'smooth' }); }; w.append(x); }); li.append(h, w); return li; }));
  $('vivo').replaceChildren(Object.assign(document.createElement('span'), { textContent:'A esta hora en ' + anio }), ...l.slice(0, 5).map(x => { const y = b('', !!can?.prog && can.canal === x, () => aEstaHora(x, anio), 'v' + x), s = document.createElement('b'); s.textContent = x; y.append(s, ' ' + alAire(x, anio)[1].map(base).join(' / ')); return y; }));
  if (foco && !document.activeElement?.dataset?.f) document.querySelector(`[data-f="${CSS.escape(foco)}"]`)?.focus({ preventScroll:true });
}

/* ---------- el video, sin nada de YouTube ----------
   1) El reproductor es más alto que la pantalla: el título, el logo y la barra quedan afuera del recorte.  2) Los toques no le llegan.
   3) Todo cambio pasa tapado hasta que hay imagen.  4) Corta un segundo antes del final, sin videos sugeridos.  5) No hay pausa: si algo lo frena, sigue solo. */
function estado(n) {
  if (!act) return;
  if (n === 1) { saltos = 0; racha = []; sinSub(); $('tubo').classList.add('anda'); if (listo !== act.id && tapando !== act.id) { const id = act.id; tapando = id; setTimeout(() => { if (act?.id !== id) return; listo = id; tapando = null; sinSub(); yt.unMute?.(); yt.setVolume(salida()); destapar(250); if (!act.t) pintar(); }, 900); } }
  if (n === 2 && !suelta) setTimeout(() => { if (yt.getPlayerState?.() === 2 && !suelta) yt.playVideo(); }, 150);
  if (n === 0 && listo !== act.id && desde > 20 && esTele(can)) return sigueTele();
  if (n === 0 && listo === act.id) { const d = yt.getDuration?.() || 0, t = yt.getCurrentTime?.() || 0;
    if (d > 20 && t < d - 8 && (sigue[act.id] = (sigue[act.id] || 0) + 1) < 3) return ver(act, t);   // se cortó antes de terminar: sigue el mismo, desde ahí
    listo = null; tapa(20e3); paso(1); }
}
let mitad = null, vivoT = 0, fin = null; const sigue = {}; let racha = [];
setInterval(() => { if (!lista || !act || suelta) return; const s = yt.getPlayerState?.();
  if (listo !== act.id) { if (prendida && Date.now() - carga > 9000 && s !== 1 && s !== 3 && !$('nieve').dataset.aviso) { $('nieve').dataset.aviso = 1; osd('TOCÁ LA PANTALLA', 6000); } return; }
  delete $('nieve').dataset.aviso; const d = yt.getDuration?.() || 0, t = yt.getCurrentTime?.() || 0;
  if (act.sd && d > 5 && d < 2700 && Date.now() - carga > 2500 && yt.getVideoData?.().video_id === act.id) { rotas[act.id] = Date.now(); guardar('rotas', rotas); return paso(1); }   // era un resumen, no un partido entero
  if (enVivo()) { if (Date.now() - vivoT > 6e5) { vivoT = Date.now(); graf(); } return; }
  if (d > 5 && !largo(act) && yt.getVideoData?.().video_id === act.id) { DUR[act.id] = Math.round(d); durV++; guardar('dur', DUR); }   // sin clave se aprende mirando
  if (d > 12 && t >= d / 2 && t < d / 2 + 20 && mitad !== can.id + act.id) { mitad = can.id + act.id; graf(); }   // "Estás viendo", a la mitad del video
  // por terminar: solo tapa. El que pasa al siguiente es el final de verdad (estado 0), así un anuncio o un dato viejo de YouTube no corta nada
  if (d > 5 && d - t < 1.1 && Date.now() - carga > 2500 && yt.getVideoData?.().video_id === act.id) { if (fin?.id !== act.id) { fin = { id:act.id, at:Date.now(), d }; tapa(6000); } else if (Date.now() - fin.at > 4000 && d === fin.d) { fin = null; listo = null; tapa(20e3); paso(1); } } else if (fin?.id === act.id) { fin = null; destapar(0); } }, 250);
setInterval(() => { if (lista && listo === act?.id) anotar(); }, 10e3); addEventListener('pagehide', anotar);
let suelta = 0, grafT;
function graf(ms = 10e3) { if (apagada || !act || grafM !== 'todo') return; $('ptit').textContent = titulo(); $('osd').classList.remove('on'); $('placa').classList.add('on'); clearTimeout(grafT); grafT = setTimeout(grafOff, ms); }
function grafOff() { clearTimeout(grafT); $('placa').classList.remove('on'); }
function tocar() { if (apagada) return encender(); if (!lista) return; if (yt.getPlayerState?.() !== 1) yt.playVideo(); if (listo === act?.id) graf(6000); controles(); }
function soltar() { clearTimeout(suelta); $('tubo').classList.remove('anda'); destapar(0); osd('TOCÁ EL VIDEO', 3000); suelta = setTimeout(() => { suelta = 0; $('tubo').classList.add('anda'); }, 15000); }
function fallo(e) {   // borrado, privado o que no deja verse afuera de YouTube
  if (!act) return; if ((sigue[act.id] = (sigue[act.id] || 0) + 1) < ([100, 101, 150].includes(e.data) ? 2 : 3)) return ver(act, listo === act.id ? yt.getCurrentTime?.() || desde : desde);   // tropezón del reproductor: reintenta el mismo video
  const id = act.id, l0 = can.items(), i0 = l0.findIndex(c => c.id === id); if ([100, 101, 150].includes(e.data)) { rotas[id] = Date.now(); racha.push(id); guardar('rotas', rotas); }
  tapa(20e3); osd('SIN SEÑAL', 1600); if (++saltos > 8) { racha.forEach(x => delete rotas[x]); racha = []; guardar('rotas', rotas); return osd('SIN SEÑAL\nPROBÁ OTRO CANAL', 8000); }   // si fallan todos seguidos el problema es YouTube o internet: no se marca ninguno
  sigT = setTimeout(() => { const g = esTele(can) && alAireF(can); if (g && g.x.id !== id && anda(g.x)) return ver(g.x, g.t); const s = [...l0.slice(i0 + 1), ...l0.slice(0, Math.max(0, i0))].find(c => c.id !== id && anda(c)); s ? ver(s) : osd('SIN SEÑAL\nPROBÁ OTRO CANAL', 8000); }, 1200);
}
async function prender() {
  if (prendida) return; if (esTele(can)) act = null; $('prender').hidden = true; prendida = true; tapa(60e3); osd('CARGANDO', 9000);
  window.onYouTubeIframeAPIReady = () => { const v = act; yt = new YT.Player('yt', { host:'https://www.youtube-nocookie.com', ...(v ? { videoId:v.id } : {}), playerVars:{ autoplay:1, controls:0, disablekb:1, fs:0, iv_load_policy:3, playsinline:1, rel:0, cc_load_policy:0, hl:'es', origin:location.origin, ...(v && desde ? { start:Math.floor(desde) } : {}) },
    events:{ onReady:() => { lista = true; avisoListo(); yt.setVolume(0); if (!act) return; carga = Date.now(); if (!v || yt.getVideoData?.().video_id !== act.id) yt.loadVideoById({ videoId:act.id, startSeconds:Math.floor(desde) }); yt.playVideo(); }, onStateChange:e => estado(e.data), onError:fallo, onApiChange:sinSub } }); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { osd('SIN INTERNET', 6000); prendida = false; destapar(0); $('prender').hidden = false; s.remove(); }; document.head.append(s);
  if (!act) sintonizar(can, elegido); else osd(rotulo(), 5000);
}
const info = () => { if (grafM === 'todo') return graf(6000); if (act) osd(`${rotulo()}\n${titulo().toUpperCase()}`, 6000); };   // si lo pedís con el control, lo dice igual aunque el grafismo esté apagado
function encendida(si) { apagada = !si; B.classList.toggle('apagada', apagada); }
function apagar() { anotar(); grafOff(); $('osd').classList.remove('on'); encendida(false); try { yt?.setVolume?.(0); } catch {} }   // como una tele de verdad: la emisión sigue aunque no la estés mirando
function encender() { if (!prendida) return prender(); encendida(true); const s = lista && yt.getPlayerState?.(); if (can && (!act || ![1, 3].includes(s))) return sintonizar(can); if (listo === act?.id) yt.setVolume(salida()); osd(rotulo(), 4000); }
function silencio() { mudo = !mudo; if (lista && listo === act?.id) yt.setVolume(salida()); osd(mudo ? 'MUDO' : 'VOL ' + '|'.repeat(vol / 10) + '.'.repeat(10 - vol / 10)); }
function volumen(n) { mudo = false; vol = Math.max(0, Math.min(100, vol + n)); guardar('vol', vol); if (lista) { yt.unMute(); if (listo === act?.id) yt.setVolume(salida()); } osd('VOL ' + '|'.repeat(vol / 10) + '.'.repeat(10 - vol / 10)); }
function sinSub() { for (const m of ['captions', 'cc']) { try { yt.setOption(m, 'track', {}); } catch {} try { yt.unloadModule(m); } catch {} } }
// sonido de la lluvia (arranca en silencio)
let lluvia = leer('lluvia', 0), ac;
function siseo() { if (!lluvia || modo !== 'antes') return; try { ac ??= new AudioContext(); ac.resume(); const n = ac.sampleRate * .4 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .1 * (lluvia / 100) ** 1.5; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch {} }

/* ---------- pantalla completa y sillón ---------- */
async function pantalla() { if (document.fullscreenElement) return document.exitFullscreen(); try { await $('pieza').requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => {}); } catch { osd('NO SE PUEDE ACÁ'); } }
function sillon(si = !B.classList.contains('pov')) { B.classList.toggle('pov', si); if (!Objetos.tema) { guardar('pov', si); if (parent !== window) try { parent.Nostalgia?.solo(si); } catch {} } $('sillon').setAttribute('aria-pressed', si); if (si) { Cuarto.poner($('pieza'), modo); scrollTo(0, 0); } controles(); }
let uiT; function controles() { $('pieza').classList.add('ui'); clearTimeout(uiT); uiT = setTimeout(() => { if (!$('pieza').querySelector('#panel:focus-within,#panel:hover') && !Control.enUso()) $('pieza').classList.remove('ui'); }, 3500); }
$('pieza').addEventListener('pointermove', controles); addEventListener('keydown', controles);
document.addEventListener('fullscreenchange', () => { document.querySelector('[data-a=fs]').textContent = document.fullscreenElement ? 'Salir' : 'Pantalla completa'; });
const reloj = () => { const h = new Date(); $('hora').textContent = h.toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' }); $('fecha').textContent = h.toLocaleDateString('es-AR', { weekday:'long', day:'numeric', month:'long' }); }; reloj(); setInterval(reloj, 1000);

/* ---------- ajustes: se guardan por modo ---------- */
const TELES = { plata:'Plateado', negro:'Negro con perilla', madera:'De madera', blanca:'Blanca de cocina', lcd:'LCD con pie', led:'LED con patitas', pared:'Colgada en la pared' }, CHATAS = ['lcd', 'led', 'pared'];
const DE = { antes:{ tele:'plata', fondo:ABUELA }, futbol:{ tele:'lcd', fondo:ABUELA }, hoy:{ tele:'lcd', fondo:ABUELA } };
if (!leer('abuela', 0)) { for (const m of Object.keys(MODOS)) { const a = leer('aj_' + m, null); if (a) guardar('aj_' + m, { ...a, fondo:ABUELA }); } guardar('abuela', 1); }   // una sola vez: pasa todo al cuarto nuevo; después manda lo que elijas
const FONDOS = { [ABUELA]:'Casa de la abuela', '#0b2f86':'Azul', '#4f8fc9':'Celeste', '#2b2f3a':'Gris', '#0a0b0f':'Negro', '#e7dfcf':'Crema', '#2f5d4a':'Verde', '#7a2e2e':'Bordó' };
let aj; const cargarAj = () => { aj = { luz:100, brillo:100, grano:40, formato:0, ...DE[modo], ...leer('aj_' + modo, modo === 'antes' && leer('tele') ? { tele:leer('tele') } : {}) }; if (!TELES[aj.tele]) aj.tele = DE[modo].tele; };
function ajustar(c = {}) { Object.assign(aj, c); guardar('aj_' + modo, aj); B.dataset.tele = aj.tele; const chata = CHATAS.includes(aj.tele); B.classList.toggle('chata', chata);
  const s = $('pieza').style; s.setProperty('--fondo', aj.fondo); s.setProperty('--sombra', 1 - aj.luz / 100); s.setProperty('--oscuro', 1 - aj.brillo / 100);
  // ancho del video dentro de la pantalla: 4:3 en una tele chata va con franjas a los costados; "llenar" lo agranda
  s.setProperty('--vw', (chata ? (modo === 'antes') === !aj.formato ? 75 : 100 : aj.formato ? 133.4 : 100) + '%');
  for (const b of $('modelo').children) b.setAttribute('aria-pressed', b.dataset.m === aj.tele); for (const b of $('fondos').children) if (b.dataset.c) b.setAttribute('aria-pressed', b.dataset.c === aj.fondo);
  $('color').value = aj.fondo; $('grano2').value = aj.grano; $('granov').textContent = aj.grano ? aj.grano + ' %' : 'Sin lluvia'; const gr = modo === 'antes' || !chata; $('gra').hidden = !gr; $('grano').hidden = !gr || !aj.grano; s.setProperty('--grano', aj.grano / 100); $('luz').value = aj.luz; $('luzv').textContent = aj.luz + ' %'; $('brillo').value = aj.brillo; $('brillov').textContent = aj.brillo + ' %'; $('formato').setAttribute('aria-pressed', !!aj.formato); $('llu').hidden = modo !== 'antes'; }
$('modelo').append(...Object.entries(TELES).map(([k, v]) => { const b = boton(v, false, () => ajustar({ tele:k })); b.dataset.m = k; return b; }));
$('fondos').prepend(...Object.entries(FONDOS).map(([k, v]) => { const b = boton('', false, () => { ajustar({ fondo:k }); if (B.classList.contains('pov')) Cuarto.poner($('pieza'), modo); }, 'muestra'); b.dataset.c = k; b.style.setProperty('--c', k); b.title = v; b.setAttribute('aria-label', 'Fondo ' + v); return b; }));
$('grano2').oninput = e => ajustar({ grano:+e.target.value }); $('color').oninput = e => { ajustar({ fondo:e.target.value }); if (B.classList.contains('pov')) Cuarto.poner($('pieza'), modo); }; $('luz').oninput = e => ajustar({ luz:+e.target.value }); $('brillo').oninput = e => ajustar({ brillo:+e.target.value }); $('formato').onclick = () => ajustar({ formato:aj.formato ? 0 : 1 });
const verLluvia = () => { $('lluvia').value = lluvia; $('lluviav').textContent = lluvia ? lluvia + ' %' : 'Sin sonido'; }; $('lluvia').oninput = e => { lluvia = +e.target.value; verLluvia(); }; $('lluvia').onchange = () => { guardar('lluvia', lluvia); siseo(); }; verLluvia();

/* ---------- modos y guía ---------- */
const TITULO = { antes:'t<b>V</b>nostalgia<b>S</b>', futbol:'t<b>V</b>fútbo<b>L</b>', hoy:'t<b>V</b>ho<b>Y</b>' };
const inicial = () => { const l = canalesDe(modo), g = leer('can_' + modo); if (modo === 'antes' && /^p~/.test(g)) { const [, c, a, h, p] = g.split('~'); if (GUIA[c]?.[a]) return programa(p, +a, c, h); } return l.find(c => c.id === g) || (/^f?a\d{4}$/.test(g) ? canalAnio(modo, +g.slice(-4)) : null) || (modo === 'antes' ? canalAnio('antes', leer('anio', 2005)) : modo === 'hoy' ? l.find(c => c.ch === CUNA.ch) : l[0]); };
function ponerModo(m) { if (can) anotar(); modo = m; guardar('modo', m); B.dataset.modo = m; $('marca').innerHTML = TITULO[m]; for (const b of $('modos').children) b.setAttribute('aria-pressed', b.dataset.m === m); cargarAj(); ajustar(); if (B.classList.contains('pov')) Cuarto.poner($('pieza'), m);
  can = act = null; const c = inicial(); if (prendida) sintonizar(c); else { can = c; const g = !c.cargar && esTele(c) && alAireF(c); if (g) { act = g.x; desde = g.t; } else if (!c.cargar) { const l = cola(c), e = est[c.id], k = e ? l.findIndex(x => x.id === e.id) : -1; act = l[Math.max(0, k)] || null; desde = k >= 0 && !e.vivo ? e.t : 0; } pintar(); } }
$('modos').append(...Object.entries(MODOS).map(([k, v]) => { const b = boton(v, false, () => modo !== k && ponerModo(k)); b.dataset.m = k; return b; }));
let volver; async function guia(si = $('guia').hidden) {
  $('guia').hidden = !si; if (!si) return volver?.focus?.({ preventScroll:true }); $('ajustes').classList.remove('on'); volver = document.activeElement; pintarGuia();
  if (modo === 'futbol' && !partidos) { try { await cargarPartidos(); pintarGuia(); pintar(); } catch {} }
}
function pintarGuia() { let b0 = ''; const r = []; if (modo === 'antes') { const a = anioAct(), h = document.createElement('h3'); h.textContent = 'A esta hora en ' + a; r.push(h, ...gCanales(a).sort((x, y) => NUM[x] - NUM[y]).map(c => { const b = boton('', !!can?.prog && can.canal === c, () => { guia(false); aEstaHora(c, a); }, 'gc'), n = document.createElement('b'), t = document.createElement('strong'), s = document.createElement('small'), f = alAire(c, a); n.textContent = NUM[c]; t.textContent = f[1].map(base).join(' / '); s.textContent = `${c}, ${f[0]}`; b.append(n, t, s); return b; })); }
  canalesDe(modo).forEach(c => { if (c.b !== b0) { b0 = c.b; const h = document.createElement('h3'); h.textContent = b0; r.push(h); }
    const on = c.id === can?.id, b = boton('', on, () => { guia(false); if (!on || !prendida) sintonizar(c); if (!prendida) prender(); }, 'gc'), n = document.createElement('b'), t = document.createElement('strong'), s = document.createElement('small');
    n.textContent = c.n; t.textContent = c.nom; const e = est[c.id], v = on ? act : !c.cero && e && c.items().find(x => x.id === e.id), k = c.items().length; const al = esTele(c) ? alAireF(c) : null; s.textContent = al ? (al.x.t ? `${al.x.t}, desde las ${hhmm(al.desde)}` : `${c.tv ? `Programa ${al.i + 1} de ${al.l.length}` : 'Partido en juego'}, desde las ${hhmm(al.desde)}`) : v?.t || (k ? k + (k === 1 ? ' video' : modo === 'futbol' ? ' partidos' : ' videos') : 'Tocá para verlo'); b.append(n, t, s); r.push(b); });
  $('glista').replaceChildren(...r); const g = $('glista'), o = g.querySelector('[aria-pressed=true]') || g.querySelector('button'); if (o) { o.focus({ preventScroll:true }); g.scrollTop = o.offsetTop - g.offsetTop - g.clientHeight / 2; } }
$('gx').onclick = () => guia(false);
const verAj = () => { const p = $('ajustes'); p.classList.toggle('on'); guia.cerrada = $('guia').hidden = true; }; $('ax').onclick = verAj;

/* ---------- El Quinto Escalón: elegir el año de subida y la batalla ---------- */
let baClave = ''; const BA_MAX = 400;
const irQuinto = (a, item) => { const c = ANTES.find(x => x.id === 'tquinto' + (a || '')); if (!c) return; sintonizar(c, item); if (!prendida) prender(); };
function batallas() {
  const si = modo === 'antes' && !!can?.quinto; $('batallas').hidden = !si; if (!si) return;
  const l = quintoYa(), a = can.anioQ || 0, q = norm($('babuscar').value).trim(), k = [l.length, a, q].join('|');
  $('babuscar').hidden = !l.length;
  if (k !== baClave) { baClave = k; const foco = document.activeElement?.dataset?.f, de = x => !a || anioDe(x) === a, v = l.filter(x => de(x) && q.split(' ').every(w => norm(x.t).includes(w)));
    $('baanios').replaceChildren(...(l.length ? [0, ...aniosQuinto()] : []).map(y => { const b = boton(y ? String(y) : 'Todos', y === a, () => irQuinto(y)); b.dataset.f = 'q' + y; return b; }));
    $('banota').textContent = !l.length ? (conClave() ? 'Buscando la lista de batallas…' : 'Para elegir por año hace falta la clave de YouTube de FUNVS en este aparato.') : !v.length ? `No hay batallas con "${$('babuscar').value.trim()}"${a ? ' en ' + a + '. Probá con Todos' : ''}.` : `${v.length} ${v.length === 1 ? 'batalla' : 'batallas'}${a ? ' de ' + a : ''}${v.length > BA_MAX ? `. Se ven las primeras ${BA_MAX}: elegí un año o buscá` : ''}`;
    $('balista').replaceChildren(...v.slice(0, BA_MAX).map(x => { const b = boton('', false, () => { irQuinto(anioDe(x), x); scrollTo({ top:0, behavior:'smooth' }); }), t = document.createElement('strong'), s = document.createElement('small'); t.textContent = x.t; s.textContent = `Subida el ${dma(x.y)}${x.d ? `, ${Math.max(1, Math.round(x.d / 60))} min` : ''}`; b.append(t, s); b.dataset.id = x.id; return b; }));
    if (foco?.[0] === 'q') document.querySelector(`#baanios [data-f="${foco}"]`)?.focus({ preventScroll:true }); }
  for (const b of $('balista').children) b.setAttribute('aria-pressed', b.dataset.id === act?.id);
}
$('babuscar').oninput = batallas;

/* ---------- noticieros: elegir canal, año de subida, largos o recortes, y la tanda de 3 horas ---------- */
const irNoti = (c, sel, item) => { c.elegir(sel); c.l = []; c.nt = 0; sintonizar(c, item); if (!prendida) prender(); };
const opcion = (cont, l) => { const f = document.activeElement?.dataset?.f; $(cont).replaceChildren(...l.map(([k, t, on, fn, no]) => { const b = boton(t, on, fn); b.dataset.f = cont + k; if (no) { b.disabled = true; b.title = 'Sin videos'; } return b; })); if (f?.startsWith(cont)) [...$(cont).children].find(b => b.dataset.f === f)?.focus({ preventScroll:true }); };
const enHoras = s => s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min' : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`.replace(/ 0 min$/, '').replace(/(\d+) h 60 min/, (_, h) => +h + 1 + ' h');
function noticieros() {
  const c = can?.noti ? can : null, si = modo === 'antes' && (!!c || can?.b === 'Noticias'); $('noticieros').hidden = !si; if (!si) return;
  opcion('ncanal', NOTIS_TV.map(x => [x.clave, x.corto, x === c, () => irNoti(x, {})]));
  for (const i of ['nanio', 'ntipo', 'ntanda', 'nlista']) $(i).hidden = !c; if (!c) { $('nnota').textContent = 'Elegí un canal para ver lo que subió a YouTube, año por año.'; return; }
  const s = c.sel; opcion('nanio', c.anios().map(a => [a, String(a), a === s.a, () => irNoti(c, { a, tanda:0 }), c.vacio(a)]));
  opcion('ntipo', Object.entries(TIPOS_N).map(([k, t]) => [k, t, k === (c.l.length ? c.real : s.tipo), () => irNoti(c, { tipo:k, tanda:0 })]));
  opcion('ntanda', Array.from({ length:c.nt }, (_, i) => [i, 'Tanda ' + (i + 1), i === s.tanda, () => irNoti(c, { tanda:i })]));
  $('nnota').textContent = c.l.length ? `${c.l.length} ${c.l.length === 1 ? 'video' : 'videos'}, ${enHoras(c.l.reduce((a, x) => a + x.d, 0))} seguidas. ${c.real !== s.tipo ? `De ${s.a} solo hay ${c.real === 'medium' ? 'recortes' : 'largos'}. ` : ''}El año es el de la subida: puede haber material más viejo.` : c.error ? c.error.replace('\n', ' ').toLowerCase().replace(/^./, x => x.toUpperCase()).replace('youtube', 'YouTube').replace('funvs', 'FUNVS') + '.' : !conClave() ? 'Hace falta la clave de YouTube de FUNVS en este aparato.' : c.vacio(s.a) ? `No hay nada subido en ${s.a}. Probá con otro año.` : prendida ? 'Buscando. La primera vez tarda un poco; después queda guardado.' : 'Prendé la tele para buscar este año.';
  $('nlista').replaceChildren(...c.l.map(x => { const b = boton('', x.id === act?.id, () => { sintonizar(c, x); if (!prendida) prender(); scrollTo({ top:0, behavior:'smooth' }); }), t = document.createElement('strong'), m = document.createElement('small'); t.textContent = x.t; m.textContent = `Subido el ${dma(x.y)}, ${enHoras(x.d)}`; b.append(t, m); return b; }));
}

function boton(txt, on, f, cls) { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-pressed', on); b.onclick = f; if (cls) b.className = cls; return b; }
function pintar() {
  batallas(); noticieros();
  const AN = aniosDe(modo), anio = can?.anio ?? (AN.includes(act?.a) ? act.a : AN[0]), paso1 = AN.length > 1 ? 270 / (AN.length - 1) : 0;
  $('cuenta').textContent = modo === 'antes' ? `${todas().length} cintas, de ${DESDE} a ${HASTA}` : modo === 'futbol' ? (partidos ? `${partidos.length} partidos enteros` : 'Partidos enteros') : `${canalesDe(modo).length} ${canalesDe(modo).length === 1 ? 'canal' : 'canales'}`;
  $('azar').hidden = !prendida || !act || modo === 'futbol'; $('otro').hidden = !prendida || !act; $('otro').textContent = modo === 'futbol' ? 'Qué viene después' : 'Siguiente video'; $('anio').textContent = can?.n ? 'C ' + can.n : anio ?? '';
  $('perilla').style.setProperty('--g', Math.max(0, AN.indexOf(anio)) * paso1 - 135 + 'deg'); $('marcas').replaceChildren(...AN.map((a, i) => { const s = document.createElement('span'), r = (i * paso1 - 225) * Math.PI / 180; s.textContent = String(a).slice(2); s.style.left = 50 + 45 * Math.cos(r) + '%'; s.style.top = 50 + 45 * Math.sin(r) + '%'; if (a === anio) s.className = 'on'; return s; }));
  $('tit').textContent = act ? titulo() : can ? can.nom : 'Elegí un canal'; $('det').textContent = [can?.prog && can.tanda ? 'Tanda' : '', can && (can.prog ? can.h : can.n ? `Canal ${can.n}, ${can.nom}` : can.nom), act && detalle(act)].filter(Boolean).join(' · ');
  $('enyt').hidden = !act; if (act) $('enyt').href = 'https://www.youtube.com/watch?v=' + act.id; $('saltar').hidden = !prendida || !act;
  $('acuerdo').hidden = modo !== 'antes'; $('acuerdo').disabled = !act; $('acuerdo').setAttribute('aria-pressed', !!act && acuerdo.has(act.id));
  const foco = document.activeElement?.dataset?.f; $('casetes').hidden = !AN.length;
  $('casetes').replaceChildren(...AN.map(a => { const b = boton('', a === can?.anio, () => { irAnio(a); if (!prendida) prender(); }, 'cas'), s = document.createElement('span'), k = cola(canalAnio(modo, a)).length; s.textContent = a; b.append(s); b.dataset.f = 'a' + a; b.disabled = !k; b.title = k + ' videos'; return b; }));
  if (foco) document.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll:true });
  $('archivo').hidden = modo !== 'antes'; grilla(); if (modo === 'antes') archivo();
}
function archivo() {
  const q = norm($('buscar').value.trim()), l = todas().filter(c => !q || norm([c.t, c.c, c.a, GRUPOS[c.g], MES[c.m]].join(' ')).includes(q));
  const clave = c => orden === 's' ? c.s.slice(0, 7) : c.a + '-' + String(c.m).padStart(2, '0'), gr = {}; l.forEach(c => (gr[clave(c)] ??= []).push(c));
  const ks = Object.keys(gr).sort(); if (orden === 's') ks.reverse();
  $('lista').replaceChildren(...ks.map(k => { const sec = document.createElement('section'), h = document.createElement('h3'), sm = document.createElement('small'), ul = document.createElement('ul'), [a, m] = k.split('-');
    h.textContent = +m ? `${MES[+m]} de ${a}` : `${a}, sin mes`; sm.textContent = gr[k].length + (gr[k].length === 1 ? ' cinta' : ' cintas'); h.append(sm);
    gr[k].sort((x, y) => orden === 's' ? y.s.localeCompare(x.s) || x.a - y.a || x.m - y.m : x.d - y.d).forEach(c => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('strong'), d = document.createElement('small');
      b.className = 'it' + (anda(c) ? '' : ' rota'); n.textContent = c.a; t.textContent = c.t; d.textContent = [GRUPOS[c.g], detalle(c), orden === 's' ? `sumada el ${+c.s.slice(8)}/${+c.s.slice(5, 7)}` : '', anda(c) ? '' : 'sin señal'].filter(Boolean).join(' · ');
      b.append(n, t, d); b.onclick = () => { if (apagada) encendida(true); delete rotas[c.id]; guardar('rotas', rotas); const y = canalAnio('antes', c.a); sintonizar(y.items().some(x => x.id === c.id) ? y : canalesDe('antes').find(x => x.items().some(z => z.id === c.id)) || y, c); if (!prendida) prender(); scrollTo({ top:0, behavior:'smooth' }); }; li.append(b);
      if (mias.includes(c)) { const x = document.createElement('button'); x.className = 'sacar'; x.textContent = 'Sacar'; x.onclick = () => { mias = mias.filter(y => y !== c); guardar('mias', mias); pintar(); }; li.append(x); } ul.append(li); });
    sec.append(h, ul); return sec; }));
  if (!ks.length) $('lista').textContent = 'No hay nada con eso. Podés sumarlo acá abajo.';
}

$('prender').onclick = prender; $('toque').onclick = tocar; $('saltar').onclick = soltar; $('otro').onclick = () => otroVideo(1); $('azar').onclick = azar; $('sillon').onclick = () => sillon(); $('perilla').onclick = () => giro(1);
$('perilla').addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > 5 && !giro.t) { giro(e.deltaY > 0 ? 1 : -1); giro.t = setTimeout(() => giro.t = 0, 250); } }, { passive:false });
const ACC = { cm:() => zap(-1), cp:() => zap(1), vm:() => volumen(-10), vp:() => volumen(10), fs:pantalla, am:() => giro(-1), ap:() => giro(1), gu:() => guia(), aj:verAj, pov:() => sillon() };
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { saltos = 0; ACC[b.dataset.a](); } });
// el control en la mano (vista desde el sillón)
let rcM = leer('control', 'tubo'); if (!CONTROLES[rcM]) rcM = 'tubo';
function elegirControl(m) { rcM = m; guardar('control', m); Control.modelo(m); for (const b of $('controles').children) b.setAttribute('aria-pressed', b.dataset.m === m); }
Control.armar($('pieza'), a => { saltos = 0; if (a === 'on') return apagada || !prendida ? encender() : apagar(); if (a === 'rc') { const k = Object.keys(CONTROLES); return elegirControl(k[(k.indexOf(rcM) + 1) % k.length]); }
  if (!prendida && !['gu', 'aj', 'fs', 'pov'].includes(a)) return prender(); if (apagada && ['vm', 'vp', 'mu', 'in'].includes(a)) return;
  if (/^d\d$/.test(a)) return digito(a[1]); ({ ...ACC, mu:silencio, in:info, sg:() => otroVideo(1) })[a](); });
$('controles').append(...Object.entries(CONTROLES).map(([k, v]) => { const b = boton(v, false, () => elegirControl(k)); b.dataset.m = k; return b; })); elegirControl(rcM);
// grafismo: completo, solo la hora y el logo, o nada
const masc = new URLSearchParams(location.search).get('perra'); function elegirMascota(m) { guardar('perra', m); Perras.elegirPerra(m); for (const b of $('mascota').children) b.setAttribute('aria-pressed', b.dataset.m === m); }
$('mascota').append(...Object.entries({ vaca:'Vaca', nala:'Nala', no:'Ninguna' }).map(([k, v]) => { const b = boton(v, false, () => elegirMascota(k)); b.dataset.m = k; return b; })); elegirMascota([masc, leer('perra', 'vaca')].find(x => ['vaca', 'nala', 'no'].includes(x)) || 'vaca');
function elegirGraf(m) { grafM = m; guardar('graf', m); B.dataset.graf = m; if (m !== 'todo') grafOff(); for (const b of $('grafs').children) b.setAttribute('aria-pressed', b.dataset.m === m); }
$('grafs').append(...Object.entries({ todo:'Completo', simple:'Solo hora y logo', no:'Sin grafismo' }).map(([k, v]) => { const b = boton(v, false, () => elegirGraf(k)); b.dataset.m = k; return b; })); elegirGraf(['todo', 'simple', 'no'].includes(grafM) ? grafM : 'todo');
$('abrirguia').onclick = () => guia();
$('acuerdo').onclick = () => { if (!act) return; if (!acuerdo.has(act.id) && !todas().some(c => c.id === act.id)) { mias.push({ id:act.id, t:act.t, a:act.a, m:0, d:0, c:act.c || '', g:can.tanda ? 'tanda' : can.lista ? 'series' : 'prog', s:hoy() }); guardar('mias', mias); } acuerdo.has(act.id) ? acuerdo.delete(act.id) : acuerdo.add(act.id); guardar('acuerdo', [...acuerdo]); pintar(); };
$('orden').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; orden = b.dataset.o; for (const x of $('orden').children) x.setAttribute('aria-pressed', x === b); archivo(); };
$('buscar').oninput = archivo;
const op = (v, t) => new Option(t, v); $('fa').append(...Array.from({ length:new Date().getFullYear() - 1989 }, (_, i) => op(1990 + i, 1990 + i))); $('fa').value = 2005; $('fm').append(op(0, 'No sé'), ...MES.slice(1).map((m, i) => op(i + 1, m))); $('fg').append(...Object.entries(GRUPOS).map(([k, v]) => op(k, v)));
$('sumar').onsubmit = e => { e.preventDefault(); const id = $('fl').value.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?![\w-])/)?.[1];
  if (!id) return $('msg').textContent = 'Ese link no parece de un video de YouTube. Copialo desde el botón Compartir.';
  if (todas().some(c => c.id === id)) return $('msg').textContent = 'Ese video ya está en el archivo.';
  mias.push({ id, t:$('ft').value.trim(), a:+$('fa').value, m:+$('fm').value, d:0, c:'', g:$('fg').value, s:hoy() });
  guardar('mias', mias); $('fl').value = $('ft').value = ''; $('msg').textContent = 'Listo, ya está en el archivo.'; pintar(); };
$('copiar').onclick = async () => { const b = $('copiar'); try { if (!mias.length && !Object.keys(busq).length) b.textContent = 'Todavía no sumaste nada'; else { await navigator.clipboard.writeText(JSON.stringify({ mias, encontrados:busq })); b.textContent = 'Copiado'; } } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => b.textContent = 'Copiar lo mío', 2500); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return; const k = e.key.toLowerCase();
  if (!$('guia').hidden) { const l = [...$('glista').querySelectorAll('button')], i = l.indexOf(document.activeElement);
    if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); l[(i + (k === 'arrowdown' ? 1 : -1) + l.length) % l.length]?.focus(); } else if (k === 'escape' || k === 'g' || k === 'contextmenu') { e.preventDefault(); guia(false); } if (k !== 'f') return; }
  if (/^\d$/.test(k)) return digito(k);
  const tv = document.fullscreenElement || B.classList.contains('pov'), btn = e.target.closest('button,a');   // las flechas solo mandan mirando la tele; si no, sirven para moverse por la página
  const f = { n:() => otroVideo(1), p:() => otroVideo(-1), f:pantalla, g:() => guia(), a:verAj, s:() => sillon(), i:info, m:silencio, ' ':btn ? null : tocar, '+':ACC.vp, '-':ACC.vm, channelup:ACC.cp, channeldown:ACC.cm, mediatracknext:() => otroVideo(1), mediatrackprevious:() => otroVideo(-1) }[k]
    || (tv && !btn && { arrowup:ACC.cp, arrowdown:ACC.cm, arrowright:() => otroVideo(1), arrowleft:() => otroVideo(-1), enter:() => guia() }[k]); if (f) { e.preventDefault(); saltos = 0; f(); } });
Mate.volumen(() => mudo ? 0 : vol / 100); ponerModo(modo); setInterval(() => { if (!document.hidden) grilla(); }, 3e5); if (Objetos.tema ? !Objetos.liviano : leer('pov', false)) sillon(true); Objetos.armar($('pieza'));
window.TVN = { anotar, sillon, objetos:Objetos, get act() { return act; }, get can() { return can; }, get listo() { return listo; }, est, sintonizar, canalesDe, graf, ponerModo, ajustar, guia };
}
