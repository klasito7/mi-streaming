/* 🌑 Pantalla negra y 🕰️ reloj de fondo: tapan todo con negro y lo que esté sonando sigue. Se abren desde ⋯ (o con N y R)
   y se sale tocando la pantalla, con cualquier tecla, Atrás o ☰. */
const Negro = (() => {
  let el = null, on = false, at = 0, lock = null, mia = false, rl = null, vis = '';
  const pedir = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };   // que el celu no se bloquee: ahí sí se cortaría el video
  const subir = () => { if (el.open) el.close(); el.showModal(); };
  /* reloj: hora grande, segundos y fecha. Cada minuto se corre un poquito para no marcar la pantalla de la tele o del celu */
  const TZ = { timeZone:'America/Argentina/Buenos_Aires' };
  function reloj() {
    clearTimeout(rl); if (!on || !el.classList.contains('reloj')) return;
    const d = new Date(), h = d.toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23', ...TZ }).slice(0, 8), c = el.querySelector('.rlj');
    if (vis !== h) {
      vis = h; const dig = s => [...s].map(x => x === ':' ? '<b class="dp">:</b>' : `<b>${x}</b>`).join('');
      c.querySelector('.rh').innerHTML = `${dig(h.slice(0, 5))}<i>${dig(h.slice(6))}</i>`;
      c.querySelector('.rf').textContent = d.toLocaleDateString('es-AR', { weekday:'long', day:'numeric', month:'long', year:'numeric', ...TZ });
      const m = Math.floor(d / 60e3); c.style.transform = `translate(${(m * 7 % 9 - 4) * .9}vw, ${(m * 5 % 11 - 5) * 1.6}vh)`;
    }
    rl = setTimeout(reloj, 1000 - Date.now() % 1000 + 15);
  }
  function abrir(conReloj) {
    if (on) return; on = true; at = Date.now();
    if (!el) {
      el = document.createElement('dialog'); el.id = 'pnegra'; el.setAttribute('aria-label', 'Pantalla negra. Tocá para salir');
      el.innerHTML = '<div class="rlj"><div class="rl">Argentina</div><div class="rh"></div><div class="rf"></div></div><span>Tocá para volver</span>';
      el.addEventListener('click', e => { e.stopPropagation(); if (Date.now() - at > 500) cerrar(); });
      el.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
      // si se abre solo algún cartel, queda abajo: la negra vuelve a ponerse arriba de todo
      new MutationObserver(L => { if (on && L.some(m => m.target !== el && m.target.tagName === 'DIALOG' && m.target.open)) subir(); }).observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
      document.body.appendChild(el);
    }
    el.classList.toggle('reloj', conReloj === true); vis = ''; subir(); reloj();
    el.classList.remove('ya'); void el.offsetWidth; el.classList.add('ya'); 
    mia = false; if (!document.fullscreenElement && Device.mode !== 'tv') document.documentElement.requestFullscreen?.({ navigationUI:'hide' }).then(() => { mia = true; if (!on) salirFs(); }).catch(() => {});
    pedir();
  }
  const salirFs = () => { if (mia && document.fullscreenElement) document.exitFullscreen().catch(() => {}); mia = false; };
  function cerrar() { if (!on) return; on = false; clearTimeout(rl); el.close(); salirFs(); try { lock?.release(); } catch {} lock = null; }
  addEventListener('keydown', e => {
    if (on) { e.preventDefault(); e.stopImmediatePropagation(); if (Date.now() - at > 500 && !/^(Audio|Media|Volume|Shift|Control|Alt|Meta)/.test(e.key)) cerrar(); return; }
    const k = e.key.toLowerCase(); if ((k === 'n' || k === 'r') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input,textarea,select,[contenteditable],dialog')) { e.preventDefault(); abrir(k === 'r'); }
  }, true);
  document.addEventListener('fullscreenchange', () => { if (on && mia && !document.fullscreenElement) { mia = false; cerrar(); } });   // Atrás o Esc
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden) { pedir(); reloj(); } });
  return { abrir, cerrar, get on() { return on; } };
})();
