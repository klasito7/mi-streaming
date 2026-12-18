/* =========================================================
   🧠 Gustos: FUNVS aprende qué te interesa, para ordenar FUNVS AL MINUTO (el zócalo de la Pantalla TV).
   Suma puntos por: secciones que abrís, notas que tocás y lo que mirás/escuchás (cada minuto).
   Se va olvidando de a poco (5% por día), así se adapta a lo que te gusta ahora. Viaja en db.gustos.
   ========================================================= */
const Gustos = (() => {
  // bloques del zócalo (los mismos rótulos que usan las noticias)
  const BASE = { 'VÉLEZ':5, 'TU AGENDA':4, 'FÚTBOL':3, 'EN VIVO':2, 'MOTOR':2, 'BOXEO':1, 'DEPORTES':1, 'PORTADA':1, 'PAÍS':1, 'ECONOMÍA':1, 'MUNDO':1, 'ESPECTÁCULOS':1, 'TECNO':1, 'CIENCIA':1, 'SALUD':.5, 'NOTICIAS':.5, 'EX VÉLEZ':1, 'ÚLTIMO PAÍS':3, 'EFEMÉRIDES':3, 'EFEMÉRIDES FÚTBOL':3 };
  const SEC = { fulbito:['FÚTBOL'], velez:['VÉLEZ'], agenda:['TU AGENDA', 'FÚTBOL'], prode:['FÚTBOL'], motor:['MOTOR'], boxeo:['BOXEO'], noticias:['PORTADA'], mg:['PAÍS'],
    gta6:['TECNO'], musica:['ESPECTÁCULOS'], banda:['ESPECTÁCULOS'], series:['ESPECTÁCULOS'], peliculas:['ESPECTÁCULOS'], novelas:['ESPECTÁCULOS'], canales:['EN VIVO'], rap:['ESPECTÁCULOS'] };
  const G = () => { db.gustos = db.gustos || { w:{}, day:'' }; db.gustos.w = db.gustos.w || {}; return db.gustos; };
  let dirty = 0;
  function decay() {
    const g = G(), hoy = new Date().toLocaleDateString('en-CA');
    if (g.day === hoy) return;
    const dias = g.day ? Math.min(60, Math.round((Date.parse(hoy) - Date.parse(g.day)) / 864e5)) : 0;
    if (dias > 0) for (const k of Object.keys(g.w)) { g.w[k] = +(g.w[k] * Math.pow(.95, dias)).toFixed(2); if (g.w[k] < .05) delete g.w[k]; }
    g.day = hoy; dirty++;
  }
  function add(labels, pts) {
    decay(); const g = G();
    for (const l of [].concat(labels)) if (l) g.w[l] = Math.min(200, +((g.w[l] || 0) + pts).toFixed(2));
    if (++dirty >= 10) flush();
  }
  function flush() { if (dirty) { dirty = 0; save(); } }
  // de un canal (nombre + categorías) a un bloque
  function labelsOf(text) {
    const t = norm(text || ''), out = [];
    if (/velez|fortin|liniers/.test(t)) out.push('VÉLEZ');
    if (/futbol|fulbo|gol|espn|tyc|tnt sports|liga|copa/.test(t)) out.push('FÚTBOL');
    if (/f1|formula|motogp|turismo|tc\b|carrera|motor|rally|nascar/.test(t)) out.push('MOTOR');
    if (/box|ufc|mma/.test(t)) out.push('BOXEO');
    if (/noticia|politic|actualidad|c5n|tn\b|infobae|a24|lnmas|cronica|canal 26/.test(t)) out.push('PAÍS');
    if (/econom|dolar|finanz/.test(t)) out.push('ECONOMÍA');
    if (/gam|gta|juego|tecno|stream/.test(t)) out.push('TECNO');
    if (/music|radio|rap|freestyle|cumbia|rock|trap|humor|olga|luzu|vorterix|blender|gelatina|bondi|carajo|neura/.test(t)) out.push('ESPECTÁCULOS');
    return out;
  }
  // cada minuto: lo que está sonando
  function sample() {
    const id = AudioMgr.active, s = id && AudioMgr.sink(id); if (!s) return;
    if (id === 'radio' || id === 'music') { add('ESPECTÁCULOS', .3); return; }
    const c = id.startsWith?.('slot') ? Player.slots[+id.slice(4)]?.c : null; if (!c) return;
    const cats = c.cat || '';
    const ls = labelsOf(c.name + ' ' + cats + ' ' + (Canales.status[c.uid]?.title || ''));
    add(ls.length ? ls : ['EN VIVO'], .5);
  }
  // pesos para hoy: base + lo aprendido (normalizado) + contexto (juega Vélez, hay carrera, tenés partidos marcados)
  function weights(ctx = {}) {
    decay();
    const w = G().w, max = Math.max(1, ...Object.values(w)), out = {};
    const mios = Object.fromEntries((typeof AlMinuto !== 'undefined' ? AlMinuto.temas() : []).map(t => [t.name.toUpperCase(), 3]));   // ⭐ los temas que elegiste vos arrancan pesados
    for (const k of new Set([...Object.keys(BASE), ...Object.keys(w), ...Object.keys(mios)])) out[k] = (BASE[k] || mios[k] || .5) + 6 * (w[k] || 0) / max;
    if (ctx.velezHoy) out['VÉLEZ'] *= 2;
    if (ctx.motorHoy) out['MOTOR'] *= 1.6;
    if (ctx.agendaHoy) out['TU AGENDA'] *= 1.5;
    return out;
  }
  // arma la tira: cuántos de cada bloque según su peso, intercalados (el más pesado aparece más seguido)
  function mezclar(pools, ctx, N = 24) {
    const W = weights(ctx), keys = Object.keys(pools).filter(k => pools[k].length);
    if (!keys.length) return [];
    // reparto proporcional (D'Hondt): de a uno, al bloque con más peso por lo que ya tiene; ninguno pasa del 35% si hay otros
    const n = Object.fromEntries(keys.map(k => [k, 0])), tope = keys.length > 1 ? Math.ceil(N * .35) : N;
    for (let t = 0; t < N; t++) {
      const k = keys.filter(k => n[k] < pools[k].length && n[k] < tope).sort((a, b) => (W[b] || .5) / (n[b] + 1) - (W[a] || .5) / (n[a] + 1))[0];
      if (!k) break; n[k]++;
    }
    const slots = [];
    for (const k of keys) for (let i = 0; i < n[k]; i++) slots.push({ k, pos:(i + .5) / n[k] - (W[k] || .5) / 1000, it:pools[k][i] });
    slots.sort((a, b) => a.pos - b.pos);
    for (let i = 1; i < slots.length; i++) if (slots[i].k === slots[i - 1].k) { const j = slots.findIndex((x, m) => m > i && x.k !== slots[i].k && x.k !== slots[i - 1].k); if (j > 0) [slots[i], slots[j]] = [slots[j], slots[i]]; }   // no dos seguidos del mismo
    return slots.map(x => x.it);
  }
  const top = (n = 5) => Object.entries(weights()).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  function init() {
    // secciones que abrís
    let last = '';
    setInterval(() => { const s = Nav.current; if (s && s !== last) { last = s; if (SEC[s]) add(SEC[s], 1); } }, 5e3);
    // notas que tocás (los rótulos los pone Noticias en data-cat)
    document.addEventListener('click', e => { const a = e.target.closest('.nitem[data-cat]'); if (a) { add(a.dataset.cat, 2); flush(); } }, true);
    setInterval(sample, 60e3);
    setInterval(flush, 10 * 60e3);
    addEventListener('pagehide', flush);
  }
  return { init, mezclar, weights, top, add, labelsOf };
})();
