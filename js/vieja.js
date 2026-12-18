/* 📺 Televisor viejo: lo que estás mirando, a pantalla completa adentro de un tele de tubo, sin el grafismo de FUNVS.
   El video no se mueve de lugar en la página (si se moviera, se recargaría): el tele se dibuja atrás y el vidrio adelante.
   Los botones del frente andan: canal, volumen, formato (entera / llenar) y encendido (salir). Tecla V en la PC. */
const Vieja = (() => {
  let on = false, antes = null, fs = false, osdT = null;
  const p = () => $('player');
  const MARCA = 'VACATRON';   // marca inventada
  function armar() {
    if ($('vtv')) return;
    p().insertAdjacentHTML('afterbegin', `<div id="vtv" aria-hidden="true"><div class="vt-caja"><div class="vt-marco"></div></div></div>`);
    p().insertAdjacentHTML('beforeend', `<div id="vtvf"><div class="vt-graf"><div class="vt-mosca"><img src="img/vaca.jpg" alt=""><b>FUN</b><b class="v">VS</b></div><div class="vt-hora"></div></div><div class="vt-vidrio"></div><div class="vt-osd" role="status"></div>
      <div class="vt-panel"><span class="vt-marca">${MARCA}</span><div class="vt-bots">
        <div><small>Canal</small><button data-v="cm" aria-label="Canal anterior">−</button><button data-v="cp" aria-label="Canal siguiente">+</button></div>
        <div><small>Volumen</small><button data-v="vm" aria-label="Bajar volumen">−</button><button data-v="vp" aria-label="Subir volumen">+</button></div>
        <div><small>Formato</small><button data-v="fm" class="vt-an" aria-label="Cambiar formato: imagen entera o llenar la pantalla">⤢</button></div>
        <div><small>Apagar</small><button data-v="off" class="vt-pw" aria-label="Salir del televisor viejo">⏻</button></div></div></div></div>`);
    $('vtvf').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; e.stopPropagation(); accion(b.dataset.v); });
  }
  // lo único del grafismo que queda: la mosca del canal (arriba a la derecha) y la hora (abajo a la izquierda)
  const hora = () => { const h = document.querySelector('#vtvf .vt-hora'); if (on && h) h.textContent = new Date().toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' }); };
  setInterval(hora, 1000);
  const osd = t => { const o = document.querySelector('#vtvf .vt-osd'); o.textContent = t; o.classList.add('on'); clearTimeout(osdT); osdT = setTimeout(() => o.classList.remove('on'), 1800); };
  function accion(a) {
    if (a === 'off') return cerrar();
    if (a === 'cm' || a === 'cp') return Zap.step(a === 'cp' ? 1 : -1);
    if (a === 'fm') { const f = !S.get('viejaLlena', false); S.set('viejaLlena', f); p().classList.toggle('vllena', f); return osd(f ? 'LLENAR' : 'ENTERA'); }
    const id = AudioMgr.active, s = id && AudioMgr.sink(id); if (!s?.setVol) return osd('VOL --');
    const v = Math.max(0, Math.min(1, Math.round(((s.getVol?.() ?? S.get('vol', 1)) + (a === 'vp' ? .1 : -.1)) * 10) / 10));
    s.setVol(v); S.set('vol', v); osd('VOL ' + '|'.repeat(Math.round(v * 10)) + '·'.repeat(10 - Math.round(v * 10)));
  }
  function abrir() {
    if (on) return;
    const i = Player.slots[Player.sel] ? Player.sel : Player.slots.findIndex(Boolean);
    if (i < 0) return toast('<b>📺 Primero poné algo para mirar</b><small>El televisor viejo se arma alrededor de lo que estás viendo.</small>', { cls:'info', ms:4000 });
    armar(); on = true; hora(); antes = p().classList.contains('tvmode');
    for (let k = 0; k < 4; k++) Player.pipEl(k).classList.toggle('vsi', k === i);
    p().classList.add('show', 'tvmode', 'vieja'); p().classList.toggle('vllena', S.get('viejaLlena', false));
    document.body.classList.add('tvlock', 'tvieja');
    const f = p().requestFullscreen || p().webkitRequestFullscreen; fs = false;
    if (!document.fullscreenElement && Device.mode !== 'tv' && f) Promise.resolve(f.call(p())).then(() => { fs = true; if (!on) salirFs(); }).catch(() => {});
    else if (document.fullscreenElement === p()) fs = true;
    if (Device.mode === 'tv') document.querySelector('#vtvf [data-v=cp]').focus({ preventScroll:true });
  }
  const salirFs = () => { if (fs && document.fullscreenElement) document.exitFullscreen().catch(() => {}); fs = false; };
  function cerrar() {
    if (!on) return; on = false;
    p().classList.remove('vieja', 'vllena'); document.body.classList.remove('tvieja');
    if (!antes) { p().classList.remove('tvmode'); document.body.classList.remove('tvlock'); }
    salirFs(); if (Player.slots.every(s => !s)) { p().classList.remove('show'); } TV.refresh();
  }
  document.addEventListener('fullscreenchange', () => { if (on && fs && !document.fullscreenElement) { fs = false; cerrar(); } });   // Esc o Atrás
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'Escape' && on) { e.preventDefault(); e.stopImmediatePropagation(); return cerrar(); }
    if (e.key.toLowerCase() === 'v' && Device.mode === 'pc') { e.preventDefault(); on ? cerrar() : abrir(); }
  }, true);
  setInterval(() => { if (on && Player.slots.every(s => !s)) cerrar(); }, 1500);   // se cerró lo que sonaba
  const ICO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><rect x="6" y="10" width="9" height="7" rx="1.5"/><path d="M18 11v.01M18 15v.01M8 3l4 4 4-4"/></svg>';
  function init() {
    $('btnHide').insertAdjacentHTML('beforebegin', `<button id="tvVieja" title="Televisor viejo (V)" aria-label="Televisor viejo">${ICO}</button>`);
    $('tvVieja').onclick = abrir;
    $('tvStar').insertAdjacentHTML('afterend', `<button id="tvVieja2" title="Televisor viejo" aria-label="Televisor viejo">${ICO}</button>`); $('tvVieja2').onclick = abrir;
  }
  return { init, abrir, cerrar, ICO, get on() { return on; } };
})();
