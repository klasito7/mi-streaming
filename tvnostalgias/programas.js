/* 📼 Programas que se leen de YouTube cuando los ponés: Tres Acordes, Okupas, Policías en acción, El Quinto Escalón (solo batallas),
   ShowMatch completo por año y "Un día como hoy" (el programa de esta misma fecha, de otro año).
   Con tu clave de FUNVS se lee la lista entera con títulos y duraciones y queda guardada; sin clave, los videos los da el reproductor (hasta 200 por lista, sin título hasta que se ven).
   Son canales de tele: corren por el reloj, como las series 24/7 de FUNVS. "Siguiente video" los suelta y desde ahí siguen en orden. */
const SHOWMATCH = { 2007:'PLX63Us8hB7QUgDDTdF8ChyjN5IgAI_-Tt', 2008:'PLX63Us8hB7QW5mq3wm1puTmEOLOpZwnm0', 2009:'PLX63Us8hB7QWCAWFkOICG37FIPOEZml_M', 2010:'PLX63Us8hB7QWgjIhOMBwELCUqwo4sF-qj', 2011:'PLX63Us8hB7QWEkIlcYuiOTu1E5xS0_5oc', 2012:'PLX63Us8hB7QX_7N7qRQNNUMJrhaDr6hJF', 2014:'PLX63Us8hB7QURo62FRZcfj5_GoYc7hxXa', 2015:'PLX63Us8hB7QXCMEM6yLJR4WKwlTAx3biR', 2016:'PLX63Us8hB7QW0boA-TQtMi9VlG1_scL2Z' };   // en 2013 no hubo programa
const QUINTO = { todo:'UUS8UgYtW-xk5mHIytlbO9hg', no:/radio|vorterix|kingto awards|punchline city|album/, si:/\bvs?\b|\bv\/s\b|\d\s?vs\s?\d|batalla|\bfinal\b|semi ?final|\bsemis?\b|octavos|cuartos|repechaje|desempate/,
  fechas:'PL7GLjZTcwhpGT0WRgtPnqwqd4POcdQIz3 PL7GLjZTcwhpFYXIL6gn6XMZfrEbEoMPI7 PL7GLjZTcwhpFP_9TeLXOrSitO8SqJ-EA9 PL7GLjZTcwhpGwyNdbmBwJ8HDVMY9cD38f PL7GLjZTcwhpHyVdc4GwNjQMurWffW2pBE PL7GLjZTcwhpEwx1Mdgy4eaGtCkJlgIlsJ PL7GLjZTcwhpFKHbnlBckMjrRLRR8Ni7qx PL7GLjZTcwhpHJal3_AA2fRIjsKuEhkhFW PL7GLjZTcwhpFX8zoIFSRvwyw5aEPlnIML PL7GLjZTcwhpE09quKw748y8NClbFlDPdg PL7GLjZTcwhpF8NlqtTsL80Lyd7LrnvJYp PL7GLjZTcwhpHN-w1JFrXjt37HPwzEs46Y PL7GLjZTcwhpFqwxVm3qHpbcoP8OTfCVlU PL7GLjZTcwhpFzqv6UKlhSp4Pm_EXu4q5z PL7GLjZTcwhpEM-qFXlqC0ePAshSkFaqGg PL7GLjZTcwhpE3-eqXG7G7DoztU7yMHbvt PL7GLjZTcwhpGxiLlmOvTZmKaVUsixvZYY PL7GLjZTcwhpH7VScN7GI2izkfDh9tVda6 PL7GLjZTcwhpG2LIzOVj2whZBzwUUkC2XB PL7GLjZTcwhpGTamOlrRM9pzIBBau4GldH PL7GLjZTcwhpHV5svDDYCWnfmxc1RiBU0C PL7GLjZTcwhpGOxLt002OLLAH4YOW5gji6 PL7GLjZTcwhpG4OmGfH3m-1Ylv1kPg3pra PL7GLjZTcwhpHwofNqPmSSTwNP97NKZCN3 PL7GLjZTcwhpG3RSGqbLFJQm1Gr86gqLK7'.split(' ') };   // fechas de 2016 y 2017, para cuando no hay clave
