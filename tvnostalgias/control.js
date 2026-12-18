/* 🎮 El control remoto en la mano, para la vista desde el sillón. Asoma al mover el cursor o tocar, y se guarda solo.
   Cuatro controles propios, sin marcas: cambian el dibujo y las teclas (control.css), las funciones son las mismas.
   Medidas en --k (el alto de una fila de teclas). El dibujo de la mano usa 40 unidades por --k. */
const CONTROLES = { tubo:'El gris de la tele de tubo', cable:'El negro del cable', cinta:'El atado con cinta', plata:'El plateado finito' };
const Control = (() => {
  const T = [   // [acción, lo que dice, qué hace, clase]
    ['on', '', 'Prender o apagar la tele', 'on'], ['mu', 'Mudo', 'Sacar o poner el sonido', 't'], ['pov', 'Salir', 'Salir del sillón', 't'],
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ['d' + n, n, 'Número ' + n, 'n']),
    ['gu', 'Grilla', 'Abrir la grilla de canales', 't gu'], ['d0', 0, 'Número 0', 'n cero'], ['in', 'Info', 'Ver qué están dando', 't'],
    ['vp', '+', 'Subir el volumen', 'b ar'], ['ap', '+', 'Año siguiente', 'b ar an'], ['cp', '+', 'Canal siguiente', 'b ar'],
    ['vm', '−', 'Bajar el volumen', 'b ab', 'Vol'], ['am', '−', 'Año anterior', 'b ab an', 'Año'], ['cm', '−', 'Canal anterior', 'b ab', 'Canal'],
    ['aj', 'Ajustes', 'Abrir los ajustes', 't c1'], ['fs', 'Pantalla', 'Pantalla completa', 't c2'], ['sg', 'Otro', 'Pasar al video siguiente', 't c3'],
    ['rc', 'Cambiar control', 'Cambiar el modelo de control', 'rc']];
  // mano derecha: palma y antebrazo atrás; puntas de los dedos y pulgar adelante
  const PIEL = `<defs><linearGradient id="mp" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#d9a27c"/><stop offset="1" stop-color="#a96f4c"/></linearGradient><linearGradient id="md" x1="0" x2="1"><stop offset="0" stop-color="#a86d4a"/><stop offset=".45" stop-color="#d39a74"/><stop offset="1" stop-color="#e0ab86"/></linearGradient><linearGradient id="mt" x1="1" x2="0" y1="1" y2="0"><stop offset="0" stop-color="#b57a55"/><stop offset=".6" stop-color="#dca37d"/><stop offset="1" stop-color="#e6b490"/></linearGradient></defs>`;
  const ATRAS = `${PIEL}<path d="M40 420C28 520 52 640 120 720L360 760C372 640 330 520 268 408 240 372 214 372 200 400Z" fill="url(#mp)"/><path d="M104 640C170 612 290 622 372 664L420 800H96Z" fill="#f3f5fa"/><path d="M104 640C170 612 290 622 372 664L378 688C296 646 176 636 102 664Z" fill="#2f62d8"/><path d="M150 690q10 60 4 110M262 682q22 60 24 118" stroke="#c9d1e2" stroke-width="5" fill="none"/>`;
  const dedo = (y, l) => `<path d="M14 ${y + 4}Q8 ${y + 19} 18 ${y + 36}L${l - 14} ${y + 37}Q${l + 3} ${y + 35} ${l + 3} ${y + 19} ${l + 2} ${y + 3} ${l - 14} ${y + 2}Z" fill="url(#md)" stroke="#8a5638" stroke-width="1.5"/><path d="M${l - 17} ${y + 9}Q${l - 1} ${y + 8} ${l - 1} ${y + 19} ${l - 1} ${y + 30} ${l - 17} ${y + 30} ${l - 22} ${y + 19} ${l - 17} ${y + 9}Z" fill="#f0cdb5" stroke="#b98360" stroke-width="1"/><path d="M34 ${y + 9}q-5 10 1 21" stroke="#9a6243" stroke-width="1.6" fill="none" opacity=".7"/>`;
  const DEDOS = `<g class="sombra"><g fill="#000" opacity=".2"><rect x="30" y="406" width="54" height="40" rx="16"/><rect x="30" y="446" width="62" height="40" rx="16"/><rect x="30" y="486" width="60" height="40" rx="16"/><rect x="30" y="526" width="50" height="40" rx="16"/></g><path d="M262 520C222 498 190 452 170 414L206 400 270 470Z" fill="#000" opacity=".3" transform="translate(-8 9)"/></g>${dedo(398, 76)}${dedo(438, 84)}${dedo(478, 82)}${dedo(518, 72)}
    <g id="pulgar"><path d="M322 610C262 578 206 520 164 444 152 420 156 402 172 394 190 386 206 396 218 412 246 452 276 470 300 486Z" fill="url(#mt)" stroke="#8a5638" stroke-width="1.5"/><path d="M165 428C158 412 162 402 174 397 188 392 198 399 206 410 208 422 196 436 180 440 172 440 168 434 165 428Z" fill="#f3d3bd" stroke="#b98360" stroke-width="1"/><path d="M214 452q14-4 20-16M228 470q14-4 20-16" stroke="#9a6243" stroke-width="1.8" fill="none" opacity=".75"/></g>`;
  const svg = (c, h) => `<svg class="${c}" viewBox="0 0 400 560" aria-hidden="true">${h}</svg>`;
  let e, bipT;
  function armar(pieza, accion) {
    e = document.createElement('div'); e.id = 'control'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Control remoto');
    e.innerHTML = svg('atras', ATRAS) + `<div id="rc"><i class="ir"></i><div class="teclas">${T.map(([a, t, l, c, r]) => `<button type="button" data-a="${a}" class="${c}" aria-label="${l}" title="${l}">${a === 'on' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9M7 6.3a8 8 0 1 0 10 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' : `<span>${t}</span>`}${r ? `<small>${r}</small>` : ''}</button>`).join('')}</div><i class="tira a"></i><i class="tira b"></i></div>` + svg('adelante', DEDOS);
    pieza.append(e);
    e.addEventListener('click', x => { const b = x.target.closest('[data-a]'); if (!b) return; if (x.detail) b.blur();   // con el mouse no se queda el foco: así las flechas siguen andando y el control se guarda solo
      e.classList.add('bip'); clearTimeout(bipT); bipT = setTimeout(() => e.classList.remove('bip'), 170); accion(b.dataset.a); });
  }
  const modelo = m => { if (e) e.dataset.rc = m; };
  const enUso = () => !!e?.matches(':hover') || !!e?.querySelector(':focus-visible');
  return { armar, modelo, enUso };
})();
