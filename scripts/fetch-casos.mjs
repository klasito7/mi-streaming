// Novedades de los casos de True Crime: busca cada caso de js/casos-data.js en Google Noticias y guarda casos.json.
// Corre cada 6 horas (o antes si cambiaron las fichas). Uso: node scripts/fetch-casos.mjs salida/
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const dir = process.argv[2] || '.', out = dir + '/casos.json';
const src = await readFile(new URL('../js/casos-data.js', import.meta.url), 'utf8');
const CASOS = new Function(src + '\nreturn CASOS;')(), ver = createHash('sha1').update(src).digest('hex').slice(0, 10);
let old = {}; try { old = JSON.parse(await readFile(out, 'utf8')); } catch {}
if (old.ver === ver && Date.now() - Date.parse(old.updated || 0) < 5.8 * 36e5) { console.log('casos: todavía está al día'); process.exit(0); }

const ENT = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ' };
const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m).trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ''; };
const nz = s => ' ' + s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ';
// el título tiene que nombrar el caso: con el apellido suelto de Google entra cualquier cosa
const nombra = (c, t) => !c.no?.some(k => nz(t).includes(nz(k))) && c.k.some(k => nz(t).includes(nz(k)));
// el mismo hecho contado por varios medios en pocos días: queda uno
const pal = t => new Set(nz(t).split(' ').filter(w => w.length > 3));
const igual = (a, b) => { if (Math.abs(Date.parse(a.d) - Date.parse(b.d)) > 5 * 864e5) return false; const A = pal(a.t), B = pal(b.t), n = [...A].filter(w => B.has(w)).length; return n / Math.min(A.size, B.size) >= .6; };
const DIAS = 120, desde = new Date(Date.now() - DIAS * 864e5).toISOString(), n = {}; let ok = 0, mal = 0;
for (const c of CASOS) {
  const prev = (old.n?.[c.id] || []).filter(x => x.d >= desde && nombra(c, x.t)); let its = [];
  try {
    const q = c.k.slice(0, 4).map(k => `"${k}"`).join(' OR ') + ' when:60d';
    const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`, { headers:{ 'User-Agent':'Mozilla/5.0 (mi-streaming news bot)' }, signal:AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    its = [...(await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => { const s = tag(x, 'source'); let t = tag(x, 'title'); if (s && t.endsWith(' - ' + s)) t = t.slice(0, -(s.length + 3));
      const d = Date.parse(tag(x, 'pubDate')); return { t, l:tag(x, 'link'), d:Number.isFinite(d) ? new Date(d).toISOString() : '', s }; })
      .filter(i => i.t && /^https?:/.test(i.l) && i.d >= desde && nombra(c, i.t)); ok++;
  } catch (e) { mal++; console.log(`${c.id}: ${e.message}`); }
  const todo = []; for (const i of [...prev, ...its].sort((a, b) => a.d < b.d ? 1 : -1)) if (todo.length < 12 && !todo.some(x => igual(x, i))) todo.push(i);
  if (todo.length) n[c.id] = todo;
  await new Promise(r => setTimeout(r, 400));
}
if (!ok) { console.log('casos: no respondió ninguna búsqueda, queda lo anterior'); process.exit(1); }
await mkdir(dir, { recursive:true });
await writeFile(out, JSON.stringify({ updated:new Date().toISOString(), ver, n }));
console.log(`casos: ${Object.values(n).reduce((s, x) => s + x.length, 0)} noticias de ${Object.keys(n).length} casos (${mal} búsquedas fallidas)`);
