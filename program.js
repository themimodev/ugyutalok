/*
  Úgy utálok…, a működés

  Ebben a fájlban az van, hogy MIT CSINÁL az oldal, ha valaki kattint vagy gépel.
  Hogy mi van rajta, az az index.html, hogy hogyan néz ki, az a stilus.css.

  A részek sorban:
     1. Beállítások               (az űrlapok címei)
     2. Segédek                   (kis függvények, amiket mindenki használ)
     3. Mentés a böngészőbe
     4. Látogatószámláló
     5. Marci                     (beszól, néz, visszagurul)
     6. …mosogatni és …dönteni    (a sorsoló kerék)
     7. …kitalálni a vacsorát
     8. …jelszót kitalálni
     9. …két névsort összenézni
    10. …üres hűtőt nézni         (a borítékok)
    11. A borítékos lap nyomtatása
    12. Az űrlapok megnyitása
    13. Mit felel Marci arra, amit beírnak
    14. A szavazós lista
    15. A fenti mező
    16. Kozma úr
    17. Indulás

  Ha receptként nézed: a függvény egy recept, a zárójelben a hozzávalók, a return az, ami elkészül.
*/

/* ============================================================
   1. BEÁLLÍTÁSOK
   ============================================================ */

/* A szavazós Google-űrlap. A mezők azonosítói (entry.123) az űrlap „Előre kitöltött link” menüjéből jönnek. */
const SZAVAZO_URLAP = 'https://docs.google.com/forms/d/e/1FAIpQLSetJHoDHkALExOJx3AVHdC_Hm-yrLQxb_QEECCxAR1wAUb4gg/viewform';
const SZAVAZO_MEZOK = {
  pipa: 'entry.317680449', // „Te is utálsz…” jelölőnégyzetek
  mas: 'entry.1188541612', // „Vagy valami mást?”
};

/* Kozma úr külön űrlapja */
const KOZMA_URLAP = 'https://docs.google.com/forms/d/e/1FAIpQLSf3oFJD_Q4NkM5YCcxXnitFW-fPsNnPbqeKzYYuBgCBg6wM-g/viewform';
const KOZMA_MEZOK = {
  munka: 'entry.1186044605', // „Mitől szabadulnál meg a munkádban?”
};

/* Ezen a néven menti a böngésző, amit a látogató beírt */
const MENTES_NEVE = 'ugyutalok';

/* ============================================================
   2. SEGÉDEK
   ============================================================ */

/* Megkeres egy elemet az id-je alapján */
const elem = (id) => document.getElementById(id);

