/* =========================================================
   Radios: buscador (Radio Browser, gratis) + mis radios + reproductor abajo
   ========================================================= */
const Radio = (() => {
  const SERVERS = ['de1', 'de2', 'fi1', 'nl1', 'at1'];
  let audio, hls = null, cur = null, results = [], searching = false;
  let stream = null, started = false, playN = 0, retries = 0, tried = new Set(), queue = null, sono = false, retomar = null;   // stream = el link que se está usando (puede ser uno de repuesto; cur sigue siendo tu radio)

  async function rb(path) {
    for (const s of SERVERS) {
      try {
        const r = await fetch(`https://${s}.api.radio-browser.info/json/${path}`);
        if (r.ok) return await r.json();
      } catch {}
    }
    throw new Error('No pude conectarme con el buscador de radios.');
  }
  const toRadio = s => ({ id:s.stationuuid, name:s.name.trim(), url:s.url_resolved || s.url, logo:s.favicon || '',
    tags:(s.tags || '').split(',').filter(Boolean).slice(0, 3).join(' · '), place:[s.state, s.country].filter(Boolean).join(', '), hls:!!s.hls,
    ...(s.geo_lat != null && s.geo_long != null ? { geo:{ lat:+s.geo_lat, lng:+s.geo_long } } : {}) });

  /* ---------- 📻 Onlineradiobox (Argentina): lista que arma el robot una vez por día ---------- */
  let orb = null;
  const unamp = s => String(s || '').replace(/&amp;/g, '&');
  async function orbList() {
    if (orb) return orb;
    const c = S.get('orbCache', null);
    if (c && Date.now() - c.got < 12 * 3600e3) return (orb = c.list.map(r => ({ ...r, name:unamp(r.name), url:unamp(r.url) })));
    try { const j = await (await fetch(REPO.data + 'radios-orb.json?d=' + new Date().toISOString().slice(0, 10))).json(); orb = (j.list || []).map(r => ({ ...r, name:unamp(r.name), url:unamp(r.url) })); S.set('orbCache', { got:Date.now(), list:orb }); }
    catch { orb = c?.list || []; }
    return orb;
  }
  /* ---------- 🧹 sin repetidas: la misma radio de dos fuentes (o dos veces en la misma) queda una sola vez ---------- */
  const nKey = n => norm(n).replace(/\b(fm|am|radio|la|el|de|del|online|stream|oficial|argentina|buenos aires|caba)\b/g, ' ').replace(/\d+[.,]\d+|\d+/g, m => ' ' + m.replace(',', '.') + ' ').replace(/[^a-z0-9.ñ]+/g, ' ').trim().split(' ').filter(Boolean).sort().join(' ');
  const uKey = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '').replace(/;$/, '')).toLowerCase(); } catch { return u; } };
  const score = r => (r.url.startsWith('https') ? 4 : 0) + (r.logo ? 2 : 0) + (r.tags ? 1 : 0) + (r.src === 'orb' ? 1 : 0);
  // nombre sin números (la frecuencia): "Aspen" y "Aspen 102.3" son la misma; si el nombre ES el número ("La 100"), no se usa
  const nBare = k => { const b = k.split(' ').filter(w => !/^\d/.test(w)).join(' '); return b.length >= 3 ? b : ''; };
  function dedupe(list) {
    const out = [], byU = new Map(), byN = new Map(), byB = new Map();
    for (const r of list) {
      const u = uKey(r.url), k = nKey(r.name), b = nBare(k);
      let i = byU.has(u) ? byU.get(u) : (k && byN.has(k) ? byN.get(k) : -1);
      if (i < 0 && b && byB.has(b)) i = byB.get(b);
      if (i >= 0) { if (k && !byN.has(k)) byN.set(k, i); if (b) byB.set(b, i); }
      else if (b) byB.set(b, out.length);
      if (i < 0) { byU.set(u, out.length); if (k) byN.set(k, out.length); out.push({ ...r, alt:[] }); continue; }
      const a = out[i], keep = score(r) > score(a) ? { ...r, alt:[...a.alt, a.url] } : { ...a, alt:[...a.alt, r.url] };
      if (!keep.logo) keep.logo = a.logo || r.logo; if (!keep.tags) keep.tags = a.tags || r.tags; if (!keep.geo) keep.geo = a.geo || r.geo;
      out[i] = keep; byU.set(u, i); if (k) byN.set(k, i);
    }
    return out.map(r => { r.alt = [...new Set(r.alt)].filter(x => x !== r.url).slice(0, 3); if (!r.alt.length) delete r.alt; return r; });
  }
  async function orbSearch(q, cc) {
    if (cc && cc !== 'AR') return [];
    const L = await orbList(); if (!q) return L.slice(0, 40);
    const t = norm(q); return L.filter(r => norm(r.name + ' ' + (r.tags || '') + ' ' + (r.place || '')).includes(t)).slice(0, 60);
  }

  /* ---------- 🇦🇷 AM / FM / Online: banda de cada radio y carga inicial de las argentinas ---------- */
  const banda = r => r.band || (/\bAM\b/i.test(r.name) || /\b(5[3-9]\d|[6-9]\d\d|1[0-5]\d\d)\b/.test(r.name) ? 'AM' : /\bFM\b/i.test(r.name) || /\b(8[789]|9\d|10[0-7])[.,]\d\b/.test(r.name) ? 'FM' : 'Online');
  const AR_V = 1;
  function sumarArgentinas() {
    if ((+db.radiosAR || 0) >= AR_V) return;
    const antes = db.radios.map(r => ({ u:uKey(r.url), n:corto(r.name) })); let n = 0;
    RADIOS_AR.forEach(([band, name, url, logo, tags, ciudad, h], i) => {
      const r = { id:'ar-' + i, name, url, logo:logo ? (/^http/.test(logo) ? logo : 'https://cdn.onlineradiobox.com/img/l/' + logo) : '', tags, place:(ciudad ? ciudad + ', ' : '') + 'Argentina', hls:!!h, band };
      if (antes.some(x => x.u === uKey(url) || mismaRadio(x.n, name))) return;
      db.radios.push(r); n++; });
    db.radiosAR = AR_V; save();
    if (n) toast(`<b>📻 Sumé ${n} radios argentinas</b><small>Están en ⭐ Mis radios, separadas en AM, FM y Online.</small>`, { ms:6000 });
  }
  let prueba = null;   // 🩺 resultado de probar cada link: url → 'ok' | 'mal' | '…'
  async function probarTodas() {
    if (prueba?.corre) { prueba.corre = false; return; }
    const f = S.get('radBanda', 'Todas'), l = db.radios.filter(r => f === 'Todas' || banda(r) === f); prueba = { corre:true, r:{} }; const mia = prueba;
    const una = r => new Promise(fin => { const h = r.hls || /\.m3u8/i.test(r.url), t = setTimeout(() => ya('mal'), 12e3);
      let a = null; const ya = x => { clearTimeout(t); if (a) { a.onloadeddata = a.onerror = null; a.removeAttribute('src'); a.load(); } fin(x); };
      if (h) fetch(r.url).then(x => x.ok ? x.text() : '').then(x => ya(x.includes('#EXTM3U') ? 'ok' : 'mal')).catch(() => ya('mal'));
      else { a = new Audio(); a.preload = 'auto'; a.onloadeddata = () => ya('ok'); a.onerror = () => ya('mal'); a.src = r.url; } });
    let i = 0; const obrero = async () => { while (mia.corre && i < l.length) { const r = l[i++]; mia.r[r.url] = '…'; mia.r[r.url] = await una(r); render(); } };
    render(); await Promise.all([obrero(), obrero(), obrero(), obrero()]);
    if (prueba !== mia) return; mia.corre = false; render();
    const v = Object.values(mia.r); toast(`<b>🩺 ${v.filter(x => x === 'ok').length} de ${v.length} radios responden</b><small>Las que no, van con ⚠️. Al tocarlas busco otro link.</small>`, { ms:7000 });
  }
  function rcard(r, saved) {
    const playing = cur && cur.url === r.url;
    return `<div class="rcard ${playing ? 'playing' : ''}" tabindex="0" data-url="${esc(r.url)}">
      <div class="lg" style="${r.logo ? `background-image:url('${esc(r.logo)}')` : ''}">${r.logo ? '' : '📻'}</div>
      <div class="tx"><b>${saved && prueba?.r[r.url] ? { ok:'✅ ', mal:'⚠️ ' }[prueba.r[r.url]] || '' : ''}${esc(r.name)}</b><span>${esc(r.tags || r.place || '')}</span></div>
      ${saved ? `<button class="act" data-edr="${esc(r.url)}" title="Editar (nombre, link, logo)">✎</button><button class="act" data-del="${esc(r.url)}" title="Quitar de mis radios">✕</button>`
              : `<button class="act" data-add="${esc(r.url)}" title="Guardar en mis radios">☆</button>`}</div>`;
  }
  /* ---------- ＋ Agregar (o editar) una radio con su link ---------- */
  function linkForm(r) {
    const el = $('rAdd'); el.hidden = false;
    el.innerHTML = `<div class="radd"><h3>${r ? '✎ Editar radio' : '＋ Agregar una radio con su link'}</h3>
      <label>Link del audio<input id="raU" value="${esc(r?.url || '')}" placeholder="https://…/stream.mp3, .aac, .m3u8 o .pls"></label>
      <label>Nombre<input id="raN" value="${esc(r?.name || '')}" placeholder="Ej: Radio del barrio"></label>
      <label>Logo (opcional)<input id="raL" value="${esc(r?.logo || '')}" placeholder="Link de una imagen"></label>
      <small class="mut">Tiene que ser el link del audio (el que suena), no la página de la radio. Si pegás la página, te busco la radio por el nombre.</small>
      <div class="btns"><button type="button" id="raT">▶ Probar</button><span class="sp"></span><button type="button" id="raX">Cancelar</button><button type="button" class="pri" id="raS">💾 Guardar cambios</button></div><div id="raMsg" class="mut"></div></div>`;
    const msg = t => $('raMsg').innerHTML = t;
    const read = () => { let u = $('raU').value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; return u; };
    const isPage = u => { try { const x = new URL(u); return !/\.(mp3|aac|aacp|m3u8?|pls|ogg|opus|flac)(\?|$)/i.test(x.pathname) && !/stream|listen|live|icecast|shoutcast|radio\.|\/;$|:\d{2,5}/i.test(u) && (x.pathname === '/' || /\.(html?|php)$/i.test(x.pathname)); } catch { return false; } };
    async function resolve(u) {   // .pls / .m3u: adentro viene el link real
      if (!/\.(pls|m3u)(\?|$)/i.test(u)) return u;
      try { const t = await (await fetch(u)).text(); const m = t.match(/(?:File\d+=)?(https?:\/\/[^\s]+)/i); return m ? m[1] : u; } catch { return u; }
    }
    $('raX').onclick = () => { el.hidden = true; el.innerHTML = ''; };
    $('raT').onclick = async () => { const u = read(); if (!u) return msg('Pegá el link.');
      if (isPage(u)) { msg('Eso parece la página de la radio. Te la busco…'); try { const name = new URL(u).hostname.replace(/^www\./, '').split('.')[0]; $('rQ').value = name; search(name); msg(`Busqué «${esc(name)}» abajo: tocá ☆ en la que sea.`); } catch {} return; }
      const real = await resolve(u); msg('Probando…'); play({ name:$('raN').value.trim() || 'Prueba', url:real, logo:$('raL').value.trim(), hls:/\.m3u8/i.test(real) });
      setTimeout(() => msg(audio && !audio.paused && audio.currentTime > 0 ? '✅ ¡Suena! Ponele nombre y guardala.' : 'Si no suena en unos segundos, el link no es de audio o la radio no deja escucharla desde otras páginas.'), 5000); };
    $('raS').onclick = async () => { const u = read(), n = $('raN').value.trim(); if (!u || !n) return msg('Poné el link y el nombre.');
      if (isPage(u) && !confirm('Ese link parece una página web, no el audio. ¿La guardo igual?')) return;
      const real = await resolve(u), x = { ...(r || {}), id:r?.id || 'link-' + Date.now(), name:n, url:real, logo:$('raL').value.trim(), hls:/\.m3u8/i.test(real), tags:r?.tags || 'agregada con link' };
      if (r) { const i = db.radios.findIndex(y => y.url === r.url); if (i >= 0) db.radios[i] = x; } else if (db.radios.some(y => y.url === real)) return msg('Esa radio ya la tenés.'); else db.radios.push(x);
      save(); el.hidden = true; el.innerHTML = ''; toast(`<b>📻 ${esc(n)}</b><small>${r ? 'Cambios guardados.' : 'Guardada en tus radios.'}</small>`, { ms:2500 }); render(); };
    el.scrollIntoView({ block:'nearest', behavior:'smooth' }); $('raU').focus();
  }
  function render() {
    const v = $('v-radios');
    sumarArgentinas();
    if (!v.dataset.built) {
      v.dataset.built = 1;
      v.innerHTML = `<div class="seg rtabs" id="rTabs" role="tablist"><button data-rt="rep" role="tab">📻 Reproductor</button><button data-rt="fav" role="tab">⭐ Mis radios y buscar</button><button id="rFull" title="Solo la radio, a pantalla completa" aria-label="Radio a pantalla completa">⛶</button></div>
        <div id="rRep"><div id="rPocket" class="pk-stage"></div></div>
        <div id="rFav">
        <div class="secrow"><h2 class="sec">Mis radios</h2><div class="seg" id="rView"><button data-rv="lista">📻 Radios</button><button data-rv="grilla">🗓 Grilla</button><button id="rMap" title="Tus radios en un globo terráqueo">🌍 Mapa</button><button id="rLink" title="Agregar una radio pegando su link">＋ Con link</button></div></div><div id="rAdd" hidden></div><div class="seg" id="rBanda" style="margin:8px 0;flex-wrap:wrap"></div><div id="rMine"></div>
        <h2 class="sec">Buscar radios</h2>
        <form class="rsearch" id="rForm">
          <input id="rQ" placeholder="Nombre de la radio: Mitre, La 100, Rivadavia, Metro…">
          <select id="rCountry"><option value="AR">Argentina</option><option value="">Todo el mundo</option><option value="UY">Uruguay</option><option value="ES">España</option></select>
          <button class="pri">Buscar</button>
          <button type="button" id="rTop">Más escuchadas</button>
        </form>
        <div id="rRes"></div>
        <p class="mut" style="font-size:12px;margin-top:10px">Las radios salen de radio-browser.info, una lista comunitaria y gratuita. Si alguna no suena, probá con otra versión de la misma radio.</p></div>`;
      $('rTabs').onclick = e => { if (e.target.closest('#rFull')) return Pocket.full(); const b = e.target.closest('[data-rt]'); if (b) { S.set('radTab', b.dataset.rt); render(); } };
      $('rForm').onsubmit = e => { e.preventDefault(); search($('rQ').value.trim()); };
      $('rTop').onclick = () => search('');
      $('rMap').onclick = e => { e.stopPropagation(); need('mapa').then(() => RadioMapa.open()); };
      $('rLink').onclick = e => { e.stopPropagation(); linkForm(null); };
      $('rBanda').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.rb) { S.set('radBanda', b.dataset.rb); render(); } else probarTodas(); };
      $('rView').onclick = e => { const b = e.target.closest('[data-rv]'); if (b) { S.set('radView', b.dataset.rv); render(); } };
      v.addEventListener('click', e => {
        const add = e.target.closest('[data-add]'), del = e.target.closest('[data-del]');
        if (add) { const r = results.find(x => x.url === add.dataset.add); if (r && !db.radios.some(x => x.url === r.url)) { db.radios.push(r); save(); render(); } return; }
        if (del) { db.radios = db.radios.filter(x => x.url !== del.dataset.del); save(); render(); return; }
        const edr = e.target.closest('[data-edr]'); if (edr) { linkForm(db.radios.find(x => x.url === edr.dataset.edr)); return; }
        const c = e.target.closest('[data-url]');
        if (c) { const r = db.radios.find(x => x.url === c.dataset.url) || results.find(x => x.url === c.dataset.url); if (r) { play(r); if (db.radios.includes(r)) { S.set('radTab', 'rep'); render(); } } }
      });
      v.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.url) e.target.click(); });
    }
    // 📻 dos pestañas: el reproductor (solo la radio, a pantalla llena) y tus radios + buscar
    const tab = S.get('radTab', 'rep');
    $('rTabs').querySelectorAll('[data-rt]').forEach(b => { b.classList.toggle('on', b.dataset.rt === tab); b.setAttribute('aria-selected', b.dataset.rt === tab); });
    $('rRep').hidden = tab !== 'rep'; $('rFav').hidden = tab === 'rep';
    if (tab === 'rep') { $('rPocket').innerHTML = Pocket.html(true); Pocket.fit(); setTimeout(Pocket.fit, 80); setTimeout(Pocket.fit, 400); }
    const view = S.get('radView', 'lista');
    $('rView').querySelectorAll('[data-rv]').forEach(b => b.classList.toggle('on', b.dataset.rv === view));
    const fb = S.get('radBanda', 'Todas'), nb = b => b === 'Todas' ? db.radios.length : db.radios.filter(r => banda(r) === b).length;
    $('rBanda').hidden = view === 'grilla' || !db.radios.length;
    $('rBanda').innerHTML = ['Todas', 'AM', 'FM', 'Online'].map(b => `<button data-rb="${b}" class="${b === fb ? 'on' : ''}">${b} ${nb(b)}</button>`).join('') + `<button title="Fijarse qué radios responden">${prueba?.corre ? '⏹ Frenar' : '🩺 Probar'}</button>`;
    const mias = db.radios.filter(r => fb === 'Todas' || banda(r) === fb);
    if (view === 'grilla') RadioGrilla.render($('rMine'), g => { $('rQ').value = g.alias[0]; $('rCountry').value = 'AR'; search(g.alias[0]); $('rForm').scrollIntoView({ behavior:'smooth' }); });
    else $('rMine').innerHTML = db.radios.length ? `<div class="rgrid">${mias.map(r => rcard(r, true)).join('')}</div>`
      : `<div class="empty" style="padding:12px">Todavía no guardaste radios. Buscalas abajo y tocá ☆.</div>`;
    $('rRes').innerHTML = searching ? '<div class="empty">Buscando…</div>'
      : results.length ? `<div class="rgrid">${results.map(r => rcard(r, db.radios.some(x => x.url === r.url))).join('')}</div>` : '';
  }
  async function search(q) {
    searching = true; render();
    const cc = $('rCountry').value;
    const params = new URLSearchParams({ hidebroken:'true', order:'clickcount', reverse:'true', limit:'40' });
    if (q) params.set('name', q);
    if (cc) params.set('countrycode', cc);
    try {
      // las dos fuentes a la vez: Radio Browser (todo el mundo) + Onlineradiobox (Argentina)
      const [list, extra] = await Promise.all([rb('stations/search?' + params).catch(() => []), orbSearch(q, cc).catch(() => [])]);
      if (!list.length && !extra.length) throw new Error('No pude conectarme con el buscador de radios.');
      // sin repetidas; primero las que ya vienen en https (andan seguro desde la página)
      results = dedupe([...extra, ...list.map(toRadio)]).sort((a, b) => (b.url.startsWith('https') - a.url.startsWith('https'))).slice(0, 60);
      if (!results.length) $('rRes').innerHTML = '<div class="empty">No encontré radios con ese nombre.</div>';
    } catch (e) { results = []; $('rRes').innerHTML = `<div class="empty">${esc(e.message)}</div>`; searching = false; return; }
    searching = false; render();
  }

  /* ---------- 🔧 Links de repuesto: si el link de tu radio se cayó, busco otro de la MISMA radio ---------- */
  const corto = n => unamp(n).split(/\.\s|\s[-|–]\s|\s\(/)[0].trim();
  // ¿es la misma radio? mismas palabras (sin "radio", "AM", "FM"…) y números que no se contradigan: "Radio Mitre" = "Mitre AM 790", pero "Cadena 3" ≠ "Cadena AM 1470"
  const palabras = n => { const w = nKey(n).split(' ').filter(Boolean); return { p:w.filter(x => !/^\d/.test(x)).join(' '), n:w.filter(x => /^\d/.test(x)) }; };
  function mismaRadio(a, b) {
    const x = palabras(a), y = palabras(b); if (x.p !== y.p) return false;
    const sub = (s, l) => s.every(v => l.includes(v)), ok = sub(x.n, y.n) || sub(y.n, x.n);
    return x.p.length >= 3 ? ok : !!x.n.length && !!y.n.length && ok;
  }
  async function buscarRepuesto(r) {
    const n = corto(r.name), ar = !r.place || /argentina/i.test(r.place), pal = palabras(n).p.replace(/\b(l[rtuvsw]\w?)\b/g, '').trim();
    const q = pal.length >= 4 && !pal.includes(' ') ? pal : n.replace(/\b(AM|FM)\b/gi, '').replace(/\b(\d{2,3}[.,]\d|[5-9]\d\d|1[0-6]\d\d)\b/g, '').trim() || n;
    const misma = x => mismaRadio(n, corto(x.name));
    const pais = ar ? 'Argentina' : r.place.split(',').pop().trim();
    const [l, o] = await Promise.all([rb('stations/search?' + new URLSearchParams({ name:q, country:pais, hidebroken:'true', order:'clickcount', reverse:'true', limit:'30' })).catch(() => []), ar ? orbList().catch(() => []) : []]);
    return [...o.filter(misma), ...l.filter(s => !trucha(s)).map(toRadio).filter(misma)].map(x => x.url).filter(u => u.startsWith('https')).slice(0, 5);
  }
  async function otroLink() {
    const r = cur, my = playN; if (!r || userPaused) return;
    if (navigator.onLine === false) return;   // sin internet no es culpa de la radio: al volver se reconecta sola
    if (sono && retries < 8) return retomar('corte');   // venía sonando: lo más probable es la señal del celu, insisto con el mismo link
    tried.add(stream.url);
    const fix = S.get('radioFix', {}); if (fix[r.url] === stream.url) { delete fix[r.url]; S.set('radioFix', fix); }
    let nx = [r.url, ...(r.alt || []), ...(queue || [])].find(u => !tried.has(u));
    if (!nx && !queue) { toast(`📻 <b>${esc(corto(r.name))}</b><small>El link no responde. Busco otro de la misma radio…</small>`, { cls:'info', ms:4000 });
      queue = await buscarRepuesto(r).catch(() => []); if (cur !== r || userPaused || my !== playN) return;
      nx = queue.find(u => !tried.has(u)); }
    if (nx) { retries = 0; play(r, nx); return; }
    if (sono) { tried = new Set(); queue = null; return retomar('corte'); }   // ya sonó: no me rindo, sigo intentando
    caida = true; if (hls) { hls.destroy(); hls = null; } audio.pause(); bar(); err();
  }
  let caida = false;
  /* ---------- Reproductor de abajo ---------- */
  const estado = () => caida ? '⚠️ No responde' : audio.paused ? 'En pausa' : audio.readyState < 3 ? 'Conectando…' : audio.muted ? '🔇 Silenciada (está sonando otra cosa)' : '<span class="st-live">●</span> Sonando';
  function bar() {
    const b = $('radiobar');
    try { Pocket.sync(); } catch {}
    if (!cur) { b.classList.remove('show'); return; }
    b.classList.add('show');
    b.innerHTML = `<div class="lg" style="${cur.logo ? `background-image:url('${esc(cur.logo)}')` : ''}"></div>
      <div class="tx"><b>${esc(cur.name)}</b><span id="rbSt">${estado()}</span></div>
      <button id="rbSnd" title="Escuchar la radio">🔊</button>
      <button id="rbPlay">${audio.paused ? '▶' : '⏸'}</button>
      <input type="range" id="rbVol" min="0" max="1" step="0.05" value="${audio.volume}">
      <button id="rbStar" title="Guardar este momento">⭐</button>
      <button id="rbTv" title="Pantalla TV">📺</button>
      <button id="rbX" title="Cerrar">✕</button>`;
    $('rbTv').onclick = () => TV.open();
    $('rbStar').onclick = () => Momentos.capture('radio');
    $('rbPlay').onclick = toggle;
    $('rbSnd').onclick = () => AudioMgr.focus('radio');
    $('rbVol').oninput = e => { audio.volume = +e.target.value; };
    $('rbX').onclick = stop;
  }
  function err() { toast(`<b>No pude reproducir ${esc(cur?.name || 'la radio')}</b><small>Puede que esté caída o que no permita escucharse desde otra página. Probá otra versión de la misma radio.</small>`, { cls:'info' }); }
  const toggle = () => { if (caida && cur) return play(cur); if (audio.paused) { userPaused = false; audio.play().catch(() => {}); } else { userPaused = true; audio.pause(); } };
  let userPaused = false;   // si la pausaste vos, el vigilante no la vuelve a prender
  let amWanted = false, bindAudio = null;
  // cambia el <audio> por uno nuevo (con o sin permiso CORS). Un audio que ya pasó por el filtro queda atado a él para siempre.
  function swapAudio(cors) {
    const old = audio, el = document.createElement('audio');
    el.id = 'radioAudio'; el.preload = 'none'; if (cors) el.crossOrigin = 'anonymous';
    el.volume = old.volume;
    try { old.pause(); old.removeAttribute('src'); old.load(); } catch {}
    old.replaceWith(el); audio = el; bindAudio(el);
  }
  // prende/apaga el filtro AM mientras suena
  async function setAM(v) {
    AM.set(v);
    if (!cur) return;
    const isHls = stream.hls;
    if (v && !AM.usable(stream, isHls)) { toast('<b>📻 Esta radio no deja usar el filtro AM</b><small>Suena normal. Con otras radios sí anda.</small>', { cls:'info', ms:4000 }); return; }
    if (audio._am && !v && !Reloj.sleepAt) { swapAudio(false); return play(cur, stream.url); }   // Radiovs: en FM el sonido va directo, sin pasar por el filtro
    if (audio._am) { AM.apply(audio, v && AM.usable(stream, isHls)); amWanted = true; }
    else if (v) play(cur, stream.url);   // hay que reconectar con permiso (corta un segundo)
  }
  async function play(r, link) {   // link: uso interno (reconectar o probar un repuesto)
    if (!link) { tried = new Set(); queue = null; retries = 0; sono = false; }
    const my = ++playN;
    cur = r; userPaused = false; caida = false; started = false;
    const url = link || S.get('radioFix', {})[r.url] || r.url;
    stream = { url, hls:/\.m3u8(\?|$)/i.test(url) || (url === r.url && !!r.hls) };
    if (hls) { hls.destroy(); hls = null; }
    const isHls = stream.hls;
    // 📻 filtro AM: hace falta un audio "con permiso" (CORS). Si esta radio no lo da, uso uno común y suena normal.
    const wantAM = AM.on && AM.usable(stream, isHls);
    // 🌙 si hay apagado programado también paso el sonido por el audio "con permiso": así se apaga aunque el celu congele la página
    const wantGraph = (wantAM || (Reloj.sleepAt > Date.now())) && AM.usable(stream, isHls);
    if (audio._am && !AM.usable(stream, isHls)) swapAudio(false);
    else if (wantGraph && !audio._am && !isHls && audio.crossOrigin == null) swapAudio(true);
    if (wantGraph && !audio._am) { if (!isHls) audio.crossOrigin = 'anonymous'; await AM.attach(audio); if (my !== playN) return; }
    AM.apply(audio, wantAM);
    AM.sleepRamp(audio, Reloj.sleepAt);
    amWanted = wantGraph;
    audio.muted = false;
    if (isHls && !audio.canPlayType('application/vnd.apple.mpegurl')) {
      try {
        await loadScript('https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js'); if (my !== playN) return;   // versión fija (no se actualiza sola desde afuera)
        // más colchón para los datos móviles (si la señal tiembla, no se corta enseguida)
        hls = new Hls({ maxBufferLength:40, liveSyncDurationCount:4, liveMaxLatencyDurationCount:12, manifestLoadingMaxRetry:2, levelLoadingMaxRetry:6, fragLoadingMaxRetry:6 });
        hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) { if (!started) return void (my === playN && otroLink()); if (d.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(); else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError(); } });
        hls.loadSource(url); hls.attachMedia(audio);
      } catch { audio.src = url; }
    } else audio.src = url;
    const el = audio; el.play().catch(e => { if (e?.name === 'NotAllowedError' && el === audio && cur === r) toast(`<b>📻 ${esc(corto(r.name))}</b><small>El navegador no la dejó arrancar sola. Tocá ▶.</small>`, { cls:'info', ms:4000 }); });
    // ⏱ si en 15 s no salió ni un sonido, este link no anda: pruebo otro
    setTimeout(() => { if (my === playN && !started && !userPaused && !audio.paused) otroLink(); }, 15e3);
    bar(); render(); TV.refresh();
    try { InfoBar.forRadio(r); } catch {}
  }
  function stop() { userPaused = true; audio.pause(); audio.removeAttribute('src'); audio.load(); if (hls) { hls.destroy(); hls = null; } cur = null; playN++; caida = false; bar(); if ($('v-radios').dataset.built) render(); TV.refresh(); }

  function init() {
    audio = $('radioAudio');
    // 🔁 si una radio en vivo "termina" o se traba, se reconecta sola. Con datos móviles la señal va y viene:
    // reintenta con espera creciente (hasta 30 s) y sin rendirse mientras la estés escuchando; solo avisa después de 8 seguidos
    let lastOk = 0, recT = null;
    const reconnect = why => { if (!cur || userPaused || caida) return; if (Date.now() - lastOk > 60e3 && retries > 8) retries = 0; retries++;
      if (retries === 8) err();
      clearTimeout(recT); recT = setTimeout(() => { if (!cur || userPaused || caida) return; const r = cur; if (hls) { try { hls.destroy(); } catch {} hls = null; } audio.src = ''; play(r, stream.url); }, Math.min(30e3, 1200 * retries)); };
    retomar = reconnect;
    bindAudio = el => {
      el.addEventListener('play', () => AudioMgr.focus('radio'));
      ['pause', 'playing', 'waiting'].forEach(ev => el.addEventListener(ev, () => { if (cur) bar(); }));
      el.addEventListener('volumechange', () => {   // solo actualizo el texto (para no cortar el arrastre del volumen)
        if (el._am) AM.apply(el, AM.on && amWanted);   // la estática sigue al volumen
        try { Pocket.sync(); } catch {}
        const st = $('rbSt'); if (st && cur) st.innerHTML = estado();
      });
      el.addEventListener('playing', () => { if (el !== audio || !cur) return; lastOk = Date.now(); retries = 0; started = sono = true;
        if (stream.url !== cur.url) { const fix = S.get('radioFix', {}); if (fix[cur.url] !== stream.url) { fix[cur.url] = stream.url; S.set('radioFix', fix); toast(`📻 <b>${esc(corto(cur.name))}</b><small>Suena con otro link. Lo dejo guardado en este aparato.</small>`, { cls:'info', ms:4000 }); } }
        if (amWanted && cur && !hls && el.crossOrigin != null) AM.markCors(stream.url, true);
        // 🎧 que no arranque muda (pasaba con los auriculares: había que mover el volumen para que suene)
        if (audio.muted && !Player.slots.some(s => s && !s.audio && !s.mutedByApp)) audio.muted = false;
        if (audio.volume < .05) audio.volume = 1; });
      // si se pausó sola por falta de datos (o en la tele), la retomo; si fue por sacarte los auriculares, NO (no quiero que suene por el parlante)
      el.addEventListener('pause', () => { if (window.colchon) return; if (!userPaused && cur && (audio.readyState < 3 || Lite.tv)) setTimeout(() => { if (cur && audio.paused && !userPaused) audio.play().catch(() => reconnect('pause')); }, 1500); });
      el.addEventListener('ended', () => reconnect('ended'));
      el.addEventListener('stalled', () => setTimeout(() => { if (cur && started && audio.readyState < 3 && !audio.paused) reconnect('stalled'); }, 8000));
      el.addEventListener('error', () => {
        // la radio no dio permiso para el filtro AM: la marco y la vuelvo a poner sin filtro
        if (cur && audio.getAttribute('src') && el.crossOrigin != null && el === audio && amWanted && !hls) { AM.markCors(stream.url, false); swapAudio(false); if (AM.on) toast('<b>📻 Esta radio no deja usar el filtro AM</b><small>La pongo normal.</small>', { cls:'info', ms:4000 }); play(cur, stream.url); return; }
        if (el !== audio) return;
        if (cur && audio.getAttribute('src') && !hls) { if (retries < 2) reconnect('ended'); else otroLink(); } });
    };
    bindAudio(audio);
    // vigilante: si dice que suena pero el tiempo no avanza (se quedó sin datos), reconecto
    let lastT = 0, still = 0;
    setInterval(() => { if (!cur || userPaused || audio.paused || !started) { still = 0; return; }   // si todavía no arrancó, se ocupa el reloj de 15 s
      if (audio.currentTime === lastT) { if (++still >= 3) { still = 0; reconnect('trabada'); } } else { still = 0; lastT = audio.currentTime; } }, 5000);
    addEventListener('online', () => { if (cur && !userPaused) { if (caida) return play(cur); retries = 0; reconnect('online'); } });
    try { navigator.connection?.addEventListener('change', () => { if (cur && !userPaused && (audio.paused || audio.readyState < 3)) reconnect('red'); }); } catch {}
    AudioMgr.register('radio', { mute() { audio.muted = true; }, unmute() { audio.muted = false; },
      label:() => cur ? cur.name : '', live:() => !!cur && !audio.paused, radio:true,
      paused:() => audio.paused, toggle,
      muted:() => audio.muted, getVol:() => audio.volume, setVol:v => { audio.volume = v; if (v > 0 && audio.muted) AudioMgr.focus('radio'); } });
    onChange(() => { if ($('v-radios').dataset.built) render(); });
  }
  function skip(d) { if (!db.radios.length) return; const i = db.radios.findIndex(x => x.url === cur?.url); play(db.radios[(i + d + db.radios.length) % db.radios.length]); }
  // buscar una radio por nombre (para el Modo porteño y otros atajos)
  const trucha = s => /storage\.googleapis\.com|\/webchat\/|\.(mp3|wav|ogg|m4a)(\?|$)/i.test(s.url_resolved || s.url || '') && !(+s.bitrate > 0);
  async function find(q, country = 'Argentina') { const l = await rb(`stations/search?name=${encodeURIComponent(q)}&country=${encodeURIComponent(country)}&hidebroken=true&order=clickcount&reverse=true&limit=15`);
    const mine = (l || []).filter(s => !trucha(s) && s.lastcheckok !== 0).sort((a, b) => (+b.bitrate > 0) - (+a.bitrate > 0)).map(toRadio);
    return country === 'Argentina' ? dedupe([...mine, ...(await orbSearch(q, 'AR').catch(() => []))]) : mine; }
  // 🌙 lo llama el apagado automático al programarse o cancelarse
  function sleepChanged() {
    if (!cur || audio.paused) return;
    if (audio._am) return AM.sleepRamp(audio, Reloj.sleepAt);
    const isHls = stream.hls;
    if (Reloj.sleepAt && AM.usable(stream, isHls)) play(cur, stream.url);   // reconecta con permiso (corta un segundo)
  }
  return { init, mismaRadio, render, play, stop, skip, find, setAM, sleepChanged, get current() { return cur; }, get audio() { return audio; } };
})();
