/* =========================================================
   🔢 Segunda grilla de canales, ordenada como el viejo Multicanal / Cablevisión básico:
   bloques por categoría (noticieros desde el 1, fútbol desde el 17, documentales en los 50, música en los 80…)
   y, dentro de cada bloque, los canales corridos. La otra grilla (DirecTV: cada canal con su número, c.num) no se toca.
   db.grilla = 'dtv' | 'cv'  ·  db.cv = { cats:[{ id:categoría, from:número donde arranca }], ord:[uid…] }
   Los números no se guardan: salen de esos dos datos, así un canal nuevo entra solo al final de su bloque.
   ========================================================= */
const Cable = (() => {
  // dónde arranca cada categoría si todavía no lo elegiste: calcado de la grilla de Cablevisión Clásico de septiembre de 2012
  // (2 noticieros, 8 aire, 16 deportes, 21 chicos, 33 cine y series → ahora streamers, 55 cocina y estilo, 61 documentales, 70 música, 74 el resto)
  const GUESS = [[/notici|news|politic|actualidad/, 2], [/music|banda|lofi|recital/, 70], [/docu|cienc|histori|naturale|viaje|campo/, 61], [/\baire\b|abierta/, 8],
    [/futbol|velez|deport|motor|\bf1\b|\bnba\b|basquet|boxeo|tenis/, 16], [/chicos|infantil|dibujo|anime/, 21], [/cocina|moda|estilo|cultura/, 55], [/cine|serie|peli|humor|novela/, 45], [/stream|twitch|kick|gam|juego/, 33]];
  const guess = k => k ? (GUESS.find(([r]) => r.test(norm(k))) || [0, 74])[1] : 80;

  /** Arma los bloques: [{ id, from (pedido), start (real), end, list }]. Si un bloque no entra, empuja al siguiente. */
  function build(chans, cats, cv) {
    const catOf = c => cats.includes(c.cat) ? c.cat : '';
    const ids = [...cats, ...(chans.some(c => !catOf(c)) ? [''] : [])], seen = new Set(), B = [];
    (cv?.cats || []).forEach(x => { if (x && ids.includes(x.id) && !seen.has(x.id)) { seen.add(x.id); B.push({ id:x.id, from:+x.from || 1 }); } });
    ids.forEach(id => { if (!seen.has(id)) B.push({ id, from:guess(id) }); });
    B.sort((a, b) => a.from - b.from);
    const pos = new Map((cv?.ord || []).map((u, i) => [u, i])), P = c => pos.has(c.uid) ? pos.get(c.uid) : 1e6;
    let next = 1;
    B.forEach(b => {
      b.list = chans.filter(c => catOf(c) === b.id).sort((x, y) => P(x) - P(y) || (+x.num || 9999) - (+y.num || 9999));
      b.start = Math.max(b.from, next); b.end = b.start + b.list.length - 1;
      if (b.list.length) next = b.end + 1;
    });
    return B;
  }
  const on = () => db.grilla === 'cv';
  // se calcula una sola vez por tanda de dibujo (se pide el número de cada tarjeta)
  let memo = null;
  function cur() {
    if (!memo) {
      const B = build(db.chans, db.cats, db.cv), n = new Map(); B.forEach(b => b.list.forEach((c, i) => n.set(c.uid, b.start + i)));
      memo = { B, n }; setTimeout(() => { memo = null; }, 0);
    }
    return memo;
  }
  const reset = () => { memo = null; };
  const num = c => cur().n.get(c.uid);
  const cats = () => cur().B.map(b => b.id).filter(Boolean);
  const rename = (a, b) => { (db.cv?.cats || []).forEach(x => { if (x.id === a) x.id = b; }); reset(); };

  /* ---------- Editor: categorías de izquierda a derecha, canales de arriba para abajo ---------- */
  const PC = { youtube:'var(--yt)', twitch:'var(--tw)', kick:'var(--kick)' };
  const label = id => id || 'Sin categoría';
  /** work = copia de los canales que se está editando · cv = copia de db.cv · changed() avisa que hubo cambios */
  function editor(el, work, cv, changed) {
    let flash = [], msg = '', drag = null;
    const blocks = () => build(work.filter(w => !w.del), db.cats, cv);
    const keep = B => { cv.cats = B.map(b => ({ id:b.id, from:b.from })); cv.ord = B.flatMap(b => b.list.map(w => w.uid)); changed(); };
    // los lugares quedan fijos (1, 17, 50…) y las categorías se corren de lugar
    function moveCat(i, j) {
      const B = blocks(); if (j < 0 || j >= B.length || i === j) return;
      const froms = B.map(b => b.from), [x] = B.splice(i, 1); B.splice(j, 0, x); B.forEach((b, k) => { b.from = froms[k]; });
      flash = ['c:' + x.id]; keep(B); paint('c:' + x.id);
    }
    function setFrom(id, v) {
      const B = blocks(), b = B.find(x => x.id === id), n = Math.max(1, Math.min(900, Math.round(v) || 0)); if (!Math.round(v)) return paint();
      b.from = n; B.sort((p, q) => p.from - q.from); keep(B);
      const s = blocks().find(x => x.id === id).start;
      msg = s !== n ? `El ${n} ya está ocupado por otra categoría: ${label(id)} arranca en el ${s}.` : '';
      flash = ['c:' + id]; paint('c:' + id);
    }
    function moveChan(u, id, i) {
      const w = work.find(x => x.uid === u); if (!w) return;
      const B = blocks(); B.forEach(b => { b.list = b.list.filter(x => x !== w); });
      w.cat = id; const b = B.find(x => x.id === id);
      if (b) b.list.splice(Math.max(0, Math.min(b.list.length, i)), 0, w); else cv.ord = (cv.ord || []).filter(x => x !== u);   // "Sin categoría" recién aparece
      keep(B); flash = [u]; paint(u);
    }
    function paint(show) {
      const strip0 = el.querySelector('.cvcols'), left = strip0?.scrollLeft || 0, tops = {};
      el.querySelectorAll('.cvcol').forEach(c => { tops[c.dataset.c] = c.querySelector('.cvlist').scrollTop; });
      const B = blocks();
      el.innerHTML = `<div class="cvnav">${B.map(b => `<button data-go="${esc(b.id)}"><b>${b.start}</b> ${esc(label(b.id))}</button>`).join('')}</div>
        <div class="cvcols">${B.map((b, i) => `<section class="cvcol ${flash.includes('c:' + b.id) ? 'flash' : ''}" data-c="${esc(b.id)}">
          <header draggable="true"><div class="cvt"><button class="sm" data-k="l" ${i ? '' : 'disabled'} title="Mover la categoría a la izquierda">◀</button><b title="${esc(label(b.id))}">${esc(label(b.id))}</b><button class="sm" data-k="r" ${i < B.length - 1 ? '' : 'disabled'} title="Mover la categoría a la derecha">▶</button></div>
            <div class="cvf">Desde el <input type="number" min="1" max="900" value="${b.start}" data-k="from" aria-label="Número donde arranca ${esc(label(b.id))}"> <span>${b.list.length ? `hasta el ${b.end}` : 'sin canales'}</span></div></header>
          <div class="cvlist">${b.list.map((w, j) => `<div class="cvrow ${flash.includes(w.uid) ? 'flash' : ''}" data-u="${esc(w.uid)}">
            <span class="cvh" draggable="true" title="Arrastrá para mover">☰</span><input class="cvn" type="number" value="${b.start + j}" data-k="num" aria-label="Número de ${esc(w.name)}">
            <span class="dot" style="background:${PC[w.platform]}"></span><input class="cvname" value="${esc(w.name)}" data-k="name" aria-label="Nombre del canal">
            <button class="sm" data-k="up" ${j ? '' : 'disabled'} title="Subir">▲</button><button class="sm" data-k="dn" ${j < b.list.length - 1 ? '' : 'disabled'} title="Bajar">▼</button>
            <label class="cvmv" title="Pasar a otra categoría">⇄<select data-k="cat" title="Pasar a otra categoría" aria-label="Categoría de ${esc(w.name)}">${[...db.cats, ''].map(k => `<option value="${esc(k)}" ${k === b.id ? 'selected' : ''}>${esc(label(k))}</option>`).join('')}</select></label>
            <button class="sm" data-k="del" title="Borrar">✕</button></div>`).join('') || '<div class="cvempty">Soltá un canal acá</div>'}</div></section>`).join('')}</div>
        <div class="msg err">${esc(msg)}</div>`;
      msg = '';
      const strip = el.querySelector('.cvcols'), col = id => strip.querySelector(`.cvcol[data-c="${CSS.escape(id)}"]`);
      const toCol = (c, smooth) => { const l = c.offsetLeft - strip.offsetLeft; strip.scrollTo({ left:l, behavior:smooth ? 'smooth' : 'instant' }); };
      strip.scrollTo({ left, behavior:'instant' });
      el.querySelectorAll('.cvcol').forEach(c => { c.querySelector('.cvlist').scrollTop = tops[c.dataset.c] || 0; });
      if (show) {   // deja a la vista lo que moviste
        const t = show.startsWith('c:') ? col(show.slice(2)) : strip.querySelector(`[data-u="${CSS.escape(show)}"]`), c = t?.closest('.cvcol');
        if (c) {
          const a = c.getBoundingClientRect(), s = strip.getBoundingClientRect(); if (a.left < s.left - 2 || a.right > s.right + 2) toCol(c);
          if (t !== c) { const li = c.querySelector('.cvlist'), r = t.getBoundingClientRect(), v = li.getBoundingClientRect(); if (r.top < v.top) li.scrollTop -= v.top - r.top + 6; else if (r.bottom > v.bottom) li.scrollTop += r.bottom - v.bottom + 6; }
        }
      }
      el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => toCol(col(b.dataset.go), true));
      el.querySelectorAll('.cvcol').forEach((c, i) => {
        const b = B[i], h = c.querySelector('header'), K = k => h.querySelector(`[data-k="${k}"]`);
        K('l').onclick = () => { moveCat(i, i - 1); refocus('c:' + b.id, 'l'); }; K('r').onclick = () => { moveCat(i, i + 1); refocus('c:' + b.id, 'r'); };
        K('from').onchange = e => setFrom(b.id, +e.target.value);
        K('from').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
        h.ondragstart = e => { if (e.target.closest('input')) { e.preventDefault(); return; } drag = { c:i }; e.dataTransfer.setData('text/plain', 'cat'); c.classList.add('drag'); };
        c.ondragend = () => { drag = null; el.querySelectorAll('.drag,.over').forEach(x => x.classList.remove('drag', 'over')); };
        c.ondragover = e => { if (!drag) return; e.preventDefault(); el.querySelectorAll('.over').forEach(x => x.classList.remove('over')); (drag.u && e.target.closest('.cvrow') || c).classList.add('over'); };
        c.ondrop = e => { if (!drag) return; e.preventDefault(); const d = drag; drag = null;
          if (d.u == null) return moveCat(d.c, i);
          const r = e.target.closest('.cvrow'); moveChan(d.u, b.id, r ? b.list.findIndex(w => w.uid === r.dataset.u) : b.list.length); };
        c.querySelectorAll('.cvrow').forEach((r, j) => {
          const w = b.list[j], R = k => r.querySelector(`[data-k="${k}"]`);
          r.querySelector('.cvh').ondragstart = e => { drag = { u:w.uid }; e.dataTransfer.setData('text/plain', w.uid); e.stopPropagation(); r.classList.add('drag'); };
          R('name').oninput = e => { w.name = e.target.value; };
          R('up').onclick = () => { moveChan(w.uid, b.id, j - 1); refocus(w.uid, 'up'); }; R('dn').onclick = () => { moveChan(w.uid, b.id, j + 1); refocus(w.uid, 'dn'); };
          R('cat').onchange = e => moveChan(w.uid, e.target.value, 1e6);
          R('del').onclick = () => { w.del = true; flash = []; paint(); changed(); };
          R('num').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
          R('num').onchange = e => { const n = Math.round(+e.target.value); if (!n) return paint();
            if (n < b.start || n > b.end) msg = `${label(b.id)} va del ${b.start} al ${b.end}. Para usar otros números, cambiá desde dónde arranca la categoría.`;
            moveChan(w.uid, b.id, n - b.start); };
        });
      });
    }
    // con el control de la tele o el teclado se sigue apretando el mismo botón
    const refocus = (show, k) => { const t = show.startsWith('c:') ? el.querySelector(`.cvcol[data-c="${CSS.escape(show.slice(2))}"] header`) : el.querySelector(`[data-u="${CSS.escape(show)}"]`), f = t?.querySelector(`[data-k="${k}"]`); (f && !f.disabled ? f : t?.querySelector('button:not([disabled])'))?.focus({ preventScroll:true }); };
    return { paint };
  }
  return { on, blocks:() => cur().B, num, cats, build, rename, reset, editor };
})();
