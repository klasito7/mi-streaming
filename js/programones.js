/* =========================================================
   🏆 Top Programones: el ranking de los programas enteros que fueron un golazo.
   Se anotan como los Momentos (botón en el video, dentro de ⭐ o a mano) y se ordenan por puesto.
   El orden de db.programones ES el ranking.
   ========================================================= */
const Programones = (() => {
  let cur = null;      // el que se está anotando o editando
  const L = () => db.programones || (db.programones = []);
  const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fecha = f => { const [y, m, d] = String(f || '').split('-').map(Number); return d ? new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday:'short', day:'numeric', month:'short', year:'numeric' }) : ''; };
  const ytId = u => (String(u || '').match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/) || [])[1] || null;
  const okUrl = u => /^https?:\/\//i.test(u) ? u : u && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(u) ? 'https://' + u : '';
  const thumb = p => p.vid ? `https://i.ytimg.com/vi/${p.vid}/mqdefault.jpg` : p.thumb || '';

  // m: lo mismo que arma Momentos (canal, título, video…), pero acá se guarda el programa entero, no el minuto
  function fromMoment(m) {
    let name = '';
    try {
      const c = m.chan && db.chans.find(x => x.uid === m.chan), live = c && (Canales.status[c.uid] || {}).st === 'live';
      name = (live ? Guia.nowNext(c).now?.name : m.kind === 'radio' && Radio.current ? RadioGrilla.nowNext(Radio.current).now?.name : '') || '';
    } catch {}
    const url = m.vid && m.kind !== 'musica' ? `https://www.youtube.com/watch?v=${m.vid}` : m.url || '';
    return { name:name || m.title || m.src || '', sub:name && m.title && norm(m.title) !== norm(name) ? m.title : '', src:m.src || '', kind:m.kind, vid:m.vid || null, thumb:m.thumb || '', url, date:hoy() };
  }
  function capture(source) {
    const m = Momentos.from(source);
    if (!m) { toast('<b>No hay nada puesto para anotar</b>', { cls:'info', ms:3000 }); return; }
    openFrom(m);
  }
  function openFrom(m) {
    const p = fromMoment(m), ya = p.vid && L().find(x => x.vid === p.vid && x.date === p.date);
    ya ? open(ya) : open(p);
  }
  function open(p = {}) {
    const isNew = !p.id, n = L().length + (isNew ? 1 : 0), pos = isNew ? n : L().findIndex(x => x.id === p.id) + 1;
    cur = { date:hoy(), ...p };
    $('tpH').textContent = isNew ? '🏆 Anotar programón' : '🏆 Editar programón';
    $('tpName').value = cur.name || ''; $('tpSrc').value = cur.src || ''; $('tpDate').value = cur.date || ''; $('tpNote').value = cur.note || ''; $('tpUrl').value = cur.url || '';
    $('tpPos').innerHTML = Array.from({ length:n }, (_, i) => { const o = L().filter(x => x.id !== p.id)[i]; return `<option value="${i}">N° ${i + 1}${o ? ` (antes de ${esc(o.name.slice(0, 34))})` : n > 1 ? ' (último)' : ''}</option>`; }).join('');
    $('tpPos').value = pos - 1;
    $('tpChans').innerHTML = [...new Set([...L().map(x => x.src), ...db.chans.map(c => c.name)].filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('');
    $('dlgTopProg').showModal();
    setTimeout(() => $(isNew && cur.name ? 'tpNote' : 'tpName').focus(), 50);
  }
  function saveIt() {
    if (!cur) return;
    const name = $('tpName').value.trim(); if (!name) { $('tpName').focus(); return; }
    const raw = $('tpUrl').value.trim(), url = okUrl(raw);
    if (raw && !url) { toast('<b>Ese link no parece válido</b><small>Tiene que empezar con https://</small>', { cls:'info', ms:3500 }); $('tpUrl').focus(); return; }
    const isNew = !cur.id, vid = ytId(url);
    const p = { ...cur, id:cur.id || uid(), at:cur.at || new Date().toISOString(), name, src:$('tpSrc').value.trim(), date:$('tpDate').value, note:$('tpNote').value.trim(), url, vid, thumb:url === (cur.url || '') ? cur.thumb || '' : '' };
    const rest = L().filter(x => x.id !== p.id), i = Math.min(+$('tpPos').value || 0, rest.length);
    rest.splice(i, 0, p); db.programones = rest;
    save(); cur = null; $('dlgTopProg').close();
    if (isNew) toast(`<b>🏆 Programón anotado: N° ${i + 1}</b><small>Lo encontrás en Mi día → Programones.</small>`, { cls:'info', ms:3500, onclick:() => Nav.go('programones') });
    if (Nav.current === 'programones') render();
  }
  function move(id, d) {
    const a = [...L()], i = a.findIndex(x => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; db.programones = a; save(); render();
    document.querySelector(`#v-programones [data-${d < 0 ? 'up' : 'dn'}="${id}"]`)?.focus();   // con el control de la tele, el foco sigue al programa
  }
  const line = (p, i) => `${i + 1}. ${p.name}${p.src && norm(p.src) !== norm(p.name) ? ' — ' + p.src : ''}${p.date ? ' (' + fecha(p.date) + ')' : ''}${p.note ? '\n   “' + p.note + '”' : ''}${p.url ? '\n   ' + p.url : ''}`;
  const topText = () => '🏆 TOP PROGRAMONES\n\n' + L().map(line).join('\n');

  function render() {
    const v = $('v-programones'), l = L(), on = AudioMgr.active && AudioMgr.active !== 'music';
    v.innerHTML = `
      <div class="subbar pgbar"><button class="pri" data-new>＋ Anotar programón</button>${on ? '<button data-now>🏆 Lo que estoy viendo</button>' : ''}<span class="sp"></span>
        ${l.length ? `<button data-copyall>Copiar el top</button>` : ''}</div>
      ${l.length ? `<h2 class="sec">🏆 Top Programones</h2><div class="mmlist">${l.map((p, i) => `
        <div class="mm pg${i < 3 ? ' pgtop pg' + (i + 1) : ''}">
          <div class="pgn">${i + 1}</div>
          ${thumb(p) ? `<div class="mmth" style="background-image:url('${esc(thumb(p))}')"></div>` : `<div class="mmth ic">${p.kind === 'radio' ? '📻' : '🏆'}</div>`}
          <div class="mmb"><b>${esc(p.name)}</b>${p.sub ? `<div class="mut" style="font-size:13px">${esc(p.sub)}</div>` : ''}
            ${p.note ? `<div class="mmnote">“${esc(p.note)}”</div>` : ''}
            <div class="mut" style="font-size:12px">${[p.src && norm(p.src) !== norm(p.name) ? esc(p.src) : '', fecha(p.date)].filter(Boolean).join(' · ')}</div>
            <div class="mmbtn">
              ${p.vid && p.kind !== 'musica' ? `<button class="sm pri" data-play="${p.id}">▶ Ver</button>` : ''}
              ${p.url ? `<a class="sm lnk" href="${esc(p.url)}" target="_blank" rel="noopener">Abrir ↗</a>` : ''}
              <button class="sm" data-up="${p.id}" title="Subir un puesto" ${i ? '' : 'disabled'}>▲</button><button class="sm" data-dn="${p.id}" title="Bajar un puesto" ${i < l.length - 1 ? '' : 'disabled'}>▼</button>
              <button class="sm" data-ed="${p.id}">Editar</button>
              <button class="sm" data-del="${p.id}" title="Borrar">✕</button>
            </div></div></div>`).join('')}</div>`
      : `<div class="empty">Todavía no anotaste ningún programón.<br>Mientras mirás algo, tocá <b>🏆 Programón</b> abajo del video (o <b>⭐</b> y después <b>🏆 Es un programón</b>), o anotá uno a mano con <b>＋ Anotar programón</b>.</div>`}`;
    const by = id => L().find(x => x.id === id), each = (a, f) => v.querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => f(b.dataset[a], b));
    each('new', () => open()); each('now', () => capture(AudioMgr.active));
    each('copyall', async (_, b) => { try { await navigator.clipboard.writeText(topText()); b.textContent = '¡Copiado!'; } catch { b.textContent = 'No se pudo'; } });
    each('up', id => move(id, -1)); each('dn', id => move(id, 1)); each('ed', id => open(by(id)));
    each('del', (id, b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Borrar?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = '✕'; } }, 3000); return; } db.programones = L().filter(x => x.id !== id); save(); render(); });
    each('play', id => { const p = by(id); Player.play({ uid:'pg_' + p.id, platform:'youtube', ref:{ video:p.vid }, name:p.src || p.name }, { start:0 }); });
  }
  function init() {
    document.body.insertAdjacentHTML('beforeend', `
      <dialog id="dlgTopProg"><h3 id="tpH"></h3>
        <label for="tpName">Programa</label><input id="tpName" placeholder="Ej: el programa del regreso, la final, el de los invitados…">
        <div class="pgrow"><div><label for="tpSrc">Canal o radio</label><input id="tpSrc" list="tpChans" autocomplete="off"><datalist id="tpChans"></datalist></div><div><label for="tpDate">Fecha</label><input id="tpDate" type="date"></div></div>
        <label for="tpNote">¿Por qué fue un programón? (opcional)</label><input id="tpNote">
        <label for="tpUrl">Link (opcional)</label><input id="tpUrl" inputmode="url" placeholder="https://youtube.com/…">
        <label for="tpPos">Puesto en el top</label><select id="tpPos"></select>
        <div class="btns"><span class="sp"></span><button id="tpCancel">Cancelar</button><button class="pri" id="tpSave">Guardar</button></div></dialog>`);
    $('tpCancel').onclick = () => { cur = null; $('dlgTopProg').close(); };
    $('tpSave').onclick = saveIt;
    ['tpName', 'tpSrc', 'tpNote', 'tpUrl'].forEach(i => $(i).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); saveIt(); } });
    onChange(() => { if (Nav.current === 'programones') render(); });
  }
  return { init, render, capture, openFrom };
})();
