/* 🗂️ True Crime → Archivo de casos argentinos: fichas, línea de tiempo judicial y novedades.
   Fichas en js/casos-data.js. Las noticias las junta el robot (scripts/fetch-casos.mjs → casos.json). */
const Casos = (() => {
  const EST = { c:'Con condena', j:'En juicio o con fecha', t:'En trámite', x:'Cerrada sin condena', s:'Estado sin verificar' };
  const MES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
  const F = { q:'', d:'', e:'', p:'', o:'nuevo' };
  let tab = 'ver', data = null, cargando = false, todas = false;
  const byId = Object.fromEntries(CASOS.map(c => [c.id, c]));
  const st = () => db.casos = db.casos || {};
  const activo = c => c.e === 'j' || c.e === 't';
  const sigo = c => st().seg?.[c.id] ?? activo(c);   // de entrada seguís los que están abiertos
  const dm = f => { const [, m, d] = f.split('-'); return m ? (d ? +d + ' ' : '') + MES[m - 1] : 'En el año'; }, fecha = f => f.length < 7 ? f : dm(f) + ' ' + f.slice(0, 4);
  const notas = c => data?.n?.[c.id] || [];
  const nuevas = () => { const v = st().visto || ''; return CASOS.filter(sigo).flatMap(c => notas(c).filter(x => x.d > v).map(x => ({ ...x, c }))); };
  const safe = u => /^https?:\/\//.test(u) ? esc(u) : '#';

  async function load(force) {
    if (cargando || (data && !force && Date.now() - data.at < 30 * 60e3)) return; cargando = true;
    try { const r = await fetch(REPO.data + 'casos.json?t=' + Math.floor(Date.now() / 600e3)); if (r.ok) data = { ...(await r.json()), at:Date.now() }; } catch {}
    cargando = false;
  }
  const nota = x => `<li><a href="${safe(x.l)}" target="_blank" rel="noopener">${esc(x.t)}</a><small>${esc(x.s || '')} · ${new Date(x.d).toLocaleDateString('es-AR', { day:'numeric', month:'short' })}</small></li>`;
  const segBtn = c => `<button class="sm${sigo(c) ? ' on' : ''}" data-seg="${c.id}" aria-pressed="${sigo(c)}">${sigo(c) ? '✓ Lo seguís' : '＋ Seguir'}</button>`;

  function ficha(c) {
    const nn = notas(c);
    return `<details class="cs cs-${c.e}" id="cs-${c.id}"><summary><span class="csn"><b>${esc(c.n)}</b><small>${esc(c.l)} · ${fecha(c.h[0][0])}</small></span><span class="cse">${EST[c.e]}</span></summary>
      <div class="csb"><p>${esc(c.r)}</p>
        <div class="cshoy"><h4>Cómo está hoy</h4><p>${esc(c.y)}</p></div>
        ${Claves.html(c)}
        <h4>Historia judicial</h4><ol class="csh">${c.h.map(h => `<li><time datetime="${h[0]}">${fecha(h[0])}</time><span>${esc(h[1])}</span></li>`).join('')}</ol>
        <h4>La prueba</h4><p>${esc(c.p)}</p><p class="cst">${c.t.map(t => `<button class="sm" data-pr="${esc(t)}">${esc(t)}</button>`).join('')}</p>
        <h4>En los medios</h4><p>${esc(c.m)}</p>
        ${nn.length ? `<h4>Últimas noticias</h4><ul class="csnot">${nn.slice(0, 5).map(nota).join('')}</ul>` : ''}
        <h4>Fuentes</h4><p class="csf">${c.s.map(s => `<a href="${safe(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join('')}</p>
        <div class="csbt">${segBtn(c)}<button class="sm" data-rc="${c.id}">📺 Reconstrucción</button>${c.id === 'yanez' ? '' : `<button class="sm" data-mp="${c.id}">🗺️ Ver en el mapa</button>`}<button class="sm" data-yt="${esc(c.n)}">▶ Buscar videos</button></div></div></details>`;
  }
  const filtra = () => { const w = norm(F.q); return CASOS.filter(c => (!F.d || c.h[0][0].startsWith(F.d)) && (!F.e || c.e === F.e) && (!F.p || c.t.includes(F.p)) && (!w || norm([c.n, c.l, ...c.k, c.r, c.y, c.p, c.m, ...c.t, ...c.h.map(h => h[1]), CLAVES[c.id]?.a || '', ...(CLAVES[c.id]?.d || []).flat()].join(' ')).includes(w))); };
  function lista() {
    const el = $('csL'); if (!el) return; const l = filtra();
    $('csN').textContent = l.length ? `${l.length} ${l.length === 1 ? 'caso' : 'casos'}` : '';
    if (!l.length) { el.innerHTML = '<div class="empty">Ningún caso coincide. Probá con menos filtros.</div>'; return; }
    if (F.o === 'linea') {
      const H = l.flatMap(c => c.h.map(h => [h[0], h[1], c])).sort((a, b) => a[0] < b[0] ? -1 : 1);
      el.innerHTML = [...new Set(H.map(h => h[0].slice(0, 4)))].reverse().map(y => `<section class="csy"><h3>${y}</h3><ol class="csh">${H.filter(h => h[0].startsWith(y)).map(h => `<li><time datetime="${h[0]}">${dm(h[0])}</time><span><button class="cslk" data-ir="${h[2].id}">${esc(h[2].n)}</button> ${esc(h[1])}</span></li>`).join('')}</ol></section>`).join('');
    } else el.innerHTML = `<div class="csg">${(F.o === 'nuevo' ? l.slice().reverse() : l).map(ficha).join('')}</div>`;
  }
  const opt = (v, t, s) => `<option value="${esc(v)}" ${v === s ? 'selected' : ''}>${esc(t)}</option>`;
  function archivo() {
    const pr = [...new Set(CASOS.flatMap(c => c.t))].sort((a, b) => a.localeCompare(b));
    $('csArch').innerHTML = `<div class="cshead"><h2>Archivo de casos argentinos</h2><p>${CASOS.length} casos de ${CASOS[0].h[0][0].slice(0, 4)} a ${CASOS_AL.slice(0, 4)}, ${CASOS.filter(c => c.e === 'c').length} con condena. Tocá uno para ver su historia judicial. Una persona imputada no es culpable mientras no haya condena.</p></div>
      <div class="csctl"><input type="search" id="csQ" placeholder="Nombre, lugar o palabra" aria-label="Buscar casos" value="${esc(F.q)}">
        <select data-f="d" aria-label="Década">${opt('', 'Años: todos', F.d)}${opt('19', 'Antes del 2000', F.d)}${opt('200', '2000 a 2009', F.d)}${opt('201', '2010 a 2019', F.d)}${opt('202', '2020 a 2026', F.d)}</select>
        <select data-f="e" aria-label="Estado">${opt('', 'Estado: todos', F.e)}${Object.entries(EST).map(([k, t]) => opt(k, t, F.e)).join('')}</select>
        <select data-f="p" aria-label="Prueba">${opt('', 'Prueba: todas', F.p)}${pr.map(t => opt(t, t, F.p)).join('')}</select>
        <select data-f="o" aria-label="Ver como">${opt('nuevo', 'Del más nuevo', F.o)}${opt('viejo', 'Del más viejo', F.o)}${opt('linea', 'Línea de tiempo', F.o)}</select></div>
      <p class="mut" id="csN" role="status"></p><div id="csL"></div>
      <p class="mut cspie">Fichas revisadas el ${fecha(CASOS_AL)}, con datos sacados de extractos de notas y fallos. Las noticias se suman solas; las fichas, no.</p>`;
    $('csQ').oninput = e => { F.q = e.target.value; lista(); };
    $('csArch').querySelectorAll('[data-f]').forEach(s => s.onchange = () => { F[s.dataset.f] = s.value; lista(); });
    lista();
  }
  function novedades() {
    const el = $('csArch'), v = st().visto || '', L = CASOS.filter(c => todas || sigo(c)).flatMap(c => notas(c).map(x => ({ ...x, c }))).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 80);
    el.innerHTML = `<div class="cshead"><h2>Novedades de los casos</h2><p>Titulares de Google Noticias, cada 6 horas. Seguís ${CASOS.filter(sigo).length} casos: de entrada, los que siguen abiertos. Se cambia en cada ficha.</p></div>
      <div class="csctl"><button data-td="" class="${todas ? '' : 'on'}">Los que sigo</button><button data-td="1" class="${todas ? 'on' : ''}">Todos</button></div>
      ${L.length ? `<ul class="csfeed">${L.map(x => `<li${x.d > v ? ' class="nue"' : ''}><button class="cslk" data-ir="${x.c.id}">${esc(x.c.n)}</button><a href="${safe(x.l)}" target="_blank" rel="noopener">${esc(x.t)}</a><small>${esc(x.s || '')} · ${new Date(x.d).toLocaleDateString('es-AR', { day:'numeric', month:'long' })}</small></li>`).join('')}</ul>`
        : `<div class="empty">${cargando ? 'Buscando noticias…' : data ? 'No hay noticias recientes de estos casos.' : 'No pude traer las noticias. Volvé a entrar en un rato.'}</div>`}
      ${data?.updated ? `<p class="mut cspie">Actualizado ${new Date(data.updated).toLocaleString('es-AR', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', hour12:false })} h.</p>` : ''}`;
    el.querySelectorAll('[data-td]').forEach(b => b.onclick = () => { todas = !!b.dataset.td; novedades(); });
    const max = CASOS.flatMap(c => notas(c)).reduce((m, x) => x.d > m ? x.d : m, v); if (max > v) { st().visto = max; save(); }
  }
  function tabs() {
    const n = tab === 'nov' ? 0 : nuevas().length;
    $('csTabs').innerHTML = [['ver', '🎬 Videos'], ['arch', '🗂️ Archivo'], ['nov', '⚖️ Novedades'], ['recon', '📺 Reconstrucción'], ['mapa', '🗺️ Mapa']].map(([k, t]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${t}${k === 'nov' && n ? ` <span class="cnt">${n}</span>` : ''}</button>`).join('');
    $('csTabs').querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.t === 'mapa') return mapa(tab === 'arch' ? filtra() : CASOS); tab = b.dataset.t; render(); });
  }
  const mapa = (l, foco) => { if (!l.length) l = CASOS; need('mapa').then(() => need('casos-mapa')).then(() => CasosMapa.open(l, foco)).catch(() => toast('<b>No pude abrir el mapa</b><small>Fijate la conexión y probá de nuevo.</small>', { cls:'info' })); };
  function render() {
    tabs(); $('tcVer').hidden = tab !== 'ver'; $('csArch').hidden = tab === 'ver';
    if (tab === 'ver') TrueCrime.render(); else if (tab === 'arch') archivo(); else if (tab === 'recon') Recon.render($('csArch')); else novedades();
    if (!data && !cargando) load().then(() => { if (Nav.current !== 'truecrime') return; tabs(); if (tab === 'nov') novedades(); else if (tab === 'arch' && !document.querySelector('.cs[open]') && document.activeElement?.id !== 'csQ') lista(); });
  }
  function abrir(id) {
    Object.assign(F, { q:'', d:'', e:'', p:'', o:F.o === 'linea' ? 'nuevo' : F.o }); tab = 'arch';
    if (Nav.current === 'truecrime') render(); else Nav.go('truecrime');
    const d = $('cs-' + id); if (d) { d.open = true; setTimeout(() => { d.scrollIntoView({ block:'center' }); d.querySelector('summary').focus({ preventScroll:true }); }, 60); }
  }
  function init() {
    $('csArch').addEventListener('click', e => {
      const b = e.target.closest('[data-seg],[data-ir],[data-yt],[data-pr],[data-mp],[data-rc]'); if (!b) return; const D = b.dataset;
      if (D.ir) return abrir(D.ir);
      if (D.rc) { Recon.elegir(D.rc); tab = 'recon'; render(); return $('csTabs').scrollIntoView({ block:'start' }); }
      if (D.mp) return mapa(CASOS, D.mp);
      if (D.yt) return YouTube.find(D.yt + ' caso');
      if (D.pr) { F.p = D.pr; F.q = F.d = F.e = ''; return archivo(); }
      const c = byId[D.seg]; st().seg = { ...(st().seg || {}), [c.id]:!sigo(c) }; save(); b.outerHTML = segBtn(c); tabs();
    });
    // aviso al abrir FUNVS: un solo cartel por día con lo nuevo de los casos que seguís
    setTimeout(async () => {
      await load(); if (!data) return;
      if (!st().visto) { st().visto = CASOS.flatMap(c => notas(c)).reduce((m, x) => x.d > m ? x.d : m, ''); if (st().visto) save(); return; }   // primera vez: arranca de cero
      const n = nuevas(), hoy = new Date().toDateString(); if (!n.length || S.get('casosAviso', '') === hoy || Nav.current === 'truecrime') return;
      S.set('casosAviso', hoy); const cs = [...new Set(n.map(x => x.c.n))];
      toast(`<b>⚖️ Novedades en ${cs.length === 1 ? esc(cs[0]) : cs.length + ' casos que seguís'}</b><small>${esc(n.sort((a, b) => a.d < b.d ? 1 : -1)[0].t)}</small>`, { cls:'info', onclick:() => { tab = 'nov'; Nav.current === 'truecrime' ? render() : Nav.go('truecrime'); } });
    }, 20e3);
  }
  return { init, render, abrir, load };
})();
