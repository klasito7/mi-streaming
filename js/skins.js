/* =========================================================
   🎨 Skins de FUNVS: cambian toda la pinta (colores, encabezado, botones).
   Se compran en 🛒 Market (Colección) con vaccoins y quedan para siempre.
   Lo que tenés puesto se sincroniza (db.skin) y se aplica en todos los aparatos;
   en el Fire Stick va la versión liviana (sin brillos).
   ========================================================= */
const Skins = (() => {
  // 🌴 especial por el estreno de GTA VI (19/11/2026): se puede conseguir hasta el 19/12
  const SKINS = {
    neon:{ nm:'Noches de Neón', ic:'🌴', tag:'Especial GTA VI', cost:400, from:'2026-11-19T00:00:00-03:00', until:'2026-12-19T23:59:59-03:00',
      d:'Atardecer de Florida en toda la app: cielo rosa y naranja, palmeras, neón rosa y celeste, botones con brillo de cartel de motel. Edición limitada por el estreno.',
      sw:['#ff4fa3', '#ff9a3c', '#22e6d6', '#5b2a86', '#140a1f'] },
    // 🌃 tema gratis: noche cerrada, grafiti de luz azul y rosa (aire cyberpunk)
    luz:{ nm:'Luz de Neón', ic:'🌃', tag:'Tema', cost:0, free:true, from:'2026-01-01T00:00:00-03:00', until:'2099-12-31T23:59:59-03:00',
      d:'Fondo negro de noche cerrada y trazos de neón azul y rosa, como grafitis de luz sobre una pared de ladrillo. Brillos suaves, aire cyberpunk.',
      sw:['#000000', '#0b0716', '#2ec5ff', '#ff3fd8', '#b45cff'] },
    // 🗿 tema gratis: homenaje a los XP tuneados de 2008 (botón Inicio y arranque en js/coloso.js)
    coloso:{ nm:'Coloso', ic:'🗿', tag:'Tema', cost:0, free:true, from:'2026-01-01T00:00:00-03:00', until:'2099-12-31T23:59:59-03:00',
      d:'Homenaje a los XP tuneados de los cíber: vidrio negro y azul, barra de tareas con botón Inicio, pantalla de arranque y un coloso con la antorcha prendida de fondo.',
      sw:['#04101f', '#24446f', '#2f86e6', '#8ccbff', '#ffffff'] },
    // 🌊 tema gratis: homenaje a las consolas de 2006 (menú en cruz, onda y arranque en js/onda.js)
    onda:{ nm:'Onda', ic:'🌊', tag:'Tema', cost:0, free:true, from:'2026-01-01T00:00:00-03:00', until:'2099-12-31T23:59:59-03:00',
      d:'Homenaje a las consolas de 2006: menú en cruz para manejar todo con flechas, control o dedo, onda de luz que se mueve de fondo, avisos como logros, sonidos y arranque propios. El color de la onda se elige.',
      sw:['#020a24', '#0a3fae', '#3f86f0', '#c3cede', '#ffffff'] },
    // 📺 tema gratis: FUNVS arranca en el living de tVnostalgiaS y los objetos abren las secciones (js/casa.js y tvnostalgias/objetos.js)
    casa:{ nm:'tVnostalgiaS', ic:'📺', tag:'Tema', cost:0, free:true, from:'2026-01-01T00:00:00-03:00', until:'2099-12-31T23:59:59-03:00',
      d:'FUNVS arranca en el living de la abuela, frente a la tele de tubo. La pelota abre Deportes, los auriculares Escuchar, el cuadro de Vaca Mi día. El resto se viste de madera.',
      sw:['#1c110a', '#4b2d1a', '#8a5530', '#cf7647', '#f2e6cf'] },
  };
  const now = () => Date.now();
  const onSale = k => { const s = SKINS[k]; return s && now() >= Date.parse(s.from) && now() <= Date.parse(s.until); };
  const daysLeft = k => Math.max(0, Math.ceil((Date.parse(SKINS[k].until) - now()) / 864e5));
  const owns = k => { if (SKINS[k]?.free) return true; try { return typeof Figus !== 'undefined' && Figus.owns(k); } catch { return false; } };
  const cur = () => (db.skin && SKINS[db.skin] && owns(db.skin)) ? db.skin : '';
  function apply() {
    const h = document.documentElement, k = cur();
    Object.keys(SKINS).forEach(x => h.classList.toggle('skin-' + x, x === k));
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = k === 'neon' ? '#2b0f3f' : k === 'luz' ? '#000000' : k === 'coloso' ? '#24446f' : k === 'onda' ? '#000000' : k === 'casa' ? '#24130a' : '#171920';
    if (typeof Coloso !== 'undefined') Coloso.pintar();
    if (typeof Onda !== 'undefined') Onda.pintar();
    if (typeof Casa !== 'undefined') Casa.pintar();
  }
  function wear(k) { const antes = cur(); db.skin = k; save(); apply(); if (k === 'coloso' && antes !== k) Coloso.arranque(); if (k === 'onda' && antes !== k) Onda.arranque(); if (k === 'casa') Casa.abrir(); }

  // la vidriera del Market
  function marketHtml() {
    const coins = (() => { try { return Figus.coins; } catch { return 0; } })();
    const cards = Object.entries(SKINS).map(([k, s]) => {
      const own = owns(k), on = cur() === k, sale = onSale(k), dl = daysLeft(k), falta = Math.max(0, s.cost - coins);
      return `<div class="mkcard ${own ? 'own' : ''}">
        <div class="mkprev skinprev-${k}"><div class="mkph"><b>FUNVS</b><i></i><i></i><i></i></div><div class="mkpb"><span></span><span></span><span></span></div><div class="mkpalms"></div></div>
        <div class="mkinfo"><small class="mktag">${s.ic} ${esc(s.tag)}${sale && !own ? ` · ⏳ ${dl === 1 ? 'último día' : 'quedan ' + dl + ' días'}` : ''}</small>
          <h3>${esc(s.nm)}</h3><p>${esc(s.d)}</p>
          <div class="mksw">${s.sw.map(c => `<i style="background:${c}"></i>`).join('')}</div>
          <div class="btns">${own ? (on ? '<button data-skoff>✓ Puesto · sacar</button>' : `<button class="pri" data-skon="${k}">🎨 Ponérmelo</button>`)
            : sale ? `<button class="pri" data-skbuy="${k}" ${falta ? 'disabled' : ''}>🪙 ${s.cost} vaccoins</button>${falta ? `<small class="mut">Te faltan ${falta}</small>` : ''}`
            : '<button disabled>Ya no está a la venta</button>'}</div></div></div>`;
    }).join('');
    return `<div class="mkhead"><div><h2>🛒 Market de FUNVS</h2><p class="mut">Cosas para tu FUNVS que se pagan con vaccoins. Lo que comprás queda para siempre, en todos tus aparatos.</p></div>
        <div class="mkcoins">🪙 <b>${coins}</b><small>vaccoins</small></div></div>
      <div class="mkgrid">${cards}</div>
      <div class="box mkhow"><b>¿Cómo junto vaccoins rápido?</b><ul>
        <li>🎁 Regalo del día al abrir FUNVS (sube con la racha, hasta +55).</li><li>⏱️ 1 por cada 5 minutos usando o escuchando FUNVS (hasta 60 por día).</li>
        <li>🔮 Prode de Fulbito: 15 por acertar, 40 por resultado exacto.</li><li>♻️ Vender figus repetidas en 🔁 Repes.</li></ul>
        <p class="mut">Usándolo todos los días se junta el skin en 3 a 5 días.</p></div>`;
  }
  function bindMarket(v, re) {
    v.querySelectorAll('[data-skbuy]').forEach(b => b.onclick = () => {
      const k = b.dataset.skbuy, s = SKINS[k]; if (!onSale(k)) return;
      if (!confirm(`¿Comprar el skin «${s.nm}» por ${s.cost} vaccoins?`)) return;
      if (!Figus.buySkin(k, s.cost, s.nm)) return toast('<b>No te alcanzan los vaccoins</b>', { cls:'info' });
      wear(k); toast(`<b>${s.ic} ¡Es tuyo! «${s.nm}»</b><small>Ya lo tenés puesto. Lo podés sacar o volver a poner cuando quieras.</small>`, { ms:6000 }); re();
    });
    v.querySelectorAll('[data-skon]').forEach(b => b.onclick = () => { wear(b.dataset.skon); re(); });
    v.querySelector('[data-skoff]')?.addEventListener('click', () => { wear(''); re(); });
  }
  // para Ajustes → Pantalla
  const owned = () => Object.keys(SKINS).filter(owns).map(k => [k, SKINS[k].ic + ' ' + SKINS[k].nm]);
  function init() { apply(); onChange(apply); setTimeout(apply, 1500); }
  return { init, apply, wear, cur, owned, marketHtml, bindMarket, SKINS, onSale };
})();