/* Ha valaki < vagy & jelet ír be, az se tudjon kárt tenni az oldalban */
const vedett = (szoveg) => String(szoveg).replace(/[&<>"']/g, (betu) => '&#' + betu.charCodeAt(0) + ';');

/* Kisbetűs, ékezet nélküli változat, hogy a „Hétfő” és a „hetfo” ugyanaz legyen */
const ekezetNelkul = (szoveg) =>
  szoveg
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/* Véletlen egész szám 0 és (hany - 1) között. A böngésző titkosításra való véletlenjét használja,
   és újrahúz, ha olyat kapott, amitől valamelyik szám egy kicsit is esélyesebb lenne. */
function veletlenSzam(hany) {
  const hatar = Math.floor(2 ** 32 / hany) * hany;
  const huzas = new Uint32Array(1);
  do {
    crypto.getRandomValues(huzas);
  } while (huzas[0] >= hatar);
  return huzas[0] % hany;
}

/* Kihúz egyet a listából, de nem ugyanazt, ami az előbb volt */
function valassz(lista, elozo) {
  const maradt = lista.filter((x) => x !== elozo);
  return maradt[veletlenSzam(maradt.length)];
}

/* Aki kikapcsolta a gépén a mozgást, annál nem pörgetünk */
const nemKerMozgast = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* A kis felugró üzenet alul */
let ertesitesIdozito;
function ertesit(szoveg, meddig = 1400) {
  elem('ertesites').textContent = szoveg;
  elem('ertesites').classList.add('latszik');
  clearTimeout(ertesitesIdozito);
  ertesitesIdozito = setTimeout(() => elem('ertesites').classList.remove('latszik'), meddig);
}

/* Ha valaki magáról vagy az életéről ír ilyet, Marci nem viccel. Nem is menti el, és nem is számolja. */
const KOMOLY_BAJ = /(^|\s)(elni|letezni)\W*$|^(sajat )?magam(at)?\W*$|\beletem(et)?\W*$|ongyil|meghal/;
const komolyBaj = (szoveg) => KOMOLY_BAJ.test(ekezetNelkul(szoveg));
const SEGITSEG =
  'Ezen nem viccelek. Ha tényleg így érzed, hívd a <a href="tel:116123">116-123</a>-at, éjjel-nappal ingyenes, és meghallgatnak.';

/* ============================================================
   3. MENTÉS A BÖNGÉSZŐBE
   Amit a látogató beír, azt csak a saját böngészője jegyzi meg, hozzám nem jut el.
   ============================================================ */

let adatok = {
  nevek: elem('nevek').value, // ki mosogat ma?
  lehetosegek: elem('lehetosegek').value, // dönts helyettem
  szavazatok: [], // amire rányomta, hogy „Én is!”
  sajatok: [], // amit ő maga írt be, hogy utálja
  elsoNevsor: elem('elso-nevsor').value,
  masodikNevsor: elem('masodik-nevsor').value,
  vacsoraIdo: 0, // 0 = gyorsan, 1 = ráérek
  // penz: a borítékok számai, lásd a 10. részt
};

/* A régebbi mentésekben rövidebb nevek voltak. Ez átnevezi őket, hogy senkinek ne vesszen el semmi. */
const REGI_NEVEK = {
  szav: 'szavazatok',
  sajat: 'sajatok',
  la: 'elsoNevsor',
  lb: 'masodikNevsor',
  ido: 'vacsoraIdo',
  jov: 'bevetelek',
  fix: 'kiadasok',
  kaja: 'hetiKaja',
  het: 'hetekSzama',
  apro: 'aprosag',
  arany: 'felretettArany',
};
const atnevez = (regi) => Object.fromEntries(Object.entries(regi).map(([nev, ertek]) => [REGI_NEVEK[nev] || nev, ertek]));

/* A try azért kell, mert privát ablakban a böngésző néha nem enged menteni. Attól még menjen az oldal. */
try {
  const mentett = atnevez(JSON.parse(localStorage.getItem(MENTES_NEVE) || '{}'));
  if (mentett.penz) mentett.penz = atnevez(mentett.penz);
  Object.assign(adatok, mentett);
} catch {}

function ment() {
  try {
    localStorage.setItem(MENTES_NEVE, JSON.stringify(adatok));
  } catch {}
}

/* ============================================================
   4. LÁTOGATÓSZÁMLÁLÓ (GoatCounter)
   Csak azt küldi el, MELYIK gombot nyomták meg, azt soha, hogy mit írtak be.
   Egy gombot egy látogatásnál csak egyszer számol.
   ============================================================ */

const marSzamolt = new Set();
function szamol(melyik, leiras) {
  if (marSzamolt.has(melyik)) return;
  try {
    if (window.goatcounter && window.goatcounter.count) {
      window.goatcounter.count({ path: melyik, title: leiras, event: true });
      marSzamolt.add(melyik);
    }
  } catch {}
}

elem('facebook-link').onclick = () => szamol('facebook', 'Átment a Facebookra');

/* ============================================================
   5. MARCI
   ============================================================ */

const BESZOLASOK = [
  'Nem én kezdtem.',
  'Már megint én?',
  'Áztass be holnapig!',
  'Nem én ettem!',
  'Jó, de ki töröl el?',
  'Tegnap is én voltam!',
  'Ez nem kosz, ez patina.',
  'Az a villa nem is az enyém.',
  'Te főztél, én szenvedek.',
  'Holnapot mondtál. Tegnap.',
  'Mosogatógép? Az unokatesóm.',
  'Kapard, de csak szépen!',
  'Ne nézz így, te hagytál itt.',
  'Még egy tányér, és borulok.',
  'Én csak ázom, és kész.',
  'Székelykáposzta volt, látszik?',
];

/* Karácsonykor még morcosabb. A hónapok 0-tól számolódnak, ezért a 11 a december. */
{
  const ma = new Date();
  if (ma.getMonth() === 11 && ma.getDate() >= 24 && ma.getDate() <= 26) {
    BESZOLASOK.push('Ünnep van? Nekem ez műszak.', 'Halászlé, bejgli, aztán én.', 'A bejglis tálcát se felejtsd!');
  }
}

/* Beírja a szöveget Marci buborékjába. Ha hosszú, a közepéhez legközelebbi szóköznél két sorba töri. */
function marciMondja(szoveg) {
  let sorok = [szoveg];
  if (szoveg.length > 17) {
    const kozepe = szoveg.length / 2;
    const szokozok = [...szoveg].map((betu, i) => (betu === ' ' ? i : -1)).filter((i) => i > 0);
    const hol = szokozok.sort((a, b) => Math.abs(a - kozepe) - Math.abs(b - kozepe))[0];
    if (hol) sorok = [szoveg.slice(0, hol), szoveg.slice(hol + 1)];
  }
  elem('marci-szovege').innerHTML = sorok
    .map((sor, i) => `<tspan x="118" y="${sorok.length > 1 ? 41 + i * 23 : 52}">${vedett(sor)}</tspan>`)
    .join('');
}

/* Kattintásra beszól, és megbillen. Az utolsó kilencet nem ismétli. */
let utolsoBeszolas = '';
let mostanabanMondta = [];
elem('marci-gomb').onclick = () => {
  szamol('marci-beszol', 'Marcira kattintott');
  const ujak = BESZOLASOK.filter((x) => !mostanabanMondta.includes(x));
  utolsoBeszolas = valassz(ujak, utolsoBeszolas);
  mostanabanMondta = [...mostanabanMondta, utolsoBeszolas].slice(-9);
  marciMondja(utolsoBeszolas);
  elem('marci-gomb').classList.toggle('billen');
};

/* A szeme követi az egeret. Az x és az y mindig -1 és 1 között marad, hogy ne guruljon ki a fejéből. */
const korlatoz = (szam) => Math.max(-1, Math.min(1, szam));
addEventListener('pointermove', (esemeny) => {
  const marci = elem('marci-gomb').getBoundingClientRect();
  const x = korlatoz((esemeny.clientX - marci.left - marci.width / 2) / 300);
  const y = korlatoz((esemeny.clientY - marci.top - marci.height * 0.7) / 300);
  for (const pupilla of ['bal-pupilla', 'jobb-pupilla']) {
    elem(pupilla).setAttribute('transform', `translate(${x * 9} ${y * 7})`);
  }
});

/* A kerek nyíl akkor látszik, ha a sárga rész már elgurult */
const figyelo = new IntersectionObserver(([sargaResz]) => {
  elem('fel-gomb').hidden = sargaResz.isIntersecting;
});
figyelo.observe(elem('fent'));
elem('fel-gomb').onclick = () => {
  scrollTo({ top: 0 });
  marciMondja('Na, visszajöttél.');
};

/* ============================================================
   6. …MOSOGATNI és …DÖNTENI: a sorsoló kerék
   Egy kerék van, de háromféle dolgot tud. Hogy melyikben mi más, az a KEREK_MODOK-ban van.
   ============================================================ */

const SZELET_SZINEK = ['#ffd02e', '#ffe9e2', '#bfe5f8', '#fff3c4'];
const HANYSZOR = ['', '', 'kétszer', 'háromszor', 'négyszer', 'ötször', 'hatszor', 'hétszer', 'nyolcszor', 'kilencszer', 'tízszer'];

const KEREK_MODOK = {
  mosogatas: {
    mezo: 'nevek', // melyik mezőből veszi a szeleteket
    gomb: 'Ki mosogat ma?',
    eredmeny: (nev) => `Ma ${nev} mosogat.`,
    keves: 'Legalább két név kell, egyedül nincs min vitatkozni.',
    szamlalo: ['kerek', 'Megpörgette a kereket'],
    mondatok: [
      'Nincs vita.',
      'Fellebbezni nem lehet.',
      'A tányér döntött.',
      'A többiek hátradőlhetnek.',
      'Marci már nagyon várja.',
      'Marci szerint ez így igazságos.',
      'Kezdd Marcival, ő ázik a legrégebben.',
    ],
  },
  dontes: {
    mezo: 'lehetosegek',
    gomb: 'Döntsd el!',
    eredmeny: (mit) => `${mit}. Eldöntve.`,
    keves: 'Legalább két dolog kell. Egyből én se tudok választani.',
    szamlalo: ['dontes', 'Marcival döntetett'],
    mondatok: [
      'Ha most csalódtál, akkor nem is ezt akartad.',
      'Most már ne gondold túl.',
      'Könnyű neked, te legalább választhattál.',
      'Én is így kerültem a mosogatóba.',
      'Ennyi. Mehetsz, én itt ázom tovább.',
      'Ha rossz lesz, én csak egy lábas vagyok.',
      'Aki újrapörgeti, az csal.',
    ],
  },
  ex: {
    szeletek: ['Ne', 'Ne', 'Aludj rá', 'Ne', 'Ne', 'Nehogy', 'Ne', 'Ne'], // itt nincs mező, a válasz úgyis ugyanaz
    gomb: 'Írjak neki?',
    eredmeny: (mit) => `${mit}. Eldöntve.`,
    szamlalo: ['ex', 'Megkérdezte, írjon-e az exének'],
    mondatok: [
      'Ami egyszer odaégett, azt nem melegítjük újra.',
      'Engem is mindig visszatesznek a tűzre. Nézd meg, mi lett belőlem.',
      'Inkább mosogass el, abból legalább lesz valami.',
      'Kérdezd meg a barátnődet is. Ő is ezt mondja.',
      'Tedd le a telefont. Lefelé fordítva.',
      'Pörgetheted még, de szólok, hogy mind ugyanaz.',
      'Ha holnap délben is írnál neki, akkor se.',
    ],
  },
};

/* Élet-halál kérdést nem sorsolunk. Külön minta kell, mert egy „Életem” itt simán lehet becenév is. */
const NEM_SORSOLHATO =
  /^(ne |nem |tovabb )*(elni|eljek)( tovabb)?\W*$|ongyil|meghal|\bhaljak|\bhalni\b|megol\w* magam|vegez\w* magammal/;
const nemSorsolhato = () => nevek().some((nev) => NEM_SORSOLHATO.test(ekezetNelkul(nev)));

let kerekModja = 'mosogatas';
let kerekSzoge = 0;
let nyertes = '';
let porog = false;

const mod = () => KEREK_MODOK[kerekModja];

/* Átkapcsol a mosogatás és a döntés között */
function kerekValtas(ujMod) {
  if (porog) return;
  kerekModja = ujMod;
  nyertes = '';
  for (const resz of document.querySelectorAll('[data-kerek-resz]')) resz.hidden = resz.dataset.kerekResz !== ujMod;
  for (const gomb of document.querySelectorAll('[data-kerek]')) gomb.setAttribute('aria-pressed', gomb.dataset.kerek === ujMod);
  elem('porget-gomb').textContent = mod().gomb;
  elem('ex-kuldese').hidden = true;
  kerekRajzolasa();
}
for (const gomb of document.querySelectorAll('[data-kerek]')) {
  gomb.onclick = () => kerekValtas(gomb.dataset.kerek);
}
/* A menüből jövőt rögtön a jó kerék várja */
for (const melyik of ['mosogatas', 'dontes']) {
  document.querySelector(`nav a[href="#${melyik}"]`).addEventListener('click', () => kerekValtas(melyik));
}

/* Szétszedi, amit beírtak, és megszámolja, mi hányszor szerepel.
   Egy név egy szelet, akkor is, ha többször írják be, kis- vagy nagybetűvel. */
function nevekSzamolva() {
  const talalt = new Map();
  for (const darab of elem(mod().mezo).value.split(/[,;\n]+/)) {
    const nev = darab.trim();
    const kulcs = nev.toLocaleLowerCase('hu');
    if (!nev) continue;
    const eddig = talalt.get(kulcs);
    if (eddig) eddig.hanyszor++;
    else talalt.set(kulcs, { nev, hanyszor: 1 });
  }
  return [...talalt.values()];
}

/* Legfeljebb 12 név fér el a keréken */
const nevek = () =>
  mod().szeletek ||
  nevekSzamolva()
    .map((x) => x.nev)
    .slice(0, 12);

/* Marci észreveszi, ha valakit többször írtak be */
function csalas(nyertesNev) {
  if (mod().szeletek) return '';
  const tobbszor = nevekSzamolva()
    .filter((x) => x.hanyszor > 1)
    .sort((a, b) => b.hanyszor - a.hanyszor);
  const csalo = tobbszor.find((x) => x.nev === nyertesNev) || tobbszor[0];
  if (!csalo) return '';

  const megjegyzes =
    csalo.nev === nyertesNev
      ? valassz(['Egyszer is elég lett volna.', 'Pedig egyszer is rá jött volna ki.'])
      : valassz(['Láttam ám. Egynek számít.', 'Szép próbálkozás. Egynek számít.', 'Lábas vagyok, nem vak. Egynek számít.']);
  return `${vedett(csalo.nev)} ${HANYSZOR[csalo.hanyszor] || 'ennyiszer'}? ${megjegyzes}`;
}

/* Megrajzolja a kereket. A kör közepe (200, 200), a szeletek felülről indulnak, jobbra körbe. */
function kerekRajzolasa() {
  const baj = nemSorsolhato();
  const lista = baj ? [] : nevek();
  const db = lista.length;
  const SUGAR = 168;
  const pont = (szog) => (200 + SUGAR * Math.sin(szog)).toFixed(1) + ' ' + (200 - SUGAR * Math.cos(szog)).toFixed(1);

  const szelet = (nev, i) => {
    const eleje = (i / db) * 2 * Math.PI;
    const vege = ((i + 1) / db) * 2 * Math.PI;
    const kozepe = ((i + 0.5) / db) * 360;
    // ha az utolsó szelet ugyanolyan színű lenne, mint az első, másikat kap
    const szin = SZELET_SZINEK[db % 4 === 1 && i === db - 1 ? 1 : i % 4];
    const nagyIv = vege - eleje > Math.PI ? 1 : 0;
    const rovidNev = nev.length > 9 ? nev.slice(0, 8) + '…' : nev;
    // minél több a név, annál kisebb a betű, és öt fölött a szeletben állítva van
    const tavolsag = db > 7 ? 98 : 92;
    const allitva = db > 5 ? -90 : 0;
    const betumeret = db > 7 ? 19 : db > 4 ? 22 : 27;
    return (
      `<path d="M200 200L${pont(eleje)}A${SUGAR} ${SUGAR} 0 ${nagyIv} 1 ${pont(vege)}Z" fill="${szin}" stroke="#1f1b2e" stroke-width="4" stroke-linejoin="round"/>` +
      `<text transform="rotate(${kozepe} 200 200) translate(200 ${tavolsag}) rotate(${allitva})" text-anchor="middle" dominant-baseline="middle" font-family="Titan One,Rubik,sans-serif" font-size="${betumeret}" fill="#1f1b2e">${vedett(rovidNev)}</text>`
    );
  };

  const uresTanyer = `<circle cx="200" cy="200" r="${SUGAR}" fill="#ffe9e2"/>`;
  elem('kerek-szeletei').innerHTML = db < 2 ? uresTanyer : lista.map(szelet).join('');

  elem('porget-gomb').disabled = db < 2;
  if (db < 2) {
    elem('sorsolas-eredmenye').innerHTML = `<small>${baj ? SEGITSEG : mod().keves}</small>`;
  } else if (!nyertes) {
    elem('sorsolas-eredmenye').textContent = '';
  }
}

function szeletekValtoztak() {
  nyertes = '';
  if (!nemSorsolhato()) {
    adatok[mod().mezo] = elem(mod().mezo).value;
    ment();
  }
  elem('sorsolas-eredmenye').textContent = '';
  kerekRajzolasa();
}
elem('nevek').oninput = szeletekValtoztak;
elem('lehetosegek').oninput = szeletekValtoztak;

let utolsoMondat = ''; // hogy kétszer egymás után ne mondja ugyanazt

/* Pörgetés: ELŐBB kihúzza a nyertest, és utána úgy forgatja a kereket, hogy ő kerüljön a nyíl alá.
   Így biztosan mindenkinek ugyanannyi az esélye. */
elem('porget-gomb').onclick = () => {
  szamol(...mod().szamlalo);
  const lista = nevek();
  const kihuzott = veletlenSzam(lista.length);
  const szeletSzoge = 360 / lista.length;
  const azonnal = nemKerMozgast();

  const pontosanOda = 360 - ((kihuzott + 0.5) / lista.length) * 360;
  const kisElteres = (((veletlenSzam(61) - 30) / 100) * 360) / lista.length; // ne mindig a szelet közepén álljon meg
  const otTeljesKor = azonnal ? 0 : 1800;
  kerekSzoge = Math.ceil(kerekSzoge / 360) * 360 + otTeljesKor + (pontosanOda + kisElteres);
  elem('kerek-szeletei').style.transform = `rotate(${kerekSzoge}deg)`;

  const tiltando = document.querySelectorAll('#porget-gomb, #nevek, #lehetosegek, [data-kerek]');
  const tiltas = (igen) => {
    porog = igen;
    for (const x of tiltando) x.disabled = igen;
  };
  tiltas(true); // amíg pörög, ne lehessen átírni semmit
  elem('sorsolas-eredmenye').textContent = 'Pörög…';

  setTimeout(
    () => {
      nyertes = lista[kihuzott];
      const mondat = csalas(nyertes) || (utolsoMondat = valassz(mod().mondatok, utolsoMondat));
      elem('sorsolas-eredmenye').innerHTML = `${mod().eredmeny(vedett(nyertes.replace(/[.?!]+$/, '')))}<small>${mondat}</small>`;
      elem('ex-kuldese').hidden = kerekModja !== 'ex';
      tiltas(false);
    },
    azonnal ? 0 : 3450,
  );
};

/* Az exes kereket tovább lehet küldeni. Telefonon a megosztás nyílik meg, gépen kimásolja a linket. */
elem('ex-kuldese').onclick = async () => {
  szamol('ex-kuldes', 'Továbbküldte az exes kereket');
  const cim = 'https://ugyutalok.hu/#ex';
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Írjak az exemnek?', text: 'Mielőtt írnál neki, kérdezd meg Marcit.', url: cim });
    } else {
      await navigator.clipboard.writeText(cim);
      ertesit('Link másolva');
    }
  } catch (hiba) {
    if (hiba.name !== 'AbortError') ertesit('Ezt a linket küldd: ugyutalok.hu/#ex', 5000); // az AbortError csak annyi, hogy meggondolta magát
  }
};

