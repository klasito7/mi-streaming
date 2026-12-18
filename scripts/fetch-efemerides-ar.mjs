// 📜 Efemérides de la Argentina y del fútbol argentino: lee la página de cada día del año en Wikipedia ("18 de diciembre")
// y se queda con lo argentino: hechos, nacimientos y muertes de gente conocida. Una vez por mes.
// Uso: node scripts/fetch-efemerides-ar.mjs carpeta_salida [usuario/repo]
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const VER = 2;   // subirlo hace que el robot vuelva a leer todos los días (de a poco, sin borrar lo que hay)
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const limpiar = s => s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{[^{}]*\}\}/g, ' ').replace(/\[\[(?:Archivo|File|Imagen):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]/gi, '')
  .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&#\d+;/g, '-').replace(/\u200b|\u200e/g, '').replace(/\s+/g, ' ').trim();
const AR = /\bargentin[oa]s?\b/i, LUGAR = /\b(Buenos Aires|Argentina|Mar del Plata|Rosario(?=,| \(| se )|C[oó]rdoba \(Argentina\)|Avellaneda|La Plata|Malvinas)\b/;
const AFUERA = /^en [^,]{0,60}\b(Chile|España|Uruguay|Brasil|Estados Unidos|M[ée]xico|Per[uú]|Bolivia|Paraguay|Colombia|Venezuela|Italia|Francia|Alemania|Cuba|Ecuador)\b/i;
const FUT = /f[uú]tbol|Primera Divisi[oó]n|Copa Libertadores|Copa Sudamericana|Copa Am[ée]rica|Copa Intercontinental|River Plate|Boca Juniors|\bBoca\b|Racing Club|Club Atl[ée]tico|San Lorenzo de Almagro|Mundial de F[uú]tbol|Selecci[oó]n (?:de |de f[uú]tbol de )?Argentina|campe[oó]n(?:a)? del mundo|\bestadio\b/i, NOFUT = /b[aá]squet|baloncesto|boxe|rugby|tenis|automovil|f[oó]rmula 1|hockey/i;
const FEO = /asesin|viol[óo]|violaci|femicid|descuartiz|suicid|secuestr|tortur|masacr|atentad|accidente|desaparecid|tornado|covid|coronavirus|v[ií]ctima|muert[oa]s|fallecid|heridos|muere la|mueren/i;   // lo pesado no va en la tira (las fechas de la memoria están en js/efemerides.js)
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
      out.push({ y:anio, k:'hecho', c:FUT.test(t) && !NOFUT.test(t) ? 'fut' : 'arg', t:c.replace(/^(En|El|La|Los|Las|Se|Primer|Primera|Un|Una) /, x => x.toLowerCase()) });
    } else {
      const w = cru.trim().match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/); if (!w) continue;   // sin artículo propio no entra
      const desc = t.slice(limpiar(w[0]).length).replace(/\((?:f|n)\.[^)]*\)/g, '').replace(/^[\s,]+|[\s.,]+$/g, '');
      if (!AR.test(desc) || OFICIO_NO.test(desc) || desc.length > 110) continue;
      out.push({ y:anio, k:sec, c:/futbolista|f[uú]tbol|^(?:ex)?entrenador argentin/i.test(desc) ? 'fut' : 'arg', t:`${limpiar(w[0])}, ${desc}`, p:w[1], ...(sec === 'nace' && /\(f\./.test(t) ? { m:1 } : {}) });
    }
  }
  return out;
}

