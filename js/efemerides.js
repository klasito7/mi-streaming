/* =========================================================
   📜 Efemérides: "Un día como hoy" de la Argentina y del fútbol argentino.
   Salen en FUNVS al minuto (bloques EFEMÉRIDES y EFEMÉRIDES FÚTBOL, se prenden y apagan en ⚙) y en 📺 FUNVS Noticias.
   Dos fuentes: las fechas grandes, escritas acá, y las que junta el robot de la página de cada día de Wikipedia
   (scripts/fetch-efemerides-ar.mjs → efemerides-ar.json, una vez por mes).
   ========================================================= */
const Efemerides = (() => {
  // mes-día|año|qué pasó   (~ adelante: nacimiento, calcula la edad)
  const ARG = `01-03|1833|el Reino Unido ocupa las islas Malvinas
01-04|2010|muere Sandro
01-23|1950|~Luis Alberto Spinetta†
02-03|1813|San Martín gana el combate de San Lorenzo
02-08|2012|muere Luis Alberto Spinetta
02-12|1817|el Ejército de los Andes gana la batalla de Chacabuco
02-20|1813|Belgrano gana la batalla de Salta
02-25|1778|~José de San Martín†, en Yapeyú
02-27|1812|Manuel Belgrano enarbola por primera vez la bandera, en Rosario
03-07|2010|“El secreto de sus ojos” gana el Oscar a la mejor película extranjera
03-11|1921|~Astor Piazzolla†, en Mar del Plata
03-13|2013|Jorge Bergoglio es elegido papa y toma el nombre de Francisco
03-17|1992|atentado contra la Embajada de Israel en Buenos Aires
03-24|1976|golpe de Estado que inicia la última dictadura. Es el Día de la Memoria por la Verdad y la Justicia
03-24|1986|“La historia oficial” gana el primer Oscar para el cine argentino
04-02|1982|desembarco argentino en las islas Malvinas. Es el Día del Veterano y de los Caídos en la guerra
04-05|1818|San Martín gana la batalla de Maipú
04-21|2025|muere el papa Francisco
04-22|1985|empieza el Juicio a las Juntas
04-30|1977|primera reunión de las Madres en la Plaza de Mayo
05-01|1853|se sanciona la Constitución Nacional, en Santa Fe
05-01|1980|empiezan las emisiones regulares de televisión en color
05-07|1919|~Eva Duarte de Perón†
05-25|1810|se forma la Primera Junta de gobierno, en Buenos Aires
05-29|1969|estalla el Cordobazo
06-03|1770|~Manuel Belgrano†
06-14|1982|termina la guerra de Malvinas
06-17|1821|muere Martín Miguel de Güemes
06-20|1820|muere Manuel Belgrano. Es el Día de la Bandera
06-24|1911|~Juan Manuel Fangio†, en Balcarce
06-24|1935|muere Carlos Gardel en Medellín
06-24|2000|muere Rodrigo, el Potro
07-01|1974|muere Juan Domingo Perón
07-09|1816|el Congreso de Tucumán declara la Independencia
07-09|1935|~Mercedes Sosa†
07-12|1923|~René Favaloro†
07-15|2010|se aprueba el matrimonio igualitario
07-17|1932|~Quino†, el papá de Mafalda
07-18|1994|atentado a la AMIA
07-19|2007|muere Roberto Fontanarrosa
07-20|1969|el hombre llega a la Luna, y de ahí sale el Día del Amigo que propuso el argentino Enrique Febbraro
07-26|1952|muere Eva Perón
07-28|1977|~Emanuel Ginóbili, en Bahía Blanca
07-29|2000|muere René Favaloro
08-04|1957|Fangio gana en Nürburgring y sale campeón del mundo por quinta vez
08-10|1977|~Luciana Aymar
08-11|1959|~Gustavo Cerati†
08-17|1850|muere José de San Martín
08-23|1812|empieza el Éxodo Jujeño
08-24|1899|~Jorge Luis Borges†
08-26|1914|~Julio Cortázar†, en Bruselas
08-27|1920|los “Locos de la Azotea” hacen la primera transmisión de radio, desde el Teatro Coliseo
08-28|2004|la Generación Dorada gana el oro olímpico de básquet en Atenas
09-04|2002|la Argentina le gana al Dream Team en el Mundial de básquet de Indianápolis
09-04|2014|muere Gustavo Cerati
09-07|1996|muere Gilda
09-08|1990|Gabriela Sabatini gana el US Open
09-11|1888|muere Domingo Faustino Sarmiento. Es el Día del Maestro
09-11|1977|Guillermo Vilas gana el US Open
09-14|2009|Juan Martín del Potro le gana la final del US Open a Federer
09-16|1976|La Noche de los Lápices
09-20|1997|Soda Stereo se despide en River: “Gracias totales”
09-23|1947|se promulga la ley del voto femenino
09-24|1812|Belgrano gana la batalla de Tucumán
09-29|1964|se publica la primera tira de Mafalda
09-30|2020|muere Quino
10-04|2009|muere Mercedes Sosa
10-15|1984|César Milstein gana el Nobel de Medicina
10-17|1945|movilización a la Plaza de Mayo por la libertad de Perón
10-17|1951|primera transmisión de la televisión argentina, por Canal 7
10-23|1951|~Charly García
10-30|1983|elecciones con las que vuelve la democracia
11-07|1970|Carlos Monzón le gana a Benvenuti en Roma y es campeón mundial
11-10|1834|~José Hernández†, autor del Martín Fierro. Es el Día de la Tradición
11-17|1972|Perón vuelve al país después de 17 años de exilio
11-20|1845|batalla de la Vuelta de Obligado. Es el Día de la Soberanía Nacional
11-27|2016|la Argentina gana su primera Copa Davis, en Zagreb
12-01|1913|se inaugura la línea A, el primer subte de Latinoamérica
12-09|1985|sentencia del Juicio a las Juntas
12-10|1983|asume Raúl Alfonsín y vuelve la democracia
12-11|1890|nace Carlos Gardel, según la fecha que festeja el Día del Tango
12-15|1983|se crea la CONADEP
12-17|1936|~Jorge Bergoglio†, el papa Francisco, en Flores
12-20|2001|renuncia Fernando de la Rúa en medio del estallido social
12-30|2004|tragedia de Cromañón`;
  const FUT = `01-01|1905|se funda Independiente
01-01|1910|se funda Vélez Sarsfield
01-03|1915|se funda Lanús
01-09|1967|~Claudio Caniggia
01-11|1957|se funda Arsenal de Sarandí
01-17|2001|~Enzo Fernández
01-18|1976|~Marcelo Gallardo
01-21|1896|se funda Banfield
01-25|1954|~Ricardo Bochini
01-26|1962|~Oscar Ruggeri
01-31|2000|~Julián Álvarez
02-01|1969|~Gabriel Batistuta
02-05|1984|~Carlos Tevez
02-14|1988|~Ángel Di María
02-21|1893|se funda la liga que después fue la AFA
03-04|1974|~Ariel Ortega
03-16|1938|~Carlos Bilardo
03-19|1905|se funda Belgrano de Córdoba
03-20|1935|se funda Defensa y Justicia
03-25|1903|se funda Racing Club
04-01|1908|se funda San Lorenzo
04-03|1905|se funda Boca Juniors
04-15|1907|se funda Unión de Santa Fe
04-26|1949|~Carlos Bianchi
04-28|1970|~Diego Simeone
05-01|1906|se funda Chacarita Juniors
05-05|1905|se funda Colón de Santa Fe
05-16|1978|~Lionel Scaloni
05-24|1994|~Rodrigo De Paul
05-25|1901|se funda River Plate
05-25|1905|se funda Platense
05-25|1940|se inaugura la Bombonera
05-25|1953|~Daniel Passarella
05-31|1931|se juega la primera fecha del fútbol profesional
06-01|2022|la Argentina le gana 3 a 0 a Italia y se lleva la Finalissima
06-02|1978|la Selección debuta en su Mundial: 2 a 1 a Hungría
06-02|1988|~Sergio Agüero
06-03|1887|se funda Gimnasia y Esgrima La Plata
06-08|1993|Vélez empata con Estudiantes y sale campeón del Clausura, 25 años después
06-15|2013|Independiente se va al descenso por primera vez
06-22|1986|Maradona les hace a los ingleses la Mano de Dios y el Gol del Siglo
06-23|1968|tragedia de la Puerta 12, en el Monumental
06-24|1978|~Juan Román Riquelme
06-24|1987|~Lionel Messi, en Rosario
06-24|1990|gol de Caniggia y la Argentina elimina a Brasil en Italia 90
06-25|1978|la Argentina le gana 3 a 1 a Países Bajos y es campeona del mundo por primera vez
06-25|1994|Maradona juega su último partido en un Mundial, contra Nigeria
06-26|2011|River empata con Belgrano y se va al descenso
06-29|1986|la Argentina le gana 3 a 2 a Alemania y es campeona del mundo en México
07-04|1926|~Alfredo Di Stéfano†
07-04|1993|la Argentina gana la Copa América en Ecuador con dos goles de Batistuta
07-05|1975|~Hernán Crespo
07-08|1990|Alemania le gana 1 a 0 a la Argentina la final de Italia 90
07-10|2021|la Argentina le gana a Brasil en el Maracaná y es campeona de América después de 28 años
07-13|2014|Alemania le gana a la Argentina la final del Mundial de Brasil en el alargue
07-14|2024|la Argentina le gana 1 a 0 a Colombia y es bicampeona de América
07-15|1954|~Mario Kempes
07-19|1953|~René Houseman†
07-20|1902|primer partido oficial de la Selección: 6 a 0 a Uruguay en Montevideo
07-21|1950|~Ubaldo Fillol
07-21|1955|~Marcelo Bielsa
07-27|1965|~José Luis Chilavert, ídolo de Vélez
07-28|1904|se funda Ferro Carril Oeste
07-30|1930|Uruguay le gana 4 a 2 a la Argentina la final del primer Mundial
08-03|1902|se funda Tigre
08-04|1905|se funda Estudiantes de La Plata
08-05|2015|River le gana 3 a 0 a Tigres y levanta su tercera Libertadores
08-13|2014|San Lorenzo le gana a Nacional de Paraguay y consigue su primera Libertadores
08-15|1904|se funda Argentinos Juniors
08-22|1997|~Lautaro Martínez
08-23|2008|la Argentina gana el oro olímpico en Pekín con un gol de Di María
08-28|2004|la Argentina de Bielsa gana el oro olímpico en Atenas
08-31|1994|Vélez le gana por penales a San Pablo en el Morumbí y es campeón de la Libertadores
09-02|1992|~Emiliano “Dibu” Martínez
09-05|1993|Colombia le gana 5 a 0 a la Argentina en el Monumental
09-07|1979|la Argentina de Maradona gana el Mundial juvenil de Japón
09-14|1977|Boca gana su primera Copa Libertadores
09-28|1918|~Ángel Labruna†
10-02|1935|~Omar Sívori†
10-09|1962|~Jorge Burruchaga
10-12|1904|se funda Atlanta
10-12|1913|se funda Talleres de Córdoba
10-16|1968|Estudiantes empata con el Manchester United en Old Trafford y es campeón del mundo
10-16|2004|Messi debuta en la liga con el Barcelona
10-17|1963|~Sergio Goycochea
10-20|1976|Maradona debuta en Primera con Argentinos Juniors
10-30|1960|~Diego Armando Maradona†
11-01|1908|se funda Huracán
11-03|1903|se funda Newell’s Old Boys
11-03|1979|~Pablo Aimar
11-04|1967|Racing le gana al Celtic con el gol del Chango Cárdenas y es campeón del mundo
11-07|1973|~Martín Palermo
11-10|2001|Maradona se despide en la Bombonera: “La pelota no se mancha”
11-23|2024|Racing le gana a Cruzeiro y es campeón de la Sudamericana
11-25|2020|muere Diego Armando Maradona
11-27|1887|se funda Quilmes
11-28|1973|Independiente le gana a la Juventus con gol de Bochini y es campeón del mundo
11-28|2000|Boca le gana 2 a 1 al Real Madrid con dos goles de Palermo y es campeón del mundo
12-01|1994|Vélez le gana 2 a 0 al Milan en Tokio y es campeón del mundo
12-09|1984|Independiente le gana al Liverpool y es campeón del mundo por segunda vez
12-09|2018|River le gana 3 a 1 a Boca en Madrid la final de la Libertadores
12-13|2022|la Argentina le gana 3 a 0 a Croacia y pasa a la final del Mundial
12-14|1986|River le gana al Steaua con gol de Alzamendi y es campeón del mundo
12-14|2003|Boca le gana por penales al Milan y es campeón del mundo
12-18|2022|la Argentina le gana por penales a Francia en Qatar y es campeona del mundo por tercera vez
12-24|1889|se funda Rosario Central
12-27|2001|Racing sale campeón después de 35 años`;
  const tabla = s => { const m = {}; for (const l of s.split('\n')) { const [d, y, t] = l.split('|'); (m[d] = m[d] || []).push({ y:+y, t }); } return m; };
  const BASE = { arg:tabla(ARG), fut:tabla(FUT) };
  let bot = S.get('efemAr', null), at = 0;

  const md = () => { const n = new Date(); return String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
  const may = s => s.charAt(0).toUpperCase() + s.slice(1);
  // "~Nombre†, detalle" → nace Nombre (hoy cumple N) · † ya murió
  function nace(x, hoy) { const murio = x.t.includes('†'), t = x.t.slice(1).replace('†', ''); return `nace ${t}${murio ? '' : ` (hoy cumple ${hoy - x.y})`}`; }
  // lo de hoy: primero lo escrito acá; del robot, lo que no sea del mismo año (sería lo mismo contado dos veces)
  function hoy(c) {
    const d = md(), Y = new Date().getFullYear();
    const a = (BASE[c][d] || []).map(x => ({ y:x.y, t:x.t[0] === '~' ? nace(x, Y) : x.t })), ya = new Set([...a, ...(BASE[c === 'arg' ? 'fut' : 'arg'][d] || [])].map(x => x.y));
    const b = (bot?.dias?.[d] || []).filter(x => x.c === c && !ya.has(x.y) && x.y < Y).map(x => ({ y:x.y, t:x.k === 'nace' ? `nace ${x.t}${x.m ? '' : ` (hoy cumple ${Y - x.y})`}` : x.k === 'muere' ? `muere ${x.t}` : x.t }));
    return [...a, ...b].slice(0, 7);
  }
  // para la tira: rota cada hora, así no sale siempre la misma primero
  function ticker(c) { const l = hoy(c), k = l.length ? new Date().getHours() % l.length : 0; return [...l.slice(k), ...l.slice(0, k)].map(x => `Un día como hoy, en <b>${x.y}</b>: ${esc(x.t)}`); }
  // pantalla para 📺 FUNVS Noticias
  function board(row) {
    const A = AlMinuto.on('EFEMÉRIDES') ? hoy('arg') : [], F = AlMinuto.on('EFEMÉRIDES FÚTBOL') ? hoy('fut') : [];
    const l = [...A.slice(0, Math.max(4, 7 - F.length)).map(x => ['HISTORIA', x]), ...F.slice(0, Math.max(3, 7 - A.length)).map(x => ['FÚTBOL', x])].slice(0, 7);
    if (!l.length) return null;
    return { t:'UN DÍA COMO HOY', lbl:'Efemérides', sub:new Date().toLocaleDateString('es-AR', { day:'numeric', month:'long' }).toUpperCase(), html:l.map(([n, x]) => row(`<b>${x.y}</b>`, n, esc(may(x.t)))).join('') };
  }
  // en el aparato quedan guardados solo hoy y dos días más: el año entero ocupaba 280 KB
  async function load() {
    if (Date.now() - at < 6 * 3600e3) return; at = Date.now();
    try { const r = await fetch(REPO.data + 'efemerides-ar.json?t=' + Math.floor(Date.now() / 864e5)); if (!r.ok) return; const j = await r.json(); if (j?.dias) { bot = j; S.set('efemAr', { dias:Object.fromEntries([0, 1, 2].map(k => { const n = new Date(Date.now() + k * 864e5), d = String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); return [d, j.dias[d] || []]; })) }); } } catch {}
  }
  function init() { setTimeout(load, 6000); setInterval(load, 3600e3); }
  return { init, load, hoy, ticker, board };
})();
