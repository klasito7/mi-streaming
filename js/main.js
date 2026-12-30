/* =========================================================
   Navegación entre secciones, ajustes y arranque
   ========================================================= */
const Nav = (() => {
  const SECS = [['inicio', '🏠 Ahora'], ['canales', '📺 Canales'], ['notiya', '📡 NotiYa'], ['radios', '📻 Radios'], ['calendario', '📅 Calendario'], ['agenda', '📅 Agenda'], ['fulbito', '⚽ Fulbito'], ['prode', '🎯 FIJVS'], ['motor', '🏁 Automovilismo'], ['boxeo', '🥊 Boxeo'], ['series', '📼 Series'], ['peliculas', '🎬 Películas'], ['truecrime', '🔎 True Crime'], ['nostalgia', '📺 tVnostalgiaS'], ['musica', '🎵 Música'], ['banda', '🎸 Banda del día'], ['rap', '🎤 Rap Battle'], ['420', '🍃 420 time'], ['mg', '📍 MG News'], ['tandas', '📼 Tandas'], ['nichos', '🧭 Nichos'], ['youtube', '▶️ YouTube'], ['gta6', '🌴 Especial GTA VI'], ['fragotime', '🎙️ Fragotime'], ['novelas', '📺 Novelas'], ['porteno', '🎻 Modo porteño'], ['paseo', '🐶 Paseo de Vaca'], ['figus', '🏛️ Colección'], ['fechas', '🎂 Fechas'], ['momentos', '⭐ Momentos'], ['programones', '🏆 Programones'], ['novedades', '🗞️ Novedades'], ['noticias', '📰 Noticias'], ['velez', '💙 Mundo Vélez'], ['juegos', '🎮 Juegos'], ['espiral', '🌀 Espiral'], ['torrevs', '🏰 Torrevs'], ['barrio', '🏙️ Ciudad'], ['wrapped', '✨ Wrapped'], ['tierlist', '🏆 Tierlist']];
  /* Menú corto: arriba van pocas pestañas; las secciones parecidas viven juntas adentro de un grupo (con pestañitas). */
  const GROUPS = { ver:['📺 Ver', [...(Date.now() < Date.parse('2026-12-20T00:00:00-03:00') ? ['gta6'] : []), 'canales', 'notiya', 'youtube', 'series', 'peliculas', 'truecrime', 'novelas', 'nostalgia', 'tandas', 'nichos', 'rap']], deportes:['🏟️ Deportes', ['agenda', 'fulbito', 'velez', 'motor', 'boxeo', 'prode']],
    escuchar:['🎧 Escuchar', ['banda', 'musica', 'radios', 'porteno']], midia:['🐶 Mi día', ['paseo', 'fechas', 'calendario', 'momentos', 'programones', 'mg', 'noticias', 'novedades', 'wrapped']], jugar:['🎭 Entretenimiento', ['juegos', 'espiral', 'torrevs', 'barrio', 'fragotime', 'tierlist', '420']] };
  const TOP = ['inicio', 'ver', 'deportes', 'escuchar', 'figus', 'midia', 'jugar'];
  let current = null;
  const renderers = { inicio:() => Inicio.render(), canales:() => Canales.render(), notiya:() => NotiYa.render(), radios:() => Radio.render(), calendario:() => Calendario.render(), motor:() => Motor.render(), boxeo:() => Boxeo.render(), musica:() => Musica.render(), banda:() => Banda.render(), tierlist:() => Tierlist.render(), series:() => Series.render(), peliculas:() => Peliculas.render(), truecrime:() => Casos.render(), rap:() => Rap.render(), '420':() => T420.render(), mg:() => MG.render(), tandas:() => Tanda.render(), nichos:() => Nichos.render(), youtube:() => YouTube.render(), gta6:() => Gta6.render(), fragotime:() => Frago.render(), novelas:() => Novelas.render(), porteno:() => Porteno.render(), paseo:() => Paseo.render(), figus:() => Figus.render(), fechas:() => Fechas.render(), prode:() => Fijvs.render(), momentos:() => Momentos.render(), programones:() => Programones.render(), novedades:() => Novedades.render(), wrapped:() => Stats.render(), fulbito:() => Fulbito.render(), agenda:() => Agenda.render(), noticias:() => Noticias.render(), velez:() => Velez.render(), juegos:() => Juegos.render(), barrio:() => Barrio.render(), espiral:() => Espiral.render(), torrevs:() => Torrevs.render(), nostalgia:() => Nostalgia.render() };
  const hidden = () => db.nav?.hidden || [];
  const members = g => { const def = GROUPS[g][1], o = (db.nav?.grp || {})[g] || []; return [...o.filter(x => def.includes(x)), ...def.filter(x => !o.includes(x))]; };
  const visMembers = g => members(g).filter(x => !hidden().includes(x) || x === current);
  const groupOf = s => Object.keys(GROUPS).find(g => GROUPS[g][1].includes(s)) || null;
  const label = id => GROUPS[id] ? db.nav?.labels?.[id] || GROUPS[id][0] : T247[id] ? T247[id].label() : db.nav?.labels?.[id] || (SECS.find(x => x[0] === id) || [, id])[1];
  function tops() {
    const o = (db.nav?.top || []).filter(x => TOP.includes(x)), ids = [...o, ...TOP.filter(x => !o.includes(x))];
    return ids.filter(id => GROUPS[id] ? visMembers(id).length && !hidden().includes(id) : !hidden().includes(id) || id === current);
  }
  function go(s) {
    if (GROUPS[s]) s = visMembers(s).includes(S.get('grpLast', {})[s]) ? S.get('grpLast', {})[s] : visMembers(s)[0] || 'canales';
    if (!renderers[s]) s = hidden().includes('inicio') ? 'canales' : 'inicio';
    current = s; document.getElementById('findeDlg')?.remove();
    const g = groupOf(s); if (g) S.set('grpLast', { ...S.get('grpLast', {}), [g]:s });
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('show', v.id === 'v-' + s));
    $('canalTools').style.display = s === 'canales' ? '' : 'none';
    if (location.hash !== '#' + s) history.replaceState(null, '', '#' + s);
    S.set('hubSec', s);
    // última vez que abriste cada sección (para sugerirte esconder las que no usás)
    const today = new Date().toISOString().slice(0, 10); db.secUse = db.secUse || {}; if (db.secUse[s] !== today) { db.secUse[s] = today; save(); }
    if (s !== 'nostalgia') Nostalgia.cerrar(); if (s !== 'notiya') NotiYa.cerrar();
    badges(); renderers[s]();
  }
  function badges() {
    const n = { canales:Canales.liveCount(), fulbito:Fulbito.liveCount(), calendario:Calendario.liveCount(), motor:Motor.liveCount(), boxeo:Boxeo.liveCount(), prode:Fijvs.pending() };
    const cnt = id => GROUPS[id] ? visMembers(id).reduce((a, x) => a + (n[x] || 0), 0) : n[id] || 0, g = groupOf(current);
    const sc = $('sections').scrollLeft;
    $('sections').innerHTML = tops().map(id => `<button data-s="${id}" class="${id === current || id === g ? 'on' : ''}">${label(id)}${cnt(id) ? `<span class="cnt">${cnt(id)}</span>` : ''}</button>`).join('');
    $('sections').scrollLeft = sc; HScroll.update($('sections'));
    const st = $('subtabs'), vm = g ? visMembers(g) : [];
    st.innerHTML = vm.length > 1 ? vm.map(id => `<button data-s="${id}" class="${id === current ? 'on' : ''}">${label(id).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '')}${n[id] ? `<span class="cnt">${n[id]}</span>` : ''}</button>`).join('') : '';
    st.hidden = vm.length < 2;
  }
  /* Secciones que no abriste en 30 días (en ningún aparato): para ofrecerte esconderlas */
  function unused() {
    const lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), u = db.secUse || {};
    if (!db.secUseSince) { db.secUseSince = new Date().toISOString().slice(0, 10); save(); }
    if (db.secUseSince > lim) return [];   // todavía no pasó un mes desde que empecé a mirar
    return SECS.map(x => x[0]).filter(id => id !== 'inicio' && id !== 'canales' && !hidden().includes(id) && !(u[id] >= lim) && !(db.nav?.keep || []).includes(id));
  }
  function hide(ids) { db.nav = { ...(db.nav || {}), hidden:[...new Set([...hidden(), ...ids])] }; save(); badges(); }
  function keep(ids) { db.nav = { ...(db.nav || {}), keep:[...new Set([...(db.nav?.keep || []), ...ids])] }; save(); }
  function openOrder() {
    let top = tops().concat(TOP.filter(x => !tops().includes(x))), grp = Object.fromEntries(Object.keys(GROUPS).map(g => [g, members(g)]));
    let hid = [...hidden()], names = {};
    let d = $('dlgNav'); if (!d) { d = document.createElement('dialog'); d.id = 'dlgNav'; document.body.appendChild(d); }
    const row = (id, list, i) => `<div class="ordrow ${list === 'top' ? '' : 'sub'}"><input type="checkbox" data-v="${id}" ${hid.includes(id) ? '' : 'checked'} title="Mostrar" style="width:auto;flex:none"><input class="ordname" data-lb="${id}" value="${esc(names[id] ?? label(id))}"><button class="sm" data-mv="${list}|${i}|-1">↑</button><button class="sm" data-mv="${list}|${i}|1">↓</button></div>`;
    const paint = () => {
      d.innerHTML = `<h3>✎ Menú</h3><p class="mut" style="font-size:13px;margin-top:0">Arriba van estas pestañas; las de adentro aparecen como pestañitas dentro de cada una. Cambiá nombres (con su emoji), el orden con las flechas, y destildá lo que no quieras ver: todo se puede sacar y volver a poner.</p>
        <div class="navlist">${top.map((id, i) => row(id, 'top', i) + (GROUPS[id] ? grp[id].map((m, j) => row(m, id, j)).join('') : '')).join('')}</div>
        <div class="btns"><button id="navReset">Restaurar</button><span class="sp"></span><button id="navX">Cancelar</button><button class="pri" id="navOk">Guardar</button></div>`;
      d.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const [l, i, dd] = b.dataset.mv.split('|'), arr = l === 'top' ? top : grp[l], a = +i, z = a + +dd; if (z < 0 || z >= arr.length) return; [arr[a], arr[z]] = [arr[z], arr[a]]; paint(); });
      d.querySelectorAll('[data-lb]').forEach(i => i.oninput = () => { names[i.dataset.lb] = i.value; });
      d.querySelectorAll('[data-v]').forEach(c => c.onchange = () => { hid = c.checked ? hid.filter(x => x !== c.dataset.v) : [...hid, c.dataset.v]; });
      $('navReset').onclick = () => { top = [...TOP]; grp = Object.fromEntries(Object.keys(GROUPS).map(g => [g, [...GROUPS[g][1]]])); hid = []; names = {}; [...SECS.map(x => x[0]), ...Object.keys(GROUPS)].forEach(id => { if (!T247[id]) names[id] = GROUPS[id] ? GROUPS[id][0] : SECS.find(x => x[0] === id)[1]; }); paint(); };
      $('navX').onclick = () => d.close();
      $('navOk').onclick = () => {
        const labels = { ...(db.nav?.labels || {}) };
        for (const [id, n] of Object.entries(names)) { const v = n.trim(); if (T247[id]) { if (v) T247[id].setTitle(v); continue; } const def = GROUPS[id] ? GROUPS[id][0] : (SECS.find(x => x[0] === id) || [])[1]; if (!v || v === def) delete labels[id]; else labels[id] = v; }
        db.nav = { ...(db.nav || {}), top, grp, hidden:hid, labels }; save(); d.close(); badges(); Zap.render(); if (T247[current]) T247[current].render();
        if (hid.includes(current)) go(current === 'inicio' ? 'canales' : 'inicio');
      };
    };
    paint(); d.showModal();
  }
  function init() {
    document.querySelector('.secrow').insertAdjacentHTML('afterend', '<nav class="subtabs" id="subtabs" hidden></nav>');
    badges();
    HScroll.attach($('sections')); HScroll.attach($('tabs'));
    $('secEdit').onclick = openOrder;
    $('sections').onclick = e => { const b = e.target.closest('[data-s]'); if (b) go(b.dataset.s); };
    $('subtabs').onclick = e => { const b = e.target.closest('[data-s]'); if (b) go(b.dataset.s); };
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== current) go(h); });
  }
  return { init, go, badges, tops, members:g => GROUPS[g] ? visMembers(g) : null, openOrder, unused, hide, keep, label, get current() { return current; } };
})();

