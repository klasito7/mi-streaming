// 📜 Efemérides de la Argentina y del fútbol argentino: lee la página de cada día del año en Wikipedia ("18 de diciembre")
// y se queda con lo argentino: hechos, nacimientos y muertes de gente conocida. Una vez por mes.
// Uso: node scripts/fetch-efemerides-ar.mjs carpeta_salida [usuario/repo]
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const VER = 1;   // subirlo obliga a rearmar el archivo
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const limpiar = s => s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{[^{}]*\}\}/g, ' ').replace(/\[\[(?:Archivo|File|Imagen):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]/gi, '')
  .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&#\d+;/g, '-').replace(/\u200b|\u200e/g, '').replace(/\s+/g, ' ').trim();
const AR = /\bargentin[oa]s?\b/i, LUGAR = /\b(Buenos Aires|Argentina|Mar del Plata|Rosario|C[oó]rdoba \(Argentina\)|Avellaneda|La Plata|Malvinas)\b/;
const AFUERA = /^en [^,]{0,60}\b(Chile|España|Uruguay|Brasil|Estados Unidos|M[ée]xico|Per[uú]|Bolivia|Paraguay|Colombia|Venezuela|Italia|Francia|Alemania|Cuba|Ecuador)\b/i;
const FUT = /f[uú]tbol|Primera Divisi[oó]n|Copa Libertadores|Copa Sudamericana|Copa Am[ée]rica|Copa Intercontinental|River Plate|Boca Juniors|\bBoca\b|Racing Club|Club Atl[ée]tico|San Lorenzo de Almagro|Mundial de F[uú]tbol/i;
const FEO = /asesin|viol[óo]|violaci|femicid|descuartiz|suicid|secuestr|tortur|masacr|atentad|accidente/i;   // lo pesado no va en la tira (las fechas de la memoria están en js/efemerides.js)
const OFICIO_NO = /militar|criminal|asesin|represor|genocid|polic[ií]a|narco|porno/i;
const corto = t => { if (t.length > 190) { const i = t.search(/\.\s/); if (i > 40 && i < 190) t = t.slice(0, i); } return t.replace(/\.$/, ''); };

export function leerDia(raw) {
  const out = []; let sec = '', anio = 0;
  for (const l of raw.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').split('\n')) {
    const h = l.match(/^==\s*([^=]+?)\s*==\s*$/); if (h) { sec = /^Acontec/i.test(h[1]) ? 'hecho' : /^Nacim/i.test(h[1]) ? 'nace' : /^Fallec/i.test(h[1]) ? 'muere' : ''; anio = 0; continue; }
    if (!sec) continue;
    let m = l.match(/^\*\s*(?:\[\[)?(\d{3,4})(?:\]\])?( a\. ?C\.)?\s*:?\s*(.*)$/), cru;
    if (m) { anio = m[2] ? 0 : +m[1]; cru = m[3]; } else if ((m = l.match(/^\*\*\s*(.+)$/)) && anio) cru = m[1]; else continue;
    if (!anio || anio < 1580 || !cru.trim()) continue;
    const t = limpiar(cru); if (t.length < 12) continue;
    if (sec === 'hecho') {
      if (!(AR.test(t) || LUGAR.test(t)) || AFUERA.test(t) || FEO.test(t)) continue;
      const c = corto(t.replace(/\s*\(Argentina\)/g, '').replace(/^en Argentina,? /i, '')); if (c.length < 25 || c.length > 230) continue;
      out.push({ y:anio, k:'hecho', c:FUT.test(t) ? 'fut' : 'arg', t:c });
    } else {
      const w = cru.trim().match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/); if (!w) continue;   // sin artículo propio no entra
      const desc = t.slice(limpiar(w[0]).length).replace(/\((?:f|n)\.[^)]*\)/g, '').replace(/^[\s,]+|[\s.,]+$/g, '');
      if (!AR.test(desc) || OFICIO_NO.test(desc) || desc.length > 110) continue;
      out.push({ y:anio, k:sec, c:/futbolista|f[uú]tbol/i.test(desc) ? 'fut' : 'arg', t:`${limpiar(w[0])}, ${desc}`, p:w[1], ...(sec === 'nace' && /\(f\./.test(t) ? { m:1 } : {}) });
    }
  }
  return out;
}

