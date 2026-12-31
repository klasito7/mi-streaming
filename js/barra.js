/* =========================================================
   ⏳ La barra de abajo (página y Pantalla TV):
   - El clima de Monte Grande: emoji + temperatura en °C + cómo está ("Nublado").
   - Cada tanto (en momentos al azar) pasa el pronóstico de los próximos 3 días.
   - Cuentas regresivas que cargás vos (⚙ Ajustes → Pantalla): Navidad, tu cumpleaños… sale la más cercana.
   Se guarda en db.cuentas (sincronizado).
   ========================================================= */
const Barra = (() => {
  const MG = [-34.8157, -58.4687], DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  let wx = S.get('mgWx', null), fcUntil = 0, nextFc = Date.now() + (60 + Math.random() * 120) * 1e3;
  const ico = (c, day = 1) => c === 0 ? (day ? '☀️' : '🌙') : c <= 2 ? (day ? '🌤️' : '☁️') : c === 3 ? '☁️' : c === 45 || c === 48 ? '🌫️' : c >= 95 ? '⛈️' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? '🌨️' : c >= 80 ? '🌦️' : c >= 51 ? '🌧️' : '☁️';
  const txt = c => c === 0 ? 'Despejado' : c === 1 ? 'Casi despejado' : c === 2 ? 'Algo nublado' : c === 3 ? 'Nublado' : c === 45 || c === 48 ? 'Niebla' : c >= 95 ? 'Tormenta' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'Nieve' : c >= 80 ? 'Chaparrones' : c >= 61 ? 'Lluvia' : c >= 51 ? 'Llovizna' : '';

  async function load() {
    if (wx && Date.now() - wx.at < 20 * 60e3) return paint();
    try {
      const j = await meteo({ latitude:MG[0], longitude:MG[1], current:'temperature_2m,weather_code,is_day', daily:'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max', timezone:'America/Argentina/Buenos_Aires', forecast_days:4 });
      const x = Array.isArray(j) ? j[0] : j;
      wx = { at:Date.now(), t:Math.round(x.current.temperature_2m), c:x.current.weather_code, day:x.current.is_day,
        d:(x.daily.time || []).map((d, k) => ({ d, mx:Math.round(x.daily.temperature_2m_max[k]), mn:Math.round(x.daily.temperature_2m_min[k]), c:x.daily.weather_code[k], p:x.daily.precipitation_probability_max?.[k] })) };
      S.set('mgWx', wx);
    } catch {}
    paint();
  }

  /* ---------- cuentas regresivas ---------- */
  const C = () => { if (!Array.isArray(db.cuentas)) db.cuentas = [{ id:'navidad', name:'Navidad', ic:'🎄', at:'2026-12-25T00:00', yearly:true }]; return db.cuentas; };
  // la próxima vez que toca (las de todos los años se repiten); hasta 24 h después del momento, dice "¡Hoy!"
  function when(c) {
    const t = Date.parse(c.at + ':00-03:00'); if (!t) return null;
    if (!c.yearly) return t;
    const d = new Date(t), now = new Date();
    for (let y = now.getFullYear() - 1; y <= now.getFullYear() + 1; y++) { const x = new Date(d); x.setFullYear(y); if (x.getTime() > Date.now() - 864e5) return x.getTime(); }
    return null;
  }
  // en la barra, las de todos los años salen recién cuando faltan 60 días o menos (nada de "Navidad, faltan 359 días")
  const nearest = () => C().map(c => ({ c, t:when(c) })).filter(x => x.t && x.t > Date.now() - 864e5 && (!x.c.yearly || x.t < Date.now() + 60 * 864e5)).sort((a, b) => a.t - b.t)[0];
  const pad = n => String(n).padStart(2, '0');
  function fmt(ms) {
    if (ms <= 0) return '¡Hoy!';
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    if (d >= 2) return `faltan ${d} días ${h} h`;
    return `faltan ${d ? d + ' d ' : ''}${pad(h)}:${pad(m)}:${pad(ss)}`;
  }

  /* ---------- pintar ---------- */
  function paint() {
    const now = Date.now();
    if (now >= nextFc && !fcUntil) { fcUntil = now + 14e3; }
    if (fcUntil && now >= fcUntil) { fcUntil = 0; nextFc = now + (120 + Math.random() * 300) * 1e3; }   // el pronóstico vuelve en 2 a 7 min, al azar
    let w = '', small = '';
    if (wx) {
      small = `<i>${ico(wx.c, wx.day)}</i>${wx.t}°`;
      w = fcUntil && wx.d?.length >= 3
        ? `<span class="bxfc"><b>PRONÓSTICO</b>${wx.d.slice(0, 3).map((x, k) => `<span>${k === 0 ? 'Hoy' : k === 1 ? 'Mañana' : DIAS[new Date(x.d + 'T12:00:00').getDay()]} <i>${ico(x.c)}</i> ${x.mx}°/${x.mn}°${x.p >= 30 ? ` <small>💧${x.p}%</small>` : ''}</span>`).join('')}</span>`
        : `<span class="bxnow"><i>${ico(wx.c, wx.day)}</i><b>${wx.t} °C</b><span>${txt(wx.c)}</span><small>Monte Grande</small></span>`;
    }
    for (const id of ['tvWx', 'fWx']) { const el = $(id); if (el && el.dataset.k !== w) { el.dataset.k = w; el.innerHTML = w; el.classList.toggle('fc', !!fcUntil); } }
    const t2 = $('tvWx2'); if (t2 && t2.dataset.k !== small) { t2.dataset.k = small; t2.innerHTML = small; }
    const n = nearest(), cd = n ? `<i>${esc(n.c.ic || '⏳')}</i><b>${esc(n.c.name)}</b><span>${fmt(n.t - now)}</span>` : '';
    for (const id of ['tvCd', 'fCd']) { const el = $(id); if (el && el.dataset.k !== cd) { el.dataset.k = cd; el.innerHTML = cd; } }
  }

  /* ---------- Ajustes ---------- */
  function open() {
    let d = $('dlgCuentas');
    if (!d) { document.body.insertAdjacentHTML('beforeend', '<dialog id="dlgCuentas" class="setdlg"></dialog>'); d = $('dlgCuentas'); }
    const draw = () => {
      d.innerHTML = `<h3>⏳ Cuentas regresivas</h3>
        <p class="mut" style="font-size:13px;margin-top:0">Abajo sale la más cercana, contando hacia atrás. Las de "todos los años" vuelven a salir cuando faltan 60 días.</p>
        ${C().map(c => { const t = when(c); return `<div class="catrow" style="align-items:center"><span style="flex:1;font-size:14px">${esc(c.ic || '⏳')} <b>${esc(c.name)}</b> <span class="mut" style="font-size:12px">${c.at.slice(8, 10)}/${c.at.slice(5, 7)}${c.yearly ? '' : '/' + c.at.slice(0, 4)} a las ${c.at.slice(11, 16)}${c.yearly ? ' · todos los años' : ''}${t ? ' · ' + fmt(t - Date.now()) : ' · ya pasó'}</span></span><button type="button" data-rm="${c.id}" title="Sacar">✕</button></div>`; }).join('') || '<p class="mut">No hay ninguna.</p>'}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          <input id="cdIc" placeholder="🎂" maxlength="4" style="width:58px;text-align:center"><input id="cdName" placeholder="Nombre (ej. Mi cumple)" style="flex:1;min-width:130px">
          <input id="cdDate" type="date" style="flex:1;min-width:140px"><input id="cdTime" type="time" value="00:00" style="width:110px"></div>
        <label style="display:flex;gap:6px;align-items:center;color:var(--txt)"><input type="checkbox" id="cdYear" checked style="width:auto"> Todos los años (cumpleaños, Navidad…)</label>
        <div class="btns"><button type="button" class="pri" id="cdAdd">＋ Agregar</button><span class="sp"></span><button type="button" id="cdOk">Listo</button></div>`;
      d.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { db.cuentas = C().filter(c => c.id !== b.dataset.rm); save(); draw(); paint(); });
      $('cdAdd').onclick = () => {
        const name = $('cdName').value.trim(), dt = $('cdDate').value;
        if (!name) return $('cdName').focus(); if (!dt) return $('cdDate').focus();
        C().push({ id:uid(), name, ic:$('cdIc').value.trim() || '⏳', at:`${dt}T${$('cdTime').value || '00:00'}`, yearly:$('cdYear').checked });
        save(); draw(); paint();
      };
      $('cdOk').onclick = () => d.close();
    };
    draw(); d.showModal();
  }
  function init() { C(); load(); setInterval(load, 20 * 60e3); setInterval(paint, 1000); onChange(paint); }
  return { init, open, paint };
})();