/* ---------- Ajustes ---------- */
function initSettings() {
  $('setDiag').onclick = () => { $('dlgSet').close(); Diag.show(); };
  $('setAlMin').onclick = () => { $('dlgSet').close(); AlMinuto.open(); };
  $('setCuentas').onclick = () => { $('dlgSet').close(); Barra.open(); };
  $('syncNowBtn').onclick = () => syncNow(true); $('syncRecover').onclick = () => recoverChans();
  $('sync').onclick = () => syncNow(true); $('sync').onkeydown = e => { if (e.key === 'Enter') syncNow(true); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $('setHud').onchange = e => TV.setOn(e.target.checked);
  // Pantalla TV: grafismo completo, solo hora y logo, o nada (en este aparato)
  const gm = () => { const m = S.get('grafModo', ''); if (m) document.body.dataset.gm = m; else delete document.body.dataset.gm; $('setGm').value = m; }; gm();
  $('setGm').onchange = e => { S.set('grafModo', e.target.value); gm(); };
  const zf = () => S.get('zapFx', { on:true, sound:false });
  $('setSkin').onchange = e => Skins.wear(e.target.value);
  $('setYtApp').onchange = e => { S.set('ytApp', e.target.checked); toast(e.target.checked ? '▶️ YouTube se va a abrir en su app, con tu cuenta' : '📺 YouTube se ve adentro de FUNVS', { ms:2500 }); };
  $('setYtClean').onchange = e => { S.set('ytClean', e.target.checked); toast('🧼 Se aplica al próximo video que pongas', { ms:2500 }); };
  $('setZfx').onchange = e => { S.set('zapFx', { ...zf(), on:e.target.checked }); if (e.target.checked && Player.slots[Player.sel]) Player.zapFx(Player.sel, Player.slots[Player.sel].c); };
  $('setZfxS').onchange = e => S.set('zapFx', { ...zf(), sound:e.target.checked });
  $('setZfxV').onchange = e => { S.set('zapFx', { ...zf(), sound:true, vol:+e.target.value }); $('setZfxS').checked = true; Player.zapSound(); };   // suena al soltar, para probarlo
  $('setMute').value = (db.news?.mute ?? MUTE_DEF).join(', ');
  $('setMute').onchange = e => { db.news.mute = e.target.value.split(',').map(x => x.trim()).filter(Boolean); save(); toast('🙈 Listo: lo nuevo ya sale filtrado', { ms:2500 }); Noticias.load(true).then(() => Nav.current === 'noticias' && Noticias.render()).catch(() => {}); };
  $('setIcal').value = db.grillaIcal || '';
  $('setIcal').onchange = e => { const v = e.target.value.trim(); if (v && !/^(https|webcal):\/\/.+/.test(v)) return toast('<b>Eso no parece un link de calendario</b>', { cls:'info' });
    db.grillaIcal = v; save(); toast(v ? '<b>🗓 Calendario guardado</b><small>En menos de media hora tus programas aparecen en la Guía.</small>' : '🗓 Calendario quitado', { ms:4000 }); };
  $('setIcalHelp').onclick = () => toast(`<b>🗓 Tu grilla desde Google Calendar</b><small>1. Creá un calendario nuevo (ej. "FUNVS grilla").<br>2. Cargá cada programa como evento: <b>A24 | Basta Baby</b>, con hora de inicio y fin, y "Se repite cada semana" los días que va.<br>3. Si querés, en la descripción poné <i>Conducen: Nombre, Nombre</i>.<br>4. Configuración del calendario → <b>Dirección secreta en formato iCal</b> → copiala y pegala acá.<br>Lo que cargues le gana a la grilla automática de ese canal. Se sincroniza cada media hora.</small>`, { ms:30000, cls:'info' });
  $('setDevice').innerHTML = Object.entries(Device.MODES).map(([k, v]) => `<option value="${k}" ${k === Device.mode ? 'selected' : ''}>${v}${!Device.chosen && k === Device.mode ? ' (detectado)' : ''}</option>`).join('');
  $('setDevice').onchange = e => Device.set(e.target.value);
  if (Device.mode === 'celu') { $('setEdgeRow').style.display = 'flex'; $('setEdge').value = Device.edge; $('setEdgeV').textContent = Device.edge + 'px';
    $('setEdge').oninput = e => { Device.setEdge(e.target.value); $('setEdgeV').textContent = e.target.value + 'px'; }; }
  $('setLite').onchange = e => { Lite.set(e.target.checked); toast(e.target.checked ? '⚡ Modo liviano prendido en este aparato' : 'Modo liviano apagado', { ms:2500 }); };
  // 🎨 estilo del grafismo (se sincroniza)
  // 🎄 ediciones especiales por fecha: se pueden elegir mientras duran; del 1/12 al 6/1 la de Navidad sale sola si tenés el Clásico
  const GS_ED = [{ k:'navidad26', nm:'🎄 Edición Navidad 2026', from:'2026-11-19T00:00:00-03:00', until:'2027-01-06T23:59:59-03:00', auto:'2026-12-01T00:00:00-03:00' },
    { k:'verano26', nm:'☀️ Edición Verano 2026', from:'2026-12-21T00:00:00-03:00', until:'2027-03-20T23:59:59-03:00', auto:'2027-01-07T00:00:00-03:00' }];
  const edOn = e => Date.now() >= Date.parse(e.from) && Date.now() <= Date.parse(e.until);
  const gsNow = () => { const ed = GS_ED.find(e => e.k === db.grafStyle); if (ed) return edOn(ed) ? ed.k : ''; if (!db.grafStyle) { const a = GS_ED.find(e => edOn(e) && e.auto && Date.now() >= Date.parse(e.auto)); if (a) return a.k; } return db.grafStyle || ''; };
  const gs = () => { const k = gsNow(); ['depo', 'vhs', 'mini', ...GS_ED.map(e => e.k)].forEach(x => document.body.classList.toggle('gs-' + x, k === x)); document.body.classList.toggle('gs-ed', GS_ED.some(e => e.k === k)); };
  gs(); onChange(gs); setInterval(gs, 30 * 60e3);
  GS_ED.filter(edOn).forEach(e => { const o = document.createElement('option'); o.value = e.k; o.textContent = `${e.nm} (hasta el ${new Date(e.until).toLocaleDateString('es-AR', { day:'numeric', month:'numeric' })})`; $('setGs').appendChild(o); });
  $('setGs').value = db.grafStyle || '';
  $('setGs').onchange = e => { db.grafStyle = e.target.value; save(); gs(); try { Grafismo.barPop('🎨 ESTILO', `<b>${esc(e.target.selectedOptions[0].text)}</b> Así se ve el zócalo`, { ms:5000 }); } catch {} };
  // 📐 zona segura: el video deja libre arriba (donde van el cartel y el logo FUNVS)
  document.body.classList.toggle('safehud', S.get('safeHud', true));
  // 🔎 buscador de ajustes: muestra solo los grupos que tienen esa palabra y los abre
  $('setFind').oninput = e => { const q = norm(e.target.value.trim()); document.querySelectorAll('#dlgSet .sgrp').forEach(g => { const hit = !q || norm(g.textContent).includes(q); g.style.display = hit ? '' : 'none'; if (q && hit) g.open = true; });
    if (q) { const el = [...document.querySelectorAll('#dlgSet .sgrp label, #dlgSet .sgrp p')].find(x => x.offsetParent && norm(x.textContent).includes(q)); el?.scrollIntoView({ block:'center' }); } };
  // 💾 copia de seguridad: todo lo que se sincroniza + la Colección, en un archivo
  // Estado de los datos del robot: cada archivo con su última actualización y aviso si quedó viejo
  const ST_FILES = [['news','📰 Noticias',2],['mg','🏘️ MG News',3],['actualidad','🗞️ Actualidad',3],['tv','📺 TV de los partidos',3],['motor','🏁 Automovilismo',3],['boxeo','🥊 Boxeo',6],['ytfeeds','▶️ Feeds de canales',3],['ytlive','🔴 Vivos escondidos',3],['vods','📼 Últimos vivos',4],['resumenes','⚽ Resúmenes',6],['grillacal','🗓️ Grilla del calendario',6],['radios','📻 Grilla de radios',800],['tvcanales','📡 TV de aire',30],['guia','📋 Guía del streaming',30],['album','💿 Álbum del día',30],['temas420','🌿 Temas 420',30],['clasicos','🏟️ Clásicos',30],['novelas','📺 Novelas',800],['efemerides','📅 Efemérides',800],['efemerides-ar','📜 Efemérides argentinas',800],['estadios','🏟️ Estadios',800],['juegos','🎲 Datos de juegos',200],['jugo','🤝 ¿Jugó con?',200]];
  const stWhen = d => { if (!d || typeof d !== 'object') return null; for (const k of ['updated','at','date']) if (d[k]) return d[k]; return null; };
  $('stChk').onclick = async () => {
    const out = $('stOut'), btn = $('stChk'); btn.disabled = true; out.innerHTML = '<p class="mut">Revisando…</p>';
    let robot = '';
    try { const r = await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.repo}/commits/datos`, { cache:'no-store' }); if (r.ok) { const c = await r.json(), t = c.commit?.committer?.date; const h = (Date.now() - new Date(t)) / 36e5; robot = `<p class="${h > 2 ? 'stbad' : 'stok'}">${h > 2 ? '⚠️' : '✅'} Última pasada del robot: <b>${ago(t)}</b> (${new Date(t).toLocaleString('es-AR', { dateStyle:'short', timeStyle:'short' })})${h > 2 ? ' — debería pasar cada 30 min; si sigue así, revisá Actions en GitHub.' : ''}</p>`; } } catch {}
    const rows = await Promise.all(ST_FILES.map(async ([f, name, maxH]) => {
      try { const r = await fetch(REPO.data + f + '.json?t=' + Date.now(), { cache:'no-store' }); if (!r.ok) return [name, null, 'falta']; const t = stWhen(await r.json()); if (!t) return [name, null, 'ok']; const h = (Date.now() - new Date(t.length === 10 ? t + 'T12:00:00' : t)) / 36e5; return [name, t, h > maxH ? 'viejo' : 'ok']; }
      catch { return [name, null, 'error']; }
    }));
    const bad = rows.filter(r => r[2] !== 'ok').length;
    out.innerHTML = robot + `<p class="mut">${bad ? `⚠️ ${bad} con problemas` : '✅ Todo al día'}</p><ul class="stlist">` + rows.map(([n, t, s]) => `<li class="st-${s}"><span>${s === 'ok' ? '🟢' : s === 'viejo' ? '🟠' : '🔴'} ${esc(n)}</span><small>${t ? (String(t).length === 10 ? esc(t) : ago(t)) : s === 'falta' ? 'no está' : s === 'error' ? 'no se pudo leer' : 'sin fecha'}</small></li>`).join('') + '</ul>';
    btn.disabled = false;
  };
  $('bkDown').onclick = () => { const o = JSON.parse(payload()); o.figus = (() => { try { return JSON.parse(localStorage.getItem('figus') || 'null'); } catch { return null; } })(); o._copia = new Date().toISOString();
    saveFile(new Blob([JSON.stringify(o)], { type:'application/json' }), 'funvs-copia-' + new Date().toISOString().slice(0, 10) + '.json');
    toast('<b>💾 Copia bajada</b><small>Guardala en un lugar seguro: tiene tus claves.</small>', { ms:5000 }); };
  $('bkUp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o || o.v !== 2) throw new Error('Ese archivo no es una copia de FUNVS');
      if (!confirm(`¿Restaurar la copia del ${o._copia ? new Date(o._copia).toLocaleString('es-AR') : 'archivo'}? Reemplaza lo que tenés ahora.`)) return;
      SYNC_KEYS.forEach(k => { if (o[k] !== undefined) db[k] = o[k]; }); db.updatedAt = Date.now(); save(); if (o.figus) localStorage.setItem('figus', JSON.stringify(o.figus));
      toast('<b>✅ Copia restaurada</b><small>Recargo FUNVS…</small>', { ms:3000 }); setTimeout(() => location.reload(), 1200); } catch (er) { toast(`<b>No pude restaurar</b><small>${esc(er.message)}</small>`, { cls:'info' }); } e.target.value = ''; };
  // 🔔 notificaciones: todas juntas acá
  $('setNotifs').innerHTML = Object.entries(NOTIFS).map(([k, [ic, t]]) => `<label style="display:flex;gap:6px;align-items:center;color:var(--txt)"><input type="checkbox" data-nf="${k}" style="width:auto" ${notifOn(k) ? 'checked' : ''}> ${ic} ${t}</label>`).join('');
  $('setNotifs').onchange = e => { const k = e.target.dataset.nf; if (!k) return; db.notifs = { ...(db.notifs || {}), [k]:e.target.checked }; save(); };
  $('setSafe').checked = S.get('safeHud', true);
  $('setSafe').onchange = e => { S.set('safeHud', e.target.checked); document.body.classList.toggle('safehud', e.target.checked); };
  // 🐶 fotos de Vaca: se achican a 200 px (pesan ~10 KB) y se sincronizan con tus aparatos
  const petPaint = () => { const L = db.vacaFotos || [];
    $('petList').innerHTML = `<span class="pett"><img src="img/vaca.jpg" alt=""><small>la de siempre</small></span>` + L.map((u, i) => `<span class="pett"><img src="${u}" alt=""><button data-pd="${i}" title="Quitar">✕</button></span>`).join('');
    $('petList').querySelectorAll('[data-pd]').forEach(b => b.onclick = () => { db.vacaFotos.splice(+b.dataset.pd, 1); save(); petPaint(); }); };
  const shrink = f => new Promise(r => { const im = new Image(); im.onload = () => { const z = 200, c = document.createElement('canvas'); c.width = c.height = z; const m = Math.min(im.width, im.height);
    c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, z, z); URL.revokeObjectURL(im.src); r(c.toDataURL('image/jpeg', .82)); }; im.onerror = () => r(null); im.src = URL.createObjectURL(f); });
  const addPets = async files => { db.vacaFotos = db.vacaFotos || [];
    for (const f of [...files].slice(0, 30 - db.vacaFotos.length)) { const u = await shrink(f); if (u) db.vacaFotos.push(u); }
    save(); petPaint(); toast(`<b>🐶 ${db.vacaFotos.length + 1} fotos de Vaca</b><small>Van pasando en el logo.</small>`, { ms:3000 }); };
  $('petIn').onchange = async e => { await addPets(e.target.files); e.target.value = ''; };
  $('petPaste').onclick = async () => { try { await addPets(await clipImages()); } catch (er) { toast(`<b>${esc(er.message)}</b>`, { cls:'info' }); } };
  addEventListener('paste', e => { if (!$('petList')?.offsetParent) return; const f = pastedImages(e); if (f.length) { e.preventDefault(); addPets(f); } });
  $('btnSettings').addEventListener('click', petPaint);
  $('btnSettings').onclick = () => {
    $('setHud').checked = TV.on; $('setZfx').checked = S.get('zapFx', { on:true }).on; $('setZfxV').value = zf().vol ?? 30; $('setSkin').innerHTML = [['', '💙 Clásico'], ...Skins.owned()].map(([k, n]) => `<option value="${k}" ${Skins.cur() === k ? 'selected' : ''}>${n}</option>`).join(''); $('setYtClean').checked = S.get('ytClean', true); $('setYtApp').checked = S.get('ytApp', Device.mode === 'tv'); $('setLite').checked = Lite.on; $('setZfxS').checked = !!S.get('zapFx', {}).sound;
    $('setKey').value = db.key;
    $('setRef').value = String(db.refresh);
    { const tot = Canales.quotaTotal(), L = { pc:'🖥️ compu', tv:'📺 tele', celu:'📱 celu' }, pct = Math.min(100, tot / 100);
      $('setQuota').innerHTML = `<div class="qbar"><i style="width:${pct}%;background:${pct > 85 ? '#e11d48' : pct > 60 ? '#f59e0b' : '#22c55e'}"></i></div>
        <small>📊 Cuota de YouTube de hoy: <b>${tot.toLocaleString('es-AR')}</b> de 10.000 · ${Object.entries(db.ytq || {}).filter(([, v]) => v?.d === Canales.qDay()).map(([k, v]) => `${L[k] || k} ${v.u.toLocaleString('es-AR')}`).join(' · ') || 'sin uso todavía'}
        · se reinicia a las ~5 AM. Si pasa de 6.000, los canales se actualizan más espaciado solos.</small>`; }
    $('setTok').value = db.sync.token;
    $('dndSched').checked = DND.st.sched; $('dndFrom').value = DND.st.from; $('dndTo').value = DND.st.to;
    $('syncCode').textContent = db.sync.gistId || '(se genera al conectar el token)';
    const o = {}; SYNC_KEYS.forEach(k => o[k] = db[k]);
    $('setSync').value = JSON.stringify(o);
    $('setMsg').textContent = '';
    showSync();
    $('dlgSet').showModal();
  };
  $('setSave').onclick = async () => {
    const newKey = $('setKey').value.trim(), newRef = +$('setRef').value, newTok = $('setTok').value.trim();
    const keyChanged = db.key !== newKey, tokChanged = db.sync.token !== newTok;
    DND.set({ sched:$('dndSched').checked, from:$('dndFrom').value || '00:00', to:$('dndTo').value || '08:00' });
    if (keyChanged || db.refresh !== newRef) { db.key = newKey; db.refresh = newRef; save(); }
    if (tokChanged) {
      db.sync = { token:newTok, gistId:null }; saveLocal();
      syncInfo = { ok:null }; showSync();
      if (newTok) await pull(true);
    }
    startTimer(); $('dlgSet').close(); $('warns').innerHTML = '';
    if (keyChanged || tokChanged) Canales.refresh(); else fireChange();
  };
  $('btnCopy').onclick = async () => {
    const t = $('setSync'), m = $('setMsg');
    try { await navigator.clipboard.writeText(t.value); m.className = 'msg ok'; m.textContent = '¡Copiado! Pegalo en este mismo cuadro en el otro dispositivo.'; }
    catch { t.select(); m.className = 'msg'; m.textContent = 'Seleccioné el texto: copialo a mano.'; }
  };
  $('btnImport').onclick = () => {
    const m = $('setMsg');
    try { const n = mergeInto(JSON.parse($('setSync').value)); $('setKey').value = db.key; save(); fireChange(); Canales.refresh(); m.className = 'msg ok'; m.textContent = `Listo: agregué ${n} cosa(s).`; }
    catch { m.className = 'msg err'; m.textContent = 'Ese texto no es válido.'; }
  };
}

/* ---------- Actualización automática ---------- */
let refTimer;
function startTimer() {
  clearInterval(refTimer);
  // si el día viene gastador, se espacia solo: más de 6.000 → cada 15 min; más de 8.500 → cada 45 min (para no quedarte sin vivos)
  let lastRef = Date.now();
  // en la Fire Stick (liviano) mientras mirás algo también se actualiza, pero cada 15 min como mínimo: así el zapping
  // no saltea canales que arrancaron después ni la grilla queda vieja
  const f = () => { if (document.hidden) return; const t = Canales.quotaTotal(), every = Math.max(db.refresh, t > 8500 ? 45 : t > 6000 ? 15 : 0, Lite.on && Lite.busy() ? 15 : 0) * 60e3;
    if (Date.now() - lastRef >= every - 5e3) { lastRef = Date.now(); Canales.refresh(); } };
  f.keep = true; refTimer = setInterval(f, db.refresh * 60e3);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (pushTimer) push(); return; }
  if (!Canales.lastUpd || Date.now() - Canales.lastUpd > db.refresh * 60e3) Canales.refresh(); else pull();
});

/* ---------- Arranque ---------- */
if (location.protocol === 'file:') warn('Estás abriendo el archivo desde la compu: Twitch y algunos datos solo andan con la página publicada (GitHub Pages).');
Player.build(); TV.build(); Reloj.init(); Dia.init(); Gustos.init(); Barra.init();
  Franja.init(); MG.init(); Buscar.init(); Partido.init(); Grafismo.init(); UltimoPais.init(); Efemerides.init(); Tanda.init(); Zap.init(); Teclado.init(); Zocalos.init(); Paseo.init(); Fechas.init(); Figus.init(); Coloso.init(); Onda.init(); Casa.init(); Skins.init(); Calidad.init(); Canales.init(); Radio.init(); Fulbito.init(); FutPro.init(); Noticias.init(); Velez.init(); Calendario.init(); Motor.init(); Musica.init(); Prode.init(); Fijvs.init(); Vieja.init(); Momentos.init(); Programones.init(); Stats.init(); Rap.init(); T420.init(); Likes.init(); Boxeo.init(); Series.init(); Peliculas.init(); TrueCrime.init(); Casos.init(); Juegos.init(); Ver.init(); Diario.init(); Resumenes.init(); Clasicos.init(); Actualidad.init();
$('btnGrilla').onclick = () => Canales.pasarGrilla();
$('btnGuia').onclick = () => { S.set('canView', S.get('canView', 'cards') === 'guia' ? 'cards' : 'guia'); Canales.render(); };
setInterval(() => { if (Nav.current === 'canales' && S.get('canView', 'cards') === 'guia' && !document.hidden) Canales.render(); }, 60e3);
$('btnLikeSetup').onclick = () => { $('dlgSet').close(); Likes.openSetup(); };
$('btnTg').onclick = () => { $('dlgSet').close(); Telegram.open(); };
$('btnDnd').onclick = () => DND.toggle(); DND.paint();
initSettings(); Nav.init(); Control.init();
/* ⋯ Encabezado despejado: arriba quedan 🔎, ⋯ y ⚙. Grafismo, Pantalla TV, No molestar / avisos guardados, control desde el celu
   y el estado de la sincronización van adentro de ⋯ (si la sincronización falla, el aviso sí se ve arriba). */
(() => {
  const top = document.querySelector('header .top'); if (!top || $('btnMore')) return;
  $('btnSettings').insertAdjacentHTML('beforebegin', '<button id="btnMore" title="Más">⋯</button>');
  document.body.insertAdjacentHTML('beforeend', '<div id="moreMenu" class="moremenu" hidden><div class="mmst"></div></div>');
  const m = $('moreMenu');
  const lb = { btnGraf:'Grafismo FUNVS', btnTv:'Pantalla TV', btnRemote:'Control desde el celu' };
  ['btnTv', 'btnGraf', 'btnDnd', 'btnRemote'].forEach(id => { const b = $(id); if (!b) return; if (lb[id]) b.dataset.lb = lb[id]; m.appendChild(b); b.addEventListener('click', () => close()); });
  m.insertAdjacentHTML('beforeend', '<button id="mmSync" data-lb="Sincronizar ahora">☁</button>');
  $('mmSync').onclick = () => { close(); syncNow(true); };
  // 📻 AM en los videos: prender / apagar (PC: AM de verdad con la ventanita; celu y tele: ambiente AM)
  m.insertAdjacentHTML('beforeend', '<button id="mmAM" data-lb="AM en los videos">📻</button>');
  // 🌑 pantalla negra: tapa todo y el audio sigue
  m.insertAdjacentHTML('beforeend', '<button id="mmNegro" data-lb="Pantalla negra (el audio sigue)">🌑</button>');
  $('mmNegro').onclick = () => { close(); Negro.abrir(); };
  m.insertAdjacentHTML('beforeend', `<button id="mmReloj" data-lb="Reloj de fondo">🕰️</button><button id="mmVieja" data-lb="Televisor viejo">${Vieja.ICO}</button>`);
  $('mmReloj').onclick = () => { close(); Negro.abrir(true); }; $('mmVieja').onclick = () => { close(); Vieja.abrir(); };
  const paintAM = () => { const b = $('mmAM'); if (!b || typeof AMV === 'undefined') return; b.classList.toggle('on', AMV.on); b.dataset.lb = 'AM en los videos: ' + (AMV.on ? 'prendido' : 'apagado'); };
  $('mmAM').onclick = () => { close(); if (typeof AMV !== 'undefined') AMV.toggle(); setTimeout(paintAM, 300); };
  window.paintMoreAM = paintAM;
  const st = m.querySelector('.mmst'); st.appendChild($('upd'));
  const open = () => { const r = $('btnMore').getBoundingClientRect(); m.style.top = Math.round(r.bottom + 6) + 'px'; m.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px'; m.hidden = false; DND.paint(); window.paintMoreAM?.(); m.querySelector('button')?.focus(); };
  const close = () => { m.hidden = true; };
  window.MoreMenu = { close, get open() { return !m.hidden; } };
  $('btnMore').onclick = e => { e.stopPropagation(); m.hidden ? open() : close(); };
  document.addEventListener('click', e => { if (!m.hidden && !m.contains(e.target) && e.target !== $('btnMore')) close(); });
  document.addEventListener('keydown', e => { if (!m.hidden && e.key === 'Escape') close(); });
  // controles de la barra de abajo: se esconden a los 4 s sin tocar nada (y vuelven al tocar, mover el mouse o apretar una tecla)
  let idleT = null;
  const wake = () => { document.body.classList.remove('fidle'); clearTimeout(idleT); idleT = setTimeout(function hide() { if (document.querySelector('#fCtl:hover, #fCtl :focus')) { idleT = setTimeout(hide, 2000); return; } document.body.classList.add('fidle'); }, 4000); };
  ['mousemove', 'pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, wake, { passive:true })); wake();
  // el ⋯ avisa si hay algo guardado en 🔔 o No molestar
  setInterval(() => { const d = $('btnDnd'); $('btnMore').classList.toggle('dot', !!d && /\d|🔕/.test(d.textContent)); }, 2000);
})();
onChange(() => Nav.badges());
Nav.go(location.hash.slice(1) || 'inicio');
showSync(); startTimer(); Canales.refresh();
