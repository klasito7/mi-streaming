/* 🗞️ Novedades: las noticias de FUNVS, mes por mes. Los datos están en js/novedades-data.js. */
const Novedades = (() => {
  let mes = '', tema = '', q = '', visto = null;
  const MES = k => { const s = new Date(k + '-15T12:00:00').toLocaleDateString('es-AR', { month:'long', year:'numeric' }).replace(' de ', ' '); return s[0].toUpperCase() + s.slice(1); };
  const DIA = f => { const s = new Date(f + 'T12:00:00').toLocaleDateString('es-AR', { weekday:'long', day:'numeric' }); return s[0].toUpperCase() + s.slice(1); };
  const meses = () => [...new Set(NOVEDADES.map(x => x[0].slice(0, 7)))].sort().reverse(), temas = () => [...new Set(NOVEDADES.map(x => x[1]))].filter(t => t !== 'FUNVS').sort();
  const nota = ([f, t, n, d, s], i) => `<article class="nv${i ? '' : ' nv1'}"><p class="nvt">${esc(t)}${f > visto ? '<b>Nuevo</b>' : ''}</p><h4>${esc(n)}</h4><p>${esc(d)}</p>${s && s !== 'novedades' ? `<button class="sm" data-ir="${s}" aria-label="Abrir ${esc(n)}">Abrir</button>` : ''}</article>`;
  function lista() {
    const ms = meses(), w = norm(q), l = NOVEDADES.filter(x => (!tema || x[1] === tema) && (w ? norm(x.slice(1, 4).join(' ')).includes(w) : x[0].startsWith(mes)));   // buscando, mira todos los meses
    const el = document.querySelector('#v-novedades .nvl'); if (!el) return;
    el.innerHTML = l.length ? ms.filter(m => l.some(x => x[0].startsWith(m))).map(m => { const lm = l.filter(x => x[0].startsWith(m)), ds = [...new Set(lm.map(x => x[0]))].sort().reverse();
      return `<section><h3 class="nvm">${MES(m)} <small>${lm.length} ${lm.length === 1 ? 'novedad' : 'novedades'}</small></h3>${ds.map(d => `<div class="nvd"><h5>${DIA(d)}</h5><div class="nvg">${lm.filter(x => x[0] === d).map(nota).join('')}</div></div>`).join('')}</section>`; }).join('') : '<p class="mut">No hay novedades con eso. Probá con otra palabra u otro tema.</p>';
    el.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => Nav.go(b.dataset.ir)); }
  function render() {
    const ms = meses(); if (!ms.includes(mes)) mes = ms[0]; if (visto === null) { visto = S.get('novVisto', '') || NOVEDADES[0][0]; S.set('novVisto', NOVEDADES[0][0]); }   // "Nuevo": lo que salió desde la última vez que entraste
    const v = $('v-novedades');
    v.innerHTML = `<div class="nvbar"><div class="tabs">${ms.map(m => `<button data-m="${m}" class="${m === mes ? 'on' : ''}">${MES(m)}</button>`).join('')}</div><select aria-label="Tema"><option value="">Todos los temas</option>${temas().map(t => `<option ${t === tema ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><input type="search" placeholder="Buscar en todos los meses" aria-label="Buscar novedades" value="${esc(q)}"></div><div class="nvl"></div>`;
    v.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mes = b.dataset.m; q = ''; render(); v.querySelector(`[data-m="${mes}"]`).focus(); }); v.querySelector('select').onchange = e => { tema = e.target.value; lista(); }; v.querySelector('input').oninput = e => { q = e.target.value; lista(); }; lista(); }
  return { render };
})();
