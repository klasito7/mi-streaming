// 🔎 True Crime: solo programas completos, de 30 minutos o más. Lee cada canal o playlist, mide todos los videos y descarta los recortes.
// Usa la clave YT_KEY y corre como mucho cada 12 horas. Uso: node scripts/fetch-truecrime.mjs carpeta_salida [usuario/repo]
import { writeFile, mkdir } from 'node:fs/promises';
const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming', MIN = 30 * 60, V = 3;
// clave, de dónde (@canal o playlist) y, si el canal sube otras cosas, qué tiene que decir el título
const FUENTES = [
  ['perito', ['PLPXxTLJu-5ZQ', '@AuraStreamTN'], /perito/i],
  ['barbano', ['PLoj6SpXtMWSCusJRobUFR1_hNzks9Dh8X']],
  ['dinosaur', ['@DinosaurVlogs']],
  ['racconto', ['UUYfRZtKaitm8k25KlBjQ2rw']]];   // Martín Candalaft | Racconto
await mkdir(dir, { recursive:true });
const prev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/truecrime.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null) || { f:{} };
const key = process.env.YT_KEY; if (!key) { console.log('True Crime: falta YT_KEY'); process.exit(0); }
if (prev.v === V && Date.now() - Date.parse(prev.at) < 12 * 3600e3) { console.log('True Crime: todavía fresco'); process.exit(0); }
const yt = async (p, q) => { const u = new URL('https://www.googleapis.com/youtube/v3/' + p); Object.entries({ ...q, key }).forEach(([k, v]) => u.searchParams.set(k, v)); const j = await (await fetch(u, { signal:AbortSignal.timeout(15000) })).json(); if (j.error) throw new Error(j.error.message); return j; };
const seg = s => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const f = {};
for (const [k, de, re] of FUENTES) {
  try {
    const ids = new Set(); let tot = 0;
    for (const x of de) {
      let pl = x, dueno = '';
      if (x[0] === '@') { const c = (await yt('channels', { part:'snippet,contentDetails', forHandle:x })).items?.[0]; if (!c) { console.log('True Crime: no encontré', x); continue; } pl = c.contentDetails.relatedPlaylists.uploads; dueno = c.snippet.title; }
      let token = '', n = 0, pag = 0;
      do { const j = await yt('playlistItems', { part:'snippet,contentDetails', playlistId:pl, maxResults:50, ...(token ? { pageToken:token } : {}) });
        (j.items || []).forEach(i => { n++; dueno ||= i.snippet.videoOwnerChannelTitle; if (!re || re.test(i.snippet.title) || x[0] !== '@') ids.add(i.contentDetails.videoId); }); token = j.nextPageToken; } while (token && ++pag < 60);
      console.log(`True Crime · ${k}: ${x} (${dueno}) ${n} videos`); tot += n;
    }
    const L = [...ids], vids = [], cuenta = {};
    for (let i = 0; i < L.length; i += 50) for (const v of (await yt('videos', { part:'snippet,contentDetails,status', id:L.slice(i, i + 50).join(',') })).items || []) {
      const d = seg(v.contentDetails.duration), t = d < 180 ? '<3' : d < 900 ? '3-15' : d < 1200 ? '15-20' : d < 1800 ? '20-30' : '30+'; cuenta[t] = (cuenta[t] || 0) + 1; if (d >= MIN && v.snippet.liveBroadcastContent === 'none' && v.status?.embeddable !== false) vids.push({ v:v.id, t:v.snippet.title, d, p:(v.snippet.publishedAt || '').slice(0, 10) }); }
    if (k === 'racconto') console.log('Racconto por duración:', JSON.stringify(cuenta));
    vids.sort((a, b) => a.p < b.p ? 1 : -1);
    if (vids.length) f[k] = vids; else if (prev.f[k]) f[k] = prev.f[k];
    console.log(`True Crime · ${k}: ${vids.length} completos de ${L.length}, promedio ${Math.round(vids.reduce((a, x) => a + x.d, 0) / 60 / (vids.length || 1))} min. Ej.: ${vids.slice(0, 8).map(x => `${x.t.slice(0, 70)} (${Math.round(x.d / 60)})`).join(' | ')}`);
  } catch (e) { console.log('True Crime:', k, e.message.slice(0, 140)); if (prev.f[k]) f[k] = prev.f[k]; }
}
await writeFile(dir + '/truecrime.json', JSON.stringify({ v:V, at:new Date().toISOString(), f }));