/* Magára a tányérra kattintva is pörög */
document.querySelector('.tanyer').onclick = () => {
  if (!elem('porget-gomb').disabled) elem('porget-gomb').click();
};

/* ============================================================
   7. …KITALÁLNI, MI LEGYEN A VACSORA
   ============================================================ */

const GYORS_VACSORAK = [
  'Bundás kenyér', 'Rántotta kolbásszal', 'Paprikás krumpli', 'Túrós tészta', 'Melegszendvics', 'Lecsó', 'Tojásos nokedli',
  'Sajtos-tejfölös tészta', 'Gyors zöldségleves', 'Tortilla, amibe minden maradék belefér', 'Mákos tészta', 'Diós tészta',
  'Grízes tészta', 'Krumplis tészta', 'Káposztás tészta', 'Carbonara', 'Pestós tészta', 'Tonhalas tészta',
  'Paradicsomos tészta', 'Gombapaprikás', 'Rántott sajt', 'Rántott gomba', 'Görög saláta', 'Cézár saláta', 'Palacsinta',
  'Spenótfőzelék tükörtojással', 'Zöldborsófőzelék', 'Tökfőzelék', 'Quesadilla', 'Gyros pitában',
  'Csirke wokban, zöldséggel', 'Pirított rizs tojással', 'Virsli mustárral', 'Császármorzsa', 'Tejbegríz',
  'Sonkás-sajtos omlett', 'Hot dog', 'Paradicsomleves sajtos pirítóssal', 'Tejszínes csirkemell', 'Avokádós pirítós',
  'Csirkemáj hagymával', 'Kuszkusz sült zöldséggel', 'Tojáskrémes kenyér', 'Körözöttes kenyér',
  'Zabkása, vacsorára is ér', 'Pizza, a telefonodból a leggyorsabb', 'Hideg vacsora, vagyis ami a hűtőben van',
];
const RAEROS_VACSORAK = [
  'Rakott krumpli', 'Csirkepaprikás nokedlivel', 'Székelykáposzta', 'Húsleves', 'Bolognai tészta', 'Töltött paprika',
  'Sült csirkecomb krumplival', 'Bableves', 'Házi pizza', 'Rakott karfiol', 'Töltött káposzta', 'Marhapörkölt',
  'Gulyásleves', 'Halászlé', 'Lasagne', 'Rántott hús krumplisalátával', 'Brassói', 'Fasírt krumplipürével',
  'Stefánia vagdalt', 'Rakott kel', 'Muszaka', 'Milánói makaróni', 'Töltött cukkini', 'Túrógombóc', 'Szilvás gombóc',
  'Kacsacomb párolt káposztával', 'Jókai-bableves', 'Tárkonyos raguleves', 'Vadas zsemlegombóccal',
  'Lencsefőzelék kolbásszal', 'Bácskai rizses hús', 'Chilis bab', 'Sült lazac zöldségekkel', 'Csirkecurry rizzsel',
  'Házi hamburger', 'Zöldséges pite', 'Lángos', 'Csőben sült brokkoli', 'Tepsis krumpli kolbásszal', 'Slambuc',
  'Dödölle', 'Sztrapacska', 'Borsóleves csipetkével', 'Káposztaleves', 'Gombás rizottó', 'Sütőtökkrémleves',
  'Pacal, ha bátor vagy',
];
const VACSORAK = [GYORS_VACSORAK, RAEROS_VACSORAK];