async function main() {
  const dir = process.argv[2] || '.', repo = process.argv[3] || 'klasito7/mi-streaming', archivo = dir + '/efemerides-ar.json'; await mkdir(dir, { recursive:true });
  let prev = null; try { prev = JSON.parse(await readFile(archivo, 'utf8')); } catch {}
  const J = prev?.ver === VER ? prev : { ver:VER, fuente:'Wikipedia', dias:prev?.dias || {}, leido:{} }, t0 = Date.now(), hoy = new Date(t0 - 3 * 3600e3);
  // despacio: un pedido cada 4 segundos; si Wikipedia pide esperar (429), se espera lo que diga o se sigue en la próxima pasada
  let ultimo = 0, frenado = false; const pausa = ms => new Promise(r => setTimeout(r, ms));
  const api = async q => {
    for (let i = 0; i < 2 && !frenado; i++) {
      await pausa(Math.max(0, ultimo + 4000 - Date.now())); ultimo = Date.now();
      try {
        const r = await fetch('https://es.wikipedia.org/w/api.php?' + new URLSearchParams({ format:'json', formatversion:'2', action:'query', maxlag:'5', ...q }), { headers:{ 'User-Agent':`FUNVS/1.0 (https://github.com/${repo}; uso personal)`, 'Accept-Encoding':'gzip' }, signal:AbortSignal.timeout(60000) });
        if (r.ok) { const j = await r.json(); if (!j.error) return j; console.log('Wikipedia:', j.error.code); }
        else console.log('Wikipedia respondió', r.status, 'espera', r.headers.get('retry-after'));
        const w = +r.headers.get('retry-after') || 30; if (w > 60 || i) { frenado = true; break; } await pausa(w * 1000);
      } catch (e) { console.log('Wikipedia:', e.message); }
    }
    return null;
  };
  // los días del año, arrancando por hoy; cada uno se vuelve a leer una vez por mes
  const todos = MES.flatMap((m, i) => Array.from({ length:DIAS[i] }, (_, d) => [`${d + 1} de ${m}`, String(i + 1).padStart(2, '0') + '-' + String(d + 1).padStart(2, '0')]));
  const h = todos.findIndex(x => x[1] === hoy.toISOString().slice(5, 10)), orden = [...todos.slice(h), ...todos.slice(0, h)].filter(x => !(t0 - (J.leido[x[1]] || 0) < 30 * 864e5));
  if (!orden.length) { console.log('Efemérides AR: ya están las del mes'); return; }
  let n = 0;
  for (let i = 0; i < orden.length && !frenado && Date.now() - t0 < 170e3; i += 10) {
    const tanda = orden.slice(i, i + 10), clave = Object.fromEntries(tanda), dias = {};
    const j = await api({ prop:'revisions', rvprop:'content', rvslots:'main', titles:tanda.map(x => x[0]).join('|') }); if (!j) break;
    for (const p of j.query?.pages || []) { const raw = p.revisions?.[0]?.slots?.main?.content; if (raw && clave[p.title]) dias[clave[p.title]] = leerDia(raw); }
    // qué tan conocida es cada persona: el largo de su artículo
    const gente = [...new Set(Object.values(dias).flat().filter(x => x.p).map(x => x.p))], largo = {}; let mal = false;
    for (let k = 0; k < gente.length; k += 50) {
      const q = (await api({ prop:'info', redirects:'1', titles:gente.slice(k, k + 50).join('|') }))?.query; if (!q) { mal = true; break; }
      const de = Object.fromEntries([...(q.normalized || []), ...(q.redirects || [])].map(x => [x.from, x.to])), L = Object.fromEntries((q.pages || []).map(p => [p.title, p.missing ? 0 : p.length || 0]));
      for (const g of gente.slice(k, k + 50)) { let t = g; for (let z = 0; z < 3 && de[t]; z++) t = de[t]; largo[g] = L[t] || 0; }
    }
    if (mal) break;
    for (const d of Object.keys(dias)) {
      const l = dias[d], mejor = (k, c, max, min) => l.filter(x => x.k === k && x.c === c && (largo[x.p] || 0) >= min).sort((a, b) => largo[b.p] - largo[a.p]).slice(0, max);
      J.dias[d] = ['arg', 'fut'].flatMap(c => [...l.filter(x => x.k === 'hecho' && x.c === c).slice(-4).reverse(), ...mejor('nace', c, 2, c === 'fut' ? 18000 : 14000), ...mejor('muere', c, 1, 15000)]).map(({ p, ...x }) => x);
      J.leido[d] = t0; n++;
    }
  }
  if (!n) { console.log('Efemérides AR: hoy no se pudo leer ninguno, sigo en la próxima pasada'); return; }
  J.updated = new Date().toISOString(); await writeFile(archivo, JSON.stringify(J));
  console.log(`Efemérides AR: ${n} días nuevos, van ${Object.keys(J.leido).length} de 366`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
