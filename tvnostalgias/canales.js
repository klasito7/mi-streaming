/* 📺 Canales de la tele, por modo: Antes (tVnostalgiaS), Fútbol para todos y Hoy.
   Los números siguen los bloques de la grilla estilo Cablevisión de FUNVS (2 noticias, 8 aire, 16 deportes, 21 chicos, 33 streamers, 45 series, 74 el resto).
   En Hoy entran además tus canales de YouTube de FUNVS, numerados con la misma cuenta (js/cablevision.js) y tu orden.
   De FUNVS solo se LEE (mismo navegador, mismo sitio): hub2 = tus datos, retroCache = los partidos que ya bajó Fútbol retro. */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const leerLS = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const leer = (k, d) => leerLS('tvn_' + k) ?? d;
const guardar = (k, v) => { try { localStorage.setItem('tvn_' + k, JSON.stringify(v)); } catch {} };
const MODOS = { antes:'Antes', futbol:'Fútbol para todos', hoy:'Hoy' };
const DATA = 'https://raw.githubusercontent.com/klasito7/mi-streaming/datos/';

/* ---------- YouTube con tu clave de FUNVS ---------- */
async function api(que, p) {
  const key = leerLS('hub2')?.key; if (!key) throw new Error('sin clave');
  const u = new URL('https://www.googleapis.com/youtube/v3/' + que); Object.entries({ ...p, key }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u), j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
  try { const d = new Date(Date.now() - 8 * 36e5).toISOString().slice(0, 10); let x = leerLS('ytq'); if (x?.d !== d) x = { d, u:0, by:{} }; x.u++; x.by[que] = (x.by[que] || 0) + 1; localStorage.setItem('ytq', JSON.stringify(x)); } catch {}   // suma al medidor de cuota de FUNVS
  return j;
}
const segs = d => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
async function subidos(lista, paginas, min) {   // videos de una lista, sin shorts ni vivos que no empezaron
  const ids = [], r = []; let tk = '', n = 0;
  do { const j = await api('playlistItems', { part:'contentDetails', playlistId:lista, maxResults:50, ...(tk ? { pageToken:tk } : {}) }); (j.items || []).forEach(x => ids.push(x.contentDetails.videoId)); tk = j.nextPageToken; } while (tk && ++n < paginas);
  for (let i = 0; i < ids.length; i += 50) { const j = await api('videos', { part:'snippet,contentDetails,status', id:ids.slice(i, i + 50).join(',') });
    (j.items || []).forEach(v => { const d = segs(v.contentDetails.duration), vivo = v.snippet.liveBroadcastContent === 'live'; if (v.status?.embeddable !== false && v.snippet.liveBroadcastContent !== 'upcoming' && (vivo || d >= min)) r.push({ id:v.id, t:v.snippet.title, d:vivo ? 0 : d, y:v.snippet.publishedAt.slice(0, 10), ...(vivo ? { vivo:1 } : {}) }); }); }
  return r;
}
// orden mezclado pero siempre igual para cada canal
function mezclar(l, semilla) { const a = l.slice(); let h = 7; for (const c of semilla) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  for (let i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ h >>> 13, 1274126177) + 11 >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- Antes ---------- */
let mias = leer('mias', []), acuerdo = new Set(leer('acuerdo', []));
const todas = () => CINTAS.concat(mias.filter(x => !CINTAS.some(c => c.id === x.id)));
const DESDE = 2000, HASTA = 2013;
function cajonAnio(a) { const l = todas().filter(c => c.a === a && !c.x), g = {}; l.forEach(c => (g[c.g] ??= []).push(c));   // se van alternando: un programa, un noticiero, una novela, una tanda…
  const r = [], gs = Object.keys(GRUPOS).map(k => g[k]).filter(Boolean); for (let i = 0; r.length < l.length; i++) gs.forEach(x => x[i] && r.push(x[i])); return r; }
const senal = (...n) => c => n.includes(c.c) && !c.x, grupo = k => c => c.g === k;
const ANTES = [
  [1, 'En síntesis', 'Noticias', c => /^En síntesis/.test(c.t)], [2, 'Noticieros enteros', 'Noticias', c => c.g === 'noti' && ENTEROS.has(c.id)], [3, 'TN', 'Noticias', senal('TN')], [4, 'Crónica TV', 'Noticias', senal('Crónica TV')], [5, 'Historia y momentos', 'Noticias', grupo('historia')], [6, 'Recortes de noticieros', 'Noticias', c => c.g === 'noti' && !ENTEROS.has(c.id)],
  [8, 'América', 'Aire', senal('América')], [9, 'Canal 9', 'Aire', senal('Canal 9', 'Azul TV')], [10, 'Canal 7', 'Aire', senal('Canal 7', 'TV Pública')], [11, 'Telefe', 'Aire', senal('Telefe')], [12, 'Canal 13', 'Aire', senal('Canal 13', 'El Trece')],
  [16, 'Fútbol argentino', 'Deportes', grupo('futbol')], [17, 'Vélez', 'Deportes', grupo('velez')], [18, 'TyC Sports', 'Deportes', senal('TyC Sports')],
  [21, 'Magic Kids', 'Chicos', senal('Magic Kids')], [22, 'Cartoon Network', 'Chicos', senal('Cartoon Network')], [23, 'Fox Kids y Jetix', 'Chicos', senal('Fox Kids', 'Jetix')], [24, 'Disney Channel', 'Chicos', senal('Disney Channel')],
  [45, 'Novelas y series', 'Series y programas', grupo('series')], [46, 'Programas', 'Series y programas', grupo('prog')], [47, 'CQC', 'Series y programas', c => /^CQC/.test(c.t)],
  [74, 'Tandas', 'Más canales', grupo('tanda')], [75, 'Celulares', 'Más canales', grupo('celu')], [76, 'Motores', 'Más canales', grupo('motor')], [99, 'Me acuerdo', 'Más canales', c => acuerdo.has(c.id)]
].map(([n, nom, b, f]) => ({ id:'n' + n, n, nom, b, items:() => mezclar(todas().filter(f), nom) }));

/* ---------- Fútbol para todos: los mismos partidos que Fútbol retro de FUNVS ---------- */
let partidos = null, vf = 0; const vistosF = new Set(), memoF = {};   // vf: cambia cada vez que se suman partidos
const RES = /resumen|goles|gol de|compacto|lo mejor|highlights|jugadas/i, OTRA = /libertadores|sudamericana|seleccion|mundial|eliminatoria|amistoso|femenin|futsal|basquet|reserva|entrevista|conferencia|promo\b/;
function division(n, def) { if (OTRA.test(n)) return 0; if (/copa argentina/.test(n)) return 6; if (/\bcopa\b/.test(n)) return 0; if (/\bb ?nacional|nacional b\b|primera nacional|segunda divisi/.test(n)) return 2;
  if (/metropolitana|b metro|primera (division )?b\b/.test(n)) return 3; if (/primera (division )?c\b/.test(n)) return 4; if (/primera (division )?d\b/.test(n)) return 5; return def; }
function sumar(l, def) { const fuera = new Set(leerLS('hub2')?.retro?.hidden || []); let k = 0; l.forEach(x => { if (vistosF.has(x.id) || fuera.has(x.id) || (x.d && x.d < 75 * 60) || RES.test(x.t)) return; const n = norm(x.t), div = division(n, def); if (!div) return; vistosF.add(x.id); k++;
    const t = x.t.replace(/\s*[|#].*$/, '').replace(/^(f[uú]tbol en vivo|supercl[aá]sico)[.:]?\s*/i, '').replace(/\s*[-–.]\s*(f[uú]tbol para todos|fpt)\s*\.?$/i, '').trim() || x.t;
    partidos.push({ id:x.id, t, d:x.d, y:x.y, nt:n, div, a:+(/\b(20[01]\d)\b/.exec(n)?.[1] || x.y?.slice(0, 4) || 0), ...(x.t ? {} : { sd:1 }) }); });   // sd: no se sabe cuánto dura
  if (k) vf++; return k; }
async function cargarPartidos() {
  if (partidos) return; partidos = []; const c = leerLS('retroCache') || {}, de = v => (v || []).map(x => ({ id:x.v, t:x.t, d:x.d, y:x.y }));
  sumar(PARTIDOS.map(([id, t, torneo, n]) => ({ id, t:`${t}. ${n ? `Fecha ${n}. ` : ''}${torneo}`, d:0, y:(/20\d\d/.exec(torneo) || [''])[0] })), 1);
  sumar(de(c.fpt?.vids), 1); sumar(de(c.asc?.vids), 2); const g = leer('futbol', { hechas:[], l:[] }); g.l.forEach(([id, t, d, y, def]) => sumar([{ id, t, d, y:String(y) }], def));
  if (leerLS('hub2')?.key) leerListas(g);
}
async function leerListas(g) {   // una sola vez por aparato, de fondo: unas 180 unidades de las 10.000 diarias
  for (const [pl, def] of LISTAS_FUTBOL) { if (g.hechas.includes(pl)) continue;
    let l; try { l = await subidos(pl, 40, 75 * 60); } catch { return; }   // sin cuota o sin internet: sigue la próxima vez
    g.hechas.push(pl); const ya = new Set(g.l.map(x => x[0])); l.forEach(x => ya.has(x.id) || RES.test(x.t) || !division(norm(x.t), def) || g.l.push([x.id, x.t.replace(/\s*[|#].*$/, ''), x.d, +x.y.slice(0, 4), division(norm(x.t), def)]));
    guardar('futbol', g); sumar(l, def); dispatchEvent(new Event('partidos')); }
}
async function listasSinClave(div) {   // sin clave: los números de los videos salen del reproductor, sin título hasta que se ven
  if (leerLS('hub2')?.key || !window.leerLista) return; const g = leer('futbolsc', {});
  for (const [pl, def, si] of LISTAS_FUTBOL) if (si && def === div) { const l = g[pl] || await window.leerLista(pl); if (!l?.length) continue; if (!g[pl]) { g[pl] = l; guardar('futbolsc', g); }
    let k = 0; l.forEach(id => { if (vistosF.has(id)) return; vistosF.add(id); k++; partidos.push({ id, t:'', d:0, y:'', nt:'', div, a:0, sd:1 }); }); if (k) { vf++; dispatchEvent(new Event('partidos')); } }
}
const EQUIPOS = ['Vélez', 'Boca', 'River', 'Racing', 'Independiente', 'San Lorenzo', 'Huracán', 'Estudiantes', 'Gimnasia', "Newell's", 'Rosario Central', 'Lanús', 'Banfield', 'Argentinos', 'Tigre', 'Colón', 'Unión', 'Belgrano', 'Talleres', 'Godoy Cruz', 'Arsenal', 'Olimpo', 'Quilmes', 'Instituto', 'Ferro',
  'Chacarita', 'Nueva Chicago', 'All Boys', 'Atlanta', 'Almagro', 'Los Andes', 'Platense', 'Deportivo Morón', 'Temperley', 'Almirante Brown', 'Brown de Adrogué', 'Defensores de Belgrano', 'Deportivo Merlo', 'Laferrere', 'Sacachispas', 'Sportivo Italiano', 'El Porvenir', 'Dock Sud'];
const deFutbol = (n, id, nom, b, f, div) => ({ id, n, nom, b, div, cargar:async () => { await cargarPartidos(); if (div) await listasSinClave(div); }, items:() => memoF[id]?.vf === vf ? memoF[id].l : (memoF[id] = { vf, l:mezclar((partidos || []).filter(f), id) }).l });
const ALIAS_EQ = { 'Nueva Chicago':'chicago', 'Deportivo Morón':'moron', "Newell's":'newell.?s', 'Deportivo Merlo':'merlo', 'Sportivo Italiano':'italiano', 'Boca':'boca(?! unidos)', 'Independiente':'independiente(?! (riv|rm|r\\b))', 'Belgrano':'(?<!de |def\\.? |defensores |sp\\. |sportivo )belgrano', 'Argentinos':'argentinos', 'Estudiantes':'estudiantes(?! (de buenos|\\(ba))', 'Defensores de Belgrano':'(defensores de|def\\.?( de)?) belgrano', 'Gimnasia':'gimnasia(?! (de jujuy|\\(?j))' };
const FUTBOL = () => (cargarPartidos(), [...Object.entries(DIVS).map(([d, nom], i) => deFutbol(16 + i, 'f' + d, nom, 'Por división', x => x.div === +d, +d)),
  ...EQUIPOS.map((e, i) => { const r = new RegExp('(^|[^a-z])' + (ALIAS_EQ[e] || norm(e)) + '(?![a-z])'); return deFutbol(22 + i, 'e' + norm(e).replace(/\W/g, ''), e, 'Por equipo', x => r.test(x.nt)); })]);

/* ---------- Hoy ---------- */
const CUNA = { ch:'UCBOlzLZj-aWwFCpAYsxL8LA', nom:'Cuna de Oro', base:[   // base por si este aparato no tiene tu clave; con clave se lee el canal entero
  ['2nAd0SG_YVM', 'Klan, HDR, MP y CTZ vs. Sergio, Santiki, Tobi, Benja y La Makina: gran final 4vs4'], ['6OKzf3z--yw', 'Sergio, Santiki, Tobi, Benja y La Makina vs. Facu, Santi, Gael y Wasabi: semifinal 4vs4'], ['2Vw9DX4NMx4', 'Klan, HDR, MP y CTZ vs. Parker, Joseph, Nahu, Nauseas y Beto Blues: semifinal 4vs4'],
  ['fEQCtP5h6io', 'Sergio, Santiki, Tobi, Benja y La Makina vs. Los Tunder Cat: cuartos 4vs4'], ['dWMBzppkVE0', 'Parker, Joseph, Nahu, Nauseas y Beto Blues vs. MCK, Kill y Siglas: cuartos 4vs4'], ['T5RIuYzD7Y0', 'Facu, Santi, Gael y Wasabi vs. Noodle, Mueka, Titan y Musimesi: cuartos 4vs4'],
  ['Cw04bHO6_-s', 'La Granja del Gitano vs. TPC: octavos 4vs4'], ['-LzcbDk1dX4', 'Underdann, Uber Rasta, One Night y Junior vs. Los Tunder Cat: octavos 4vs4'], ['rA0eOJ_9UPo', 'Klan, HDR, MP y CTZ vs. Los Mambo King: octavos 4vs4'], ['qpG_ulcgKT8', 'Sergio, Santiki, Tobi, Benja y La Makina vs. Kaoz, Diegui y Mazzo: octavos 4vs4'],
  ['cA1acoNQazQ', 'Noodle, Mueka, Titan y Musimesi vs. Prome, Makia, Alexis Benjamin y Pyrz: octavos 4vs4'], ['LqMpsCGmygQ', 'Parker, Joseph, Nahu, Nauseas y Beto Blues vs. Tiagucci, Glassiño y Eros: octavos 4vs4'], ['wncoQrFMnzc', 'Facu, Santi, Gael y Wasabi vs. Cripto: octavos 4vs4'], ['I40m5c20cAQ', 'MCK, Kiss y Siglas vs. Kill, Litch y Kiro: octavos 4vs4'],
  ['QGSN71jO9Aw', 'Dyse vs. Klan: gran final nacional'], ['AG0yea6RXg8', 'Dyse vs. MP: semifinal nacional'], ['W6dhIgPJk0Y', 'Klan vs. Underdann: semifinal nacional'], ['ByJGRUClsKI', 'Dyse vs. Uber Rasta: cuartos nacional'], ['3I6dF53rQlQ', 'Klan vs. Cobe: cuartos nacional'], ['d3pzdviE87g', 'Underdann vs. Thom: cuartos nacional'],
  ['V7n-gV-sCTM', 'Thom vs. Shecka vs. Alexis Benjamin: octavos nacional'], ['dagfWVztDHA', 'Underdann vs. Tobi vs. Prome vs. Ried: octavos nacional'], ['TR2XdyXTD3I', 'Dyse vs. Parker: octavos nacional'], ['p5kFlL3K1Qg', 'Uber Rasta vs. Kusa: octavos nacional'], ['AHHLMeViKDQ', 'Facu HDR: Dólares Blue, sesión 1'] ].map(([id, t]) => ({ id, t })) };
const bajados = {}; let robot = null;
const delRobot = () => robot ??= Promise.all(['ytlive', 'vods', 'ytfeeds'].map(f => fetch(DATA + f + '.json?t=' + Math.floor(Date.now() / 6e5)).then(r => r.json()).catch(() => ({ ch:{} }))));
async function cargarCanal(ch, base, fijo) {
  const g = leer('yt_' + ch, null); if (g && Date.now() - g.at < 6 * 36e5) { bajados[ch] = g.l; } else {
    let l = []; try { l = await subidos('UU' + ch.slice(2), ch === CUNA.ch ? 12 : 1, 70); guardar('yt_' + ch, { at:Date.now(), l }); } catch {}
    bajados[ch] = l.length ? l : g?.l || base || []; }
  if (ch !== CUNA.ch) { const [v, o, f] = await delRobot();   // vivo primero, después lo último que subió
    const vivos = (v.ch?.[ch]?.lives || []).map(x => typeof x === 'string' ? x : x.id || x.v).filter(Boolean).map(id => ({ id, vivo:1 }));
    const resto = bajados[ch].length ? bajados[ch] : [...(o.ch?.[ch]?.vids || []).map(x => ({ id:x.id, t:x.t, d:x.d })), ...(f.ch?.[ch] || []).map(id => ({ id }))];
    const vistos = new Set(); bajados[ch] = [...vivos, ...(fijo ? [{ id:fijo }] : []), ...resto].filter(x => !vistos.has(x.id) && vistos.add(x.id)); }
}
function HOY() {
  const h = leerLS('hub2') || {}, cats = h.cats || [], mios = (h.chans || []).filter(c => c.platform === 'youtube' && (c.ref?.channelId || c.ref?.video));
  let cuna = mios.find(c => c.ref.channelId === CUNA.ch); const todos = (h.chans || []).slice();
  if (!cuna) todos.push(cuna = { uid:'cuna', name:CUNA.nom, platform:'youtube', ref:{ channelId:CUNA.ch }, cat:cats.find(k => /stream|rap|freestyle/.test(norm(k))) || cats[0] || 'Streamers' });
  const B = Cable.build(todos, cats.length ? cats : ['Streamers'], h.cv), r = [];
  B.forEach(b => b.list.forEach((c, i) => { if (c !== cuna && !mios.includes(c)) return; const ch = c.ref.channelId;   // Twitch y Kick no entran: su reproductor no se puede mostrar sin botones
    r.push({ id:'h' + c.uid, n:b.start + i, nom:c.name || 'Canal', b:b.id || 'Más canales', ch, cargar:ch ? () => cargarCanal(ch, ch === CUNA.ch ? CUNA.base : null, c.ref.video) : null, items:() => ch ? bajados[ch] || [] : [{ id:c.ref.video, t:c.name }] }); }));
  return r;
}
let fut = null;
const canalesDe = m => m === 'antes' ? ANTES.filter(c => c.cargar ? !c.oculto?.() : c.items().length) : m === 'futbol' ? (fut ??= FUTBOL()).filter(c => !partidos || c.div || c.items().length) : HOY();
const aniosDe = m => m === 'antes' ? [...new Set([...Array.from({ length:HASTA - DESDE + 1 }, (_, i) => DESDE + i)])] : m === 'futbol' && partidos ? [...new Set(partidos.map(x => x.a))].filter(a => a > 2007 && a < 2020).sort() : [];
const canalAnio = (m, a) => m === 'antes' ? { id:'a' + a, anio:a, nom:'Todo ' + a, items:() => cajonAnio(a) } : { id:'fa' + a, anio:a, nom:'Fútbol ' + a, cargar:cargarPartidos, items:() => mezclar((partidos || []).filter(x => x.a === a), 'fa' + a) };
