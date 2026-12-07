/* =========================================================
   🏰 Torrevs (Jugar → Torrevs): cañón, portales que multiplican caramelos y castillos que se derrumban.
   Vive en torrevs/index.html y se abre acá adentro. El progreso (niveles, estrellas, récords) va en db.torrevs.
   Las estrellas nuevas dan vaccoins con Figus.juego (id único y tope diario de los juegos).
   ========================================================= */
window.TorrevsHost = {
  get: () => db.torrevs || null,
  set: v => { db.torrevs = v; save(); },
  ganar: (id, n, m) => { try { return Figus.juego('torr-' + id, n, m); } catch { return 0; } }
};
const Torrevs = (() => {
  let frame = null;
  function cover() {
    let top = innerHeight;
    for (const el of document.querySelectorAll('#hud > *, #radiobar, #musicbar, #tvfoot')) {
      const r = el.getBoundingClientRect();
      if (r.height && r.bottom >= innerHeight - 6 && r.top > innerHeight / 2) top = Math.min(top, r.top);
    }
    return innerHeight - top;
  }
  function fit() {
    if (!frame || !frame.offsetParent) return;
    frame.style.height = Math.max(460, innerHeight - frame.getBoundingClientRect().top - cover() - 8) + 'px';
  }
  function render() {
    const v = $('v-torrevs');
    if (!frame) {
      v.innerHTML = '<iframe id="torrevsFrame" title="Torrevs" src="torrevs/?v=180" allow="autoplay; fullscreen" style="display:block;width:100%;border:0;border-radius:18px;background:#a993cf;touch-action:none"></iframe>';
      frame = $('torrevsFrame');
      addEventListener('resize', fit); setInterval(fit, 2000);
    }
    requestAnimationFrame(fit);
  }
  return { render };
})();