let vacsora = '';
let marVoltVacsora = []; // az utolsó 25-öt nem dobja ki újra

function ujVacsora() {
  const ujak = VACSORAK[adatok.vacsoraIdo].filter((x) => !marVoltVacsora.includes(x));
  vacsora = valassz(ujak, vacsora);
  marVoltVacsora = [...marVoltVacsora, vacsora].slice(-25);
  elem('vacsora-otlet').textContent = vacsora;
  for (const gomb of document.querySelectorAll('[data-ido]')) {
    gomb.setAttribute('aria-pressed', Number(gomb.dataset.ido) === adatok.vacsoraIdo);
  }
}

elem('masik-vacsora').onclick = () => {
  szamol('vacsora', 'Vacsoraötletet kért');
  ujVacsora();
};
for (const gomb of document.querySelectorAll('[data-ido]')) {
  gomb.onclick = () => {
    adatok.vacsoraIdo = Number(gomb.dataset.ido);
    ment();
    ujVacsora();
  };
}

/* ============================================================
   8. …JELSZÓT KITALÁLNI
   ============================================================ */

/* Négy kimondható szó és egy szám, például: Mako-Tefi-Ruzo-Bilu-47 */
const CSUNYA = /debi|kaki|pina|puna|kuki|buzi|pisi|nudi|naci|szar|geci|kuma|bubi|didi/i;

/* Mássalhangzó + magánhangzó kétszer. Ha csúnya szó jött ki, újat húz. */
function kimondhatoSzo() {
  let szo;
  do {
    const szotag = () => 'bdfghklmnprstvz'[veletlenSzam(15)] + 'aeiou'[veletlenSzam(5)];
    szo = szotag() + szotag();
  } while (CSUNYA.test(szo));
  return szo[0].toUpperCase() + szo.slice(1);
}

function ujJelszo() {
  const szavak = [kimondhatoSzo(), kimondhatoSzo(), kimondhatoSzo(), kimondhatoSzo()];
  elem('jelszo-szovege').textContent = szavak.join('-') + '-' + (10 + veletlenSzam(90));
}

elem('masik-jelszo').onclick = () => {
  szamol('jelszo', 'Jelszót kért');
  ujJelszo();
};

/* Kattintásra a vágólapra másolja. Ha a böngésző nem engedi, legalább kijelöli. */
elem('jelszo-szovege').onclick = async () => {
  szamol('jelszo', 'Jelszót kért');
  try {
    await navigator.clipboard.writeText(elem('jelszo-szovege').textContent);
    ertesit('Másolva');
  } catch {
    const kijeloles = document.createRange();
    kijeloles.selectNodeContents(elem('jelszo-szovege'));
    getSelection().removeAllRanges();
    getSelection().addRange(kijeloles);
    let sikerult = false;
    try {
      sikerult = document.execCommand('copy');
    } catch {}
    ertesit(sikerult ? 'Másolva' : 'Kijelöltem, másold ki kézzel');
  }
};

/* ============================================================
   9. …KÉT NÉVSORT ÖSSZENÉZNI
   ============================================================ */

/* Soronként egy név. A kulcs kisbetűs, hogy az „eszti” és az „Eszti” egyezzen. */
const nevsorbolMap = (szoveg) =>
  new Map(
    szoveg
      .split('\n')
      .map((sor) => sor.trim())
      .filter(Boolean)
      .map((nev) => [nev.toLocaleLowerCase('hu').replace(/\s+/g, ' '), nev]),
  );

/* Ami az egyikben benne van, a másikban nincs */
const csakEbben = (ebben, abban) =>
  [...ebben]
    .filter(([kulcs]) => !abban.has(kulcs))
    .map(([, nev]) => vedett(nev))
    .join(', ');

function nevsorokOsszevetese() {
  const elso = nevsorbolMap(elem('elso-nevsor').value);
  const masodik = nevsorbolMap(elem('masodik-nevsor').value);
  const csakElso = csakEbben(elso, masodik);
  const csakMasodik = csakEbben(masodik, elso);

  let eredmeny = '';
  if (csakElso) eredmeny += `<b>Csak az elsőben:</b> ${csakElso}<br>`;
  if (csakMasodik) eredmeny += `<b>Csak a másodikban:</b> ${csakMasodik}`;
  elem('nevsor-kulonbsege').innerHTML = eredmeny || 'A két lista egyforma.';
}

function nevsorValtozott() {
  szamol('nevsor', 'Névsort hasonlított össze');
  adatok.elsoNevsor = elem('elso-nevsor').value;
  adatok.masodikNevsor = elem('masodik-nevsor').value;
  ment();
  nevsorokOsszevetese();
}
elem('elso-nevsor').oninput = nevsorValtozott;
elem('masodik-nevsor').oninput = nevsorValtozott;

/* ============================================================
   10. …HÓ VÉGÉN ÜRES HŰTŐT NÉZNI: a borítékok
   Minden szám csak itt, a böngészőben van.
   ============================================================ */

/* Kitalált számok, hogy az első látogató is lássa, mire megy ki. Egy sor: [megnevezés, összeg] */
const PELDA_PENZ = {
  bevetelek: [['Én', 330000], ['Párom', 310000]],
  kiadasok: [['Lakbér', 220000], ['Rezsi', 35000], ['Telefon, net', 20000], ['Bérlet', 19000]],
  hetiKaja: 40000,
  hetekSzama: 4,
  aprosag: 15000,
  felretettArany: 70, // ennyi százalék megy az Érintetlenbe, a többi a Szabadba
  pelda: true,
};
const uresPenz = () => ({
  bevetelek: [['Én', 0]],
  kiadasok: [['Lakbér', 0], ['Rezsi', 0], ['Telefon, net', 0]],
  hetiKaja: 0,
  hetekSzama: 4,
  aprosag: 0,
  felretettArany: 70,
  pelda: false,
});

/* Ha van mentett, azzal indul, ha nincs, a példával */
const vanMentettPenz = adatok.penz && Array.isArray(adatok.penz.bevetelek) && Array.isArray(adatok.penz.kiadasok);
let penz = vanMentettPenz ? { ...uresPenz(), ...adatok.penz } : structuredClone(PELDA_PENZ);

