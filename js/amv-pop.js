/* 📻 Ventanita FUNVS AM: toma el sonido de la pestaña de FUNVS (Chrome pregunta cuál), lo silencia allá
   y lo devuelve acá pasado por el filtro AM de las radios. Tiene que quedar abierta (se puede minimizar). */
(() => {
  const $ = id => document.getElementById(id);
  const S = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  let stream = null, ctx = null, k = null, stat = S.get('amStatic', .35);
  const say = h => { $('msg').innerHTML = h; };
  // la misma cadena de las radios (js/am.js), armada acá con el audio de esta ventanita
  function chain(c) {
    const f = (type, freq, Q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = Q; if (g != null) n.gain.value = g; return n; };
    const mono = c.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers';
    const sh = c.createWaveShaper(); { const kk = 5, n = 1024, cu = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; cu[i] = (1 + kk) * x / (1 + kk * Math.abs(x)); } sh.curve = cu; sh.oversample = '2x'; }
    const pre = c.createGain(); pre.gain.value = .6;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -26; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2; comp.knee.value = 8;
    const out = c.createGain(); out.gain.value = 1.35;
    const lfo = c.createOscillator(), lfoG = c.createGain(); lfo.frequency.value = .13; lfoG.gain.value = .06; lfo.connect(lfoG).connect(out.gain); lfo.start();
    const len = c.sampleRate * 2, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .0015 ? 4 : 1);
    const noise = c.createBufferSource(); noise.buffer = nb; noise.loop = true;
    const ng = c.createGain(); ng.gain.value = 0; noise.connect(f('bandpass', 2300, .6)).connect(ng); noise.start();
    [mono, f('highpass', 300, .7), f('highpass', 300, .7), f('peaking', 600, .8, 2), f('peaking', 1100, .9, 4), pre, sh, f('lowpass', 3600, .7), f('lowpass', 3600, .7), comp, out].reduce((a, b) => a.connect(b));
    // la estática sigue a la señal: si el video está en silencio, casi no se oye
    const an = c.createAnalyser(); an.fftSize = 512; mono.connect(an);
    const buf = new Float32Array(an.fftSize);
    setInterval(() => { an.getFloatTimeDomainData(buf); let r = 0; for (const x of buf) r += x * x; r = Math.sqrt(r / buf.length);
      ng.gain.setTargetAtTime(stat * .035 * Math.min(1, r * 8 + .08), c.currentTime, .15); }, 120);
    return { first:mono, out, ng };
  }
  async function go() {
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video:true, audio:{ suppressLocalAudioPlayback:true, echoCancellation:false, noiseSuppression:false, autoGainControl:false },
        preferCurrentTab:false, selfBrowserSurface:'exclude', surfaceSwitching:'exclude', systemAudio:'exclude', monitorTypeSurfaces:'exclude' });
    } catch { return say('No se eligió ninguna pestaña. Volvé a tocar <b>📻 Sintonizar FUNVS</b>.'); }
    stream.getVideoTracks().forEach(t => t.stop());   // la imagen no hace falta
    const a = stream.getAudioTracks()[0];
    if (!a) { stream.getTracks().forEach(t => t.stop()); return say('Esa pestaña se compartió <b>sin audio</b>. Volvé a intentar y activá <b>“Compartir también el audio de la pestaña”</b>.'); }
    ctx = new AudioContext(); if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    k = chain(ctx); ctx.createMediaStreamSource(new MediaStream([a])).connect(k.first); k.out.connect(ctx.destination); k.ng.connect(ctx.destination);
    a.addEventListener('ended', () => window.close());   // dejaste de compartir desde Chrome: se apaga
    $('go').hidden = true; $('off').hidden = false; $('srow').hidden = false; $('lamp').classList.add('on');
    say('Sonando en AM 📻 Dejá esta ventanita abierta (la podés minimizar). Para volver al sonido normal, apagala acá o con 📻 AM en FUNVS.');
    setInterval(() => { $('needle').style.left = (38 + Math.random() * 4) + '%'; }, 1500);
  }
  $('st').value = stat;
  $('st').oninput = e => { stat = +e.target.value; S.set('amStatic', stat); };
  $('go').onclick = go;
  $('off').onclick = () => window.close();
  addEventListener('pagehide', () => { try { stream && stream.getTracks().forEach(t => t.stop()); } catch {} });
  if (!navigator.mediaDevices?.getDisplayMedia) say('Este navegador no deja tomar el sonido de una pestaña. Usá Chrome en la PC.');
})();
