/* =========================================================
   🌎 Último país en pie (lastcountry.pages.dev): qué país queda afuera en cada ronda del juego.
   Sale en FUNVS al minuto (bloque ÚLTIMO PAÍS), en 📺 FUNVS Noticias y con un cartel cuando cae uno nuevo.
   Los datos los junta el robot (scripts/fetch-pais.mjs → ultimopais.json).
   ========================================================= */
const UltimoPais = (() => {
  let d = null;
  const WIN = /Windows/.test(navigator.userAgent);   // Windows no dibuja banderas (muestra las letras)
  const TAGS = { ENG:'gbeng', SCT:'gbsct', WLS:'gbwls' };
  const flag = f => WIN || !f ? '' : TAGS[f] ? '\u{1F3F4}' + [...TAGS[f]].map(c => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join('') + '\u{E007F} ' : /^[A-Z]{2}$/.test(f) ? String.fromCodePoint(...[...f].map(c => 127397 + c.charCodeAt(0))) + ' ' : '';
  const nm = x => flag(x.f) + esc(x.n), num = n => Number(n).toLocaleString('es-AR');
  const dia = t => { const a = new Date(t).toDateString(); return a === new Date().toDateString() ? 'hoy' : a === new Date(Date.now() - 864e5).toDateString() ? 'ayer' : new Date(t).toLocaleDateString('es-AR', { day:'numeric', month:'numeric' }); };
  const hora = t => new Date(t).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
  const fresco = () => !!d && (d.winner || Date.now() - Date.parse(d.at) < 36 * 3600e3);   // si el juego o el robot se caen, no repito algo viejo
  const prox = () => d.ends && d.ends > Date.now() ? hora(d.ends) : '';

  // frases para la tira: el último, los anteriores del día y cuántos quedan
  function ticker() {
    if (!fresco() || !d.hist?.length) return [];
    if (d.winner) return [`Terminó el juego: ganó <b>${nm(d.winner)}</b>`];
    const [u, ...r] = d.hist, hoy = r.filter(x => x.at && Date.now() - x.at < 24 * 3600e3);
    return [`Quedó afuera <b>${nm(u)}</b>${u.at ? ` ${dia(u.at)} a las ${hora(u.at)}` : ''}${u.votes ? ` con ${num(u.votes)} votos` : ''} · quedan ${d.left}${prox() ? ` · el próximo, a las ${prox()}` : ''}`,
      ...(hoy.length ? [`Antes quedó afuera ${hoy.map(x => `<b>${nm(x)}</b> (${dia(x.at)} ${hora(x.at)})`).join(', ')}`] : [])];
  }
  // pantalla para 📺 FUNVS Noticias
  function board(row) {
    if (!fresco() || !d.hist?.length) return null;
    return { t:'ÚLTIMO PAÍS EN PIE', lbl:'Último país', sub:d.winner ? `GANÓ ${d.winner.n.toUpperCase()}` : `QUEDAN ${d.left}`,
      html:d.hist.slice(0, 7).map((x, i) => row(x.at ? `<small>${dia(x.at).toUpperCase()}</small> ${hora(x.at)}` : `<small>RONDA</small> ${x.day}`, i ? 'AFUERA' : 'ÚLTIMO', `<b>${nm(x)}</b>`, x.votes ? num(x.votes) + ' votos en contra' : '')).join('') };
  }
  async function load() {
    try { const r = await fetch(REPO.data + 'ultimopais.json?t=' + Math.floor(Date.now() / 300e3)); if (!r.ok) return; d = await r.json(); } catch { return; }
    const u = d.hist?.[0]; if (!u) return;
    const k = d.winner ? 'W' + d.winner.id : u.day + u.id; if (S.get('paisVisto', '') === k) return;
    S.set('paisVisto', k);
    if (!d.winner && !(u.at && Date.now() - u.at < 3 * 3600e3)) return;   // cartel solo si acaba de caer
    if (!AlMinuto.on('ÚLTIMO PAÍS')) return;
    const html = d.winner ? `<b>Ganó ${nm(d.winner)}</b><small>Es el último país en pie</small>` : `<b>Quedó afuera ${nm(u)}</b><small>${u.votes ? num(u.votes) + ' votos · ' : ''}quedan ${d.left} países</small>`;
    Grafismo.notify(html, { kind:'pais', lbl:'🌎 ÚLTIMO PAÍS', cls:'info', ms:12000 });
  }
  function init() { setTimeout(load, 9000); setInterval(load, 10 * 60e3); }
  return { init, load, ticker, board };
})();
