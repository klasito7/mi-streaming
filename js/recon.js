/* =========================================================
   📺 Reconstrucción (True Crime): un caso contado día por día con lo que salió en los noticieros.
   Cada fecha junta qué pasó, los videos y las notas de ese día. "Ver todo en orden" pasa los videos del primero al último.
   Los datos los junta el robot (scripts/fetch-recon.mjs → recon.json y recon-ID.json). Podés sumar un caso con nombre y fecha.
   ========================================================= */
const Recon = (() => {
  let idx = null, idxAt = 0, sel = S.get('reconSel', ''), D = {}, orden = S.get('reconOrd', 'viejo'), abiertos = new Set(), sumar = false, el = null;
  const mios = () => (db.casos?.recon || []).map(c => ({ ...c, mio:1 }));
  const todos = () => [...mios(), ...RECON, ...CASOS.map(c => ({ ...c, desde:c.h[0][0], arch:1 }))];
  const caso = id => todos().find(c => c.id === id);
  const listo = c => !!idx?.c?.[c.id];
  const DIA = d => new Date(d).toLocaleDateString('en-CA', { timeZone:'America/Argentina/Buenos_Aires' });
  const fecha = (f, largo) => { const [a, m, d] = f.split('-'); const x = new Date(+a, m - 1, +d || 1, 12); if (!m) return a; return x.toLocaleDateString('es-AR', d ? { ...(largo ? { weekday:'long' } : {}), day:'numeric', month:'long', year:'numeric' } : { month:'long', year:'numeric' }); };
  const hm = s => s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const link = u => /^https?:\/\//.test(u) ? esc(u) : '#';
  const visible = () => el && el.isConnected && !el.hidden && Nav.current === 'truecrime' && !!$('rcCaso');
  async function traer(f) { const r = await fetch(REPO.data + f + '.json?t=' + Math.floor(Date.now() / 600e3)); if (!r.ok) throw r.status; return r.json(); }
  async function cargar(id) {
    if (!idx || Date.now() - idxAt > 10 * 60e3) { try { idx = await traer('recon'); idxAt = Date.now(); } catch { idx = idx || { c:{} }; } if (visible()) pinta(); }
    const c = caso(id); if (!c || !listo(c) || (D[id] && Date.now() - D[id].t < 10 * 60e3)) return;
    try { D[id] = { ...(await traer('recon-' + id)), t:Date.now() }; } catch { D[id] = { n:[], v:[], t:Date.now(), mal:1 }; }
    if (visible() && sel === id) pinta();
  }
  /* junta todo por día; si el caso lleva meses, lo que no cae en un momento importante se agrupa por mes; si lleva años, por año */
  function grupos(c, d) {
    const G = {}, H = c.h || [], fin = Math.max(...[...(d.n || []), ...(d.v || [])].map(x => Date.parse(x.d)), Date.parse(c.desde)), largo = fin - Date.parse(c.desde) > 60 * 864e5, anios = fin - Date.parse(c.desde) > 3 * 365 * 864e5;   // caso de años: lo suelto va por año de publicación
    const g = k => G[k] = G[k] || { f:k, h:[], v:[], n:[] };
    H.forEach(([f, t]) => g(f).h.push(t));
    const donde = x => { const k = DIA(x.d); if (!largo || G[k]) return k; const m = k.slice(0, 7); if (G[m]) return m;
      const cerca = H.map(h => h[0]).filter(f => f.length > 7 && f <= k && Date.parse(k) - Date.parse(f) <= 6 * 864e5).sort().pop(); return cerca || (anios ? k.slice(0, 4) : m); };
    (d.v || []).forEach(x => g(donde(x)).v.push(x)); (d.n || []).forEach(x => g(donde(x)).n.push(x));
    return Object.values(G).sort((a, b) => (a.f < b.f ? -1 : 1) * (orden === 'viejo' ? 1 : -1));
  }
  const video = x => `<button class="rcv" data-v="${esc(x.v)}" data-c="${esc(x.c)}"><span class="rcth" style="background-image:url('https://i.ytimg.com/vi/${esc(x.v)}/mqdefault.jpg')"><i>${hm(x.s)}</i></span><b>${esc(x.t)}</b><small>${esc(x.c)} · ${Date.now() - Date.parse(x.d) < 60 * 864e5 ? new Date(x.d).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' }) : new Date(x.d).toLocaleDateString('es-AR', { day:'numeric', month:'short', year:'numeric' })}</small></button>`;
  const nota = x => `<li><a href="${link(x.l)}" target="_blank" rel="noopener">${esc(x.t)}</a><small>${esc(x.s || '')}</small></li>`;
  function dia(g) {
    const ab = abiertos.has(g.f), nv = ab ? 99 : 4, nn = ab ? 99 : 4, mas = Math.max(0, g.v.length - nv) + Math.max(0, g.n.length - nn);
    return `<section class="rcd"><h3>${g.f.length < 7 && !g.h.length ? 'Publicado en ' + g.f : esc(fecha(g.f, true))}</h3>${g.h.map(t => `<p class="rch">${esc(t)}</p>`).join('')}
      ${g.v.length ? `<div class="rcvs">${g.v.slice(0, nv).map(video).join('')}</div>` : ''}
      ${g.n.length ? `<ul class="csnot">${g.n.slice(0, nn).map(nota).join('')}</ul>` : ''}
      ${mas ? `<button class="sm" data-mas="${g.f}">Ver ${mas} más</button>` : ''}</section>`;
  }
  /* todo lo que nombra la autopsia o una pericia, junto y sin buscarlo día por día */
  const FOR = /autopsia|necropsia|forens|pericia|perito|\badn\b|gen[eé]tic|toxicol[oó]gic|causa de (la )?muerte/i;
  function forense(d) {
    const v = (d.v || []).filter(x => FOR.test(x.t)).reverse(), n = (d.n || []).filter(x => FOR.test(x.t)).reverse(), ab = abiertos.has('for'), nv = ab ? 99 : 4, nn = ab ? 99 : 5, mas = Math.max(0, v.length - nv) + Math.max(0, n.length - nn);
    return v.length + n.length ? `<section class="rcfor"><h3>Autopsia y pericias en los medios</h3>${v.length ? `<div class="rcvs">${v.slice(0, nv).map(video).join('')}</div>` : ''}${n.length ? `<ul class="csnot">${n.slice(0, nn).map(x => nota({ ...x, s:(x.s ? x.s + ' · ' : '') + fecha(DIA(x.d)) })).join('')}</ul>` : ''}${mas ? `<button class="sm" data-mas="for">Ver ${mas} más</button>` : ''}</section>` : '';
  }
  function pinta() {
    if (!el) return; const T = todos(), c = caso(sel) || RECON[0], d = D[c.id]; sel = c.id;
    const op = (l, t) => l.length ? `<optgroup label="${t}">${l.map(x => `<option value="${esc(x.id)}" ${x.id === c.id ? 'selected' : ''}>${esc(x.n)} (${x.desde.slice(0, 4)})${idx && !listo(x) ? ' · en espera' : ''}</option>`).join('')}</optgroup>` : '';
    const nv = d?.v?.length || 0, nn = d?.n?.length || 0;
    el.innerHTML = `<div class="cshead"><h2>Reconstrucción en los noticieros</h2><p>Cada caso, día por día, con los videos y las notas de ese momento.</p></div>
      <div class="csctl"><select id="rcCaso" aria-label="Caso">${op(T.filter(x => x.mio), 'Los que agregaste')}${op(T.filter(x => !x.mio && !x.arch), 'De estos días')}${op(T.filter(x => x.arch).sort((a, b) => a.desde < b.desde ? 1 : -1), 'Archivo')}</select><button id="rcSumar" aria-expanded="${sumar}">＋ Sumar un caso</button></div>
      ${sumar ? `<form id="rcForm" class="rcform"><label>Nombre, como lo dicen en los títulos<input id="rcN" required minlength="5" maxlength="60" placeholder="Ej: Facundo Herrera"></label><label>Lugar<input id="rcL" maxlength="60" placeholder="Ej: Tigre"></label><label>Desde qué día<input id="rcF" type="date" required max="${DIA(Date.now())}"></label><button class="pri">Sumar</button></form>` : ''}
      <article class="rccaso"><h2>${esc(c.n)}</h2><p class="mut">${esc([c.l, 'desde el ' + fecha(c.desde)].filter(Boolean).join(' · '))}</p>${c.r ? `<p>${esc(c.r)}</p>` : ''}${c.y ? `<p><b>Cómo está:</b> ${esc(c.y)}${c.al ? ` <span class="mut">(revisado el ${fecha(c.al)})</span>` : ''}</p>` : ''}
        ${Claves.html(c)}${c.p ? `<h4>La prueba</h4><p>${esc(c.p)}</p>` : ''}
        <div class="csbt">${nv ? `<button class="pri" id="rcTodo">▶ Ver los ${nv} videos en orden</button>` : ''}${nv + nn ? `<button id="rcOrd">${orden === 'viejo' ? '⇅ Ver lo último primero' : '⇅ Ver desde el principio'}</button>` : ''}${c.arch ? `<button id="rcFicha">🗂️ Ver ficha</button>` : ''}${c.mio ? '<button id="rcBorrar">Quitar caso</button>' : ''}</div></article>
      ${!idx ? '<p class="mut">Cargando…</p>' : !listo(c) ? `<p class="mut">El robot todavía no armó este caso.${c.arch ? ' Los del Archivo se van sumando de a pocos por día.' : ' Tarda hasta una hora.'}</p>` : !d ? '<p class="mut">Cargando videos y notas…</p>' : nv + nn ? '' : '<p class="mut">No encontré videos ni notas de este caso con esas fechas.</p>'}
      ${forense(d || {})}
      ${nv + nn ? '<h2 class="rch2">Día por día</h2>' : ''}${grupos(c, d || {}).map(dia).join('')}
      ${c.s?.length ? `<p class="csf mut">Fuentes del resumen: ${c.s.map(s => `<a href="${link(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join('')}</p>` : ''}
      <p class="mut cspie">Videos y notas se juntan solos por el nombre del caso en el título: puede colarse alguno que no corresponda. Una persona imputada no es culpable mientras no haya condena.</p>`;
    const on = (id, f) => { if ($(id)) $(id).onclick = f; };
    $('rcCaso').onchange = e => ir(e.target.value);
    on('rcSumar', () => { sumar = !sumar; pinta(); if (sumar) $('rcN').focus(); });
    if ($('rcForm')) $('rcForm').onsubmit = e => { e.preventDefault(); const n = $('rcN').value.trim(), f = $('rcF').value; if (n.length < 5 || !f) return;
      const id = 'm-' + norm(n).replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '-' + f.slice(2, 4); db.casos = db.casos || {}; db.casos.recon = [{ id, n, l:$('rcL').value.trim(), desde:f, k:[n] }, ...(db.casos.recon || []).filter(x => x.id !== id)].slice(0, 40); save(); sumar = false; ir(id);
      toast('<b>📺 Caso sumado</b><small>El robot junta los videos y las notas en la próxima pasada, hasta una hora.</small>', { ms:5000 }); };
    on('rcTodo', () => { const v = d.v.map(x => x.v); Player.play({ uid:'rc_' + c.id, platform:'youtube', ref:{ video:v[0], more:v.slice(1) }, name:c.n + ' en los noticieros', noResume:true }); });
    on('rcOrd', () => { orden = orden === 'viejo' ? 'nuevo' : 'viejo'; S.set('reconOrd', orden); pinta(); });
    on('rcFicha', () => Casos.abrir(c.id));
    on('rcBorrar', () => { db.casos.recon = db.casos.recon.filter(x => x.id !== c.id); save(); ir(RECON[0].id); });
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => Player.play({ uid:'rcv_' + b.dataset.v, platform:'youtube', ref:{ video:b.dataset.v }, name:b.dataset.c }));
    el.querySelectorAll('[data-mas]').forEach(b => b.onclick = () => { abiertos.add(b.dataset.mas); pinta(); });
  }
  function ir(id) { sel = id; S.set('reconSel', id); abiertos.clear(); pinta(); cargar(id); }
  function render(donde) { el = donde; if (!caso(sel)) sel = (mios()[0] || RECON[0]).id; pinta(); cargar(sel); }
  return { render, elegir(id) { sel = id; S.set('reconSel', id); abiertos.clear(); } };
})();
