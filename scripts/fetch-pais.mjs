// 🌎 Último país en pie (lastcountry.pages.dev): juego mundial de votación; en cada ronda queda afuera un país (a las 00 y 12 UTC = 21 y 9 h de Argentina).
// Solo lee el estado público del juego (no vota). Uso: node scripts/fetch-pais.mjs carpeta_salida   → escribe ultimopais.json
import { writeFile, readFile, mkdir } from 'node:fs/promises';
const dir = process.argv[2] || '.', SITE = 'https://lastcountry.pages.dev';
await mkdir(dir, { recursive:true });
const ISO = Object.fromEntries('ABWAW AFGAF AGOAO AIAAI ALAAX ALBAL ANDAD AREAE ARGAR ARMAM ASMAS ATAAQ ATFTF ATGAG AUSAU AUTAT AZEAZ BDIBI BELBE BENBJ BESBQ BFABF BGDBD BGRBG BHRBH BHSBS BIHBA BLMBL BLRBY BLZBZ BMUBM BOLBO BRABR BRBBB BRNBN BTNBT BVTBV BWABW CAFCF CANCA CCKCC CHECH CHLCL CHNCN CIVCI CMRCM CODCD COGCG COKCK COLCO COMKM CPVCV CRICR CUBCU CUWCW CXRCX CYMKY CYPCY CZECZ DEUDE DJIDJ DMADM DNKDK DOMDO DZADZ ECUEC EGYEG ERIER ESHEH ESPES ESTEE ETHET FINFI FJIFJ FLKFK FRAFR FROFO FSMFM GABGA GBRGB GEOGE GGYGG GHAGH GIBGI GINGN GLPGP GMBGM GNBGW GNQGQ GRCGR GRDGD GRLGL GTMGT GUFGF GUMGU GUYGY HKGHK HMDHM HNDHN HRVHR HTIHT HUNHU IDNID IMNIM INDIN IOTIO IRLIE IRNIR IRQIQ ISLIS ISRIL ITAIT JAMJM JEYJE JORJO JPNJP KAZKZ KENKE KGZKG KHMKH KIRKI KNAKN KORKR KWTKW LAOLA LBNLB LBRLR LBYLY LCALC LIELI LKALK LSOLS LTULT LUXLU LVALV MACMO MAFMF MARMA MCOMC MDAMD MDGMG MDVMV MEXMX MHLMH MKDMK MLIML MLTMT MMRMM MNEME MNGMN MNPMP MOZMZ MRTMR MSRMS MTQMQ MUSMU MWIMW MYSMY MYTYT NAMNA NCLNC NERNE NFKNF NGANG NICNI NIUNU NLDNL NORNO NPLNP NRUNR NZLNZ OMNOM PAKPK PANPA PCNPN PERPE PHLPH PLWPW PNGPG POLPL PRIPR PRKKP PRTPT PRYPY PSEPS PYFPF QATQA REURE ROURO RUSRU RWARW SAUSA SDNSD SENSN SGPSG SGSGS SHNSH SJMSJ SLBSB SLESL SLVSV SMRSM SOMSO SPMPM SRBRS SSDSS STPST SURSR SVKSK SVNSI SWESE SWZSZ SXMSX SYCSC SYRSY TCATC TCDTD TGOTG THATH TJKTJ TKLTK TKMTM TLSTL TONTO TTOTT TUNTN TURTR TUVTV TWNTW TZATZ UGAUG UKRUA UMIUM URYUY USAUS UZBUZ VATVA VCTVC VENVE VGBVG VIRVI VNMVN VUTVU WLFWF WSMWS YEMYE ZAFZA ZMBZM ZWEZW PSXPS SDSSS SAHEH KOSXK XKXXK'.split(' ').map(x => [x.slice(0, 3), x.slice(3)]));
const ESP = { ENG:['Inglaterra', 'ENG'], SCT:['Escocia', 'SCT'], WLS:['Gales', 'WLS'], NIR:['Irlanda del Norte', ''], SOL:['Somalilandia', ''], CYN:['Chipre del Norte', ''], PSX:['Palestina', 'PS'], PSE:['Palestina', 'PS'] };
const dn = new Intl.DisplayNames(['es-AR'], { type:'region' });
let prev = {}; try { prev = JSON.parse(await readFile(dir + '/ultimopais.json', 'utf8')); } catch {}
const r = process.env.STATE ? null : await fetch(SITE + '/api/lcs/state', { headers:{ 'User-Agent':'Mozilla/5.0 (FUNVS uso personal)', Accept:'application/json' }, signal:AbortSignal.timeout(20000) });
if (r && !r.ok) throw new Error('lastcountry ' + r.status);
const S = r ? await r.json() : JSON.parse(await readFile(process.env.STATE, 'utf8'));
if (!S || typeof S.elim !== 'object') throw new Error('lastcountry: respuesta rara');
const pais = id => ESP[id] ? { n:ESP[id][0], f:ESP[id][1] } : ISO[id] ? { n:dn.of(ISO[id]), f:ISO[id] } : { n:String(id), f:'' };
const viejo = Object.fromEntries((prev.hist || []).map(x => [x.id, x]));
const L = S.last || {}, RONDA = 12 * 3600e3;
const hist = Object.entries(S.elim).sort((a, b) => b[1] - a[1]).map(([id, day]) => {
  const v = viejo[id] || {}, by = S.by?.[id]?.day === day ? S.by[id] : null, ult = L.day === day && L.eliminated === id, top = ult ? L.top?.find(x => x.id === id) : null;
  return { id, day, ...pais(id), votes:top?.votes ?? by?.votes ?? v.votes ?? null, total:(ult ? L.total : v.total) ?? null,
    at:v.at || (ult && S.ends && !S.winner ? (prev.day === day && prev.ends ? prev.ends : S.ends - RONDA) : null) };   // cuándo cayó
});
// rondas que el robot no llegó a ver: desde la 2 cayó uno cada 12 horas
hist.forEach((x, i) => { const u = hist[i - 1]; if (!x.at && u?.at && x.day >= 2) x.at = u.at - (u.day - x.day) * RONDA; });
const out = { at:new Date().toISOString(), url:SITE + '/', day:S.day, ends:S.winner ? null : S.ends || null, left:(S.split ? 199 : 196) - hist.length,
  winner:S.winner ? { id:S.winner, ...pais(S.winner) } : null, top:(L.top || []).slice(0, 5).map(x => ({ id:x.id, ...pais(x.id), votes:x.votes })), hist };
await writeFile(dir + '/ultimopais.json', JSON.stringify(out));
console.log(`Último país en pie: afuera ${hist[0]?.n || 'nadie todavía'} (ronda ${hist[0]?.day ?? '-'}), quedan ${out.left}`);
