/* =========================================================
   🩺 Diagnóstico: qué está pasando con el video (sobre todo en la Fire Stick).
   ⚙ Ajustes → Este aparato → 🩺 Diagnóstico. Se ve arriba de todo; sacale una foto y mandala.
   ========================================================= */
const Diag = (() => {
  const logs = [];
  const log = m => { logs.push(new Date().toLocaleTimeString('es-AR', { hourCycle:'h23' }) + ' ' + m); if (logs.length > 8) logs.shift(); };
  const ST = { '-1':'sin arrancar', 0:'terminó', 1:'reproduciendo', 2:'pausa', 3:'cargando', 5:'en cola' };
  let el = null, t = null, prev = {};
  function info() {
    const ua = navigator.userAgent, chrome = (ua.match(/Chrome\/([\d.]+)/) || [])[1] || '?';
    const L = [`Aparato: ${Device.mode} · ${/FUNVSApp/.test(ua) ? 'app FUNVS' : 'navegador'} · motor Chrome ${chrome}`,
      `Pantalla: ${innerWidth}×${innerHeight} (x${devicePixelRatio}) · físico ${screen.width}×${screen.height} · liviano ${document.documentElement.classList.contains('lite') ? 'sí' : 'no'}`];
    (Player.slots || []).forEach((s, i) => {
      if (!s) return;
      const p = s.api?.p; let x = '';
      if (p?.getPlayerState) try {
        const ct = p.getCurrentTime(), st = p.getPlayerState(), mov = prev[i] != null ? (ct > prev[i] ? '▶ avanza' : '⏸ NO avanza') : ''; prev[i] = ct;
        x = `estado ${ST[st] ?? st} · ${ct.toFixed(1)} s de ${Math.round(p.getDuration())} ${mov} · calidad ${p.getPlaybackQuality?.() || '?'} · cargado ${Math.round((p.getVideoLoadedFraction?.() || 0) * 100)}% · ${p.isMuted() ? 'mudo' : 'vol ' + p.getVolume()}`;
      } catch (e) { x = 'sin datos del reproductor'; }
      else x = s.e?.kind === 'youtube' ? 'reproductor de YouTube sin cargar' : '';
      L.push(`Pantalla ${i + 1}: ${s.c?.name} (${s.e?.kind}) ${x}${s.remounts ? ` · recargas ${s.remounts}` : ''}`);
    });
    if (!(Player.slots || []).some(Boolean)) L.push('No hay ningún video abierto.');
    if (logs.length) L.push('— ' + logs.join(' · '));
    return L;
  }
  function show() {
    if (el) { hide(); return; }
    el = document.createElement('div'); el.id = 'diag';
    el.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;background:#000d;color:#9f9;font:13px/1.45 monospace;padding:10px 12px;border:1px solid #3f3;border-radius:6px;pointer-events:none;white-space:pre-wrap';
    document.body.appendChild(el);
    const paint = () => { el.textContent = '🩺 DIAGNÓSTICO (☰ o volver a tocar para cerrar)\n' + info().join('\n'); };
    paint(); t = setInterval(paint, 2000);
    log('diagnóstico abierto');
  }
  function hide() { clearInterval(t); el?.remove(); el = null; }
  return { log, show, hide, get on() { return !!el; } };
})();
