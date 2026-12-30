/* =========================================================
   📺 Tema "tVnostalgiaS": FUNVS arranca en el living de la abuela.
   - El living es tvnostalgias/ a pantalla completa (?tema=1); los objetos llaman a Casa.ir(sección).
   - Al ir a una sección se cierra (el canal y el minuto quedan guardados) y arriba aparece 🛋️ Living para volver.
   - El logo de FUNVS de arriba a la derecha abre el selector de temas, con cualquier tema puesto.
   Los colores de madera están en css/app.css (html.skin-casa). La foto del cuadro queda solo en este aparato.
   ========================================================= */
const Casa = (() => {
  let f = null, btn, dlg;
  const puesta = () => Skins.cur() === 'casa', FOTO = 'tvn_cuadro';
  const SEC = [['inicio', '🪟', 'Ahora'], ['ver', '📼', 'Ver'], ['deportes', '⚽', 'Deportes'], ['escuchar', '🎧', 'Escuchar'], ['figus', '📒', 'Colección'], ['midia', '🖼️', 'Mi día'], ['jugar', '🎮', 'Entretenimiento']];
  function abrir() {
    if (f || !puesta()) return;
    try { Player.closeAll(); NotiYa.cerrar(); } catch {}   // no quedan dos videos sonando
    f = document.createElement('iframe'); f.id = 'casaFrame'; f.title = 'Living de tVnostalgiaS'; f.allow = 'autoplay; fullscreen; encrypted-media; screen-wake-lock'; f.allowFullscreen = true;
    f.src = 'tvnostalgias/?tema=1' + (Lite.on || Lite.tv ? '&liviano=1' : ''); f.onload = () => f?.contentWindow?.focus();
    document.body.appendChild(f); document.documentElement.classList.add('casaon'); pintar();
  }
  function cerrar() {
    if (!f) return; try { f.contentWindow.TVN?.anotar(); } catch {}
    f.remove(); f = null; document.documentElement.classList.remove('casaon'); pintar();
  }
  function ir(s) { dlg?.close(); cerrar(); Nav.go(s); $('scroller').scrollTo(0, 0); }
  function ventana(html) {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'dlgCasa'; document.body.appendChild(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener('close', () => f?.contentWindow?.focus()); }
    dlg.innerHTML = html + '<div class="btns cabtn"><button data-x>Cerrar</button></div>'; dlg.querySelector('[data-x]').onclick = () => dlg.close(); if (!dlg.open) dlg.showModal();
  }
  function menu() {
    ventana(`<h3>¿A dónde vamos?</h3><div class="casec">${SEC.map(([k, i, n]) => `<button data-ir="${k}"><span>${i}</span>${n}</button>`).join('')}<button data-aj><span>⚙</span>Ajustes de FUNVS</button></div>`);
    dlg.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(b.dataset.ir)); dlg.querySelector('[data-aj]').onclick = () => { dlg.close(); $('btnSettings').click(); };
  }
  const hayFoto = () => { try { return !!localStorage.getItem(FOTO); } catch { return false; } };
  function temas() {
    const cur = Skins.cur(), l = [['', { ic:'💙', nm:'Clásico', sw:['#0e0f13', '#171920', '#4f8cff', '#e8e9ee'] }], ...Skins.owned().map(([k]) => [k, Skins.SKINS[k]])];
    ventana(`<h3>Elegí el tema de FUNVS</h3><div class="catem">${l.map(([k, s]) => `<button data-t="${k}" aria-pressed="${k === cur}"><i>${s.sw.map(c => `<b style="background:${c}"></b>`).join('')}</i><span>${s.ic} ${esc(s.nm)}</span><small>${k === cur ? 'Puesto' : 'Usar'}</small></button>`).join('')}</div>
      ${cur === 'casa' ? `<div class="cafoto"><p><b>El cuadro del living</b><br><small class="mut">Podés poner una foto tuya con Vaca. Queda solo en este aparato, no se sube a ningún lado.</small></p><div class="btns"><button data-foto>${hayFoto() ? 'Cambiar foto' : 'Elegir foto'}</button>${hayFoto() ? '<button data-sinfoto>Volver al dibujo</button>' : ''}</div><input type="file" accept="image/*" hidden></div>` : ''}`);
    dlg.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; dlg.close(); if (k === cur) return; if (k !== 'casa') cerrar(); Skins.wear(k); });
    const inp = dlg.querySelector('.cafoto input'); if (!inp) return;
    dlg.querySelector('[data-foto]').onclick = () => inp.click(); inp.onchange = () => inp.files[0] && foto(inp.files[0]);
    const sin = dlg.querySelector('[data-sinfoto]'); if (sin) sin.onclick = () => { try { localStorage.removeItem(FOTO); } catch {} repintar(); temas(); };
  }
  const repintar = () => { try { f?.contentWindow.TVN?.objetos?.pintar(); } catch {} };
  async function foto(file) {
    try { const m = await createImageBitmap(file, { imageOrientation:'from-image' }), W = 496, H = 464, k = Math.max(W / m.width, H / m.height), c = document.createElement('canvas'); c.width = W; c.height = H;
      c.getContext('2d').drawImage(m, (W - m.width * k) / 2, (H - m.height * k) / 2, m.width * k, m.height * k); localStorage.setItem(FOTO, c.toDataURL('image/jpeg', .85)); repintar(); dlg.close(); toast('<b>🖼️ Listo, ya está en el cuadro</b>', { ms:2500 });
    } catch { toast('<b>No pude usar esa foto</b><small>Probá con otra, en JPG o PNG.</small>', { cls:'info', ms:4000 }); }
  }
  // lo que el living necesita saber: si hoy juega Vélez (banderín) y tus fechas (almanaque)
  function datos() {
    let m = null, velez = ''; try { m = Partido.match(); } catch {}
    if (m && new Date(m.date).toDateString() === new Date().toDateString()) velez = `Hoy juega Vélez: ${m.h.team.displayName} y ${m.a.team.displayName}, ${fmtH(m.date)}`;
    return { velez, fechas:(db.fechas || []).map(f => ({ d:+f.d, m:+f.m })) };
  }
  function pintar() { if (!btn) return; btn.hidden = !puesta() || !!f; if (!puesta() && f) cerrar(); }
  function init() {
    document.querySelector('header .top').insertAdjacentHTML('afterbegin', '<button id="btnLiving" hidden title="Volver al living">🛋️ Living</button>'); btn = $('btnLiving'); btn.onclick = abrir;
    const logo = $('hLogo'); if (logo) { logo.setAttribute('role', 'button'); logo.tabIndex = 0; logo.title = 'Elegir el tema'; logo.setAttribute('aria-label', 'Elegir el tema de FUNVS'); logo.onclick = temas; logo.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); temas(); } }; }
    if (puesta() && /^#?(inicio)?$/.test(location.hash)) setTimeout(abrir, 0);   // al entrar a FUNVS: directo frente a la tele
  }
  return { init, datos, pintar, abrir, cerrar, ir, menu, temas, puesta, get on() { return !!f; } };
})();
window.Casa = Casa;   // el living la llama desde su marco
