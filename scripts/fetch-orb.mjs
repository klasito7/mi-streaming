// 📻 Radios de Argentina desde Onlineradiobox (una vez por día): nombre, link del audio, logo, géneros y ciudad.
// FUNVS las suma a la búsqueda de radios junto con Radio Browser (sin repetir).
// Uso: node scripts/fetch-orb.mjs carpeta_salida
import { writeFile, readFile, mkdir } from 'node:fs/promises';
const dir = process.argv[2] || '.', OUT = dir + '/radios-orb.json';
await mkdir(dir, { recursive:true });
const UA = { 'User-Agent':'Mozilla/5.0 (compatible; FUNVS-radios/1.0; uso personal, 1 vez por día)', 'Accept-Language':'es-AR,es' };

// una vez por día (si ya está y tiene menos de 20 h, no hago nada)
try { const old = JSON.parse(await readFile(OUT, 'utf8')); if (old.at && Date.now() - Date.parse(old.at) < 20 * 3600e3 && old.list?.length > 50 && !process.env.FORCE) { console.log('ORB: al día,', old.list.length, 'radios'); process.exit(0); } } catch {}

const ent = s => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const strip = s => ent(String(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attrs = tag => { const o = {}; for (const m of tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) o[m[1].toLowerCase()] = ent(m[2]); return o; };
const abs = u => !u ? '' : u.startsWith('//') ? 'https:' + u : u.startsWith('/') ? 'https://onlineradiobox.com' + u : u;
const ES = { news:'noticias', talk:'charla', sports:'deportes', politics:'política', folk:'folklore', christian:'cristiana', religious:'religiosa', classical:'clásica', oldies:'clásicos', 'top 40':'éxitos', hits:'éxitos', entertainment:'entretenimiento', community:'comunitaria', culture:'cultura', country:'country', latin:'latina', tropical:'tropical', cumbia:'cumbia', tango:'tango', rock:'rock', pop:'pop', jazz:'jazz', electronic:'electrónica', dance:'dance', reggaeton:'reggaetón', variety:'variada', music:'música', instrumental:'instrumental', blues:'blues', alternative:'alternativa', '80s':'80s', '90s':'90s', '70s':'70s', '60s':'60s' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function parse(html) {
  const out = [];
  // cada radio de la lista es un <li class="stations__station…"> con un botón de play que trae los datos (stream, radioName, radioImg…)
  const parts = html.split(/<li[^>]*class="[^"]*stations__station(?:[\s"])/i).slice(1);
  for (const p of parts) {
    const chunk = p.split(/<\/li>\s*<li[^>]*class="[^"]*stations__station[\s"]/i)[0].slice(0, 6000);
    const btn = (chunk.match(/<button[^>]*\bstream\s*=\s*"[^"]+"[^>]*>/i) || chunk.match(/<[^>]*\bstream\s*=\s*"[^"]+"[^>]*>/i) || [])[0];
    if (!btn) continue;
    const a = attrs(btn), url = abs(a.stream);
    if (!/^https?:\/\//.test(url)) continue;
    const name = (a.radioname || strip((chunk.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i) || chunk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || '')).trim();
    if (!name) continue;
    const tags = [...chunk.matchAll(/<a[^>]*href="\/ar\/genre\/[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)].map(m => strip(m[1])).filter(Boolean).slice(0, 3).map(t => ES[t.toLowerCase()] || t);
    const city = strip((chunk.match(/<a[^>]*href="\/ar\/(?!genre)[^"/]+\/?"[^>]*class="[^"]*city[^"]*"[^>]*>([\s\S]*?)<\/a>/i) || [])[1] || '');
    out.push({ id:'orb-' + (a.radioid || name.toLowerCase().replace(/\W+/g, '-')), name, url, logo:abs(a.radioimg || ''), tags:tags.join(' · '), place:city ? city + ', Argentina' : 'Argentina',
      hls:/m3u8/i.test(url) || /hls/i.test(a.streamtype || ''), src:'orb' });
  }
  return out;
}

const seen = new Map();
let empty = 0, first = '';
for (let p = 0; p < 260; p++) {
  const url = 'https://onlineradiobox.com/ar/' + (p ? '?p=' + p : '');
  let html = '';
  try { const r = await fetch(url, { headers:UA }); if (!r.ok) { console.log('ORB', url, r.status); break; } html = await r.text(); } catch (e) { console.log('ORB error', url, e.message); break; }
  if (!first) first = html;
  const got = parse(html); let nuevos = 0;
  for (const s of got) if (!seen.has(s.url)) { seen.set(s.url, s); nuevos++; }
  console.log('ORB página', p, '→', got.length, 'radios,', nuevos, 'nuevas');
  if (!nuevos) { if (++empty >= 2) break; } else empty = 0;
  await sleep(1200);
}
const list = [...seen.values()];
if (list.length < 30) {
  // no entendí la página (la cambiaron): dejo lo anterior y muestro un pedazo para ajustar el robot
  console.log('ORB: muy pocas radios (' + list.length + '), no piso lo anterior. Muestra del HTML:');
  const i = first.search(/stream\s*=|stations__station/i); console.log(first.slice(Math.max(0, i - 300), i + 1500));
  process.exit(0);
}
await writeFile(OUT, JSON.stringify({ at:new Date().toISOString(), list }));
console.log('ORB: guardadas', list.length, 'radios');
