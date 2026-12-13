// Cruza partidos de la agenda (futbolenvivoargentina.com) con los de ESPN, para tener marcador en vivo.
// Lo usan fetch-agenda.mjs (robot cada 30 min) y alertas.mjs (por si un partido marcado todavía no tenía su par).

export const SPORTS = {
  futbol:['⚽', 'Fútbol', 120], baloncesto:['🏀', 'Básquet', 150], beisbol:['⚾', 'Béisbol', 180], 'futbol-americano':['🏈', 'Fútbol americano', 210],
  hockey:['🏒', 'Hockey', 150], automovilismo:['🏎️', 'Automovilismo', 120], motociclismo:['🏍️', 'Motociclismo', 60], tenis:['🎾', 'Tenis', 180],
  voleibol:['🏐', 'Vóley', 120], ciclismo:['🚴', 'Ciclismo', 240], mma:['🥋', 'MMA', 240], padel:['🏓', 'Pádel', 120]
};

// competencia (como la escribe futbolenvivoargentina) → ligas de ESPN donde buscar. Lo primero que coincide gana.
const FUT = [
  [/reserva|sub[ -]?\d|juvenil|futsal|playa/i, []],
  [/women'?s super league 2/i, ['eng.w.2']], [/women'?s super league|wsl/i, ['eng.w.1']], [/champions league femenina|women'?s champions/i, ['uefa.wchampions']],
  [/bundesliga femenina/i, ['ger.w.1']], [/liga f\b|liga femenina espa/i, ['esp.w.1']], [/femenin/i, []],
  [/ucrania/i, ['ukr.1']], [/escocia|scottish/i, ['sco.1']], [/rusia/i, ['rus.1']],
  [/primera nacional/i, ['arg.2']], [/primera b metro|^primera b\b/i, ['arg.3']], [/primera c\b/i, ['arg.4']],
  [/copa argentina/i, ['arg.copa']], [/supercopa (argentina|internacional)/i, ['arg.supercopa']], [/trofeo de campeones/i, ['arg.trofeo']],
  [/liga profesional|lpf|torneo (apertura|clausura)|copa de la liga( profesional)?$/i, ['arg.1']],
  [/libertadores/i, ['conmebol.libertadores']], [/sudamericana/i, ['conmebol.sudamericana']], [/recopa/i, ['conmebol.recopa']],
  [/eliminatoria/i, ['fifa.worldq.conmebol', 'fifa.worldq.uefa']], [/copa am[eé]rica/i, ['conmebol.america']],
  [/mundial de clubes|club world/i, ['fifa.cwc']], [/intercontinental/i, ['fifa.intercontinental_cup']], [/mundial|copa del mundo/i, ['fifa.world']],
  [/amistoso/i, ['fifa.friendly', 'club.friendly']],
  [/champions/i, ['uefa.champions']], [/conference/i, ['uefa.europa.conf']], [/europa league/i, ['uefa.europa']], [/nations league/i, ['uefa.nations']],
  [/championship/i, ['eng.2']], [/fa cup/i, ['eng.fa']], [/carabao|efl cup|copa de la liga (inglesa|de inglaterra)/i, ['eng.league_cup']], [/premier/i, ['eng.1']],
  [/hypermotion|segunda divisi[oó]n/i, ['esp.2']], [/copa del rey/i, ['esp.copa_del_rey']], [/supercopa de espa/i, ['esp.super_cup']], [/la ?liga/i, ['esp.1']],
  [/coppa italia|copa italia/i, ['ita.coppa_italia']], [/serie b\b/i, ['ita.2']],
  [/brasil|brasileir|paulista|carioca|copa do brasil/i, ['bra.1', 'bra.copa_do_brazil', 'bra.camp.paulista', 'bra.camp.carioca']],
  [/serie a/i, ['ita.1', 'bra.1']],
  [/dfb|copa de alemania/i, ['ger.dfb_pokal']], [/2\. bundesliga/i, ['ger.2']], [/bundesliga/i, ['ger.1', 'aut.1']],
  [/copa de francia|coupe de france/i, ['fra.coupe_de_france']], [/ligue 1/i, ['fra.1']], [/ligue 2/i, ['fra.2']],
  [/portug/i, ['por.1', 'por.taca.portugal']], [/eredivisie|pa[ií]ses bajos|holanda/i, ['ned.1']], [/b[eé]lgica|pro league/i, ['bel.1']],
  [/turc|turqu|s[uü]per lig/i, ['tur.1']], [/knvb|copa de holanda/i, ['ned.cup']], [/national league/i, ['eng.5']], [/league one/i, ['eng.3']], [/league two/i, ['eng.4']], [/3\. liga/i, ['ger.3']], [/j1|jap[oó]n/i, ['jpn.1']], [/australia|a-league/i, ['aus.1']], [/dinamarca|superliga danesa/i, ['den.1']], [/suiza/i, ['sui.1']], [/rusia/i, ['rus.1']], [/escocia|scottish/i, ['sco.1']], [/grecia/i, ['gre.1']],
  [/liga mx|m[eé]xico/i, ['mex.1']], [/mls|leagues cup/i, ['usa.1', 'concacaf.leagues.cup']], [/concacaf/i, ['concacaf.champions']],
  [/saud[ií]|arabia/i, ['ksa.1']], [/uruguay/i, ['uru.1']], [/chile/i, ['chi.1']], [/colombia/i, ['col.1']], [/paraguay/i, ['par.1']],
  [/per[uú]|liga 1\b/i, ['per.1']], [/ecuador/i, ['ecu.1']], [/bolivia/i, ['bol.1']], [/venezuela/i, ['ven.1']]
];
const OTROS = {
  baloncesto:[[/wnba/i, ['basketball/wnba']], [/nba/i, ['basketball/nba']], [/ncaa|universitari|college/i, ['basketball/mens-college-basketball']]],
  beisbol:[[/mlb|grandes ligas/i, ['baseball/mlb']]],
  'futbol-americano':[[/nfl/i, ['football/nfl']], [/ncaa|universitari|college/i, ['football/college-football']]],
  hockey:[[/nhl/i, ['hockey/nhl']]],
  mma:[[/ufc/i, ['mma/ufc']]]
};
export function ligasFor(sport, comp) {
  if (sport === 'futbol') { const f = FUT.find(([re]) => re.test(comp || '')); return f ? f[1].map(l => 'soccer/' + l) : []; }
  const f = (OTROS[sport] || []).find(([re]) => re.test(comp || '')); return f ? f[1] : [];
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['club', 'atletico', 'deportivo', 'de', 'del', 'la', 'el', 'los', 'las', 'fc', 'cf', 'ca', 'sc', 'cd', 'ac', 'afc', 'sad', 'y', 'united', 'city', 'real', 'sporting', 'football', 'futbol']);
const ALIAS = { 'atl': 'atletico', 'gimnasia': 'gimnasia', 'newells': 'newell', 'newell s': 'newell', 'inter': 'internazionale', 'psg': 'paris', 'man': 'manchester' };
const words = n => new Set(norm(n).split(' ').map(w => ALIAS[w] || w).filter(w => w.length > 2 && !STOP.has(w)));
// mismo equipo si comparten una palabra "fuerte" (Vélez Sarsfield ~ Vélez); si alguno no tiene palabras fuertes, comparo entero
export const sameTeam = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return norm(a) === norm(b); for (const w of A) if (B.has(w)) return true; return false; };
const tNames = c => [c.team?.displayName, c.team?.shortDisplayName, c.team?.name, c.team?.location, c.athlete?.displayName].filter(Boolean);

