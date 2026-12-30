// 🔴 Vivos "escondidos": canales que tienen un vivo 24/7 empezado hace mucho (A24, La Red, Radio 10, Cadena 3…)
// no lo muestran entre sus últimos 50 videos, así que FUNVS no lo veía. Este robot los busca con la API de YouTube
// (clave YT_KEY de GitHub, aparte de la tuya), de a poquito y con tope diario, y guarda los IDs de vivo de cada canal.
// FUNVS después los revisa casi gratis (1 unidad cada 50 videos).
// Uso: node scripts/fetch-ytlive.mjs carpeta_salida [usuario/repo]
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { readDb } from './gist.mjs';
import { NOTIYA } from './notiya.mjs';
const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming';
await mkdir(dir, { recursive:true });
const key = process.env.YT_KEY, SEARCH_MAX = 45, PER_RUN = 4;   // búsquedas por día y por pasada: 100 unidades cada una
const prev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/ytlive.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null) || { ch:{} };
const out = { at:new Date().toISOString(), day:prev.day, used:prev.used || 0, sq:prev.sq || 0, ch:prev.ch || {} };
const today = new Date(Date.now() - 8 * 3600e3).toISOString().slice(0, 10);   // día de YouTube: la cuota vuelve a las ~5 AM de acá
if (out.day !== today) { out.day = today; out.used = out.sq = 0; }
const done = async () => { await writeFile(dir + '/ytlive.json', JSON.stringify(out)); };
const db = await readDb().catch(() => null);
if (!key || !db) { await done(); console.log('Vivos: falta YT_KEY o la config'); process.exit(0); }
const yt = async (p, q) => { const u = new URL('https://www.googleapis.com/youtube/v3/' + p); Object.entries({ ...q, key }).forEach(([k, v]) => u.searchParams.set(k, v)); const j = await (await fetch(u)).json(); if (j.error) throw new Error(j.error.message); return j; };
const cids = [...new Set((db.chans || []).filter(c => c.platform === 'youtube' && c.ref?.channelId && !c.ref.video).map(c => c.ref.channelId).concat(NOTIYA.map(x => x[0])))];
for (const k of Object.keys(out.ch)) if (!cids.includes(k)) delete out.ch[k];
cids.forEach(c => out.ch[c] = out.ch[c] || { lives:[], s:0 });
// 📊 cuánto lleva gastado FUNVS en tus aparatos (solo números)
{ const q = Object.entries(db.ytq || {}).filter(([, v]) => v?.d === today); console.log('Cuota de tu clave hoy:', q.map(([k, v]) => `${k} ${v.u}`).join(' · ') || 'sin datos');
  const sh = db.ytShare; console.log('FUNVS revisó los vivos por última vez hace', sh ? Math.round((Date.now() - sh.at) / 6e4) + ' min, desde ' + String(sh.dev).split('-')[0] + ', con ' + Object.values(sh.st || {}).filter(x => x.st === 'live').length + ' en vivo y ' + Object.values(sh.st || {}).filter(x => x.st === '?').length + ' sin dato' : '?', '· cada', db.refresh, 'min'); }
// 1) estado de TODOS los canales: los vivos que ya conocía + los últimos videos de cada feed (gratis). Los que ya se sabe
//    que no están en vivo (videos comunes o vivos terminados) no se vuelven a preguntar: out.no
const feeds = await readFile(dir + '/ytfeeds.json', 'utf8').then(JSON.parse).catch(() => ({ ch:{} }));
const feed = c => feeds.ch?.[c] || [], no = new Set(prev.no || []), info = {}, visto = new Set(); let sinCuota = false;
const pedir = [...new Set(cids.flatMap(c => [...out.ch[c].lives, ...feed(c).filter(v => !no.has(v))]))];
for (let i = 0; i < pedir.length; i += 50) {
  const l = pedir.slice(i, i + 50);
  try { const j = await yt('videos', { part:'snippet,liveStreamingDetails,contentDetails', id:l.join(',') }); out.used += 1;
    l.forEach(v => visto.add(v)); (j.items || []).forEach(v => { info[v.id] = v; if (v.snippet.liveBroadcastContent === 'none') no.add(v.id); }); }
  catch (e) { console.log('videos:', e.message.slice(0, 120)); if (/quota/i.test(e.message)) { sinCuota = true; break; } }
}
const en = v => info[v]?.snippet.liveBroadcastContent === 'live', prox = v => info[v]?.snippet.liveBroadcastContent === 'upcoming';
const ended = [], nm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const nombre = Object.fromEntries([...NOTIYA.map(([c, n]) => [c, nm(n)]), ...(db.chans || []).filter(c => c.ref?.channelId).map(c => [c.ref.channelId, nm(c.name)])]);
const estado = c => {   // el principal: el que tiene el nombre del canal en el título y, si no, el que más gente mira (los estrenos, al final)
  const o = out.ch[c], ids = [...new Set([...o.lives, ...feed(c)])], prem = v => { const d = info[v].contentDetails?.duration; return !!d && d !== 'P0D'; }, vw = v => +info[v].liveStreamingDetails?.concurrentViewers || 0, p = v => (prem(v) ? 0 : 2) + ((nombre[c] || '').length > 2 && ` ${nm(info[v].snippet.title)} `.includes(` ${nombre[c]} `) ? 1 : 0);
  const l = ids.filter(en).sort((a, b) => p(b) - p(a) || vw(b) - vw(a)), s = ids.filter(prox).filter(v => Date.parse(info[v].liveStreamingDetails?.scheduledStartTime) > Date.now() - 3 * 3600e3).sort((a, b) => Date.parse(info[a].liveStreamingDetails.scheduledStartTime) - Date.parse(info[b].liveStreamingDetails.scheduledStartTime))[0], v = l[0] || s;
  o.now = v ? { st:l[0] ? 'live' : 'soon', vid:v, title:info[v].snippet.title, when:l[0] ? info[v].liveStreamingDetails?.actualStartTime : info[v].liveStreamingDetails.scheduledStartTime, viewers:l[0] ? vw(v) || null : null, prem:prem(v), others:l.slice(1, 6).map(x => ({ vid:x, title:info[x].snippet.title, viewers:vw(x) || null, prem:prem(x) })) } : { st:'off' };
};
if (!sinCuota) { for (const c of cids) {
  const o = out.ch[c], cortados = o.lives.filter(v => visto.has(v) && !en(v) && !prox(v)); o.lives = [...new Set([...o.lives.filter(v => !cortados.includes(v)), ...feed(c).filter(en)])].slice(0, 10);   // lo que no se pudo revisar, se conserva
  if (cortados.some(v => !feed(c).includes(v)) && !o.lives.length) ended.push(c); estado(c); }
  out.st = new Date().toISOString(); }
