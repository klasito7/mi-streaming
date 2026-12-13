// 📲 Avisos de FUNVS por Telegram. Lo corre GitHub cada ~10 minutos (workflow "telegram").
// Si hay un partido de tus equipos en juego (o por empezar), se queda revisando cada 45 s hasta la próxima corrida.
// Configuración: db.tg del Gist privado (secreto GIST_ID). Estado entre corridas: archivo que guarda la caché de GitHub.
// Uso: node scripts/alertas.mjs archivo_estado [usuario/repo]
import { readFile, writeFile } from 'node:fs/promises';
import { readDb, norm } from './gist.mjs';
import { espnFor, SPORTS } from './espn-match.mjs';
const stFile = process.argv[2] || 'tg-state.json', repo = process.argv[3] || 'klasito7/mi-streaming';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const getJ = async (u, o) => { try { const r = await fetch(u, o); return r.ok ? await r.json() : null; } catch { return null; } };
const getT = async u => { try { const r = await fetch(u); return r.ok ? await r.text() : ''; } catch { return ''; } };
const raw = f => `https://raw.githubusercontent.com/${repo}/datos/${f}?t=${Date.now()}`;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

let db = await readDb();
let tg = db?.tg || {}; const token = process.env.TELEGRAM_TOKEN || tg.token, chat = tg.chat;
if (!token || !chat) { console.log('Telegram: falta configurar el bot en FUNVS (o el secreto GIST_ID). Nada que hacer.'); try { await readFile(stFile); } catch { await writeFile(stFile, '{}'); } process.exit(0); }
let on = tg.on || {};

let st = {}; try { st = JSON.parse(await readFile(stFile, 'utf8')); } catch {}
st.sent = st.sent || {}; st.games = st.games || {}; st.live = st.live || {};
const first = !st.init; st.init = true;
for (const [k, t] of Object.entries(st.sent)) if (Date.now() - t > 10 * 864e5) delete st.sent[k];

// hora argentina
const ar = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone:'America/Argentina/Buenos_Aires', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { ymd:`${p.year}-${p.month}-${p.day}`, h:+p.hour, m:+p.minute }; };
const mins = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
function quiet() {
  const q = tg.quiet; if (!q?.on) return false;
  const n = ar(), now = n.h * 60 + n.m, a = mins(q.from), b = mins(q.to);
  return a <= b ? now >= a && now < b : now >= a || now < b;
}
let sentCount = 0;
async function send(key, html, important = false) {
  if (st.sent[key]) return;
  st.sent[key] = Date.now();
  if (first && !important) return;                  // primera corrida: solo aprende el estado, no inunda
  if (quiet() && !important) return;
  const r = await getJ(`https://api.telegram.org/bot${token}/sendMessage`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ chat_id:chat, text:html, parse_mode:'HTML' }) });
  if (r?.ok) sentCount++; else console.log('Telegram: no se pudo mandar un aviso');
}

