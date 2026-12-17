/* 🌑 Pantalla negra: tapa todo con negro y lo que esté sonando sigue de fondo. Se abre desde ⋯ (o con la tecla N)
   y se sale tocando la pantalla, con cualquier tecla, Atrás o ☰. */
const Negro = (() => {
  let el = null, on = false, at = 0, lock = null, mia = false;
  const pedir = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };   // que el celu no se bloquee: ahí sí se cortaría el video
  const subir = () => { if (el.open) el.close(); el.showModal(); };
  function abrir() {
    if (on) return; on = true; at = Date.now();
    if (!el) {
      el = document.createElement('dialog'); el.id = 'pnegra'; el.setAttribute('aria-label', 'Pantalla negra. Tocá para salir');
      el.innerHTML = '<span>Tocá para volver</span>';
      el.addEventListener('click', e => { e.stopPropagation(); if (Date.now() - at > 500) cerrar(); });
      el.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
      // si se abre solo algún cartel, queda abajo: la negra vuelve a ponerse arriba de todo
      new MutationObserver(L => { if (on && L.some(m => m.target !== el && m.target.tagName === 'DIALOG' && m.target.open)) subir(); }).observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
      document.body.appendChild(el);
    }
    subir();
    el.classList.remove('ya'); void el.offsetWidth; el.classList.add('ya'); 
    mia = false; if (!document.fullscreenElement && Device.mode !== 'tv') document.documentElement.requestFullscreen?.({ navigationUI:'hide' }).then(() => { mia = true; if (!on) salirFs(); }).catch(() => {});
    pedir();
  }
  const salirFs = () => { if (mia && document.fullscreenElement) document.exitFullscreen().catch(() => {}); mia = false; };
  function cerrar() { if (!on) return; on = false; el.close(); salirFs(); try { lock?.release(); } catch {} lock = null; }
  addEventListener('keydown', e => {
    if (on) { e.preventDefault(); e.stopImmediatePropagation(); if (Date.now() - at > 500 && !/^(Audio|Media|Volume|Shift|Control|Alt|Meta)/.test(e.key)) cerrar(); return; }
    if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input,textarea,select,[contenteditable],dialog')) { e.preventDefault(); abrir(); }
  }, true);
  document.addEventListener('fullscreenchange', () => { if (on && mia && !document.fullscreenElement) { mia = false; cerrar(); } });   // Atrás o Esc
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden) pedir(); });
  return { abrir, cerrar, get on() { return on; } };
})();
