// 📺 Novelas argentinas: para cada novela del catálogo busca en YouTube las playlists de capítulos
// subidas por los canales OFICIALES (eltrece, Telefe, Pol-ka, América, etc.). Las que no están oficialmente
// quedan marcadas así (FUNVS no carga subidas de terceros). Primero recorre TODAS las playlists de eltrece, Telefe y
// Underground (barato: 1 unidad cada 50) y solo busca (100 unidades) las que no aparecieron ahí. Corre una vez por mes (o si cambia el catálogo).
// Uso: node scripts/fetch-novelas.mjs carpeta_salida [usuario/repo]
import { writeFile, mkdir, readFile } from 'node:fs/promises';
const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming';
await mkdir(dir, { recursive:true });
const CAT = [
  // [título, año, canal original, productora]
  ['Gasoleros', 1998, 'eltrece', 'Pol-ka'], ['Campeones de la vida', 1999, 'eltrece', 'Pol-ka'], ['Primicias', 2000, 'eltrece', 'Pol-ka'],
  ['099 Central', 2002, 'eltrece', 'Pol-ka'], ['Son amores', 2002, 'eltrece', 'Pol-ka'], ['Soy gitano', 2003, 'eltrece', 'Pol-ka'],
  ['Padre Coraje', 2004, 'eltrece', 'Pol-ka'], ['Sin código', 2004, 'eltrece', 'Pol-ka'], ['Hombres de honor', 2005, 'eltrece', 'Pol-ka'],
  ['Collar de esmeraldas', 2006, 'eltrece', 'Pol-ka'], ['Son de Fierro', 2007, 'eltrece', 'Pol-ka'], ['Valientes', 2009, 'eltrece', 'Pol-ka'],
  ['Malparida', 2010, 'eltrece', 'Pol-ka'], ['Herederos de una venganza', 2011, 'eltrece', 'Pol-ka', ['Hedereros de una venganza']], ['Los Únicos', 2011, 'eltrece', 'Pol-ka'],
  ['Sos mi hombre', 2012, 'eltrece', 'Pol-ka'], ['Farsantes', 2013, 'eltrece', 'Pol-ka'], ['Guapas', 2014, 'eltrece', 'Pol-ka'],
  ['Mis amigos de siempre', 2014, 'eltrece', 'Pol-ka'], ['Esperanza mía', 2015, 'eltrece', 'Pol-ka'], ['Los ricos no piden permiso', 2016, 'eltrece', 'Pol-ka'],
  ['Las Estrellas', 2017, 'eltrece', 'Pol-ka'], ['Quiero vivir a tu lado', 2017, 'eltrece', 'Pol-ka'], ['Simona', 2018, 'eltrece', 'Pol-ka'],
  ['Mi hermano es un clon', 2018, 'eltrece', 'Pol-ka'], ['Argentina, tierra de amor y venganza', 2019, 'eltrece', 'Pol-ka', ['ATAV']],
  ['Separadas', 2020, 'eltrece', 'Pol-ka'], ['La 1-5/18', 2021, 'eltrece', 'Pol-ka', ['La 1 5 18', 'La 1518']], ['Solamente vos', 2013, 'eltrece', 'Pol-ka'], ['Noche y día', 2014, 'eltrece', 'Pol-ka', ['Noche & Día -']],
  ['Floricienta', 2004, 'eltrece', 'Cris Morena'], ['Patito feo', 2007, 'eltrece', 'Ideas del Sur'], ['Enseñame a vivir', 2009, 'eltrece', 'Ideas del Sur'],
  ['Muñeca brava', 1998, 'Telefe', 'Telefe'], ['Chiquititas', 1995, 'Telefe', 'Cris Morena'], ['Rebelde Way', 2002, 'América', 'Cris Morena'],
  ['Resistiré', 2003, 'Telefe', 'Telefe'], ['Amor en custodia', 2005, 'Telefe', 'Telefe'], ['Montecristo', 2006, 'Telefe', 'Telefe'],
  ['Casi Ángeles', 2007, 'Telefe', 'Cris Morena'], ['Lalola', 2007, 'América', 'Underground', ['La lola']], ['Los exitosos Pells', 2008, 'Telefe', 'Underground'],
  ['Botineras', 2009, 'Telefe', 'Underground'], ['El elegido', 2011, 'Telefe', 'Telefe'], ['Graduados', 2012, 'Telefe', 'Underground'],
  ['Dulce amor', 2012, 'Telefe', 'LC Acción'], ['Somos familia', 2014, 'Telefe', 'Telefe'], ['Educando a Nina', 2016, 'Telefe', 'Telefe'],
  ['Nano', 1994, 'eltrece', 'eltrece'], ['Poliladron', 1995, 'eltrece', 'eltrece'], ['Alén, luz de luna', 1996, 'eltrece', 'eltrece'], ['Verdad/Consecuencia', 1996, 'eltrece', 'eltrece'],
  ['Carola Casini', 1997, 'eltrece', 'eltrece'], ['RRDT', 1997, 'eltrece', 'eltrece'], ['El Hombre', 1999, 'eltrece', 'eltrece'], ['Por el nombre de Dios', 1999, 'eltrece', 'eltrece'],
  ['Ilusiones', 2000, 'eltrece', 'eltrece'], ['22, el loco', 2001, 'eltrece', 'eltrece'], ['Culpables', 2001, 'eltrece', 'eltrece'], ['El sodero de mi vida', 2001, 'eltrece', 'eltrece'],
  ['Durmiendo con mi jefe', 2003, 'eltrece', 'eltrece'], ['Locas de amor', 2004, 'eltrece', 'eltrece'], ['Los pensionados', 2004, 'eltrece', 'eltrece'], ['Botines', 2005, 'eltrece', 'eltrece'],
  ['Media falta', 2005, 'eltrece', 'eltrece'], ['Mujeres asesinas', 2005, 'eltrece', 'eltrece'], ['Una familia especial', 2005, 'eltrece', 'eltrece'], ['Juanita, la soltera', 2006, 'eltrece', 'eltrece'],
  ['Sos mi vida', 2006, 'eltrece', 'eltrece'], ['El hombre que volvió de la muerte', 2007, 'eltrece', 'eltrece'], ['Mujeres de nadie', 2007, 'eltrece', 'eltrece'], ['Por amor a vos', 2008, 'eltrece', 'eltrece'],
  ['Socias', 2008, 'eltrece', 'eltrece'], ['Tratame bien', 2009, 'eltrece', 'eltrece'], ['Alguien que me quiera', 2010, 'eltrece', 'eltrece'], ['Para vestir santos', 2010, 'eltrece', 'eltrece'],
  ['El Puntero', 2011, 'eltrece', 'eltrece'], ['Lobo', 2012, 'eltrece', 'eltrece'], ['Tiempos compulsivos', 2012, 'eltrece', 'eltrece'], ['Silencios de familia', 2016, 'eltrece', 'eltrece'],
  ['El Tigre Verón', 2019, 'eltrece', 'eltrece'], ['Buenos chicos', 2023, 'eltrece', 'eltrece'], ['Grande Pá', 1991, 'Telefe', 'Telefe'], ['Celeste, siempre Celeste', 1993, 'Telefe', 'Telefe'],
  ['Perla Negra', 1994, 'Telefe', 'Telefe'], ['Cebollitas', 1997, 'Telefe', 'Telefe'], ['Naranja y Media', 1997, 'Telefe', 'Telefe'], ['Verano del 98', 1998, 'Telefe', 'Telefe'],
  ['Cabecita', 1999, 'Telefe', 'Telefe'], ['Trillizos', 1999, 'Telefe', 'Telefe'], ['Luna Salvaje', 2000, 'Telefe', 'Telefe'], ['Enamorarte', 2001, 'Telefe', 'Telefe'],
  ['Provócame', 2001, 'Telefe', 'Telefe'], ['Yago, pasión morena', 2001, 'Telefe', 'Telefe'], ['Franco Buenaventura, el profe', 2002, 'Telefe', 'Telefe'], ['Costumbres argentinas', 2003, 'Telefe', 'Telefe'],
  ['Disputas', 2003, 'Telefe', 'Telefe'], ['Sol Negro', 2003, 'Telefe', 'Telefe'], ['Frecuencia 04', 2004, 'Telefe', 'Telefe'], ['Los Roldán', 2004, 'Telefe', 'Telefe'],
  ['Vidas robadas', 2008, 'Telefe', 'Telefe'], ['Un año para recordar', 2011, 'Telefe', 'Telefe'], ['Historia clínica', 2012, 'Telefe', 'Telefe'], ['Aliados', 2013, 'Telefe', 'Telefe'],
  ['Vecinos en guerra', 2013, 'Telefe', 'Telefe'], ['Camino al amor', 2014, 'Telefe', 'Telefe'], ['Señores Papis', 2014, 'Telefe', 'Telefe'], ['Viudas e hijos del Rock & Roll', 2014, 'Telefe', 'Telefe'],
  ['Por amarte así', 2016, 'Telefe', 'Telefe'], ['Amar después de amar', 2017, 'Telefe', 'Telefe'], ['Golpe al corazón', 2017, 'Telefe', 'Telefe'], ['100 días para enamorarse', 2018, 'Telefe', 'Telefe'],
  ['Campanas en la noche', 2019, 'Telefe', 'Telefe'],
];
const OFICIAL = /^(eltrece|el trece|telefe|pol-?ka|polka producciones|am[eé]rica tv|underground|cris morena|ideas del sur|lc acci[oó]n|dori media|canal 13|artear|viacom|televisi[oó]n p[uú]blica)/i;
const key = process.env.YT_KEY;
let prev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/novelas.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null);
const VER = 'v5-' + CAT.length;   // cambia el catálogo o la forma de buscar → se rehace
let capsPrev = await fetch(`https://raw.githubusercontent.com/${repo}/datos/novelas-caps.json?t=${Date.now()}`).then(r => r.ok ? r.text() : '{}').catch(() => '{}');
// catálogo nuevo: arranca con lo que ya estaba medido (data/novelas-semilla.json) y completa lo que falta al otro día, sin gastar dos veces
if (prev?.cat !== VER) { const s = JSON.parse(await readFile(new URL('../data/novelas-semilla.json', import.meta.url), 'utf8'));
  prev = { updated:new Date().toISOString(), cat:VER, novelas:s.novelas, falta:true }; capsPrev = JSON.stringify(s.caps); }
