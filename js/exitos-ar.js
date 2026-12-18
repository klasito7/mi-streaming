/* =========================================================
   🇦🇷 Éxitos argentinos 2003–2013 (en Música): suenan por año de lanzamiento, del 2003 al 2013.
   El año es el de salida del tema (o del disco donde salió). Cada tema se busca en YouTube con tu clave recién cuando le toca
   (100 de cuota, una sola vez): el resultado queda guardado y sincronizado en db.music.exitosAr.
   Para sumar un tema: 'Artista|Tema' en su año.
   ========================================================= */
const ExitosAr = (() => {
  const DATA = {
    2003:['Babasónicos|Irresponsables', 'Babasónicos|Putita', 'Attaque 77|Arrancacorazones', 'Los Piojos|Como Alí', 'Intoxicados|Una vela', 'Callejeros|Una nueva noche fría', 'La Renga|La razón que te demora', 'Pappo|Juntos a la par', 'Los Auténticos Decadentes|Un osito de peluche de Taiwán', 'Las Pelotas|Será', 'Charly García|Asesíname', 'Iván Noble|Avanti morocha', 'Los Pibes Chorros|Qué calor', 'Axel|Amo', 'Erreway|Para cosas buenas'],
    2004:['Miranda!|Don', 'Miranda!|Yo te diré', 'Callejeros|Prohibido', 'Callejeros|Rocanroles sin destino', 'Bersuit Vergarabat|La argentinidad al palo', 'Bersuit Vergarabat|La soledad', 'Catupecu Machu|Magia veneno', 'La Mancha de Rolando|Arde la ciudad', 'Vicentico|Los caminos de la vida', 'Árbol|Pequeños sueños', 'Airbag|Solo aquí', 'Los Tipitos|Campanas en la noche', 'Los Cafres|Tus ojos', 'Andrés Calamaro|Estadio Azteca', 'Jóvenes Pordioseros|Descontrolado', 'Turf|Yo no me quiero casar, ¿y usted?', 'Floricienta|Mi vestido azul', 'Luciano Pereyra|Perdóname'],
    2005:['Intoxicados|Nunca quise', 'Intoxicados|Fuego', 'Babasónicos|Carismático', 'Babasónicos|Yegua', 'Coti|Nada fue un error', 'Coti|Otra vez', 'Guasones|Reyes de la noche', 'Axel|¿Qué estás buscando?', 'Axel|Tu amor por siempre', 'Bersuit Vergarabat|Sencillamente', 'Néstor en Bloque|Una calle me separa', 'León Gieco|El ángel de la bicicleta', 'Floricienta|Flores amarillas'],
    2006:['Gustavo Cerati|Crimen', 'Gustavo Cerati|Adiós', 'Gustavo Cerati|Lago en el cielo', 'Gustavo Cerati|La excepción', 'Estelares|Aire', 'Estelares|Ella dijo', 'Estelares|Un día perfecto', 'Callejeros|Creo', 'Airbag|Amor de verano', 'Nonpalidece|La flor', 'Diego Torres|Andando', 'Luciano Pereyra|Porque aún te amo'],
    2007:['Los Piojos|Pacífico', 'Los Piojos|Bicho de ciudad', 'Miranda!|Perfecta', 'Miranda!|Prisionero', 'Miranda!|Hola', 'Andrés Calamaro|5 minutos más', 'Andrés Calamaro|Carnaval de Brasil', 'Andrés Calamaro|Mi gin tonic', 'Catupecu Machu|Viaje del miedo', 'Los Cafres|Bastará', 'Emmanuel Horvilleur|Radios', 'Massacre|La octava maravilla', 'Abel Pintos|La llave', 'Teen Angels|Voy por más'],
    2008:['Babasónicos|Pijamas', 'Babasónicos|Microdancing', 'Babasónicos|El ídolo', 'Dread Mar I|Tú sin mí', 'Axel|Celebra la vida', 'Axel|Verte reír', 'Intoxicados|Pila pila', 'Intoxicados|Casi sin pensar', 'Los Fabulosos Cadillacs|La luz del ritmo', 'Banda de Turistas|Todo mío el otoño'],
    2009:['Gustavo Cerati|Déjà vu', 'Gustavo Cerati|Rapto', 'Gustavo Cerati|Cactus', 'Las Pelotas|Personalmente', 'Charly García|Deberías saber por qué', 'Miranda!|Mentía', 'Estelares|Cristal', 'Fidel Nadal|International Love', 'Catupecu Machu|Confusión', 'Tan Biónica|Lunita de Tucumán'],
    2010:['Tan Biónica|Ella', 'Ciro y los Persas|Antes y después', 'Ciro y los Persas|Banda de garage', 'Abel Pintos|Sin principio ni final', 'Divididos|Hombre en U', 'Vicentico|Sólo un momento', 'Diego Torres|Guapa', 'Karina|Con la misma moneda', 'Andrés Calamaro|Los divinos', 'La Renga|Canibalismo galáctico'],
    2011:['Tan Biónica|Beautiful', 'Tan Biónica|Loca', 'Tan Biónica|Obsesionario en La Mayor', 'Axel|Te voy a amar', 'Miranda!|Ya lo sabía', 'Babasónicos|Deshoras', 'Airbag|Cae el sol', 'Wachiturros|Tirate un paso', 'Massacre|Tengo captura'],
    2012:['Tan Biónica|Ciudad mágica', 'Tan Biónica|La comunidad', 'Illya Kuryaki and the Valderramas|Ula Ula', 'Illya Kuryaki and the Valderramas|Helicópteros', 'Ciro y los Persas|Astros', 'Vicentico|Creo que me enamoré', 'Eruca Sativa|Fuera o más allá', 'Agapornis|Dónde están corazón', 'Martina Stoessel|En mi mundo'],
    2013:['Tan Biónica|La melodía de Dios', 'Tan Biónica|Música', 'Airbag|Por mil noches', 'Airbag|Libertad', 'Abel Pintos|Aquí te espero', 'Abel Pintos|Tanto amor', 'Lali|A bailar', 'Babasónicos|La lanza', 'Indios|Ya pasó', 'Agapornis|Hasta el final', 'Agapornis|Tan sólo tú']
  };
  const YEARS = Object.keys(DATA).map(Number);
  const L = YEARS.flatMap(y => DATA[y].map(x => { const [a, t] = x.split('|'); return { y, a, t, k:norm(a + ' ' + t).replace(/[^a-z0-9]+/g, '-') }; }));
  const ALIAS = { 'Los Pibes Chorros':['pibes chorros'], 'Illya Kuryaki and the Valderramas':['illya kuryaki'], Floricienta:['flor bertotti', 'florencia bertotti'], 'Teen Angels':['teenangels', 'casi angeles'], 'Martina Stoessel':['violetta', 'tini'], 'Bersuit Vergarabat':['bersuit'], 'Ciro y los Persas':['ciro'], 'Los Auténticos Decadentes':['autenticos decadentes'], 'La Mancha de Rolando':['mancha de rolando'], Lali:['lali esposito'] };
  const plain = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const dec = x => { const t = document.createElement('textarea'); t.innerHTML = x || ''; return t.value; };
  const MALO = /karaoke|\bcover\b|tutorial|instrumental|\bpista\b|reaccion|nightcore|\b8d\b|remix|como tocar|acordes|enganchad|full album|album completo|disco completo/;
  const VIVO = /\bvivo\b|\blive\b|acustic|unplugged|session|estadio|teatro|luna park|obras|gran rex|\bfeat\b.*vivo/;
  const mem = () => (db.music.exitosAr = db.music.exitosAr || {});
  const busy = {};
  let year = S.get('exArYear', 2003), at = S.get('exArAt', null);

  // ordena los resultados: el artista, su versión de estudio y el canal oficial primero
  function pick(items, s) {
    const A = [s.a, ...(ALIAS[s.a] || [])].map(plain), T = plain(s.t);
    return items.map((r, i) => { const t = plain(dec(r.snippet.title)), ch = plain(dec(r.snippet.channelTitle)), chJ = ch.replace(/ /g, '');
      const own = A.some(a => chJ.includes(a.replace(/ /g, ''))), ok = (' ' + t + ' ').includes(' ' + T + ' ') && (own || A.some(a => (' ' + t + ' ').includes(' ' + a + ' ')));
      return { id:r.id?.videoId, ok:ok && !MALO.test(t), p:(own ? 6 : 0) + (/ topic$|vevo$/.test(ch) ? 1 : 0) - (VIVO.test(t) ? 8 : 0) - i * .3 }; })
      .filter(x => x.id && x.ok).sort((a, b) => b.p - a.p).slice(0, 4).map(x => x.id);
  }
  function ids(i) {
    const s = L[i]; if (mem()[s.k]) return Promise.resolve(mem()[s.k]);
    return busy[s.k] = busy[s.k] || (async () => {
      try {
        const j = await Canales.yt('search', { part:'snippet', type:'video', videoEmbeddable:'true', regionCode:'AR', maxResults:20, q:`${s.a} ${s.t}` });
        const r = pick(j.items || [], s); mem()[s.k] = r; save(); return r;
      } finally { delete busy[s.k]; }
    })();
  }
  const paint = () => { if (Nav.current !== 'musica') return; const b = document.querySelector('#v-musica .exar'); if (!b) return; b.outerHTML = html(); bind($('v-musica')); };
  function play(i) {
    if (!db.key) return toast('<b>Hace falta tu clave de YouTube</b><small>Ajustes → Contenido → YouTube y cuota.</small>', { cls:'info', ms:5000 });
    Musica.play({ id:'exitos-ar', kind:'exitos', ref:'', name:'Éxitos argentinos 2003–2013', by:'', q:{ n:L.length, at:i, ids,
      pre:k => { if (k < L.length && !Musica.shuffle) ids(k).catch(() => {}); },
      bad:(k, id) => { const m = mem(); m[L[k].k] = (m[L[k].k] || []).filter(x => x !== id); save(); },
      tag() { return String(L[this.at].y); },
      onAt:k => { const antes = at == null ? null : L[at].y; at = k; year = L[k].y; S.set('exArAt', k); S.set('exArYear', year); if (antes !== year) toast(`<b>🇦🇷 ${year}</b><small>Éxitos argentinos</small>`, { ms:2500 }); paint(); } } });
  }
  const sonando = () => Musica.current?.id === 'exitos-ar';
  function html() {
    const on = sonando(), seg = !on && at > 0 ? L[at] : null;
    return `<div class="box exar"><div class="exhead"><div><span class="extag">🇦🇷 Éxitos argentinos</span><b>2003 → 2013</b><small>${L.length} temas por año de lanzamiento${on ? ` · sonando: ${L[at].y}` : ''}</small></div>
      <div class="btns"><button class="pri" data-exi="${L.findIndex(s => s.y === year)}">▶ Desde ${year}</button>${seg ? `<button data-exi="${at}">⏯ Seguir: ${esc(seg.t)} (${seg.y})</button>` : ''}</div></div>
      <div class="chips exys">${YEARS.map(y => `<button class="chip ${y === year ? 'on' : ''}" data-exy="${y}">${y}</button>`).join('')}</div>
      <div class="exl">${L.map((s, i) => [s, i]).filter(([s]) => s.y === year).map(([s, i]) => `<button class="${on && i === at ? 'on' : ''}" data-exi="${i}"><b>${on && i === at ? '🎵 ' : ''}${esc(s.t)}</b><small>${esc(s.a)}</small></button>`).join('')}</div>
      <p class="mut exn">Al terminar un año sigue con el próximo. La primera vez que suena cada tema gasta 100 de tu cuota de YouTube; después queda guardado.</p></div>`;
  }
  function bind(v) {
    v.querySelectorAll('[data-exy]').forEach(b => b.onclick = () => { year = +b.dataset.exy; S.set('exArYear', year); paint(); });
    v.querySelectorAll('[data-exi]').forEach(b => b.onclick = () => play(+b.dataset.exi));
  }
  return { html, bind, play, pick, L };
})();
