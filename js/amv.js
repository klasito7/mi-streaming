/* =========================================================
   📻 AM en los videos (YouTube, Twitch, Kick): que un vivo suene como si lo escucharas en una AM.
   El navegador no deja tocar el sonido de adentro de un reproductor de YouTube, así que hay dos maneras:
   - PC (Chrome): AM DE VERDAD. Se abre una ventanita "FUNVS AM" que toma el sonido de la pestaña de FUNVS
     (Chrome te pregunta qué pestaña compartir: elegís FUNVS con "compartir audio"), lo silencia acá y lo pasa
     por el mismo filtro de las radios (voz finita, saturación, estática, fading). La ventanita tiene que
     quedar abierta (se puede minimizar). Si la cerrás, se apaga.
   - Celu y tele: AMBIENTE AM. Estática y chasquidos de fondo + el volumen del video va y viene apenas
     (el fading de la onda media). La voz no se afina, pero da la sensación.
   On/off con el botón 📻 AM de la barra del video. Se recuerda (videoAM).
   ========================================================= */
const AMV = (() => {
  let on = false, pop = null, popT = 0, ctx = null, bed = null, fadeT = 0, base = null, lastSet = null, ph = 0;
  const ANDROID = /Android/i.test(navigator.userAgent);
  const real = () => Device.mode !== 'tv' && !ANDROID && !window.FUNVSNative && !!navigator.mediaDevices?.getDisplayMedia;
  const sink = () => { const id = AudioMgr.active; return id && /^(slot|music)/.test(id) ? AudioMgr.sink(id) : null; };

  /* ---------- ambiente (celu y tele) ---------- */
  function startBed() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (bed) return;
      const c = ctx, len = c.sampleRate * 3, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 5 : 1);   // siseo + chasquidos
      const n = c.createBufferSource(); n.buffer = nb; n.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .6;
      const g = c.createGain(); g.gain.value = 0;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .09; lg.gain.value = .35;   // la estática también va y viene
      n.connect(bp).connect(g).connect(c.destination); n.start();
      bed = { n, g, lfo, lg }; lfo.connect(lg); lfo.start();
    } catch (e) { console.warn('AMV', e); }
  }
  function stopBed() { if (!bed) return; try { bed.n.stop(); bed.lfo.stop(); bed.g.disconnect(); } catch {} bed = null; }
  // cada 250 ms: la estática sigue el volumen del video (si está muteado, nada) y el video hace "fading" suave
  function tick() {
    const s = sink();
    let vol = 0, muted = true;
    try { if (s) { muted = !!s.muted?.(); vol = s.getVol ? s.getVol() : 1; } } catch {}
    if (s && s.setVol && s.getVol && !muted) {   // solo si puedo leer el volumen (si no, no lo toco)
      if (base == null || (lastSet != null && Math.abs(vol - lastSet) > .03)) base = vol;   // lo cambiaste vos: ese es el nuevo volumen
      ph += .25;
      const f = .8 + .14 * Math.sin(ph * .7) + .06 * Math.sin(ph * 2.3);                      // 0,6 a 1: la señal va y viene
      lastSet = Math.max(0, Math.min(1, base * f)); try { s.setVol(lastSet); } catch {}
    }
    if (bed) { const st = typeof AM !== 'undefined' ? AM.stat : .35; bed.g.gain.setTargetAtTime(muted ? 0 : st * .05 * Math.max(.3, base ?? vol), ctx.currentTime, .2); }
  }
  function restoreVol() { const s = sink(); if (s && s.setVol && s.getVol && base != null) { try { s.setVol(base); } catch {} } base = lastSet = null; }

  /* ---------- AM de verdad (PC) ---------- */
  function openPop() {
    pop = window.open('amv.html', 'funvsam', 'width=380,height=330');
    if (!pop) { toast('<b>📻 No se pudo abrir la ventanita AM</b><small>Chrome la bloqueó: permití las ventanas emergentes para FUNVS y volvé a tocar 📻 AM</small>', { cls:'info', force:true, ms:9000 }); return false; }
    clearInterval(popT); popT = setInterval(() => { if (pop && pop.closed) { clearInterval(popT); pop = null; if (on) set(false, true); } }, 1000);
    return true;
  }

  function set(v, quiet) {
    v = !!v;
    if (v === on && !(v && real() && (!pop || pop.closed))) return paint();
    on = v; S.set('videoAM', on);
    clearInterval(fadeT); stopBed(); restoreVol();
    if (on) {
      if (real()) { if (!openPop()) { on = false; S.set('videoAM', false); } }
      else { startBed(); fadeT = setInterval(tick, 250); if (!quiet) toast('📻 <b>Ambiente AM</b><small>Estática y fading sobre el video. En la PC con Chrome suena como AM de verdad.</small>', { cls:'info', force:true, ms:5000 }); }
    } else {
      if (pop && !pop.closed) { try { pop.close(); } catch {} } pop = null; clearInterval(popT);
      if (!quiet) toast('📻 AM apagado', { cls:'info', force:true, ms:2500 });
    }
    paint();
  }
  function paint() { try { Player.paintActs(); } catch {} }

  // en el celu y la tele se recuerda prendido (en la PC hay que volver a elegir la pestaña, así que arranca apagado)
  if (S.get('videoAM', false) && !real()) addEventListener('pointerdown', function once() { removeEventListener('pointerdown', once); if (!on) set(true, true); }, { passive:true });
  addEventListener('keydown', function once() { removeEventListener('keydown', once); if (S.get('videoAM', false) && !real() && !on) set(true, true); });

  return { get on() { return on; }, get real() { return real(); }, toggle() { set(!on); }, set };
})();