const conClave = () => !!leerLS('hub2')?.key;
async function listaTV(pl, min = 180, dias = 30) {   // lista entera, con clave; se guarda
  const g = leer('pl_' + pl, null), de = l => l.map(([id, t, d, y]) => ({ id, t, d, y })); if (g && Date.now() - g.at < dias * 864e5) return de(g.l);
  let l = []; try { l = await subidos(pl, 60, min); } catch (e) { if (!g) throw e; } if (!l.length) return g ? de(g.l) : [];
  guardar('pl_' + pl, { at:Date.now(), l:l.map(x => [x.id, x.t, x.d, x.y]) }); return l; }
async function listaSuelta(pl) { const g = leer('ids_' + pl, null); if (g?.length) return g; const l = await window.leerLista?.(pl) || []; if (l.length) guardar('ids_' + pl, l); return l; }   // sin clave: solo los números de los videos
const canalTV = (n, id, nom, b, o) => { const c = { id:'t' + id, n, nom, b, tv:true, l:[], items:() => c.l, async cargar() { if (c.l.length) return; let l = [];
  if (conClave()) { try { l = await listaTV(o.todo || o.pl, o.min, o.dias); if (o.filtro) l = l.filter(x => o.filtro(norm(x.t))); if (o.orden) l = o.orden(l); } catch {} }
  if (!l.length) { const ls = o.sueltas?.() || [o.pl]; for (const pl of ls) l.push(...(await listaSuelta(pl)).map(i => ({ id:i, t:'', d:0 }))); }
  const v = new Set(); l = l.filter(x => !v.has(x.id) && v.add(x.id)); c.l = (o.mezcla ? mezclar(l, id) : l).map(x => ({ ...x, dd:o.du, ...(o.a ? { a:o.a } : {}) })); } }; return c; };
/* El Quinto Escalón por año: el año es el de la fecha de subida a YouTube, del más viejo al más nuevo. Los años salen de la lista ya leída (con tu clave). */
const esBatalla = n => !QUINTO.no.test(n) && QUINTO.si.test(n), anioDe = x => +String(x.y).slice(0, 4), ANIOS_Q = [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017];
let quintoL = null;
const ordenQ = l => l.filter(x => x.y && esBatalla(norm(x.t))).reverse().sort((a, b) => a.y < b.y ? -1 : a.y > b.y ? 1 : 0);
const quintoYa = () => { if (quintoL) return quintoL; const g = leer('pl_' + QUINTO.todo, null); return g?.l?.length ? quintoL = ordenQ(g.l.map(([id, t, d, y]) => ({ id, t, d, y }))) : []; };   // lo que ya está leído, sin pedir nada
async function listaQuinto() { if (!quintoL?.length) quintoL = ordenQ(await listaTV(QUINTO.todo, 60)); return quintoL; }
const aniosQuinto = () => ANIOS_Q.filter(a => quintoYa().some(x => anioDe(x) === a));
const delDia = (l, k) => { const d = Math.floor(Date.now() / 864e5); return Array.from({ length:Math.min(k, l.length) }, (_, i) => l[(d * k + i) % l.length]); };

/* ---------- fechas: las de los títulos de ShowMatch y "un día como hoy" ---------- */
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], MESES_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function fechaTitulo(t, anio) {   // "Showmatch 2012 - 31 de julio", "Programa 20/12/12", "Showmatch 2012 - October 8" → [mes, día]
  const n = norm(t); let m = /(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(?:\d{2}|\d{4}))?(?!\d)/.exec(n.replace(/^showmatch\s+20\d\d\s*-/, '')); if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return [+m[2], +m[1]];
  m = /(\d{1,2})\s*(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|sep?tiembre|octubre|noviembre|diciembre)/.exec(n); if (m) return [MESES_ES.indexOf(m[2].replace('setiembre', 'septiembre')) + 1, +m[1]];
  m = new RegExp('(' + MESES_EN.join('|') + ')\\s+(\\d{1,2})').exec(n); return m ? [MESES_EN.indexOf(m[1]) + 1, +m[2]] : null; }
