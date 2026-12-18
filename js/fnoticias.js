/* =========================================================
   📺 FUNVS NOTICIAS: canal propio a pantalla completa, tipo tablero (como "Noticias de fondo 24/7"),
   para dejar de fondo. Va rotando solo: Últimas noticias ↔ el clima, tus partidos, Vélez y el fútbol, motor y lo que está en vivo en tus canales.
   Lo que más te interesa (🧠 Gustos) sale más seguido. Sin resultados de los partidos que marcaste 👁️ (sin spoilers).
   ◀ ▶ (o tocar los costados) cambia de pantalla · ⏯ (o espacio / OK) frena la rotación · ✕ / ☰ / Esc sale.
   ========================================================= */
const FNoticias = (() => {
  const DUR = 20e3, DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const PLACES = [['Monte Grande', -34.8157, -58.4687], ['CABA', -34.6037, -58.3816]];
  let wl = null, on = false, seq = [], i = 0, t0 = 0, paused = false, timer = null, wx = S.get('fnWx', null), page = 0;
  const hhmm = d => new Date(d).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
  const ico = (c, day = 1) => c === 0 ? (day ? '☀️' : '🌙') : c <= 2 ? (day ? '🌤️' : '☁️') : c === 3 ? '☁️' : c === 45 || c === 48 ? '🌫️' : c >= 95 ? '⛈️' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? '🌨️' : c >= 51 ? '🌧️' : '☁️';

  async function loadWx() {
    if (wx && Date.now() - wx.at < 30 * 60e3) return;
    try {
      const j = await meteo({ latitude:PLACES.map(p => p[1]).join(','), longitude:PLACES.map(p => p[2]).join(','), current:'temperature_2m,weather_code,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m',
        hourly:'temperature_2m,weather_code,precipitation_probability', daily:'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max', timezone:'America/Argentina/Buenos_Aires', forecast_days:4 });
      const arr = Array.isArray(j) ? j : [j];
      wx = { at:Date.now(), list:arr.map((x, k) => ({ name:PLACES[k][0], cur:x.current, hourly:x.hourly, daily:x.daily })) };
      S.set('fnWx', wx);
    } catch {}
  }

  /* ---------- pantallas ---------- */
  const tagC = lb => ({ 'VÉLEZ':'velez', 'EX VÉLEZ':'velez', 'FÚTBOL':'dep', 'DEPORTES':'dep', 'MOTOR':'dep', 'BOXEO':'dep', 'ECONOMÍA':'eco', 'PAÍS':'pol', 'PORTADA':'pol', 'MUNDO':'mun', 'ESPECTÁCULOS':'esp', 'TECNO':'tec', 'CIENCIA':'tec', 'SALUD':'tec', 'EFEMÉRIDES FÚTBOL':'dep' }[lb] || 'pol');
  const row = (h, lb, txt, src) => `<div class="fnr"><span class="fnh">${h}</span><span class="fnt ${tagC(lb)}">${esc(lb)}</span><span class="fnx">${txt}${src ? ` <small>${esc(src)}</small>` : ''}</span></div>`;
  function noticias(k) {
    const it = Noticias.boardItems ? Noticias.boardItems(14) : [];
    const pg = it.slice(k * 7, k * 7 + 7);
    if (!pg.length) return null;
    return { t:'ÚLTIMAS NOTICIAS', lbl:'Últimas noticias', html:pg.map(x => row(hhmm(x.d), x.cat[1], esc(x.t), x.s)).join('') };
  }
  function clima(k) {
    if (!wx?.list?.[k]) return null;
    const w = wx.list[k], c = w.cur, now = Date.now();
    const hrs = (w.hourly?.time || []).map((t, n) => ({ t:Date.parse(t + ':00-03:00'), v:w.hourly.temperature_2m[n], c:w.hourly.weather_code[n], p:w.hourly.precipitation_probability?.[n] })).filter(h => h.t > now - 30 * 60e3).slice(0, 12).filter((_, n) => n % 2 === 0);
    const days = (w.daily?.time || []).slice(0, 4).map((d, n) => ({ d, mx:Math.round(w.daily.temperature_2m_max[n]), mn:Math.round(w.daily.temperature_2m_min[n]), c:w.daily.weather_code[n], p:w.daily.precipitation_probability_max?.[n] }));
    return { t:'EL CLIMA', lbl:`El clima ${k + 1}/2`, sub:w.name.toUpperCase(), html:`
      <div class="fnwx"><div class="fnwnow"><span class="fnwi">${ico(c.weather_code, c.is_day)}</span><b>${Math.round(c.temperature_2m)}°</b>
        <div><div>${esc(w.name)}</div><small>Sensación ${Math.round(c.apparent_temperature)}° · Humedad ${c.relative_humidity_2m}% · Viento ${Math.round(c.wind_speed_10m)} km/h</small></div></div>
      <div class="fnwh">${hrs.map(h => `<div><small>${hhmm(h.t)}</small><span>${ico(h.c, new Date(h.t).getHours() >= 7 && new Date(h.t).getHours() < 20)}</span><b>${Math.round(h.v)}°</b>${h.p >= 20 ? `<i>💧${h.p}%</i>` : ''}</div>`).join('')}</div>
      <div class="fnwd">${days.map((d, n) => `<div><small>${n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : DIAS[new Date(d.d + 'T12:00:00').getDay()]}</small><span>${ico(d.c)}</span><b>${d.mx}°</b><em>${d.mn}°</em>${d.p >= 20 ? `<i>💧${d.p}%</i>` : ''}</div>`).join('')}</div></div>` };
  }
  function agenda() {
    const ag = [...(db.agenda?.ver || []).map(x => ({ ...x, m:'👁️' })), ...(db.agenda?.notif || []).map(x => ({ ...x, m:'🔔' }))]
      .filter(x => Date.parse(x.start) > Date.now() - 2 * 3600e3 && Date.parse(x.start) < Date.now() + 3 * 864e5).sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).slice(0, 7);
    if (!ag.length) return null;
    const hoy = new Date().toDateString(), man = new Date(Date.now() + 864e5).toDateString();
    const dl = s => { const d = new Date(s).toDateString(); return d === hoy ? 'HOY' : d === man ? 'MAÑANA' : DIAS[new Date(s).getDay()].toUpperCase().slice(0, 3); };
    return { t:'TU AGENDA', lbl:'Tu agenda', html:ag.map(x => row(`<small>${dl(x.start)}</small> ${hhmm(x.start)}`, x.sport === 'futbol' ? 'FÚTBOL' : 'DEPORTES', `${x.m} ${esc(x.home && x.away ? x.home + ' vs ' + x.away : x.ev || x.comp)}`, [x.comp, x.channels?.[0]].filter(Boolean).join(' · '))).join('') };
  }
  function futbol() {
    const l = (Fulbito.ticker?.() || []).map(t => t.replace(/^\S+\s/, '')).slice(0, 7);
    if (!l.length) return null;
    return { t:'FÚTBOL', lbl:'Fútbol', html:l.map(t => row(/v[eé]lez/i.test(t) ? '💙' : '⚽', /v[eé]lez/i.test(t) ? 'VÉLEZ' : 'FÚTBOL', esc(t))).join('') };
  }
  function motor() {
    const l = (Motor.ticker?.() || []).map(t => t.replace(/^\S+\s/, '')).slice(0, 7);
    if (!l.length) return null;
    return { t:'AUTOMOVILISMO', lbl:'Motor', html:l.map(t => row('🏁', 'MOTOR', esc(t))).join('') };
  }
  function vivos() {
    const l = db.chans.filter(c => Canales.status[c.uid]?.st === 'live').slice(0, 7);
    if (!l.length) return null;
    return { t:'EN VIVO AHORA', lbl:'En vivo', sub:'EN TUS CANALES', html:l.map(c => { const s = Canales.status[c.uid]; return row('<span class="fnlive">● VIVO</span>', Gustos.labelsOf(c.name + ' ' + (c.cat || ''))[0] || 'PORTADA', `<b>${esc(c.name)}</b> ${esc(s.title || '')}`, s.viewers ? Number(s.viewers).toLocaleString('es-AR') + ' mirando' : ''); }).join('') };
  }

  // la grilla: Noticias va y viene; entre medio, los otros bloques según tus gustos
  function plan() {
    const W = Gustos.weights({ velezHoy:(Fulbito.ticker?.() || []).some(t => /v[eé]lez/i.test(t)), motorHoy:(Motor.ticker?.() || []).length > 0 });
    const extra = [['TU AGENDA', agenda], ['FÚTBOL', futbol], ['MOTOR', motor], ['EN VIVO', vivos], ['ÚLTIMO PAÍS', () => AlMinuto.on('ÚLTIMO PAÍS') ? UltimoPais.board(row) : null], ['EFEMÉRIDES', () => Efemerides.board(row)]].map(([k, f]) => [W[k === 'FÚTBOL' && W['VÉLEZ'] > W['FÚTBOL'] ? 'VÉLEZ' : k] || 1, f])
      .sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const wxK = Wxk();
    // entre bloque y bloque vuelven las noticias (página 1 y 2 alternadas), como en la tele
    const bloques = [() => clima(wxK), ...extra.slice(0, 2), () => clima(1 - wxK), ...extra.slice(2)].map(f => f()).filter(Boolean);
    const pags = [noticias(0), noticias(1)].filter(Boolean).map((x, k, a) => ({ ...x, lbl:a.length > 1 ? `Noticias ${k + 1}/2` : 'Noticias' }));
    const out = [];
    if (!pags.length) out.push(...bloques);
    else if (!bloques.length) out.push(...pags);
    else bloques.forEach((b, k) => { out.push(pags[k % pags.length], b); });
    return out.length ? out : [{ t:'FUNVS NOTICIAS', lbl:'FUNVS', html:'<div class="fnempty">Cargando las noticias…</div>' }];
  }
  const Wxk = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60, dd = d.getDay(); return dd >= 3 && dd <= 5 && h >= 6.5 && h < 15.5 ? 1 : 0; };

  /* ---------- armado ---------- */
  function paint() {
    const el = $('fnews'); if (!el) return;
    const s = seq[i]; if (!s) return;
    el.querySelector('.fntitle').innerHTML = `${esc(s.t)}${s.sub ? ` <small>${esc(s.sub)}</small>` : ''}`;
    const body = el.querySelector('.fnbody'); body.innerHTML = s.html; body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    while (body.children.length > 3 && body.scrollHeight > body.clientHeight + 2) body.lastElementChild.remove();   // que no quede una fila cortada
    // abajo: las próximas pantallas (como en la tele)
    const labels = []; for (let k = 0; k < Math.min(5, seq.length); k++) labels.push(seq[(i + k) % seq.length].lbl);
    el.querySelector('.fnfoot').innerHTML = labels.map((l, k) => `<div class="${k === 0 ? 'on' : ''}"><span>${esc(l)}</span><i>${k === 0 ? '<b></b>' : ''}</i></div>`).join('');
    t0 = Date.now();
  }
  function clock() {
    const el = $('fnews'); if (!el) return;
    const d = new Date();
    el.querySelector('.fnclock b').textContent = hhmm(d);
    el.querySelector('.fnclock small').textContent = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
    const w = wx?.list?.[Wxk()]?.cur; el.querySelector('.fnclock em').innerHTML = w ? `${ico(w.weather_code, w.is_day)} ${Math.round(w.temperature_2m)}°` : '';
    const bar = el.querySelector('.fnfoot .on b');
    if (bar) bar.style.width = (paused ? (bar.dataset.p || 0) : Math.min(100, (Date.now() - t0) / DUR * 100)) + '%';
    if (bar && !paused) bar.dataset.p = Math.min(100, (Date.now() - t0) / DUR * 100);
    if (!paused && Date.now() - t0 >= DUR) next(1);
  }
  function next(d) {
    i += d;
    if (i >= seq.length || i < 0) { seq = plan(); i = d > 0 ? 0 : seq.length - 1; Noticias.load().catch(() => {}); loadWx(); }
    paint();
  }
  async function open() {
    if (on) return; on = true;
    document.body.insertAdjacentHTML('beforeend', `<div id="fnews" class="fnews" tabindex="-1">
      <div class="fnhead"><div class="fnlogo"><img src="img/vaca.jpg" alt=""><span class="f">FUN</span><span class="v">VS</span></div><div class="fntitle"></div>
        <div class="fnclock"><b></b><em></em><small></small></div></div>
      <div class="fnbody"></div>
      <div class="fnfoot"></div>
      <div class="fnctl"><button data-fn="prev" title="Anterior">◀</button><button data-fn="pause" title="Frenar / seguir">⏸</button><button data-fn="next" title="Siguiente">▶</button><button data-fn="x" title="Salir">✕</button></div>
      <div class="fnside l" data-fn="prev"></div><div class="fnside r" data-fn="next"></div></div>`);
    const el = $('fnews');
    el.onclick = e => { const b = e.target.closest('[data-fn]'); el.classList.add('ui'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('ui'), 4000);
      if (!b) return; const a = b.dataset.fn;
      if (a === 'x') close(); else if (a === 'pause') { paused = !paused; b.textContent = paused ? '▶️' : '⏸'; if (!paused) t0 = Date.now() - (el.querySelector('.fnfoot .on b')?.dataset.p || 0) / 100 * DUR; } else next(a === 'next' ? 1 : -1); };
    document.addEventListener('keydown', keys, true);
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch {}
    try { wl = await navigator.wakeLock?.request('screen'); } catch {}   // que la pantalla no se apague
    seq = [{ t:'FUNVS NOTICIAS', lbl:'FUNVS', html:'<div class="fnempty">Cargando las noticias…</div>' }]; i = 0; paint(); clock();
    timer = setInterval(clock, 500);
    await Promise.all([Noticias.load().catch(() => {}), loadWx()]);
    seq = plan(); i = 0; paint();
    Gustos.add('PORTADA', 1);
  }
  function keys(e) {
    if (!on) return;
    const k = e.key;
    if (k === 'Escape' || k === 'ContextMenu' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (k === 'ArrowRight' || k === 'MediaTrackNext') { e.preventDefault(); e.stopPropagation(); next(1); }
    else if (k === 'ArrowLeft' || k === 'MediaTrackPrevious') { e.preventDefault(); e.stopPropagation(); next(-1); }
    else if (k === 'Enter' || k === ' ' || k === 'MediaPlayPause') { e.preventDefault(); e.stopPropagation(); $('fnews').querySelector('[data-fn=pause]').click(); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); }
  }
  function close() {
    if (!on) return; on = false; clearInterval(timer); document.removeEventListener('keydown', keys, true);
    $('fnews')?.remove(); paused = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    try { wl?.release(); } catch {} wl = null;
  }
  /* ---------- en Ahora: el mismo tablero, chico, rotando solo ---------- */
  let mSeq = [], mI = 0;
  function miniHtml() {
    if (!mSeq.length || mI >= mSeq.length) { mSeq = plan(); mI = 0; }
    const s = mSeq[mI] || { t:'FUNVS NOTICIAS', html:'<div class="fnempty">Cargando…</div>' }, d = new Date(), w = wx?.list?.[0]?.cur;
    const next = []; for (let k = 1; k < Math.min(4, mSeq.length); k++) next.push(mSeq[(mI + k) % mSeq.length].lbl);
    return `<div class="fnhead"><div class="fnlogo"><img src="img/vaca.jpg" alt=""><span class="f">FUN</span><span class="v">VS</span></div><div class="fntitle">${esc(s.t)}${s.sub ? ` <small>${esc(s.sub)}</small>` : ''}</div>
        <div class="fnclock"><b>${hhmm(d)}</b><em>${w ? `${ico(w.weather_code, w.is_day)} ${Math.round(w.temperature_2m)}°` : ''}</em></div></div>
      <div class="fnbody in">${s.html}</div>
      <div class="fnmfoot"><span>Después: ${next.map(esc).join(' · ')}</span><button data-fnfull>⛶ Pantalla completa</button></div>`;
  }
  function trim(el) { const b = el?.querySelector('.fnbody'); if (!b) return; while (b.children.length > 2 && b.scrollHeight > b.clientHeight + 2) b.lastElementChild.remove(); }
  function miniPaint() { const el = $('fnMini'); if (!el) return; el.innerHTML = miniHtml(); trim(el); el.querySelector('[data-fnfull]').onclick = open; }
  setInterval(() => { if (Nav.current === 'inicio' && !document.hidden && $('fnMini') && !on) { mI++; miniPaint(); } }, DUR);
  let mLoad = 0;
  Inicio.add({ id:'fnews', order:4, html() {
    if (!Noticias.loaded && Date.now() - mLoad > 60e3) { mLoad = Date.now(); Promise.all([Noticias.load().catch(() => {}), loadWx()]).then(() => { mSeq = []; miniPaint(); }); }
    else if (!wx) loadWx().then(miniPaint);
    return `<div class="fnews fnmini" id="fnMini">${miniHtml()}</div>`; },
    bind(el) { trim(el); el.querySelector('[data-fnfull]').onclick = open; } });

  document.addEventListener('visibilitychange', async () => { if (on && !document.hidden) try { wl = await navigator.wakeLock?.request('screen'); } catch {} });
  return { open, close, get on() { return on; } };
})();
