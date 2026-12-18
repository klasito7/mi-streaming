/* 🧉 La merienda del sillón: cebar, tomar, recargar el termo, cambiar la yerba lavada y comer las tostadas.
   Se toca el termo, el mate o el plato; el mate siempre hace el paso que sigue. Queda guardado cómo dejaste la mesa. */
const Mate = (() => {
  const TERMO = 12, LAVA = 10, BOCADOS = 3;   // mates que da un termo, cebadas hasta que se lava, mordiscos por tostada
  const st = { agua:TERMO, ceb:0, lleno:false, vacio:false, tost:[0, 0, 0], ...(leer('merienda', null) || {}) };
  let e, ocup = false, msgT, ac, vol = () => .7;
  const lavado = () => !st.vacio && st.ceb >= LAVA, quieto = matchMedia('(prefers-reduced-motion:reduce)');
  const mezcla = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const PAN = 'M-35 24V-4Q-46-12-38-23-28-33 0-33 28-33 38-23 46-12 35-4V24Q35 30 29 30H-29Q-35 30-35 24Z';
  const TOST = [[962, 812, -14], [1020, 806, 2], [1078, 813, 15]], MORD = [[[34, -24, 13], [20, -35, 12]], [[34, -24, 13], [20, -35, 12], [36, -4, 14], [26, 14, 13], [2, -30, 14], [12, -12, 15]]];

  const bombilla = '<path d="M602 752 648 672l17-4" fill="none" stroke="#8d939e" stroke-width="8" stroke-linecap="round"/><path d="M602 752 648 672l17-4" fill="none" stroke="#e3e7ee" stroke-width="4.5" stroke-linecap="round"/>';
  function dibujo() {
    const k = Math.min(1, st.ceb / LAVA), yerba = mezcla('#5f8232', '#b3a77c', k), nivel = 190 * (st.agua / TERMO);
    return `<g id="m-termo"><rect x="425" y="640" width="62" height="186" rx="12" fill="#1f5a44"/><rect x="425" y="640" width="18" height="186" rx="9" fill="#fff" opacity=".16"/><rect x="432" y="612" width="48" height="36" rx="7" fill="#15171b"/><rect x="447" y="600" width="18" height="16" rx="4" fill="#30343c"/><path d="M487 668q34 8 34 48t-34 48" fill="none" stroke="#15171b" stroke-width="11"/><rect x="425" y="806" width="62" height="20" rx="8" fill="#15171b"/>
      <rect x="462" y="664" width="9" height="126" rx="4.5" fill="#0c2a20"/><rect x="462" y="${790 - 126 * nivel / 190}" width="9" height="${126 * nivel / 190}" rx="4.5" fill="#d6ecf7"/></g>
      <path id="m-chorro" d="M588 662q7 40 6 88" fill="none" stroke="#dceefa" stroke-width="6" stroke-linecap="round" opacity="0"/>
      ${st.vacio ? '<g transform="translate(40 150)"><path d="M630 690h92l14-5" fill="none" stroke="#8d939e" stroke-width="8" stroke-linecap="round"/><path d="M630 690h92l14-5" fill="none" stroke="#e3e7ee" stroke-width="4.5" stroke-linecap="round"/></g>' : ''}
      <g id="m-mate"><path d="M560 752q-8 74 38 78 46-4 38-78Z" fill="#8a5325"/><path d="M560 752q-4 30 4 50 34 14 68 0 8-20 4-50Z" fill="#a5672f"/><ellipse cx="598" cy="752" rx="39" ry="11" fill="#c9ced6"/><ellipse cx="598" cy="751" rx="31" ry="8" fill="${st.vacio ? '#2a170a' : yerba}"/>
        ${st.vacio ? '' : `<g id="m-yerba">${st.lleno ? `<ellipse cx="604" cy="752" rx="23" ry="5.4" fill="${mezcla('#8fae4c', '#cfc7a4', k)}"/><g fill="#f1f4dc" opacity=".85"><circle cx="594" cy="752" r="2.3"/><circle cx="600" cy="754" r="1.8"/><circle cx="617" cy="753" r="2"/></g>` : ''}${k > .6 ? '<path d="M580 750l9 2M610 748l8-1M590 755l7-1M619 753l5 1" stroke="#7d7350" stroke-width="1.8" stroke-linecap="round"/>' : ''}</g>${bombilla}`}
        ${st.lleno ? '<g class="vapor" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M584 736q-9-13 0-26t0-26"/><path d="M606 734q-9-13 0-26t0-24"/></g>' : ''}</g>
      <g id="m-tira" opacity="0" fill="${yerba}"><circle cx="640" cy="770" r="9"/><circle cx="652" cy="786" r="7"/><circle cx="637" cy="792" r="8"/><circle cx="655" cy="806" r="6"/><circle cx="642" cy="812" r="7"/></g>
      <ellipse cx="1020" cy="836" rx="112" ry="25" fill="#e9ecf2"/><ellipse cx="1020" cy="832" rx="91" ry="18" fill="#cfd5e0"/>
      ${st.tost.map((b, i) => { const [x, y, r] = TOST[i]; return b >= BOCADOS ? `<g fill="#b5752f"><circle cx="${x - 12}" cy="${y + 4}" r="2.4"/><circle cx="${x + 6}" cy="${y + 9}" r="1.8"/><circle cx="${x + 15}" cy="${y + 2}" r="2.1"/></g>`
        : `<mask id="mk${i}" maskUnits="userSpaceOnUse" x="-60" y="-50" width="120" height="100"><rect x="-60" y="-50" width="120" height="100" fill="#fff"/>${(MORD[b - 1] || []).map(([a, c, d]) => `<circle cx="${a}" cy="${c}" r="${d}"/>`).join('')}</mask><g class="m-tost" id="m-t${i}"><g transform="translate(${x} ${y}) rotate(${r})"><g mask="url(#mk${i})"><path d="${PAN}" transform="translate(0 5)" fill="#8a5220"/><path d="${PAN}" fill="#b5752f"/><path d="${PAN}" transform="translate(0 -.5) scale(.88 .88)" fill="#e9bd80"/><path d="M-25-14Q-14-27 0-22 16-28 25-14 22-4 26 8 22 23 6 19-8 24-21 19-29 6-24-2Z" fill="#8f4f22"/><path d="M-15-10q13-9 27-2M-16 4q15-7 30-1" stroke="#bd7d49" stroke-width="3" fill="none" stroke-linecap="round"/></g></g></g>`; }).join('')}`;
  }
  const faltan = () => st.tost.some(b => b < BOCADOS);
  const queTermo = () => !st.agua ? 'El termo está vacío. Tocá para cargarle agua' : `Termo: ${st.agua === 1 ? 'queda 1 mate' : `quedan ${st.agua} mates`}`;
  const queMate = () => st.vacio ? 'Mate vacío. Tocá para ponerle yerba nueva' : st.lleno ? 'Tomar el mate' : lavado() ? 'El mate está lavado. Tocá para tirar la yerba' : !st.agua ? 'No queda agua. Cargá el termo' : 'Cebar un mate';
  const quePlato = () => faltan() ? 'Comer tostadas' : 'Se terminaron. Tocá para hacer más tostadas';
  function pintar() {
    if (!e) return; e.querySelector('#m-svg').innerHTML = dibujo();
    for (const [c, f] of [['termo', queTermo], ['mate', queMate], ['plato', quePlato]]) e.querySelector('.h-' + c).setAttribute('aria-label', f());
  }
  function decir(t, ms = 2600) { const m = e.querySelector('#m-msg'); m.textContent = t; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), ms); }
  const espera = ms => new Promise(r => setTimeout(r, quieto.matches ? Math.min(ms, 250) : ms));
  async function mover(sel, clase, ms) { const g = e.querySelector(sel); g?.classList.add(clase); await espera(ms); g?.classList.remove(clase); }

  // ruiditos hechos acá mismo: chorro, sorbo y mordisco
  function ruido(dur, frec, fin, g, pasos) { const v = vol(); if (!v) return; try { ac ??= new AudioContext(); ac.resume(); const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.min(1, t * 12, (1 - t) * 8) * (pasos ? Math.max(0, Math.sin(t * Math.PI * 2 * pasos)) ** 2 : 1); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), k = ac.createGain(); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(frec, ac.currentTime); f.frequency.linearRampToValueAtTime(fin, ac.currentTime + dur); k.gain.value = g * v; s.buffer = b; s.connect(f).connect(k).connect(ac.destination); s.start(); } catch {} }

  async function cebar() { decir('Cebando…', 1800); e.querySelector('#m-termo').classList.add('ceba'); await espera(520); ruido(1.1, 700, 1500, .22); e.querySelector('#m-chorro').classList.add('cae'); await espera(1100); e.querySelector('#m-chorro').classList.remove('cae'); st.agua--; st.ceb++; st.lleno = true; e.querySelector('#m-termo').classList.remove('ceba'); await espera(520); }
  async function tomar() { const g = e.querySelector('#m-mate'); g.classList.add('toma'); await espera(650); ruido(1.5, 900, 2100, .2, 5); await espera(1500); st.lleno = false; e.querySelector('#m-mate .vapor')?.remove(); g.classList.remove('toma'); await espera(600);
    decir(lavado() ? 'Este ya salió lavado' : !st.agua ? 'Era el último, no queda agua' : ['¡Qué rico!', 'Buen mate', 'Calentito', 'Gracias'][st.ceb % 4]); }
  async function tirar() { decir('Tirando la yerba…'); e.querySelector('#m-tira').classList.add('cae'); ruido(.5, 900, 400, .2); await mover('#m-mate', 'vuelca', 1300); st.vacio = true; }
  async function yerba() { decir('Yerba nueva'); ruido(.8, 2600, 3400, .12, 4); await mover('#m-mate', 'sacude', 800); st.vacio = false; st.ceb = 0; }
  async function cargar() { decir('Calentando el agua, sin que hierva…', 3000); const t = e.querySelector('#m-termo'); t.classList.add('va'); await espera(1500); ruido(1.3, 500, 1300, .2); await espera(1300); st.agua = TERMO; pintar(); const u = e.querySelector('#m-termo'); if (!quieto.matches) u.classList.add('vuelve'); await espera(600); decir('Termo lleno'); }
  async function comer() { if (!faltan()) { decir('Haciendo tostadas…'); await espera(1100); st.tost = [0, 0, 0]; return; } const i = st.tost.findIndex(b => b < BOCADOS); const g = e.querySelector('#m-t' + i); g.classList.add('muerde'); await espera(430); ruido(.42, 1900, 1200, .4, 3); await espera(300); st.tost[i]++; if (!faltan()) decir('No quedó ninguna'); }

  async function hacer(q) {
    if (ocup) return; let f;
    if (q === 'plato') f = comer;
    else if (q === 'termo') { if (!st.agua) f = cargar; else if (st.vacio) return decir('Primero ponele yerba al mate'); else if (st.lleno) return decir('Tomate ese primero'); else if (lavado()) return decir('Está lavado: tocá el mate para tirar la yerba'); else f = cebar; }
    else f = st.vacio ? yerba : st.lleno ? tomar : lavado() ? tirar : st.agua ? cebar : null;
    if (!f) return decir('No queda agua: tocá el termo'); ocup = true; try { await f(); } finally { ocup = false; guardar('merienda', st); pintar(); }
  }
  function armar(frente) {   // se llama cada vez que se dibuja la mesa
    e = frente; frente.insertAdjacentHTML('beforeend', '<button type="button" class="h-termo"></button><button type="button" class="h-mate"></button><button type="button" class="h-plato"></button><p id="m-msg" role="status"></p>');
    for (const [c, q] of [['termo', queTermo], ['mate', queMate], ['plato', quePlato]]) { const b = frente.querySelector('.h-' + c);
      b.onclick = x => { x.stopPropagation(); if (x.pointerType === 'touch') document.getElementById('pieza').classList.remove('ui'); if (x.detail) b.blur(); hacer(c); };
      ['pointerdown', 'touchstart', 'mousedown'].forEach(t => b.addEventListener(t, x => x.stopPropagation(), { passive:true }));
      b.onpointerenter = x => { if (x.pointerType === 'mouse' && !ocup) decir(q(), 1800); }; b.onfocus = () => { if (b.matches(':focus-visible') && !ocup) decir(q()); }; }
    pintar();
  }
  return { armar, hacer, st, volumen:f => vol = f };
})();
