/* =========================================================
   📡 NotiYa (Ver → NotiYa): cuatro noticieros en vivo de YouTube a la vez, en mosaico.
   Arranca con Crónica, C5N, A24 y TN; en cada cuadro se cambia por LN+ o Canal 26 (si ya está en otro cuadro, se intercambian).
   Arrancan todos en silencio (así el celu los deja empezar solos) y suena uno por vez: el del 🔊.
   Al salir de la sección se apagan los cuatro. Los canales elegidos quedan guardados en cada aparato.
   Los mismos canales están en scripts/notiya.mjs, para que el robot les busque el vivo aunque no los tengas en Canales.
   ========================================================= */
const NotiYa = (() => {
  // nombre, canal de YouTube y el último vivo conocido (por si no responde la lista del robot)
  const C = {
    cronica:['Crónica', 'UCT7KFGv6s2a-rh2Jq8ZdM1g', 'hw4uHyct4vg'], c5n:['C5N', 'UCFgk2Q2mVO1BklRQhSv6p0w', 'rZtTUCxpPuI'],
    a24:['A24', 'UCR9120YBAqMfntqgRTKmkjQ', 'ArKbAx1K-2U'], tn:['TN', 'UCj6PcyLvpnIRT_2W_mwa9Aw', 'cb12KmMMDJA'],
    lnmas:['LN+', 'UCba3hpU7EFBSk817y9qZkiA', 'FEWZjXJ7M0c'], c26:['Canal 26', 'UCrpMfcQNog595v5gAS-oUsQ', 'l1URu_n4qb4'] };
  const DEF = ['cronica', 'c5n', 'a24', 'tn'];
  const elegidos = () => { const v = S.get('notiya', null); return Array.isArray(v) && v.length === 4 && new Set(v).size === 4 && v.every(k => C[k]) ? v : [...DEF]; };
  let box = null, T = [], suena = -1, seq = 0, robot = null, robotAt = 0, full = false, fsNat = false;

  const api = () => loadScript('https://www.youtube.com/iframe_api').then(() => new Promise(r => {
    if (window.YT && YT.Player) return r();
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev && prev(); r(); }; }));
  async function vivos(ya) {
    if (robot && Date.now() - robotAt < (ya ? 60e3 : 10 * 60e3)) return;
    try { robot = await (await fetch(REPO.data + 'ytlive.json?t=' + Math.floor(Date.now() / 60e3), { signal:AbortSignal.timeout(6000) })).json(); robotAt = Date.now(); } catch {}
  }
  // de dónde sacar el vivo, en orden: tu lista de canales, el robot, el último conocido y "el vivo del canal" de YouTube
  function fuentes(k) {
    const [, id, vid] = C[k], c = db.chans.find(x => x.ref?.channelId === id), s = c && Canales.status[c.uid], n = robot?.ch?.[id]?.now;
    return [...new Set([s?.st === 'live' && s.vid, n?.st === 'live' && n.vid, vid].filter(Boolean)), null];
  }
  const vol = () => Math.round(S.get('vol', 1) * 100) || 100;

  /* ---------- un cuadro ---------- */
  function poner(i, otra) {
    const t = T[i], my = ++seq, k = elegidos()[i], lista = fuentes(k); clearTimeout(t.re);
    if (!otra) { t.n = 0; t.usadas = new Set(); }
    while (t.n < lista.length && t.usadas.has(lista[t.n])) t.n++;
    t.my = my; t.p = null; t.base = null; t.salto = 0; t.viejo = 0; t.st = -1; t.at = Date.now(); t.k = k;
    const vw = t.el.querySelector('.nyv');
    if (t.n >= lista.length) {   // no anduvo ninguna: aviso y pruebo de nuevo en 2 minutos
      t.st = 'no'; if (suena === i) callar();
      vw.innerHTML = `<div class="nyno"><b>${esc(C[k][0])} no está disponible ahora</b><div class="btns"><button data-ny="re">Reintentar</button><a class="sm lnk" href="https://www.youtube.com/channel/${C[k][1]}/live" target="_blank" rel="noopener">Abrir en YouTube ↗</a></div></div>`;
      t.re = setTimeout(() => { if (box && t.my === my) vivos(true).then(() => { if (box && t.my === my) poner(i); }); }, 120e3); return;
    }
    const v = lista[t.n]; t.usadas.add(v);
    const f = document.createElement('iframe'); f.title = C[k][0] + ' en vivo'; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    f.src = `https://www.youtube.com/embed/${v ? v + '?' : 'live_stream?channel=' + C[k][1] + '&'}autoplay=1&mute=1&playsinline=1&enablejsapi=1&controls=0&rel=0&iv_load_policy=3&disablekb=1&fs=0&origin=${encodeURIComponent(location.origin)}`;
    vw.replaceChildren(f);
    const sigue = () => { if (box && t.my === my) poner(i, true); };
    api().then(() => {
      if (!box || t.my !== my) return;
      const p = new YT.Player(f, { events:{
        onReady:() => { if (t.my !== my) return; t.p = p; try { p.setVolume(vol()); suena === i ? p.unMute() : p.mute(); p.playVideo(); } catch {} },
        onStateChange:e => { if (t.my !== my) return; t.st = e.data; t.at = Date.now(); if (e.data === 2 && !document.hidden) setTimeout(() => { if (t.my === my && t.st === 2) alVivo(t); }, 1500); if (e.data === 0) vivos(true).then(sigue); },   // se cortó el vivo: busco el nuevo
        onError:sigue } });
    }).catch(() => {});
  }
  // si uno se queda 40 s sin arrancar o cargando, paso a la fuente siguiente
  const mira = () => { if (box && !document.hidden) T.forEach((t, i) => { if ((t.st === -1 || t.st === 3) && Date.now() - t.at > 40e3) poner(i, true); }); };
  mira.keep = true; setInterval(mira, 10e3);

  /* ---------- siempre en vivo ----------
     Con cada corte de internet, anuncio o pausa, YouTube sigue desde donde quedó y el vivo se va atrasando.
     Comparo el reloj con el minuto del video: si se atrasó más de 10 segundos, salta solo al vivo. */
  function alVivo(t) { try { t.salto = Date.now(); t.base = null; t.p.seekTo(t.p.getDuration() + 60, true); t.p.playVideo(); } catch {} }
  const enRobot = v => Object.values(C).some(([, id]) => { const r = robot?.ch?.[id]; return r?.now?.vid === v || r?.lives?.includes(v); });
  const control = () => { if (!box || document.hidden) return; T.forEach((t, i) => {
    if (t.st !== 1 || !t.p || Date.now() - t.salto < 8e3) return;
    try {
      const d = t.p.getVideoData?.() || {};
      if (d.isLive === false && !enRobot(d.video_id)) { if (++t.viejo >= 3) { t.viejo = 0; vivos(true).then(() => { if (box && t.st === 1) poner(i, true); }); } return; }   // es la grabación de un vivo que ya terminó: busco el de ahora
      t.viejo = 0;
      const dif = Date.now() / 1000 - t.p.getCurrentTime(); if (t.base == null || dif < t.base) t.base = dif;
      if (dif - t.base > 10) alVivo(t);
    } catch {} }); };
  control.keep = true; setInterval(control, 5e3);
  function todosAlVivo() {
    vivos(true); T.forEach((t, i) => { if (t.p && (t.st === 1 || t.st === 2 || t.st === 3)) alVivo(t); else poner(i); });
    const b = box?.querySelector('[data-ny=vivo]'); if (b) { b.textContent = '✓ En vivo'; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = '● Poner en vivo'; }, 2500); }
  }

  /* ---------- sonido: uno por vez ---------- */
  function pintar() {
    if (!box) return; const sel = elegidos();
    T.forEach((t, i) => { const on = suena === i, b = t.el.querySelector('[data-ny=snd]'); t.el.classList.toggle('on', on);
      b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-pressed', on); b.title = on ? 'Silenciar' : 'Escuchar este'; b.setAttribute('aria-label', (on ? 'Silenciar ' : 'Escuchar ') + C[sel[i]][0]);
      t.el.querySelector('select').value = sel[i]; });
  }
  const mudos = () => T.forEach(t => { try { t.p?.mute(); } catch {} });
  const sink = { mute() { mudos(); suena = -1; pintar(); },
    unmute() { if (suena < 0) suena = 0; T.forEach((t, i) => { try { if (i === suena) { t.p?.unMute(); t.p?.setVolume(vol()); if (t.st !== 1) t.p?.playVideo(); } else t.p?.mute(); } catch {} }); pintar(); },
    label:() => 'NotiYa' + (suena >= 0 ? ' · ' + C[elegidos()[suena]][0] : ''), live:() => true, prem:() => false, muted:() => suena < 0,
    paused:() => suena < 0 || T[suena]?.st === 2, getVol:() => S.get('vol', 1), setVol(v) { try { T[suena]?.p?.setVolume(Math.round(v * 100)); } catch {} } };
  function callar() { if (AudioMgr.current === 'notiya') { AudioMgr.unregister('notiya'); AudioMgr.register('notiya', sink); } sink.mute(); }
  function sonido(i) { if (suena === i) return callar(); suena = i; AudioMgr.focus('notiya'); }

  function cambiar(i, k) {
    const v = [...elegidos()], j = v.indexOf(k); if (j === i) return;
    if (j >= 0) v[j] = v[i]; v[i] = k; S.set('notiya', v);
    poner(i); if (j >= 0) poner(j); pintar();
  }

  /* ---------- pantalla completa ---------- */
  function ampliar(si) {
    if (!box || si === full) return; full = si; box.classList.toggle('nyfull', si);
    const b = box.querySelector('[data-ny=full]'); b.textContent = si ? '✕ Salir' : '⛶ Pantalla completa';
    if (si) { b.focus({ preventScroll:true });
      if (Device.mode !== 'tv') box.requestFullscreen?.({ navigationUI:'hide' }).then(async () => { if (!full) return document.exitFullscreen().catch(() => {}); fsNat = true; try { await screen.orientation.lock('landscape'); } catch {} }).catch(() => {}); }
    else { try { screen.orientation.unlock(); } catch {} if (fsNat && document.fullscreenElement) document.exitFullscreen().catch(() => {}); fsNat = false; }
  }
  document.addEventListener('fullscreenchange', () => { if (full && fsNat && !document.fullscreenElement) ampliar(false); });
  addEventListener('keydown', e => { if (full && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ampliar(false); } }, true);
  document.addEventListener('visibilitychange', () => { if (box && !document.hidden) T.forEach(t => { if (t.p && t.st > 0) alVivo(t); }); });   // al volver, los cuatro saltan al vivo

  /* ---------- la sección ---------- */
  function render() {
    if (box) return;
    try { Player.closeAll(); } catch {}   // que no quede otro video debajo
    const v = $('v-notiya');
    v.innerHTML = `<div class="ny"><div class="nyg">${elegidos().map((_, i) => `<div class="nyt" data-i="${i}"><div class="nyv"></div><div class="nyb"><select aria-label="Canal del cuadro ${i + 1}">${Object.entries(C).map(([k, x]) => `<option value="${k}">${esc(x[0])}</option>`).join('')}</select><button data-ny="snd"></button></div></div>`).join('')}</div>
      <div class="nyhead"><p>Tocá 🔇 en el que quieras escuchar.</p><span class="sp"></span><button data-ny="vivo" title="Lleva los cuatro al vivo">● Poner en vivo</button><button data-ny="def">Los 4 de siempre</button><button class="pri" data-ny="full">⛶ Pantalla completa</button></div></div>`;
    box = v.firstElementChild; T = [...box.querySelectorAll('.nyt')].map(el => ({ el })); suena = -1;
    AudioMgr.register('notiya', sink);
    box.onclick = e => { const b = e.target.closest('[data-ny]'); if (!b) return; const i = +b.closest('.nyt')?.dataset.i, a = b.dataset.ny;
      if (a === 'snd') sonido(i); else if (a === 're') poner(i); else if (a === 'full') ampliar(!full); else if (a === 'vivo') todosAlVivo();
      else if (a === 'def') { const antes = elegidos(); S.set('notiya', [...DEF]); DEF.forEach((k, j) => { if (antes[j] !== k) poner(j); }); pintar(); } };
    box.onchange = e => { const t = e.target.closest('.nyt'); if (t) cambiar(+t.dataset.i, e.target.value); };
    pintar(); if (Device.mode === 'tv') ampliar(true);   // en la tele, directo a pantalla completa (☰ vuelve)
    const mio = box; vivos().then(() => { if (box === mio) T.forEach((_, i) => { if (!T[i].my) poner(i); }); });
  }
  // apaga los cuatro (al cambiar de sección o con el apagado automático)
  function cerrar() {
    if (!box) return; ampliar(false); T.forEach(t => clearTimeout(t.re)); box = null; T = []; suena = -1; AudioMgr.unregister('notiya');
    $('v-notiya').innerHTML = '<div class="empty"><button class="pri" id="nyOtra">📡 Volver a prender los 4 canales</button></div>'; $('nyOtra').onclick = render;
  }
  return { render, cerrar, ampliar, get enFull() { return full; } };
})();
