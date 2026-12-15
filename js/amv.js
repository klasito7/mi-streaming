/* =========================================================
   📻 AM en los videos: que un vivo de YouTube suene como una AM, igual que las radios.
   El reproductor de YouTube no deja tocar su sonido, así que hago como con las radios: busco el AUDIO SOLO
   del video (por Piped, un servicio abierto que da el audio de YouTube con permiso para procesarlo),
   lo paso por el filtro AM de las radios (js/am.js) y silencio el reproductor (la imagen sigue).
   - En los vivos el audio puede ir unos segundos atrás o adelante de la imagen.
   - Si Piped no responde (sus servidores a veces se caen o YouTube los bloquea) o es Twitch/Kick:
     AMBIENTE AM (estática y fading sobre el sonido normal) y te aviso.
   On/off en ⋯ → 📻 AM en los videos. Se recuerda (videoAM).
   ========================================================= */
const AMV = (() => {
  let on = false, loopT = 0, el = null, hls = null, cur = null, busy = false, mode = '';   // mode: 'am' (audio con filtro) | 'amb…' (ambiente)
  let ctx = null, bed = null, base = null, lastSet = null, ph = 0;
  const FALLBACK = ['https://pipedapi.kavin.rocks', 'https://api.piped.yt', 'https://pipedapi.adminforge.de', 'https://piped-api.privacy.com.de', 'https://pipedapi.drgns.space', 'https://pipedapi.r4fo.com'];
  const slotI = () => { const id = AudioMgr.active; const m = id && id.match(/^slot(\d)$/); return m ? +m[1] : -1; };
  const sinkOf = i => AudioMgr.sink('slot' + i);
  function ytOf(i) {
    const s = Player.slots[i]; if (!s || s.e?.kind !== 'youtube') return null;
    let id = null; try { id = s.api?.p?.getVideoData?.().video_id; } catch {}
    return id || s.e.id || null;
  }
  const withTimeout = (url, ms = 7000) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); return fetch(url, { signal:ac.signal }).finally(() => clearTimeout(t)); };

  /* ---------- servidores de Piped (lista viva + respaldo; primero el último que anduvo) ---------- */
  async function servers() {
    let list = S.get('pipedList', null);
    if (!list || Date.now() - list.at > 12 * 3600e3) {
      try { const j = await (await withTimeout('https://piped-instances.kavin.rocks/', 6000)).json(); list = { at:Date.now(), v:j.filter(x => x.api_url && x.up_to_date !== false).map(x => x.api_url.replace(/\/$/, '')) }; S.set('pipedList', list); }
      catch { list = { at:Date.now() - 11 * 3600e3, v:[] }; }
    }
    const ok = S.get('pipedOk', null);
    return [...new Set([ok, ...list.v, ...FALLBACK].filter(Boolean))].slice(0, 8);
  }
  async function findAudio(vid) {
    for (const base of await servers()) {
      try {
        const j = await (await withTimeout(base + '/streams/' + vid)).json();
        if (j.error) continue;
        let src = null;
        if (j.livestream && j.hls) src = { hls:j.hls, live:true };
        else {
          const a = (j.audioStreams || []).filter(x => x.url && /audio\/(mp4|webm)/.test(x.mimeType || '') && !x.videoOnly);
          a.sort((x, y) => (/mp4/.test(y.mimeType) - /mp4/.test(x.mimeType)) || (y.bitrate || 0) - (x.bitrate || 0));
          if (a[0]) src = { url:a[0].url, live:false };
          else if (j.hls) src = { hls:j.hls, live:!!j.livestream };
        }
        if (src) { S.set('pipedOk', base); return src; }
      } catch {}
    }
    return null;
  }

  /* ---------- AM de verdad: el audio del video por el filtro ---------- */
  function stopAudio() {
    try { hls && hls.destroy(); } catch {} hls = null;
    if (el) { try { el.pause(); el.removeAttribute('src'); el.load(); } catch {} }
    cur = null;
  }
  async function startAM(i, vid) {
    busy = true;
    try {
      const src = await findAudio(vid);
      if (!on || slotI() !== i) return;
      if (!src) { startAmb(); toast('<b>📻 No pude sacar el audio de este video</b><small>Los servidores de audio no respondieron: queda el ambiente AM (estática y fading). Probá de nuevo en un rato.</small>', { cls:'info', force:true, ms:9000 }); return; }
      stopAmb(); stopAudio();
      if (!el) { el = document.createElement('audio'); el.id = 'amvAudio'; el.crossOrigin = 'anonymous'; el.preload = 'auto'; document.body.appendChild(el); }
      if (!(await AM.attach(el))) { startAmb(); return; }
      AM.apply(el, true);
      if (src.hls) {
        if (!window.Hls) await loadScript('https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js');
        if (window.Hls && Hls.isSupported()) { hls = new Hls({ liveSyncDurationCount:3, manifestLoadingMaxRetry:4, fragLoadingMaxRetry:6 }); hls.loadSource(src.hls); hls.attachMedia(el); }
        else el.src = src.hls;
      } else el.src = src.url;
      cur = { i, vid, live:src.live };
      el.onerror = () => { if (on && cur) { S.set('pipedOk', null); cur = null; } };   // se cayó: en la próxima vuelta busco otro servidor
      mode = 'am'; sync(true);
      el.play().catch(() => {});
      toast('📻 <b>AM en el video</b><small>' + (src.live ? 'En los vivos el audio puede ir unos segundos corrido de la imagen.' : 'Sonando por el filtro AM.') + '</small>', { cls:'info', force:true, ms:4500 });
    } finally { busy = false; }
  }
  // mantiene todo en orden: el reproductor callado, el volumen igual al tuyo, pausa con pausa, y (en videos) el mismo minuto
  function sync(first) {
    const i = cur?.i, s = i != null ? Player.slots[i] : null; if (!s || !el) return;
    const p = s.api?.p; let st = 1, vol = 1;
    try { st = p.getPlayerState(); vol = p.getVolume() / 100; if (!p.isMuted()) p.mute(); } catch {}
    el.volume = Math.max(0, Math.min(1, vol));
    AM.apply(el, true);
    if (st === 2 && !el.paused) el.pause();
    if (st === 1 && el.paused) el.play().catch(() => {});
    if (!cur.live && (first || st === 1)) { try { const t = p.getCurrentTime(); if (Math.abs(el.currentTime - t) > 1.5) el.currentTime = t; } catch {} }
  }

  /* ---------- ambiente AM (si no hay audio aparte) ---------- */
  function startAmb() {
    if (!mode.startsWith('amb')) mode = 'amb'; if (bed) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {});
      const c = ctx, len = c.sampleRate * 3, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 5 : 1);
      const n = c.createBufferSource(); n.buffer = nb; n.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .6;
      const g = c.createGain(); g.gain.value = 0; n.connect(bp).connect(g).connect(c.destination); n.start();
      bed = { n, g };
    } catch {}
  }
  function stopAmb() {
    if (bed) { try { bed.n.stop(); bed.g.disconnect(); } catch {} bed = null; }
    const k = AudioMgr.sink(AudioMgr.active || ''); if (k && k.setVol && k.getVol && base != null) { try { k.setVol(base); } catch {} }
    base = lastSet = null;
  }
  function ambTick() {
    const k = AudioMgr.active && /^(slot|music)/.test(AudioMgr.active) ? AudioMgr.sink(AudioMgr.active) : null;
    let vol = 0, muted = true; try { if (k) { muted = !!k.muted?.(); vol = k.getVol ? k.getVol() : 1; } } catch {}
    if (k && k.setVol && k.getVol && !muted) {
      if (base == null || (lastSet != null && Math.abs(vol - lastSet) > .03)) base = vol;
      ph += .25; lastSet = Math.max(0, Math.min(1, base * (.8 + .14 * Math.sin(ph * .7) + .06 * Math.sin(ph * 2.3)))); try { k.setVol(lastSet); } catch {}
    }
    if (bed) bed.g.gain.setTargetAtTime(muted ? 0 : AM.stat * .05 * Math.max(.3, base ?? vol), ctx.currentTime, .2);
  }

  /* ---------- la vuelta (cada 250 ms) ---------- */
  let n = 0;
  function loop() {
    if (!on) return;
    const i = slotI(), vid = i >= 0 ? ytOf(i) : null;
    if (vid) {
      if (cur && (cur.i !== i || cur.vid !== vid)) stopAudio();   // cambiaste de video o de pantalla
      if (!cur && !busy && mode !== 'amb-' + vid) { stopAmb(); mode = ''; startAM(i, vid).then(() => { if (mode === 'amb') mode = 'amb-' + vid; }); }
      if (cur && ++n % 4 === 0) sync();
      if (mode.startsWith('amb')) ambTick();
    } else {
      // no hay YouTube enfocado (Twitch, Kick, radio, nada): sin audio aparte; ambiente si hay video sonando
      if (cur) { const ci = cur.i; stopAudio(); try { AudioMgr.active === 'slot' + ci && sinkOf(ci)?.unmute(); } catch {} }
      if (i >= 0) { startAmb(); ambTick(); } else if (bed) stopAmb();
    }
  }

  function set(v, quiet) {
    v = !!v; if (v === on) return;
    on = v; S.set('videoAM', on); clearInterval(loopT);
    if (on) { mode = ''; loopT = setInterval(loop, 250); loop(); if (!quiet && slotI() < 0) toast('📻 <b>AM en los videos prendido</b><small>Se aplica cuando pongas un video.</small>', { cls:'info', force:true, ms:4000 }); }
    else {
      const i = cur?.i; stopAudio(); stopAmb(); mode = '';
      if (i != null && AudioMgr.active === 'slot' + i) { try { sinkOf(i)?.unmute(); } catch {} }
      if (!quiet) toast('📻 AM apagado', { cls:'info', force:true, ms:2500 });
    }
  }
  // se recuerda prendido: arranca con el primer toque (el navegador no deja sonar antes)
  if (S.get('videoAM', false)) ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, function once() { removeEventListener('pointerdown', once); removeEventListener('keydown', once); if (!on) set(true, true); }, { passive:true }));

  return { get on() { return on; }, get mode() { return mode; }, toggle() { set(!on); }, set };
})();
