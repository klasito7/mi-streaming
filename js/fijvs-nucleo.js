/* FIJVS · núcleo compartido por la app (fijvs/) y la tarjeta de FUNVS (js/fijvs.js): agenda, picks, resultados y puntos.
   Picks en localStorage 'fijvs' → { v:1, p:{ id:pick } }. FUNVS los lleva a db.fijvs (Gist privado) y así viajan entre aparatos.
   pick: { id, sp, p (liga ESPN), date, comp, h, a, w:'h'|'d'|'a', m:'aj'|'co'|'pa', hs, as, s, ph, pa, u (última edición), del, r }
   r (resultado): { hs, as, sc, names, top, topN, pts, nul, man } */
const Fij = (() => {
  const KEY = 'fijvs', TZ = 'America/Argentina/Buenos_Aires';
  const API = 'https://site.api.espn.com/apis/site/v2/sports/', AGENDA = 'https://raw.githubusercontent.com/klasito7/mi-streaming/datos/agenda.json';
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const day = t => new Date(t).toLocaleDateString('en-CA', { timeZone:TZ });
  const hour = t => new Date(t).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZone:TZ });
  const FAV = { futbol:/v[eé]lez sarsfield|^v[eé]lez$/i, baloncesto:/philadelphia 76ers/i };
  const esFav = x => !!FAV[x.sport || x.sp]?.test(x.home || x.h || '') || !!FAV[x.sport || x.sp]?.test(x.away || x.a || '');

  /* ---------- picks ---------- */
  const load = () => { const d = ls.get(KEY, null); return d && d.p ? d : { v:1, p:{} }; };
  const store = d => ls.set(KEY, d);
  const setPick = (id, pick) => { const d = load(); d.p[id] = { ...pick, u:Date.now() }; store(d); return d.p[id]; };
  // junta dos juegos de picks: gana la edición más nueva; el resultado se conserva venga de donde venga
  function merge(a, b) {
    const out = { v:1, p:{ ...(a?.p || {}) } };
    for (const [id, y] of Object.entries(b?.p || {})) {
      const x = out.p[id]; if (!x) { out.p[id] = y; continue; }
      const n = (y.u || 0) > (x.u || 0) ? y : x, o = n === y ? x : y;
      out.p[id] = n.r || !o.r || n.del ? n : { ...n, r:o.r };
    }
    return out;
  }
  const vivo = p => p && !p.del && (p.w || p.hs != null || p.s || p.ph || p.pa);
  const lista = d => Object.values((d || load()).p).filter(vivo);

  /* ---------- puntos ---------- */
  const PTS = { gana:1, exacto:3, gol:2, margen:1, goleador:3 };
  const margen = n => n <= 6 ? 'aj' : n <= 14 ? 'co' : 'pa';
  const MARG = { aj:'Ajustado (1 a 6)', co:'Cómodo (7 a 14)', pa:'Paliza (15 o más)' };
  function score(p) {
    const r = p.r; if (!r || r.nul) return null;
    const o = { n:0, base:0, gol:0, ok:null, exact:false, det:[] }, real = r.hs > r.as ? 'h' : r.hs < r.as ? 'a' : 'd';
    if (p.w) {
      o.ok = p.w === real;
      if (p.hs != null && p.as != null && +p.hs === r.hs && +p.as === r.as) { o.exact = true; o.base = PTS.exacto; o.det.push('Resultado exacto +' + PTS.exacto); }
      else if (o.ok) { o.base = PTS.gana; o.det.push((real === 'd' ? 'Empate' : 'Ganador') + ' +' + PTS.gana); }
      else o.det.push(real === 'd' ? 'Fue empate' : 'Ganó ' + (real === 'h' ? p.h : p.a));
      if (p.m) { if (o.ok && margen(Math.abs(r.hs - r.as)) === p.m) { o.base += PTS.margen; o.det.push('Diferencia +' + PTS.margen); } else o.det.push('Diferencia no'); }
    }
    for (const k of [p.ph, p.pa]) if (k) { if ((r.sc || []).includes(k.id) || (r.names || []).some(n => nrm(n) === nrm(k.name))) { o.gol += PTS.gol; o.det.push(`Gol de ${k.name} +${PTS.gol}`); } else o.det.push(r.man ? `${k.name}: sin dato` : `${k.name} no hizo gol`); }
    if (p.s) { if ((r.top || []).includes(p.s.id)) { o.gol += PTS.goleador; o.det.push(`Goleador ${p.s.name} +${PTS.goleador}`); } else o.det.push(r.topN ? `Goleador fue ${r.topN} (${r.pts})` : 'Goleador: sin dato'); }
    o.n = o.base + o.gol; return o;
  }

  /* ---------- agenda (futbolenvivoargentina.com + ESPN, la junta el robot de FUNVS cada 30 min) ---------- */
  async function agenda(force) {
    let d = ls.get('agData', null);
    if (d?.items && !force && Date.now() - d._at < 10 * 60e3) return d;
    try { const r = await fetch(AGENDA + '?t=' + Math.floor(Date.now() / 300e3)); if (!r.ok) throw new Error(r.status); const j = await r.json(); if (j?.items) { j._at = Date.now(); d = j; ls.set('agData', j); } } catch (e) { if (!d) throw e; }
    return d;
  }
  const FEM = /femenin|women|frauen|campeonas|\bliga f\b|wnba/i;   // fútbol femenino: pidió sacarlo
  const sirve = x => x.home && x.away && !FEM.test(`${x.comp} ${x.home} ${x.away}`) && (x.sport === 'futbol' || x.sport === 'baloncesto' && /^nba\b/i.test(x.comp));
  const idOf = x => x.espn?.id || 'm-' + x.id;

  /* ---------- ESPN ---------- */
  const ymd = t => new Date(Date.parse(t) - 5 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
  const mem = new Map();
  async function getJ(u, ttl) {
    const c = mem.get(u); if (c && Date.now() - c.at < ttl) return c.j;
    const ct = new AbortController(), to = setTimeout(() => ct.abort(), 12e3);
    try { const r = await fetch(u, { signal:ct.signal }); if (!r.ok) throw new Error('ESPN respondió ' + r.status); const j = await r.json(); j._leido = Date.now(); mem.set(u, { at:Date.now(), j }); return j; } finally { clearTimeout(to); }
  }
  const num = c => { const s = c?.score; return +(s && typeof s === 'object' ? s.displayValue ?? s.value : s) || 0; };
  function simple(ev, comp) {
    comp = comp || ev.competitions?.[0]; const h = comp?.competitors?.find(c => c.homeAway === 'home'), a = comp?.competitors?.find(c => c.homeAway === 'away'); if (!h || !a) return null;
    const st = ev.status || comp.status || {}, t = st.type || {}, nul = /postpon|cancel|suspend|abandon|forfeit/i.test(t.name || '');
    const T = c => ({ id:String(c.team?.id || c.id), name:c.team?.displayName || '', abr:c.team?.abbreviation || '', short:c.team?.shortDisplayName || c.team?.abbreviation || '', logo:c.team?.logo || c.team?.logos?.[0]?.href || '', rec:(c.records || c.record || []).map?.(r => [r.type || r.name, r.summary || r.displayValue]) || [] });
    const g = (comp.details || []).filter(d => d.scoringPlay && !d.ownGoal && !d.shootout).map(d => d.athletesInvolved?.[0] || d.participants?.[0]?.athlete).filter(Boolean);
    return { id:String(ev.id), date:ev.date || comp.date, state:t.state || 'pre', nul, reloj:t.state === 'in' ? (/half/i.test(t.name || '') ? 'Entretiempo' : t.shortDetail || st.displayClock || 'En juego') : '', h:T(h), a:T(a), hs:num(h), as:num(a), sc:g.map(x => String(x.id)), names:g.map(x => x.displayName).filter(Boolean) };
  }
  // marcadores de un grupo de partidos [{ p, id, date }] → Map id → partido. Un pedido por liga y día.
  async function boards(L, ttl = 50e3) {
    const q = new Set(L.filter(x => x.p).map(x => x.p + '|' + ymd(x.date))), out = new Map();
    await Promise.all([...q].map(async k => { const [p, d] = k.split('|'); try { for (const e of (await getJ(`${API}${p}/scoreboard?dates=${d}&limit=200`, ttl)).events || []) { const s = simple(e); if (s) out.set(s.id, s); } } catch {} }));
    return out;
  }
  const summary = (p, id, ttl = 60e3) => getJ(`${API}${p}/summary?event=${id}&lang=es&region=ar`, ttl);
  // la agenda y ESPN pueden tener local y visitante al revés: ¿hay que dar vuelta?
  const comunes = (x, y) => { const B = new Set(nrm(y).split(' ').filter(w => w.length > 2)); return nrm(x).split(' ').filter(w => B.has(w)).length; };
  const alReves = (p, e) => comunes(p.h, e.a.name) + comunes(p.a, e.h.name) > comunes(p.h, e.h.name) + comunes(p.a, e.a.name);
  function topPts(s) {
    let best = -1, L = [];
    for (const t of s.boxscore?.players || []) { const b = t.statistics?.[0]; if (!b) continue; const i = (b.labels || b.names || []).indexOf('PTS'); if (i < 0) continue;
      for (const a of b.athletes || []) { const n = parseInt(a.stats?.[i], 10); if (!(n >= 0)) continue; if (n > best) { best = n; L = [a.athlete]; } else if (n === best) L.push(a.athlete); } }
    return best > 0 ? { top:L.map(x => String(x.id)), topN:L.map(x => x.displayName).join(' y '), pts:best } : {};
  }
  // resultados finales de lo que pronosticaste. Devuelve true si cerró alguno.
  async function resolver() {
    const P = lista().filter(p => p.p && !p.r && Date.parse(p.date) < Date.now() - 90 * 60e3 && Date.parse(p.date) > Date.now() - 30 * 864e5); if (!P.length) return false;
    const B = await boards(P), R = {};
    for (const p of P) {
      let e = B.get(p.id), s = null;
      if (!e) try { s = await summary(p.p, p.id); e = simple({ id:p.id }, s.header?.competitions?.[0]); } catch {}
      if (!e) continue;
      if (e.nul) { R[p.id] = { nul:true }; continue; }
      if (e.state !== 'post') continue;
      const rv = alReves(p, e), r = { hs:rv ? e.as : e.hs, as:rv ? e.hs : e.as, sc:e.sc, names:e.names };
      if (p.sp === 'baloncesto' && p.s) { try { Object.assign(r, topPts(s || await summary(p.p, p.id))); } catch {} if (!r.top && Date.parse(p.date) > Date.now() - 2 * 864e5) continue; }   // sin planilla todavía: espero
      R[p.id] = r;
    }
    if (!Object.keys(R).length) return false;
    const d = load(); for (const [id, r] of Object.entries(R)) if (d.p[id] && !d.p[id].r) d.p[id].r = r;   // sin tocar 'u': no es una edición tuya
    return store(d);
  }
  // partidos que marcaste 👁️ en la Agenda de FUNVS: no se muestra el resultado
  const sinSpoiler = () => new Set((ls.get('hub2', {})?.agenda?.ver || []).map(x => x.espn?.id || 'm-' + x.id));
  return { KEY, TZ, API, ls, nrm, day, hour, esFav, load, store, setPick, merge, vivo, lista, PTS, MARG, margen, score, agenda, sirve, idOf, getJ, boards, summary, alReves, resolver, sinSpoiler };
})();
