// 📺 Reconstrucción de casos (True Crime): notas y videos de noticieros de cada caso, con su fecha.
// Casos: js/recon-data.js, los que agregás vos en FUNVS (db.casos.recon) y el Archivo (js/casos-data.js).
// Notas: Google Noticias, por tramos de fechas (gratis). Videos: YouTube, una búsqueda por caso (100 unidades), con tope por día.
// Un archivo por caso (recon-ID.json) y un índice (recon.json). Uso: node scripts/fetch-recon.mjs carpeta_salida
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { readDb } from './gist.mjs';
const dir = process.argv[2] || '.', key = process.env.YT_KEY, POR_DIA = 16, POR_PASADA = 4, H = 36e5;
await mkdir(dir, { recursive:true });
const leer = async (f, v) => { const s = await readFile(new URL('../js/' + f, import.meta.url), 'utf8'); return new Function(s + '\nreturn ' + v + ';')(); };
const json = async f => { try { return JSON.parse(await readFile(dir + '/' + f, 'utf8')); } catch { return null; } };
const db = await readDb().catch(() => null), idx = await json('recon.json') || { c:{} }, hoy = new Date(Date.now() - 8 * H).toISOString().slice(0, 10);
if (idx.dia !== hoy) { idx.dia = hoy; idx.busq = 0; }
const mios = (Array.isArray(db?.casos?.recon) ? db.casos.recon : []).filter(c => /^[a-z0-9_-]{2,40}$/.test(c?.id || '') && c.n && /^\d{4}-\d\d-\d\d$/.test(c.desde || '')).slice(0, 40).map(c => ({ ...c, k:c.k?.length ? c.k : [c.n], mio:1 }));
const arch = (await leer('casos-data.js', 'CASOS')).map(c => ({ ...c, desde:c.h[0][0].length > 7 ? c.h[0][0] : c.h[0][0] + '-01', arch:1 }));
const CASOS = [...mios, ...await leer('recon-data.js', 'RECON'), ...arch.sort((a, b) => a.desde < b.desde ? 1 : -1)];

