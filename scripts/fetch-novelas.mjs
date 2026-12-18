// 📺 Novelas argentinas: para cada novela del catálogo busca en YouTube las playlists de capítulos
// subidas por los canales OFICIALES (eltrece, Telefe, Pol-ka, América, etc.). Las que no están oficialmente
// quedan marcadas así (FUNVS no carga subidas de terceros). Primero recorre TODAS las playlists de eltrece, Telefe y
// Underground (barato: 1 unidad cada 50) y solo busca (100 unidades) las que no aparecieron ahí. Corre una vez por mes (o si cambia el catálogo).
// Uso: node scripts/fetch-novelas.mjs carpeta_salida [usuario/repo]
import { writeFile, mkdir } from 'node:fs/promises';
const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming';
await mkdir(dir, { recursive:true });
const CAT = [
  // [título, año, canal original, productora]
  ['Gasoleros', 1998, 'eltrece', 'Pol-ka'], ['Campeones de la vida', 1999, 'eltrece', 'Pol-ka'], ['Primicias', 2000, 'eltrece', 'Pol-ka'],
  ['099 Central', 2002, 'eltrece', 'Pol-ka'], ['Son amores', 2002, 'eltrece', 'Pol-ka'], ['Soy gitano', 2003, 'eltrece', 'Pol-ka'],
  ['Padre Coraje', 2004, 'eltrece', 'Pol-ka'], ['Sin código', 2004, 'eltrece', 'Pol-ka'], ['Hombres de honor', 2005, 'eltrece', 'Pol-ka'],
  ['Collar de esmeraldas', 2006, 'eltrece', 'Pol-ka'], ['Son de Fierro', 2007, 'eltrece', 'Pol-ka'], ['Valientes', 2009, 'eltrece', 'Pol-ka'],
  ['Malparida', 2010, 'eltrece', 'Pol-ka'], ['Herederos de una venganza', 2011, 'eltrece', 'Pol-ka'], ['Los Únicos', 2011, 'eltrece', 'Pol-ka'],
  ['Sos mi hombre', 2012, 'eltrece', 'Pol-ka'], ['Farsantes', 2013, 'eltrece', 'Pol-ka'], ['Guapas', 2014, 'eltrece', 'Pol-ka'],
  ['Mis amigos de siempre', 2014, 'eltrece', 'Pol-ka'], ['Esperanza mía', 2015, 'eltrece', 'Pol-ka'], ['Los ricos no piden permiso', 2016, 'eltrece', 'Pol-ka'],
  ['Las Estrellas', 2017, 'eltrece', 'Pol-ka'], ['Quiero vivir a tu lado', 2017, 'eltrece', 'Pol-ka'], ['Simona', 2018, 'eltrece', 'Pol-ka'],
  ['Mi hermano es un clon', 2018, 'eltrece', 'Pol-ka'], ['Argentina, tierra de amor y venganza', 2019, 'eltrece', 'Pol-ka', ['ATAV']],
  ['Separadas', 2020, 'eltrece', 'Pol-ka'], ['La 1-5/18', 2021, 'eltrece', 'Pol-ka', ['La 1 5 18', 'La 1518']], ['Solamente vos', 2013, 'eltrece', 'Pol-ka'], ['Noche y día', 2014, 'eltrece', 'Pol-ka'],
  ['Floricienta', 2004, 'eltrece', 'Cris Morena'], ['Patito feo', 2007, 'eltrece', 'Ideas del Sur'], ['Enseñame a vivir', 2009, 'eltrece', 'Ideas del Sur'],
  ['Muñeca brava', 1998, 'Telefe', 'Telefe'], ['Chiquititas', 1995, 'Telefe', 'Cris Morena'], ['Rebelde Way', 2002, 'América', 'Cris Morena'],
  ['Resistiré', 2003, 'Telefe', 'Telefe'], ['Amor en custodia', 2005, 'Telefe', 'Telefe'], ['Montecristo', 2006, 'Telefe', 'Telefe'],
  ['Casi Ángeles', 2007, 'Telefe', 'Cris Morena'], ['Lalola', 2007, 'América', 'Dori Media'], ['Los exitosos Pells', 2008, 'Telefe', 'Underground'],
  ['Botineras', 2009, 'Telefe', 'Underground'], ['El elegido', 2011, 'Telefe', 'Telefe'], ['Graduados', 2012, 'Telefe', 'Underground'],
  ['Dulce amor', 2012, 'Telefe', 'LC Acción'], ['Somos familia', 2014, 'Telefe', 'Telefe'], ['Educando a Nina', 2016, 'Telefe', 'Telefe'],
];
const OFICIAL = /^(eltrece|el trece|telefe|pol-?ka|polka producciones|am[eé]rica tv|underground|cris morena|ideas del sur|lc acci[oó]n|dori media|canal 13|artear|viacom|televisi[oó]n p[uú]blica)/i;
const key = process.env.YT_KEY;
const prev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/novelas.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null);
const VER = 'v2-' + CAT.length;   // cambia el catálogo o la forma de buscar → se rehace
const sameCat = prev?.cat === VER;
if (prev && sameCat && Date.now() - Date.parse(prev.updated) < 30 * 864e5) { await writeFile(dir + '/novelas.json', JSON.stringify(prev)); console.log('Novelas: reuso las del mes'); process.exit(0); }
if (!key) { if (prev) await writeFile(dir + '/novelas.json', JSON.stringify(prev)); console.log('Novelas: falta YT_KEY'); process.exit(0); }
const yt = async (path, p) => { const u = new URL('https://www.googleapis.com/youtube/v3/' + path); Object.entries({ ...p, key }).forEach(([k, v]) => u.searchParams.set(k, v)); return (await fetch(u)).json(); };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// canales oficiales, a partir de una playlist conocida de cada uno
const REFS = ['PL-4I35YERBxIHSLOUOoD7Y03O0O3Eldmz', 'PL1N7BKTuLUGsgW55TFRuupbZjy9V4bsTi', 'PLa_EcprC2xwK7AHo_wVnT2VrFOU2xkj0f'];
const toC = x => ({ id:x.id, t:x.snippet.title, ch:x.snippet.channelTitle, img:x.snippet.thumbnails?.medium?.url || '', n:x.contentDetails?.itemCount || 0 });
const todas = new Map();
const refs = await yt('playlists', { part:'snippet', id:REFS.join(',') });
if (refs.error) console.log('YouTube:', refs.error.message);
for (const channelId of new Set((refs.items || []).map(x => x.snippet.channelId))) {
  let pageToken = '', pag = 0;
  do {
    const j = await yt('playlists', { part:'snippet,contentDetails', channelId, maxResults:50, ...(pageToken ? { pageToken } : {}) });
    if (j.error) { console.log('YouTube:', j.error.message); break; }
    (j.items || []).map(toC).forEach(c => todas.set(c.id, c)); pageToken = j.nextPageToken || '';
  } while (pageToken && ++pag < 80);
}
console.log(`Novelas: ${todas.size} playlists en los canales oficiales`);
const CAP = /cap[ií]tulo|completo|episodio|temporada/i;
// el nombre tiene que estar como palabras sueltas; los nombres que son frases comunes, al principio del título
const COMUN = /^(las estrellas|simona|separadas|primicias|valientes|guapas|noche y dia|el elegido|son amores)$/;
const es = (c, names) => names.some(x => { const n = norm(x), t = norm(c.t); return COMUN.test(n) ? (t + ' ').startsWith(n + ' ') : (' ' + t + ' ').includes(' ' + n + ' '); });
const elegir = cand => { const l = cand.filter(c => c.n >= 5); const caps = l.filter(c => CAP.test(c.t)); return l.sort((a, b) => CAP.test(b.t) - CAP.test(a.t) || b.n - a.n).filter(c => !caps.length || CAP.test(c.t) || c.n >= 60).slice(0, 4); };
const out = [], usadas = new Set();
let sinCuota = false;
for (const [t, y, canal, prod, alias = []] of CAT) {
  const names = [t, ...alias]; let cand = [...todas.values()].filter(c => es(c, names));
  if (!cand.some(c => c.n >= 5) && !sinCuota) {
    const r = await yt('search', { part:'snippet', type:'playlist', maxResults:25, q:`${t} capítulos completos`, regionCode:'AR', relevanceLanguage:'es' });
    if (r.error) { console.log('YouTube:', r.error.message); sinCuota = true; }
    const ids = (r.items || []).filter(x => OFICIAL.test(x.snippet.channelTitle)).map(x => x.id.playlistId);
    if (ids.length) cand = ((await yt('playlists', { part:'snippet,contentDetails', id:ids.join(','), maxResults:50 })).items || []).map(toC).filter(c => es(c, names));
  }
  cand.forEach(c => usadas.add(c.id));
  let ops = elegir(cand);
  if (!ops.length) ops = prev?.novelas?.find(n => n.t === t)?.ops || [];   // si YouTube falló, no pierdo lo que ya estaba
  out.push({ t, y, canal, prod, ops });
}
// las listas largas o de capítulos que no están en el catálogo: para ver qué falta sumar
const otras = [...todas.values()].filter(c => !usadas.has(c.id) && c.n >= 10 && (/cap[ií]tulo|completo/i.test(c.t) || c.n >= 80)).map(c => ({ id:c.id, t:c.t, ch:c.ch, n:c.n })).slice(0, 600);
await writeFile(dir + '/novelas.json', JSON.stringify({ updated:new Date().toISOString(), cat:VER, novelas:out, otras }));
console.log(`Novelas: ${out.filter(n => n.ops.length).length}/${out.length} con playlists oficiales`);
