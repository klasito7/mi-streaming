/* 📻 La radio de FUNVS, arriba de la mesa ratona: tocándola la agarrás con la mano y se maneja igual que allá.
   El filtro AM (../js/am.js) y la radio dibujada con sus cuatro modelos (../js/pocket.js) son copia tal cual; si cambian en FUNVS se vuelven a copiar.
   Usa las radios guardadas en FUNVS de este aparato; si no hay ninguna, las de la lista de abajo. */
const LaRadio = (() => {
  const S = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const TW = 'https://playerservices.streamtheworld.com/api/livestream-redirect/';
  const BASE = [['Radio Mitre AM 790', TW + 'AM790_56.mp3'], ['La Red AM 910', TW + 'LA_RED_AM910AAC.aac'], ['Rivadavia AM 630', TW + 'RIVADAVIAAAC.aac'], ['Continental AM 590', 'https://frontend.radiohdvivo.com/continental/live'], ['La 100', TW + 'FM999_56AAC.aac'], ['Aspen', TW + 'ASPEN.mp3'], ['Metro', TW + 'METRO.mp3'], ['Blue', TW + 'BLUE_FM_100_7AAC.aac'], ['Radio Disney', TW + 'DISNEY_ARG_BA.mp3'], ['Cadena 3', TW + 'RADIO3.mp3'], ['Urbana Play', 'https://cdn.instream.audio:9660/stream']].map(([name, url]) => ({ name, url }));
  const mias = () => { const l = S.get('hub2', {})?.radios; return Array.isArray(l) && l.some(r => r?.url) ? l.filter(r => r?.url) : BASE; };
  const db = { radios:mias() }, Lite = { tv:false };
  let avT; const toast = h => { const e = document.getElementById('r-msg'); if (!e) return; const d = document.createElement('div'); d.innerHTML = h; e.textContent = d.textContent.replace(/^[^\wÁÉÍÓÚ¿¡]+/, ''); e.classList.add('on'); clearTimeout(avT); avT = setTimeout(() => e.classList.remove('on'), 3200); };
  // suspensión
  const Reloj = { sleepAt:0, sleepTotal:0, get sleepLeft() { return this.sleepAt ? Math.max(1, Math.ceil((this.sleepAt - Date.now()) / 6e4)) : 0; },
    sleepIn(m) { this.sleepAt = m ? Date.now() + m * 6e4 : 0; this.sleepTotal = m; Radio.sleepChanged(); toast(m ? `Se apaga en ${m} minutos` : 'Suspensión apagada'); } };
  setInterval(() => { if (!Reloj.sleepAt) return; if (Date.now() >= Reloj.sleepAt) { Reloj.sleepAt = Reloj.sleepTotal = 0; Radio.pausa(); Radio.sleepChanged(); } Pocket.zz(); }, 1000);
  const AudioMgr = { focus() { Radio.audio.muted = false; }, sink:() => ({ toggle:() => Radio.alternar() }) };

/* =========================================================
   📻 Filtro AM: que cualquier radio suene como una AM de bolsillo.
   Cadena (Web Audio): mono → corta graves (300 Hz) y agudos (3,6 kHz) con pendiente fuerte → cuerpo en 600 Hz y
   "presencia" en 1,1 kHz → saturación suave de parlantito → compresor (todo parejo, como la AM) → un poco de estática
   y de fading (la señal va y viene apenas). Es la idea de tu ecualización (graves abajo, medios arriba, agudos apenas)
   pero con cortes más prolijos, que es lo que hace sonar "a AM" y no solo "a radio con poco grave".
   Para pasar el sonido por el filtro la radio tiene que dejarlo (CORS). Las que no, suenan normal y te aviso.
   ========================================================= */
const AM = (() => {
  let ctx = null, on = S.get('radioAM', false), stat = S.get('amStatic', .35);
  const cors = S.get('amCors', {});
  const ac = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; };
  // el audio del navegador arranca "dormido" hasta que tocás algo: lo despierto en cada toque/tecla
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }, { passive:true }));
  async function ready() {
    try { const c = ac(); if (c.state !== 'running') await Promise.race([c.resume(), new Promise(r => setTimeout(r, 400))]); return c.state === 'running'; } catch { return false; }
  }
  // la cadena del filtro (sirve para cualquier fuente: una radio, o el sonido de la pestaña en la ventanita AM de los videos)
  function chain(c) {
    const f = (type, freq, Q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = Q; if (g != null) n.gain.value = g; return n; };
    const mono = c.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers';
    const sh = c.createWaveShaper(); { const k = 5, n = 1024, cu = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; cu[i] = (1 + k) * x / (1 + k * Math.abs(x)); } sh.curve = cu; sh.oversample = '2x'; }
    const pre = c.createGain(); pre.gain.value = .6;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -26; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2; comp.knee.value = 8;
    const out = c.createGain(); out.gain.value = 1.35;
    const lfo = c.createOscillator(), lfoG = c.createGain(); lfo.frequency.value = .13; lfoG.gain.value = .06; lfo.connect(lfoG).connect(out.gain); lfo.start();
    const len = c.sampleRate * 2, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .0015 ? 4 : 1);   // siseo + algún "crac"
    const noise = c.createBufferSource(); noise.buffer = nb; noise.loop = true;
    const ng = c.createGain(); ng.gain.value = 0; noise.connect(f('bandpass', 2300, .6)).connect(ng); noise.start();
    [mono, f('highpass', 300, .7), f('highpass', 300, .7), f('peaking', 600, .8, 2), f('peaking', 1100, .9, 4), pre, sh, f('lowpass', 3600, .7), f('lowpass', 3600, .7), comp, out]
      .reduce((a, b) => a.connect(b));
    return { first:mono, out, ng };
  }
  function build(el) {
    const c = ac(), src = c.createMediaElementSource(el), k = chain(c);
    const master = c.createGain(); master.connect(c.destination);
    el._am = { src, first:k.first, out:k.out, ng:k.ng, master, on:null };
  }
  // enruta el elemento: por el filtro (want) o directo
  function apply(el, want) {
    const g = el && el._am; if (!g) return;
    if (g.on !== want) {
      const c = ac();
      try { g.src.disconnect(); } catch {} try { g.out.disconnect(); } catch {} try { g.ng.disconnect(); } catch {}
      if (want) { g.src.connect(g.first); g.out.connect(g.master); g.ng.connect(g.master); } else g.src.connect(g.master);
      g.on = want;
    }
    g.ng.gain.value = want ? stat * .035 * (el.muted ? 0 : el.volume) : 0;
  }
  async function attach(el) { if (el._am) return true; if (!(await ready())) return false; try { build(el); return true; } catch (e) { console.warn('AM', e); return false; } }
  return {
    get on() { return on; }, set(v) { on = !!v; S.set('radioAM', on); },
    get stat() { return stat; }, setStatic(v) { stat = Math.max(0, Math.min(1, +v)); S.set('amStatic', stat); },
    usable: (r, isHls) => isHls || cors[r.url] !== false,
    markCors(url, ok) { cors[url] = ok; S.set('amCors', cors); },
    attach, apply, ready, chain,
    // 🌙 apagado programado: el último minuto baja a cero desde el propio audio (sigue andando aunque el celu congele la página)
    sleepRamp(el, at) {
      const g = el && el._am; if (!g || !ctx) return false;
      const p = g.master.gain, now = ctx.currentTime; p.cancelScheduledValues(now); p.setValueAtTime(p.value, now);
      if (!at) { p.setValueAtTime(1, now); return true; }
      const secs = Math.max(0, (at - Date.now()) / 1000);
      p.setValueAtTime(1, now + Math.max(0, secs - 60)); p.linearRampToValueAtTime(0, now + secs + .05);
      return true;
    },
  };
})();


  /* ---------- el sonido: mismo comportamiento que la radio de FUNVS (filtro AM, reconexión sola, HLS) ---------- */
  const Radio = (() => {
    let audio = document.createElement('audio'), hls = null, cur = null, userPaused = false, amWanted = false, retries = 0, lastOk = 0, recT = null, lastT = 0, still = 0;
    audio.id = 'radioAudio'; audio.preload = 'none'; audio.volume = S.get('vol', 1) || 1; document.body.append(audio); bind(audio);
    const esHls = r => /\.m3u8(\?|$)/i.test(r.url) || !!r.hls, bar = () => { try { Pocket.sync(); } catch {} };
    const err = () => toast(`No pude poner ${esc(cur?.name || 'la radio')}. Probá otra.`);
    const cargarHls = () => window.Hls ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    function swapAudio(cors) { const old = audio, el = document.createElement('audio'); el.id = 'radioAudio'; el.preload = 'none'; if (cors) el.crossOrigin = 'anonymous'; el.volume = old.volume; audio = el;
      try { old.pause(); old.removeAttribute('src'); old.load(); } catch {} old.replaceWith(el); bind(el); }
    function reconnect() { if (!cur || userPaused) return; if (Date.now() - lastOk > 60e3 && retries > 8) retries = 0; retries++; if (retries === 8) err();
      clearTimeout(recT); recT = setTimeout(() => { if (cur && !userPaused) play(cur); }, Math.min(30e3, 1200 * retries)); }
    function bind(el) {
      ['play', 'pause', 'playing'].forEach(ev => el.addEventListener(ev, () => cur && bar()));
      el.addEventListener('volumechange', () => { if (el._am) AM.apply(el, AM.on && amWanted); bar(); });
      el.addEventListener('playing', () => { lastOk = Date.now(); retries = 0; if (amWanted && cur && !hls && el.crossOrigin != null) AM.markCors(cur.url, true); });
      el.addEventListener('ended', reconnect); el.addEventListener('stalled', () => setTimeout(() => { if (el === audio && cur && audio.readyState < 3 && !audio.paused) reconnect(); }, 8000));
      el.addEventListener('error', () => { if (el !== audio || !cur || !audio.getAttribute('src')) return;
        if (el.crossOrigin != null && amWanted && !hls) { AM.markCors(cur.url, false); swapAudio(false); if (AM.on) toast('Esta radio no deja usar el filtro AM. Suena normal.'); return play(cur); }   // no dio permiso: va sin filtro
        if (retries >= 2 && cur.alt?.length) { const nx = cur.alt[0]; retries = 0; return play({ ...cur, url:nx, hls:/m3u8/i.test(nx), alt:cur.alt.slice(1) }); }
        if (retries < 2) reconnect(); else { err(); userPaused = true; bar(); } });
    }
    async function play(r) {
      if (r.url !== cur?.url) retries = 0; cur = r; userPaused = false; clearTimeout(recT); if (hls) { hls.destroy(); hls = null; }
      const H = esHls(r), puede = AM.usable(r, H), wantAM = AM.on && puede, graph = (wantAM || Reloj.sleepAt > Date.now()) && puede;
      if (audio._am && !puede) swapAudio(false); else if (graph && !audio._am && !H && audio.crossOrigin == null) swapAudio(true);
      if (graph && !audio._am) { if (!H) audio.crossOrigin = 'anonymous'; await AM.attach(audio); } if (cur !== r) return;
      AM.apply(audio, wantAM); AM.sleepRamp(audio, Reloj.sleepAt); amWanted = graph; audio.muted = false;
      if (H && !audio.canPlayType('application/vnd.apple.mpegurl')) {
        try { await cargarHls(); if (cur !== r) return; hls = new Hls({ maxBufferLength:40, liveSyncDurationCount:4, liveMaxLatencyDurationCount:12 }); hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) { if (d.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(); else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError(); } }); hls.loadSource(r.url); hls.attachMedia(audio); } catch { audio.src = r.url; }
      } else audio.src = r.url;
      audio.play().catch(() => {}); bar();
    }
    async function setAM(v) { AM.set(v); if (!cur) return bar(); const H = esHls(cur); if (v && !AM.usable(cur, H)) return toast('Esta radio no deja usar el filtro AM. Suena normal.'); if (audio._am) { AM.apply(audio, v && AM.usable(cur, H)); amWanted = true; } else if (v && !audio.paused) play(cur); }
    const pausa = () => { userPaused = true; audio.pause(); bar(); };
    setInterval(() => { if (!cur || userPaused || audio.paused) { still = 0; return; } if (audio.currentTime === lastT) { if (++still >= 3) { still = 0; reconnect(); } } else { still = 0; lastT = audio.currentTime; } }, 5000);
    addEventListener('online', () => { if (cur && !userPaused) { retries = 0; reconnect(); } });
    return { play, setAM, pausa, alternar() { if (!cur) return; if (audio.paused) play(cur); else pausa(); },   // al volver a prender engancha el vivo, no lo que quedó guardado
      skip(d) { const l = db.radios, i = l.findIndex(x => x.url === cur?.url); play(l[(i + d + l.length) % l.length]); },
      sleepChanged() { if (!cur || audio.paused) return; if (audio._am) AM.sleepRamp(audio, Reloj.sleepAt); else if (Reloj.sleepAt && AM.usable(cur, esHls(cur))) play(cur); },
      get current() { return cur; }, get audio() { return audio; } };
  })();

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
    const fm = r ? fmOf(Math.max(0, i), radios().length) : '';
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
      const ae = document.activeElement && p.contains(document.activeElement) ? document.activeElement : null;
      const key = ae ? (ae.dataset.pk ? `[data-pk="${ae.dataset.pk}"]` : ae.classList.contains('vol') ? '.pk-knob.vol' : ae.classList.contains('tune') ? '.pk-knob.tune' : '') : '';
      p.replaceWith(n); if (n.closest('.pk-stage')) fit(); if (key) n.querySelector(key)?.focus();
    });
  }
  // 📐 el reproductor ocupa todo el lugar disponible (como Handyvs): agranda o achica la radio para que entre entera
  function fit() {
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
  // actualiza solo el contador de la suspensión (cada segundo, sin redibujar la radio)
  function zz() { const t = zzTxt(); document.querySelectorAll('.pocket .pk-zz').forEach(e => { if (e.textContent !== t) e.textContent = t; });
    document.querySelectorAll('.pocket [data-pk=zz]').forEach(b => b.classList.toggle('pk-zon', !!t)); }
  return { html, sync, fit, zz };
})();


  /* ---------- en la mesa y en la mano ---------- */
  const DEF = `<defs><linearGradient id="rp" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#d9a27c"/><stop offset="1" stop-color="#a96f4c"/></linearGradient><linearGradient id="rd" x1="1" x2="0"><stop offset="0" stop-color="#a86d4a"/><stop offset=".45" stop-color="#d39a74"/><stop offset="1" stop-color="#e0ab86"/></linearGradient><linearGradient id="rt" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stop-color="#b57a55"/><stop offset=".6" stop-color="#dca37d"/><stop offset="1" stop-color="#e6b490"/></linearGradient></defs>`;
  const PALMA = `<svg class="r-palma" viewBox="0 0 460 420" aria-hidden="true">${DEF}<path d="M22 40C-8 120 20 210 96 262L120 420H350L364 270C440 220 470 140 440 60Z" fill="url(#rp)"/><path d="M92 300C170 272 300 272 372 300L392 420H72Z" fill="#f3f5fa"/><path d="M92 300C170 272 300 272 372 300L375 322C300 294 170 294 89 322Z" fill="#2f62d8"/><path d="M150 340q6 40 0 80M300 340q-4 40 4 80" stroke="#c9d1e2" stroke-width="5" fill="none"/></svg>`;
  const dedo = y => `<path d="M100 ${y + 2}L40 ${y}Q20 ${y + 1} 20 ${y + 18}T40 ${y + 36}L100 ${y + 36}Z" fill="url(#rd)" stroke="#8a5638" stroke-width="1.5"/><path d="M42 ${y + 7}Q25 ${y + 6} 25 ${y + 18}T42 ${y + 29}Q48 ${y + 18} 42 ${y + 7}Z" fill="#f0cdb5" stroke="#b98360"/><path d="M74 ${y + 7}q5 11 -1 22" stroke="#9a6243" stroke-width="1.6" fill="none" opacity=".7"/>`;
  const DEDOS = `<svg class="r-dedos" viewBox="0 0 100 170" aria-hidden="true">${dedo(4)}${dedo(44)}${dedo(84)}${dedo(124)}</svg>`;
  const PULGAR = `<svg class="r-pulgar" viewBox="0 0 120 220" aria-hidden="true"><path d="M2 214C-6 140 14 76 52 24 66 4 92 2 104 18 114 34 108 54 96 72 76 104 66 150 62 214Z" fill="url(#rt)" stroke="#8a5638" stroke-width="1.5"/><path d="M62 30C72 14 92 12 99 24 104 36 98 50 88 62 74 62 60 50 62 30Z" fill="#f3d3bd" stroke="#b98360"/><path d="M34 84q18 2 26 14M24 106q18 2 26 14" stroke="#9a6243" stroke-width="1.8" fill="none" opacity=".7"/></svg>`;
  let caja, mesa, boton, agarrada = false;
  function medir() {
    const f = document.getElementById('frente'); if (!caja || !f?.offsetWidth) return; const u = f.offsetWidth / 1600, p = mesa.querySelector('.pocket'), ab = mesa.firstElementChild;
    const h = p.offsetHeight + parseFloat(getComputedStyle(p).marginTop), k = Math.min(172 * u / h, 178 * u / p.offsetWidth); ab.style.transform = `translateX(-50%) scale(${k})`; boton.style.width = Math.max(44, p.offsetWidth * k) + 'px'; boton.style.height = Math.max(44, h * k) + 'px';
    const P = document.getElementById('pieza'), W = P.clientWidth, H = P.clientHeight, angosto = W < 760, c = caja.querySelector('.pocket'), r = caja.querySelector('.r-apa'); r.style.zoom = 1;
    const ch = c.offsetHeight + parseFloat(getComputedStyle(c).marginTop); r.style.zoom = Math.max(.5, Math.min(angosto ? W * .8 / c.offsetWidth : W * .29 / c.offsetWidth, H * (angosto ? .5 : .68) / ch, 1.7)).toFixed(3); caja.style.setProperty('--rx', angosto ? '50%' : Math.max(r.offsetWidth * r.style.zoom / 2 + 48, W / 2 - f.offsetWidth * .34) + 'px');
  }
  function agarrar(si = true) { agarrada = si; db.radios = mias(); document.body.classList.toggle('conradio', si); mesa.firstElementChild.inert = true; caja.inert = !si; boton.setAttribute('aria-hidden', si); boton.tabIndex = si ? -1 : 0; Pocket.sync(); medir();
    if (si) caja.querySelector('[data-pk=pow]')?.focus({ preventScroll:true }); else boton.focus({ preventScroll:true }); }
  function armar(frente, pieza) {
    mesa = document.createElement('div'); mesa.id = 'r-mesa'; mesa.innerHTML = `<div class="r-apa" inert aria-hidden="true">${Pocket.html(false)}</div><button type="button" class="h-radio" aria-label="Agarrar la radio" title="Agarrar la radio"></button>`; boton = mesa.querySelector('.h-radio'); boton.onclick = () => agarrar(); frente.append(mesa);
    caja = document.createElement('div'); caja.id = 'r-mano'; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'La radio en la mano'); caja.inert = true; caja.innerHTML = `${PALMA}<div class="r-apa">${Pocket.html(true)}${PULGAR}${DEDOS}</div><button type="button" id="r-dejar">Dejar en la mesa</button>`; caja.querySelector('#r-dejar').onclick = () => agarrar(false);
    caja.addEventListener('keydown', e => { if (e.key === 'Escape') agarrar(false); e.stopPropagation(); });   // con la radio en la mano las teclas son de la radio
    const m = document.createElement('p'); m.id = 'r-msg'; m.setAttribute('role', 'status'); pieza.append(caja, m);
    new ResizeObserver(medir).observe(frente); new MutationObserver(medir).observe(mesa.firstElementChild, { childList:true }); document.fonts?.ready.then(medir); medir();
  }
  return { armar, agarrar, Radio, AM, db, get enMano() { return agarrada; } };
})();
