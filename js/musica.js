/* =========================================================
   Música: tus playlists, álbumes y temas de YouTube Music.
   Suena con un reproductor de YouTube chiquito en la barra de abajo.
   Si tenés la sesión de YouTube (Premium) iniciada en ese navegador, YouTube la reconoce.
   ========================================================= */
const Musica = (() => {
  let p = null, cur = null, track = null, ready = false, errs = 0, shuffle = S.get('musShuffle', false), poll = null, hidden = S.get('musHideVid', false), repeat = S.get('musRepeat', 'off'), seeking = false;
  const mmss = t => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const REP = { off:['🔁', 'Repetir: no'], all:['🔁', 'Repetir: toda la lista'], one:['🔂', 'Repetir: este tema'] };

  /* ---------- Leer links de YouTube Music / YouTube ---------- */
  function parse(raw) {
    let s = raw.trim(); if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    let u; try { u = new URL(s); } catch { return null; }
    const h = u.hostname.replace(/^(www|m)\./, '');
    if (!/(^|\.)youtube\.com$|^youtu\.be$/.test(h)) return null;
    const list = u.searchParams.get('list'), v = u.searchParams.get('v') || (h === 'youtu.be' ? u.pathname.slice(1) : null);
    if (list && !/^(RD|LM$|LL$)/.test(list)) return { kind:'playlist', ref:list, first:v || null };
    if (v) return { kind:'video', ref:v };
    if (u.pathname.startsWith('/browse/')) return { kind:'browse', ref:u.pathname.split('/')[2] };
    return null;
  }
  async function info(it) {
    // nombre y tapa: con la clave de YouTube (si está cargada)
    if (!db.key) return;
    try {
      if (it.kind === 'playlist') {
        const j = await Canales.yt('playlists', { part:'snippet,contentDetails', id:it.ref });
        const x = j.items?.[0]; if (!x) return;
        it.name = it.name || x.snippet.title.replace(/^Album - /, ''); it.by = x.snippet.channelTitle.replace(/ - Topic$/, ''); it.count = x.contentDetails.itemCount;
        it.thumb = (x.snippet.thumbnails.high || x.snippet.thumbnails.medium || x.snippet.thumbnails.default).url;
      } else {
        const j = await Canales.yt('videos', { part:'snippet', id:it.ref });
        const x = j.items?.[0]; if (!x) return;
        it.name = it.name || x.snippet.title; it.by = x.snippet.channelTitle.replace(/ - Topic$/, '');
        it.thumb = (x.snippet.thumbnails.high || x.snippet.thumbnails.medium).url;
      }
    } catch {}
  }

  /* ---------- 💿 Álbum del día (lo elige GitHub: género al azar + álbum de Wikidata + temas oficiales de YouTube) ---------- */
  let album = S.get('albumDia', null), albAt = 0;
  async function loadAlbum() {
    if (Date.now() - albAt < 3600e3) return; albAt = Date.now();
    try { const j = await (await fetch(REPO.data + 'album.json?t=' + Math.floor(Date.now() / 3600e3))).json(); if (j?.ids?.length && j.date !== album?.date) { album = j; S.set('albumDia', j); if (Nav.current === 'musica') render(); } } catch {}
  }
  const albumItem = a => ({ id:'alb-' + a.date, kind:'list', ref:'alb-' + a.date, ids:a.ids, name:a.album, by:a.artist, count:a.ids.length, thumb:a.thumb });
  function albumCard() {
    if (!album) return '';
    const it = albumItem(album), on = cur && cur.id === it.id, saved = db.music.items.some(i => i.ref === it.ref);
    return `<div class="albdia">
      <div class="albcov" style="background-image:url('${esc(album.thumb)}')" data-alb="play" tabindex="0"><span class="muplay">${on && p && st() === 1 ? '❚❚' : '▶'}</span></div>
      <div class="albtx"><span class="albtag">💿 Álbum del día · ${esc(album.genre)}</span>
        <b>${esc(album.album)}</b><span>${esc(album.artist)}${album.year ? ' · ' + esc(album.year) : ''} · ${album.ids.length} temas</span>
        <div class="btns"><button class="pri" data-alb="play">${on ? '🎵 Sonando' : '▶ Escuchar'}</button>
          <button data-alb="ytm" title="Buscar el álbum completo en YouTube Music">↗ Completo en YouTube Music</button>
          ${album.wiki ? `<a class="lnk" href="${esc(album.wiki)}" target="_blank" rel="noopener">📖 Wikipedia</a>` : ''}
          <button data-alb="save" ${saved ? 'disabled' : ''}>${saved ? '✓ Guardado' : '＋ Guardar'}</button></div>
        <small class="mut">Mañana, otro género. Suenan los temas oficiales que encontré del álbum (pueden no estar todos ni en orden).</small></div></div>`;
  }
  function albumClicks(v) {
    v.querySelectorAll('[data-alb]').forEach(b => b.onclick = () => {
      const it = albumItem(album), a = b.dataset.alb;
      if (a === 'play') { if (cur && cur.id === it.id && p) toggle(); else play(it); }
      if (a === 'ytm') window.open(`https://music.youtube.com/search?q=${encodeURIComponent(album.artist + ' ' + album.album)}`, '_blank');
      if (a === 'save' && !db.music.items.some(i => i.ref === it.ref)) { db.music.items.unshift({ ...it, id:uid() }); save(); render(); toast('💿 Guardado en tu música', { ms:2000 }); }
    });
  }

  /* ---------- Pantalla ---------- */
  /* ---------- 🔎 Buscar en YouTube Music (temas y álbumes/playlists) con tu clave de YouTube ---------- */
  let ms = { q:'', tipo:'tema', items:[], loading:false, err:'' };
  const dec = x => { const t = document.createElement('textarea'); t.innerHTML = x || ''; return t.value; };
  async function buscar() {
    const q = ms.q.trim(); if (!q) return render();
    if (!db.key) { ms.err = 'Para buscar hace falta tu clave de YouTube (Ajustes → Contenido → YouTube y cuota).'; return render(); }
    const ck = ms.tipo + '|' + q.toLowerCase(), C = S.get('muSearch', {});
    if (C[ck] && Date.now() - C[ck].at < 6 * 3600e3) { ms.items = C[ck].items; ms.err = ''; return render(); }
    ms.loading = true; ms.err = ''; render();
    try {
      const j = await Canales.yt('search', ms.tipo === 'tema'
        ? { part:'snippet', type:'video', videoCategoryId:'10', q, maxResults:20, regionCode:'AR' }
        : { part:'snippet', type:'playlist', q:q + ' álbum', maxResults:20, regionCode:'AR' });
      ms.items = (j.items || []).map(r => ({ id:r.id.videoId || r.id.playlistId, kind:r.id.videoId ? 'video' : 'playlist', t:dec(r.snippet.title), by:dec(r.snippet.channelTitle).replace(/ - Topic$/, ''), thumb:r.snippet.thumbnails?.medium?.url || r.snippet.thumbnails?.default?.url || '' })).filter(x => x.id);
      C[ck] = { at:Date.now(), items:ms.items }; const ks = Object.keys(C).sort((a, b) => C[b].at - C[a].at).slice(0, 15); S.set('muSearch', Object.fromEntries(ks.map(k => [k, C[k]])));
    } catch (e) { ms.err = niceErr(e.message || 'No se pudo buscar'); }
    ms.loading = false; render();
  }
  const asItem = x => ({ id:'s-' + x.id, kind:x.kind, ref:x.id, name:x.t, by:x.by, thumb:x.thumb });
  function searchHtml() {
    const temas = ms.items.filter(x => x.kind === 'video');
    return `<div class="box musearch"><form id="muSForm" class="rsearch" style="margin:0"><input id="muQ" type="search" placeholder="🔎 Buscar en YouTube Music: un tema, un artista, un disco…" value="${esc(ms.q)}" enterkeyhint="search"><button class="pri">Buscar</button></form>
      <div class="chips" style="margin-top:8px"><button class="chip ${ms.tipo === 'tema' ? 'on' : ''}" data-mst="tema">🎵 Temas</button><button class="chip ${ms.tipo === 'album' ? 'on' : ''}" data-mst="album">💿 Álbumes y playlists</button>${ms.q ? '<button class="chip" data-msx>✕ Limpiar</button>' : ''}</div>
      ${ms.err ? `<p class="msg err">${esc(ms.err)}</p>` : ms.loading ? '<p class="mut">Buscando…</p>' : ''}
      ${ms.items.length ? `${temas.length > 1 ? '<div class="btns" style="margin-top:8px"><button data-msall>▶ Escuchar todos estos temas</button></div>' : ''}
        <div class="musres">${ms.items.map((x, i) => `<div class="musr"><div class="mucover sm" style="background-image:url('${esc(x.thumb)}')"></div><div class="musrt"><b>${esc(x.t)}</b><small>${x.kind === 'video' ? '🎵 Tema' : '💿 Álbum o playlist'} · ${esc(x.by)}</small></div>
          <button class="pri" data-msp="${i}" title="Escuchar">▶</button><button data-msa="${i}" title="Guardar en mi música" ${db.music.items.some(it => it.ref === x.id) ? 'disabled' : ''}>${db.music.items.some(it => it.ref === x.id) ? '✓' : '➕'}</button></div>`).join('')}</div>`
        : ms.q && !ms.loading && !ms.err ? '<p class="mut">No encontré nada con eso.</p>' : ''}
      <p class="mut" style="font-size:12px;margin:8px 0 0">Cada búsqueda nueva gasta 100 de tu cuota de YouTube; las repetidas se guardan 6 horas. Suena con tu sesión de YouTube (Premium sin anuncios si la tenés iniciada).</p></div>`;
  }
  function bindSearch(v) {
    $('muSForm').onsubmit = e => { e.preventDefault(); ms.q = $('muQ').value.trim(); ms.items = []; $('muQ').blur(); buscar(); };
    v.querySelectorAll('[data-mst]').forEach(b => b.onclick = () => { ms.tipo = b.dataset.mst; ms.items = []; ms.q ? buscar() : render(); });
    v.querySelector('[data-msx]')?.addEventListener('click', () => { ms = { q:'', tipo:ms.tipo, items:[], loading:false, err:'' }; render(); });
    v.querySelectorAll('[data-msp]').forEach(b => b.onclick = () => play(asItem(ms.items[+b.dataset.msp])));
    v.querySelectorAll('[data-msa]').forEach(b => b.onclick = () => { const x = ms.items[+b.dataset.msa]; db.music.items.unshift({ ...asItem(x), id:uid() }); save(); toast(`<b>➕ Guardado en tu música</b><small>${esc(x.t)}</small>`, { ms:2500 }); render(); });
    v.querySelector('[data-msall]')?.addEventListener('click', () => { const T = ms.items.filter(x => x.kind === 'video'); play({ id:'s-all-' + Date.now(), kind:'list', ids:T.map(x => x.id), name:'Búsqueda: ' + ms.q, thumb:T[0]?.thumb || '' }); });
  }
  function find(q) { ms.q = q; ms.items = []; Nav.go('musica'); buscar(); }

  function render() {
    const v = $('v-musica');
    loadAlbum();
    v.innerHTML = albumCard() + ExitosAr.html() + searchHtml() + `
      <div class="box">
        <form id="muForm" class="rsearch" style="margin:0">
          <input id="muUrl" placeholder="Pegá un link de YouTube Music: playlist, álbum o tema">
          <input id="muName" placeholder="Nombre (opcional)" style="max-width:220px">
          <button class="pri">Agregar</button>
        </form>
        <p class="mut" style="font-size:12px;margin-top:8px">En YouTube Music tocá <b>⋮ → Compartir → Copiar</b> sobre una playlist, un álbum o un tema y pegalo acá. Las listas “Me gusta” y las mixes automáticas no se pueden reproducir desde afuera de YouTube.</p>
        <div class="msg" id="muMsg"></div>
      </div>
      ${db.music.items.length ? `<div class="mugrid">${db.music.items.map(it => `
        <div class="mucard ${cur && cur.id === it.id ? 'playing' : ''}" tabindex="0" data-mu="${it.id}">
          <div class="mucover" style="${it.thumb ? `background-image:url('${esc(it.thumb)}')` : ''}">${it.thumb ? '' : '🎵'}<span class="muplay">${cur && cur.id === it.id && p && st() === 1 ? '❚❚' : '▶'}</span></div>
          <b>${esc(it.name || it.ref)}</b><span>${esc([it.kind === 'playlist' || it.kind === 'list' ? (it.count ? it.count + ' temas' : 'Playlist') : 'Tema', it.by].filter(Boolean).join(' · '))}</span>
          <button class="mudel" data-del="${it.id}" title="Quitar">✕</button>
        </div>`).join('')}</div>`
        : '<div class="empty">Todavía no agregaste música. Pegá arriba el link de una playlist o un álbum de YouTube Music.</div>'}`;
    $('muForm').onsubmit = async e => {
      e.preventDefault();
      const m = $('muMsg'), x = parse($('muUrl').value);
      if (!x) { m.className = 'msg err'; m.textContent = 'No reconocí ese link. Usá el de "Compartir" de una playlist, álbum o tema.'; return; }
      if (x.kind === 'browse') { m.className = 'msg err'; m.textContent = 'Ese es el link de la página del álbum. Abrí el álbum, tocá ⋮ → Compartir y pegá ese link (empieza con music.youtube.com/playlist?list=…).'; return; }
      if (db.music.items.some(i => i.ref === x.ref)) { m.className = 'msg'; m.textContent = 'Ya lo tenías.'; return; }
      const it = { id:uid(), ...x, name:$('muName').value.trim() };
      m.className = 'msg'; m.textContent = 'Agregando…';
      await info(it);
      db.music.items.unshift(it); save(); render();
    };
    albumClicks(v); bindSearch(v); ExitosAr.bind(v);
    v.querySelectorAll('[data-del]').forEach(b => b.onclick = ev => { ev.stopPropagation(); db.music.items = db.music.items.filter(i => i.id !== b.dataset.del); save(); render(); });
    v.querySelectorAll('[data-mu]').forEach(c => c.onclick = () => { const it = db.music.items.find(i => i.id === c.dataset.mu); if (cur && cur.id === it.id && p) toggle(); else play(it); });
  }

  /* ---------- Reproductor ---------- */
  const st = () => { try { return p.getPlayerState(); } catch { return -1; } };
  function toggle() { if (!p) return; st() === 1 ? p.pauseVideo() : p.playVideo(); }
  /* 🇦🇷 Cola que busca cada tema recién cuando le toca (Éxitos argentinos): it.q = { n, at, ids(i), bad(i, id), onAt(i) } */
  let qTok = 0;
  async function qGo(i, d = 1, left = 12) {
    const it = cur, tok = ++qTok; if (!it?.q || !p) return;
    i = (i + it.q.n) % it.q.n;
    let id = null; try { id = (await it.q.ids(i))[0]; } catch (e) { if (cur === it && tok === qTok) note(niceErr(e.message || 'No se pudo buscar el tema')); return; }
    if (cur !== it || tok !== qTok || !p) return;
    if (!id) return left > 0 ? qGo(i + d, d, left - 1) : note('No encontré los temas que siguen.');
    it.q.at = i; it.ref = id; it.q.onAt(i); note(''); try { p.loadVideoById(id); } catch {}
  }
  const qNext = d => qGo(shuffle && cur.q.n > 1 ? (cur.q.at + 1 + Math.floor(Math.random() * (cur.q.n - 1))) % cur.q.n : cur.q.at + d, d);
  const skip = d => { try { if (cur?.q) qNext(d); else d > 0 ? p.nextVideo() : p.previousVideo(); } catch {} };
  function setShuffle(v) {
    shuffle = v; S.set('musShuffle', v); $('muShuf')?.classList.toggle('on', v);
    try { if (!cur?.q) { if (v) applyShuffle(false); else p.setShuffle(false); } } catch {}
    toast(v ? '🔀 Aleatorio activado' : '➡️ En orden', { ms:2000 });
  }
  async function play(it) {
    qTok++; if (it.q) shuffle = false;   // los éxitos arrancan siempre en orden de año (🔀 de la barra los mezcla)
    cur = it; track = null; lastErr = null; note('');
    document.body.classList.add('hasmusic');
    bar();
    try { await loadScript('https://www.youtube.com/iframe_api'); }
    catch { toast('<b>No se pudo cargar el reproductor de YouTube</b><small>Revisá la conexión o el bloqueador de anuncios.</small>', { cls:'info' }); return; }
    // espero a que YouTube esté listo (con tope: si no llega, aviso en vez de quedarme mudo)
    const okApi = await Promise.race([new Promise(r => { if (window.YT && YT.Player) return r(true); const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev && prev(); r(true); }; const t = setInterval(() => { if (window.YT && YT.Player) { clearInterval(t); r(true); } }, 300); }), new Promise(r => setTimeout(() => r(false), 12000))]);
    if (!okApi || cur !== it) { if (!okApi) { note('YouTube no respondió. Revisá la conexión o un bloqueador de anuncios.'); } return; }
    if (it.q) {   // busco el primero que se pueda escuchar
      let k = 0, id = null; try { for (; k < 12 && !id; k++) id = (await it.q.ids((it.q.at + k) % it.q.n))[0]; } catch (e) { if (cur === it) { note(niceErr(e.message || 'No se pudo buscar el tema')); toast(`<b>No pude buscar el tema</b><small>${esc(niceErr(e.message || ''))}</small>`, { cls:'info', ms:6000 }); } return; }
      if (cur !== it) return; if (!id) return note('No encontré estos temas en YouTube.');
      it.q.at = (it.q.at + k - 1) % it.q.n; it.ref = id; it.q.onAt(it.q.at);
    }
    if (p) { try { p.destroy(); } catch {} p = null; }
    $('muVid').innerHTML = '<div id="muYT"></div>';
    const vars = { autoplay:1, playsinline:1, rel:0, origin:location.origin, ...(S.get('ytClean', true) ? { controls:0, iv_load_policy:3, disablekb:1, fs:0 } : {}) };
    // Las playlists por ID no le arrancan a YouTube desde afuera en algunos aparatos: si hay clave de YouTube,
    // leo los temas y las paso tema por tema (igual que el álbum del día, que sí anda).
    let ids = it.kind === 'list' ? it.ids : null;
    if (it.kind === 'playlist' && db.key) {
      ids = await playlistIds(it);
      if (cur !== it) return;
      if (ids && shuffle) ids = ids.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    }
    if (ids?.length) vars.playlist = ids.slice(1, 150).join(',');   // armada tema por tema
    else if (it.kind === 'playlist') { vars.listType = 'playlist'; vars.list = it.ref; }
    p = new YT.Player('muYT', { width:'100%', height:'100%', videoId:it.kind === 'video' || it.q ? it.ref : ids?.length ? ids[0] : (it.first || undefined), playerVars:vars,
      events:{
        onReady:() => { ready = true; errs = 0; p.playVideo(); if (shuffle && it.kind === 'playlist' && !ids?.length) applyShuffle(true); kick(it); },
        onStateChange:e => { if (e.data === 1) { AudioMgr.focus('music'); errs = 0; note(''); }
          if (it.q && cur === it) {
            if (e.data === 1) it.q.pre?.(it.q.at + 1);   // dejo listo el que sigue (con la pantalla apagada pasa sin esperar)
            if (e.data === 0) { if (repeat === 'one') { p.seekTo(0, true); p.playVideo(); } else if (shuffle || repeat === 'all' || it.q.at < it.q.n - 1) qNext(1); }
          } else if (e.data === 0 && repeat !== 'off') {   // 🔁 repetir: el mismo tema, o volver al principio de la lista
            try { const pl = p.getPlaylist?.(), i = p.getPlaylistIndex?.();
              if (repeat === 'one') { p.seekTo(0, true); p.playVideo(); }
              else if (!pl || !pl.length || i >= pl.length - 1) { if (pl && pl.length) p.playVideoAt(0); else { p.seekTo(0, true); p.playVideo(); } } } catch {} }
          upd(); },
        onError:e => {
          if (it.q) { if (cur !== it) return; errs++; it.q.bad(it.q.at, it.ref); if (errs < 12) qGo(it.q.at); else note(ERR[e.data] || 'YouTube dio el error ' + e.data); return; }   // ese video no va: otra versión del tema, o el que sigue
          lastErr = e.data; note(ERR[e.data] || 'YouTube dio el error ' + e.data);
          if (e.data === 101 || e.data === 150 || e.data === 100 || e.data === 153) {
            errs++;
            if (errs >= 3 || (it.kind !== 'playlist' && it.kind !== 'list')) {
              toast(`<b>${it.kind === 'playlist' ? 'Varios temas seguidos' : 'Este tema'} no se pueden escuchar fuera de YouTube</b><small>Los sellos bloquean algunos temas. Tocá acá para abrirlo en YouTube Music.</small>`, { cls:'info', ms:12000, onclick:() => window.open(ytmUrl(), '_blank') });
              if (errs >= 6 || (it.kind !== 'playlist' && it.kind !== 'list')) return;
            }
            try { p.nextVideo(); } catch {}
          }
        } } });
    clearInterval(poll); poll = setInterval(upd, Device.mode === 'tv' ? 2000 : 1000);   // en el Fire Stick, más tranqui
    if (Nav.current === 'musica') render();
  }
  /* Temas de una playlist (con tu clave de YouTube; 1 unidad cada 50 temas). Guardados un rato para no gastar. */
  const plCache = {};
  async function playlistIds(it) {
    const c = plCache[it.ref]; if (c && Date.now() - c.at < 30 * 60e3) return c.ids;
    const ids = []; let page = '';
    try {
      do {
        const j = await Canales.yt('playlistItems', { part:'contentDetails,status', playlistId:it.ref, maxResults:50, ...(page ? { pageToken:page } : {}) });
        (j.items || []).forEach(x => { if (x.status?.privacyStatus !== 'private' && x.contentDetails?.videoId) ids.push(x.contentDetails.videoId); });
        page = j.nextPageToken || '';
      } while (page && ids.length < 200);
    } catch (e) {
      note(/cannot be found|not.?found|404|private|forbidden/i.test(e.message || '') ? 'Esa playlist es privada: en YouTube Music ponela como "No listada" y va a sonar.' : e.message);
      return null;
    }
    if (it.kind === 'playlist' && ids.length && it.count !== ids.length) { it.count = ids.length; save(); }
    plCache[it.ref] = { ids, at:Date.now() }; return ids;
  }
  /* Si a los pocos segundos no suena: el navegador frenó el arranque automático. Pruebo arrancar en silencio
     (eso siempre se permite) y subir el volumen; si tampoco, te pido que toques ▶ y te digo qué pasa. */
  let lastErr = null;
  const ERR = { 2:'El link de la lista no es válido.', 5:'El reproductor de YouTube falló en este aparato.', 100:'Ese tema o lista ya no existe (o es privado).',
    101:'El sello no deja escuchar este tema fuera de YouTube.', 150:'El sello no deja escuchar este tema fuera de YouTube.', 153:'YouTube no reconoció desde dónde se pide (falta el origen).' };
  function note(t) { const n = $('muNote'); if (n) { n.textContent = t; n.hidden = !t; } }
  function kick(it) {
    setTimeout(() => {
      if (cur !== it || !p || st() === 1 || st() === 3) return;
      try { p.mute(); p.playVideo(); } catch {}
      setTimeout(() => {
        if (cur !== it || !p) return;
        if (st() === 1) { try { p.unMute(); } catch {} AudioMgr.focus('music'); return; }
        note(lastErr ? ERR[lastErr] || 'YouTube dio el error ' + lastErr : 'No arrancó solo: tocá ▶ para que suene.');
      }, 1800);
    }, 3500);
  }
  // el aleatorio necesita que YouTube ya haya cargado la lista: espero a que esté y arranco en un tema al azar
  function applyShuffle(start) {
    let n = 0;
    const t = setInterval(() => {
      let pl = null; try { pl = p && p.getPlaylist(); } catch {}
      if (pl && pl.length) { clearInterval(t); try { p.setShuffle(true); if (start) p.playVideoAt(Math.floor(Math.random() * pl.length)); } catch {} }
      else if (++n > 40) clearInterval(t);
    }, 250);
  }
  const ytmUrl = () => cur?.kind === 'list' && !track?.vid ? `https://music.youtube.com/search?q=${encodeURIComponent(cur.by + ' ' + cur.name)}` : track?.vid ? `https://music.youtube.com/watch?v=${track.vid}${cur?.kind === 'playlist' ? '&list=' + cur.ref : ''}` : cur?.kind === 'playlist' ? `https://music.youtube.com/playlist?list=${cur.ref}` : `https://music.youtube.com/watch?v=${cur?.ref}`;
  function upd() {
    if (!p || !p.getVideoData) return;
    try { const d = p.getVideoData(); if (d && d.title) track = { title:d.title, by:(d.author || '').replace(/ - Topic$/, ''), vid:d.video_id }; } catch {}
    const t = $('muT'); if (!t) return;
    t.innerHTML = `<b>${esc(track?.title || cur?.name || '')}</b><span>${esc(track?.by || cur?.by || '')}${cur && cur.kind === 'playlist' ? ' · ' + esc(cur.name || '') : cur?.q ? ' · ' + esc(cur.q.tag()) : ''}</span>`;
    $('muPlay').textContent = st() === 1 ? '❚❚' : '▶';
    if (track && track.vid && $('muLike').dataset.v !== track.vid) { $('muLike').dataset.v = track.vid; $('muLike').innerHTML = Likes.btn(track.vid, track.title); Likes.status(track.vid); }
    $('muSnd').textContent = p.isMuted && p.isMuted() ? '🔇' : '🔊';
    try { const D = p.getDuration?.() || 0, t = p.getCurrentTime?.() || 0; $('muDur').textContent = D ? mmss(D) : '--:--';
      if (!seeking) { $('muCur').textContent = mmss(t); $('muPos').value = D ? Math.round(t / D * 1000) : 0; } $('muPos').disabled = !D; } catch {}
    // las tarjetas de la sección muestran lo que suena de verdad
    document.querySelectorAll('#v-musica [data-mu]').forEach(c => { const on = cur && c.dataset.mu === cur.id; c.classList.toggle('playing', !!on); const pb = c.querySelector('.muplay'); if (pb) pb.textContent = on && st() === 1 ? '❚❚' : '▶'; });
  }
  function bar() {
    const b = $('musicbar');
    if (!cur) { b.classList.remove('show'); document.body.classList.remove('hasmusic'); return; }
    if (!b.dataset.built) {
      b.dataset.built = 1;
      b.innerHTML = `<div class="muvid" id="muVid"></div>
        <div class="tx" id="muT"></div><span class="munote" id="muNote" hidden></span>
        <button id="muPrev" title="Anterior">⏮</button><button id="muPlay">▶</button><button id="muNext" title="Siguiente">⏭</button>
        <button id="muShuf" title="Aleatorio">🔀</button><button id="muRep" title="Repetir">🔁</button><button id="muSnd" title="Escuchar esto">🔊</button>
        <input type="range" id="muVol" min="0" max="100" step="5" value="100">
        <button id="muHide" title="Mostrar u ocultar el video">🎬</button>
        <span id="muLike"></span><button id="muYtm" title="Abrir en YouTube Music">↗</button><button id="muStar" title="Guardar este momento">⭐</button><button id="muTv" title="Pantalla TV">📺</button><button id="muX" title="Cerrar">✕</button>
        <div class="museek"><span id="muCur">0:00</span><input type="range" id="muPos" min="0" max="1000" step="1" value="0" aria-label="Minuto del tema"><span id="muDur">--:--</span></div>`;
      const pos = $('muPos'), want = () => { try { return pos.value / 1000 * (p.getDuration() || 0); } catch { return 0; } };
      pos.oninput = () => { seeking = true; $('muCur').textContent = mmss(want()); };
      pos.onchange = () => { try { p.seekTo(want(), true); if (p.getPlayerState() !== 1) p.playVideo(); } catch {} seeking = false; };
      const paintRep = () => { const [ic, t] = REP[repeat]; $('muRep').textContent = ic; $('muRep').title = t; $('muRep').classList.toggle('on', repeat !== 'off'); };
      $('muRep').onclick = () => { repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off'; S.set('musRepeat', repeat); paintRep(); try { p.setLoop?.(repeat === 'all'); } catch {} toast(REP[repeat][1], { ms:1800 }); };
      paintRep();
      $('muPrev').onclick = () => skip(-1);
      $('muNext').onclick = () => skip(1);
      $('muPlay').onclick = toggle;
      $('muShuf').onclick = () => setShuffle(!shuffle);
      $('muYtm').onclick = () => window.open(ytmUrl(), '_blank');
      $('muSnd').onclick = () => AudioMgr.focus('music');
      $('muVol').oninput = e => { try { p.setVolume(+e.target.value); if (p.isMuted()) AudioMgr.focus('music'); } catch {} };
      $('muHide').onclick = () => { hidden = !hidden; S.set('musHideVid', hidden); b.classList.toggle('novid', hidden); document.body.classList.toggle('musnovid', hidden); };
      $('muTv').onclick = () => TV.open();
      $('muStar').onclick = () => Momentos.capture('music');
      $('muX').onclick = stop;
    }
    $('muShuf').classList.toggle('on', shuffle);
    b.classList.toggle('novid', hidden); document.body.classList.toggle('musnovid', hidden);
    b.classList.add('show');
    upd();
  }
  function stop() {
    try { p && p.destroy(); } catch {}
    qTok++; p = null; cur = null; track = null; clearInterval(poll);
    $('muVid').innerHTML = ''; bar();
    if (Nav.current === 'musica') render();
    TV.refresh();
  }

  function init() {
    AudioMgr.register('music', {
      mute() { try { p && p.mute(); } catch {} }, unmute() { try { p && p.unMute(); } catch {} },
      label:() => cur ? (track?.title || cur.name || 'Música') : '', music:true, live:() => false,
      paused:() => st() !== 1, toggle,
      // ⏪ ⏩ y la barrita para ir a cualquier minuto del tema
      seek:d => { try { const t = p.getCurrentTime(), D = p.getDuration(); p.seekTo(Math.max(0, D ? Math.min(t + d, D - 1) : t + d), true); if (st() !== 1) p.playVideo(); } catch {} },
      pos:() => { try { return { t:p.getCurrentTime() || 0, d:p.getDuration() || 0 }; } catch { return { t:0, d:0 }; } },
      seekTo:x => { try { p.seekTo(Math.max(0, x), true); if (st() !== 1) p.playVideo(); } catch {} },
      muted:() => { try { return p.isMuted(); } catch { return false; } },
      getVol:() => { try { return p.getVolume() / 100; } catch { return 1; } },
      setVol:v => { try { p.setVolume(Math.round(v * 100)); if (v > 0 && p.isMuted()) AudioMgr.focus('music'); } catch {} }
    });
    onChange(() => { if (Nav.current === 'musica') render(); });
  }
  return { find, stop, skip, setShuffle, get shuffle() { return shuffle; }, toggle, album:() => { loadAlbum(); return album; }, playAlbum:() => album && play(albumItem(album)), time:() => { try { return p.getCurrentTime(); } catch { return 0; } }, init, render, play, get current() { return cur; }, get track() { return track; }, get playing() { return st() === 1; } };
})();
