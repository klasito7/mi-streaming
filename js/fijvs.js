/* 🎯 FIJVS dentro de FUNVS: la app (repo Fijvs) en Deportes, la tarjeta "¿Ya elegiste tus picks?" en Ahora y la sincronización.
   Reemplaza a la pantalla del Prode: lo que habías pronosticado ahí pasa a FIJVS (una sola vez por partido). */
const Fijvs = (() => {
  let frame = null, items = [], live = new Map(), busy = false;
  /* ---------- sincronización: localStorage 'fijvs' ↔ db.fijvs ---------- */
  function delProde() {
    const p = {};
    Object.values(db.prode?.preds || {}).forEach(x => {
      const ok = x.h !== '' && x.a !== '' && x.h != null && x.a != null, r = db.prode.res?.[x.id];
      if (!ok && !x.ph && !x.pa) return;
      p[x.id] = { id:x.id, sp:'futbol', p:'soccer/arg.1', date:x.date, comp:'Liga Profesional', h:x.home, a:x.away, ...(ok ? { w:+x.h > +x.a ? 'h' : +x.h < +x.a ? 'a' : 'd', hs:+x.h, as:+x.a } : {}), ph:x.ph || null, pa:x.pa || null, u:1, ...(r ? { r:{ hs:r.hs, as:r.as, sc:r.sc || [], names:r.names || [] } } : {}) };
    });
    return { v:1, p };
  }
  function sync() {
    const l = Fij.load(), m = Fij.merge(Fij.merge(l, db.fijvs), delProde()), s = JSON.stringify(m);
    if (s !== JSON.stringify(l)) Fij.store(m);
    if (hJ(m) !== hJ(db.fijvs)) { db.fijvs = m; save(); return true; }
    return false;
  }
  /* ---------- tarjeta de Ahora ---------- */
  const pend = () => { const P = Fij.load().p; return items.filter(x => Fij.day(x.start) === Fij.day(Date.now()) && Date.parse(x.start) > Date.now() && !Fij.vivo(P[Fij.idOf(x)])); };
  const pending = () => pend().filter(Fij.esFav).length;   // el numerito del menú: solo los tuyos (todos serían decenas)
  const falta = t => { const m = Math.max(1, Math.round((Date.parse(t) - Date.now()) / 60e3)); return m < 60 ? `en ${m} min` : `a las ${Fij.hour(t)}`; };
  const va = p => p.w === 'd' ? 'empate' : p.w === 'h' ? p.h : p.w === 'a' ? p.a : 'goleador';
  function html() {
    const hoy = Fij.day(Date.now()), ayer = Fij.day(Date.now() - 864e5), no = Fij.sinSpoiler(), L = Fij.lista(db.fijvs), out = [];
    const jg = L.filter(p => { const e = live.get(p.id); return !p.r && !no.has(p.id) && e?.state === 'in'; });
    jg.slice(0, 3).forEach(p => { const e = live.get(p.id), rv = Fij.alReves(p, e), h = rv ? e.as : e.hs, a = rv ? e.hs : e.as, w = h > a ? 'h' : h < a ? 'a' : 'd';
      out.push(`<div class="fjr"><i class="fjl">VIVO</i><span><b>${esc(p.h)} ${h} - ${a} ${esc(p.a)}</b><small>${esc(e.reloj)}${p.w ? ` · vas con ${esc(va(p))}: ${p.w === w ? 'viene bien ✅' : 'por ahora no'}` : ''}</small></span></div>`); });
    L.filter(p => Fij.day(p.date) === hoy && Date.parse(p.date) > Date.now()).sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).slice(0, 2)
      .forEach(p => out.push(`<div class="fjr"><i>${Fij.hour(p.date)}</i><span><b>${esc(p.h)} - ${esc(p.a)}</b><small>${p.w ? 'Vas con ' + esc(va(p)) + ' · ' : ''}arranca ${falta(p.date)}</small></span></div>`));
    const an = new Date().getHours() < 14 ? L.filter(p => p.w && p.r && !p.r.nul && !no.has(p.id) && [ayer, hoy].includes(Fij.day(p.date)) && Date.parse(p.date) > Date.now() - 30 * 3600e3) : [];
    const bien = an.filter(p => Fij.score(p).ok).length;
    const f = pend().sort((a, b) => Fij.esFav(b) - Fij.esFav(a) || (b.sport === 'baloncesto') - (a.sport === 'baloncesto') || Date.parse(a.start) - Date.parse(b.start));
    if (!out.length && !an.length && !f.length) return '';
    return `<h2 class="sec">🎯 FIJVS</h2><div class="fjc">${an.length ? `<div class="fjr"><i>Anoche</i><span><b>Acertaste ${bien} de ${an.length}${bien ? ' ✅' : ''}</b></span></div>` : ''}${out.join('')}
      ${f.length ? `<div class="fjq">Hoy ${f.length === 1 ? 'juega' : 'juegan'} ${f.slice(0, 2).map(x => `<b>${esc(x.home)} - ${esc(x.away)}</b> (${Fij.hour(x.start)})`).join(f.length > 2 ? ', ' : ' y ')}${f.length > 2 ? ` y ${f.length - 2} más` : ''}. ¿Ya elegiste tus picks?</div>` : ''}
      <button class="pri" data-fj>${f.length ? 'Elegir mis picks' : 'Abrir FIJVS'}</button></div>`;
  }
  Inicio.add({ id:'fijvs', order:15, html, bind(el) { el.querySelector('[data-fj]')?.addEventListener('click', () => Nav.go('prode')); } });
  async function tick() {
    if (busy || document.hidden || (Lite.on && Lite.busy())) return; busy = true;
    try {
      const n0 = items.length; items = ((await Fij.agenda()).items || []).filter(Fij.sirve);
      const cerro = await Fij.resolver(); sync();
      const J = Fij.lista().filter(p => p.p && !p.r && Date.parse(p.date) < Date.now() && Date.parse(p.date) > Date.now() - 4 * 3600e3); if (J.length || live.size) live = await Fij.boards(J);
      if ((cerro || !n0 || J.length) && Nav.current === 'inicio' && !$('v-inicio').contains(document.activeElement)) Inicio.render();
      Nav.badges();
    } catch {} busy = false;
  }
  /* ---------- la app adentro de Deportes ---------- */
  function fit() {
    if (!frame || !frame.offsetParent) return; let top = innerHeight;
    for (const el of document.querySelectorAll('#hud > *, #radiobar, #musicbar, #tvfoot')) { const r = el.getBoundingClientRect(); if (r.height && r.bottom >= innerHeight - 6 && r.top > innerHeight / 2) top = Math.min(top, r.top); }
    frame.style.height = Math.max(440, top - frame.getBoundingClientRect().top - 8) + 'px';
  }
  function render() {
    if (!frame) {
      $('v-prode').innerHTML = '<iframe id="fijFrame" title="FIJVS" src="/Fijvs/?v=3" style="display:block;width:100%;border:0;border-radius:14px;background:#05070d"></iframe>';
      frame = $('fijFrame'); addEventListener('resize', fit); setInterval(fit, 2000);
    }
    requestAnimationFrame(fit);
  }
  function init() {
    sync(); onChange(() => { sync(); });
    addEventListener('storage', e => { if (e.key === Fij.KEY) { sync(); Nav.badges(); } });
    setTimeout(tick, 5000); setInterval(tick, 60e3);
  }
  return { init, render, pending };
})();
