/* =========================================================
   Mundo Vélez: partidos, streams, noticias, goles y ex-Vélez
   ========================================================= */
const Velez = (() => {
  let sched = S.get('velezSched', null), vids = S.get('velezVids', null), loadingS = false, loadingV = false;

  // Fixture y últimos resultados (ESPN). Se guarda una hora.
  async function loadSchedule() {
    if (loadingS || (sched && Date.now() - sched.at < 3600e3)) return;
    loadingS = true;
    try {
      const t = await (await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/teams')).json();
      const team = (t.sports?.[0]?.leagues?.[0]?.teams || []).map(x => x.team).find(x => norm(x.displayName).includes('velez'));
      if (!team) throw 0;
      const [past, next] = await Promise.all([
        fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/teams/${team.id}/schedule`).then(r => r.json()).catch(() => ({})),
        fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/teams/${team.id}/schedule?fixture=true`).then(r => r.json()).catch(() => ({}))
      ]);
      const ev = j => Fulbito.evs(j);
      const all = [...new Map([...ev(past), ...ev(next)].map(m => [m.id, m])).values()];
      const done = all.filter(m => m.state === 'post').sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 4);
      const up = all.filter(m => m.state === 'pre' && Date.parse(m.date) > Date.now() - 3 * 3600e3).sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).slice(0, 3);
      sched = { at:Date.now(), done, up, logo:team.logos?.[0]?.href };
      S.set('velezSched', sched);
    } catch { sched = { at:Date.now(), done:[], up:[], failed:true }; }
    loadingS = false;
    if (Nav.current === 'velez') render();
  }
  // 📼 Últimos vivos de los medios partidarios: los lee el robot canal por canal (scripts/fetch-velez.mjs), sin buscar por palabra
  let med = S.get('velezMed', null), medAt = 0, medF = S.get('velezMedF', ''), medMas = false;
  async function loadMedios() {
    if (Date.now() - medAt < 10 * 60e3) return; medAt = Date.now();
    try { const j = await (await fetch(REPO.data + 'velezvivos.json?t=' + Math.floor(Date.now() / 600e3))).json(); if (j?.ch) { med = j; S.set('velezMed', j); if (Nav.current === 'velez') render(); } } catch {}
  }
  function mediosBlock() {
    const C = (med?.ch || []).filter(c => c.vids.length); if (!C.length) return '<div class="empty" style="padding:12px">Cargando los últimos vivos…</div>';
    const f = C.some(c => c.n === medF) ? medF : '', seen = new Set(), n = {};
    const todos = C.flatMap(c => c.vids.map(v => ({ ...v, ch:c.n, cid:c.id }))).sort((a, b) => (b.k === 'live') - (a.k === 'live') || Date.parse(b.a) - Date.parse(a.a));
    // en "Todos": solo vivos, hasta 4 por canal y sin repetir el mismo programa emitido en dos canales. Con un canal elegido: todo lo suyo
    const L = todos.filter(v => { if (f) return v.ch === f; if (v.k === 'video') return false; const k = norm(v.t).slice(0, 50); if (seen.has(k) || (n[v.ch] || 0) >= 4) return false; seen.add(k); n[v.ch] = (n[v.ch] || 0) + 1; return true; });
    const hm = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.round(s % 3600 / 60)).padStart(2, '0')}` : `${Math.max(1, Math.round(s / 60))} min`;
    return `<div class="chips" id="vMed"><button data-vm="" class="${f ? '' : 'on'}">Todos</button>${C.map(c => `<button data-vm="${esc(c.n)}" class="${f === c.n ? 'on' : ''}">${esc(c.n)}</button>`).join('')}</div>
      <div class="vids vmed">${L.slice(0, medMas ? 40 : 8).map(v => `<div class="card" tabindex="0" data-vid="${esc(v.id)}" data-title="${esc(v.ch)}"><div class="thumb" style="background-image:url('https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg')"><span class="vmt ${v.k}">${v.k === 'live' ? '● EN VIVO' : v.k === 'soon' ? 'Programado' : hm(v.d)}</span></div>
        <div class="info"><div class="n" style="font-size:14px">${esc(v.t)}</div><div class="t" style="min-height:0">${esc(v.ch)} · ${v.k === 'soon' ? esc(new Date(v.a).toLocaleString('es-AR', { weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23' })) : ago(v.a)}</div></div></div>`).join('')}</div>
      ${L.length > 8 && !medMas ? '<button id="vMas" style="margin-top:8px">Ver más</button>' : ''}`;
  }
  // Videos de goles y resúmenes (YouTube). Se buscan cada 12 horas para cuidar la cuota.
  // Solo de quien tiene los derechos o del club, y de fútbol: nada de básquet, otro Vélez ni videos sueltos
  const OFICIAL = /^(espn|tnt sports|tyc sports|liga profesional|fox sports|conmebol|copa argentina|dsports|directv sports|telefe|disney)/, OTRA = /b[aá]squet|basket|v[oó]ley|voll?ey|handball|hockey|rugby|aclav|liga federal|chajar[ií]|catamarca|reserva|juveniles|\bsub ?\d/i;
  const esGol = v => (OFICIAL.test(norm(v.ch || '')) || v.cid === 'UCsUtojmGridIlaAa3P44qbw') && /v[eé]lez/i.test(v.title) && /resumen|gol(es|azo)?\b|highlights|compacto/i.test(v.title) && !OTRA.test(v.title);
  async function loadVideos() {
    if (loadingV || !db.key || (vids && Date.now() - vids.at < 12 * 3600e3)) return;
    loadingV = true;
    try {
      const after = new Date(Date.now() - 21 * 864e5).toISOString();
      const j = await Canales.yt('search', { part:'snippet', q:'Vélez Sarsfield goles|resumen|highlights', type:'video', order:'date',
        maxResults:25, publishedAfter:after, regionCode:'AR', relevanceLanguage:'es' });
      const items = j.items
        .map(i => ({ vid:i.id.videoId, title:i.snippet.title.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'),
                     ch:i.snippet.channelTitle, cid:i.snippet.channelId, d:i.snippet.publishedAt, thumb:i.snippet.thumbnails.medium?.url })).filter(esGol).slice(0, 12);
      vids = { at:Date.now(), items }; S.set('velezVids', vids);
    } catch (e) { vids = { at:Date.now(), items:[], err:e.message }; }
    loadingV = false;
    if (Nav.current === 'velez') render();
  }
  const playVideo = (vid, title) => Player.play({ uid:'v_' + vid, platform:'youtube', ref:{ video:vid }, name:title });
  function vcard(v) {
    return `<div class="card" tabindex="0" data-vid="${esc(v.vid)}" data-title="${esc(v.title)}">
      <div class="thumb" style="background-image:url('${esc(v.thumb || '')}')"></div>
      <div class="info"><div class="n" style="font-size:13px">${esc(v.title)}</div><div class="t" style="min-height:0">${esc(v.ch || '')}${v.ch ? ' · ' : ''}${ago(v.d || v.end)}</div></div></div>`;
  }
  function matchesBlock() {
    const today = Fulbito.todayFor('velez');
    const s = sched || {};
    const row = (m, withDate) => (withDate ? `<div class="mut" style="font-size:12px;padding:8px 12px 0">${new Date(m.date).toLocaleDateString('es-AR', { weekday:'long', day:'numeric', month:'numeric' })}</div>` : '') + Fulbito.matchRow(m);
    let h = '';
    if (today.length) h += `<div class="league"><h3>Hoy</h3>${today.map(m => row(m)).join('')}</div>`;
    if (s.up?.length) h += `<div class="league"><h3>Próximos partidos</h3>${s.up.filter(m => !today.some(t => t.id === m.id)).map(m => row(m, true)).join('')}</div>`;
    if (s.done?.length) h += `<div class="league"><h3>Últimos resultados</h3>${s.done.map(m => row(m, true)).join('')}</div>`;
    return h || `<div class="empty" style="padding:12px">${s.failed ? 'No pude traer el fixture ahora.' : 'Cargando partidos…'}</div>`;
  }

  function render() {
    const v = $('v-velez');
    loadSchedule(); loadVideos(); loadMedios();
    const goles = (vids?.items || []).filter(esGol);
    const cat = db.velez.streamCat || db.cats.find(k => norm(k).includes('velez')) || '';
    const chans = Canales.sortChans(db.chans.filter(c => c.cat === cat));
    const news = Noticias.byTopic('velez'), ex = Noticias.byTopic('exvelez');
    if (!Noticias.byTopic('velez').length) Noticias.load().then(() => { if (Nav.current === 'velez' && Noticias.byTopic('velez').length) render(); }).catch(() => {});

    v.innerHTML = `
      <div class="vhero"><div class="v">V</div><div><h2>Mundo Vélez</h2><p>Partidos, streams, noticias, goles y cómo les va a los ex-Vélez.</p></div></div>
      ${Resumenes.block(it => Resumenes.isTeam(it, 'velez'), '🎬 Resumen del último partido')}
      <div class="vblock"><h2 class="sec">📼 Últimos vivos de Vélez</h2>${mediosBlock()}</div>
      <div class="vcols">
        <div>
          <div class="vblock"><h2 class="sec">⚽ Partidos</h2>${matchesBlock()}</div>
          <div class="vblock">
            <h2 class="sec">📺 Streams de Vélez <span class="sp"></span>
              <select id="vCat" class="sm" style="font-size:13px;padding:4px 8px">
                <option value="">Elegir categoría…</option>${db.cats.map(k => `<option ${k === cat ? 'selected' : ''}>${esc(k)}</option>`).join('')}
              </select></h2>
            ${cat ? (chans.length ? `<div class="grid" id="vGrid">${chans.map(Canales.card).join('')}</div>` : '<div class="empty" style="padding:12px">No hay canales en esa categoría.</div>')
                  : '<div class="empty" style="padding:12px">Elegí la categoría donde tenés los canales de Vélez (ej: Vélez a Fondo).</div>'}
          </div>
          <div class="vblock"><h2 class="sec">🎥 Goles y resúmenes</h2>
            ${!db.key ? '<div class="empty" style="padding:12px">Necesita la clave de YouTube (⚙).</div>'
              : !vids ? '<div class="empty" style="padding:12px">Buscando videos…</div>'
              : goles.length ? `<div class="vids" id="vVids">${goles.map(vcard).join('')}</div>`
              : `<div class="empty" style="padding:12px">${vids.err ? '⚠ ' + esc(niceErr(vids.err)) : 'No hay resúmenes de partidos en las últimas 3 semanas.'}</div>`}
          </div>
        </div>
        <div>
          <div class="vblock"><h2 class="sec">📰 Últimas noticias</h2>${Noticias.list(news, 15)}</div>
          <div class="vblock"><h2 class="sec">🔁 Ex-Vélez</h2>${Noticias.list(ex, 12)}</div>
        </div>
      </div>`;
    $('vCat').onchange = e => { db.velez.streamCat = e.target.value; save(); render(); };
    if ($('vMed')) $('vMed').onclick = e => { const b = e.target.closest('[data-vm]'); if (b) { medF = b.dataset.vm; medMas = false; S.set('velezMedF', medF); render(); } };
    if ($('vMas')) $('vMas').onclick = () => { medMas = true; render(); };
    if ($('vGrid')) Canales.bindGrid($('vGrid'));
    v.querySelectorAll('[data-vid]').forEach(el => el.onclick = () => playVideo(el.dataset.vid, el.dataset.title));
  }
  function init() { onChange(() => { if (Nav.current === 'velez') render(); }); }
  return { init, render };
})();