const enBsAs = s => new Intl.DateTimeFormat('en-CA', { timeZone:'America/Argentina/Buenos_Aires' }).format(s ? new Date(s) : new Date());   // 2026-12-18
const DIA = 864e5, dma = f => f.split('-').reverse().map(Number).join('/');
function cercano(l, anio, margen) { const [, m, d] = enBsAs().split('-'), o = Date.UTC(anio, m - 1, +d); let r = null; for (const x of l) { const k = Math.abs(Date.parse(x.f) - o) / DIA; if (k <= margen && (!r || k < r.k || (k === r.k && x.d > r.x.d))) r = { k, x }; } return r?.x; }   // el más cerca de hoy en ese año; si empatan, el más largo
async function deBlender(nombre) {   // Escucho Ofertas y Hay Algo Ahí no tienen lista del año: se buscan en el canal, alrededor de esta fecha
  const ch = leer('blender', '') || await api('channels', { part:'id', forHandle:'@estoesblender' }).then(j => j.items?.[0]?.id); if (!ch) return []; guardar('blender', ch);
  const [Y, m, d] = enBsAs().split('-').map(Number), r = [];
  for (let a = Y - 1; a >= 2024; a--) { const o = Date.UTC(a, m - 1, d, 12), j = await api('search', { part:'snippet', channelId:ch, q:nombre, type:'video', order:'date', maxResults:50, videoDuration:'long', publishedAfter:new Date(o - 5 * DIA).toISOString(), publishedBefore:new Date(o + 5 * DIA).toISOString() });
    const ids = (j.items || []).map(x => x.id.videoId); if (!ids.length) continue; const v = await api('videos', { part:'snippet,contentDetails,status,liveStreamingDetails', id:ids.join(',') });
    const l = (v.items || []).filter(x => norm(x.snippet.title).includes(norm(nombre)) && x.status?.embeddable !== false).map(x => ({ id:x.id, t:x.snippet.title, d:segs(x.contentDetails.duration), f:enBsAs(x.liveStreamingDetails?.actualStartTime || x.snippet.publishedAt) })).filter(x => x.d >= 2700);
    const x = cercano(l, a, 5); if (x) r.push(x); }
  return r; }
async function deDominbord() { const l = (await listaTV('PLLC_s8HBnRWMgH5nGaBW4N4v2S1N5DisZ', 1500, 3)).map(x => ({ ...x, f:x.y })), Y = +enBsAs().slice(0, 4), r = []; for (let a = Y - 1; a >= 2020; a--) { const x = cercano(l, a, 10); if (x) r.push(x); } return r; }   // va los domingos: el domingo más cerca de hoy
async function deShowmatch() { const r = []; for (const [a, pl] of Object.entries(SHOWMATCH).reverse()) { let l; try { l = await listaTV(pl, 1500, 120); } catch { continue; }
  const x = cercano(l.map(v => { const f = fechaTitulo(v.t, a); return f && { ...v, f:`${a}-${String(f[0]).padStart(2, '0')}-${String(f[1]).padStart(2, '0')}` }; }).filter(v => v && Date.parse(v.f)), +a, 5); if (x) r.push({ ...x, a:+a }); } return r; }
