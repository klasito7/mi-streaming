/* =========================================================
   🗿 Skin "Coloso": homenaje a los Windows XP tuneados argentinos de 2008 (dibujos y sonido propios).
   Los colores van en css/app.css (html.skin-coloso). Acá vive lo que solo existe con esta skin puesta:
   el botón Inicio con su menú en la barra de abajo y la pantalla de arranque (al ponérsela o desde "Reiniciar").
   ========================================================= */
const Coloso = (() => {
  const ORB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 21l1-7.2-1.4-4.6.9-1.5 1.5-.5a1.7 1.7 0 1 1 1.6 0l1.4.4 1-4.4 1.2.3-.9 6-1.5 2.1.6 3.4 1.4 6h-2.6L12 15.8 11.7 21z" fill="currentColor"/><circle cx="16.6" cy="2.6" r="1.7" fill="#fff"/></svg>';
  let menu = null, btn = null, boot = null;
  const puesta = () => Skins.cur() === 'coloso';
  const ACC = [['🔎', 'Buscar', () => $('btnBuscar')?.click()], ['📺', 'Pantalla TV', () => $('btnTv')?.click()], ['🕰️', 'Reloj de fondo', () => Negro.abrir(true)],
    ['📟', 'Televisor viejo', () => Vieja.abrir()], ['🛒', 'Market', () => { Nav.go('figus'); setTimeout(() => Figus.tab('market'), 50); }], ['⚙', 'Ajustes', () => $('btnSettings')?.click()]];

  function cerrar(foco) { if (!menu || menu.hidden) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (foco) btn.focus(); }
  function abrir() {
    const secs = [...document.querySelectorAll('#sections button[data-s]')];
    menu.innerHTML = `<div class="czh"><img src="img/vaca.jpg" alt=""><b>FUNVS</b></div>
      <div class="czc"><div class="czl">${secs.map(b => `<button data-go="${esc(b.dataset.s)}" class="${b.classList.contains('on') ? 'aca' : ''}">${b.innerHTML}</button>`).join('')}</div>
      <div class="czr">${ACC.map((a, i) => `<button data-a="${i}"><i>${a[0]}</i>${a[1]}</button>`).join('')}</div></div>
      <div class="czf"><button data-re>↻ Reiniciar</button><button data-off>⏻ Pantalla negra</button></div>`;
    menu.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { cerrar(); Nav.go(b.dataset.go); });
    menu.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { cerrar(); ACC[b.dataset.a][2](); });
    menu.querySelector('[data-re]').onclick = () => { cerrar(); arranque(); };
    menu.querySelector('[data-off]').onclick = () => { cerrar(); Negro.abrir(); };
    const r = $('tvfoot').getBoundingClientRect();
    menu.style.bottom = Math.max(0, Math.round(innerHeight - r.top)) + 'px'; menu.style.maxHeight = Math.round(r.top - 8) + 'px';
    menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); (menu.querySelector('.aca') || menu.querySelector('button')).focus({ preventScroll:true });
  }

  /* sonido de arranque propio: cuatro notas suaves. Solo si no hay nada sonando */
  function sonido() {
    try {
      if (AudioMgr.active) return;
      const C = window.AudioContext || window.webkitAudioContext, c = new C(), t = c.currentTime + .05;
      [[392, 0], [587.3, .22], [493.9, .44], [784, .72]].forEach(([f, d], i) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.09, t + d + .05); g.gain.exponentialRampToValueAtTime(.0005, t + d + (i === 3 ? 1.8 : 1.1));
        o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + 2);
      });
      setTimeout(() => c.close().catch(() => {}), 3500);
    } catch {}
  }
  function arranque() {
    if (boot || document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    boot = document.createElement('div'); boot.id = 'czboot';
    boot.innerHTML = `<div>${ORB}<b>FUNVS</b><small>Edición Coloso</small><p><i></i></p></div>`;
    document.body.appendChild(boot);
    const fin = () => { if (!boot) return; const b = boot; boot = null; b.classList.add('chau'); setTimeout(() => b.remove(), 450); };
    boot.onclick = fin; setTimeout(sonido, 1500); setTimeout(fin, 2600);
  }

  function pintar() { if (!btn) return; btn.hidden = !puesta(); if (btn.hidden) cerrar(); }
  function init() {
    $('tvfoot').insertAdjacentHTML('afterbegin', `<button id="czStart" hidden aria-haspopup="true" aria-expanded="false" title="Inicio">${ORB}<span>Inicio</span></button>`);
    document.body.insertAdjacentHTML('beforeend', '<div id="czMenu" hidden></div>');
    btn = $('czStart'); menu = $('czMenu');
    btn.onclick = e => { e.stopPropagation(); menu.hidden ? abrir() : cerrar(); };
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) cerrar(); });
    document.addEventListener('keydown', e => { if (!menu.hidden && e.key === 'Escape') { e.preventDefault(); cerrar(true); } });
    addEventListener('resize', () => cerrar()); pintar();
  }
  return { init, pintar, arranque, cerrar, get on() { return !!menu && !menu.hidden; } };
})();
