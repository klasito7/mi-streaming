/* =========================================================
   📰 FUNVS AL MINUTO a tu gusto (⚙ Ajustes → Pantalla, o el botón en Noticias):
   - Cada cuánto entra y cuánto dura (el resto del tiempo, la barra de hora · fecha · clima; la hora y la temperatura siempre).
   - Qué bloques salen (Vélez, Ex Vélez, Fútbol, Motor, País…).
   - Tus temas: nombre + palabras a buscar (ej. "Colapinto"). El robot los busca en Google Noticias cada 30 min.
   - Palabras prohibidas: ninguna noticia que las diga (ej. Otamendi).
   Se guarda en db.alminuto (sincronizado: el robot lo lee de ahí).
   ========================================================= */
const AlMinuto = (() => {
  const BLOQ = [['VÉLEZ', '💙'], ['EX VÉLEZ', '💙'], ['TU AGENDA', '📅'], ['FÚTBOL', '⚽'], ['MOTOR', '🏁'], ['EN VIVO', '🔴'], ['DEPORTES', '🏆'], ['BOXEO', '🥊'],
    ['PORTADA', '📰'], ['PAÍS', '🇦🇷'], ['ECONOMÍA', '💼'], ['MUNDO', '🌍'], ['ESPECTÁCULOS', '🎬'], ['TECNO', '💻'], ['CIENCIA', '🔬'], ['SALUD', '🩺'], ['ÚLTIMO PAÍS', '🌎'], ['EFEMÉRIDES', '📜'], ['EFEMÉRIDES FÚTBOL', '🏟️']];
  const OFF0 = { 'EX VÉLEZ':true, 'SALUD':true };   // apagados de entrada
  const C = () => { db.alminuto = db.alminuto || {}; const a = db.alminuto; if (a.cada == null) a.cada = 10; if (a.dura == null) a.dura = 4; a.off = a.off || { ...OFF0 }; a.temas = a.temas || []; if (a.excl == null) a.excl = ''; return a; };
  const on = lb => !C().off[lb];
  const temas = () => C().temas.filter(t => t && t.name && t.q);
  const excl = () => C().excl.split(',').map(x => norm(x.trim())).filter(x => x.length > 1);
  const banned = t => { const n = norm(t || ''); return excl().some(w => n.includes(w)); };
  // ¿ahora va FUNVS AL MINUTO? (si no, la barra de hora · fecha · clima)
  const ahora = d => { const a = C(); if (a.cada === 0) return true; return d.getMinutes() % a.cada < Math.min(a.dura, a.cada); };
  const tema = id => temas().find(t => 'u:' + t.id === id);

  function open() {
    let d = $('dlgAlMin');
    if (!d) { document.body.insertAdjacentHTML('beforeend', '<dialog id="dlgAlMin" class="setdlg"></dialog>'); d = $('dlgAlMin'); }
    const paint = () => {
      const a = C();
      d.innerHTML = `<h3>📰 FUNVS al minuto</h3>
        <label>¿Cada cuánto entra?</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><select id="amCada" style="flex:1">${[[0, 'Siempre'], [5, 'Cada 5 minutos'], [10, 'Cada 10 minutos'], [15, 'Cada 15 minutos'], [20, 'Cada 20 minutos'], [30, 'Cada 30 minutos']].map(([v, n]) => `<option value="${v}" ${a.cada === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <select id="amDura" style="flex:1" ${a.cada === 0 ? 'disabled' : ''}>${[2, 3, 4, 5, 8].map(v => `<option value="${v}" ${a.dura === v ? 'selected' : ''}>y se queda ${v} min</option>`).join('')}</select></div>
        <p class="mut" style="font-size:12px;margin:4px 0 0">El resto del tiempo abajo va la hora, la fecha y el clima. La hora y la temperatura se ven siempre.</p>
        <label>Qué sale <small class="mut">(tocá para prender o apagar)</small></label>
        <div class="chips">${BLOQ.map(([b, ic]) => `<button type="button" class="${on(b) ? 'on' : ''}" data-b="${b}">${ic} ${b[0] + b.slice(1).toLowerCase()}</button>`).join('')}
          ${temas().map(t => `<button type="button" class="${on(t.name.toUpperCase()) ? 'on' : ''}" data-b="${esc(t.name.toUpperCase())}">${esc(t.ic || '⭐')} ${esc(t.name)}</button>`).join('')}</div>
        <label>Tus temas <small class="mut">(el robot busca noticias de cada uno cada 30 min)</small></label>
        <div id="amTemas">${temas().map(t => `<div class="catrow" style="align-items:center"><span style="flex:1;font-size:14px">${esc(t.ic || '⭐')} <b>${esc(t.name)}</b> <span class="mut" style="font-size:12px">busca: ${esc(t.q)}</span></span><button type="button" data-rm="${t.id}" title="Sacar">✕</button></div>`).join('') || '<p class="mut" style="font-size:13px;margin:4px 0">Todavía no agregaste temas.</p>'}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><input id="amIc" placeholder="🏎️" maxlength="4" style="width:58px;text-align:center"><input id="amName" placeholder="Nombre (ej. Colapinto)" style="flex:1;min-width:120px"><input id="amQ" placeholder="Qué buscar (ej. Colapinto Alpine)" style="flex:2;min-width:150px"><button type="button" class="pri" id="amAdd">＋ Agregar</button></div>
        <label>No mostrar noticias que digan <small class="mut">(separadas por coma)</small></label>
        <input id="amExcl" value="${esc(a.excl)}" placeholder="Otamendi, Boca, River…">
        <div class="btns"><span class="sp"></span><button type="button" id="amOk" class="pri">Listo</button></div>`;
      d.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const k = b.dataset.b; if (a.off[k]) delete a.off[k]; else a.off[k] = true; b.classList.toggle('on', !a.off[k]); });
      d.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { a.temas = a.temas.filter(t => t.id !== b.dataset.rm); paint(); });
      $('amCada').onchange = e => { a.cada = +e.target.value; $('amDura').disabled = a.cada === 0; };
      $('amDura').onchange = e => { a.dura = +e.target.value; };
      $('amAdd').onclick = () => {
        const name = $('amName').value.trim(), q = $('amQ').value.trim() || name;
        if (!name) { $('amName').focus(); return; }
        a.temas.push({ id:uid(), name, q, ic:$('amIc').value.trim() || '⭐' }); paint();
        toast(`<b>⭐ ${esc(name)}</b><small>Las noticias de este tema aparecen en la próxima pasada del robot (en menos de 30 min).</small>`, { cls:'info', ms:5000 });
      };
      $('amOk').onclick = () => { a.excl = $('amExcl').value; save(); d.close(); TV.ticker?.(); };
    };
    paint(); d.showModal();
  }
  return { open, on, temas, tema, banned, ahora, C };
})();
