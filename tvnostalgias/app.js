{
const $ = i => document.getElementById(i);
const MES = ['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('tvn_' + k)) ?? d; } catch { return d; } };
const guardar = (k, v) => { try { localStorage.setItem('tvn_' + k, JSON.stringify(v)); } catch {} };
let mias = leer('mias', []), acuerdo = new Set(leer('acuerdo', [])), rotas = leer('rotas', {});   // rotas: id → cuándo falló
let anio = leer('anio', 2005), grupo = 'todo', orden = 's', vol = leer('vol', 70);
let yt = null, lista = false, prendida = false, act = null, saltos = 0, osdT, sigT;
const todas = () => CINTAS.concat(mias.filter(x => !CINTAS.some(c => c.id === x.id)));
// la perilla va de 2000 a 2013; los años de afuera (la muerte de Maradona, el Mundial 2022…) aparecen al elegir su grupo
const DESDE = 2000, HASTA = 2013, suelta13 = c => c.x || c.a < DESDE || c.a > HASTA;
const anios = () => [...new Set([...Array.from({ length:HASTA - DESDE + 1 }, (_, i) => DESDE + i), ...(grupo === 'todo' ? [] : todas().filter(pasa).map(c => c.a)), anio])].sort((a, b) => a - b);
const anda = c => !rotas[c.id] || Date.now() - rotas[c.id] > 7 * 864e5;   // a la semana le da otra oportunidad
const pasa = c => !c.prog && ((grupo === 'todo' && !suelta13(c)) || (grupo === 'acuerdo' ? acuerdo.has(c.id) : c.g === grupo));
const cola = (a = anio) => { const l = todas().filter(c => c.a === a && pasa(c) && anda(c)); if (grupo !== 'todo') return l;
  const g = {}; l.forEach(c => (g[c.g] ??= []).push(c)); const r = [], gs = Object.keys(GRUPOS).map(k => g[k]).filter(Boolean);   // en Todo se van alternando: un programa, un noticiero, una novela, una tanda…
  for (let i = 0; r.length < l.length; i++) gs.forEach(x => x[i] && r.push(x[i])); return r; };
const detalle = c => [c.c, (c.d ? c.d + ' de ' : '') + (c.m ? MES[c.m].toLowerCase() + ' de ' : '') + c.a].filter(Boolean).join(', ');

function osd(t, ms = 2500) { $('osd').textContent = t; $('osd').classList.add('on'); clearTimeout(osdT); osdT = setTimeout(() => $('osd').classList.remove('on'), ms); }
const cx = $('nieve').getContext('2d'), im = cx.createImageData(160, 120); let nieveOn = 0;
function nieve(ms) { nieveOn = performance.now() + ms; $('nieve').classList.add('on'); const f = t => {
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  cx.putImageData(im, 0, 0); t < nieveOn ? requestAnimationFrame(f) : $('nieve').classList.remove('on'); }; requestAnimationFrame(f); }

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
function fuente(p, a) {   // si de ese año no hay nada, vale la repetición: lo más nuevo de años anteriores
  const f = propia(p, a); if ((f && (f.pl || f.ids.length)) || /notici|telenoche|showmatch/.test(clave(p))) return f;   // lo que iba en vivo no se repite
  for (let y = a - 1; y >= 2000; y--) { const g = propia(p, y); if (g && (g.pl || g.ids.length)) return { ...g, rep:y }; } return f;
}
function propia(p, a) {
  const k = clave(p), k2 = ALIAS[k] || k, L = LISTAS[k2]; if (L) return { pl:L[0], n:L[1], partes:L[2] === 'p' };
  const C = CONOCIDOS[k2] || {}, v = C[a] || C['*']; if (typeof v === 'string') return { pl:v };
  const ids = [...(v || [])]; if (k2.length > 2) CINTAS.filter(c => c.a === a && c.g !== 'tanda' && !c.x && (' ' + norm(c.t) + ' ').includes(' ' + (k2 === 'futbol de primera' ? k2 : k2.replace(/^(el|la|los) /, '')) + ' ')).forEach(c => ids.includes(c.id) || ids.push(c.id));
  if (ids.length) return { ids }; const b = busq[k2 + '|' + a]; return b ? { ids:b, buscado:true } : null;
}
const etiqueta = (p, a) => { const f = fuente(p, a); if (f?.rep) return 'repetición de ' + f.rep; if (f?.pl) return f.n ? (f.n > 200 ? 'más de 200' : f.n) + (f.partes ? ' partes' : ' capítulos') : 'capítulos'; if (f?.ids.length) return f.ids.length + (f.ids.length === 1 ? ' video' : ' videos'); return GENERICO.test(clave(p)) || f ? 'tandas de la época' : 'se busca al tocarlo'; };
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

// Sin barra ni botón de YouTube: la lluvia tapa el arranque hasta que hay imagen, y mientras anda los toques los recibe el tele y no YouTube
function estado(n) {
  if (n === 1) { saltos = 0; sinSub(); pausada(false); $('tubo').classList.add('anda');
    if (listo !== act.id) tapar(act.id); else nieveOn = Math.min(nieveOn, performance.now() + 250); }
  if (n === 2 && !suelta) pausada(true);
  if (n === 0 && listo === act.id) { listo = null; paso(1); }
}
// YouTube muestra el título los primeros segundos: pasan tapados por la lluvia y sin volumen, y el video arranca de cero recién cuando se va
let listo = null, tapando = null;
function tapar(id) { if (tapando === id) return; tapando = id; yt.setVolume(0); nieve(8000);
  setTimeout(() => { tapando = null; if (act.id !== id) return; listo = id; sinSub(); yt.seekTo?.(0, true); yt.setVolume(vol); nieveOn = performance.now() + 500; }, 3400); }
// y corta un segundo antes del final, para que no aparezcan el título ni los videos sugeridos
setInterval(() => { if (!lista || listo !== act?.id || suelta) return; const d = yt.getDuration?.() || 0, t = yt.getCurrentTime?.() || 0; if (d > 5 && d - t < 1.1) { listo = null; paso(1); } }, 250);
let suelta = 0;
function pausada(si) { $('pausa').hidden = !si; }
function tocar() { if (!lista) return; if ($('pausa').hidden) { pausada(true); yt.pauseVideo(); } else { pausada(false); yt.playVideo(); } }
function soltar() { clearTimeout(suelta); $('tubo').classList.remove('anda'); pausada(false); osd('TOCÁ EL VIDEO', 3000); suelta = setTimeout(() => { suelta = 0; $('tubo').classList.add('anda'); }, 15000); }

function fallo(e) {   // borrado, privado o que no deja verse afuera de YouTube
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
}
function volumen(n) { vol = Math.max(0, Math.min(100, vol + n)); guardar('vol', vol); if (lista) { yt.unMute(); if (!tapando) yt.setVolume(vol); } osd('VOL ' + '|'.repeat(vol / 10) + '.'.repeat(10 - vol / 10)); }
// pantalla completa: se agranda el televisor entero, con la imagen adentro
async function pantalla() { if (document.fullscreenElement) return document.exitFullscreen(); try { await $('pieza').requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => {}); } catch { osd('NO SE PUEDE ACÁ'); } }
// subtítulos apagados: YouTube los prende solo en algunos videos
function sinSub() { for (const m of ['captions', 'cc']) { try { yt.setOption(m, 'track', {}); } catch {} try { yt.unloadModule(m); } catch {} } }
// sonido de la lluvia (arranca en silencio)
let lluvia = leer('lluvia', 0), ac;
function siseo() { if (!lluvia) return; try { ac ??= new AudioContext(); ac.resume(); const n = ac.sampleRate * .4 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = .1 * (lluvia / 100) ** 1.5; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch {} }
const verLluvia = () => { $('lluvia').value = lluvia; $('lluviav').textContent = lluvia ? lluvia + ' %' : 'Sin sonido'; };
$('lluvia').oninput = e => { lluvia = +e.target.value; verLluvia(); }; $('lluvia').onchange = () => { guardar('lluvia', lluvia); siseo(); }; verLluvia();
const modelo = m => { document.body.dataset.tele = m; guardar('tele', m); for (const b of $('modelo').children) b.setAttribute('aria-pressed', b.dataset.m === m); };
$('modelo').onclick = e => { const b = e.target.closest('[data-m]'); if (b) modelo(b.dataset.m); }; modelo(leer('tele', 'plata'));
document.addEventListener('fullscreenchange', () => { document.querySelector('[data-a=fs]').textContent = document.fullscreenElement ? 'Salir' : 'Pantalla completa'; });
const reloj = () => { $('hora').textContent = new Date().toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' }); }; reloj(); setInterval(reloj, 1000);

function boton(txt, on, f, cls) { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-pressed', on); b.onclick = f; if (cls) b.className = cls; return b; }
function pintar() {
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
  const clave = c => orden === 's' ? c.s.slice(0, 7) : c.a + '-' + String(c.m).padStart(2, '0'), gr = {}; l.forEach(c => (gr[clave(c)] ??= []).push(c));
  const ks = Object.keys(gr).sort(); if (orden === 's') ks.reverse();
  $('lista').replaceChildren(...ks.map(k => { const sec = document.createElement('section'), h = document.createElement('h3'), sm = document.createElement('small'), ul = document.createElement('ul'), [a, m] = k.split('-');
    h.textContent = +m ? `${MES[+m]} de ${a}` : `${a}, sin mes`; sm.textContent = gr[k].length + (gr[k].length === 1 ? ' cinta' : ' cintas'); h.append(sm);
    gr[k].sort((x, y) => orden === 's' ? y.s.localeCompare(x.s) || x.a - y.a || x.m - y.m : x.d - y.d).forEach(c => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('strong'), d = document.createElement('small');
      b.className = 'it' + (anda(c) ? '' : ' rota'); n.textContent = c.a; t.textContent = c.t; d.textContent = [GRUPOS[c.g], detalle(c), orden === 's' ? `sumada el ${+c.s.slice(8)}/${+c.s.slice(5, 7)}` : '', anda(c) ? '' : 'sin señal'].filter(Boolean).join(' · ');
      b.append(n, t, d); b.onclick = () => { saltos = 0; delete rotas[c.id]; guardar('rotas', rotas); poner(c); if (!prendida) prender(); scrollTo({ top:0, behavior:'smooth' }); }; li.append(b);
      if (mias.includes(c)) { const x = document.createElement('button'); x.className = 'sacar'; x.textContent = 'Sacar'; x.onclick = () => { mias = mias.filter(y => y !== c); guardar('mias', mias); pintar(); }; li.append(x); } ul.append(li); });
    sec.append(h, ul); return sec; }));
  if (!ks.length) $('lista').textContent = 'No hay nada con eso. Podés sumarlo acá abajo.';
}

$('prender').onclick = prender; $('toque').onclick = tocar; $('pausa').onclick = tocar; $('saltar').onclick = soltar; $('perilla').onclick = () => giro(1);
$('perilla').addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > 5 && !giro.t) { giro(e.deltaY > 0 ? 1 : -1); giro.t = setTimeout(() => giro.t = 0, 250); } }, { passive:false });
const ACC = { cm:() => canal(-1), cp:() => canal(1), vm:() => volumen(-10), vp:() => volumen(10), fs:pantalla, am:() => giro(-1), ap:() => giro(1) };
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { saltos = 0; ACC[b.dataset.a](); } });
for (const b of $('caps').children) b.onclick = () => { saltos = 0; capitulo(b.dataset.n === 'azar' ? 'azar' : +b.dataset.n); };
$('acuerdo').onclick = () => { if (!act?.id) return; if (act.prog && !acuerdo.has(act.id) && !todas().some(c => c.id === act.id)) { mias.push({ id:act.id, t:act.t + (act.ids.length > 1 && !act.tanda ? ` (${act.i + 1})` : ''), a:act.a, m:0, d:0, c:act.c, g:act.tanda ? 'tanda' : act.lista ? 'series' : 'prog', s:hoy() }); guardar('mias', mias); } acuerdo.has(act.id) ? acuerdo.delete(act.id) : acuerdo.add(act.id); guardar('acuerdo', [...acuerdo]); if (grupo === 'acuerdo' && !acuerdo.size) grupo = 'todo'; pintar(); };
$('orden').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; orden = b.dataset.o; for (const x of $('orden').children) x.setAttribute('aria-pressed', x === b); archivo(); };
$('buscar').oninput = archivo;
const op = (v, t) => new Option(t, v); $('fa').append(...Array.from({ length:new Date().getFullYear() - 1989 }, (_, i) => op(1990 + i, 1990 + i))); $('fa').value = 2005; $('fm').append(op(0, 'No sé'), ...MES.slice(1).map((m, i) => op(i + 1, m))); $('fg').append(...Object.entries(GRUPOS).map(([k, v]) => op(k, v)));
$('sumar').onsubmit = e => { e.preventDefault(); const id = $('fl').value.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?![\w-])/)?.[1];
  if (!id) return $('msg').textContent = 'Ese link no parece de un video de YouTube. Copialo desde el botón Compartir.';
  if (todas().some(c => c.id === id)) return $('msg').textContent = 'Ese video ya está en el archivo.';
  mias.push({ id, t:$('ft').value.trim(), a:+$('fa').value, m:+$('fm').value, d:0, c:'', g:$('fg').value, s:hoy() });
  guardar('mias', mias); $('fl').value = $('ft').value = ''; $('msg').textContent = 'Listo, ya está en el archivo.'; pintar(); };
$('copiar').onclick = async () => { const b = $('copiar'); try { if (!mias.length && !Object.keys(busq).length) b.textContent = 'Todavía no sumaste nada'; else { await navigator.clipboard.writeText(JSON.stringify({ mias, encontrados:busq })); b.textContent = 'Copiado'; } } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => b.textContent = 'Copiar lo mío', 2500); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return;
  const tv = document.fullscreenElement, k = e.key.toLowerCase();   // las flechas solo mandan en pantalla completa; si no, sirven para moverse por la página
  const f = { n:ACC.cp, p:ACC.cm, f:pantalla, ' ':e.target.closest('button,a') ? null : tocar, '+':ACC.vp, '-':ACC.vm }[k] || (tv && { arrowup:ACC.cp, arrowdown:ACC.cm, arrowright:() => giro(1), arrowleft:() => giro(-1) }[k]); if (f) { e.preventDefault(); saltos = 0; f(); } });
pintar(); setInterval(() => { if (!document.hidden) guia(); }, 3e5);
}
