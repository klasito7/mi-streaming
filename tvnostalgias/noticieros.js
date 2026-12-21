/* 📰 Noticieros por año de subida: TN, Telefe, Canal 13 (Telenoche) y Canal 7, leídos de su canal oficial de YouTube con tu clave de FUNVS.
   Cada año se busca una sola vez por aparato y queda guardado (el año en curso se renueva cada semana): hasta 3 tandas de unas 3 horas, con lo más visto de ese año.
   Una búsqueda gasta 100 unidades de las 10.000 diarias, y se hacen 1 o 2 por año y tipo. El año es el de la subida, no el de la emisión. */
const NOTIS = [[100, 'tn', 'TN', '@todonoticias'], [101, 'telefe', 'Telefe', '@Telefenoticias'], [102, 'trece', 'Canal 13', '@telenocheeltrece'], [103, 'siete', 'Canal 7', '@CanalSieteNoticias']];
const TIPOS_N = { long:'Largos, de 20 minutos o más', medium:'Recortes, de 4 a 20 minutos' }, TANDA_S = 3 * 3600, TANDAS_N = 3, HOY_A = +enBsAs().slice(0, 4);
const errorYT = e => /quota|rate/i.test(e.message) ? 'SE TERMINÓ LA CUOTA\nDE YOUTUBE DE HOY' : /sin clave/.test(e.message) ? 'HACE FALTA TU CLAVE\nDE YOUTUBE DE FUNVS' : 'NO SE PUDO BUSCAR\nPROBÁ DE NUEVO';
// reparte en tandas de unas 3 horas; adentro van por fecha
function enTandas(l, semilla) { const r = []; let t = [], s = 0; for (const x of mezclar(l, semilla)) { t.push(x); s += x.d; if (s >= TANDA_S) { r.push(t); t = []; s = 0; if (r.length === TANDAS_N) break; } }
  if (t.length && r.length < TANDAS_N) r.push(t); return r.map(q => q.sort((a, b) => a.y < b.y ? -1 : a.y > b.y ? 1 : 0)); }
const fichaN = id => leer('nc_' + id, null), guardadoN = (id, a, tipo) => { const g = leer(`nv_${id}_${a}_${tipo}`, null); return g && (a < HOY_A || Date.now() - g.at < 7 * DIA) ? g : null; };
async function canalN(id, arroba) { const g = fichaN(id); if (g) return g; const x = (await api('channels', { part:'snippet', forHandle:arroba })).items?.[0]; if (!x) throw new Error('canal'); const c = { ch:x.id, desde:Math.max(2005, +x.snippet.publishedAt.slice(0, 4)) }; guardar('nc_' + id, c); return c; }
async function buscarN(id, arroba, nom, a, tipo) {
  const g = guardadoN(id, a, tipo); if (g) return g.t; const c = await canalN(id, arroba), l = [], vistos = new Set(); let tk = '', s = 0;
  for (let p = 0; p < 2 && s < TANDA_S * TANDAS_N; p++) {   // la segunda página, solo si con la primera no alcanza
    const j = await api('search', { part:'snippet', channelId:c.ch, type:'video', order:'viewCount', maxResults:50, videoDuration:tipo, videoEmbeddable:'true', publishedAfter:`${a}-01-01T03:00:00Z`, publishedBefore:`${a + 1}-01-01T03:00:00Z`, ...(tk ? { pageToken:tk } : {}) });
    const ids = (j.items || []).map(x => x.id?.videoId).filter(i => i && !vistos.has(i)); ids.forEach(i => vistos.add(i)); if (!ids.length) break;
    for (const v of (await api('videos', { part:'snippet,contentDetails,status', id:ids.join(',') })).items || []) { const d = segs(v.contentDetails.duration), y = enBsAs(v.snippet.publishedAt);
      if (d < 60 || d > 4 * 3600 || v.status?.embeddable === false || v.snippet.liveBroadcastContent !== 'none' || +y.slice(0, 4) !== a) continue; l.push([v.id, v.snippet.title, d, y]); s += d; }
    tk = j.nextPageToken; if (!tk) break; }
  const t = enTandas(l.map(([i, tt, d, y]) => ({ id:i, t:tt, d, y })), id + a + tipo).map(q => q.map(x => [x.id, x.t, x.d, x.y])); guardar(`nv_${id}_${a}_${tipo}`, { at:Date.now(), t }); return t;
}
const NOTIS_TV = NOTIS.map(([n, id, nom, arroba]) => ({ id:'noti_' + id, n, nom:nom + ', por año', corto:nom, clave:id, b:'Noticieros, por año de subida', noti:true, l:[], nt:0, sel:{ a:HOY_A, tipo:'long', tanda:0, ...leer('ns_' + id, {}) },
  items() { return this.l; }, elegir(c) { Object.assign(this.sel, c); guardar('ns_' + id, this.sel); },
  anios() { const d = fichaN(id)?.desde || 2006; return Array.from({ length:HOY_A - d + 1 }, (_, i) => d + i); },
  vacio(a) { return Object.keys(TIPOS_N).every(t => guardadoN(id, a, t)?.t.length === 0); },
  async cargar() { const s = this.sel, a = s.a, tipo = s.tipo; let t, real = tipo; this.error = '';   // si de ese año no hay largos, van los recortes, y al revés
    try { t = await buscarN(id, arroba, nom, a, tipo); if (!t.length && s.a === a && s.tipo === tipo) { real = tipo === 'long' ? 'medium' : 'long'; t = await buscarN(id, arroba, nom, a, real); } }
    catch (e) { throw new Error(this.error = errorYT(e)); }
    if (s.a !== a || s.tipo !== tipo) return; this.real = real; this.nt = t.length; if (s.tanda >= t.length) this.elegir({ tanda:0 }); this.l = (t[s.tanda] || []).map(([i, tt, d, y]) => ({ id:i, t:tt, d, y, a, c:nom }));
    if (!t.length) throw new Error(`NO HAY NADA\nSUBIDO EN ${a}`); } }));
{ const i = ANTES.findIndex(c => c.b === 'Aire'); ANTES.splice(i < 0 ? ANTES.length : i, 0, ...NOTIS_TV); }
