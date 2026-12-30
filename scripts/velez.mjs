// 💙 ¿La nota habla de Vélez Sarsfield de Liniers? Hay clubes con el mismo nombre en Chajarí, Catamarca y muchas ligas regionales.
// Lo usa fetch-news.mjs para el tema "velez". Prueba: node scripts/velez.mjs news.json (muestra qué queda y qué se va, con el motivo).
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '');
const PROPIAS = /velez\.com\.ar|velez ?670|mundo velez|fortin de velez|velez es /;   // medios del club o partidarios: pasa todo
// medios nacionales: cuando dicen "Vélez" a secas es el de Liniers
const NACIONALES = /^(infobae|(diario )?ole|tyc sports|clarin(\.com)?|(diario )?la nacion|pagina ?.?12|ambito|perfil|tn|todo noticias|dsports|directv sports|espn.*|deportv|bolavip.*|doble amarilla|el grafico|minutouno|minuto uno|yahoo.*|diario popular|cronica|telam|agencia noticias argentinas|noticias argentinas|futbolargentino\.com|vavel.*|la voz.*|onefootball|promiedos|tnt sports.*|fox sports.*|a24|c5n|lm neuquen|cadena 3.*|mdz.*|el destape|tycsports.*|goal.*|transfermarkt.*|afa|liga profesional.*|marca|as(\.com)?)$/;
// el Vélez de otro lado, o rivales de ligas regionales
const OTRO = /velez( sarsfield)? de (?!liniers|primera|visitante|local|quinteros|barros|gareca|bianchi|gustavo|guillermo|la mano|cara|cabeza|buenos aires|hoy|siempre|verdad)[a-z]{4,}|chajari|san lorenzo de (?!almagro)|parque daza|la florida|catamarca|liga (regional|chajariense|catamarquena|mercedina|sanrafaelina|departamental|del valle|interior)|torneo regional|federal amateur/;
const RIVALES = /\b(boca|river|racing|independiente|san lorenzo|huracan|estudiantes|gimnasia|newells?|rosario central|lanus|banfield|argentinos|tigre|colon|union|belgrano|talleres|instituto|godoy cruz|platense|barracas central|defensa y justicia|riestra|sarmiento|aldosivi|atletico tucuman|central cordoba|san martin|ferro|quilmes|libertadores|sudamericana|copa argentina|recopa|liga profesional|trofeo de campeones)\b/;
const RESULTADO = /campeon|corona|consagr|derrot|vencio|le gano|\bgano\b|goleo|empat|\bfinal\b|definir|\bcopa\b|torneo|clausura(?!r)|apertura|goleada|debut|semifinal|bicampe/, INFERIORES = /\b(cuarta|quinta|sexta|septima|octava|novena|decima) division\b|\bsub ?1\d\b|infantil/;
const PLANTEL = /tecnico|\bdt\b|entrenador|quinteros|refuerzo|mercado de pases|contrato/;
// recitales y actos en la cancha: nombran a Vélez pero no son del club
const SHOW = /recital|concierto|preventa|\bshows?\b|gebel|luis miguel|cuarteter|\bgira\b|en vivo en velez|((segunda|tercera|cuarta|otra|nueva) fecha|entradas).*velez|velez.*(venta general|(segunda|tercera|cuarta|nueva) fecha)/;

// otros deportes del club o de clubes con el mismo nombre (el futsal no: ese lo sigue)
const DEPORTE = /\b(basquet|basket|basquetbol|basketball|baloncesto|voley|volley|voleibol|handball|balonmano|hockey|natacion|patin|gimnasia (artistica|ritmica)|atletismo|rugby|tenis|softbol|aclav|liga federal)\b/;
export const otroDeporte = t => DEPORTE.test(norm(t));
// fichas automáticas de resultados y tablas: no son noticias
const FICHA = /- standings|h2h|marcador en directo|resultados en vivo|^[^:|,]{3,30} vs\.? [^:|,]{3,30}$|que paso un \d|efemerides/;
const LUGAR = /\b(barrio|calle|avenida|av\.?|plaza|escuela|hospital|localidad|departamento) (dalmacio )?velez/;

export function motivo({ t, s }) {   // '' = es el de Liniers; si no, por qué se va
  const n = norm(t), f = norm(s).trim();
  if (otroDeporte(n)) return 'otro deporte';
  if (n.trim().split(/\s+/).length < 3) return 'página del sitio, no una nota';
  if (PROPIAS.test(f)) return '';
  if (LUGAR.test(n)) return 'barrio, calle o lugar';
  if (FICHA.test(n)) return 'ficha automática';
  if (!/velez|liniers|amalfitani/.test(n)) return 'no nombra a Vélez en el título';
  if (/liniers|amalfitani/.test(n)) return SHOW.test(n) ? 'recital o acto en la cancha' : '';
  if (OTRO.test(n) && !NACIONALES.test(f) || /chajari|botineros/.test(f)) return 'otro Vélez';
  if (SHOW.test(n) && !RIVALES.test(n)) return 'recital o acto en la cancha';
  if (/plantillas? y estadisticas/.test(n)) return 'página de estadísticas';
  if (NACIONALES.test(f) || PLANTEL.test(n)) return '';
  if (INFERIORES.test(n)) return 'inferiores en un medio regional';
  if (RESULTADO.test(n) && !RIVALES.test(n)) return 'resultado sin un rival conocido';
  return '';
}
export const deLiniers = i => !motivo(i);

if (process.argv[1]?.endsWith('/velez.mjs') && process.argv[2]) {
  const { readFile } = await import('node:fs/promises'), l = JSON.parse(await readFile(process.argv[2], 'utf8')).items.filter(i => i.tp?.includes('velez'));
  for (const i of l) { const m = motivo(i); console.log(`${m ? 'FUERA ' : 'queda '} ${i.s} | ${i.t}${m ? '  → ' + m : ''}`); }
}
