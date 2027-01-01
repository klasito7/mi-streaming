/* Radiovs (versión Chrome): arranque, notificación con botones, botón Atrás e instalación. */
(() => {
  window.Puente = null;
  const a = () => Radio.audio;
  $('radioAudio').volume = S.get('vol', 1) || 1;
  Radio.init(); S.set('radTab', 'rep'); Radio.render(); window.Puente = true;   // desde acá se ven los carteles
  const ultima = () => { const u = S.get('ultima', ''); return db.radios.find(r => r.url === u) || null; };
  const prender = () => { const r = ultima() || db.radios[0]; if (r) Radio.play(r); };
  // ⏻ con la radio apagada: vuelve a la última que escuchaste
  document.addEventListener('click', e => { if (!Radio.current && ultima() && e.target.closest('.pocket [data-pk=pow]')) { e.stopImmediatePropagation(); e.preventDefault(); prender(); } }, true);

  // notificación, pantalla bloqueada y auriculares
  const ms = navigator.mediaSession, toca = () => AudioMgr.sink('radio').toggle();
  if (ms) for (const [k, f] of Object.entries({
    play:() => { if (!Radio.current) prender(); else if (a().paused) toca(); }, pause:() => { if (Radio.current && !a().paused) toca(); },
    stop:() => Radio.stop(), nexttrack:() => Radio.skip(1), previoustrack:() => Radio.skip(-1) })) try { ms.setActionHandler(k, f); } catch {}
  let antes = '';
  function contar() {
    const r = Radio.current; let prog = ''; try { prog = (r && RadioGrilla.nowFor(r)?.name) || ''; } catch {}
    const nombre = r ? r.name.split(/\.\s|\s\(/)[0] : '', t = nombre + '|' + prog;
    if (r && db.radios.some(x => x.url === r.url) && S.get('ultima', '') !== r.url) S.set('ultima', r.url);
    if (!ms) return;
    if (t !== antes) { antes = t; ms.metadata = r ? new MediaMetadata({ title:nombre, artist:prog || r.tags || 'Radiovs', artwork:[{ src:'icono-512.png', sizes:'512x512', type:'image/png' }] }) : null; }
    ms.playbackState = !r ? 'none' : a().paused ? 'paused' : 'playing';
  }
  ['play', 'pause', 'playing', 'emptied'].forEach(ev => document.addEventListener(ev, () => setTimeout(contar, 50), true));
  setInterval(contar, 1000); RadioGrilla.load().catch(() => {});

  // Atrás desde "Mis radios" vuelve al reproductor en vez de cerrar
  const enFav = () => S.get('radTab', 'rep') !== 'rep';
  $('v-radios').addEventListener('click', () => setTimeout(() => { if (enFav() && !history.state?.fav) history.pushState({ fav:1 }, ''); else if (!enFav() && history.state?.fav) history.back(); }, 0));
  addEventListener('popstate', () => { const d = document.querySelector('dialog[open]'); if (d) d.close(); if (enFav()) { S.set('radTab', 'rep'); Radio.render(); } });
  if (history.state?.fav) history.replaceState(null, '');

  // 📲 instalar
  let pide = null; const b = $('instalar');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pide = e; b.hidden = false; Pocket.fit(); });
  b.onclick = async () => { if (!pide) return; pide.prompt(); try { await pide.userChoice; } catch {} pide = null; b.hidden = true; Pocket.fit(); };
  addEventListener('appinstalled', () => { b.hidden = true; Pocket.fit(); });
  navigator.serviceWorker?.register('sw.js').catch(() => {});
})();
