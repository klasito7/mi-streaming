/* =========================================================
   📅 Agenda deportiva: todo lo que pasan por TV (futbolenvivoargentina.com, lo junta GitHub cada 30 min).
   1) Elegís qué ligas te interesan. 2) Elegís partidos por número. 3) A cada uno: 👁️ Ver en vivo o 🔔 Avisos.
   👁️ → va a Google Calendar (directo con tu cuenta o con un archivo .ics), con el emoji del deporte y sin alarmas.
        Y FUNVS/Telegram no te avisan nada de ese partido (sin spoilers).
   🔔 → Telegram te avisa arranque, goles, entretiempo, segundo tiempo y final (datos de ESPN, cada 20 s).
   Lo elegido viaja en db.agenda (Gist privado): así lo lee el robot de avisos.
   ========================================================= */
const Agenda = (() => {
  const SP = {
    futbol:['⚽', 'Fútbol', 120], baloncesto:['🏀', 'Básquet', 150], beisbol:['⚾', 'Béisbol', 180], 'futbol-americano':['🏈', 'Fútbol americano', 210],
    hockey:['🏒', 'Hockey', 150], automovilismo:['🏎️', 'Automovilismo', 120], motociclismo:['🏍️', 'Motociclismo', 60], tenis:['🎾', 'Tenis', 180],
    voleibol:['🏐', 'Vóley', 120], ciclismo:['🚴', 'Ciclismo', 240], mma:['🥋', 'MMA', 240], padel:['🏓', 'Pádel', 120]
  };
  const sp = x => SP[x.sport] || ['📅', x.sport, 120];
  const A = () => { db.agenda = db.agenda || {}; const a = db.agenda; a.ligas = a.ligas || {}; a.ver = a.ver || []; a.notif = a.notif || []; return a; };
  const key = x => x.sport + '|' + x.comp;
  const title = x => x.home && x.away ? `${x.home} vs ${x.away}` : x.ev || x.comp;
  const evName = x => `${sp(x)[0]} ${title(x)}`;
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dayOf = t => new Date(t).toLocaleDateString('en-CA');
  const dayLbl = d => { const hoy = dayOf(Date.now()), man = dayOf(Date.now() + 864e5); if (d === hoy) return 'Hoy'; if (d === man) return 'Mañana'; const x = new Date(d + 'T12:00:00'); return `${DIAS[x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}`; };

  let data = S.get('agData', null), tried = 0, ligasOpen = null, dia = 'todos', sel = [], modo = {}, numTxt = '';
  async function load(force) {
    if (!force && data && Date.now() - data._at < 10 * 60e3) return;
    if (!force && Date.now() - tried < 60e3) return;
    tried = Date.now();
    try { const j = await (await fetch(REPO.data + 'agenda.json?t=' + Math.floor(Date.now() / 300e3))).json(); if (j?.items) { j._at = Date.now(); data = j; S.set('agData', j); if (Nav.current === 'agenda') render(); } } catch {}
  }
  const vivos = () => (data?.items || []).filter(x => Date.parse(x.start) > Date.now() - 2.5 * 3600e3).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const elegido = id => A().ver.some(x => x.id === id) ? 'ver' : A().notif.some(x => x.id === id) ? 'notif' : '';
  function limpiar() {        // saca lo viejo (6 h después de empezar)
    const a = A(), ok = x => Date.parse(x.start) > Date.now() - 6 * 3600e3, n = a.ver.length + a.notif.length;
    a.ver = a.ver.filter(ok); a.notif = a.notif.filter(ok); if (a.ver.length + a.notif.length !== n) save();
  }

  /* ---------- Paso 1: ligas ---------- */
  function ligas() {
    const by = {};
    for (const x of data?.items || []) { const s = x.sport; by[s] = by[s] || {}; const k = key(x); by[s][k] = by[s][k] || { comp:x.comp, n:0, live:0 }; by[s][k].n++; if (x.espn) by[s][k].live++; }
    for (const k of Object.keys(A().ligas)) { const [s, c] = k.split('|'); by[s] = by[s] || {}; by[s][k] = by[s][k] || { comp:c, n:0, live:0 }; }
    return Object.keys(SP).filter(s => by[s]).map(s => [s, Object.entries(by[s]).sort((a, b) => b[1].n - a[1].n || a[1].comp.localeCompare(b[1].comp))]);
  }
  const lista = () => vivos().filter(x => A().ligas[key(x)]);

  /* ---------- Google Calendar ---------- */
  const z = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const fin = x => Date.parse(x.start) + sp(x)[2] * 60e3;
  const desc = x => [x.comp, x.channels?.length ? '📺 ' + x.channels.join(' · ') : '', 'Lo marcaste para ver en vivo en FUNVS (sin avisos, sin spoilers).'].filter(Boolean).join('\n');
  function ics(items) {
    const fold = l => { const o = []; let cur = '', b = 0; for (const ch of l) { const n = new TextEncoder().encode(ch).length; if (b + n > 73) { o.push(cur); cur = ' '; b = 1; } cur += ch; b += n; } o.push(cur); return o.join('\r\n'); };   // líneas de 75 bytes, sin cortar emojis
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FUNVS//Agenda//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-TIMEZONE:America/Argentina/Buenos_Aires'];
    for (const x of items) L.push('BEGIN:VEVENT', `UID:agenda-${x.id}@funvs`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(x.start)}`, `DTEND:${z(fin(x))}`,
      `SUMMARY:${icsEsc(evName(x))}`, `LOCATION:${icsEsc((x.channels || []).join(' · '))}`, `DESCRIPTION:${icsEsc(desc(x))}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }
  async function bajarIcs(items) {
    if (!items.length) return;
    const d = new Date(), n = `funvs-agenda-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.ics`;
    await saveFile(new Blob([ics(items)], { type:'text/calendar' }), n);
  }
  // directo con tu cuenta de Google (mismo inicio de sesión que los 👍 de YouTube). Id fijo por partido: no duplica.
  let gTok = null, gExp = 0, gClient = null;
  async function gToken() {
    if (gTok && Date.now() < gExp - 60e3) return gTok;
    await loadScript('https://accounts.google.com/gsi/client');
    if (!gClient) gClient = google.accounts.oauth2.initTokenClient({ client_id:db.oauth.clientId, scope:'https://www.googleapis.com/auth/calendar.events', callback:() => {} });
    return new Promise((ok, no) => {
      gClient.callback = r => { if (r.error) return no(new Error(r.error_description || r.error)); gTok = r.access_token; gExp = Date.now() + (+r.expires_in || 3600) * 1000; ok(gTok); };
      gClient.error_callback = e => no(new Error(e?.type === 'popup_closed' ? 'Cerraste la ventana de Google.' : 'No se pudo iniciar sesión con Google.'));
      gClient.requestAccessToken({ prompt:'' });
    });
  }
  const gId = x => 'funvs' + [...x.id].map(c => c.charCodeAt(0).toString(16)).join('');
  async function aGoogle(items) {
    const t = await gToken();
    for (const x of items) {
      const body = { id:gId(x), summary:evName(x), location:(x.channels || []).join(' · '), description:desc(x), start:{ dateTime:new Date(x.start).toISOString() }, end:{ dateTime:new Date(fin(x)).toISOString() }, reminders:{ useDefault:false, overrides:[] }, transparency:'transparent' };
      const h = { Authorization:'Bearer ' + t, 'Content-Type':'application/json' };
      let r = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', { method:'POST', headers:h, body:JSON.stringify(body) });
      if (r.status === 409) r = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events/' + body.id, { method:'PUT', headers:h, body:JSON.stringify(body) });
      if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch {} throw new Error(m || 'Google respondió con error ' + r.status); }
    }
  }
  async function aCalendario(items) {
    if (!items.length) return;
    if (db.oauth?.clientId && Device.mode !== 'tv') {
      try { await aGoogle(items); toast(`<b>📅 ${items.length === 1 ? 'Agendado' : items.length + ' agendados'} en Google Calendar</b><small>Sin alarmas. ${esc(items.map(evName).slice(0, 3).join(' · '))}</small>`, { ms:7000 }); return; }
      catch (e) { toast(`<b>No pude agendarlo directo</b><small>${esc(e.message)}. Te bajo el archivo .ics.</small>`, { cls:'info', ms:7000 }); }
    }
    await bajarIcs(items);
    if (!window.FUNVSNative) toast('<b>📅 Archivo .ics listo</b><small>Abrilo con Google Calendar (en la compu: calendar.google.com → ⚙ Configuración → Importar).</small>', { ms:9000 });
  }

  /* ---------- números ---------- */
  function parseNums(s, max) {
    const out = [];
    for (const p of String(s).split(/[\s,;y]+/)) {
      const r = p.match(/^(\d+)\s*-\s*(\d+)$/), n = p.match(/^\d+$/);
      if (r) { for (let i = +r[1]; i <= Math.min(+r[2], max); i++) out.push(i); }
      else if (n && +p >= 1 && +p <= max) out.push(+p);
    }
    return [...new Set(out)];
  }

  /* ---------- pantalla ---------- */
  function render() {
    const v = $('v-agenda'); if (!v) return;
    load(); limpiar();
    if (!data) { v.innerHTML = `<div class="aghero"><div class="agi">📅</div><div><h2>Agenda deportiva</h2><p>Cargando lo que pasan por TV…</p></div></div>`; return; }
    const a = A(), lg = ligas(), nLig = Object.values(a.ligas).filter(Boolean).length;
    if (ligasOpen === null) ligasOpen = !nLig;
    const L = lista(), dias = [...new Set(L.map(x => dayOf(x.start)))];
    if (dia !== 'todos' && !dias.includes(dia)) dia = 'todos';
    const vis = L.filter(x => dia === 'todos' || dayOf(x.start) === dia);
    const mios = [...a.ver.map(x => ({ ...x, m:'ver' })), ...a.notif.map(x => ({ ...x, m:'notif' }))].sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
    const tgOk = !!(db.tg?.token && db.tg?.chat);
    let lastDay = '';
    v.innerHTML = `
      <div class="aghero"><div class="agi">📅</div><div><h2>Agenda deportiva</h2><p>Elegí por número qué vas a mirar y de qué querés avisos.</p></div></div>
      <details class="agbox" ${ligasOpen ? 'open' : ''} id="agLig"><summary><b>1 · Ligas que te interesan</b> <span class="mut">(${nLig})</span></summary>
        <p class="mut agsm">Tocá para prender o apagar. 📡 = tiene datos en vivo (avisos de goles, entretiempo y final). Sin 📡, solo te aviso cuando empieza.</p>
        ${lg.map(([s, cs]) => `<div class="agsp"><h4>${SP[s][0]} ${SP[s][1]} <button class="agmini" data-all="${s}">Todas</button><button class="agmini" data-none="${s}">Ninguna</button></h4>
          <div class="chips">${cs.map(([k, c]) => `<button class="${a.ligas[k] ? 'on' : ''}" data-lig="${esc(k)}">${esc(c.comp)}${c.live ? ' 📡' : ''}<span class="agn">${c.n}</span></button>`).join('')}</div></div>`).join('') || '<p class="mut">Todavía no hay datos.</p>'}
        <div class="btns"><span class="sp"></span><button class="pri" id="agLigOk">Listo</button></div>
      </details>
      ${mios.length ? `<div class="agbox"><b>Elegidos</b>
        ${mios.map(x => `<div class="agmio"><span class="agt">${dayLbl(dayOf(x.start))} ${fmtH(x.start)}</span><span class="agnm">${esc(evName(x))}</span>
          <span class="agbt"><button class="${x.m === 'ver' ? 'on' : ''}" data-mm="ver" data-id="${x.id}" title="Ver en vivo">👁️</button><button class="${x.m === 'notif' ? 'on' : ''}" data-mm="notif" data-id="${x.id}" title="Avisos">🔔</button><button data-rm="${x.id}" title="Sacar">✕</button></span></div>`).join('')}
        ${a.ver.length ? `<div class="btns"><button id="agIcsAll">⬇️ .ics de todos los 👁️</button>${db.oauth?.clientId ? '<button id="agGAll">📅 Mandar los 👁️ a Google Calendar</button>' : ''}</div>` : ''}
        ${a.notif.length && !tgOk ? `<p class="agwarn">🔔 Para que los avisos te lleguen con FUNVS cerrado falta conectar Telegram. <button id="agTg">📲 Configurar</button></p>` : ''}
      </div>` : ''}
      <div class="agbox"><b>2 · Elegí por número</b>
        ${nLig ? `<div class="chips agdias"><button class="${dia === 'todos' ? 'on' : ''}" data-dia="todos">Todos</button>${dias.map(d => `<button class="${dia === d ? 'on' : ''}" data-dia="${d}">${dayLbl(d)}</button>`).join('')}</div>
        <div class="agnum"><input id="agNums" inputmode="numeric" placeholder="Ej: 1, 4, 9 o 3-6" value="${esc(numTxt)}"><button class="pri" id="agElegir">Elegir</button></div>
        <div class="aglist">${vis.map(x => {
          const i = L.indexOf(x) + 1, d = dayOf(x.start), m = elegido(x.id), hd = d !== lastDay ? `<div class="agday">${dayLbl(d)}</div>` : ''; lastDay = d;
          return `${hd}<div class="agrow ${sel.includes(x.id) ? 'sel' : ''} ${m ? 'el' : ''}" data-n="${i}"><span class="agnr">${i}</span><span class="agt">${fmtH(x.start)}</span><span class="agic">${sp(x)[0]}</span>
            <span class="agtx"><b>${esc(title(x))}</b><small>${esc(x.comp)}${x.channels?.length ? ' · 📺 ' + esc(x.channels.slice(0, 3).join(', ')) : ''}</small></span>
            <span class="agst">${m === 'ver' ? '👁️' : m === 'notif' ? '🔔' : ''}${x.espn ? '<i title="Datos en vivo">📡</i>' : ''}</span></div>`;
        }).join('') || '<p class="mut agsm">No hay nada de tus ligas en estos días.</p>'}</div>`
        : '<p class="mut agsm">Primero elegí tus ligas arriba.</p>'}
      </div>
      ${sel.length ? `<div class="agbox agpaso3"><b>3 · ¿Cómo lo seguís?</b>
        <p class="mut agsm">👁️ Ver en vivo: va a Google Calendar y no te aviso nada (sin spoilers). 🔔 Avisos: arranque, goles, entretiempo, 2º tiempo y final por Telegram.</p>
        ${sel.map(id => (data.items || []).find(x => x.id === id)).filter(Boolean).map(x => `<div class="agmio"><span class="agt">${dayLbl(dayOf(x.start))} ${fmtH(x.start)}</span><span class="agnm">${esc(evName(x))}${x.espn || !x.home ? '' : ' <small class="mut">sin 📡: solo aviso de arranque</small>'}</span>
          <span class="agbt"><button class="${modo[x.id] === 'ver' ? 'on' : ''}" data-md="ver" data-id="${x.id}">👁️ Ver</button><button class="${modo[x.id] === 'notif' ? 'on' : ''}" data-md="notif" data-id="${x.id}">🔔 Avisos</button></span></div>`).join('')}
        <div class="btns"><button id="agTodosV">Todos 👁️</button><button id="agTodosN">Todos 🔔</button><span class="sp"></span><button id="agCancel">Cancelar</button><button class="pri" id="agOk" ${sel.every(id => modo[id]) ? '' : 'disabled'}>✅ Listo</button></div>
      </div>` : ''}
      <p class="mut" style="font-size:12px;margin-top:12px">Agenda: futbolenvivoargentina.com (cada 30 min) · Datos en vivo: ESPN · Actualizado ${ago(data.updated)}</p>`;
    bind(v, L);
  }

  function bind(v, L) {
    const a = A();
    $('agLig').ontoggle = () => { ligasOpen = $('agLig').open; };
    v.onclick = async e => {
      const t = e.target.closest('button, .agrow'); if (!t) return;
      const d = t.dataset;
      if (d.lig) { a.ligas[d.lig] = !a.ligas[d.lig]; if (!a.ligas[d.lig]) delete a.ligas[d.lig]; save(); return render(); }
      if (d.all || d.none) { const s = d.all || d.none; for (const [k] of ligas().find(x => x[0] === s)?.[1] || []) { if (d.all) a.ligas[k] = true; else delete a.ligas[k]; } save(); return render(); }
      if (t.id === 'agLigOk') { ligasOpen = false; return render(); }
      if (d.dia) { dia = d.dia; return render(); }
      if (t.classList.contains('agrow')) {           // tocar una fila suma o saca su número
        const n = +d.n, ns = parseNums($('agNums').value, L.length);
        numTxt = (ns.includes(n) ? ns.filter(x => x !== n) : [...ns, n]).sort((x, y) => x - y).join(', ');
        $('agNums').value = numTxt; t.classList.toggle('pick', !ns.includes(n)); return;
      }
      if (t.id === 'agElegir') {
        numTxt = $('agNums').value; const ns = parseNums(numTxt, L.length);
        if (!ns.length) return toast('Escribí los números de la lista (ej: 1, 4, 9 o 3-6)', { ms:3500 });
        sel = ns.map(n => L[n - 1].id); modo = Object.fromEntries(sel.map(id => [id, elegido(id) || modo[id]]).filter(x => x[1]));
        render(); document.querySelector('.agpaso3')?.scrollIntoView({ behavior:'smooth', block:'start' }); return;
      }
      if (d.md) { modo[d.id] = d.md; return render(); }
      if (t.id === 'agTodosV' || t.id === 'agTodosN') { sel.forEach(id => modo[id] = t.id === 'agTodosV' ? 'ver' : 'notif'); return render(); }
      if (t.id === 'agCancel') { sel = []; modo = {}; return render(); }
      if (t.id === 'agOk') {
        const items = sel.map(id => (data.items || []).find(x => x.id === id)).filter(Boolean);
        const pack = x => ({ id:x.id, sport:x.sport, start:x.start, comp:x.comp, home:x.home, away:x.away, ev:x.ev, channels:x.channels, ...(x.espn ? { espn:x.espn } : {}) });
        for (const x of items) { a.ver = a.ver.filter(y => y.id !== x.id); a.notif = a.notif.filter(y => y.id !== x.id); a[modo[x.id]].push(pack(x)); campana(x, modo[x.id]); }
        save();
        const ver = items.filter(x => modo[x.id] === 'ver'), nt = items.filter(x => modo[x.id] === 'notif');
        sel = []; modo = {}; numTxt = ''; render();
        if (nt.length) toast(`<b>🔔 ${nt.length === 1 ? 'Te aviso de' : 'Te aviso de ' + nt.length + ' partidos:'}</b><small>${esc(nt.map(title).slice(0, 4).join(' · '))}${db.tg?.chat ? '' : ' · Falta conectar Telegram para que lleguen con FUNVS cerrado'}</small>`, { ms:6000 });
        if (ver.length) await aCalendario(ver);
        return;
      }
      if (d.mm) { const x = [...a.ver, ...a.notif].find(y => y.id === d.id); if (!x) return; a.ver = a.ver.filter(y => y.id !== x.id); a.notif = a.notif.filter(y => y.id !== x.id); a[d.mm].push(x); campana(x, d.mm); save(); render(); if (d.mm === 'ver') aCalendario([x]); return; }
      if (d.rm) { const x = [...a.ver, ...a.notif].find(y => y.id === d.rm); a.ver = a.ver.filter(y => y.id !== d.rm); a.notif = a.notif.filter(y => y.id !== d.rm); if (x) campana(x, ''); save(); return render(); }
      if (t.id === 'agIcsAll') return bajarIcs(a.ver);
      if (t.id === 'agGAll') return aCalendario(a.ver);
      if (t.id === 'agTg') return Telegram.open();
    };
    $('agNums')?.addEventListener('keydown', e => { if (e.key === 'Enter') $('agElegir').click(); });
    $('agNums')?.addEventListener('input', e => { numTxt = e.target.value; });
  }
  // 🔔 también en FUNVS abierto (campanita de Fulbito); 👁️ la saca
  function campana(x, m) {
    if (x.sport !== 'futbol' || !x.espn) return;
    const b = (db.futbol.bell = db.futbol.bell || {});
    if (m === 'notif') b[x.espn.id] = true; else delete b[x.espn.id];
  }
  // para Fulbito: partidos 👁️ (no avisar nada) y 🔔
  const verIds = () => new Set(A().ver.map(x => x.espn?.id).filter(Boolean));
  return { render, load, verIds, ics };
})();