/* ---------- ⚽ partidos de tus equipos ---------- */
const teams = (db.futbol?.teams || []).map(norm).filter(Boolean);
const isFav = t => { const a = norm(t.displayName), b = norm(t.shortDisplayName); return teams.some(f => a.includes(f) || f.includes(a) || (b && (b.includes(f) || f.includes(b)))); };
let tv = null;
async function futbol() {
  let hot = false;
  for (const lg of db.futbol?.leagues || ['arg.1']) {
    const sb = await getJ(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/scoreboard`);
    for (const ev of sb?.events || []) {
      const c = ev.competitions?.[0]; if (!c) continue;
      const H = c.competitors.find(x => x.homeAway === 'home'), A = c.competitors.find(x => x.homeAway === 'away');
      if (!H || !A || !(isFav(H.team) || isFav(A.team))) continue;
      if (agIds().has(ev.id)) continue;                 // marcado en la Agenda: lo avisa agenda() (🔔) o no se avisa (👁️ lo vas a ver, sin spoilers)
      const s = ev.status.type.state, h = +H.score || 0, a = +A.score || 0, start = Date.parse(ev.date);
      const name = `${H.team.shortDisplayName} vs ${A.team.shortDisplayName}`, score = `${esc(H.team.shortDisplayName)} <b>${h}-${a}</b> ${esc(A.team.shortDisplayName)}`;
      const lgName = sb.leagues?.[0]?.name || '';
      if (s === 'in' || (s === 'pre' && start - Date.now() < 12 * 60e3)) hot = true;
      const p = st.games[ev.id];
      // 15 min antes, con el canal
      if (on.partido && s === 'pre' && start - Date.now() < 16 * 60e3 && start > Date.now()) {
        tv = tv || await getJ(raw('tv.json'));
        const m = (tv?.matches || []).find(x => [x.home, x.away].some(n => norm(n).includes(norm(H.team.shortDisplayName)) || norm(H.team.shortDisplayName).includes(norm(n))));
        await send('pre15:' + ev.id, `⏰ <b>En 15 minutos</b>\n${esc(name)}${lgName ? ' · ' + esc(lgName) : ''}${m?.channels?.length ? '\n📺 ' + esc(m.channels.join(' · ')) : ''}`, true);
      }
      if (p) {
        if (on.partido && p.s === 'pre' && s === 'in') await send('ini:' + ev.id, `🟢 <b>Arrancó</b> ${esc(name)}${lgName ? '\n' + esc(lgName) : ''}`, true);
        if (on.goles && (h !== p.h || a !== p.a)) {
          const det = (c.details || []).filter(d => d.scoringPlay).pop();
          const who = det?.athletesInvolved?.[0]?.displayName, min = det?.clock?.displayValue;
          const side = (h > p.h ? H : a > p.a ? A : null);
          if (side) await send(`gol:${ev.id}:${h}-${a}`, `${isFav(side.team) ? '⚽ <b>¡GOOOL de ' + esc(side.team.shortDisplayName) + '!</b>' : '⚽ Gol de ' + esc(side.team.shortDisplayName)}${who ? `\n${esc(who)}${min ? ' ' + esc(min) : ''}` : ''}\n${score}`, true);
          else await send(`anul:${ev.id}:${h}-${a}`, `❌ Gol anulado\n${score}`, true);
        }
        if (on.partido && p.s === 'in' && s === 'post') {
          const fav = isFav(H.team) ? [h, a] : [a, h];
          await send('fin:' + ev.id, `🏁 <b>Final</b> ${fav[0] > fav[1] ? '✅' : fav[0] < fav[1] ? '❌' : '🤝'}\n${score}`, true);
        }
      }
      st.games[ev.id] = { s, h, a, t:Date.now() };
    }
  }
  for (const [k, g] of Object.entries(st.games)) if (Date.now() - g.t > 2 * 864e5) delete st.games[k];
  return hot;
}

/* ---------- 📅 Agenda: partidos elegidos en FUNVS ----------
   🔔 avisos: arranque, goles, entretiempo, segundo tiempo y final (con datos de ESPN, cada 20 s mientras se juega).
   👁️ ver en vivo: no se avisa NADA de ese partido (ni goles de tus equipos), para no spoilear. */
const AG = () => db.agenda || {};
const agIds = () => new Set([...(AG().notif || []), ...(AG().ver || [])].map(x => x.espn?.id).filter(Boolean));
const fullName = x => x.home && x.away ? `${x.home} vs ${x.away}` : x.ev || x.comp;
let agTry = 0;
async function agenda() {
  const list = (AG().notif || []).filter(x => Date.parse(x.start) > Date.now() - 5 * 3600e3 && Date.parse(x.start) < Date.now() + 864e5);
  if (!list.length) return false;
  // los que todavía no tienen su par en ESPN: los busco (como mucho cada 10 min)
  const falta = list.filter(x => !x.espn && x.home && x.away && Date.parse(x.start) - Date.now() < 3 * 3600e3);
  if (falta.length && Date.now() - agTry > 10 * 60e3) { agTry = Date.now(); await espnFor(falta); st.agEspn = st.agEspn || {}; falta.forEach(x => { if (x.espn) st.agEspn[x.id] = x.espn; }); }
  let hot = false; const boards = {};
  for (const x of list) {
    const ic = (SPORTS[x.sport] || ['📅'])[0], start = Date.parse(x.start), espn = x.espn || st.agEspn?.[x.id];
    if (start - Date.now() < 15 * 60e3 && Date.now() - start < 4 * 3600e3) hot = true;
    if (!espn) {                                      // sin datos en vivo (tenis, F1, ligas que ESPN no tiene): aviso de arranque por horario
      if (Date.now() >= start - 60e3 && Date.now() - start < 30 * 60e3) await send('agi:' + x.id, `${ic} <b>Empieza ahora</b> ${esc(fullName(x))}\n${esc(x.comp)}${x.channels?.length ? '\n📺 ' + esc(x.channels.slice(0, 3).join(' · ')) : ''}`, true);
      continue;
    }
    const d = new Date(start - 5 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
    const k = espn.p + d;
    if (!(k in boards)) boards[k] = await getJ(`https://site.api.espn.com/apis/site/v2/sports/${espn.p}/scoreboard?dates=${d}&limit=300`);
    const ev = (boards[k]?.events || []).find(e => e.id === espn.id); if (!ev) continue;
    const c = ev.competitions?.[0]; if (!c) continue;
    const H = c.competitors.find(z => z.homeAway === 'home') || c.competitors[0], A = c.competitors.find(z => z.homeAway === 'away') || c.competitors[1];
    const hn = H.team?.shortDisplayName || x.home, an = A.team?.shortDisplayName || x.away;
    const t = ev.status?.type || {}, s = t.state, h = +H.score || 0, a = +A.score || 0, per = ev.status?.period || 0;
    const score = `${esc(hn)} <b>${h}-${a}</b> ${esc(an)}`, p = st.ag?.[x.id];
    if (s === 'in') hot = true;
    if (p) {
      if (p.s === 'pre' && s === 'in') await send('ag-ini:' + x.id, `${ic} 🟢 <b>Arrancó</b> ${esc(hn)} vs ${esc(an)}\n${esc(x.comp)}`, true);
      if (x.sport === 'futbol' && (h !== p.h || a !== p.a) && s !== 'pre') {
        const side = h > p.h ? H : a > p.a ? A : null;
        const det = side && (c.details || []).filter(z => z.scoringPlay && z.team?.id === side.team?.id).pop();
        const who = det?.athletesInvolved?.[0]?.displayName, min = det?.clock?.displayValue;
        if (side) await send(`ag-gol:${x.id}:${h}-${a}`, `⚽ <b>Gol de ${esc(side.team?.shortDisplayName || '')}</b>${who ? `\n${esc(who)}${min ? ' ' + esc(min) : ''}${det?.penaltyKick ? ' (penal)' : ''}${det?.ownGoal ? ' (en contra)' : ''}` : ''}\n${score}`, true);
        else await send(`ag-anul:${x.id}:${h}-${a}`, `❌ Gol anulado\n${score}`, true);
      }
      if (t.name === 'STATUS_HALFTIME' && p.n !== 'STATUS_HALFTIME') await send('ag-et:' + x.id, `${ic} ⏸️ <b>Entretiempo</b>\n${score}`, true);
      if (x.sport === 'futbol' && s === 'in' && per === 2 && (p.n === 'STATUS_HALFTIME' || p.per === 1)) await send('ag-2t:' + x.id, `▶️ <b>Arrancó el segundo tiempo</b>\n${score}`, true);
      if (p.s !== 'post' && s === 'post') {
        if (/POSTPONED|CANCEL|SUSPEND|ABANDON/.test(t.name || '')) await send('ag-fin:' + x.id, `${ic} ⚠️ <b>${esc(t.description || 'Suspendido')}</b> ${esc(hn)} vs ${esc(an)}`, true);
        else await send('ag-fin:' + x.id, `${ic} 🏁 <b>Final</b>${/PEN/.test(t.name || '') ? ' (por penales)' : /AET|OT/.test(t.name || '') ? ' (en el alargue)' : ''}\n${score}`, true);
      }
    }
    st.ag = st.ag || {}; st.ag[x.id] = { s, h, a, n:t.name, per, t:Date.now() };
  }
  for (const [k, g] of Object.entries(st.ag || {})) if (Date.now() - g.t > 2 * 864e5) delete st.ag[k];
  return hot;
}

/* ---------- 🔴 canales elegidos ---------- */
async function canales() {
  if (!on.canales) return;
  // los de la campanita + (solo, sin tocar nada) los canales de los programas del Calendario
  const progOf = uid => (db.programs || []).filter(p => p.chan === uid);
  const chans = (db.chans || []).filter(c => (tg.chans || []).includes(c.uid) || progOf(c.uid).length);
  const dow = new Date(ar().ymd + 'T12:00:00Z').getUTCDay();
  const head = c => { const p = progOf(c.uid).find(p => (p.days || []).includes(dow)); return p ? `📺 <b>${esc(p.name)}</b> arrancó · ${esc(c.name)}` : `🔴 <b>${esc(c.name)}</b> está en vivo`; };
  const ids = [], owner = {};
  for (const c of chans.filter(c => c.platform === 'youtube' && c.ref.channelId)) {
    const xml = await getT('https://www.youtube.com/feeds/videos.xml?channel_id=' + c.ref.channelId);
    for (const m of [...xml.matchAll(/<yt:videoId>([^<]+)<\/yt:videoId>/g)].slice(0, 4)) { ids.push(m[1]); owner[m[1]] = c; }
  }
  if (ids.length && !db.key) {                       // sin clave de YouTube: mira la página /live del canal
    for (const c of chans.filter(c => c.platform === 'youtube' && c.ref.channelId)) {
      const h = await getT('https://www.youtube.com/channel/' + c.ref.channelId + '/live');
      const id = /"isLive":true/.test(h) && (h.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})/) || [])[1];
      if (id) await send('yt:' + id, `${head(c)}\nhttps://youtu.be/${id}`);
    }
  }
  if (ids.length && db.key) {
    for (let i = 0; i < ids.length; i += 50) {
      const j = await getJ(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${ids.slice(i, i + 50).join(',')}&key=${db.key}`);
      for (const v of j?.items || []) {
        if (v.snippet.liveBroadcastContent !== 'live' || (v.contentDetails?.duration && v.contentDetails.duration !== 'P0D')) continue;   // estrenos no
        await send('yt:' + v.id, `${head(owner[v.id])}\n${esc(v.snippet.title)}\nhttps://youtu.be/${v.id}`);
      }
    }
  }
  for (const c of chans.filter(c => c.platform === 'twitch' || c.platform === 'kick')) {
    let live = false, title = '';
    if (c.platform === 'twitch') { const u = await getT('https://decapi.me/twitch/uptime/' + c.ref.name); live = !!u && !/offline|error|not found/i.test(u); if (live) title = await getT('https://decapi.me/twitch/title/' + c.ref.name); }
    else { const k = await getJ('https://kick.com/api/v2/channels/' + c.ref.name, { headers:{ 'User-Agent':'Mozilla/5.0', Accept:'application/json' } }); live = !!k?.livestream; title = k?.livestream?.session_title || ''; }
    const key = c.platform + ':' + c.ref.name;
    if (live && !st.live[key]) await send(`${key}:${Date.now()}`, `${head(c)}${title ? '\n' + esc(title) : ''}\nhttps://${c.platform === 'twitch' ? 'twitch.tv' : 'kick.com'}/${c.ref.name}`);
    st.live[key] = live;
  }
}

