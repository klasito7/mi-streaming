/* 📺 tVnostalgiaS dentro de FUNVS (Ver → tVnostalgiaS). La app vive en tvnostalgias/ y se abre acá adentro.
   Al salir de la sección se cierra, para que no quede sonando: el canal y el minuto quedan guardados. */
const Nostalgia = (() => {
  let f = null;
  const alto = () => { if (f) f.style.height = Math.max(520, innerHeight - Math.max(0, f.getBoundingClientRect().top + scrollY) - 12) + 'px'; };
  function render() {
    if (f) return alto();
    $('v-nostalgia').innerHTML = '<iframe id="nosFrame" title="tVnostalgiaS" src="tvnostalgias/" allow="autoplay; fullscreen; encrypted-media; screen-wake-lock" allowfullscreen style="display:block;width:100%;border:0;border-radius:14px;background:#0a0b0f"></iframe>';
    f = $('nosFrame'); alto();
  }
  function cerrar() { if (!f) return; try { f.contentWindow.TVN?.anotar(); } catch {} f.remove(); f = null; }
  addEventListener('resize', alto);
  return { render, cerrar };
})();
