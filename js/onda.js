/* =========================================================
   🌊 Skin "Onda": homenaje a las consolas de 2006 (dibujos y sonidos propios).
   - El menú en cruz: grupos de costado, lo de adentro para arriba y abajo (con tus vivos y tus radios incluidos).
     Flechas / control / dedo / ruedita. Se abre con el botón Menú, la tecla X y, en la tele, con ☰ desde el inicio.
   - La onda de fondo (canvas): quieta en modo liviano y mientras mirás un video.
   - Arranque con sonido, al ponerse la skin o desde Sistema → Reiniciar.
   Los colores de la página están en css/app.css (html.skin-onda). Color de la onda, sonidos y "abrir al entrar": por aparato.
   ========================================================= */
const Onda = (() => {
  const s = d => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    sistema:s('<circle cx="24" cy="24" r="6.5"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11.3 11.3l4.2 4.2M32.5 32.5l4.2 4.2M36.7 11.3l-4.2 4.2M15.5 32.5l-4.2 4.2"/>'),
    inicio:s('<path d="M7 23 24 8l17 15"/><path d="M12 20v20h24V20"/><path d="M20 40V28h8v12"/>'),
    ver:s('<rect x="6" y="11" width="36" height="24" rx="3"/><path d="M16 42h16"/><path d="m21 17.500 9 5.500-9 5.500z" fill="currentColor"/>'),
    deportes:s('<circle cx="24" cy="24" r="17"/><path d="m24 15 8 6-3 9h-10l-3-9z"/><path d="M24 15V7M32 21l8-3M29 30l5 7M19 30l-5 7M16 21l-8-3"/>'),
    escuchar:s('<path d="M18 35V11l21-4v24"/><circle cx="13" cy="35" r="5" fill="currentColor"/><circle cx="34" cy="31" r="5" fill="currentColor"/>'),
    figus:s('<rect x="8" y="13" width="21" height="28" rx="3"/><path d="m19 13 3-6 19 7-9 24-3-1"/><path d="m18.500 21 2 4.200 4.500.6-3.300 3.200.8 4.500-4-2.200-4 2.200.8-4.500-3.300-3.200 4.500-.6z"/>'),
    midia:s('<rect x="7" y="10" width="34" height="31" rx="3"/><path d="M7 19h34M16 6v8M32 6v8"/><path d="m17 30 5 5 9-10"/>'),
    jugar:s('<path d="M15 15h18c6 0 9 7 9 14 0 8-6 9-10 3l-2-2H18l-2 2c-4 6-10 5-10-3 0-7 3-14 9-14z"/><path d="M16 20v7M12.500 23.500h7"/><circle cx="31" cy="21" r="1.400" fill="currentColor"/><circle cx="35" cy="25" r="1.400" fill="currentColor"/>'),
  };
  const COL = { azul:['Azul', '#0a3fae', '#020a24'], celeste:['Celeste', '#2a8fd0', '#03203a'], negro:['Negro', '#343a46', '#050608'], blanco:['Plata', '#8d99ab', '#1c232e'], violeta:['Violeta', '#5a3bb0', '#120a2c'], verde:['Verde', '#1f8a56', '#04200f'], rojo:['Rojo', '#a8263a', '#260408'] };
  const MES = ['#8d99ab', '#b08a2a', '#4f9a3a', '#c25c93', '#1f8a56', '#6f62c4', '#2aa3b8', '#0a3fae', '#5a3bb0', '#b07a1a', '#8a4a24', '#a8263a'];
  const html = document.documentElement, puesta = () => Skins.cur() === 'onda';
  let el = null, on = false, btn = null, cats = [], ci = 1, sel = {}, boot = null;

  /* ---------- qué hay en cada columna ---------- */
  const corta = t => { const m = t.match(/^((?:[\p{Extended_Pictographic}\p{RI}\uFE0F\u200D])+)\s*(.*)$/u); return m ? [m[1], m[2]] : ['', t]; };
  const ir = id => () => { cerrar(); Nav.go(id); };
  function armar() {
    const n = {}; document.querySelectorAll('#sections button[data-s]').forEach(b => { n[b.dataset.s] = b.querySelector('.cnt')?.textContent || ''; });
    const sec = id => { const [e, t] = corta(Nav.label(id)); return { id, ic:e, t, go:ir(id) }; };
    const video = Player.slots.some(Boolean), suena = AudioMgr.active || (video ? 'slot' : null), vuelve = suena ? [{ id:'_suena', ic:'▶', t:'Volver a lo que suena', d:document.querySelector('#fNow b')?.textContent || '', go:() => { cerrar(); if (suena === 'radio') Nav.go('radios'); else if (suena === 'music') Nav.go('musica'); else $('player').scrollIntoView({ block:'start' }); } }] : [];
    const out = [{ id:'sistema', t:'Sistema', l:sistema() }];
    Nav.tops().forEach(g => {
      const mb = Nav.members(g), [, t] = corta(Nav.label(g)); let l;
      if (g === 'inicio') l = [...vuelve, { id:'inicio', ic:'🏠', t:'Ahora', d:'Lo que está pasando', go:ir('inicio') }, { id:'_buscar', ic:'🔎', t:'Buscar', d:'En todo FUNVS', go:() => { cerrar(); $('btnBuscar')?.click(); } },
        { id:'_fnews', ic:'📰', t:'FUNVS Noticias', go:() => { cerrar(); FNoticias.open(); } }];
      else if (g === 'figus' && Device.mode !== 'tv') l = [['inicio', '🏠', 'Inicio'], ['albumes', '📚', 'Álbumes'], ['kiosco', '🎲', 'Kiosco'], ['vitrina', '🏛️', 'Vitrina'], ['market', '🛒', 'Market']].map(([k, ic, x]) => ({ id:'f' + k, ic, t:x, go:() => { cerrar(); Nav.go('figus'); setTimeout(() => Figus.tab(k), 50); } }));
      else l = mb ? mb.map(sec) : [sec(g)];
      if (g === 'ver') l = [...Canales.sortChans(db.chans.filter(Canales.isLive)).slice(0, 10).map(c => ({ id:'c' + c.uid, img:c.avatar, ic:'🔴', t:c.name, d:(Canales.status[c.uid] || {}).title || 'En vivo', vivo:true, go:() => { cerrar(); Player.play(c); } })), ...l];
      if (g === 'escuchar') l = [...db.radios.slice(0, 10).map(r => ({ id:'r' + r.url, img:r.logo, ic:'📻', t:r.name, d:'Radio', go:() => { cerrar(); Radio.play(r); } })), ...l];
      out.push({ id:g, t, n:n[g], l });
    });
    cats = out; ci = Math.min(ci, cats.length - 1);
    cats.forEach(c => { if (!c.l.some(x => x.id === sel[c.id])) sel[c.id] = (c.id === 'ver' || c.id === 'escuchar' ? c.l[0] : c.l.find(x => x.id === Nav.current) || c.l[0])?.id; });
  }
  const color = () => S.get('ondaCol', 'azul'), hex = () => color() === 'mes' ? [MES[new Date().getMonth()], '#04070f'] : (COL[color()] || COL.azul).slice(1);
  function sistema() {
    const son = S.get('ondaSon', true), auto = S.get('ondaAuto', true);
    return [
      { id:'aj', ic:'⚙️', t:'Ajustes', go:() => { cerrar(); $('btnSettings').click(); } },
      { id:'col', ic:'🎨', t:'Color de la onda', d:color() === 'mes' ? 'Cambia con el mes' : COL[color()]?.[0], go:() => { const k = [...Object.keys(COL), 'mes']; S.set('ondaCol', k[(k.indexOf(color()) + 1) % k.length]); pinta(); redibujar(); } },
      { id:'son', ic:'🔊', t:'Sonidos del menú', d:son ? 'Prendidos' : 'Apagados', go:() => { S.set('ondaSon', !son); redibujar(); } },
      { id:'auto', ic:'🚪', t:'Abrir el menú al entrar', d:auto ? 'Sí' : 'No', go:() => { S.set('ondaAuto', !auto); redibujar(); } },
      { id:'tv', ic:'📺', t:'Pantalla TV', go:() => { cerrar(); $('btnTv').click(); } },
      { id:'reloj', ic:'🕰️', t:'Reloj de fondo', go:() => Negro.abrir(true) },
      { id:'vieja', ic:'📼', t:'Televisor viejo', go:() => { cerrar(); Vieja.abrir(); } },
      { id:'sync', ic:'☁️', t:'Sincronizar ahora', go:() => syncNow(true) },
      { id:'sleep', ic:'🌙', t:'Apagar en…', d:Reloj.sleepLeft ? `En ${Reloj.sleepLeft} min` : 'Temporizador', go:() => { cerrar(); Reloj.openSleep(); } },
      { id:'re', ic:'🔄', t:'Reiniciar', go:() => { cerrar(); arranque(); } },
      { id:'off', ic:'⚫', t:'Pantalla negra', d:'El audio sigue', go:() => Negro.abrir() },
      { id:'sacar', ic:'↩️', t:'Sacar este tema', go:() => Skins.wear('') },
    ];
  }

  /* ---------- la cruz ---------- */
  const ico = x => `<i class="odi ${x.img ? 'im' : ''} ${x.vivo ? 'vv' : ''}">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : esc(x.ic || '•')}</i>`;
  function pintar1() {
    el.querySelector('.odcats').innerHTML = cats.map((c, i) => `<button tabindex="-1" data-c="${i}" aria-label="${esc(c.t)}">${ICO[c.id] || ICO.ver}${c.n ? `<em>${esc(c.n)}</em>` : ''}<span>${esc(c.t)}</span></button>`).join('');
    items();
  }
  function items() {
    const c = cats[ci]; if (!c) return;
    el.querySelector('.oditems').innerHTML = c.l.map((x, i) => `<button tabindex="-1" role="menuitem" data-i="${i}">${ico(x)}<b>${esc(x.t)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}</button>`).join('');
    el.querySelectorAll('.oditems img').forEach((m, k) => m.onerror = () => { const i = m.parentElement; i.classList.remove('im'); i.textContent = i.classList.contains('vv') ? '🔴' : '📻'; });
    ubicar();
  }
  const idx = () => Math.max(0, cats[ci].l.findIndex(x => x.id === sel[cats[ci].id]));
  function ubicar() {
    const k = idx();
    el.querySelectorAll('.odcats button').forEach((b, i) => { b.style.setProperty('--x', i - ci); b.classList.toggle('on', i === ci); });
    el.querySelectorAll('.oditems button').forEach((b, i) => {
      const d = i - k; b.style.setProperty('--y', d); b.classList.toggle('up', d < 0); b.classList.toggle('on', !d); b.classList.toggle('no', d < -1 || d > 9); b.style.opacity = d < -1 ? 0 : d < 0 ? .4 : Math.max(.36, 1 - d * .1);
    });
    const c = cats[ci], x = c.l[k]; el.querySelector('.odsr').textContent = `${c.t}: ${x.t}${x.d ? ', ' + x.d : ''}`;
  }
  function redibujar() { if (!on) return; armar(); pintar1(); }
  function mover(dx, dy) {
    if (dx) { const n = Math.max(0, Math.min(cats.length - 1, ci + dx)); if (n === ci) return; ci = n; items(); }
    else { const c = cats[ci], n = Math.max(0, Math.min(c.l.length - 1, idx() + dy)); if (c.l[n].id === sel[c.id]) return; sel[c.id] = c.l[n].id; ubicar(); }
    tic(0);
  }
  function elegir() { const x = cats[ci].l[idx()]; if (!x) return; tic(1); x.go(); }

  function cab() {
    const d = new Date(), TZ = { timeZone:'America/Argentina/Buenos_Aires' };
    const t = `${d.toLocaleDateString('es-AR', { day:'numeric', month:'numeric', ...TZ })}  ${d.toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23', ...TZ })}`;
    el.querySelector('.odhora').textContent = t; const w = $('tvWx2')?.textContent || ''; el.querySelector('.odwx').textContent = w;
  }
  function estado() {   // con un video en pantalla el menú va arriba, transparente; si no, se ve la onda
    const v = $('player').classList.contains('show') && Player.slots.some(Boolean);
    document.body.classList.toggle('odvid', v); document.body.classList.toggle('odson', !!AudioMgr.active);
  }
  let reT = null;
  function abrir() {
    if (on || !puesta()) return; on = true; armar();
    const i = cats.findIndex(c => c.id === Nav.current || c.l.some(x => x.id === Nav.current)); if (i > 0) ci = i;
    pintar1(); cab(); el.hidden = false; document.body.classList.add('odon'); btn.setAttribute('aria-expanded', 'true'); estado(); el.focus({ preventScroll:true }); olas();
    reT = setInterval(() => { if (document.hidden) return; cab(); estado(); const f = cats.map(c => c.l.map(x => x.id + x.t + (x.d || '')).join()).join('|'); armar(); if (f !== cats.map(c => c.l.map(x => x.id + x.t + (x.d || '')).join()).join('|')) pintar1(); }, 10e3);
  }
  function cerrar() {
    if (!on) return; on = false; clearInterval(reT); el.hidden = true; document.body.classList.remove('odon', 'odvid', 'odson'); btn.setAttribute('aria-expanded', 'false'); olas();
    setTimeout(() => { if (!on && (document.activeElement === document.body || !document.activeElement)) document.querySelector('#sections button.on')?.focus({ preventScroll:true }); }, 60);
  }

  /* ---------- sonidos propios, cortitos; callados si ya suena algo ---------- */
  let ax = null;
  const audio = () => { ax = ax || new (window.AudioContext || window.webkitAudioContext)(); if (ax.state === 'suspended') ax.resume(); return ax; };
  function nota(f, t, dur, vol, tipo = 'sine') { const c = ax, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.6, dur * .25)); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .05); }
  function tic(ok) { if (!S.get('ondaSon', true) || AudioMgr.active) return; try { const c = audio(), t = c.currentTime; if (ok) { nota(1320, t, .09, .05); nota(1980, t + .05, .14, .04); } else nota(1750, t, .045, .035, 'triangle'); } catch {} }
  function obertura() { if (AudioMgr.active) return; try { const c = audio(), t = c.currentTime + .05; [[110, 0, .07], [164.8, .15, .05], [220, .3, .05], [277.2, .7, .04], [329.6, 1.1, .04], [554.4, 1.5, .03], [659.3, 1.8, .025]].forEach(([f, d, v]) => { nota(f, t + d, 3.4 - d * .6, v); nota(f * 1.004, t + d, 3.2 - d * .6, v * .6, 'triangle'); }); } catch {} }

  /* ---------- la onda ---------- */
  let cv = null, g = null, raf = 0, ult = 0, W = 0, H = 0;
  const P = Array.from({ length:46 }, () => ({ x:Math.random(), o:(Math.random() - .5) * .16, v:.004 + Math.random() * .012, f:Math.random() * 6.3, r:.5 + Math.random() * 1.1 }));
  const quieta = () => html.classList.contains('lite') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let amp = 1, med = '';
  const Y = (x, t, k) => .6 + amp * (.075 * Math.sin(x * 3.1 + t * .33 + k * .5) + .04 * Math.sin(x * 6.3 - t * .24 + k * 1.1) + .022 * Math.sin(x * 11 + t * .41 + k * .7));
  function medir() { const m = innerWidth + 'x' + innerHeight; if (m === med) return; med = m; const e = quieta() ? 1 : Math.min(1, 900 / Math.max(innerWidth, 1)); W = cv.width = Math.round(innerWidth * e); H = cv.height = Math.round(innerHeight * e); amp = Math.max(.55, Math.min(1, W / H * .8)); }
  function dibujar(t) {
    const N = 48; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) {
      const a = [], b = []; for (let i = 0; i <= N; i++) { const x = i / N; a.push(Y(x, t, k) * H); b.push(Y(x, t * 1.12 + 2, k + 1.6) * H + H * .035 * (k + 1)); }
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,.02)'); gr.addColorStop(.35 + .1 * k, 'rgba(255,255,255,.13)'); gr.addColorStop(1, 'rgba(255,255,255,.03)');
      g.beginPath(); a.forEach((y, i) => i ? g.lineTo(i / N * W, y) : g.moveTo(0, y)); for (let i = N; i >= 0; i--) g.lineTo(i / N * W, b[i]); g.closePath(); g.fillStyle = gr; g.fill();
      g.beginPath(); a.forEach((y, i) => i ? g.lineTo(i / N * W, y) : g.moveTo(0, y)); g.strokeStyle = `rgba(255,255,255,${.34 - k * .07})`; g.lineWidth = k ? .8 : 1.3; g.stroke();
    }
    for (const p of P) { const x = (p.x + t * p.v) % 1, a = .5 + .5 * Math.sin(t * 1.3 + p.f); g.fillStyle = `rgba(255,255,255,${(.65 * a * a).toFixed(3)})`; g.beginPath(); g.arc(x * W, (Y(x, t, 0) + p.o) * H, p.r, 0, 7); g.fill(); }
  }
  const t0 = performance.now() - 2e4;
  function cuadro(n) {
    raf = 0; if (!puesta() || document.hidden || (!on && !boot && Lite.busy())) return;   // mirando algo: la onda se queda quieta y no gasta
    if (n - ult > 32) { ult = n; dibujar((n - t0) / 1000); }
    raf = requestAnimationFrame(cuadro);
  }
  function olas() { if (!cv || !puesta()) return; if (quieta()) { dibujar(20); return; } if (!raf) raf = requestAnimationFrame(cuadro); }
  function pinta() { const [a, b] = hex(); html.style.setProperty('--oda', a); html.style.setProperty('--odb', b); }

  /* ---------- arranque ---------- */
  function arranque() {
    if (boot) return; if (quieta()) return abrir();
    boot = document.createElement('div'); boot.id = 'odboot'; boot.innerHTML = '<b>FUNVS</b><small>Centro de entretenimiento</small>'; document.body.appendChild(boot); document.body.classList.add('odini');
    obertura(); olas(); let ya = false;
    const fin = () => { if (ya) return; ya = true; const b = boot; b.classList.add('chau'); document.body.classList.remove('odini'); abrir(); setTimeout(() => { b.remove(); boot = null; }, 600); };
    boot.onclick = fin; setTimeout(fin, 3900);
  }

  /* ---------- enganche ---------- */
  function pintar() { if (!btn) return; const p = puesta(); btn.hidden = !p; cv.hidden = !p; if (p) { pinta(); medir(); olas(); } else { cerrar(); g.clearRect(0, 0, W, H); } }
  const tapado = () => Negro.on || Vieja.on || !!document.querySelector('dialog[open]') || !!boot;
  function tecla(e) {
    if (!puesta() || tapado() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (!on) { if (k.toLowerCase() === 'x' && !e.target.closest?.('input,textarea,select,[contenteditable]') && !$('player').classList.contains('tvmode')) { e.preventDefault(); e.stopImmediatePropagation(); abrir(); } return; }
    const d = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1], PageUp:[0, -5], PageDown:[0, 5], Home:[0, -99], End:[0, 99] }[k];
    if (d) mover(...d); else if (k === 'Enter' || k === ' ') { if (!e.repeat) elegir(); } else if (k === 'Escape' || k === 'Backspace' || k.toLowerCase() === 'x') cerrar(); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  function init() {
    cv = document.createElement('canvas'); cv.id = 'odonda'; cv.hidden = true; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv); g = cv.getContext('2d');
    $('tvfoot').insertAdjacentHTML('afterbegin', `<button id="odStart" hidden aria-haspopup="menu" aria-expanded="false" title="Menú (X)">${s('<path d="M24 7v34M7 24h34"/><circle cx="24" cy="24" r="5" fill="currentColor"/>')}<span>Menú</span></button>`);
    btn = $('odStart'); btn.onclick = () => on ? cerrar() : abrir();
    document.body.insertAdjacentHTML('beforeend', `<div id="odmenu" hidden tabindex="-1" role="menu" aria-label="Menú de FUNVS"><div class="odcab"><span class="odwx"></span><span class="odhora"></span><button class="odx" tabindex="-1" aria-label="Cerrar el menú">✕</button></div><div class="oditems"></div><div class="odcats"></div><div class="odpie">${Device.mode === 'celu' ? 'Deslizá para moverte · tocá para abrir' : Device.mode === 'tv' ? 'OK abre · ☰ cierra' : 'Flechas para moverte · Enter abre · Esc cierra'}</div><div class="odsr" aria-live="polite"></div></div>`);
    el = $('odmenu'); el.querySelector('.odx').onclick = cerrar;
    // dedo: de costado cambia de grupo, para arriba y abajo recorre; tocar abre
    let p = null, arr = false;
    el.addEventListener('pointerdown', e => { p = { x:e.clientX, y:e.clientY, e:null }; arr = false; });
    el.addEventListener('pointermove', e => { if (!p || (e.pointerType === 'mouse' && !e.buttons)) return; const x = e.clientX - p.x, y = e.clientY - p.y; if (!p.e) { if (Math.hypot(x, y) < 14) return; p.e = Math.abs(x) > Math.abs(y) ? 'x' : 'y'; arr = true; }
      if (p.e === 'x' && Math.abs(x) > 64) { mover(x < 0 ? 1 : -1, 0); p.x = e.clientX; } else if (p.e === 'y' && Math.abs(y) > 44) { mover(0, y < 0 ? 1 : -1); p.y = e.clientY; } });
    addEventListener('pointerup', () => { p = null; }); addEventListener('pointercancel', () => { p = null; });
    el.addEventListener('click', e => { if (arr) { arr = false; return; } const c = e.target.closest('[data-c]'), i = e.target.closest('[data-i]');
      if (c) { const n = +c.dataset.c; if (n !== ci) { ci = n; items(); tic(0); } } else if (i) { sel[cats[ci].id] = cats[ci].l[+i.dataset.i].id; ubicar(); elegir(); } });
    let rw = 0; el.addEventListener('wheel', e => { e.preventDefault(); if (Date.now() - rw < 70) return; rw = Date.now(); Math.abs(e.deltaX) > Math.abs(e.deltaY) ? mover(Math.sign(e.deltaX), 0) : mover(0, Math.sign(e.deltaY)); }, { passive:false });
    addEventListener('keydown', tecla, true); addEventListener('resize', () => { if (puesta()) { medir(); olas(); } });
    document.addEventListener('visibilitychange', olas); setInterval(() => { if (puesta() && !raf && !quieta()) olas(); }, 3000);
    pintar();
    if (puesta() && S.get('ondaAuto', true) && /^#?(inicio)?$/.test(location.hash)) setTimeout(abrir, 350);   // como la consola: primero el menú
  }
  return { init, pintar, abrir, cerrar, arranque, puesta, get on() { return on; } };
})();
