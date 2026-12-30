// 💙 Mundo Vélez: los últimos vivos y programas de los medios partidarios de Vélez Sarsfield (Liniers), leídos canal por canal.
// No busca en YouTube por palabra: así no se cuela otro Vélez, otro deporte ni videos sueltos de cualquiera.
// Usa la clave YT_KEY (2 unidades por canal) y corre como mucho una vez por hora. Uso: node scripts/fetch-velez.mjs carpeta_salida [usuario/repo]
import { writeFile, mkdir } from 'node:fs/promises';
import { otroDeporte } from './velez.mjs';
const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming';
// nombre y canal: el id, o el @usuario si no lo tengo (se resuelve una vez y queda guardado)
const MEDIOS = [['Vélez a Fondo', 'UCjW6Se17dvFHVdCfmU7NFqw'], ['Vélez Late', 'UCJLm_P9u8VWxNiVSdUmYjOA'], ['Pasión Fortinera', '@PasionFortinera'], ['Vélez 670', 'UCvywvWk9qiYCkBPA86TFkpA'],
  ['Vélez Debate', 'UCmKet5LnHUaIvZ2L9uYvptw'], ['Fortineras Sin Filtro', 'UCGuToZST1CyCfvsbp39kwbw'], ['Alma Fortinera Radio', 'UC0kSQ6pKDumr6aJqGY__OfQ'], ['El Grito Velezano', '@ElGritoVelezano'], ['Vélez TV (oficial)', 'UCsUtojmGridIlaAa3P44qbw']];
await mkdir(dir, { recursive:true });
const prev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/velezvivos.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null) || { ch:[] };
const key = process.env.YT_KEY;
if (!key) { console.log('Vélez: falta YT_KEY'); process.exit(0); }
if (prev.v === 1 && Date.now() - Date.parse(prev.at) < 55 * 60e3) { await writeFile(dir + '/velezvivos.json', JSON.stringify(prev)); console.log('Vélez: todavía fresco'); process.exit(0); }
const yt = async (p, q) => { const u = new URL('https://www.googleapis.com/youtube/v3/' + p); Object.entries({ ...q, key }).forEach(([k, v]) => u.searchParams.set(k, v)); const j = await (await fetch(u, { signal:AbortSignal.timeout(15000) })).json(); if (j.error) throw new Error(j.error.message); return j; };
const seg = s => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const ch = [];
for (const [n, ref] of MEDIOS) {
  const old = prev.ch.find(x => x.n === n);
  try {
    const id = ref[0] !== '@' ? ref : old?.id || (await yt('channels', { part:'id', forHandle:ref })).items?.[0]?.id;
    if (!id) { console.log('Vélez: no encontré', ref); continue; }
    const pl = await yt('playlistItems', { part:'contentDetails', playlistId:'UU' + id.slice(2), maxResults:30 });
    const ids = (pl.items || []).map(x => x.contentDetails.videoId);
    const vj = ids.length ? await yt('videos', { part:'snippet,liveStreamingDetails,contentDetails', id:ids.join(',') }) : { items:[] };
    const vids = (vj.items || []).map(v => { const L = v.liveStreamingDetails, st = v.snippet.liveBroadcastContent;
      return { id:v.id, t:v.snippet.title, k:st === 'live' ? 'live' : st === 'upcoming' ? 'soon' : L ? 'fue' : 'video', d:seg(v.contentDetails?.duration),
        a:L?.actualStartTime || L?.scheduledStartTime || v.snippet.publishedAt }; })
      .filter(v => (v.k !== 'video' || v.d > 180) && !otroDeporte(v.t) && !(v.k === 'soon' && Date.parse(v.a) < Date.now() - 3 * 3600e3) && Date.now() - Date.parse(v.a) < 60 * 864e5)
      .sort((a, b) => Date.parse(b.a) - Date.parse(a.a)).slice(0, 12);
    ch.push({ n, id, vids });
  } catch (e) { console.log('Vélez:', n, e.message.slice(0, 120)); if (old) ch.push(old); }
}
await writeFile(dir + '/velezvivos.json', JSON.stringify({ v:1, at:new Date().toISOString(), ch }));
console.log('Vélez, últimos vivos:', ch.map(c => `${c.n} (${c.id}) ${c.vids.filter(v => v.k !== 'video').length} vivos y ${c.vids.filter(v => v.k === 'video').length} videos`).join(' · '));
