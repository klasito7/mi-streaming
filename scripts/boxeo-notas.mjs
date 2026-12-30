// 🥊 ¿La nota es de boxeo? Google Noticias devuelve cualquier cosa para "boxeo argentino" (Boxing Day, fútbol, famosos, publicaciones viejas de Facebook).
// Lo usa fetch-news.mjs para los temas box-*. Prueba: node scripts/boxeo-notas.mjs news.json
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f“”"«»‘’']/g, '');
const REDES = /^(facebook|instagram|x|twitter|tiktok|threads|youtube|reddit)(\.com)?$/;
const BOX = /\bbox\b|\bboxea|\bboxeo|boxistic|pugil|cuadrilatero|\bnocaut|\bnoque|\bko\b|\bpeso (mosca|gallo|pluma|ligero|welter|mediano|crucero|pesado|completo)|\b(super|mini|semi)?(mosca|gallo|pluma|welter|mediano|superwelter)\b.*(titulo|campeon)|(titulo|campeon).*\b(super|mini)?(mosca|gallo|pluma|ligero|welter|mediano)\b|\b(cmb|amb|omb|fib|wbc|wba|wbo|ibf)\b|(titulo|campeona?|defensa) (mundial|titular)|al ring|libra por libra|\bpesaje oficial\b|\b(inoue|canelo|usyk|crawford|fury|joshua|benavidez|chucaro sanchez)\b/;
const NO = /boxing day|premier|manchester|liverpool|\bnfl\b|\bnba\b|futbol|mundialito|messi|cristiano ronaldo|\bgol(es|azo)?\b|segunda division|formula 1|\bf1\b|motogp|ajedrez|tenis|\bboxes\b|kick ?boxing|\bufc\b|\bmma\b/;
const AR = /argentin|\bfab\b|luna park|casino (buenos aires|ba)\b|boxeo de primera|\bbdp\b|chucaro sanchez|princesita bermudez|baltazar noria|nahuel espindola|kevin gomez|karim crucce|sol baumstarh?t|joel contreras|braian arguello|junior zarate|puma martinez|pumita|brian castano|locomotora oliveras|la tigresa|monzon|ringo bonavena|locche|galindez/;
const MEDIO_AR = /\bole\b|tyc|clarin|la nacion|la capital|la17|jornada|pergamino|esquiu|deportv|espn argentina|cadena 3|mundo gremial|via libre|el norte|litoral|el dia|rio negro|la voz|uno (santa fe|entre rios)|aire de santa fe|perfil|ambito|cronica|tn\b|popular|el grafico|la gaceta|los andes|mdz|telam|rts medios|panorama/;
const AFUERA = /mexican|mexico|sinalo|sonor|hidalg|veracruz|inoue|canelo|chavez|usyk|cuban|cuba\b|dominican|puertorr|panam|colombian|venezol|espanol|japon|estadounidense|\bwbc\b|filipin|nicarag/;
export const esBoxeo = i => !REDES.test(norm(i.s).trim()) && BOX.test(norm(i.t)) && !NO.test(norm(i.t));
export function va(tema, i) {
  if (!esBoxeo(i)) return false; if (tema !== 'box-ar') return true;
  const t = norm(i.t); return AR.test(t) || (MEDIO_AR.test(norm(i.s)) && !AFUERA.test(t));
}
if (process.argv[1]?.endsWith('boxeo-notas.mjs') && process.argv[2]) {
  const { readFile } = await import('node:fs/promises'), l = JSON.parse(await readFile(process.argv[2], 'utf8')).items;
  for (const T of ['box-bdp', 'box-ar', 'box-mundo']) for (const i of l.filter(x => x.tp?.includes(T))) console.log(va(T, i) ? 'queda ' : 'FUERA ', T, '|', i.s, '|', i.t.slice(0, 110).replace(/\n/g, ' '));
}
