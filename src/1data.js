/* ===================== GameData: cała zawartość i liczby gry ===================== */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GameData = (() => {
  const CONFIG = {
    START_POINTS: 20, STAT_MIN: 1, CREATE_MAX: 12, STAT_MAX: 60, POINTS_PER_LEVEL: 4, MAX_LEVEL: 40,
    BASE_GOLD: 140, GOLD_PER_CHA: 12, SELL_RATE: 0.5, BELT: 4, SLOTS: 3,
    HIT_MIN: 10, HIT_MAX: 95, GAP: 9, PIT: [46, 54], BORED_ROUND: 40,
    PRACTICE_REWARD: 0.25, LOSS_XP: 0.2
  };
  const STATS = [
    ['str', 'Siła', 'Obrażenia wręcz, udźwig, wymagania ciężkiej broni i siła odrzutu.'],
    ['agi', 'Zręczność', 'Długość ruchu, uniki, inicjatywa, szansa na trafienie krytyczne i omijanie kolców.'],
    ['att', 'Atak', 'Celność: dodaje się do szansy trafienia każdego ciosu.'],
    ['def', 'Obrona', 'Zmniejsza obrażenia i szansę, że cios trafi. Wzmacnia blok tarczą.'],
    ['vit', 'Żywotność', 'Maksymalne zdrowie, regeneracja po walce, krótsze krwawienie i ogłuszenie.'],
    ['cha', 'Charyzma', 'Złoto na start, zniżki w sklepach, moc okrzyku i hojność tłumu.'],
    ['sta', 'Kondycja', 'Maksymalna energia i jej odzyskiwanie co turę.']
  ];
  const xpNeed = l => 80 + (l - 1) * 50;

  /* cls: klasa broni -> rysunek, animacja, umiejętność */
  const CLASSES = {
    fist:   { name: 'Pięści', anim: 'punch', skill: { id: 'skill', name: 'Z bańki', desc: 'Cios czołem. Szansa na ogłuszenie 20%.', mult: 1.3, hit: 62, cost: 15, stun: 20, reach: 0, anim: 'butt' } },
    dagger: { name: 'Noże i sztylety', anim: 'thrust', skill: { id: 'skill', name: 'Seria pchnięć', desc: 'Dwa szybkie pchnięcia. Każde może wywołać krwawienie (30%).', mult: .72, hits: 2, hit: 74, cost: 17, bleed: 30, reach: 0, anim: 'thrust' } },
    short:  { name: 'Krótkie miecze', anim: 'slash', skill: { id: 'skill', name: 'Wypad', desc: 'Pchnięcie z doskokiem: zasięg +6, doskakujesz do rywala.', mult: 1.15, hit: 74, cost: 17, reach: 6, lunge: 1, anim: 'thrust' } },
    broad:  { name: 'Długie miecze', anim: 'slash', skill: { id: 'skill', name: 'Niskie cięcie', desc: 'Szeroki zamach po nogach: krwawienie 40%. Nie trafia skaczących.', mult: 1.3, hit: 66, cost: 19, bleed: 40, low: 1, reach: 1, anim: 'cleave' } },
    axe:    { name: 'Topory', anim: 'over', skill: { id: 'skill', name: 'Rozłupanie', desc: 'Ignoruje połowę pancerza rywala.', mult: 1.25, hit: 62, cost: 20, pierce: .5, reach: 0, anim: 'over' } },
    mace:   { name: 'Maczugi i buławy', anim: 'over', skill: { id: 'skill', name: 'Dzwon w czerep', desc: 'Szansa na ogłuszenie 35%.', mult: 1.1, hit: 66, cost: 19, stun: 35, reach: 0, anim: 'over' } },
    spear:  { name: 'Włócznie i drzewcowe', anim: 'thrust', skill: { id: 'skill', name: 'Długie pchnięcie', desc: 'Zasięg +7 i mocny odrzut.', mult: 1.15, hit: 70, cost: 18, reach: 7, knock: 7, anim: 'thrust' } },
    great:  { name: 'Wielkie miecze', anim: 'over', skill: { id: 'skill', name: 'Kosa', desc: 'Potężne cięcie, które przełamuje gardę i blok.', mult: 1.45, hit: 60, cost: 25, breakG: 1, low: 1, reach: 2, anim: 'cleave' } },
    maul:   { name: 'Młoty dwuręczne', anim: 'over', skill: { id: 'skill', name: 'Trzęsienie areny', desc: 'Ogłuszenie 30% i duży odrzut.', mult: 1.3, hit: 58, cost: 25, stun: 30, knock: 9, reach: 2, anim: 'over' } }
  };

  const ACTIONS = {
    fwd:    { name: 'Krok naprzód', cost: 4, key: 'D', type: 'move', desc: 'Podchodzisz do rywala. Kolce w dole mogą cię drasnąć.' },
    back:   { name: 'Krok w tył', cost: 4, key: 'A', type: 'move', desc: 'Odchodzisz. Tłum tego nie lubi.' },
    charge: { name: 'Szarża', cost: 16, key: 'S', type: 'move', mult: .85, hit: 64, desc: 'Długi bieg. Jeśli dobiegniesz na zasięg, od razu uderzasz.' },
    jump:   { name: 'Skok', cost: 12, key: 'W', type: 'move', desc: 'Przeskakujesz kolce. Do następnej tury +15% do uniku i odporność na niskie ciosy.' },
    quick:  { name: 'Szybki cios', cost: 8, key: '1', type: 'attack', mult: .7, hit: 84, reach: 0, desc: 'Tani i celny, ale słabszy.' },
    normal: { name: 'Zwykły cios', cost: 13, key: '2', type: 'attack', mult: 1, hit: 73, reach: 0, desc: 'Równowaga celności i obrażeń.' },
    power:  { name: 'Potężny cios', cost: 22, key: '3', type: 'attack', mult: 1.6, hit: 55, reach: 0, crit: 8, knock: 5, desc: 'Mało celny, za to boli. Odrzuca i częściej trafia krytycznie.' },
    skill:  { name: 'Technika broni', key: '4', type: 'attack' },
    defend: { name: 'Garda', cost: 0, key: 'Q', type: 'self', desc: 'Do następnej tury: obrażenia −45%, blok tarczą +25%. Odzyskujesz 22% energii.' },
    rest:   { name: 'Oddech', cost: 0, key: 'E', type: 'self', desc: 'Odzyskujesz 45% energii, ale rywal trafia cię łatwiej (+10%).' },
    taunt:  { name: 'Okrzyk', cost: 9, key: 'R', type: 'taunt', desc: 'Test Charyzmy z dowolnej odległości: rani dumę rywala (i trochę zdrowie), zabiera mu energię i morale, czasem go zatyka.' },
    item:   { name: 'Przedmiot', cost: 0, type: 'item' }
  };

  const EFFECTS = {
    bleed: ['Krwawienie', 'Traci zdrowie na początku tury.', '#c4282b'],
    burn:  ['Podpalenie', 'Ogień pali na początku tury.', '#ee7a1c'],
    stun:  ['Ogłuszenie', 'Traci najbliższą turę.', '#f0d24a'],
    guard: ['Garda', 'Obrażenia −45% do następnej tury.', '#6fa3c9'],
    air:   ['W ruchu', '+15% do uniku, odporność na niskie ciosy.', '#9fd0d8'],
    demor: ['Zwątpienie', 'Celność −12%, obrażenia −12%.', '#a98bc4'],
    weak:  ['Klątwa', 'Obrażenia −30%.', '#7c55a8'],
    haste: ['Pośpiech', 'Dłuższy ruch, celność +8%, unik +8%.', '#7cc35a'],
    slow:  ['Spowolnienie', 'Ruch krótszy o połowę, unik −8%.', '#9b8a72'],
    open:  ['Odsłonięcie', 'Rywal trafia o 10% łatwiej.', '#d6a77a'],
    steady:['Czujność', 'Chwilowa odporność na ogłuszenie.', '#d9cba3']
  };

  const W = (id, cls, name, lvl, price, weight, min, max, o = {}) => ({ id, slot: 'weapon', cls, name, lvl, price, weight, min, max, hands: 1, acc: 0, crit: 0, req: 0, reach: 14, bonus: {}, ...o });
  const weapons = [
    W('w_kozik', 'dagger', 'Tępy kozik', 1, 10, 1, 4, 7, { acc: 4, crit: 3, reach: 12, met: 'rust', len: 30, desc: 'Służył do chleba. Chleb wygrywał.' }),
    W('w_noz', 'dagger', 'Nóż rzeźnika', 1, 60, 1, 6, 9, { acc: 6, crit: 7, reach: 12, met: 'iron', len: 38, desc: 'Wciąż pachnie kiełbasą.' }),
    W('w_sztylet', 'dagger', 'Sztylet z zaułka', 4, 330, 2, 11, 16, { acc: 8, crit: 12, reach: 12, met: 'steel', len: 44, bonus: { agi: 1 }, desc: 'Sprzedawca prosił nie pytać.' }),
    W('w_szpikulec', 'dagger', 'Szpikulec senatora', 8, 1050, 2, 19, 27, { acc: 10, crit: 16, reach: 13, met: 'gold', len: 50, bonus: { agi: 3 }, desc: 'Najczęstszy argument w debatach.' }),
    W('w_gladius1', 'short', 'Gladius ćwiczebny', 1, 90, 3, 7, 11, { acc: 4, crit: 2, req: 3, reach: 14, met: 'iron', len: 54, desc: 'Ma na ostrzu napis „tą stroną do rywala”.' }),
    W('w_gladius2', 'short', 'Gladius legionowy', 3, 230, 4, 11, 16, { acc: 5, crit: 4, req: 5, reach: 14, met: 'steel', len: 58, desc: 'Regulaminowy. Nawet rdzewieje według grafiku.' }),
    W('w_gladius3', 'short', 'Gladius „Bez Zwrotów”', 7, 800, 4, 19, 27, { acc: 7, crit: 6, req: 9, reach: 15, met: 'gold', len: 62, bonus: { att: 2 }, desc: 'Kowal nie przyjmuje reklamacji. Rywale też nie złożą.' }),
    W('w_spatha1', 'broad', 'Spatha z odzysku', 2, 200, 5, 10, 16, { crit: 3, req: 5, reach: 16, met: 'iron', len: 72, desc: 'Poprzedni właściciel już jej nie potrzebuje.' }),
    W('w_spatha2', 'broad', 'Spatha jeźdźca', 5, 500, 6, 15, 24, { acc: 1, crit: 5, req: 8, reach: 16, met: 'steel', len: 78, desc: 'Koń sprzedawany osobno.' }),
    W('w_spatha3', 'broad', 'Ostrze Poranka', 9, 1350, 6, 25, 36, { acc: 3, crit: 7, req: 13, reach: 17, met: 'gold', len: 82, bonus: { str: 2 }, desc: 'Lśni tak, że budzi koguty.' }),
    W('w_siekiera', 'axe', 'Siekierka drwala', 1, 95, 4, 7, 13, { acc: -2, crit: 4, req: 4, reach: 14, met: 'iron', len: 52, desc: 'Drzewa jej nienawidzą.' }),
    W('w_topor', 'axe', 'Topór bojowy', 5, 470, 7, 15, 25, { acc: -2, crit: 7, req: 9, reach: 15, met: 'steel', len: 60, big: 1, desc: 'Rozwiązuje spory o miedzę.' }),
    W('w_kat', 'axe', 'Topór kata', 7, 900, 11, 24, 39, { acc: -4, crit: 9, req: 13, hands: 2, reach: 18, met: 'steel', len: 92, big: 2, desc: 'Z certyfikatem fachowca.' }),
    W('w_rebacz', 'axe', 'Rębacz Bram', 10, 1700, 13, 33, 51, { acc: -4, crit: 11, req: 18, hands: 2, reach: 19, met: 'dark', len: 98, big: 2, bonus: { str: 2 }, desc: 'Bramy składają petycje.' }),
    W('w_sek', 'mace', 'Maczuga z sękiem', 1, 75, 5, 6, 12, { crit: 1, req: 3, reach: 14, met: 'wood', len: 54, desc: 'Ekologiczna, odnawialna, bolesna.' }),
    W('w_bulawa', 'mace', 'Żelazna buława', 3, 260, 7, 11, 18, { crit: 2, req: 7, reach: 14, met: 'iron', len: 56, desc: 'Prosta w obsłudze: jeden koniec, jedna zasada.' }),
    W('w_jezyk', 'mace', 'Morgenstern „Jeżyk”', 6, 720, 9, 18, 29, { crit: 4, req: 11, reach: 15, met: 'dark', len: 60, spikes: 1, desc: 'Nie głaskać.' }),
    W('w_oszczep', 'spear', 'Dzida pastucha', 1, 100, 3, 6, 10, { acc: 3, crit: 2, req: 3, reach: 20, met: 'iron', len: 104, desc: 'Owce dostały awans na publiczność.' }),
    W('w_hasta', 'spear', 'Hasta legionisty', 4, 400, 5, 13, 19, { acc: 4, crit: 3, req: 6, reach: 21, met: 'steel', len: 112, desc: 'Utrzymuje rozmówcę na dystans.' }),
    W('w_trojzab', 'spear', 'Trójząb rybaka', 4, 450, 6, 15, 23, { acc: 3, crit: 4, req: 7, hands: 2, reach: 23, met: 'bronze', len: 118, tri: 1, desc: 'Trzy dziury w cenie jednej.' }),
    W('w_partyzana', 'spear', 'Włócznia „Długa Ręka”', 8, 1250, 8, 25, 37, { acc: 5, crit: 6, req: 12, hands: 2, reach: 24, met: 'gold', len: 126, wing: 1, bonus: { att: 2 }, desc: 'Prawo ma dłuższą, ale niewiele.' }),
    W('w_zlom', 'great', 'Dwuręczny złom', 2, 250, 10, 14, 24, { acc: -5, crit: 4, req: 8, hands: 2, reach: 18, met: 'rust', len: 100, desc: 'Ciężki, krzywy i w promocji.' }),
    W('w_wielki', 'great', 'Wielki miecz', 6, 850, 12, 23, 37, { acc: -4, crit: 6, req: 13, hands: 2, reach: 19, met: 'steel', len: 110, desc: 'Nie mieści się w drzwiach ani w regulaminie.' }),
    W('w_werdykt', 'great', 'Werdykt', 11, 2100, 13, 37, 56, { acc: -3, crit: 9, req: 19, hands: 2, reach: 20, met: 'gold', len: 116, bonus: { str: 2, att: 2 }, desc: 'Ostateczny i nie podlega odwołaniu.' }),
    W('w_mlot', 'maul', 'Młot do palików', 2, 240, 11, 13, 25, { acc: -6, crit: 3, req: 8, hands: 2, reach: 17, met: 'wood', len: 88, desc: 'Paliki uprzedzono.' }),
    W('w_argument', 'maul', 'Młot „Argument Końcowy”', 9, 1500, 15, 29, 49, { acc: -6, crit: 6, req: 17, hands: 2, reach: 18, met: 'dark', len: 96, big: 1, bonus: { str: 2 }, desc: 'Po nim zapada cisza.' })
  ];
  const A = (slot, art) => (id, name, lvl, price, weight, armor, o = {}) => ({ id, slot, art, name, lvl, price, weight, armor, bonus: {}, met: 'iron', ...o });
  const armors = [
    A('helmet', 'cap')('h_czapa', 'Skórzana czapa', 1, 35, 1, 2, { met: 'leather', desc: 'Chroni głównie przed wiatrem.' }),
    A('helmet', 'pot')('h_garnek', 'Garnek po zupie', 1, 60, 3, 3, { desc: 'Cebulowej. Nadal czuć.' }),
    A('helmet', 'legion')('h_legion', 'Hełm legionisty', 3, 190, 4, 6, { met: 'steel', desc: 'Z grzebieniem. Nie do włosów.' }),
    A('helmet', 'laurel')('h_wieniec', 'Wieniec laurowy', 4, 300, 0, 1, { met: 'gold', bonus: { cha: 4 }, desc: 'Obiad prosi o zwrot liści.' }),
    A('helmet', 'thrac')('h_trak', 'Hełm z dziobem', 5, 460, 5, 9, { met: 'bronze', bonus: { agi: 1 }, desc: 'Dziób jest ozdobny. Chyba.' }),
    A('helmet', 'murm')('h_ryba', 'Hełm Wielkiej Ryby', 7, 820, 8, 13, { met: 'steel', bonus: { def: 1 }, desc: 'Rondo, krata i płetwa w standardzie.' }),
    A('helmet', 'mask')('h_maska', 'Złota Maska Areny', 10, 1400, 7, 17, { met: 'gold', bonus: { cha: 2, def: 2 }, desc: 'Twarz zawsze zadowolona z wyniku.' }),
    A('armor', 'quilt')('a_pikowana', 'Pikowana kamizela', 1, 55, 2, 4, { met: 'cloth', desc: 'Uszyta z kołdry. Wygodna.' }),
    A('armor', 'leather')('a_skora', 'Skórzany napierśnik', 2, 130, 4, 7, { met: 'leather', desc: 'Skrzypi przy każdym kłamstwie.' }),
    A('armor', 'chain')('a_kolczuga', 'Kolczuga', 4, 360, 9, 12, { met: 'steel', desc: 'Dwanaście tysięcy kółek, brakuje trzech.' }),
    A('armor', 'plates')('a_segment', 'Pancerz z pasów blach', 6, 720, 12, 18, { met: 'steel', desc: 'Składa się jak wachlarz, nosi jak piec.' }),
    A('armor', 'muscle')('a_miesnie', 'Brązowy tors', 8, 1150, 13, 23, { met: 'bronze', bonus: { cha: 1 }, desc: 'Mięśnie bez ćwiczeń.' }),
    A('armor', 'lord')('a_pan', 'Zbroja Triumfu', 11, 2000, 16, 31, { met: 'gold', bonus: { vit: 2, def: 2 }, desc: 'Widać ją z sąsiedniej prowincji.' }),
    A('shield', 'lid')('s_pokrywa', 'Pokrywa od beczki', 1, 50, 3, 1, { met: 'wood', block: 12, desc: 'Ogórki do dziś są złe.' }),
    A('shield', 'parma')('s_parma', 'Okrągła parma', 2, 150, 4, 3, { met: 'bronze', block: 17, desc: 'Mała, zwinna, głośna.' }),
    A('shield', 'hoplon')('s_slonce', 'Tarcza ze słońcem', 5, 440, 7, 5, { met: 'bronze', block: 22, desc: 'Świeci rywalom po oczach.' }),
    A('shield', 'scutum')('s_scutum', 'Scutum', 7, 780, 10, 8, { met: 'cloth', block: 27, desc: 'Można za nim zamieszkać.' }),
    A('shield', 'tower')('s_sciana', 'Tarcza „Ściana”', 10, 1400, 14, 11, { met: 'dark', block: 32, bonus: { def: 2 }, desc: 'Ma parapet.' }),
    A('boots', 'sandal')('b_sandaly', 'Wzmocnione sandały', 1, 30, 1, 1, { met: 'leather', bonus: { agi: 1 }, desc: 'Skarpety odradzamy.' }),
    A('boots', 'wrap')('b_owijacze', 'Skórzane nagolenice', 2, 100, 2, 3, { met: 'leather', desc: 'Kostki dziękują.' }),
    A('boots', 'greave')('b_braz', 'Brązowe nagolenice', 4, 290, 4, 5, { met: 'bronze', desc: 'Dzwonią przy tańcu.' }),
    A('boots', 'greave')('b_stal', 'Stalowe nagolenice', 7, 640, 6, 8, { met: 'steel', desc: 'Kopniak gratis.' }),
    A('boots', 'knee')('b_zloto', 'Nagolenice z lwem', 10, 1150, 6, 11, { met: 'gold', bonus: { agi: 2 }, desc: 'Lwy patrzą, gdzie idziesz.' }),
    A('cape', 'towel')('c_recznik', 'Ręcznik z łaźni', 1, 40, 0, 0, { met: 'cloth', col: '#d8d0bd', bonus: { cha: 1 }, desc: 'Łaźnia nadal go szuka.' }),
    A('cape', 'cape')('c_peleryna', 'Peleryna w barwach', 3, 210, 1, 1, { met: 'cloth', col: 'tunic', bonus: { cha: 2 }, desc: 'Powiewa nawet bez wiatru.' }),
    A('cape', 'fur')('c_futro', 'Wilcze futro', 5, 480, 3, 3, { met: 'leather', col: '#6e6458', bonus: { vit: 2 }, desc: 'Wilk miał odmienne zdanie.' }),
    A('cape', 'cape')('c_mowca', 'Płaszcz mówcy', 7, 760, 1, 2, { met: 'cloth', col: '#4b2a6b', bonus: { cha: 4 }, desc: 'Ma kieszeń na cudze argumenty.' }),
    A('cape', 'triumph')('c_triumf', 'Płaszcz zwycięzcy', 10, 1500, 2, 4, { met: 'gold', col: '#8e1526', bonus: { cha: 3, sta: 2, vit: 2 }, desc: 'Wlecze się za nim chwała i trochę piachu.' })
  ];
  const I = (id, name, price, kind, lvl, o) => ({ id, slot: 'item', name, price, kind, lvl, ...o });
  const items = [
    I('p_maly', 'Mały wywar', 25, 'heal', 1, { heal: .25, flat: 12, col: '#c9302c', desc: 'Leczy 12 + 25% zdrowia. Smak: żelazo i mięta.' }),
    I('p_duzy', 'Duży wywar', 75, 'heal', 4, { heal: .5, flat: 25, col: '#e0455a', big: 1, desc: 'Leczy 25 + 50% zdrowia. Smak: lepiej nie mówić.' }),
    I('p_energia', 'Nalewka z pokrzyw', 30, 'sta', 1, { sta: .7, col: '#3f8fc4', desc: 'Przywraca 70% energii. Parzy tylko trochę.' }),
    I('p_antidotum', 'Fiolka oczyszczenia', 25, 'cleanse', 1, { col: '#cfd8b0', desc: 'Usuwa krwawienie, ogień, klątwę, zwątpienie i spowolnienie. Leczy 8 zdrowia.' }),
    I('p_zuk', 'Sok z biegacza', 45, 'haste', 2, { col: '#79b43c', desc: 'Pośpiech na 4 tury. Nie pytaj, kto biegał.' }),
    I('z_ogien', 'Zwój Żaru', 60, 'scroll', 2, { spell: 'fire', min: 15, max: 23, burn: 3, col: '#ef7d1a', desc: 'Kula ognia i podpalenie na 3 tury.' }),
    I('z_grom', 'Zwój Gromu', 90, 'scroll', 4, { spell: 'bolt', min: 22, max: 36, pierce: 1, col: '#f2e36b', desc: 'Piorun, który ignoruje pancerz.' }),
    I('z_skala', 'Zwój Kamiennych Kłów', 75, 'scroll', 3, { spell: 'stone', min: 14, max: 24, slow: 2, knock: 8, col: '#9a7b55', desc: 'Skały wyrastają spod nóg: odrzut i spowolnienie.' }),
    I('z_klatwa', 'Zwój Zrzędzenia', 55, 'scroll', 2, { spell: 'curse', min: 0, max: 0, weak: 3, col: '#8b5cc0', desc: 'Klątwa na 3 tury: rywal zadaje 30% mniej obrażeń.' })
  ];
  const ALL = Object.create(null); [...weapons, ...armors, ...items].forEach(i => ALL[i.id] = i);

  const LOOK = {
    frame: ['Krępa', 'Atletyczna', 'Smukła'],
    skin: ['#f3cfa8', '#e3b07f', '#cc9160', '#a86c42', '#7f4c2d', '#573220', '#d9b48f'],
    hair: ['Łysina', 'Krótkie', 'Irokez', 'Długie', 'Kucyk', 'Loki', 'Od miski', 'Kok bojowy'],
    hairCol: ['#2a1c16', '#5b3a1e', '#8e5a25', '#c98f35', '#b3431f', '#8d8a86', '#e8dfc8', '#3b4b7a'],
    beard: ['Brak', 'Zarost', 'Wąsy', 'Kozia bródka', 'Pełna', 'Warkocz'],
    brow: ['Spokojne', 'Groźne', 'Krzaczaste', 'Zdziwione'],
    paint: ['Brak', 'Pasy wojenne', 'Blizna na oku', 'Czerwona dłoń', 'Opaska na oko', 'Kropki'],
    tunic: ['#a3262a', '#2f5d8a', '#3f7040', '#c7892b', '#6a3f86', '#d9cfb8', '#3a3a40', '#b8562b'],
    trim: ['#e2b23c', '#e8dfc8', '#2a2422', '#8fb7c9', '#9e2b25', '#6e8f3c']
  };

  /* Drabina areny. w = wagi atrybutów, pts = suma punktów */
  const F = (o) => o;
  const LADDER = [
    F({ id: 'bulkus', name: 'Bułkus Czerstwy', title: 'piekarz za długi', lvl: 1, pts: 18, w: { str: 3, agi: 2, att: 2, def: 1, vit: 3, cha: 1, sta: 2 }, gear: { weapon: 'w_kozik', helmet: 'h_czapa' }, belt: [], look: { frame: 0, skin: 0, hair: 0, hairCol: 2, beard: 2, brow: 3, paint: 0, tunic: 5, trim: 1 }, ai: { aggro: .9, taunt: .1, kite: 0, guard: .2, skill: .35 },
      intro: 'Zakwas został bez opieki. Załatwmy to szybko.', win: 'Uff. A teraz kto popilnuje pieca?', lose: 'Wyrosłem... i opadłem.' }),
    F({ id: 'kurzymir', name: 'Kurzymira z Rynku', title: 'złodziejka drobiu', lvl: 2, pts: 24, w: { str: 2, agi: 4, att: 3, def: 1, vit: 2, cha: 1, sta: 2 }, gear: { weapon: 'w_noz', armor: 'a_pikowana', boots: 'b_sandaly' }, belt: ['p_maly'], look: { frame: 2, skin: 1, hair: 4, hairCol: 4, beard: 0, brow: 1, paint: 5, tunic: 3, trim: 2 }, ai: { aggro: .9, taunt: .15, kite: .2, guard: .1, skill: .45 },
      intro: 'Kura to był świadek, nie łup!', win: 'Ko, ko, koniec.', lose: 'Oddam... jajka...' }),
    F({ id: 'marud', name: 'Marudiusz Starszy', title: 'weteran narzekania', lvl: 3, pts: 27, w: { str: 2, agi: 1, att: 2, def: 4, vit: 3, cha: 2, sta: 2 }, gear: { weapon: 'w_gladius1', shield: 's_parma', helmet: 'h_garnek', armor: 'a_skora' }, belt: ['p_maly'], look: { frame: 1, skin: 6, hair: 1, hairCol: 5, beard: 4, brow: 2, paint: 2, tunic: 6, trim: 1 }, ai: { aggro: .6, taunt: .3, kite: 0, guard: .6, skill: .5 },
      intro: 'Za moich czasów piach był twardszy.', win: 'I tak było za głośno.', lose: 'Moje kolana to przewidziały.' }),
    F({ id: 'rybon', name: 'Rybon Sieciarz', title: 'rybak bez łodzi', lvl: 4, pts: 29, w: { str: 2, agi: 3, att: 3, def: 1, vit: 2, cha: 1, sta: 3 }, gear: { weapon: 'w_trojzab', armor: 'a_skora', boots: 'b_owijacze' }, belt: ['p_maly', 'p_energia'], look: { frame: 1, skin: 3, hair: 2, hairCol: 0, beard: 3, brow: 1, paint: 1, tunic: 1, trim: 3 }, ai: { aggro: .8, taunt: .1, kite: .7, guard: .2, skill: .6 }, pit: 1,
      intro: 'Ciebie też wypuszczę. Jak podrośniesz.', win: 'Niewymiarowy. Do wody.', lose: 'Tu w ogóle nie ma ryb...' }),
    F({ id: 'halas', name: 'Hałaśnica Gromka', title: 'dawniej herold miejski', lvl: 5, pts: 41, w: { str: 3, agi: 1, att: 2, def: 2, vit: 3, cha: 5, sta: 2 }, gear: { weapon: 'w_bulawa', shield: 's_parma', helmet: 'h_wieniec', armor: 'a_skora', cape: 'c_peleryna' }, belt: ['p_maly', 'z_klatwa'], look: { frame: 0, skin: 4, hair: 5, hairCol: 0, beard: 0, brow: 1, paint: 3, tunic: 7, trim: 0 }, ai: { aggro: .7, taunt: .9, kite: 0, guard: .3, skill: .6 },
      intro: 'OGŁOSZENIE! Dziś przegrywasz TY!', win: 'KONIEC OGŁOSZEŃ!', lose: 'ała (szeptem)' }),
    F({ id: 'dragal', name: 'Drągal Młodszy', title: 'większy z braci', lvl: 6, pts: 37, w: { str: 5, agi: 1, att: 2, def: 2, vit: 4, cha: 1, sta: 3 }, gear: { weapon: 'w_mlot', helmet: 'h_legion', armor: 'a_kolczuga', boots: 'b_braz' }, belt: ['p_duzy'], look: { frame: 0, skin: 1, hair: 6, hairCol: 3, beard: 1, brow: 3, paint: 0, tunic: 2, trim: 2 }, ai: { aggro: 1, taunt: .05, kite: 0, guard: .1, skill: .55 }, pit: 1,
      intro: 'Brat miał przyjść. Brat zaspał. Ja ciebie zbić.', win: 'Ja powiedzieć bratu.', lose: 'Brat... miał rację... spać.' }),
    F({ id: 'plaster', name: 'Septyma Plaster', title: 'medyczka areny', lvl: 7, pts: 37, w: { str: 2, agi: 3, att: 3, def: 3, vit: 4, cha: 2, sta: 3 }, gear: { weapon: 'w_sztylet', shield: 's_parma', helmet: 'h_legion', armor: 'a_kolczuga', boots: 'b_braz' }, belt: ['p_duzy', 'p_antidotum', 'p_maly'], look: { frame: 2, skin: 2, hair: 7, hairCol: 1, beard: 0, brow: 0, paint: 0, tunic: 5, trim: 4 }, ai: { aggro: .7, taunt: .1, kite: .1, guard: .5, skill: .7 },
      intro: 'Proszę się położyć. Zaraz pomogę.', win: 'Następny pacjent!', lose: 'Diagnoza: ja.' }),
    F({ id: 'iskra', name: 'Iskrzan Pergamin', title: 'mag bez koncesji', lvl: 8, pts: 57, w: { str: 2, agi: 3, att: 3, def: 2, vit: 3, cha: 4, sta: 3 }, gear: { weapon: 'w_hasta', helmet: 'h_trak', armor: 'a_kolczuga', boots: 'b_braz', cape: 'c_mowca' }, belt: ['z_ogien', 'z_grom', 'z_skala', 'p_duzy'], look: { frame: 2, skin: 6, hair: 3, hairCol: 6, beard: 5, brow: 3, paint: 0, tunic: 4, trim: 0 }, ai: { aggro: .8, taunt: .2, kite: .6, guard: .2, skill: .75, caster: 1 }, pit: 1,
      intro: 'Zwój mówi „czytać w bezpiecznej odległości”. Ups.', win: 'Drobnym drukiem: wygrałem.', lose: 'To... miał być zwój na deszcz.' }),
    F({ id: 'gawel', name: 'Gaweł Żelazna Płetwa', title: 'ciężkozbrojny', lvl: 9, pts: 47, w: { str: 3, agi: 1, att: 3, def: 5, vit: 4, cha: 1, sta: 3 }, gear: { weapon: 'w_gladius3', shield: 's_scutum', helmet: 'h_ryba', armor: 'a_segment', boots: 'b_stal' }, belt: ['p_duzy', 'p_energia'], look: { frame: 0, skin: 3, hair: 0, hairCol: 0, beard: 4, brow: 1, paint: 0, tunic: 1, trim: 1 }, ai: { aggro: .7, taunt: .1, kite: 0, guard: .7, skill: .75 },
      intro: 'Przez tę kratę wyglądasz jeszcze gorzej.', win: 'Chlup. I po sprawie.', lose: 'Kto zgasił... a, to hełm.' }),
    F({ id: 'wdowa', name: 'Wdowa Toporna', title: 'pięć razy zamężna', lvl: 10, pts: 63, w: { str: 5, agi: 3, att: 3, def: 1, vit: 3, cha: 2, sta: 4 }, gear: { weapon: 'w_kat', helmet: 'h_trak', armor: 'a_segment', boots: 'b_stal', cape: 'c_futro' }, belt: ['p_duzy', 'p_zuk', 'p_energia'], look: { frame: 1, skin: 0, hair: 3, hairCol: 0, beard: 0, brow: 1, paint: 1, tunic: 6, trim: 4 }, ai: { aggro: 1, taunt: .2, kite: 0, guard: .1, skill: .85 }, pit: 1,
      intro: 'Przypominasz mi trzeciego. Też stał za blisko.', win: 'Zawsze odchodzą pierwsi.', lose: 'Nareszcie ktoś... z charakterem.' }),
    F({ id: 'aurel', name: 'Aureliusz Lok', title: 'ulubieniec trybun', lvl: 11, pts: 64, w: { str: 3, agi: 4, att: 4, def: 3, vit: 3, cha: 4, sta: 3 }, gear: { weapon: 'w_spatha3', shield: 's_slonce', helmet: 'h_wieniec', armor: 'a_miesnie', boots: 'b_zloto', cape: 'c_triumf' }, belt: ['p_duzy', 'p_duzy', 'p_zuk', 'z_klatwa'], look: { frame: 1, skin: 1, hair: 5, hairCol: 3, beard: 0, brow: 0, paint: 0, tunic: 5, trim: 0 }, ai: { aggro: .9, taunt: .5, kite: .1, guard: .35, skill: .9 },
      intro: 'Tylko nie w twarz. Trybuny za nią płacą.', win: 'Autografy po lewej.', lose: 'Moje... włosy... w piachu...' }),
    F({ id: 'rachuba', name: 'Kwestor Rachuba', title: 'poborca i Pan Areny', lvl: 12, pts: 63, w: { str: 5, agi: 3, att: 4, def: 4, vit: 4, cha: 3, sta: 4 }, gear: { weapon: 'w_werdykt', helmet: 'h_maska', armor: 'a_pan', boots: 'b_zloto', cape: 'c_triumf' }, belt: ['p_duzy', 'p_duzy', 'z_grom', 'z_klatwa'], look: { frame: 0, skin: 2, hair: 1, hairCol: 5, beard: 3, brow: 2, paint: 2, tunic: 6, trim: 0 }, ai: { aggro: .95, taunt: .35, kite: 0, guard: .35, skill: 1 }, pit: 1,
      intro: 'Jedna koza, plus odsetki. Razem: twoja głowa.', win: 'Zaksięgowane.', lose: 'To... podlega... odliczeniu...' })
  ];
  const WEIGHT_ORDER = ['str', 'agi', 'att', 'def', 'vit', 'cha', 'sta'];
  function spread(w, pts) {
    const sum = WEIGHT_ORDER.reduce((s, k) => s + w[k], 0), r = {}; let left = pts;
    WEIGHT_ORDER.forEach(k => { r[k] = Math.max(1, Math.floor(pts * w[k] / sum)); left -= r[k]; });
    const o = [...WEIGHT_ORDER].sort((a, b) => w[b] - w[a]);
    for (let i = 0; left > 0; i = (i + 1) % o.length, left--) r[o[i]]++;
    return r;
  }
  /* Pretendenci po wygraniu drabiny: generowani powtarzalnie z numeru */
  function challenger(n) {
    const base = LADDER[3 + (n * 5) % 9], A1 = ['Mściwój', 'Gburiusz', 'Pogarda', 'Klemens', 'Zadyma', 'Tytan', 'Fuksja', 'Brutus'], A2 = ['Nieproszony', 'z Przedmieść', 'Podwójny', 'Ostatni', 'Bez Biletu', 'Niewyspany', 'od Kuzyna'];
    const gear = { ...base.gear, armor: 'a_pan', helmet: ['h_maska', 'h_ryba', 'h_trak'][n % 3], boots: 'b_zloto' };
    const lk = {}; Object.keys(LOOK).forEach((k, i) => lk[k] = (n * (i + 3) + i * 2) % LOOK[k].length);
    const up = { w_trojzab: 'w_partyzana', w_hasta: 'w_partyzana', w_bulawa: 'w_jezyk', w_mlot: 'w_argument', w_sztylet: 'w_szpikulec', w_kat: 'w_rebacz' }; gear.weapon = up[gear.weapon] || gear.weapon;
    if (ALL[gear.weapon].hands === 2) delete gear.shield;
    return { ...base, id: 'c' + n, name: A1[n % 8] + ' ' + A2[(n * 3) % 7], title: 'pretendent nr ' + (n + 1), lvl: 13 + n, pts: 84 + n * 4, gear, look: lk, pit: n % 2, intro: 'Słyszałem, że oddajesz tytuł. Przyszedłem odebrać.', win: 'Tytuł pasuje idealnie.', lose: 'Wrócę z kwitem!' };
  }
  const reward = lvl => ({ gold: 70 + lvl * 42, xp: 90 + (lvl - 1) * 50 });

  const TAUNTS = ['Widziałem groźniejsze pierogi!', 'Ten miecz trzyma się za drugi koniec!', 'Twoja zbroja ma paragon z lumpeksu!', 'Kto cię ubierał, wróg?', 'Mój dziadek bije mocniej, a jest posągiem!', 'Oddaj kostium, przedstawienie skończone!', 'Kurz pod twoimi nogami ma więcej energii!', 'Zamówiłem wyzwanie, a przyszedłeś ty!', 'Nawet osioł odwrócił wzrok!', 'Po walce pożyczę ci chusteczkę!'];
  const RUMORS = [
    ['Karczmarka Dzbanuta', 'Nie stać cię na nocleg? W stajni śpi się za darmo. Osioł chrapie, ale nie gryzie.'],
    ['Stary Kulawiec', 'Dół z kolcami? Skacz, głupcze, skacz. Ja nie skoczyłem. Stąd ksywa.'],
    ['Karczmarka Dzbanuta', 'Kto dwa razy dostanie w łeb pod rząd, ten się pilnuje. Drugiego ogłuszenia zaraz po pierwszym nie będzie.'],
    ['Handlarz kozami', 'Włócznią kłuj z daleka. Jak ktoś ci wejdzie pod brodę, drzewce tylko przeszkadza.'],
    ['Pijany sędzia', 'Jak nudzicie publikę ponad czterdzieści rund, lecą pomidory. Duże. I twarde.'],
    ['Stary Kulawiec', 'Ciężka zbroja na chudych plecach? Będziesz się wlókł jak ślimak w smole. Patrz na udźwig.'],
    ['Kuchcik Rondel', 'Rybon trzyma dystans. Szarża albo skok i jesteś mu pod nosem.'],
    ['Pijany sędzia', 'Gaweł stoi w gardzie jak pomnik. Topór albo porządna „Kosa” robią z pomnika gruz.'],
    ['Handlarz kozami', 'Rachuba zabrał mi kozę. Tobie też wpisał kozę? Wszystkim wpisuje kozę.'],
    ['Karczmarka Dzbanuta', 'Wygadani dostają zniżki. Brzydcy płacą za stłuczone lustra.'],
    ['Kuchcik Rondel', 'Zabandażuj się, zanim wrócisz na piach. Zdrowie po walce samo nie wróci całe.'],
    ['Stary Kulawiec', 'Tłum kocha krytyki, okrzyki i skoki. Cofania nie kocha. Płaci za miłość.']
  ];
  const NAMES = ['Kapustyn', 'Gracchusława', 'Waleriusz Kopyto', 'Bazylia', 'Mordimer', 'Oktawia Cegła', 'Tyberiusz Kluska', 'Flawia', 'Dratewka', 'Lucylla Młot', 'Hektor Zgrzyt', 'Pompona', 'Rufus Kamień', 'Salwia'];

  return { CONFIG, STATS, xpNeed, CLASSES, ACTIONS, EFFECTS, weapons, armors, items, ALL, LOOK, LADDER, spread, challenger, reward, TAUNTS, RUMORS, NAMES,
    foe: i => i < LADDER.length ? LADDER[i] : challenger(i - LADDER.length) };
})();