async function main() {
  const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming', archivo = dir + '/efemerides-ar.json'; await mkdir(dir, { recursive:true });
  let prev = null; try { prev = JSON.parse(await readFile(archivo, 'utf8')); } catch {}
  if (prev?.dias && prev.ver === VER && Date.now() - Date.parse(prev.updated) < 30 * 864e5) { console.log('Efemérides AR: reuso las del mes'); return; }
  const api = async q => { for (let i = 0; i < 3; i++) { try { const r = await fetch('https://es.wikipedia.org/w/api.php', { method:'POST', headers:{ 'User-Agent':`FUNVS/1.0 (uso personal; github.com/${repo})`, 'Content-Type':'application/x-www-form-urlencoded' }, body:new URLSearchParams({ format:'json', formatversion:'2', action:'query', ...q }), signal:AbortSignal.timeout(60000) }); if (r.ok) return await r.json(); console.log('Wikipedia respondió', r.status); } catch (e) { console.log('Wikipedia:', e.message); } await new Promise(r => setTimeout(r, 3000 * (i + 1))); } return null; };
  const tit = MES.flatMap((m, i) => Array.from({ length:DIAS[i] }, (_, d) => [`${d + 1} de ${m}`, String(i + 1).padStart(2, '0') + '-' + String(d + 1).padStart(2, '0')])), clave = Object.fromEntries(tit);
  const dias = {};
  for (let i = 0; i < tit.length; i += 20) {
    const j = await api({ prop:'revisions', rvprop:'content', rvslots:'main', titles:tit.slice(i, i + 20).map(x => x[0]).join('|') });
    for (const p of j?.query?.pages || []) { const raw = p.revisions?.[0]?.slots?.main?.content; if (raw && clave[p.title]) dias[clave[p.title]] = leerDia(raw); }
  }
  // qué tan conocida es cada persona: el largo de su artículo
  const gente = [...new Set(Object.values(dias).flat().filter(x => x.p).map(x => x.p))], largo = {};
  for (let i = 0; i < gente.length; i += 50) {
    const j = await api({ prop:'info', redirects:'1', titles:gente.slice(i, i + 50).join('|') }), q = j?.query; if (!q) continue;
    const de = Object.fromEntries([...(q.normalized || []), ...(q.redirects || [])].map(x => [x.from, x.to])), L = Object.fromEntries((q.pages || []).map(p => [p.title, p.missing ? 0 : p.length || 0]));
    for (const g of gente.slice(i, i + 50)) { let t = g; for (let n = 0; n < 3 && de[t]; n++) t = de[t]; largo[g] = L[t] || 0; }
  }
  let n = 0;
  for (const d of Object.keys(dias)) {
    const l = dias[d], mejor = (k, c, max, min) => l.filter(x => x.k === k && x.c === c && (largo[x.p] || 0) >= min).sort((a, b) => largo[b.p] - largo[a.p]).slice(0, max);
    dias[d] = ['arg', 'fut'].flatMap(c => [...l.filter(x => x.k === 'hecho' && x.c === c).slice(-4).reverse(), ...mejor('nace', c, 2, 12000), ...mejor('muere', c, 1, 15000)]).map(({ p, ...x }) => x);
    n += dias[d].length; if (!dias[d].length) delete dias[d];
  }
  if (n < 300) { console.log(`Efemérides AR: muy pocos datos (${n}), dejo las anteriores`); return; }
  await writeFile(archivo, JSON.stringify({ updated:new Date().toISOString(), ver:VER, fuente:'Wikipedia', dias }));
  console.log(`Efemérides AR: ${n} en ${Object.keys(dias).length} días`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