// si la pasada anterior se quedó sin cuota, se completa recién al otro día de YouTube (se renueva a las 4-5 de la mañana de acá)
const dia = t => new Date(t - 8 * 3600e3).toISOString().slice(0, 10);
const espera = prev?.falta ? dia(Date.parse(prev.updated)) === dia(Date.now()) : Date.now() - Date.parse(prev?.updated || 0) < 30 * 864e5;
if (espera) { await writeFile(dir + '/novelas.json', JSON.stringify(prev)); await writeFile(dir + '/novelas-caps.json', capsPrev); console.log('Novelas: reuso las del mes'); process.exit(0); }
if (!key) { await writeFile(dir + '/novelas-caps.json', capsPrev); if (prev) await writeFile(dir + '/novelas.json', JSON.stringify(prev)); console.log('Novelas: falta YT_KEY'); process.exit(0); }
let faltaCuota = false;   // YouTube da 10.000 unidades gratis por día, compartidas con FUNVS
const yt = async (path, p) => { const u = new URL('https://www.googleapis.com/youtube/v3/' + path); Object.entries({ ...p, key }).forEach(([k, v]) => u.searchParams.set(k, v)); const j = await (await fetch(u)).json(); if (j.error && /quota/i.test(j.error.message || '')) faltaCuota = true; return j; };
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
// 🎯 novelas que tienen su propio canal verificado, aparte del de eltrece (ahí están los capítulos enteros)
const PROPIO = { 'Los ricos no piden permiso':'@Losricosnopidenpermiso', 'Argentina, tierra de amor y venganza':'@argentinaeltrece', 'Simona':'@Simona', 'La 1-5/18':'@launo', 'Las Estrellas':'@LasEstrellas',
  'Separadas':'@Separadas', 'Quiero vivir a tu lado':'@Quieroviviratulado', 'Silencios de familia':'@silenciosdefamilia',
  // sin confirmar a mano: solo se usan si el canal se llama igual que la novela y tiene más de 15.000 suscriptores
  'Mi hermano es un clon':'@Mihermanoesunclon', 'Esperanza mía':'@EsperanzaMia', 'Mis amigos de siempre':'@Misamigosdesiempre', 'Noche y día':'@Nocheydia' };
