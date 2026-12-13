// 📅 Agenda deportiva de FUNVS: todo lo que pasan por TV según futbolenvivoargentina.com (fútbol + otros deportes),
// cruzado con ESPN para saber qué partidos tienen datos en vivo (para los avisos de Telegram).
// Fútbol: sale de tv.json (lo arma fetch-tv.mjs justo antes). Otros deportes: sus páginas, cada 3 horas.
// Uso: node scripts/fetch-agenda.mjs carpeta_datos [usuario/repo]
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { espnFor, SPORTS } from './espn-match.mjs';

const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming';
await mkdir(dir, { recursive:true });
const UA = { 'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', 'Accept-Language':'es-AR,es;q=0.9' };
const ENT = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', aacute:'á', eacute:'é', iacute:'í', oacute:'ó', uacute:'ú', ntilde:'ñ', Aacute:'Á', Eacute:'É', Iacute:'Í', Oacute:'Ó', Uacute:'Ú', Ntilde:'Ñ', uuml:'ü' };
const dec = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? ENT[e.toLowerCase()] ?? m);
const txt = s => dec(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const iso = (date, time) => { const m = (time || '').match(/(\d{1,2}):(\d{2})/); return m ? `${date}T${m[1].padStart(2, '0')}:${m[2]}:00-03:00` : `${date}T12:00:00-03:00`; };

let prev = null;
try { prev = JSON.parse(await readFile(dir + '/agenda.json', 'utf8')); } catch {}
if (!prev) try { const r = await fetch(`https://raw.githubusercontent.com/${repo}/datos/agenda.json?t=${Date.now()}`); if (r.ok) prev = await r.json(); } catch {}

/* ---------- otros deportes (cada página de futbolenvivoargentina.com/deporte/…) ---------- */
function parseSport(html, sport) {
  const body = html.slice(Math.max(0, html.indexOf('tablaPrincipal')));
  const out = []; let date = null, comp = '';
  for (const [, attrs, inner] of body.matchAll(/<tr([^>]*)>([\s\S]*?)<\/tr>/g)) {
    if (/cabeceraTabla/.test(attrs)) { const m = txt(inner).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) date = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; continue; }
    if (/cabeceraCompericion/.test(attrs)) { comp = txt(inner); continue; }
    const hora = inner.match(/<td class="hora[^"]*">([\s\S]*?)<\/td>/); if (!hora || !date) continue;
    const team = cls => { const m = inner.match(new RegExp(`<td class="${cls}[^"]*">([\\s\\S]*?)</td>`)); if (!m) return ''; const t = m[1].match(/<span title="([^"]+)"/); return t ? dec(t[1]).trim() : txt(m[1]); };
    // la competencia es la del encabezado (MotoGP, Fórmula E, NBA…); la etiqueta de la fila suele ser el evento (G.P. de Catar Carrera)
    const lab = dec((inner.match(/<label title="([^"]+)"/) || [])[1] || '').trim(), c = comp || lab;
    const ev = txt((inner.match(/<span class="eventoUnico">([\s\S]*?)<\/span>/) || [])[1] || '') || (lab && lab !== c ? lab : '');
    const channels = [...inner.matchAll(/<li[^>]*title="([^"]+)"/g)].map(m => dec(m[1]).trim());
    const home = team('local'), away = team('visitante');
    if (!(home && away) && !ev) continue;
    out.push({ sport, date, time:txt(hora[1]).match(/\d{1,2}:\d{2}/)?.[0] || '', comp:c || ev || sport, home, away, ev:home && away ? '' : ev, channels });
  }
  return out;
}
let others = prev?.v === 2 && prev?.otrosAt && Date.now() - Date.parse(prev.otrosAt) < 3 * 3600e3 ? (prev.items || []).filter(x => x.sport !== 'futbol') : null, otrosAt = prev?.otrosAt;
if (!others) {
  others = []; let ok = 0;
  for (const sp of Object.keys(SPORTS).filter(s => s !== 'futbol')) {
    try { const r = await fetch('https://www.futbolenvivoargentina.com/deporte/' + sp, { headers:UA }); if (!r.ok) throw new Error(r.status); others.push(...parseSport(await r.text(), sp)); ok++; }
    catch (e) { console.log('Agenda: no pude leer', sp, e.message); }
    await new Promise(r => setTimeout(r, 800));
  }
  if (ok) otrosAt = new Date().toISOString(); else others = (prev?.items || []).filter(x => x.sport !== 'futbol');
}

/* ---------- fútbol: de tv.json ---------- */
let tv = null;
try { tv = JSON.parse(await readFile(dir + '/tv.json', 'utf8')); } catch {}
const futbol = (tv?.matches || []).map(m => ({ sport:'futbol', date:m.date, time:(m.time || '').match(/\d{1,2}:\d{2}/)?.[0] || '', comp:m.comp, home:m.home, away:m.away, ev:'', channels:m.channels || [] }));
if (!futbol.length && prev) futbol.push(...(prev.items || []).filter(x => x.sport === 'futbol'));

/* ---------- armar y cruzar con ESPN ---------- */
const ayer = new Date(Date.now() - 864e5).toISOString().slice(0, 10), hasta = new Date(Date.now() + 8 * 864e5).toISOString().slice(0, 10);   // de ayer a 8 días
const old = new Map((prev?.items || []).map(x => [x.id, x]));
const items = [];
for (const x of [...futbol, ...others]) {
  const dd = x.date || (x.start || '').slice(0, 10); if (!dd || dd < ayer || dd > hasta) continue;
  const id = x.id || hash([x.sport, x.date, x.time, x.comp, x.home, x.away, x.ev].join('|'));
  const it = { id, sport:x.sport, start:x.start || iso(x.date, x.time), comp:x.comp, home:x.home, away:x.away, ev:x.ev, channels:x.channels };
  const o = prev?.v === 2 && old.get(id); if (o?.espn) it.espn = o.espn;
  items.push(it);
}
const sinDato = items.filter(x => !x.espn && x.home && x.away && Date.parse(x.start) > Date.now() - 4 * 3600e3);
await espnFor(sinDato, msg => console.log(msg));
items.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

// cobertura: por competencia, cuántos partidos tienen datos en vivo de ESPN
const cob = {};
for (const x of items) { const k = x.sport + '|' + x.comp; cob[k] = cob[k] || [0, 0]; cob[k][1]++; if (x.espn) cob[k][0]++; }
await writeFile(dir + '/agenda.json', JSON.stringify({ v:2, updated:new Date().toISOString(), otrosAt, fuente:'futbolenvivoargentina.com + ESPN', items, cobertura:cob }));
console.log(`Agenda: ${items.length} eventos (${items.filter(x => x.espn).length} con datos en vivo de ESPN)`);
for (const [k, [a, b]] of Object.entries(cob).sort((x, y) => y[1][1] - x[1][1])) console.log(`  ${a === b ? '✅' : a ? '🟡' : '❌'} ${k}: ${a}/${b}`);
