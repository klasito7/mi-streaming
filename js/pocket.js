/* =========================================================
   📻 Radio AM de bolsillo: la radio dibujada, y todo se maneja desde ella.
   · SINTONÍA (perilla derecha o ◀ ▶): cambia entre tus radios; la aguja se mueve por el dial
   · VOLUMEN (perilla izquierda): girala arrastrando, con la ruedita del mouse o con ▲ ▼
   · ENCENDIDO: prende / pausa (la lucecita roja dice si suena)
   · AM / FM: AM = con el filtro AM (suena a radio de bolsillo) · FM = sonido limpio
   Todo es botón de verdad: se usa con el dedo, el mouse, el teclado o el control de la tele.
   ========================================================= */
const Pocket = (() => {
  const LO = 530, HI = 1610;
  // frecuencia de cada radio: si el nombre trae una de AM (La Red 910, Mitre 790…) uso esa; si no, las reparto por el dial
  function freq(r, i, n) {
    const m = (r.name || '').match(/\b(5[3-9]\d|[6-9]\d\d|1[0-5]\d\d|160\d)\b/);
    return m ? +m[1] : Math.round(LO + 30 + (HI - LO - 60) * (n > 1 ? i / (n - 1) : .5));
  }
  const pct = f => (f - LO) / (HI - LO) * 100;
  const radios = () => db.radios || [];
  const audio = () => document.getElementById('radioAudio');
  function curInfo() {
    const r = Radio.current, list = radios(), i = r ? list.findIndex(x => x.url === r.url) : -1;
    return { r, i, f: r ? freq(r, Math.max(0, i), list.length) : 0 };
  }
  function html(big) {
    const { r, f } = curInfo(), a = audio(), on = !!r && a && !a.paused, vol = a ? (a.muted ? 0 : a.volume) : 1;
    const marks = [530, 600, 700, 800, 1000, 1200, 1400, 1600].map(m => `<i style="left:${pct(m)}%"><b>${m === 530 ? '53' : String(m).slice(0, -1)}</b></i>`).join('');
    const dots = radios().map((x, i) => `<u style="left:${pct(freq(x, i, radios().length))}%"></u>`).join('');
    return `<div class="pocket ${big ? 'pk-big' : ''} ${on ? 'pk-on' : ''} ${AM.on ? 'pk-am' : 'pk-fm'}" role="group" aria-label="Radio AM de bolsillo">
      <div class="pk-top"><span class="pk-brand">FUNVS</span><span class="pk-model">TRANSISTOR · 7</span><span class="pk-led" title="${on ? 'Sonando' : 'Apagada'}"></span></div>
      <div class="pk-dial" aria-hidden="true"><div class="pk-scale">${marks}${dots}</div><div class="pk-needle" style="left:${r ? pct(f) : 2}%"></div><span class="pk-band">${AM.on ? 'AM' : 'FM'} kHz×10</span></div>
      <div class="pk-lcd" aria-live="polite">${r ? `<b>${esc(r.name)}</b><small>${r ? f + ' ' : ''}${on ? '● AL AIRE' : 'EN PAUSA'}</small>` : '<b>Elegí una radio</b><small>Girá la sintonía</small>'}</div>
      <div class="pk-mid">
        <div class="pk-knob vol" role="slider" tabindex="0" aria-label="Volumen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(vol * 100)}" style="--r:${-135 + 270 * vol}deg"><i></i></div>
        <div class="pk-grill" aria-hidden="true"></div>
        <div class="pk-knob tune" role="slider" tabindex="0" aria-label="Sintonía: cambiar de radio" aria-valuetext="${r ? esc(r.name) : 'Sin radio'}" style="--r:${r ? -135 + 270 * pct(f) / 100 : -135}deg"><i></i></div>
      </div>
      <div class="pk-ctrl">
        <span class="pk-lbl">VOLUMEN</span>
        <button class="pk-btn" data-pk="prev" aria-label="Radio anterior">◀</button>
        <button class="pk-pow ${on ? 'pk-on' : ''}" data-pk="pow" aria-label="${on ? 'Pausar' : 'Encender'}" aria-pressed="${on}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 3v8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button>
        <button class="pk-btn" data-pk="next" aria-label="Radio siguiente">▶</button>
        <span class="pk-lbl">SINTONÍA</span>
      </div>
      <button class="pk-sw" data-pk="band" role="switch" aria-checked="${AM.on}" aria-label="Filtro AM ${AM.on ? 'prendido' : 'apagado'}"><span>FM</span><i></i><span>AM</span></button>
    </div>`;
  }
  // un solo manejador para todas las radios dibujadas (sección Radios y Pantalla TV)
  const setVol = v => { const a = audio(); if (!a) return; v = Math.max(0, Math.min(1, Math.round(v * 20) / 20)); a.volume = v; if (v > 0 && a.muted) AudioMgr.focus('radio'); S.set('vol', v); };
  const step = d => { if (!radios().length) return toast('Primero guardá alguna radio (abajo, en Buscar radios).', { ms:3000 }); const { r } = curInfo(); if (!r) Radio.play(radios()[d > 0 ? 0 : radios().length - 1]); else Radio.skip(d); };
  function act(k) {
    const a = audio();
    if (k === 'prev') step(-1);
    else if (k === 'next') step(1);
    else if (k === 'pow') { if (!Radio.current) return step(1); const s = AudioMgr.sink('radio'); s && s.toggle(); }
    else if (k === 'band') { Radio.setAM(!AM.on); toast(AM.on ? '📻 <b>AM</b> · suena a radio de bolsillo' : '📻 <b>FM</b> · sonido limpio', { ms:1800 }); }
    setTimeout(sync, 120);
  }
  let drag = null;
  document.addEventListener('click', e => { const b = e.target.closest('.pocket [data-pk]'); if (b) act(b.dataset.pk); });
  document.addEventListener('keydown', e => {
    const k = e.target.closest?.('.pocket .pk-knob'); if (!k) return;
    const up = ['ArrowUp', 'ArrowRight', '+'].includes(e.key), dn = ['ArrowDown', 'ArrowLeft', '-'].includes(e.key);
    if (!up && !dn) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act('pow'); } return; }
    // en la tele, ◀ ▶ sirven para moverse entre botones: en las perillas uso ▲ ▼ para girar y dejo ◀ ▶ para salir
    if (Lite.tv && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    e.preventDefault(); e.stopPropagation();
    if (k.classList.contains('vol')) { const a = audio(); setVol((a ? a.volume : 1) + (up ? .05 : -.05)); } else step(up ? 1 : -1);
  }, true);
  document.addEventListener('wheel', e => {
    const k = e.target.closest?.('.pocket .pk-knob'); if (!k) return; e.preventDefault();
    if (k.classList.contains('vol')) { const a = audio(); setVol((a ? a.volume : 1) + (e.deltaY < 0 ? .05 : -.05)); } else { clearTimeout(k._w); k._w = setTimeout(() => step(e.deltaY < 0 ? 1 : -1), 150); }
  }, { passive:false });
  // girar arrastrando: hacia arriba o a la derecha sube
  document.addEventListener('pointerdown', e => {
    const k = e.target.closest?.('.pocket .pk-knob'); if (!k) return;
    e.preventDefault(); k.focus?.(); const a = audio();
    drag = { k, x:e.clientX, y:e.clientY, v:a ? a.volume : 1, acc:0 }; try { k.setPointerCapture(e.pointerId); } catch {}
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return; const d = (e.clientX - drag.x) - (e.clientY - drag.y);
    if (drag.k.classList.contains('vol')) { setVol(drag.v + d / 160); }
    else { const n = Math.trunc(d / 40); if (n !== drag.acc) { step(n > drag.acc ? 1 : -1); drag.acc = n; } }
  });
  document.addEventListener('pointerup', () => { if (drag) { drag = null; sync(); } });
  // actualiza las perillas y la aguja sin redibujar (para no cortar un arrastre)
  function sync() {
    document.querySelectorAll('.pocket').forEach(p => {
      if (drag && p.contains(drag.k)) { const a = audio(), v = a ? (a.muted ? 0 : a.volume) : 1, kv = p.querySelector('.pk-knob.vol'); kv.style.setProperty('--r', (-135 + 270 * v) + 'deg'); kv.setAttribute('aria-valuenow', Math.round(v * 100)); return; }
      const t = document.createElement('div'); t.innerHTML = html(p.classList.contains('pk-big')); const n = t.firstElementChild;
      const f = document.activeElement && p.contains(document.activeElement) ? [...p.querySelectorAll('[tabindex],button')].indexOf(document.activeElement) : -1;
      p.replaceWith(n); if (f >= 0) n.querySelectorAll('[tabindex],button')[f]?.focus();
    });
  }
  return { html, sync };
})();