const unDia = (n, id, nom, f) => { const c = { id:'d' + id, n, nom, b:'Un día como hoy', dia:true, l:[], items:() => c.l, async cargar() { const h = enBsAs(); if (c.f === h && c.l.length) return; const g = leer('dia_' + id, null); let l = g?.f === h ? g.l : null;
  if (!l) { if (!conClave()) throw new Error('PARA BUSCARLO HACE FALTA\nTU CLAVE DE YOUTUBE DE FUNVS'); try { l = await f(); } catch (e) { throw new Error(/quota/i.test(e.message) ? 'SE TERMINÓ LA CUOTA\nDE YOUTUBE DE HOY' : 'NO SE PUDO BUSCAR\nPROBÁ DE NUEVO'); }
    l = l.map(x => ({ id:x.id, d:x.d, a:x.a, t:`${nom}, ${dma(x.f)}${/showmatch/i.test(nom) ? '' : '. ' + x.t.split('|')[0].trim()}` })); if (!l.length) throw new Error('NO HAY NINGUNO\nCERCA DE ESTA FECHA'); guardar('dia_' + id, { f:h, l }); }
  c.f = h; c.l = l; } }; return c; };

const SERIE = 'Series y programas';
const PROGRAMAS_TV = [
  Object.assign(canalTV(48, 'acordes', 'Tres Acordes', SERIE, { pl:'PLFJAMQHLtl4px6hdgBB6fevt8pGhyuxzI', du:2400 }), { cero:true }),   // cero: siempre desde el principio
  canalTV(49, 'okupas', 'Okupas', SERIE, { pl:'PLDZl-a2g_Rcgh48Xvxf0ySZg6StaMBKq0', du:2700, a:2000 }),
  canalTV(50, 'policias', 'Policías en acción', SERIE, { pl:'UU_Hg7gd3LcYqrJm6tsvHzew', du:900, dias:7, mezcla:true }),
  Object.assign(canalTV(51, 'quinto', 'El Quinto Escalón, todos los años', SERIE, { todo:QUINTO.todo, min:60, du:420, mezcla:true, filtro:esBatalla, sueltas:() => delDia(QUINTO.fechas, 6) }), { quinto:true, cero:true }),
  ...ANIOS_Q.map((a, i) => ({ id:'tquinto' + a, n:52 + i, nom:'El Quinto Escalón ' + a, b:'El Quinto Escalón, por año de subida', tv:true, quinto:true, cero:true, anioQ:a, l:[], items() { return this.l; }, oculto:() => !aniosQuinto().includes(a),
    async cargar() { if (!this.l.length) this.l = (await listaQuinto()).filter(x => anioDe(x) === a).map(x => ({ ...x, a, dd:420 })); } })),
  ...Object.entries(SHOWMATCH).map(([a, pl], i) => canalTV(60 + i, 'sm' + a, 'ShowMatch ' + a, 'ShowMatch, año por año', { pl, du:5700, a:+a, min:1500, dias:120, orden:l => l.map(x => { const f = fechaTitulo(x.t, a); return { x, k:f ? f[0] * 100 + f[1] : 9999 }; }).sort((p, q) => p.k - q.k).map(o => o.x) })),   // por fecha, como salieron
  unDia(90, 'ofertas', 'Escucho Ofertas', () => deBlender('Escucho Ofertas')), unDia(91, 'haa', 'Hay Algo Ahí', () => deBlender('Hay Algo Ahí')), unDia(92, 'dominbord', 'Dominbord', deDominbord), unDia(93, 'showmatch', 'ShowMatch', deShowmatch) ];
{ const i = ANTES.findIndex(c => c.b === 'Más canales'); ANTES.splice(i < 0 ? ANTES.length : i, 0, ...PROGRAMAS_TV); }
// la programación por horario también los usa
CONOCIDOS.showmatch = { ...CONOCIDOS.showmatch, ...SHOWMATCH }; CONOCIDOS.okupas = { '*':'PLDZl-a2g_Rcgh48Xvxf0ySZg6StaMBKq0' }; CONOCIDOS['policias en accion'] = { '*':'UU_Hg7gd3LcYqrJm6tsvHzew' };