/* Számok és összegek */
const szamma = (szoveg) => Number(String(szoveg).replace(/\D/g, '').slice(0, 9)); // '40 000' → 40000
const ezresekkel = (szam) => String(Math.abs(szam)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'); // 40000 → '40 000'
const forint = (szam) => (szam < 0 ? '−' : '') + ezresekkel(szam) + '\u00a0Ft'; // 40000 → '40 000 Ft'
const osszead = (sorok) => sorok.reduce((eddig, [, osszeg]) => eddig + osszeg, 0);

/* A számolás. Ez az egész eszköz lényege, a többi csak körítés. */
function kiszamol() {
  const bejon = osszead(penz.bevetelek);
  const elmegy = osszead(penz.kiadasok);
  const marad = bejon - elmegy; // ennyi megy a borítékokba
  const kaja = penz.hetiKaja * penz.hetekSzama;
  const szetoszthato = marad - kaja - penz.aprosag; // ha negatív, nem jön ki a hónap

  // a félretettet kerekre kerekíti: ezresre, kis összegnél százasra
  const kerekites = szetoszthato < 50000 ? 100 : 1000;
  let erintetlen = 0;
  if (szetoszthato > 0) {
    erintetlen = Math.round((szetoszthato * penz.felretettArany) / 100 / kerekites) * kerekites;
    erintetlen = Math.min(erintetlen, szetoszthato); // a kerekítés miatt se legyen több, mint amennyi van
  }
  const szabad = Math.max(szetoszthato, 0) - erintetlen;

  return { bejon, elmegy, marad, kaja, szetoszthato, erintetlen, szabad };
}

/* Amit Marci a pénzről mond */
const marciAPenzrol = (szoveg) => {
  elem('marci-a-penzrol').textContent = szoveg;
};

/* Kirajzolja a bevételek vagy a kiadások sorait. A data-… azt jegyzi meg, melyik mező melyik számhoz tartozik. */
function sorokRajzolasa(melyik) {
  elem(melyik).innerHTML = penz[melyik]
    .map(
      ([nev, osszeg], i) => `<div class="penz-sor">
        <input data-lista="${melyik}" data-sor="${i}" data-oszlop="0" maxlength="30" value="${vedett(nev)}" aria-label="Megnevezés" placeholder="Mi az?">
        <input class="osszeg" data-lista="${melyik}" data-sor="${i}" data-oszlop="1" inputmode="numeric" value="${osszeg ? ezresekkel(osszeg) : ''}" aria-label="Összeg forintban" placeholder="0">
        <button type="button" class="torles-x" data-torlendo="${melyik}" data-sor="${i}" aria-label="${vedett(nev || 'Sor')} törlése">×</button>
      </div>`,
    )
    .join('');
}

/* A boríték teteje, a háromszög alakú fül */
const boritekFule = (szin) =>
  `<svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H300L150 56z" fill="${szin}" stroke="#1f1b2e" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;

const boritekKartya = ({ nev, szin, osszeg, leiras, szeles, alatta = '' }) =>
  `<div class="boritek-kartya${szeles ? ' szeles' : ''}">${boritekFule(szin)}<b>${nev}</b><p class="cimbetu">${forint(osszeg)}</p><small>${leiras}</small>${alatta}</div>`;

/* Kirajzolja a jobb oldalt: mennyi marad, és a négy borítékot */
function boritekokRajzolasa() {
  const eredmeny = kiszamol();
  const nemJonKi = eredmeny.szetoszthato < 0;

  elem('maradek').classList.toggle('minusz', nemJonKi);
  elem('maradek').innerHTML = nemJonKi
    ? `<span>Ennyi hiányzik</span><span class="cimbetu">${forint(-eredmeny.szetoszthato)}</span>`
    : `<span>Marad a borítékokra</span><span class="cimbetu">${forint(eredmeny.marad)}</span>`;

  const hetiBoritekok = Array.from({ length: penz.hetekSzama }, (_, i) => `<span>${i + 1}. hét</span>`).join('');
  elem('boritek-kartyak').innerHTML = [
    boritekKartya({
      nev: 'Kaja',
      szin: '#ff8a1f',
      osszeg: eredmeny.kaja,
      leiras: `hetente egyet bontasz fel, ${forint(penz.hetiKaja)} van benne`,
      szeles: true,
      alatta: `<div class="hetek">${hetiBoritekok}</div>`,
    }),
    boritekKartya({ nev: 'Apróság', szin: '#2650cf', osszeg: penz.aprosag, leiras: 'ami havonta előjön' }),
    boritekKartya({ nev: 'Szabad', szin: '#ffd02e', osszeg: eredmeny.szabad, leiras: 'ha kell valami' }),
    boritekKartya({
      nev: 'Érintetlen',
      szin: '#2fa37c',
      osszeg: eredmeny.erintetlen,
      leiras: 'ez a félretett, ehhez nem nyúlsz',
      szeles: true,
    }),
  ].join('');

  elem('szetoszthato').textContent = forint(Math.max(eredmeny.szetoszthato, 0));
  elem('erintetlen-szazalek').textContent = penz.felretettArany + '%';
  elem('szabad-szazalek').textContent = 100 - penz.felretettArany + '%';
  elem('pelda-figyelmeztetes').hidden = !penz.pelda;
  for (const gomb of document.querySelectorAll('[data-hetek]')) {
    gomb.setAttribute('aria-pressed', Number(gomb.dataset.hetek) === penz.hetekSzama);
  }
  return eredmeny;
}

/* Minden változás után: újrarajzol, ment, és Marci mond valamit. Ha nem jön ki a pénz, nem viccel. */
function penzValtozott(vicc) {
  const eredmeny = boritekokRajzolasa();
  if (eredmeny.szetoszthato < 0) {
    marciAPenzrol(`Ez így nem jön ki, ${forint(-eredmeny.szetoszthato)} hiányzik. Nézzük meg, miből lehet lejjebb.`);
  } else if (eredmeny.bejon && !eredmeny.szetoszthato) {
    marciAPenzrol('Pont kijött. Ez is valami.');
  } else {
    marciAPenzrol(vicc);
  }
  adatok.penz = penz;
  ment();
  szamol('boritek', 'Számolt a borítékokkal');
}

/* Az egész eszközt kirajzolja elölről */
function penzRajzolasa() {
  sorokRajzolasa('bevetelek');
  sorokRajzolasa('kiadasok');
  elem('heti-kaja').value = penz.hetiKaja ? ezresekkel(penz.hetiKaja) : '';
  elem('aprosag').value = penz.aprosag ? ezresekkel(penz.aprosag) : '';
  elem('felretett-arany').value = penz.felretettArany;
  boritekokRajzolasa();
}

/* Marci mondatai a kiadások neve szerint. A minta ékezet nélkül van: /cigi|dohany/ = cigi VAGY dohány */
const KIADAS_VICCEK = [
  [/cigi|dohany/, 'Füstölni én is szoktam. Engem közben odaégetnek.'],
  [/lakber|alberlet|rezsi/, 'Ennyiért én is adnék egy polcot.'],
  [/netflix|hbo|disney|film|teve/, 'Engem is nézhetnél. Ázom.'],
  [/edz|fitnes|konditerem|sport/, 'Engem emelgess, az ingyen van.'],
  [/kutya|macska|cica/, 'Ő se mosogat, igaz?'],
  [/telefon|net|telekom/, 'Legalább fel tudsz hívni valakit, hogy mosogasson el.'],
];

function aranyVicc(szazalek) {
  if (szazalek === 0) return 'Most semmi félre? Van ilyen hónap.';
  if (szazalek === 100) return 'Mindet félre? Egy fagyit azért hagyj.';
  if (szazalek < 50) return 'A szabad valami fontosra lesz. Például új szivacsra.';
  return 'Az érintetlenhez ne nyúlj. Hozzám se szoktatok.';
}

/* Gépelés az űrlapon. Egy helyen figyeljük az egészet, mert a sorok jönnek-mennek. */
elem('penz-urlap').oninput = (esemeny) => {
  const mezo = esemeny.target;
  const { lista, sor, oszlop } = mezo.dataset;
  penz.pelda = false;

  if (lista) {
    const osszegMezo = oszlop === '1';
    penz[lista][sor][oszlop] = osszegMezo ? szamma(mezo.value) : mezo.value;
    const nev = ekezetNelkul(penz[lista][sor][0]);
    const talalat = KIADAS_VICCEK.find(([minta]) => minta.test(nev));
    if (lista === 'bevetelek') penzValtozott('Ezt most elosztjuk, mielőtt magától elfogy.');
    else penzValtozott(talalat ? talalat[1] : 'Ez elmegy magától. Bezzeg a mosatlan.');
  } else if (mezo.id === 'heti-kaja') {
    penz.hetiKaja = szamma(mezo.value);
    penzValtozott('Ennyi kaja. Vagyis ennyi mosogatás.');
  } else if (mezo.id === 'aprosag') {
    penz.aprosag = szamma(mezo.value);
    penzValtozott('Apróság. Mint a kiskanál a tornyom tetején.');
  } else if (mezo.id === 'felretett-arany') {
    penz.felretettArany = Number(mezo.value);
    penzValtozott(aranyVicc(penz.felretettArany));
  }
};

/* Ha kilép egy összegmezőből, szépen tagolja a számot */
elem('penz-urlap').addEventListener('focusout', (esemeny) => {
  const mezo = esemeny.target;
  if (!mezo.classList.contains('osszeg')) return;
  const szam = szamma(mezo.value);
  mezo.value = szam ? ezresekkel(szam) : '';
});

/* Gombok az űrlapon */
const LEGFELJEBB = { bevetelek: 4, kiadasok: 10 }; // ennyi fér el a nyomtatott lapon
elem('penz-urlap').addEventListener('click', (esemeny) => {
  const gomb = esemeny.target.closest('button');
  if (!gomb) return;
  const { ujSor, torlendo, sor, hetek } = gomb.dataset;

  if (ujSor) {
    if (penz[ujSor].length >= LEGFELJEBB[ujSor]) {
      ertesit('Ennyi fér el a lapon');
      return;
    }
    penz.pelda = false;
    penz[ujSor].push(['', 0]);
    sorokRajzolasa(ujSor);
    boritekokRajzolasa();
    elem(ujSor).querySelector('.penz-sor:last-child input').focus();
  } else if (torlendo) {
    penz.pelda = false;
    penz[torlendo].splice(Number(sor), 1);
    sorokRajzolasa(torlendo);
    penzValtozott('Egy sorral kevesebb. Így kellene a tányérokkal is.');
  } else if (hetek) {
    penz.pelda = false;
    penz.hetekSzama = Number(hetek);
    penzValtozott(
      penz.hetekSzama === 5 ? 'Öt hét? Hosszú hónap. Nekem is.' : 'Négy hét, négy boríték. Mosogatni így is mindennap kell.',
    );
  } else if (gomb.id === 'pelda-torlese') {
    mindentTorol();
  }
});

/* Enterre ne küldje el az űrlapot, mert nincs hova */
elem('penz-urlap').onsubmit = (esemeny) => esemeny.preventDefault();

function mindentTorol() {
  penz = uresPenz();
  adatok.penz = penz;
  ment();
  penzRajzolasa();
  marciAPenzrol('Tiszta lap. Bárcsak én is az lennék.');
  elem('bevetelek').querySelector('.osszeg').focus({ preventScroll: true });
}
elem('penz-torlese').onclick = mindentTorol;

/* ============================================================
   11. A BORÍTÉKOS LAP NYOMTATÁSA
   kitoltve = true:  a beírt számokkal
   kitoltve = false: csak vonalak, kézzel kell beleírni
   ============================================================ */

function lapRajzolasa(kitoltve) {
  const eredmeny = kiszamol();

  // pontozott vonal, rajta a szám, ha van. A nullát csak ott írja ki, ahol a nullaIs igaz.
  const vonal = (szam, nullaIs) => {
    const kell = kitoltve && (szam || nullaIs);
    return `<i>${kell ? (szam < 0 ? '−' : '') + ezresekkel(szam) : ''}</i>`;
  };
  const sor = (nev, szam, osztaly = '') =>
    `<div class="kitoltendo ${osztaly}"><span>${vedett(nev)}</span>${vonal(szam)}Ft</div>`;

  // a bevételek és a kiadások sorai. Üres sor csak az üresen nyomtatott lapra kell, legalább annyi, amennyit kérünk.
  const sorok = (lista, legalabb) => {
    if (kitoltve) {
      return lista
        .filter(([nev, osszeg]) => nev.trim() || osszeg)
        .map(([nev, osszeg]) => sor(nev || ' ', osszeg))
        .join('');
    }
    const uresek = Array(Math.max(0, legalabb - lista.length)).fill(['', 0]);
    return [...lista, ...uresek].map(([nev, osszeg]) => sor(nev || ' ', osszeg)).join('');
  };

  const boritek = (sorszam, nev, leiras, osszeg) => `
    <div class="boritek-sor">
      <div><b>${sorszam}.</b><p class="cimbetu">${nev}</p></div>
      <div><p>${leiras}</p><div class="kitoltendo havi"><span>Ebben a hónapban</span>${vonal(osszeg, true)}Ft</div></div>
    </div>`;

  const hetek = [1, 2, 3, 4, 5]
    .slice(0, kitoltve ? penz.hetekSzama : 5)
    .map((het) => `<p><b>${het}. hét${het === 5 && !kitoltve ? ', ha kell' : ''}</b><i></i>ennyi maradt</p>`)
    .join('');

  const hianyzik = kitoltve && eredmeny.szetoszthato < 0;

  elem('nyomtatott-lap').innerHTML = `
    <div class="lap-fejlec">
      <p class="cimbetu">Borítékos beosztás</p>
      <div class="kitoltendo honap"><span>Hónap</span><i></i></div>
    </div>

    <div class="ket-doboz">
      <div class="oszlop">
        <div class="doboz">
          <p class="cimbetu">Bejön</p>
          ${sorok(penz.bevetelek, 2)}
          ${sor('Összesen', eredmeny.bejon, 'osszesen')}
        </div>
        <div class="doboz kitolti">
          <p class="cimbetu">Marad a borítékokra</p>
          <p class="apro-betu">ami bejön, mínusz ami magától elmegy</p>
          <div class="kitoltendo osszesen">${vonal(eredmeny.marad)}Ft</div>
        </div>
      </div>
      <div class="doboz">
        <p class="cimbetu">Magától elmegy</p>
        ${sorok(penz.kiadasok, 5)}
        ${sor('Összesen', eredmeny.elmegy, 'osszesen')}
      </div>
    </div>

    <div class="boritek-sor kaja-sor">
      <div><b>1.</b><p class="cimbetu">Kaja</p></div>
      <div>
        <p>Minden hétre egy boríték.</p>
        <div class="kitoltendo"><b>${kitoltve ? penz.hetekSzama : '……'} ×</b>${vonal(penz.hetiKaja)}<b>=</b>${vonal(eredmeny.kaja)}Ft</div>
      </div>
      <div class="heti-maradek">${hetek}</div>
    </div>

    ${boritek(2, 'Apróság', 'Ami havonta előjön, de nem fér bele a heti bevásárlásba.', penz.aprosag)}

    <div class="doboz szetoszthato">
      <div>
        <p class="cimbetu">${hianyzik ? 'Ennyi hiányzik' : 'Ennyit oszthatsz szét'}</p>
        <p class="apro-betu">ami a borítékokra maradt, mínusz kaja, mínusz apróság</p>
      </div>
      <div class="kitoltendo osszesen">${vonal(Math.abs(eredmeny.szetoszthato), true)}Ft</div>
    </div>

    ${boritek(3, 'Érintetlen', 'A nagyobb rész. Ez a félretett, ehhez nem nyúlsz.', eredmeny.erintetlen)}
    ${boritek(4, 'Szabad', 'Egy kisebb összeg, ha kell valami.', eredmeny.szabad)}

    <p class="lap-lablec"><span>A 3. és a 4. boríték együtt pont annyi, amennyit szétoszthatsz.</span><b>ugyutalok.hu</b></p>`;
}

/* Nyomtatáskor a body megkapja a csak-a-lap osztályt, ettől az oldal eltűnik, és csak a lap marad.
   Utána a nyomtatasVege mindent visszaállít. */
let nyomtatasVege = () => {};
function nyomtat(kitoltve) {
  nyomtatasVege();
  lapRajzolasa(kitoltve);
  szamol('boritek-nyomtat', 'Kinyomtatta a borítékos lapot');

  const lapmeret = document.createElement('style');
  lapmeret.textContent = '@page{size:A4;margin:0}';
  document.head.append(lapmeret);
  document.body.classList.add('csak-a-lap');

  nyomtatasVege = () => {
    document.body.classList.remove('csak-a-lap');
    lapmeret.remove();
  };
  addEventListener('afterprint', nyomtatasVege, { once: true });
  try {
    print();
  } catch {
    nyomtatasVege();
  }

  // ha nem jön ki a pénz, itt se viccel
  const mondat =
    kitoltve && kiszamol().szetoszthato < 0
      ? 'Tedd ki a hűtőre, és nézzük meg, miből lehet lejjebb.'
      : 'Tedd ki a hűtőre. Belül úgyse lesz mit nézni.';
  marciAPenzrol(mondat);

  // ha Marci buborékja épp nem látszik, alul is kiírja
  const buborek = elem('marci-a-penzrol').getBoundingClientRect();
  if (buborek.bottom < 0 || buborek.top > innerHeight) ertesit(mondat, 5000);
}
elem('nyomtatas-kitoltve').onclick = () => nyomtat(true);
elem('nyomtatas-uresen').onclick = () => nyomtat(false);

/* ============================================================
   12. AZ ŰRLAPOK MEGNYITÁSA
   Új lapon nyitja meg a Google-űrlapot, és előre beírja, amit az oldalon megadtak.
   A valaszok párok listája: [melyik mező, mi kerüljön bele]
   ============================================================ */

function urlapNyitasa({ urlap, mezok, valaszok, uzenetHelye, teendo }) {
  const kitoltes = new URLSearchParams({ usp: 'pp_url' });
  for (const [mezo, ertek] of valaszok) {
    if (mezok[mezo] && ertek) kitoltes.append(mezok[mezo], ertek);
  }
  const cim = urlap + '?' + kitoltes;

  const ujLap = window.open(cim, '_blank');
  if (ujLap) ujLap.opener = null; // az új lap ne tudjon visszanyúlni ehhez

  elem(uzenetHelye).innerHTML = `Megnyílt az űrlap egy új lapon, ${teendo}. <a target="_blank" rel="noopener">Nem nyílt meg?</a>`;
  elem(uzenetHelye).querySelector('a').href = cim;
}

/* ============================================================
   13. MIT FELEL MARCI ARRA, AMIT BEÍRNAK
   Az első minta nyer, amelyik illik rá. Ékezet nélkül kell írni őket.
   ============================================================ */

const VALASZOK = [
  [/szomszed|duborg|dubor|trappol/, 'Nekem is a fejemen laknak. Csörömpölnek.'],
  [/excel|tablazat|masolgat|masolni|gepel|adminisztr|papirmunk|adatot/, 'Ez már Kozma úr asztala. Görgess lejjebb, ő nyakkendőt is vett hozzá.'],
  [/tanul|vizsg|lecke|hazi felad|dolgozat|iskol|matek|matemat/, 'Én is csak odaégésből tanulok.'],
  [/dolgoz|munka|\bmelo/, 'Én a tűzön dolgozom. Szó szerint. Mondjad csak.'],
  [/felkel|koran kel|ebred|ebreszt/, 'Engem reggel forró vízzel ébresztenek. Folytasd.'],
  [/aludni|lefekud|lefekved/, 'Engem minden este a mosogatóban hagynak. Jó éjt.'],
  [/hetfo/, 'Nekem minden nap hétfő.'],
  [/fonok/, 'Az én főnököm a fedő. Ő is csak rám ül.'],
  [/vasalni|vasalas/, 'Gyűrötten is ugyanaz a pulóver.'],
  [/porsziv/, 'Told a szőnyeg alá. Én nem láttam semmit.'],
  [/ablak/, 'Mosd le, és holnap esik. Ez a törvény.'],
  [/takarit|rendet rak|felmos|port torol|portorol|pakolni/, 'Kapcsold le a villanyt, és máris rend van.'],
  [/tereget|zokni|hajtogat|\bmosni/, 'A zokni párja nálam sincs. Már kérdezték.'],
  [/agynemu|huzat|paplan/, 'Bemászol a paplanhuzatba, és onnantól ott laksz.'],
  [/\bkuka(t|hoz)?\b|szemetet|szelektiv/, 'Nyomkodd lejjebb, még fér rá.'],
  [/hagyma|hagymat|krumpli|pucol|hamoz/, 'A hagymánál végre más is sír, nem csak én.'],
  [/vasarol|\bbolt/, 'Mosogatószivacsot ne hozz. Kösz.'],
  [/szamlat|csekk|fizetni|adobeval|adozni/, 'Hó végére én is kiürülök.'],
  [/telefon|ugyintez|ugyfelszolg|ugyet intez/, 'Ha áztatni szeretne, nyomja meg az egyest.'],
  [/\bvarni|varakoz|sorban all/, 'Várni? Én tegnap óta ázom.'],
  [/dugo|parkol|\bvezetni/, 'Dugó? Az nálunk a lefolyóban szokott lenni.'],
  [/\bbusz|metro|villamos|\bvonat|utazni|\bbkv|ingazni/, 'Én a polcról se jutok le segítség nélkül.'],
  [/sportol|edzeni|futni|tornaz|konditer/, 'Én egész nap tányérokat emelek. Nem lett tőle jobb kedvem.'],
  [/fazni|hideg|havat|holapat/, 'Gyere közelebb, most vettek le a tűzről.'],
  [/izzad|kanikula|hoseg/, 'Neked legalább nem rakták rád a fedőt.'],
  [/ajandek|karacsony|csomagol/, 'Én egy súrolószivacsot kaptam. Masnival.'],
  [/\bember/, 'Egyetértünk. Te kivétel vagy, de csak ma.'],
  [/\bmarci|\blabas/, 'Vettem. Ez kölcsönös.'],
];

/* Ha egyik minta se illik rá */
const BARMIRE_JO = [
  'Teljesen megértem.',
  'Na végre, hogy valaki kimondta.',
  'Ezt én is utálom. Pedig nem is próbáltam.',
  'Hallom, hallom, csak tele van a fejem.',
  'Ülj ide mellém, ázunk együtt.',
];

/* Ugyanarra mindig ugyanazt mondja, fent is, a listában is. Ezért nem véletlen: a betűk kódját adja össze. */
function marciValasza(szoveg) {
  const egyszeru = ekezetNelkul(szoveg);
  const talalat = VALASZOK.find(([minta]) => minta.test(egyszeru));
  if (talalat) return talalat[1];
  const betukOsszege = [...egyszeru].reduce((eddig, betu) => eddig + betu.charCodeAt(0), 0);
  return BARMIRE_JO[betukOsszege % BARMIRE_JO.length];
}

/* ============================================================
   14. A SZAVAZÓS LISTA
   Itt lehet bővíteni: ['amit utálnak', 'amit Marci mond rá']
   Ha az űrlap jelölőnégyzetei közt még nincs ilyen, a végére kell egy true:
   ['amit utálnak', 'amit Marci mond rá', true]
   Addig az űrlap „Vagy valami mást?” mezőjébe megy. A fenti mező példái is innen jönnek.
   ============================================================ */

const UTALATOK = [
  ['sorban állni', 'Erre nem lesz program, de együttérzek.'],
  ['liftre várni', 'Megnyomtad. Nyomd meg még ötször, attól jön.'],
  ['dübörgő szomszédot hallgatni', 'Nekem is a fejemen laknak. Csörömpölnek.'],
  ['zoknit párosítani', 'A hiányzó felét én sem tudom megkeresni.'],
  ['árlistát böngészni', 'Megmutatná, mi drágult.'],
  ['fájlokat átnevezni', 'Százat egyszerre, egy szabály szerint.'],
  ['ugyanazt az űrlapot kitölteni', 'Egyszer beírod, utána magától megy.'],
  ['telefonon ügyet intézni', 'Legalább azt leírná, mit mondj.'],
];
const EGYUTTERZES = ['Marci együttérez.', 'Marci is pont ezt utálja.', 'Marci bólogat. Majdnem leborult.', 'Marci megért.'];
let utolsoEgyutterzes = '';

/* Elöl, amit a látogató maga írt be, utána a közös lista */
function listaRajzolasa() {
  const sor = (szoveg, marci, gomb) =>
    `<div class="utalat-sor"><div><p class="cimbetu">…${szoveg}</p><small>${marci}</small></div>${gomb}</div>`;

  const sajatSorok = adatok.sajatok.map((szoveg, i) =>
    sor(vedett(szoveg), marciValasza(szoveg), `<button class="gomb vilagos" data-torol="${i}">Törlöm</button>`),
  );
  const kozosSorok = UTALATOK.map(([szoveg, marci], i) => {
    const benyomva = adatok.szavazatok.includes(szoveg);
    return sor(szoveg, marci, `<button class="gomb" data-szavazat="${i}" aria-pressed="${benyomva}">Én is!</button>`);
  });
  elem('utalat-lista').innerHTML = [...sajatSorok, ...kozosSorok].join('');

  const hany = adatok.szavazatok.length + adatok.sajatok.length;
  elem('szavazat-kuldese').textContent = hany ? `Elküldöm Marcinak (${hany})` : 'Elküldöm Marcinak';
}

elem('utalat-lista').onclick = (esemeny) => {
  const gomb = esemeny.target.closest('button');
  if (!gomb) return;
  const { szavazat, torol } = gomb.dataset;

  if (szavazat !== undefined) {
    const szoveg = UTALATOK[szavazat][0];
    if (adatok.szavazatok.includes(szoveg)) {
      adatok.szavazatok = adatok.szavazatok.filter((x) => x !== szoveg); // másodszorra visszavonja
    } else {
      szamol('en-is', 'Rányomott, hogy Én is!');
      adatok.szavazatok = [...adatok.szavazatok, szoveg];
      utolsoEgyutterzes = valassz(EGYUTTERZES, utolsoEgyutterzes);
      ertesit(utolsoEgyutterzes);
    }
  } else {
    adatok.sajatok.splice(Number(torol), 1);
  }

  ment();
  listaRajzolasa();
  // az újrarajzolás után a kijelölés is maradjon ugyanazon a gombon
  if (szavazat !== undefined) document.querySelector(`[data-szavazat="${szavazat}"]`).focus();
};

elem('szavazat-kuldese').onclick = () => {
  if (!adatok.szavazatok.length && !adatok.sajatok.length) {
    elem('szavazat-visszajelzes').textContent = 'Előbb nyomj rá legalább egyre, vagy írd be fent a sajátodat.';
    return;
  }
  szamol('elkuldom', 'Elküldöm Marcinak');

  const megNincsAzUrlapon = (szoveg) => UTALATOK.some(([utalat, , ujMeg]) => utalat === szoveg && ujMeg);
  const pipak = adatok.szavazatok.filter((x) => !megNincsAzUrlapon(x));
  const masok = [...adatok.szavazatok.filter(megNincsAzUrlapon), ...adatok.sajatok];
  urlapNyitasa({
    urlap: SZAVAZO_URLAP,
    mezok: SZAVAZO_MEZOK,
    valaszok: [...pipak.map((x) => ['pipa', x]), ['mas', masok.join(', ')]],
    uzenetHelye: 'szavazat-visszajelzes',
    teendo: 'ott nyomd meg a Küldés gombot',
  });
};

/* ============================================================
   15. A FENTI MEZŐ: „Úgy utálok…”
   ============================================================ */

/* A telefon nagybetűvel kezdené. Kisbetűsre váltja, kivéve, ha név. */
function kisKezdobetu(szoveg) {
  const nagybetus = /^\p{Lu}\p{Ll}/u.test(szoveg);
  const nev = /^(Excel|Marci|Kozma|Facebook|Google|Windows|Word|Messenger|Budapest)/.test(szoveg);
  return nagybetus && !nev ? szoveg[0].toLowerCase() + szoveg.slice(1) : szoveg;
}

/* Amire már van eszköz, oda viszi a látogatót */
const MAR_VAN = [
  { minta: /\bex(em|ed|ek|re|nek)|\bvolt (párom|pasim|férjem|feleségem|barátom|barátnőm)/i, hova: 'mosogatas', kerek: 'ex', igazitas: 'start', mondat: 'Arra már van valami. Mielőtt írnál neki, pörgess egyet.' },
  { minta: /pénzt? ?(be)?oszt|beosztani|spórol|hó ?vég/i, hova: 'boritek', igazitas: 'start', mondat: 'Arra már van valami, lent szétosztjuk borítékokba.' },
  { minta: /mosogat|edény|tányér/i, hova: 'mosogatas', kerek: 'mosogatas', igazitas: 'start', mondat: 'Arra már van valami, pörgesd meg lent!' },
  { minta: /főz|vacsor|ebéd|enni/i, hova: 'masik-vacsora', igazitas: 'center', mondat: 'Arra már van valami, kicsit lejjebb kapsz vacsorát.' },
  { minta: /jelsz/i, hova: 'masik-jelszo', igazitas: 'center', mondat: 'Arra már van valami, kicsit lejjebb kapsz jelszót.' },
  { minta: /dönt|vacillál|választani/i, hova: 'mosogatas', kerek: 'dontes', igazitas: 'start', mondat: 'Arra már van valami, Marci eldönti helyetted.' },
];

elem('utalat-urlap').onsubmit = (esemeny) => {
  esemeny.preventDefault(); // ne töltse újra az oldalt
  const mezo = elem('utalat-mezo');
  const valasz = elem('utalat-valasz');

  // ha beleírta azt is, hogy „úgy utálok”, azt levágjuk az elejéről
  const beirt = mezo.value
    .trim()
    .replace(/^úgy utálok[\s.…]*/i, '')
    .replace(/^[.…\s]+/, '');
  const utalat = kisKezdobetu(beirt);

  if (!utalat) {
    valasz.textContent = 'Na, ki vele, biztos van valami.';
    mezo.focus();
    return;
  }
  mezo.blur(); // telefonon eltünteti a billentyűzetet

  if (komolyBaj(utalat)) {
    mezo.value = '';
    valasz.innerHTML = SEGITSEG;
    return;
  }

  szamol('kimondom', 'Beírta, mit utál');

  const eszkoz = MAR_VAN.find((x) => x.minta.test(utalat));
  if (eszkoz) {
    valasz.textContent = eszkoz.mondat;
    if (eszkoz.kerek) kerekValtas(eszkoz.kerek);
    elem(eszkoz.hova).scrollIntoView({ block: eszkoz.igazitas });
    mezo.value = '';
    return;
  }

  // felveszi a listára, legfeljebb húszat
  if (!adatok.sajatok.includes(utalat)) adatok.sajatok = [utalat, ...adatok.sajatok].slice(0, 20);
  ment();
  listaRajzolasa();
  mezo.value = '';
  valasz.innerHTML = `<b>${marciValasza(utalat)}</b>Felírtam lent a listára, onnan tudod elküldeni.`;
  marciMondja('Na, ezt én is.');
  elem('marci-gomb').classList.toggle('billen');
};

/* A halvány példa betűnként kitörli magát, és beírja a következőt. Ha valaki ír, megáll. */
{
  const mezo = elem('utalat-mezo');
  const peldak = ['mosogatni', ...UTALATOK.map(([szoveg]) => szoveg)];
  let melyik = 0;
  let hanyBetu = peldak[0].length;
  let irany = -1; // -1 = töröl, 1 = ír

  const lepes = () => {
    const foglalt = mezo.value || document.activeElement === mezo || document.hidden;
    if (foglalt) return setTimeout(lepes, 1000);

    hanyBetu += irany;
    mezo.placeholder = peldak[melyik].slice(0, hanyBetu) || '\u00a0';

    if (irany < 0 && hanyBetu <= 0) {
      melyik = (melyik + 1) % peldak.length; // a végén elölről kezdi
      irany = 1;
      return setTimeout(lepes, 300);
    }
    if (irany > 0 && hanyBetu >= peldak[melyik].length) {
      irany = -1;
      return setTimeout(lepes, 2400); // ennyi idő van elolvasni
    }
    setTimeout(lepes, irany < 0 ? 35 : 75);
  };

  /* Kiszámolja, mekkora betűvel fér ki a leghosszabb példa, hogy a gomb a mező mellett maradhasson */
  const betumeretSzamolasa = () => {
    const stilus = getComputedStyle(mezo);
    const betu = parseFloat(stilus.fontSize);
    const meroszalag = document.createElement('canvas').getContext('2d');
    meroszalag.font = `${stilus.fontWeight} ${stilus.fontSize} ${stilus.fontFamily}`;
    const leghosszabb = Math.max(...peldak.map((szoveg) => meroszalag.measureText(szoveg).width));
    const hely = mezo.offsetWidth - 8 - parseFloat(stilus.paddingLeft) - parseFloat(stilus.paddingRight);
    const kifer = Math.floor((hely / leghosszabb) * betu * 10) / 10;
    mezo.style.setProperty('--pelda', Math.min(betu, kifer) + 'px');
  };
  betumeretSzamolasa();
  addEventListener('resize', betumeretSzamolasa);
  if (document.fonts) document.fonts.ready.then(betumeretSzamolasa);

  if (!nemKerMozgast()) setTimeout(lepes, 3000);
}

/* ============================================================
   16. KOZMA ÚR
   ============================================================ */

elem('kozma-urlap').onsubmit = (esemeny) => {
  esemeny.preventDefault();
  const uzenet = elem('kozma-uzenet').value.trim();
  if (!uzenet) {
    elem('kozma-visszajelzes').textContent = 'Írd le pár szóban, mi az, amitől megszabadulnál.';
    return;
  }
  szamol('kozma-ur', 'Kozma úrnak írt');
  urlapNyitasa({
    urlap: KOZMA_URLAP,
    mezok: KOZMA_MEZOK,
    valaszok: [['munka', uzenet.slice(0, 1500)]],
    uzenetHelye: 'kozma-visszajelzes',
    teendo: 'írd be, hova válaszoljak, és nyomd meg a Küldést',
  });
};

/* ============================================================
   17. INDULÁS: ami rögtön betöltéskor történik
   ============================================================ */

/* Ami időközben lekerült a listáról, az a mentett szavazatokból is menjen ki */
adatok.szavazatok = adatok.szavazatok.filter((szoveg) => UTALATOK.some(([utalat]) => utalat === szoveg));
adatok.sajatok = [...new Set(adatok.sajatok.map(kisKezdobetu))];

elem('nevek').value = adatok.nevek;
elem('lehetosegek').value = adatok.lehetosegek;
elem('elso-nevsor').value = adatok.elsoNevsor;
elem('masodik-nevsor').value = adatok.masodikNevsor;

/* Az ugyutalok.hu/#dontes és az ugyutalok.hu/#ex link rögtön a jó kerékkel nyílik */
const linkbol = location.hash.slice(1);
kerekValtas(Object.hasOwn(KEREK_MODOK, linkbol) ? linkbol : 'mosogatas'); // ez a kereket is megrajzolja
ujVacsora();
ujJelszo();
nevsorokOsszevetese();
listaRajzolasa();
penzRajzolasa();
marciAPenzrol('Üres hűtő, üres lábas. Nekem csendes nap, neked nem annyira.');
if (linkbol === 'ex') elem('mosogatas').scrollIntoView();