/* ---------- 🏁 automovilismo ---------- */
const CAT = { f1:'Fórmula 1', motogp:'MotoGP', nascar:'NASCAR', tc:'Turismo Carretera', tc2000:'TC2000', toprace:'Top Race' };
async function motor() {
  if (!on.motor) return;
  const m = await getJ(raw('motor.json'));
  for (const [id, c] of Object.entries(m?.cats || {})) {
    for (const s of c.next?.sessions || []) {
      if (s.dayOnly || (!s.key && !db.motor?.practice)) continue;
      const t = Date.parse(s.start), left = t - Date.now();
      if (left > 0 && left < 17 * 60e3) await send(`mot:${id}:${s.start}`, `🏁 <b>En ${Math.round(left / 60e3)} min: ${esc(CAT[id] || id)}</b>\n${esc(s.name)} · ${esc(c.next.name)}${c.tv?.length ? '\n📺 ' + esc(c.tv.slice(0, 3).join(' · ')) : ''}`);
    }
  }
}

/* ---------- 🎬 resúmenes nuevos ---------- */
async function resumenes() {
  if (!on.resumenes) return;
  const r = await getJ(raw('resumenes.json'));
  for (const it of r?.items || []) if (it.video && Date.now() - Date.parse(it.date) < 4 * 864e5)
    await send('res:' + it.k, `🎬 <b>Ya está el resumen</b>\n${esc(it.title)}${it.sub ? '\n' + esc(it.sub) : ''}\nhttps://youtu.be/${it.video.id}`);
}