async function propio(t) {
  if (!PROPIO[t]) return [];
  const x = (await yt('channels', { part:'snippet,contentDetails,statistics', forHandle:PROPIO[t] })).items?.[0]; if (!x || +x.statistics?.subscriberCount < 15000 || !norm(x.snippet.title).includes(norm(t).slice(0, 9))) return [];
  return [{ id:x.contentDetails.relatedPlaylists.uploads, t:`${t}: canal oficial`, ch:x.snippet.title, img:x.snippet.thumbnails?.medium?.url || '', n:+x.statistics?.videoCount || 0, propio:true }];
}
// el nombre tiene que estar como palabras sueltas; los nombres que son frases comunes, al principio del título
const COMUN = /^(las estrellas|simona|separadas|primicias|valientes|guapas|noche y dia|el elegido|son amores|nano|lobo|socias|botines|culpables|ilusiones|el hombre|aliados|media falta|cabecita|trillizos|provocame|disputas|noche dia|enamorarte)$/;
const es = (c, names) => !(names[0] === 'El Hombre' && /que volvio/.test(norm(c.t))) && names.some(x => { const n = norm(x), t = norm(c.t); return COMUN.test(n) ? (t + ' ').startsWith(n + ' ') : (' ' + t + ' ').includes(' ' + n + ' '); });
// entra en la lista y mide cada video: capítulos enteros = 18 minutos o más, que se puedan ver fuera de YouTube
const secs = d => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const caps = {};   // playlist → [[video, título, segundos]] cuando los capítulos enteros están mezclados con clips
// lo que ya se midió en la pasada anterior no se vuelve a medir (si la lista sigue con la misma cantidad de videos)
const medidas = new Map(), capsViejas = JSON.parse(capsPrev || '{}');
(prev?.novelas || []).forEach(n => (n.ops || []).forEach(o => { if (o.tipo) medidas.set(o.id, o); })); (prev?.descartes || []).forEach(o => medidas.set(o.id, o));
const descartes = [];
async function medir(c) {
  const m = medidas.get(c.id); if (m && m.n === c.n && (m.tipo !== 'separados' || capsViejas[c.id])) { c.caps = m.caps; c.tipo = m.tipo; if (m.tipo === 'separados') caps[c.id] = capsViejas[c.id]; return true; }
  if (faltaCuota) return false;
  const ids = []; let pageToken = '';
  do { const j = await yt('playlistItems', { part:'contentDetails', playlistId:c.id, maxResults:50, ...(pageToken ? { pageToken } : {}) }); if (j.error) return false;
    (j.items || []).forEach(x => ids.push(x.contentDetails.videoId)); pageToken = j.nextPageToken || ''; } while (pageToken && ids.length < 5000);
  const L = [], vistos = [...new Set(ids)];
  const tandas = []; for (let i = 0; i < vistos.length; i += 50) tandas.push(vistos.slice(i, i + 50));
  for (const j of await Promise.all(tandas.map(t => yt('videos', { part:'snippet,contentDetails,status', id:t.join(',') })))) { if (j.error) return false;
    (j.items || []).forEach(v => { const d = secs(v.contentDetails.duration); L.push([v.id, v.snippet.title, d, v.status?.embeddable !== false]); }); }
  const largos = L.filter(x => x[2] >= 18 * 60 && x[3] && (!c.propio || /cap[ií]tulo|final/i.test(x[1])));
  c.caps = largos.length; c.full = L.length > 0 && largos.length / L.length >= .7;
  c.momentos = c.propio || /momentos|ficciones para/i.test(c.t);
  // en las listas de "capítulos completos" viejas cada capítulo está cortado en partes: ésas van enteras, no se separan
  if (!c.full && c.momentos && largos.length >= 5) { c.mix = true; const num = x => +(/cap[ií]tulo\s*(\d+)/i.exec(x[1]) || [])[1] || 9999; caps[c.id] = largos.map(x => x.slice(0, 3)).sort((a, b) => num(a) - num(b)); }
  c.tipo = c.full ? 'enteros' : c.mix ? 'separados' : c.momentos ? 'clips' : 'partes';
  return true;
}
async function elegir(cand) {
  const l = cand.filter(c => c.n >= 5 && !/avances|exclusivo|backstage|entrevistas|bloopers/i.test(c.t)).sort((a, b) => /cap[ií]tulos? completo/i.test(b.t) - /cap[ií]tulos? completo/i.test(a.t) || b.n - a.n).sort((a, b) => !!b.propio - !!a.propio).slice(0, 9);
  await Promise.all(l.map(medir)); l.forEach(c => c.tipo && descartes.push({ id:c.id, n:c.n, caps:c.caps, tipo:c.tipo }));
  const vistas = new Set(), bien = l.filter(c => c.tipo && c.tipo !== 'clips').sort((a, b) => !!b.propio - !!a.propio);
  const solo = bien.filter(c => c.propio); if (solo.length) return solo;
  const L = bien.length ? bien : l;
  return L.filter(c => { const k = c.caps + ':' + c.n; if (vistas.has(k)) return false; vistas.add(k); return true; }).slice(0, 6);   // eltrece repite listas iguales
}
const out = [], usadas = new Set();
let sinCuota = false;
async function una([t, y, canal, prod, alias = []]) {
  const names = [t, ...alias]; let cand = [...await propio(t), ...[...todas.values()].filter(c => es(c, names))];
  if (!cand.some(c => c.n >= 5) && !sinCuota) {
    const r = await yt('search', { part:'snippet', type:'playlist', maxResults:25, q:`${t} capítulos completos`, regionCode:'AR', relevanceLanguage:'es' });
    if (r.error) { console.log('YouTube:', r.error.message); sinCuota = true; }
    const ids = (r.items || []).filter(x => OFICIAL.test(x.snippet.channelTitle)).map(x => x.id.playlistId);
    if (ids.length) cand = ((await yt('playlists', { part:'snippet,contentDetails', id:ids.join(','), maxResults:50 })).items || []).map(toC).filter(c => es(c, names));
  }
  cand.forEach(c => usadas.add(c.id));
  let ops = await elegir(cand);
  if (faltaCuota && ops.some(o => !o.tipo)) ops = prev?.novelas?.find(n => n.t === t)?.ops || ops;
  if (!ops.length) ops = prev?.novelas?.find(n => n.t === t)?.ops || [];   // si YouTube falló, no pierdo lo que ya estaba
  return { t, y, canal, prod, ops };
}
for (let i = 0; i < CAT.length; i += 6) out.push(...await Promise.all(CAT.slice(i, i + 6).map(una)));   // de a 6 a la vez
// las listas largas o de capítulos que no están en el catálogo: para ver qué falta sumar
const otras = [...todas.values()].filter(c => !usadas.has(c.id) && c.n >= 10 && (/cap[ií]tulo|completo/i.test(c.t) || c.n >= 80)).map(c => ({ id:c.id, t:c.t, ch:c.ch, n:c.n })).slice(0, 600);
await writeFile(dir + '/novelas-caps.json', JSON.stringify(caps));
await writeFile(dir + '/novelas.json', JSON.stringify({ updated:new Date().toISOString(), cat:VER, novelas:out, descartes, otras, falta:faltaCuota }));
console.log(`Novelas: ${out.filter(n => n.ops.length).length}/${out.length} con playlists oficiales`);
