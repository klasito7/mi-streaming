/* FIJVS: pronósticos por diversión, sin plata ni cuotas. Pantallas: Picks y Mis números. */
(() => {
  const $ = s => document.querySelector(s), m = $('#m');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const F = Fij, hoy = () => F.day(Date.now());
  let tab = 'jugar', dia = hoy(), ag = null, err = '', B = new Map(), noSp = F.sinSpoiler(), verR = new Set(), abiertos = new Set(), grupos = new Set(), st = {}, planteles = F.ls.get('fijPlant', {}), nota = null;
  const aviso = t => { const a = $('#av'); a.textContent = t; a.classList.add('on'); clearTimeout(nota); nota = setTimeout(() => a.classList.remove('on'), 2800); };
  const largo = d => new Date(d + 'T12:00:00-03:00').toLocaleDateString('es-AR', { weekday:'short', day:'numeric', month:'numeric', timeZone:F.TZ });
  const nomDia = d => d === hoy() ? 'Hoy' : d === F.day(Date.now() + 864e5) ? 'Mañana' : d === F.day(Date.now() - 864e5) ? 'Ayer' : largo(d);

  // partido de la agenda + lo que sabe ESPN, siempre con local y visitante como los da ESPN
  const part = x => {
    const id = F.idOf(x), b = { id, sp:x.sport, p:x.espn?.p || '', date:x.start, comp:x.comp, h:x.home, a:x.away, tv:x.channels || [] }, e = B.get(id);
    const p0 = F.load().p[id], pk = F.vivo(p0) ? p0 : null; if (pk) { b.h = pk.h; b.a = pk.a; }
    if (e) { const rv = F.alReves(b, e); b.date = e.date || b.date; b.e = e; if (rv && pk) b.e = { ...e, h:e.a, a:e.h, hs:e.as, as:e.hs }; else if (rv) [b.h, b.a] = [b.a, b.h]; }
    return b;
  };
  const todos = () => (ag?.items || []).filter(F.sirve);
  const busca = id => { const x = todos().find(y => F.idOf(y) === id); if (x) return part(x); const p = F.load().p[id]; return p ? { id, sp:p.sp, p:p.p, date:p.date, comp:p.comp, h:p.h, a:p.a, tv:[], e:B.get(id) } : null; };
  const cerrado = g => Date.now() >= Date.parse(g.date) || g.e && g.e.state !== 'pre';

  /* ---------- renglón ---------- */
  const X = '<svg viewBox="0 0 40 50" aria-hidden="true"><path pathLength="100" d="M8 10C15 18 25 32 33 41"/><path pathLength="100" d="M32 8C25 19 14 31 7 42"/></svg>';
  function renglon(g, ya) {
    const p0 = F.load().p[g.id], p = F.vivo(p0) ? p0 : null, r = p?.r, c = cerrado(g), e = g.e, oculto = noSp.has(g.id) && !verR.has(g.id) && c, viv = e?.state === 'in', fin = r && !r.nul || e?.state === 'post' && !e.nul;
    const sc = oculto ? null : r && !r.nul ? [r.hs, r.as] : e && e.state !== 'pre' && !e.nul ? [e.hs, e.as] : null, real = fin && sc ? (sc[0] > sc[1] ? 'h' : sc[0] < sc[1] ? 'a' : 'd') : '';
    const eq = (n, t, s) => `<div class="eq">${t?.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}<span>${esc(n)}</span>${sc ? `<b>${s}</b>` : ''}</div>`;
    const caja = (k, l, n) => { const x = p?.w === k; return `<button class="ca ${x ? 'x' : ''} ${ya === k ? 'ya' : ''} ${x && real === k ? 'si' : ''}" data-w="${k}" aria-pressed="${x}" aria-label="${esc(n)}" ${c ? 'disabled' : ''}>${l}${X}</button>`; };
    const s = p && !oculto && F.score(p), op = abiertos.has(g.id), ext = [];
    if (p?.hs != null) ext.push(`${p.hs}-${p.as}`); if (p?.m) ext.push({ aj:'ajustado', co:'cómodo', pa:'paliza' }[p.m]); [p?.s, p?.ph, p?.pa].forEach(k => k && ext.push(k.name));
    const manual = p && !p.p && !r && Date.now() > Date.parse(g.date) + 100 * 60e3;
    return `<div class="pt" data-g="${esc(g.id)}"><div class="ren"><div class="hr ${viv && !oculto ? 'viv' : ''}">${F.hour(g.date)}<small>${tab === 'mios' ? new Date(g.date).toLocaleDateString('es-AR', { day:'numeric', month:'numeric', timeZone:F.TZ }).replace('-', '/') + ' ' : ''}${r?.nul || e?.nul ? 'Suspendido' : oculto ? 'Tapado' : viv ? esc(e.reloj) : fin ? 'Final' : c ? 'Cerrado' : ''}</small></div>
      <div>${eq(g.h, e?.h, sc?.[0])}${eq(g.a, e?.a, sc?.[1])}</div>
      <div class="cas">${caja('h', 'L', 'Gana ' + g.h)}${g.sp === 'futbol' ? caja('d', 'E', 'Empate') : ''}${caja('a', 'V', 'Gana ' + g.a)}</div></div>
      <div class="pie"><button class="ab" data-ab aria-expanded="${op}">${op ? 'Cerrar' : c ? 'Ver estadísticas' : g.sp === 'futbol' ? 'Resultado, goles y datos' : 'Diferencia, goleador y datos'}</button>${ext.length ? `<span>${ext.map(esc).join(', ')}</span>` : ''}${s ? `<b>${s.n === 1 ? '1 punto' : s.n + ' puntos'}</b>` : ''}${oculto ? '<button class="ab" data-ver>Ver resultado</button>' : ''}${manual ? '<button class="ab" data-man>Cargar resultado</button>' : ''}</div>
      ${op ? `<div class="mas">${detalle(g, p, c, s, oculto)}</div>` : ''}</div>`;
  }
  const opc = (L, cur) => L.map(a => `<option value="${esc(a.id)}" ${cur?.id === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  function detalle(g, p, c, s, oculto) {
    const o = [];
    if (s?.det.length) o.push(`<div><h3>Cómo te fue</h3>${s.det.map(esc).join('<br>')}</div>`);
    if (p?.man || (p && !p.p && Date.now() > Date.parse(g.date) + 100 * 60e3)) o.push(`<div><h3>Resultado final (lo cargás vos)</h3><div class="ex"><label>${esc(g.h)}<input data-mh inputmode="numeric" maxlength="3" value="${p.r?.hs ?? ''}"></label><label>${esc(g.a)}<input data-ma inputmode="numeric" maxlength="3" value="${p.r?.as ?? ''}"></label><button class="li" data-mok>Guardar</button></div></div>`);
    if (!c) {
      const sel = (k, t, name) => { const L = planteles[g.p + '/' + t?.id]?.l; return t ? `<select data-sel="${k}" aria-label="${esc(name)}"><option value="">${esc(name)}</option>${L ? opc(L, p?.[k]) : p?.[k] ? opc([p[k]], p[k]) : '<option disabled>Cargando plantel…</option>'}</select>` : ''; };
      if (g.sp === 'futbol') {
        o.push(`<div><h3>Resultado exacto: ${F.PTS.exacto} puntos</h3><div class="ex"><label>${esc(g.h)}<input data-ex="hs" inputmode="numeric" maxlength="2" value="${p?.hs ?? ''}"></label><label>${esc(g.a)}<input data-ex="as" inputmode="numeric" maxlength="2" value="${p?.as ?? ''}"></label></div></div>`);
        if (g.e) o.push(`<div><h3>Un goleador por equipo: ${F.PTS.gol} puntos cada uno</h3>${sel('ph', g.e.h, 'Gol de ' + g.h + '…')}${sel('pa', g.e.a, 'Gol de ' + g.a + '…')}</div>`);
      } else {
        o.push(`<div><h3>¿Por cuánto? ${F.PTS.margen} punto más</h3><div class="op">${Object.entries(F.MARG).map(([k, t]) => `<button data-m="${k}" class="${p?.m === k ? 'on' : ''}" aria-pressed="${p?.m === k}" ${p?.w ? '' : 'disabled'}>${t}</button>`).join('')}</div>${p?.w ? '' : '<div>Primero marcá quién gana.</div>'}</div>`);
        if (g.e) { const all = [g.e.h, g.e.a].flatMap(t => planteles[g.p + '/' + t.id]?.l || []);
          o.push(`<div><h3>Goleador del partido: ${F.PTS.goleador} puntos</h3><select data-sel="s" aria-label="Goleador del partido"><option value="">Elegí un jugador…</option>${all.length ? [g.e.h, g.e.a].map(t => `<optgroup label="${esc(t.name)}">${opc(planteles[g.p + '/' + t.id]?.l || [], p?.s)}</optgroup>`).join('') : (p?.s ? opc([p.s], p.s) : '') + '<option disabled>Cargando planteles…</option>'}</select></div>`); }
      }
    }
    if (g.tv?.length) o.push(`<div><h3>Dónde verlo</h3>${g.tv.map(esc).join(', ')}</div>`);
    o.push(`<div>${datos(g, oculto)}</div>`);
    return o.join('');
  }

  /* ---------- estadísticas (solo lo que informa ESPN) ---------- */
  const tn = t => t?.displayName || t?.shortDisplayName || t?.abbreviation || '', fc = d => d ? new Date(d).toLocaleDateString('es-AR', { day:'numeric', month:'numeric', year:'2-digit', timeZone:F.TZ }) : '';
  function datos(g, oculto) {
    if (!g.p) return '<h3>Estadísticas</h3>Sin dato: ESPN no cubre este partido.';
    if (oculto) return '<h3>Estadísticas</h3>Tapadas hasta que veas el resultado.';
    const S = st[g.id]; if (!S) return '<h3>Estadísticas</h3>Cargando…'; if (S.err) return `<h3>Estadísticas</h3>No pude traerlas (${esc(S.err)}). <button class="li" data-re>Reintentar</button>`;
    const s = S.j, comp = s.header?.competitions?.[0], ids = (comp?.competitors || []).map(c => String(c.team?.id || c.id)), nom = Object.fromEntries((comp?.competitors || []).map(c => [String(c.team?.id || c.id), tn(c.team)])), o = [], sin = t => `<div><h3>${t}</h3>Sin dato</div>`;
    const lf = (s.lastFiveGames || []).filter(t => t.events?.length);
    o.push(lf.length ? `<div><h3>Últimos partidos</h3>${lf.map(t => `<div class="fo"><b>${esc(tn(t.team))}</b><ul>${t.events.slice(0, 5).map(e => `<li><i class="${esc(e.gameResult)}">${{ W:'G', L:'P', D:'E', T:'E' }[e.gameResult] || '?'}</i>${esc(e.score || '')} ${e.atVs === '@' ? 'en' : 'con'} ${esc(e.opponent?.abbreviation || e.opponent?.displayName || '')}</li>`).join('')}</ul></div>`).join('')}</div>` : sin('Últimos partidos'));
    if (g.sp === 'baloncesto') {
      const R = (comp?.competitors || []).map(c => { const q = k => (c.record || c.records || []).find(r => (r.type || r.name) === k), v = r => r ? r.displayValue || r.summary : 'sin dato'; return `<tr><td>${esc(tn(c.team))}</td><td>${esc(v(q('total')))}</td><td>${esc(v(q('home')))}</td><td>${esc(v(q('road') || q('away')))}</td></tr>`; });
      o.push(R.length ? `<div><h3>Ganados y perdidos</h3><table><tr><th>Equipo</th><th>Total</th><th>Local</th><th>Visita</th></tr>${R.join('')}</table></div>` : sin('Ganados y perdidos'));
      const inj = (s.injuries || []).filter(t => t.injuries?.length), E = { Out:'No juega', 'Day-To-Day':'En duda', Questionable:'En duda', Doubtful:'Muy en duda', Probable:'Probable', Suspension:'Suspendido' };
      o.push(s.injuries ? `<div><h3>Bajas y dudas</h3>${inj.length ? inj.map(t => `<div class="fo"><b>${esc(tn(t.team))}</b>${t.injuries.map(i => `${esc(i.athlete?.displayName)}: ${esc((E[i.status] || i.status || 'sin detalle').toLowerCase())}`).join('<br>')}</div>`).join('') : 'ESPN no informa ninguna.'}</div>` : sin('Bajas y dudas'));
    } else {
      const rows = (s.standings?.groups || []).flatMap(x => (x.standings?.entries || []).map((e, i) => ({ e, i, n:x.header }))).filter(x => ids.includes(String(x.e.id)));
      o.push(rows.length ? `<div><h3>En la tabla</h3><table><tr><th>Puesto</th><th>Equipo</th><th>PJ</th><th>Dif</th><th>Pts</th></tr>${rows.map(({ e, i }) => { const q = Object.fromEntries((e.stats || []).map(z => [z.name, z.displayValue])); return `<tr><td>${esc(q.rank || i + 1)}</td><td>${esc(nom[e.id] || e.team)}</td><td>${esc(q.gamesPlayed ?? '')}</td><td>${esc(q.pointDifferential ?? '')}</td><td>${esc(q.points ?? '')}</td></tr>`; }).join('')}</table></div>` : sin('En la tabla'));
    }
    const ss = (s.seasonseries || []).flatMap(x => x.events || []).filter(e => String(e.id) !== g.id && (e.status === 'post' || e.statusType?.completed)), seen = new Set();
    const H = ss.filter(e => !seen.has(e.id) && seen.add(e.id)).slice(-5).reverse().map(e => { const a = e.competitors?.find(c => c.homeAway === 'home'), b = e.competitors?.find(c => c.homeAway === 'away'); return a && b ? `${fc(e.date)}: ${esc(tn(a.team))} ${esc(a.score)}-${esc(b.score)} ${esc(tn(b.team))}` : ''; }).filter(Boolean);
    const h0 = s.headToHeadGames?.[0], H2 = H.length ? H : (h0?.events || []).slice(0, 5).map(e => `${fc(e.gameDate)}: ${esc(tn(h0.team))} ${{ W:'ganó', L:'perdió', D:'empató' }[e.gameResult] || 'jugó'} ${esc(e.score || '')} con ${esc(tn(e.opponent))}`);
    o.push(H2.length ? `<div><h3>Entre ellos</h3>${H2.join('<br>')}</div>` : sin('Entre ellos'));
    const l = (s.header?.links || []).map(x => x.href).find(x => /^https:\/\/[^/]*espn\./.test(x || '')) || `https://www.espn.com/${g.sp === 'futbol' ? 'soccer/match' : 'nba/game'}/_/gameId/${encodeURIComponent(g.id)}`;
    return `<div class="dat">${o.join('')}</div><p class="fu">Fuente: ESPN, leído a las ${F.hour(s._leido)}. <a href="${esc(l)}" target="_blank" rel="noopener">Comprobar en ESPN</a></p>`;
  }
  async function traer(g, force) {
    if (g.p && (!st[g.id] || st[g.id].err || force || Date.now() - st[g.id].j._leido > 5 * 60e3)) F.summary(g.p, g.id).then(j => { st[g.id] = { j }; }, e => { st[g.id] = { err:e.name === 'AbortError' ? 'tardó demasiado' : e.message }; }).then(() => pinta(g.id));
    if (!g.p || !g.e || cerrado(g)) return;
    for (const t of [g.e.h, g.e.a]) { const k = g.p + '/' + t.id; if (planteles[k] && Date.now() - planteles[k].at < 3 * 864e5) continue;
      F.getJ(`${F.API}${g.p}/teams/${t.id}/roster`, 6e5).then(j => { const L = (j.athletes || []).flatMap(a => a.items || [a]).filter(a => a.id && (a.position?.abbreviation || '') !== 'G' || g.sp === 'baloncesto').map(a => ({ id:String(a.id), name:a.displayName || a.fullName })).sort((a, b) => a.name.localeCompare(b.name)); if (!L.length) return; planteles[k] = { at:Date.now(), l:L }; F.ls.set('fijPlant', planteles); pinta(g.id); }).catch(() => {}); }
  }

  /* ---------- pantalla Picks ---------- */
  const COMPS = [/trofeo de campeones|supercopa|recopa/i, /liga profesional|copa argentina/i, /libertadores|sudamericana/i, /^(uefa )?champions league$/i, /^premier league$/i, /^la ?liga( ea sports)?$/i, /^serie a$/i, /^bundesliga$/i, /^nba/i];
  const GR = /river|boca|racing|independiente|san lorenzo|real madrid|barcelona|atl[eé]tico de madrid|liverpool|arsenal|chelsea|manchester|tottenham|bayern|dortmund|juventus|\binter\b|milan|napoli|roma|paris|lakers|celtics|warriors|knicks|thunder|spurs|nuggets/i;
  const peso = x => { const i = COMPS.findIndex(r => r.test(x.comp)); return i < 0 || /femen/i.test(x.comp) ? 0 : 12 - i + (GR.test(x.home) ? 5 : 0) + (GR.test(x.away) ? 5 : 0); };
  function jugar() {
    if (!ag) return `<div class="vac">${err ? `No pude cargar los partidos (${esc(err)}).<br><button data-rec>Probar de nuevo</button>` : 'Cargando los partidos…'}</div>`;
    const T = todos(), dias = [...new Set(T.map(x => F.day(x.start)))].sort().filter(d => d >= F.day(Date.now() - 864e5)); if (!dias.includes(hoy())) dias.push(hoy()); dias.sort(); if (!dias.includes(dia)) dia = hoy();
    const L = T.filter(x => F.day(x.start) === dia).sort((a, b) => Date.parse(a.start) - Date.parse(b.start)), mio = L.filter(F.esFav);
    const des = L.filter(x => !mio.includes(x) && peso(x) >= 8).sort((a, b) => peso(b) - peso(a)).slice(0, 4).sort((a, b) => Date.parse(a.start) - Date.parse(b.start)), P = F.load().p;
    const bol = l => `<div class="bol">${l.map(x => renglon(part(x))).join('')}</div>`, by = {};
    L.filter(x => !mio.includes(x) && !des.includes(x)).forEach(x => (by[x.comp] = by[x.comp] || []).push(x));
    const prox = !mio.length && dia === hoy() ? T.filter(x => F.esFav(x) && Date.parse(x.start) > Date.now()).slice(0, 1) : [];
    return `<nav class="dias" aria-label="Día">${dias.map(d => `<button data-d="${d}" class="${d === dia ? 'on' : ''}">${nomDia(d)}</button>`).join('')}</nav>
      ${mio.length ? '<h2>Los tuyos</h2>' + bol(mio) : ''}${prox.length ? `<p class="mu">Hoy no juegan los tuyos. El próximo: ${esc(prox[0].home)} - ${esc(prox[0].away)}, ${nomDia(F.day(prox[0].start)).toLowerCase()} a las ${F.hour(prox[0].start)}.</p>` : ''}
      ${des.length ? '<h2>Destacados</h2>' + bol(des) : ''}
      ${Object.keys(by).length ? '<h2>Todo lo demás</h2>' + Object.entries(by).sort((a, b) => peso(b[1][0]) - peso(a[1][0]) || b[1].length - a[1].length).map(([c, l]) => { const n = l.filter(x => F.vivo(P[F.idOf(x)])).length, o = grupos.has(c); return `<details data-c="${esc(c)}" ${o ? 'open' : ''}><summary><span>${esc(c)}</span><small>${n ? `${n} de ` : ''}${l.length}</small></summary>${o ? bol(l) : ''}</details>`; }).join('') : ''}
      ${L.length ? '' : '<div class="vac">No hay partidos de NBA ni de fútbol televisados este día.</div>'}
      <section class="fin"><h2>Vuelven pronto</h2><ul>${[['Tenis: Abierto de Australia', '2027-01-17'], ['MotoGP: Tailandia', '2027-03-07'], ['Fórmula 1: Baréin', '2027-03-14']].map(([n, d]) => [n, Math.round((Date.parse(d) - Date.parse(hoy())) / 864e5)]).filter(x => x[1] >= 0).map(([n, k]) => `<li><span>${n}</span><b>${k === 0 ? 'hoy' : k === 1 ? 'mañana' : `en ${k} días`}</b></li>`).join('')}</ul>
      <p class="mu">Partidos y canales: futbolenvivoargentina.com. Resultados y estadísticas: ESPN. Agenda actualizada a las ${F.hour(ag.updated)}.</p></section>`;
  }
  /* ---------- pantalla Mis números ---------- */
  function mios() {
    const L = F.lista().sort((a, b) => Date.parse(b.date) - Date.parse(a.date)), J = L.filter(p => p.r && !p.r.nul && !(noSp.has(p.id) && !verR.has(p.id))), mes = hoy().slice(0, 7), M = J.filter(p => F.day(p.date).startsWith(mes)), sum = l => l.reduce((n, p) => n + F.score(p).n, 0), W = J.filter(p => p.w);
    if (!L.length) return '<div class="vac">Todavía no marcaste ningún pick.<br><button data-t="jugar">Elegir el primero</button></div>';
    let ra = 0; for (const p of W) { if (!F.score(p).ok) break; ra++; }
    const fila = (n, l) => { const k = l.filter(p => F.score(p).ok).length; return l.length ? `<tr><td>${n}</td><td>${k} de ${l.length}</td><td>${Math.round(k / l.length * 100)}%</td></tr>` : ''; };
    const ant = {}; J.forEach(p => { const k = F.day(p.date).slice(0, 7); if (k !== mes) (ant[k] = ant[k] || []).push(p); }); const rec = Object.entries(ant).map(([k, l]) => [k, sum(l)]).sort((a, b) => b[1] - a[1])[0];
    const esp = L.filter(p => !p.r && Date.parse(p.date) > Date.now() - 30 * 864e5).reverse(), asG = p => busca(p.id);
    return `<h2>Tu ${new Date().toLocaleDateString('es-AR', { month:'long', timeZone:F.TZ })}</h2><div class="tot"><b>${sum(M)}</b><span>${sum(M) === 1 ? 'punto' : 'puntos'} en ${M.length} ${M.length === 1 ? 'partido' : 'partidos'}</span></div>
      <p class="mu">${ra > 1 ? `Venís de ${ra} aciertos seguidos. ` : ''}${rec ? `Tu mejor mes: ${new Date(rec[0] + '-15T12:00:00Z').toLocaleDateString('es-AR', { month:'long', year:'numeric' })}, ${rec[1]} puntos.` : ''}</p>
      ${W.length ? `<h2>Tu ojo</h2><table class="ta"><tr><th>Ganador o empate</th><th>Aciertos</th><th></th></tr>${fila('Todo', W)}${fila('NBA', W.filter(p => p.sp === 'baloncesto'))}${fila('Fútbol', W.filter(p => p.sp === 'futbol'))}${fila('Cuando juegan los tuyos', W.filter(F.esFav))}</table>` : ''}
      ${esp.length ? `<h2>Sin terminar</h2><div class="bol">${esp.slice(0, 40).map(p => renglon(asG(p))).join('')}</div>` : ''}
      ${J.length ? `<h2>Terminados</h2><div class="bol">${J.slice(0, 40).map(p => renglon(asG(p))).join('')}</div>` : ''}
      <section class="fin"><h2>Cómo se suma</h2><p class="mu">Ganador o empate: ${F.PTS.gana} punto. Fútbol: resultado exacto, ${F.PTS.exacto} en total; cada goleador, ${F.PTS.gol}. NBA: acertar la diferencia, ${F.PTS.margen} más; goleador del partido, ${F.PTS.goleador}. Los picks se cierran cuando arranca el partido. En fútbol vale el resultado con alargue; si define por penales, cuenta como empate. No jugar un día no resta nada.</p></section>`;
  }

  /* ---------- dibujar y tocar ---------- */
  function render() { document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-current', b.dataset.t === tab); }); const x = $('.dias')?.scrollLeft || 0; m.innerHTML = tab === 'jugar' ? jugar() : mios(); if ($('.dias')) $('.dias').scrollLeft = x; }
  function pinta(id, ya) { const g = busca(id); if (!g) return; m.querySelectorAll('.pt').forEach(el => { if (el.dataset.g !== id) return; const a = document.activeElement, f = el.contains(a) ? ['data-w', 'data-ex', 'data-sel', 'data-m', 'data-ab', 'data-mh', 'data-ma'].map(k => a.hasAttribute(k) && `[${k}="${a.getAttribute(k)}"]`).find(Boolean) : null; if (f && a.tagName === 'INPUT' && !ya || f && a.tagName === 'SELECT' && !ya && a.options.length > 2) return; const t = document.createElement('template'); t.innerHTML = renglon(g, ya); const n = t.content.firstElementChild; el.replaceWith(n); if (ya) { const c = n.querySelector('.ca.ya'); if (c?.classList.contains('x')) { c.classList.remove('x'); void c.offsetWidth; c.classList.add('x'); } } if (f) n.querySelector(f)?.focus({ preventScroll:true }); }); }
  function guardar(g, f) {
    if (cerrado(g)) { aviso('Ese partido ya arrancó: los picks están cerrados.'); pinta(g.id, '-'); return; }
    const o = F.load().p[g.id], p = { id:g.id, sp:g.sp, p:g.p, date:g.date, comp:g.comp, h:g.h, a:g.a, ...(F.vivo(o) ? o : {}) }; delete p.del; f(p); if (!F.vivo(p)) p.del = true; F.setPick(g.id, p);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) { tab = d.t; render(); scrollTo(0, 0); return; }
    if (d.d) { dia = d.d; render(); marcar(); return; }
    if ('rec' in d) { err = ''; render(); cargar(true); return; }
    const id = b.closest('.pt')?.dataset.g, g = id && busca(id); if (!g) return;
    if (d.w) { guardar(g, p => { if (p.w === d.w) { p.w = null; p.m = null; p.hs = p.as = null; } else { p.w = d.w; if (p.hs != null && (p.hs > p.as ? 'h' : p.hs < p.as ? 'a' : 'd') !== d.w) p.hs = p.as = null; } }); pinta(id, d.w); }
    else if (d.m) { guardar(g, p => { p.m = p.m === d.m ? null : d.m; }); pinta(id, '-'); }
    else if ('ab' in d) { abiertos.has(id) ? abiertos.delete(id) : abiertos.add(id); pinta(id, '-'); if (abiertos.has(id)) traer(g); }
    else if ('ver' in d) { verR.add(id); pinta(id, '-'); if (abiertos.has(id)) traer(g); }
    else if ('man' in d) { abiertos.add(id); pinta(id, '-'); }
    else if ('re' in d) { delete st[id]; pinta(id, '-'); traer(g, true); }
    else if ('mok' in d) { const q = s => b.closest('.mas').querySelector(s).value.trim(), h = q('[data-mh]'), a = q('[data-ma]'); if (!/^\d+$/.test(h) || !/^\d+$/.test(a)) return aviso('Poné los dos números del resultado.'); F.setPick(id, { ...F.load().p[id], r:{ hs:+h, as:+a, man:true } }); render(); }
  });
  document.addEventListener('change', e => {
    const t = e.target, id = t.closest('.pt')?.dataset.g, g = id && busca(id); if (!g) return;
    if (t.dataset.sel) { const k = t.dataset.sel, n = t.selectedOptions[0]; guardar(g, p => { p[k] = t.value ? { id:t.value, name:n.textContent } : null; }); pinta(id, '-'); }
    if (t.dataset.ex) { const I = [...t.closest('.mas').querySelectorAll('[data-ex]')].map(i => i.value.trim()); if (I.every(v => v === '')) guardar(g, p => { p.hs = p.as = null; }); else if (I.every(v => /^\d+$/.test(v))) guardar(g, p => { p.hs = +I[0]; p.as = +I[1]; p.w = p.hs > p.as ? 'h' : p.hs < p.as ? 'a' : 'd'; }); else return; setTimeout(() => pinta(id, '-'), 0); }
  });
  m.addEventListener('toggle', e => { const c = e.target.dataset?.c; if (c == null) return; if (e.target.open === grupos.has(c)) return; e.target.open ? grupos.add(c) : grupos.delete(c); render(); marcar(); }, true);

  /* ---------- datos ---------- */
  let ocup = false;
  async function marcar() {          // marcadores de lo que está a la vista (los grupos cerrados no piden nada)
    const v = new Set([...m.querySelectorAll('.pt')].map(x => x.dataset.g)), L = [...v].map(busca).filter(g => g?.p); if (!L.length) return;
    const N = await F.boards(L); let ch = false; N.forEach((e, id) => { if (JSON.stringify(B.get(id)) !== JSON.stringify(e)) { B.set(id, e); if (v.has(id)) { ch = true; pinta(id); } } });
    if (ch) abiertos.forEach(id => { const g = v.has(id) && busca(id); if (g) traer(g); });
  }
  async function cargar(force) {
    if (ocup) return; ocup = true;
    try { const u = ag?.updated; ag = await F.agenda(force); err = ''; if (ag.updated !== u) render(); } catch (e) { err = e.message || 'sin conexión'; if (!ag) render(); }
    try { await marcar(); if (await F.resolver()) { render(); } } catch {}
    ocup = false;
  }
  addEventListener('storage', e => { if (e.key === F.KEY || e.key === 'hub2') { noSp = F.sinSpoiler(); if (e.key === F.KEY && !m.contains(document.activeElement)) render(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, 60e3);
  render(); cargar();
})();
