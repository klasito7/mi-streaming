/* 📺 True Crime → Reconstrucción: casos que no están en el Archivo (o que son de estos días), con sus momentos contados a mano.
   Lo usan js/recon.js y el robot scripts/fetch-recon.mjs, que busca notas y videos de noticieros por fecha.
   h: [fecha, qué pasó] · k: frases que tiene que nombrar el título · no: palabras que lo descartan · desde: primera fecha · s: fuentes */
const RECON = [
  { id:'fherrera', n:'Facundo Herrera', l:'Tigre, Buenos Aires', desde:'2026-12-27', al:'2026-12-30',
    r:'Tenía 22 años. Cayó de un barco al río Luján durante una fiesta de fin de año con compañeros de trabajo y lo encontraron muerto dos días después.',
    y:'En investigación. La fiscalía de Rincón de Milberg-Tigre Centro busca determinar cómo cayó y en qué condiciones de seguridad navegaba el barco. No se informaron imputados.',
    h:[['2026-12-27', 'A la tarde sale desde Tigre la fiesta en el barco, con casi 30 personas a bordo.'],
      ['2026-12-28', 'En la madrugada cae al río Luján, a la altura de Rincón de Milberg. No sabía nadar ni llevaba chaleco. Prefectura encuentra flotando la conservadora del barco, con su celular adentro.'],
      ['2026-12-29', 'La búsqueda se extiende hasta San Isidro con guardacostas, buzos y helicóptero. Un amigo cuenta que se resbaló desde la tapa de la conservadora y niega una pelea. El padre pide que se aclare qué pasó.'],
      ['2026-12-30', 'En la madrugada encuentran el cuerpo en el río Sarmiento, cerca del cruce con el Luján. Lo llevan a la morgue de San Fernando para la autopsia.']],
    k:['Facundo Herrera'], no:['futbolista', 'fichaje'],
    s:[['Diario Río Negro', 'https://www.rionegro.com.ar/justicia/caso-facundo-herrera-tras-el-hallazgo-de-su-cuerpo-en-un-rio-de-tigre-como-sigue-la-investigacion-judicial-4853359/'], ['Gente', 'https://www.revistagente.com/actualidad/policiales/tragedia-en-el-rio-lujan-donde-encontraron-el-cuerpo-de-facundo-herrera-el-joven-que-habia-desaparecido-tras-caer-de-un-barco-en-una-fiesta/'], ['El Destape', 'http://www.eldestapeweb.com/sociedad/sabe-desaparicion-facundo-herrera-joven-cayo-agua-tigre-20261229123112'], ['Agencia Nova', 'https://www.agencianova.com/judiciales-y-policiales/2026/12/29/177183/video-desesperacion-en-tigre-sigue-la-busqueda-de-facundo-herrera-quien-cayo-al-rio-durante-una-fiesta-en-un-yate/']] }
];