else out.st = prev.st;
// 2) buscar vivos escondidos: primero donde se cortó uno, después los que hace más que no busco. Los que ya muestran un vivo no hacen falta.
//    Las búsquedas se reparten en las 24 h (antes se iban todas a la madrugada)
const pasadas = ((Date.now() - 8 * 3600e3) % 864e5) / 3600e3, tope = Math.min(SEARCH_MAX, 8 + Math.ceil(SEARCH_MAX * pasadas / 24));
const order = [...ended, ...cids.filter(c => !ended.includes(c) && out.ch[c].now?.st !== 'live').sort((a, b) => out.ch[a].s - out.ch[b].s)];
let n = 0;
for (const c of order) {
  if (sinCuota || n >= PER_RUN || out.sq >= tope) break;
  if (!ended.includes(c) && Date.now() - out.ch[c].s < 3 * 3600e3) continue;   // no repetir antes de 3 h
  try {
    const j = await yt('search', { part:'id', channelId:c, eventType:'live', type:'video', maxResults:10 }); out.used += 100; out.sq++; n++;
    const ids = (j.items || []).map(x => x.id.videoId).filter(Boolean); out.ch[c].s = Date.now();
    if (ids.length) { const k = await yt('videos', { part:'snippet,liveStreamingDetails,contentDetails', id:ids.join(',') }); out.used++; (k.items || []).forEach(v => info[v.id] = v); out.ch[c].lives = [...new Set([...out.ch[c].lives, ...ids.filter(en)])].slice(0, 10); estado(c); }
  } catch (e) { console.log('search:', e.message.slice(0, 160)); break; }
}
{ const f = new Set(cids.flatMap(feed)); out.no = [...no].filter(v => f.has(v)); }
// 3) 📼 últimos vivos terminados de cada canal (para no perderte programas): lista de subidas (1 unidad) + datos del video (1 cada 50)
const vprev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/vods.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null) || { ch:{} };
const vods = { at:new Date().toISOString(), ch:{} };
const names = Object.fromEntries((db.chans || []).filter(c => c.ref?.channelId).map(c => [c.ref.channelId, c.name]));
let vu = 0;
for (const c of cids) {
  const old = vprev.ch?.[c];
  if (old && Date.now() - (old.s || 0) < 3 * 3600e3 || (old && sinCuota)) { vods.ch[c] = old; continue; }   // cada canal, como mucho cada 3 horas
  try {
    const pl = await yt('playlistItems', { part:'contentDetails', playlistId:'UU' + c.slice(2), maxResults:20 }); vu++;
    const ids = (pl.items || []).map(x => x.contentDetails.videoId).filter(Boolean);
    const vj = ids.length ? await yt('videos', { part:'snippet,liveStreamingDetails,contentDetails', id:ids.join(',') }) : { items:[] }; vu++;
    const dur = s => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
    const vids = (vj.items || []).filter(v => v.liveStreamingDetails?.actualEndTime && Date.now() - Date.parse(v.liveStreamingDetails.actualEndTime) < 21 * 864e5)
      .map(v => ({ id:v.id, t:v.snippet.title, a:v.liveStreamingDetails.actualStartTime, e:v.liveStreamingDetails.actualEndTime, d:dur(v.contentDetails?.duration),
        th:(v.snippet.thumbnails.medium || v.snippet.thumbnails.default || {}).url || '' }))
      .sort((x, y) => Date.parse(y.a) - Date.parse(x.a)).slice(0, 12);
    vods.ch[c] = { n:names[c] || '', s:Date.now(), vids };
  } catch (e) { if (/quota/i.test(e.message)) sinCuota = true; else console.log('vods:', e.message); if (old) vods.ch[c] = old; }
}
out.used += vu;
await writeFile(dir + '/vods.json', JSON.stringify({ ...vods, updated: new Date().toISOString() }));
console.log(`Últimos vivos: ${Object.values(vods.ch).reduce((a, x) => a + (x.vids?.length || 0), 0)} vivos terminados de ${Object.keys(vods.ch).length} canales (${vu} unidades)`);
await done();
console.log(`Vivos: ${n} búsquedas (${out.sq} hoy), ${Object.values(out.ch).filter(o => o.now?.st === 'live').length}/${cids.length} canales en vivo, ${pedir.length} videos revisados${sinCuota ? ', SIN CUOTA' : ''}, ${out.used} unidades hoy`);
