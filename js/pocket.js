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
  // nombre corto para las pantallitas ("Mitre AM 790. AAC alta. Ciudad…" → "Mitre AM 790")
  const short = r => { let n = (r?.name || '').split(/\.\s|\s[-|–]\s|\s\(/)[0].trim(); return n.length > 26 ? n.slice(0, 25) + '…' : n; };
  // 🌙 temporizador de suspensión: la tecla SLEEP va pasando 15 → 30 → 45 → 60 → 90 min → apagado (como en las radios de verdad)
  const ZZ = [15, 30, 45, 60, 90];
  const zzTxt = () => { try { const l = Reloj.sleepLeft; return l ? '💤 ' + l + ' min' : ''; } catch { return ''; } };
  const zzBtn = (cls, lbl) => `<button class="${cls} ${zzTxt() ? 'pk-zon' : ''}" data-pk="zz" aria-label="Temporizador de suspensión${zzTxt() ? ': se apaga en ' + zzTxt().slice(3) : ': apagado'}. Tocá para cambiar">${lbl}</button>`;
  const pct = f => (f - LO) / (HI - LO) * 100;
  const radios = () => db.radios || [];
  const audio = () => document.getElementById('radioAudio');
  function curInfo() {
    const r = Radio.current, list = radios(), i = r ? list.findIndex(x => x.url === r.url) : -1;
    return { r, i, f: r ? freq(r, Math.max(0, i), list.length) : 0 };
  }
  function clasica(big) {
    const { r, f } = curInfo(), a = audio(), on = !!r && a && !a.paused, vol = a ? (a.muted ? 0 : a.volume) : 1;
    const marks = [530, 600, 700, 800, 1000, 1200, 1400, 1600].map(m => `<i style="left:${pct(m)}%"><b>${m === 530 ? '53' : String(m).slice(0, -1)}</b></i>`).join('');
    const dots = radios().map((x, i) => `<u style="left:${pct(freq(x, i, radios().length))}%"></u>`).join('');
    return `<div class="pocket ${big ? 'pk-big' : ''} ${on ? 'pk-on' : ''} ${AM.on ? 'pk-am' : 'pk-fm'}" role="group" aria-label="Radio AM de bolsillo"><i class="pk-screw tl"></i><i class="pk-screw tr"></i><i class="pk-screw bl"></i><i class="pk-screw br"></i>
      <div class="pk-top"><span class="pk-brand">FUNVS</span><span class="pk-model">TRANSISTOR · 7</span><span class="pk-led" title="${on ? 'Sonando' : 'Apagada'}"></span></div>
      <div class="pk-dial" aria-hidden="true"><div class="pk-scale">${marks}${dots}</div><div class="pk-needle" style="left:${r ? pct(f) : 2}%"></div><span class="pk-band">${AM.on ? 'AM' : 'FM'} kHz×10</span></div>
      <div class="pk-lcd" aria-live="polite">${r ? `<b>${esc(short(r))}</b><small>${r ? f + ' ' : ''}${on ? '● AL AIRE' : 'EN PAUSA'} <span class="pk-zz">${zzTxt()}</span></small>` : '<b>Elegí una radio</b><small>Girá la sintonía</small>'}</div>
      <div class="pk-mid">
        <div class="pk-knob vol" role="slider" tabindex="0" aria-label="Volumen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(vol * 100)}" style="--r:${-135 + 270 * vol}deg"><i></i></div>
        <div class="pk-grill" aria-hidden="true"></div>
        <div class="pk-knob tune" role="slider" tabindex="0" aria-label="Sintonía: cambiar de radio" aria-valuetext="${r ? esc(short(r)) : 'Sin radio'}" style="--r:${r ? -135 + 270 * pct(f) / 100 : -135}deg"><i></i></div>
      </div>
      <div class="pk-ctrl">
        <span class="pk-lbl">VOLUMEN</span>
        <button class="pk-btn" data-pk="prev" aria-label="Radio anterior">◀</button>
        <button class="pk-pow ${on ? 'pk-on' : ''}" data-pk="pow" aria-label="${on ? 'Pausar' : 'Encender'}" aria-pressed="${on}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 3v8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button>
        <button class="pk-btn" data-pk="next" aria-label="Radio siguiente">▶</button>
        <span class="pk-lbl">SINTONÍA</span>
      </div>
      <button class="pk-sw" data-pk="band" role="switch" aria-checked="${AM.on}" aria-label="Filtro AM ${AM.on ? 'prendido' : 'apagado'}"><span>FM</span><i></i><span>AM</span></button>
      ${zzBtn('pk-zzb', '🌙 SLEEP')}
      ${skinBtn()}
    </div>`;
  }

  /* ---------- Modelos (skins) de la radio: todos propios, con marcas inventadas ---------- */
  const SKINS = [['clasica', 'Transistor rojo'], ['boombox', 'Radiograbador'], ['digital', 'Digital de bolsillo'], ['plata', 'Plateada de dial']];
  const skin = () => { const k = S.get('radioSkin', 'clasica'); return SKINS.some(x => x[0] === k) ? k : 'clasica'; };
  const skinBtn = () => `<button class="pk-skin" data-pk="skin" aria-label="Cambiar el modelo de radio (ahora: ${SKINS.find(x => x[0] === skin())[1]})">🎨 ${SKINS.find(x => x[0] === skin())[1]} ›</button>`;
  const fmOf = (i, n) => (88.1 + (107.9 - 88.1) * (n > 1 ? i / (n - 1) : .5)).toFixed(1);
  function st() {
    const { r, i, f } = curInfo(), a = audio(), on = !!r && a && !a.paused, vol = a ? (a.muted ? 0 : a.volume) : 1;
    const fm = r ? ((r.name || '').match(/\b(8[789]|9\d|10[0-7])[.,]\d\b/)?.[0].replace(',', '.') || fmOf(Math.max(0, i), radios().length)) : '';
    return { r, i, f, fm, on, vol, cls:`${on ? 'pk-on' : ''} ${AM.on ? 'pk-am' : 'pk-fm'}` };
  }
  const knob = (k, label, val, txt) => `<div class="pk-knob ${k}" role="slider" tabindex="0" aria-label="${label}" ${k === 'vol' ? `aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(val * 100)}"` : `aria-valuetext="${esc(txt || '')}"`} style="--r:${-135 + 270 * val}deg"><i></i></div>`;
  const PW = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3v8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>';
  const lcdTxt = (s, sub) => s.r ? `<b>${esc(short(s.r))}</b><small>${sub} <span class="pk-zz">${zzTxt()}</span></small>` : '<b>Elegí una radio</b><small>Girá la sintonía</small>';

  // 📻 Radiograbador de mesa (CD + casete), marca inventada "SONORA"
  function boombox(big) {
    const s = st(), tune = s.r ? pct(s.f) / 100 : 0;
    return `<div class="pocket pk-s-boombox ${big ? 'pk-big' : ''} ${s.cls}" role="group" aria-label="Radiograbador">
      <div class="bb-handle" aria-hidden="true"></div><i class="pk-screw tl"></i><i class="pk-screw tr"></i><i class="pk-screw bl"></i><i class="pk-screw br"></i>
      <div class="bb-top">
        ${knob('vol', 'Volumen', s.vol)}
        <div class="bb-cd" aria-hidden="true"><span>COMPACT · DISC</span></div>
        ${knob('tune', 'Sintonía: cambiar de radio', tune, s.r ? s.r.name : 'Sin radio')}
      </div>
      <div class="bb-keys"><button data-pk="prev" aria-label="Radio anterior">◀◀</button><button data-pk="pow" aria-label="${s.on ? 'Pausar' : 'Encender'}" aria-pressed="${s.on}">▶ ❚❚</button><button data-pk="next" aria-label="Radio siguiente">▶▶</button><button data-pk="band" role="switch" aria-checked="${AM.on}" aria-label="Filtro AM">${AM.on ? 'AM' : 'FM'}</button>${zzBtn('', 'SLEEP')}</div>
      <div class="bb-mid">
        <div class="bb-spk" aria-hidden="true"></div>
        <div class="bb-center">
          <div class="bb-panel"><span class="bb-pw"><i class="pk-led"></i>POWER</span><div class="pk-lcd bb-lcd" aria-live="polite">${lcdTxt(s, s.r ? (AM.on ? 'AM ' + s.f + ' kHz' : 'FM ' + s.fm + ' MHz') + (s.on ? ' · ●' : ' · pausa') : '')}</div><span class="bb-pw">STEREO</span></div>
          <div class="bb-tape" aria-hidden="true"><b>SONORA</b><span class="bb-reel"></span><span class="bb-reel"></span><small>CASSETTE · RECORDER</small></div>
        </div>
        <div class="bb-spk" aria-hidden="true"></div>
      </div>
      ${skinBtn()}
    </div>`;
  }
  // 📟 Digital de bolsillo con pantallita y teclado, marca inventada "KORVA"
  function digital(big) {
    const s = st(), n = Math.min(9, radios().length);
    const nums = Array.from({ length:9 }, (_, k) => `<button data-pk="n${k}" ${k >= n ? 'disabled' : ''} aria-label="${k < n ? 'Memoria ' + (k + 1) + ': ' + esc(radios()[k].name) : 'Memoria vacía'}" class="${s.i === k ? 'on' : ''}">${k + 1}</button>`).join('');
    return `<div class="pocket pk-s-digital ${big ? 'pk-big' : ''} ${s.cls}" role="group" aria-label="Radio digital de bolsillo">
      <div class="dg-ant" aria-hidden="true"></div>
      <div class="dg-body"><i class="pk-screw tl"></i><i class="pk-screw tr"></i><i class="pk-screw bl"></i><i class="pk-screw br"></i>
        <div class="dg-spk" aria-hidden="true"><b>KORVA</b></div>
        <div class="dg-right">
          <div class="dg-lcd" aria-live="polite">
            <div class="dg-row"><span class="dg-band">${AM.on ? 'AM' : 'FM'}</span><span>CH${String(s.i >= 0 ? s.i + 1 : 0).padStart(2, '0')}</span><span class="pk-zz">${zzTxt()}</span><span class="dg-bat"></span></div>
            <div class="dg-freq">${s.r ? (AM.on ? s.f : s.fm) : '- - -'}<small>${AM.on ? 'kHz' : 'MHz'}</small></div>
            <div class="dg-name">${s.r ? esc(short(s.r)) + (s.on ? '' : ' · PAUSA') : 'ELEGÍ UNA MEMORIA'}</div>
          </div>
          <div class="dg-cap">AM/FM DIGITAL RADIO · MP3 · REC</div>
          <div class="dg-grid">
            <div class="dg-nums">${nums}</div>
            <div class="dg-side"><button data-pk="pow" class="dg-pow" aria-label="${s.on ? 'Pausar' : 'Encender'}" aria-pressed="${s.on}">${PW}</button><button data-pk="band" role="switch" aria-checked="${AM.on}" aria-label="Filtro AM">FM/AM</button>${zzBtn('', 'SLEEP')}</div>
          </div>
          <div class="dg-nav"><button data-pk="prev" aria-label="Radio anterior">⏮</button><button data-pk="pow" aria-label="Reproducir o pausar">⏯</button><button data-pk="next" aria-label="Radio siguiente">⏭</button><span class="dg-vol"><button data-pk="volup" aria-label="Subir volumen">＋</button><i style="--v:${s.vol}"></i><button data-pk="voldn" aria-label="Bajar volumen">－</button></span></div>
          <div class="dg-model"><i class="pk-led"></i>V-FUN</div>
        </div>
      </div>
      ${skinBtn()}
    </div>`;
  }
  // 🥈 Plateada de bolsillo con dial vertical, marca inventada "VINTRA"
  function plata(big) {
    const s = st(), pos = s.r ? pct(s.f) : 4;
    const am = [16, 13, 10, 8, 7, 6, 5.3], fm = [108, 106, 102, 97, 92, 88];
    return `<div class="pocket pk-s-plata ${big ? 'pk-big' : ''} ${s.cls}" role="group" aria-label="Radio plateada de bolsillo">
      <div class="pl-ant" aria-hidden="true"></div>
      <div class="pl-body"><i class="pk-screw tl"></i><i class="pk-screw tr"></i><i class="pk-screw bl"></i><i class="pk-screw br"></i>
        <div class="pl-grill" aria-hidden="true"></div>
        <div class="pl-panel">
          <div class="pl-brand">VINTRA</div>
          <div class="pl-tunerow"><span class="pl-tunelbl">TUNE</span><small>W-FUN</small></div>
          <div class="pl-dial" aria-hidden="true">
            <div class="pl-col"><b>AM</b>${am.map(x => `<span>${x}</span>`).join('')}<em>X100<br>KHz</em></div>
            <div class="pl-col"><b>FM</b>${fm.map(x => `<span>${x}</span>`).join('')}<em>MHz</em></div>
            <div class="pl-track"><div class="pl-ptr" style="bottom:${pos}%"></div></div>
          </div>
        </div>
        <div class="pl-edge">
          ${knob('tune', 'Sintonía: cambiar de radio', s.r ? pos / 100 : 0, s.r ? s.r.name : 'Sin radio')}
          ${knob('vol', 'Volumen', s.vol)}
        </div>
      </div>
      <div class="pl-lcd pk-lcd" aria-live="polite">${lcdTxt(s, s.r ? (AM.on ? 'AM ' + s.f + ' kHz' : 'FM ' + s.fm + ' MHz') + (s.on ? ' · ● AL AIRE' : ' · EN PAUSA') : '')}</div>
      <div class="pl-ctrl"><button data-pk="prev" aria-label="Radio anterior">◀</button><button data-pk="pow" class="pk-pow ${s.on ? 'pk-on' : ''}" aria-label="${s.on ? 'Pausar' : 'Encender'}" aria-pressed="${s.on}">${PW}</button><button data-pk="next" aria-label="Radio siguiente">▶</button><button data-pk="band" class="pl-sw" role="switch" aria-checked="${AM.on}" aria-label="Filtro AM"><span>AM</span><i></i><span>FM</span></button>${zzBtn('pl-zz', '🌙')}</div>
      ${skinBtn()}
    </div>`;
  }
  const html = big => ({ boombox, digital, plata }[skin()] || clasica)(big);
  // un solo manejador para todas las radios dibujadas (sección Radios y Pantalla TV)
  const setVol = v => { const a = audio(); if (!a) return; v = Math.max(0, Math.min(1, Math.round(v * 20) / 20)); a.volume = v; if (v > 0 && a.muted) AudioMgr.focus('radio'); S.set('vol', v); };
  const step = d => { if (!radios().length) return toast('Primero guardá alguna radio (abajo, en Buscar radios).', { ms:3000 }); const { r } = curInfo(); if (!r) Radio.play(radios()[d > 0 ? 0 : radios().length - 1]); else Radio.skip(d); };
  function act(k) {
    const a = audio();
    if (k === 'prev') step(-1);
    else if (k === 'next') step(1);
    else if (k === 'pow') { if (!Radio.current) return step(1); const s = AudioMgr.sink('radio'); s && s.toggle(); }
    else if (k === 'skin') { const i = SKINS.findIndex(x => x[0] === skin()), n = SKINS[(i + 1) % SKINS.length]; S.set('radioSkin', n[0]); toast('🎨 Radio: <b>' + n[1] + '</b>', { ms:1500 }); }
    else if (k === 'volup' || k === 'voldn') setVol((a ? a.volume : 1) + (k === 'volup' ? .1 : -.1));
    else if (/^n\d$/.test(k)) { const r = radios()[+k.slice(1)]; if (r) Radio.play(r); }
    else if (k === 'zz') {
      const cur = Reloj.sleepTotal, nx = cur ? ZZ.find(m => m > cur) || 0 : ZZ[0];
      Reloj.sleepIn(nx);
    }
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
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = fs?.classList.contains('rot') ? dy + dx : dx - dy;   // acostada por CSS: los ejes van girados
    if (drag.k.classList.contains('vol')) { setVol(drag.v + d / 160); }
    else { const n = Math.trunc(d / 40); if (n !== drag.acc) { step(n > drag.acc ? 1 : -1); drag.acc = n; } }
  });
  document.addEventListener('pointerup', () => { if (drag) { drag = null; sync(); } });
  // actualiza las perillas y la aguja sin redibujar (para no cortar un arrastre)
  function sync() {
    document.querySelectorAll('.pocket').forEach(p => {
      if (drag && p.contains(drag.k)) { const a = audio(), v = a ? (a.muted ? 0 : a.volume) : 1, kv = p.querySelector('.pk-knob.vol'); kv.style.setProperty('--r', (-135 + 270 * v) + 'deg'); kv.setAttribute('aria-valuenow', Math.round(v * 100)); return; }
      const t = document.createElement('div'); t.innerHTML = html(p.classList.contains('pk-big')); const n = t.firstElementChild;
      const ae = document.activeElement && p.contains(document.activeElement) ? document.activeElement : null;
      const key = ae ? (ae.dataset.pk ? `[data-pk="${ae.dataset.pk}"]` : ae.classList.contains('vol') ? '.pk-knob.vol' : ae.classList.contains('tune') ? '.pk-knob.tune' : '') : '';
      n.style.zoom = p.style.zoom; p.replaceWith(n); if (n.closest('.pk-stage, #radioFS')) fit();   // la nueva hereda el tamaño: si no, a pantalla completa se achicaba sola
      if (key) n.querySelector(key)?.focus();
    });
  }
  // 📐 el reproductor ocupa todo el lugar disponible (como Handyvs): agranda o achica la radio para que entre entera
  function fit() {
    if (fs) return fitFull();
    const st = document.querySelector('.pk-stage'); if (!st || !st.offsetParent) return;
    const p = st.querySelector('.pocket'); if (!p) return;
    p.style.zoom = 1;
    // lo que esté fijo abajo (barra de hora, cartel de "Ahora"…) no tiene que tapar la radio
    let lim = innerHeight;
    // la barra de abajo (hora, fecha, clima) ocupa su lugar en la página: la radio termina donde empieza
    const bot = document.getElementById('bottom'); if (bot && bot.offsetParent !== null) { const t = bot.getBoundingClientRect().top; if (t > innerHeight * .45 && t < lim) lim = t; }
    document.querySelectorAll('body > *, body > * > *').forEach(e => { const cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .1) return; const r = e.getBoundingClientRect(); if (r.height > 0 && r.width > innerWidth * .4 && r.top > innerHeight * .45 && r.bottom >= innerHeight - 4 && r.top < lim) lim = r.top; });   // solo barras pegadas abajo (no carteles flotantes)
    const availH = lim - st.getBoundingClientRect().top - 10, availW = st.clientWidth - 8;
    const mt = parseFloat(getComputedStyle(p).marginTop) || 0;
    const z = Math.max(.55, Math.min(availW / p.offsetWidth, availH / (p.offsetHeight + mt), 2.2));
    p.style.zoom = z.toFixed(3);
  }
  addEventListener('resize', () => { clearTimeout(fit._t); fit._t = setTimeout(fit, 150); });
  // se vuelve a medir cuando el reproductor aparece o cambia de tamaño (pestañas, menús, barras que entran y salen)
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { clearTimeout(fit._t); fit._t = setTimeout(fit, 120); }); new MutationObserver(() => { const st = document.querySelector('.pk-stage'); if (st && !st._ro) { st._ro = 1; ro.observe(st); ro.observe(document.body); } }).observe(document.body, { childList:true, subtree:true }); }
  /* ---------- ⛶ Solo la radio: pantalla completa, acostada, sin barras de nada ---------- */
  let fs = null, fsNat = false, fsLock = null, fsT = null;
  const despierta = async () => { try { fsLock = await navigator.wakeLock?.request('screen'); } catch {} };
  function fitFull() {
    const p = fs.querySelector('.pocket'); if (!p) return;
    // si el celu quedó parado (rotación trabada o la app no deja girar), la giro yo
    const rot = innerHeight > innerWidth && matchMedia('(pointer:coarse)').matches; fs.classList.toggle('rot', rot);
    const W = rot ? innerHeight : innerWidth, H = rot ? innerWidth : innerHeight;
    p.style.zoom = 1; const mt = parseFloat(getComputedStyle(p).marginTop) || 0;
    p.style.zoom = Math.max(.4, Math.min((W - 24) / p.offsetWidth, (H - 16) / (p.offsetHeight + mt), 4)).toFixed(3);
  }
  function mostrarX() { if (!fs) return; fs.classList.add('ver'); clearTimeout(fsT); fsT = setTimeout(() => fs?.classList.remove('ver'), 3000); }
  function full() {
    if (fs) return;
    fs = document.createElement('div'); fs.id = 'radioFS'; fs.setAttribute('role', 'dialog'); fs.setAttribute('aria-label', 'Radio a pantalla completa');
    fs.innerHTML = `<div class="rfs-g">${html(true)}</div><button class="rfs-x" aria-label="Salir de pantalla completa">✕</button>`;
    document.body.appendChild(fs); fs.querySelector('.rfs-x').onclick = cerrarFull; fs.addEventListener('pointerdown', mostrarX);
    fit(); mostrarX(); despierta(); fs.querySelector('[data-pk=pow]')?.focus({ preventScroll:true });
    const mio = fs; if (Device.mode !== 'tv') fs.requestFullscreen?.({ navigationUI:'hide' }).then(async () => {
      if (fs !== mio) return document.exitFullscreen().catch(() => {}); fsNat = true;
      try { await screen.orientation.lock('landscape'); } catch {} if (fs) fit(); }).catch(() => {});
  }
  function cerrarFull() {
    if (!fs) return; const f = fs; fs = null; clearTimeout(fsT); try { screen.orientation.unlock(); } catch {}
    if (fsNat && document.fullscreenElement) document.exitFullscreen().catch(() => {}); fsNat = false;
    f.remove(); try { fsLock?.release(); } catch {} fsLock = null; setTimeout(fit, 150);
  }
  document.addEventListener('fullscreenchange', () => { if (fs && fsNat && !document.fullscreenElement) cerrarFull(); });   // Atrás o Esc
  document.addEventListener('visibilitychange', () => { if (fs && !document.hidden) despierta(); });
  addEventListener('keydown', e => { if (fs && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrarFull(); } }, true);
  // actualiza solo el contador de la suspensión (cada segundo, sin redibujar la radio)
  function zz() { const t = zzTxt(); document.querySelectorAll('.pocket .pk-zz').forEach(e => { if (e.textContent !== t) e.textContent = t; });
    document.querySelectorAll('.pocket [data-pk=zz]').forEach(b => b.classList.toggle('pk-zon', !!t)); }
  return { html, sync, fit, zz, full, cerrarFull, get enFull() { return !!fs; } };
})();
