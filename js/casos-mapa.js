/* 🗺️ Mapa de los casos (True Crime → Mapa). Lugares: [lat, lng, qué lugar es, dirección pública (solo si es un lugar público), 1 = se puede afinar con el buscador de direcciones]
   Casas particulares: SIEMPRE por barrio o ciudad, nunca la dirección. Las coordenadas son aproximadas. */
const CASOS_LUGAR = {
  robledo:[-34.508, -58.491, 'Zona norte del Gran Buenos Aires'], murano:[-34.613, -58.381, 'Monserrat'], puccio:[-34.471, -58.512, 'San Isidro'],
  giubileo:[-34.432, -59.128, 'Colonia Montes de Oca, Torres'], muniz:[-37.972, -57.562, 'Barrio La Florida, Mar del Plata'],
  soledad:[-28.469, -65.779, 'San Fernando del Valle de Catamarca'], bulacio:[-34.545, -58.449, 'Estadio Obras, donde lo detuvieron', 'Avenida del Libertador 7395, Buenos Aires', 1],
  barreda:[-34.915, -57.955, 'Centro de La Plata'], bru:[-34.925, -57.938, 'Comisaría novena, 5 y 59', 'Calle 5 y 59, La Plata', 1], flores:[-34.638, -58.455, 'Flores'],
  carrasco:[-38.899, -70.065, 'Cuartel de Zapala'], amia:[-34.6017, -58.3992, 'Pasteur 633', 'Pasteur 633, Buenos Aires', 1], cabezas:[-37.11, -56.90, 'Zona de Pinamar y General Madariaga'],
  ramallo:[-33.503, -60.064, 'Banco Nación, Villa Ramallo'], cromanon:[-34.6094, -58.4108, 'Bartolomé Mitre 3060, donde funcionaba el boliche', 'Bartolomé Mitre 3060, Buenos Aires', 1],
  solange:[-34.532, -58.492, 'Florida'], taddei:[-34.653, -58.502, 'Mataderos'], cash:[-24.67, -65.05, 'General Güemes'],
  once:[-34.6087, -58.4076, 'Estación Once', 'Estación Once, Buenos Aires', 1], lanatta:[-36.03, -60.02, 'General Alvear, la ciudad de la cárcel'],
  fraticelli:[-34.268, -62.713, 'Rufino'], veron:[-26.824, -65.222, 'San Miguel de Tucumán'],
  kosteki:[-34.668, -58.370, 'Estación de Avellaneda, hoy Darío Santillán y Maximiliano Kosteki', 'Estación Darío Santillán y Maximiliano Kosteki, Avellaneda', 1],
  belsunce:[-34.459, -58.914, 'Pilar'], blumberg:[-34.489, -58.505, 'Martínez, donde lo secuestraron'],
  patagones:[-40.798, -62.981, 'Escuela Islas Malvinas', 'Escuela Islas Malvinas, Carmen de Patagones', 1],
  bancorio:[-34.476, -58.500, 'Avenida del Libertador y Perú', 'Avenida del Libertador 14998, Acassuso, Buenos Aires', 1],
  lebbos:[-26.62, -65.35, 'Zona de la ruta 341, donde la encontraron'], lopez:[-34.963, -57.972, 'Los Hornos'], dalmasso:[-33.130, -64.349, 'Río Cuarto'],
  rodriguez:[-34.608, -58.952, 'General Rodríguez'], sofia:[-54.25, -67.80, 'Zona del camping, a unos 59 km al sur de Río Grande'],
  arruga:[-34.655, -58.529, 'Avenida General Paz y Emilio Castro, donde lo atropelló un auto', 'Avenida General Paz y Emilio Castro, Buenos Aires'],
  pomar:[-34.302, -60.18, 'Ruta 31, entre Gahan y Salto'], ferreyra:[-34.656, -58.382, 'Pedro de Luján y Perdriel, Barracas', 'Pedro de Luján y Perdriel, Barracas, Buenos Aires'],
  candela:[-34.588, -58.639, 'Hurlingham'], laplata:[-34.917, -57.975, 'Barrio La Loma'], angeles:[-34.579, -58.431, 'Palermo'], lola:[-34.335, -53.794, 'Barra de Valizas, Uruguay'],
  nisman:[-34.611, -58.362, 'Puerto Madero'], chiara:[-34.268, -62.713, 'Rufino'], luciap:[-38.005, -57.543, 'Mar del Plata'], micaela:[-33.141, -59.309, 'Gualeguay'],
  maldonado:[-42.20, -71.17, 'Departamento Cushamen, cerca de la ruta 40'], nahir:[-33.009, -58.517, 'Gualeguaychú'], sheila:[-34.543, -58.712, 'San Miguel'], arshak:[-34.619, -58.441, 'Caballito'],
  monte:[-35.439, -58.807, 'San Miguel del Monte'], baez:[-37.256, -56.968, 'Boliche Le Brique, avenida 3 y paseo 102', 'Avenida 3 y Paseo 102, Villa Gesell, Buenos Aires'],
  facundo:[-38.76, -62.46, 'Cangrejal entre General Cerri y Villarino Viejo'], maradona:[-34.426, -58.580, 'Tigre'], ursula:[-34.195, -60.735, 'Rojas'], tehuel:[-34.983, -58.382, 'Alejandro Korn'],
  guadalupe:[-33.302, -66.337, 'San Luis capital'], lucasg:[-34.650, -58.388, 'Avenida Iriarte, entre Vélez Sarsfield y Luzuriaga', 'Avenida Iriarte y Luzuriaga, Barracas, Buenos Aires'],
  lucio:[-36.617, -64.283, 'Santa Rosa'], nancy:[-34.718, -58.460, 'Ingeniero Budge'], agustinaf:[-38.934, -67.990, 'Cipolletti'], delrio:[-34.527, -58.476, 'Vicente López'],
  cfk:[-34.589, -58.397, 'Recoleta'], blaquier:[-34.459, -58.914, 'Panamericana, zona de Pilar'], escalante:[-34.796, -58.276, 'Florencio Varela'], cecilia:[-27.451, -58.987, 'Resistencia'],
  morena:[-34.707, -58.392, 'Lanús'], barracas:[-34.645, -58.382, 'Barracas'], loan:[-28.841, -58.828, 'Zona de 9 de Julio'], paloma:[-34.824, -58.228, 'Bosques, Florencio Varela'],
  lian:[-32.584, -63.027, 'Zona rural de Ballesteros Sud'], kim:[-34.921, -57.955, 'La Plata'], levy:[-34.589, -58.397, 'Recoleta'], coghlan:[-34.560, -58.474, 'Coghlan'],
  villacrespo:[-34.599, -58.441, 'Villa Crespo'], lator:[-34.796, -58.276, 'Florencio Varela'], tresarroyos:[-38.377, -60.275, 'Tres Arroyos'], ruffo:[-34.761, -58.401, 'Lomas de Zamora'],
  triple:[-34.796, -58.276, 'Florencio Varela'], laurta:[-31.417, -64.183, 'Córdoba capital, una de las dos escenas'], kreder:[-45.864, -67.497, 'Zona de Comodoro Rivadavia, donde los vieron por última vez'],
  suarez:[-37.054, -61.934, 'Huanguelén'], zanni:[-33.676, -65.458, 'Villa Mercedes'], agostina:[-31.417, -64.183, 'Córdoba capital'], quitilipi:[-26.869, -60.217, 'Quitilipi'],
  ypf:[-34.6066, -58.3630, 'Torre YPF', 'Macacha Güemes 515, Buenos Aires', 1]
};
const CasosMapa = (() => {
  const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180));
  /** abre el mapa con los casos dados; foco: id del caso que se muestra primero */
  async function open(casos, foco) {
    const en = {}, pts = [];
    for (const c of casos.filter(c => CASOS_LUGAR[c.id])) {
      const [la, ln, lugar, dir, fino] = CASOS_LUGAR[c.id], k = la + ',' + ln, i = en[k] = (en[k] ?? -1) + 1, r = i ? .008 : 0;   // mismo barrio: en ronda, para que no se tapen
      const p = { id:c.id, lat:la + r * Math.sin(i * 2.1), lng:ln + r * Math.cos(i * 2.1), label:c.n, sub:c.h[0][0].slice(0, 4) + ' · ' + lugar, zoom:dir ? 14.5 : 11.5, cls:dir ? 'cspt' : 'cszn', html:'<i></i>' };
      const url = dir && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(dir);
      p.pop = `<p>${dir ? 'Punto aproximado de un lugar público.' : 'Zona aproximada, no la dirección.'}</p><div class="btns"><button class="pri" data-mact="ficha">Ver ficha</button>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Dirección exacta ↗</a>` : ''}</div>`;
      p.act = () => { $('dlgMapa').close(); Casos.abrir(c.id); };
      if (fino && dir) p.fino = dir;
      pts.push(p);
    }
    const t = pts.length === 1 ? '1 caso en el mapa' : `${pts.length} casos en el mapa`;
    const ir = () => { const n = pts.findIndex(p => p.id === foco); if (n >= 0) $('mapSide')?.querySelector(`[data-i="${n}"]`)?.click(); };
    await Mapa.open({ title:t, pts, fit:!foco, side:'<p class="mapley"><i class="cspt"></i> Lugar público<br><i class="cszn"></i> Zona aproximada</p>', onReady:() => setTimeout(ir, 700) });
    // los lugares con nombre o altura se afinan con OpenStreetMap (queda guardado); si el resultado cae lejos, no se usa
    let cambio = false;
    for (const p of pts.filter(p => p.fino)) { const g = await Mapa.geocode(p.fino); if (g && km(p, g) < 2 && km(p, g) > .01) { Object.assign(p, { lat:g.lat, lng:g.lng }); cambio = true; } }
    if (cambio && Mapa.map && !document.querySelector('.maplibregl-popup')) Mapa.paint(pts, '<p class="mapley"><i class="cspt"></i> Lugar público<br><i class="cszn"></i> Zona aproximada</p>');
  }
  return { open };
})();