const ENT = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ' };
const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m).trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ''; };
const nz = s => ' ' + String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ';
const nombra = (c, t) => !c.no?.some(k => nz(t).includes(nz(k))) && c.k.some(k => nz(t).includes(nz(k)));
const pal = t => new Set(nz(t).split(' ').filter(w => w.length > 3));
const igual = (a, b) => { if (Math.abs(Date.parse(a.d) - Date.parse(b.d)) > 2 * 864e5) return false; const A = pal(a.t), B = pal(b.t), n = [...A].filter(w => B.has(w)).length; return n / Math.min(A.size, B.size) >= .7; };
const REDES = /^(facebook|instagram|x|twitter|tiktok|threads|youtube|reddit)(\.com)?$/i;
// quién cuenta como noticiero
const NOTICIERO = /noticias|noticiero|\b(tn|c5n|a24(com)?|ln\+?|la nacion|cronica( ?tv)?|canal ?(\d+|siete|trece|doce|diez|nueve)|telefe|telenoche|el ?trece|el ?doce|el nueve|eltrecetv|america( ?tv)?|infobae|tv publica|television publica|clarin|perfil|telam|radio|cadena 3|cba24n?|urgente24|diario|mdz|el destape|el litoral|rosario3|todo ?noticias|net ?tv|ip digital|26 ?tv|efe|dw|cnn|telesur|via pais|aire de santa fe|uno tv|multimedios|gente|pagina ?12)\b/;
const dia = (f, n) => new Date(Date.parse(f + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), full = f => f.length > 7 ? f : f.length > 4 ? f + '-01' : f + '-01-01';

// una pasada aparte por la autopsia y las pericias, sin límite de fechas
async function notas(c) {
  const hoyD = new Date().toISOString().slice(0, 10), T = [], corto = Date.parse(hoyD) - Date.parse(c.desde) < 40 * 864e5;
  if (corto) for (let d = dia(c.desde, -1); d <= hoyD && T.length < 14; d = dia(d, 3)) T.push([d, dia(d, 4)]);   // caso reciente: de a tres días
  else for (const [f] of (c.h || [[c.desde]]).filter(h => h[0] >= '2001' && h[0].length > 4).slice(0, 10)) T.push([dia(full(f), -1), dia(full(f), f.length > 7 ? 6 : 32)]);   // caso viejo: alrededor de cada momento
  const q = c.k.slice(0, 3).map(k => `"${k}"`).join(' OR '), out = [];
  for (const [a, b] of [...T, []]) {
    try {
      const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(a ? `(${q}) after:${a} before:${b}` : `(${q}) (autopsia OR pericia OR forense OR ADN)`)}&hl=es-419&gl=AR&ceid=AR:es-419`, { headers:{ 'User-Agent':'Mozilla/5.0 (mi-streaming news bot)' }, signal:AbortSignal.timeout(12000) });
      if (r.ok) for (const [, x] of (await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)) { const s = tag(x, 'source'); let t = tag(x, 'title'); if (s && t.endsWith(' - ' + s)) t = t.slice(0, -(s.length + 3)); const d = Date.parse(tag(x, 'pubDate')), l = tag(x, 'link');
        if (t && Number.isFinite(d) && /^https?:/.test(l) && !REDES.test(s) && nombra(c, t)) out.push({ t, l, s, d:new Date(d).toISOString() }); }
    } catch {}
    await new Promise(r => setTimeout(r, 350));
  }
  return out;
}
const seg = s => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const yt = async (p, q) => { const u = new URL('https://www.googleapis.com/youtube/v3/' + p); Object.entries({ ...q, key }).forEach(([k, v]) => u.searchParams.set(k, v)); const j = await (await fetch(u, { signal:AbortSignal.timeout(15000) })).json(); if (j.error) throw new Error(j.error.message); return j; };
async function videos(c) {
  const lugar = (c.l || '').split(',')[0].split(' y ')[0];
  const j = await yt('search', { part:'id', type:'video', q:`"${c.k[0]}" ${c.arch ? 'caso noticias' : lugar}`, maxResults:50, publishedAfter:(c.desde < '2005-05-01' ? '2005-04-23' : dia(c.desde, -1)) + 'T00:00:00Z', regionCode:'AR', relevanceLanguage:'es', order:'relevance' });
  const ids = (j.items || []).map(x => x.id.videoId).filter(Boolean); if (!ids.length) return [];
  return ((await yt('videos', { part:'snippet,contentDetails,status', id:ids.join(',') })).items || [])
    .filter(v => v.snippet.liveBroadcastContent === 'none' && v.status?.embeddable !== false && seg(v.contentDetails.duration) >= 40 && nombra(c, v.snippet.title) && NOTICIERO.test(nz(v.snippet.channelTitle).trim()))
    .map(v => ({ v:v.id, t:v.snippet.title, c:v.snippet.channelTitle, d:v.snippet.publishedAt, s:seg(v.contentDetails.duration) }));
}
// los nuevos primero; después los que siguen en curso (cada 6 h el primer mes); los del Archivo, una vez y cada 60 días
const espera = c => { const e = Date.now() - Date.parse(c.desde); return e < 30 * 864e5 ? 5.5 * H : !c.arch && e < 120 * 864e5 ? 72 * H : 60 * 24 * H; };
const cola = CASOS.filter((c, i) => CASOS.findIndex(x => x.id === c.id) === i).filter(c => { const x = idx.c[c.id]; return !x || Date.now() - Date.parse(x.at) > espera(c) || (x.k && x.k !== c.k.join('|')); })
  .sort((a, b) => (!!idx.c[a.id] - !!idx.c[b.id]) || (!!a.arch - !!b.arch) || (!!b.pri - !!a.pri));   // pri: los que pediste primero
// sin repetidas y con tope: si sobran, salen de los días con más notas (nunca las de la autopsia)
const FOR = /autopsia|necropsia|forens|pericia|perito|\badn\b/i;
function juntar(c, L, nn) {
  for (const x of L.filter(x => nombra(c, x.t)).sort((a, b) => a.d < b.d ? -1 : 1)) if (!nn.some(y => y.l === x.l || igual(x, y))) nn.push(x);
  for (let tope = 20; nn.length > 180 && tope > 2; tope--) { const q = {}; for (let i = nn.length; i--;) { const k = nn[i].d.slice(0, 10); if (!FOR.test(nn[i].t) && (q[k] = (q[k] || 0) + 1) > tope) nn.splice(i, 1); } }
}
// casos armados antes de que existiera la pasada de autopsias: solo notas, no gasta cuota
for (const c of CASOS.filter(c => idx.c[c.id] && !idx.c[c.id].f).slice(0, 12)) {
  const old = await json(`recon-${c.id}.json`); if (!old) continue; const nn = []; juntar(c, [...old.n, ...await notas(c)], nn);
  await writeFile(`${dir}/recon-${c.id}.json`, JSON.stringify({ ...old, n:nn })); Object.assign(idx.c[c.id], { n:nn.length, f:1 });
  console.log(`Autopsias · ${c.n}: ${nn.filter(x => FOR.test(x.t)).length} notas forenses de ${nn.length}`);
}
let n = 0;
for (const c of cola) {
  if (n >= POR_PASADA || !key || idx.busq >= POR_DIA) break; n++;
  try {
    const old = await json(`recon-${c.id}.json`) || { n:[], v:[] }; idx.busq++;
    const V = await videos(c), N = await notas(c), vids = [...new Map([...old.v, ...V].map(x => [x.v, x])).values()].filter(x => nombra(c, x.t)).sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 120), nn = [];
    juntar(c, [...old.n, ...N], nn);
    await writeFile(`${dir}/recon-${c.id}.json`, JSON.stringify({ at:new Date().toISOString(), n:nn, v:vids }));
    idx.c[c.id] = { at:new Date().toISOString(), n:nn.length, v:vids.length, k:c.k.join('|'), f:1 };
    console.log(`Reconstrucción · ${c.n}: ${nn.length} notas, ${vids.length} videos (${[...new Set(vids.map(x => x.c))].slice(0, 10).join(', ')})`);
  } catch (e) { console.log('Reconstrucción:', c.id, e.message.slice(0, 140)); if (/quota/i.test(e.message)) { idx.busq = POR_DIA; break; } }
}
idx.at = new Date().toISOString(); await writeFile(dir + '/recon.json', JSON.stringify(idx));
console.log(`Reconstrucción: ${Object.keys(idx.c).length}/${CASOS.length} casos listos, ${idx.busq} búsquedas hoy`);
