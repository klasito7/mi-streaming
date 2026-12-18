/* 📰 El diario de arriba de la mesa: se abre con las manos y trae las noticias del día (las mismas que junta el robot de FUNVS)
   y las tapas de los diarios (las que verifica todas las mañanas el robot de Cunillita). */
const Diario = (() => {
  const SEC = [['portada', 'Portada'], ['argentina', 'Argentina'], ['velez', 'Vélez'], ['futbol', 'Fútbol argentino'], ['deportes', 'Deportes'], ['mundo', 'Mundo'], ['espectaculos', 'Espectáculos'], ['ciencia', 'Ciencia'], ['tapas', 'Tapas']];
  const QUE = { ar:'Argentina', dep:'Deportes', mun:'El mundo', motor:'Motor', rev:'Revistas' };
  let caja, hoja, btn, notas = null, tapas = null, sec = 'portada', en = 0;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const hace = d => { const m = Math.round((Date.now() - Date.parse(d)) / 6e4); return !(m >= 0) ? '' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : new Date(d).toLocaleDateString('es-AR', { day:'numeric', month:'long' }); };
  async function cargar() { if (Date.now() - en < 10 * 6e4) return; const j = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
    const [n, c, k] = await Promise.allSettled([j(DATA + 'news.json?t=' + Math.floor(Date.now() / 6e5)), j('/Cunillita/catalogo.json'), j('/Cunillita/tapas/kiosko.json?t=' + Math.floor(Date.now() / 18e5))]);
    if (n.status === 'fulfilled') { notas = n.value.items || []; en = Date.now(); }
    if (c.status === 'fulfilled' && k.status === 'fulfilled') tapas = (c.value.tapas || []).map(t => { const i = k.value.items?.[t.id]; return i && /^[\w-]+$/.test(i.code) && /^\d{4}-\d\d-\d\d$/.test(i.date) ? { n:t.n, s:t.s, f:i.date, u:`https://img.kiosko.net/${i.date.replace(/-/g, '/')}/${t.c}/${i.code}.` } : null; }).filter(Boolean); }
  function nota(x, cl) { const a = el('a', cl); a.href = /^https:\/\//.test(x.l) ? x.l : '#'; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(el('h3', '', x.t), el('small', '', [x.s, hace(x.d)].filter(Boolean).join(', '))); return a; }
  function pintar() {
    for (const b of caja.querySelectorAll('[data-s]')) b.setAttribute('aria-current', b.dataset.s === sec); hoja.replaceChildren(); hoja.scrollTop = 0; hoja.className = sec === 'tapas' ? 'd-tapas' : 'd-notas';
    if (sec === 'tapas') { if (!tapas?.length) return hoja.append(el('p', 'd-nada', tapas ? 'El canillita todavía no trajo las tapas de hoy.' : 'No se pudieron traer las tapas. Probá de nuevo en un rato.')); let u = '';
      for (const t of tapas) { if (t.s !== u) hoja.append(el('h4', '', QUE[u = t.s] || 'Otras')); const b = el('button', 'd-tapa'), i = el('img'); b.type = 'button'; i.src = t.u + '200.jpg'; i.alt = 'Tapa de ' + t.n; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; i.onerror = () => b.remove(); b.append(i, el('span', '', t.n)); b.onclick = () => grande(t); hoja.append(b); } return; }
    if (!notas) return hoja.append(el('p', 'd-nada', 'No se pudieron traer las noticias. Fijate si hay internet y abrilo de nuevo.'));
    const l = notas.filter(x => x.tp?.includes(sec)).sort((a, b) => Date.parse(b.d) - Date.parse(a.d)).slice(0, 24); if (!l.length) return hoja.append(el('p', 'd-nada', 'Hoy no hay noticias de esto.')); l.forEach((x, i) => hoja.append(nota(x, i ? (i < 4 ? 'd-seg' : 'd-nota') : 'd-prin'))); }
  function grande(t) { const v = el('button', 'd-ver'), i = el('img'); v.type = 'button'; v.setAttribute('aria-label', 'Cerrar la tapa de ' + t.n); i.src = t.u + '750.jpg'; i.alt = 'Tapa de ' + t.n; i.referrerPolicy = 'no-referrer'; v.append(i); v.onclick = () => { v.remove(); hoja.querySelector('button')?.focus({ preventScroll:true }); }; caja.append(v); v.focus(); }
  async function abrir(si = true) { document.body.classList.toggle('condiario', si); caja.inert = !si; caja.querySelector('.d-ver')?.remove(); if (!si) return btn.focus({ preventScroll:true });
    caja.querySelector('.d-fecha').textContent = new Date().toLocaleDateString('es-AR', { weekday:'long', day:'numeric', month:'long', year:'numeric' }) + '. Monte Grande, provincia de Buenos Aires'; caja.querySelector('#d-cerrar').focus({ preventScroll:true });
    if (!notas) hoja.replaceChildren(el('p', 'd-nada', 'Abriendo el diario…')); await cargar(); pintar(); }
  function armar(frente, pieza) {
    frente.insertAdjacentHTML('beforeend', `<svg class="d-mesa" viewBox="0 0 220 64" aria-hidden="true"><path d="M30 8 204 2 216 50 12 60Z" fill="#000" opacity=".28" transform="translate(3 4)"/><path d="M30 8 204 2 216 50 12 60Z" fill="#e9e2d0"/><path d="M30 8 204 2 205 7 28 13Z" fill="#fff" opacity=".6"/><path d="M12 60 216 50 216 54 12 64Z" fill="#c9bfa8"/><g transform="matrix(.995 -.04 -.18 .98 36 8)"><text x="84" y="17" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="17" fill="#17140f">El Funvs</text><path d="M4 21H166" stroke="#17140f" stroke-width="1.5"/><rect x="6" y="25" width="60" height="22" fill="#8c8676"/><g fill="#5b5547"><rect x="72" y="25" width="92" height="4"/><rect x="72" y="32" width="80" height="4"/><g fill="#a49c88"><rect x="72" y="39" width="42" height="2"/><rect x="72" y="43" width="42" height="2"/><rect x="120" y="39" width="42" height="2"/><rect x="120" y="43" width="38" height="2"/></g></g></g></svg><button type="button" class="h-diario" aria-label="Agarrar el diario" title="Agarrar el diario"></button>`);
    btn = frente.querySelector('.h-diario'); btn.onclick = () => abrir();
    caja = el('section'); caja.id = 'diario'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-label', 'El diario'); caja.inert = true;
    caja.innerHTML = `<div class="d-papel"><header><p class="d-fecha"></p><h2>El Funvs</h2><nav>${SEC.map(([k, n]) => `<button type="button" data-s="${k}">${n}</button>`).join('')}</nav></header><div id="d-hoja" tabindex="-1"></div></div><button type="button" id="d-cerrar">Dejar en la mesa</button>`;
    hoja = caja.querySelector('#d-hoja'); caja.querySelector('#d-cerrar').onclick = () => abrir(false); caja.querySelector('nav').onclick = e => { const s = e.target.dataset?.s; if (s) { sec = s; if (hoja.firstChild) pintar(); } };
    caja.addEventListener('keydown', e => { if (e.key === 'Escape') { const v = caja.querySelector('.d-ver'); v ? v.click() : abrir(false); } e.stopPropagation(); }); pieza.append(caja); }
  return { armar, abrir };
})();
