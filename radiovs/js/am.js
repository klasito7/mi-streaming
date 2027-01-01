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
  const ac = () => { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; try { ctx = new A({ latencyHint:.2 }); } catch { ctx = new A(); } } return ctx;   /* Radiovs: reserva de sonido más grande; con la mínima, los auriculares Bluetooth se entrecortan */ };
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