const ymd = (t, add = 0) => { const d = new Date(Date.parse(t) + add * 864e5 - 5 * 3600e3); return d.toISOString().slice(0, 10).replace(/-/g, ''); };   // fecha de ESPN ≈ hora del este de EE. UU.
const cache = new Map();
export async function board(path, d) {
  const k = path + d; if (cache.has(k)) return cache.get(k);
  let j = null;
  try { const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard?dates=${d}&limit=300`); if (r.ok) j = await r.json(); } catch {}
  cache.set(k, j); return j;
}

// a cada item {sport, comp, start, home, away} le agrega espn:{p:'soccer/arg.1', id:'401…'} si lo encuentra
export async function espnFor(items, log = () => {}) {
  let n = 0;
  for (const it of items) {
    const ligas = ligasFor(it.sport, it.comp); if (!ligas.length) continue;
    const t = Date.parse(it.start);
    outer: for (const p of ligas) for (const add of [0, -1, 1]) {
      const sb = await board(p, ymd(it.start, add));
      for (const ev of sb?.events || []) {
        if (Math.abs(Date.parse(ev.date) - t) > 3 * 3600e3) continue;
        const cs = ev.competitions?.[0]?.competitors || []; if (cs.length !== 2) continue;
        const ok = (x, c) => tNames(c).some(n => sameTeam(x, n));
        if ((ok(it.home, cs[0]) && ok(it.away, cs[1])) || (ok(it.home, cs[1]) && ok(it.away, cs[0]))) { it.espn = { p, id:ev.id }; n++; break outer; }
      }
    }
  }
  log(`ESPN: ${n} de ${items.length} partidos nuevos con datos en vivo`);
  return n;
}