/* ---------- ⚔️ clásicos del mundo ---------- */
async function clasicos() {
  if (on.clasicos === false) return;
  const c = await getJ(raw('clasicos.json')); if (!c?.fixtures) return;
  const by = Object.fromEntries((c.derbies || []).map(d => [d.id, d])), fl = Object.fromEntries((c.paises || []).map(p => [p[0], p[1]]));
  const nm = d => d ? (d.es && !/rivalry|derby/i.test(d.es) ? d.es : d.n || '').replace(/ rivalry$/i, '').replace(/\s*[,;:·–-]+\s*$/, '').trim() : '';
  const hh = t => new Date(t).toLocaleTimeString('es-AR', { timeZone:'America/Argentina/Buenos_Aires', hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
  const n = ar(), hoy = c.fixtures.filter(f => f.st !== 'post' && new Date(f.date).toLocaleDateString('en-CA', { timeZone:'America/Argentina/Buenos_Aires' }) === n.ymd);
  if (hoy.length && n.h >= 9) await send('cl-dia:' + n.ymd, `⚔️ <b>Clásicos de hoy</b>\n${hoy.map(f => `${fl[by[f.d]?.pais] || '⚽'} ${hh(f.date)} · ${esc(f.h)} vs ${esc(f.a)}${by[f.d] ? ' <i>(' + esc(nm(by[f.d])) + ')</i>' : ''}`).join('\n')}`);
  for (const f of c.fixtures) {
    const left = Date.parse(f.date) - Date.now();
    if (f.st === 'pre' && left > 0 && left < 17 * 60e3) await send('cl15:' + f.e, `⚔️ <b>En ${Math.round(left / 60e3)} min: clásico</b>\n${fl[by[f.d]?.pais] || ''} ${esc(f.h)} vs ${esc(f.a)}\n${esc(nm(by[f.d]))} · ${esc(f.lg)}`);
  }
}

/* ---------- 🔥 actualidad: temas grandes ---------- */
async function actualidad() {
  if (on.actualidad === false) return;
  const a = await getJ(raw('actualidad.json')); if (!a?.topics) return;
  for (const t of a.topics.filter(t => (a.ahora || []).includes(t.id) && t.big && Date.now() - Date.parse(t.first) < 12 * 3600e3))
    await send('act:' + t.id, `${t.ic} <b>Tema del momento</b>\n${esc(t.t)}\n📣 Lo cubren ${t.n} medios\n${t.l}`);
}

/* ---------- 📄 REPROCANN y 🍃 4:20 ---------- */
async function diario() {
  const n = ar();
  const rp = db.diario?.repro;
  if (on.repro && rp?.vence && rp.aviso !== false && n.h >= 10) {
    const left = Math.round((Date.parse(rp.vence + 'T12:00:00Z') - Date.parse(n.ymd + 'T12:00:00Z')) / 864e5);
    if ([60, 30, 15, 7, 1, 0].includes(left) || (left < 0 && left % 7 === 0))
      await send(`repro:${rp.vence}:${left}`, `📄 <b>REPROCANN</b>\n${left > 0 ? `Vence en ${left} día${left === 1 ? '' : 's'}` : left === 0 ? 'Vence HOY' : `Venció hace ${-left} días`} (${rp.vence.split('-').reverse().join('/')})`);
  }
  if (on.t420 && [4, 16].includes(n.h) && n.m >= 20 && n.m < 40) await send(`420:${n.ymd}:${n.h}`, `🍃 Son las ${n.h}:20`);
}

/* ---------- 🔔 Avisame cuando empieza (los que marcaste con 🔔 en FUNVS) ---------- */
const DOWS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
async function recordatorios() {
  // 🗓️ programas del Calendario: aviso 10 min antes, sin marcar nada
  if (on.canales !== false) {
    const n0 = ar(), now0 = n0.h * 60 + n0.m, d0 = new Date(n0.ymd + 'T12:00:00Z').getUTCDay();
    for (const p of db.programs || []) {
      if (!p?.time) continue;
      for (const add of [0, 1]) {
        if (!(p.days || []).includes((d0 + add) % 7)) continue;
        const left = mins(p.time) + add * 1440 - now0;
        const c = (db.chans || []).find(x => x.uid === p.chan);
        if (left > 0 && left <= 12) await send(`prog:${p.id}:${n0.ymd}:${p.time}`, `⏰ <b>${esc(p.name)}</b> empieza a las ${p.time}${c ? ' · ' + esc(c.name) : ''}\nhttps://klasito7.github.io/mi-streaming/`, true);
      }
    }
  }
  const recs = db.recs || []; if (!recs.length) return;
  const g1 = recs.some(r => r.k === 'canal') ? await getJ(raw('guia.json')) : null, g2 = recs.some(r => r.k === 'canal') ? await getJ(raw('tvcanales.json')) : null;
  const guia = { canales:[...(g1?.canales || []), ...(g2?.canales || [])] }, radios = recs.some(r => r.k === 'radio') ? await getJ(raw('radios.json')) : null;
  const n = ar(), nowMin = n.h * 60 + n.m, today = new Date(n.ymd + 'T12:00:00Z').getUTCDay();
  for (const r of recs) {
    let sl = [];
    if (r.k === 'tv') sl = (r.days || []).map(d => [DOWS[d], r.time]);
    else if (r.k === 'canal') { const g = guia?.canales?.find(x => String(x.id) === String(r.ref)); sl = (g?.sch || []).filter(x => norm(x[3]) === norm(r.name)).map(x => [x[0], x[1]]); }
    else if (r.k === 'radio') { const own = db.radEdit?.[r.ref], g = radios?.radios?.find(x => x.id === r.ref); sl = (own || g?.sch || []).filter(x => norm(x[3]) === norm(r.name)).map(x => [x[0], x[1]]); }
    for (const [dw, t] of sl) {
      if (!t) continue;
      for (const add of [0, 1]) {                     // hoy, o pasada la medianoche
        const dIdx = (today + add) % 7; if (DOWS[dIdx] !== dw) continue;
        const left = mins(t) + add * 1440 - nowMin;
        if (left > 0 && left <= 13) await send(`rec:${r.id}:${n.ymd}:${dw}:${t}`, `🔔 <b>${esc(r.name)}</b>\nEmpieza a las ${t} · ${esc(r.where)}`, true);
      }
    }
  }
}

/* ---------- 🗓️ Resumen del domingo (20 h): tu semana en FUNVS ---------- */
async function domingo() {
  const n = ar(), dow = new Date(n.ymd + 'T12:00:00Z').getUTCDay();
  // los álbumes del día se van juntando todos los días (para el resumen)
  const alb = await getJ(raw('album.json')); st.albums = st.albums || {};
  if (alb?.date) st.albums[alb.date] = { g:alb.genre, a:alb.artist, t:alb.album, y:alb.year };
  for (const d of Object.keys(st.albums)) if (Date.parse(n.ymd) - Date.parse(d) > 14 * 864e5) delete st.albums[d];
  if (on.domingo === false || dow !== 0 || n.h !== 20 || st.sent[`domingo:${n.ymd}`]) return;
  // lo que viste y escuchaste: lo de ahora menos la foto de hace una semana
  const sum = {}; for (const dev of Object.values(db.stats || {})) for (const [q, b] of Object.entries(dev)) for (const k of ['canal', 'radio', 'musica', 'artista']) for (const [name, s] of Object.entries(b.secs?.[k] || {})) { sum[k] = sum[k] || {}; sum[k][name] = (sum[k][name] || 0) + s; }
  const prevSnap = st.weekSnap, week = {};   // la primera vez solo saco la foto (no hay con qué comparar)
  if (prevSnap) for (const k of Object.keys(sum)) for (const [name, s] of Object.entries(sum[k])) { const d = s - (prevSnap[k]?.[name] || 0); if (d > 300) (week[k] = week[k] || []).push([name, d]); }
  st.weekSnap = sum;
  const top = (k, ic, lbl) => { const l = (week[k] || []).sort((a, b) => b[1] - a[1]).slice(0, 3); return l.length ? `${ic} <b>${lbl}:</b> ${l.map(([x, s]) => `${esc(x)} (${s >= 3600 ? Math.round(s / 3600) + ' h' : Math.round(s / 60) + ' min'})`).join(', ')}` : ''; };
  // Vélez de la semana (ESPN)
  let velez = '';
  try {
    const t = await getJ('https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/teams');
    const team = (t?.sports?.[0]?.leagues?.[0]?.teams || []).map(x => x.team).find(x => norm(x.displayName).includes('velez'));
    if (team) {
      const [p, f] = await Promise.all([getJ(`https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/teams/${team.id}/schedule`), getJ(`https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/teams/${team.id}/schedule?fixture=true`)]);
      const line = ev => { const c = ev.competitions[0], H = c.competitors.find(x => x.homeAway === 'home'), A = c.competitors.find(x => x.homeAway === 'away'), sc = x => x.score?.displayValue ?? x.score ?? '';
        return `${esc(H.team.shortDisplayName)} ${sc(H)}-${sc(A)} ${esc(A.team.shortDisplayName)}`; };
      const done = (p?.events || []).filter(e => e.competitions?.[0]?.status?.type?.state === 'post' && Date.now() - Date.parse(e.date) < 7 * 864e5).map(line);
      const nx = (f?.events || []).filter(e => Date.parse(e.date) > Date.now()).sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];
      const when = nx ? new Date(nx.date).toLocaleString('es-AR', { timeZone:'America/Argentina/Buenos_Aires', weekday:'long', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23' }) : '';
      velez = `💙 <b>Vélez:</b> ${done.length ? done.join(' · ') : 'no jugó esta semana'}${nx ? `\n   Próximo: ${esc(nx.competitions[0].competitors.map(x => x.team.shortDisplayName).join(' vs '))}, ${esc(when)}` : ''}`;
    }
  } catch {}
  const albums = Object.entries(st.albums).filter(([d]) => Date.parse(n.ymd) - Date.parse(d) < 7 * 864e5).sort().map(([, x]) => `   · ${esc(x.g)}: ${esc(x.a)} – <i>${esc(x.t)}</i>${x.y ? ` (${x.y})` : ''}`);
  const pend = Object.values(db.resume || {}).length;
  const parts = ['🗓️ <b>Tu semana en FUNVS</b>', top('canal', '📺', 'Lo que más viste'), top('radio', '📻', 'Lo que más escuchaste'), top('artista', '🎵', 'Artistas'), velez,
    albums.length ? `💿 <b>Los álbumes de la semana:</b>\n${albums.join('\n')}` : '', pend ? `⏯ Tenés ${pend} video${pend > 1 ? 's' : ''} para seguir viendo.` : '', '¡Buena semana! 💙'].filter(Boolean);
  await send(`domingo:${n.ymd}`, parts.join('\n\n'), true);
}

/* ---------- 🏙️ Urbe (Jugar → Ciudad): lo que el juego dejó anotado en db.barrio.avisos ---------- */
async function barrio() {
  if (on.barrio === false) return;
  const now = Date.now();
  for (const a of db.barrio?.avisos || []) {
    if (!a || !a.at || a.at > now || now - a.at > 40 * 60e3) continue;     // ya pasó, hace menos de 40 min
    await send(`barrio:${a.k}:${a.at}`, `${a.i || '🏙️'} <b>${esc(a.t)}</b>${a.b ? `\n${esc(a.b)}` : ''}\n<i>Urbe</i>`);
  }
}

/* ---------- vuelta principal ---------- */
// GUARDIA_MIN: la corrida se queda de guardia esos minutos (GitHub larga las programadas cada varias horas,
// así que una sola corrida larga revisa vivos cada ~2 min y al terminar se relanza sola desde el workflow).
const guard = Math.max(9, +process.env.GUARDIA_MIN || 9);
const until = Date.now() + guard * 60e3;
let agHot = await agenda(), hot = await futbol() || agHot;
await recordatorios(); await domingo(); await canales(); await motor(); await clasicos(); await actualidad(); await resumenes(); await diario(); await barrio();
/* ---------- ⏱️ robot de datos al día ----------
   GitHub corre los "schedule" cuando quiere: el robot de noticias / guía de TV / agenda, pensado cada 30 min, salía 2 veces por día.
   Esta guardia está prendida casi todo el día: si el robot no corrió en los últimos 30 min, lo largo yo (workflow_dispatch sí se respeta). */
let lastRobot = 0;
async function robotDatos() {
  if (!process.env.GH_TOKEN || Date.now() - lastRobot < 10 * 60e3) return; lastRobot = Date.now();
  const h = { Authorization:'Bearer ' + process.env.GH_TOKEN, Accept:'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28' };
  const j = await getJ(`https://api.github.com/repos/${repo}/actions/workflows/noticias.yml/runs?per_page=1`, { headers:h });
  const r = j?.workflow_runs?.[0]; if (!j) return;
  if (r && (r.status !== 'completed' || Date.now() - Date.parse(r.created_at) < 30 * 60e3)) return;
  try { const x = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/noticias.yml/dispatches`, { method:'POST', headers:h, body:JSON.stringify({ ref:'main' }) }); console.log('Robot de datos: lo largo yo', x.status); } catch {}
}

let lastSlow = Date.now();
while (!process.env.NO_LOOP && (hot || guard > 9)) {
  const wait = agHot ? 20e3 : hot ? 45e3 : 120e3;
  if (Date.now() + wait >= until) break;
  await writeFile(stFile, JSON.stringify(st)); await sleep(wait);
  agHot = await agenda(); hot = await futbol() || agHot;
  if (guard > 9) {
    await recordatorios(); await canales(); await barrio();
    if (Date.now() - lastSlow > (agHot ? 10 : 4) * 60e3) { lastSlow = Date.now(); const nd = await readDb(); if (nd) { db = nd; tg = db.tg || {}; on = tg.on || {}; } await robotDatos(); await domingo(); await motor(); await clasicos(); await actualidad(); await resumenes(); await diario(); }
  }
}
await writeFile(stFile, JSON.stringify(st));
console.log(`Telegram: ${sentCount} aviso(s) enviado(s)${first ? ' (primera corrida: aprendí el estado)' : ''}`);
