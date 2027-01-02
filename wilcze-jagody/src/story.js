// Rozdziały: teksty, opisy mocy i rysowane tła
const STORY = [
  { name: 'Skraj lasu', text: 'Wychodzisz po zmroku. Podobno wilcze jagody świecą tylko nocą i tylko dla tych, którzy się nie boją. Za pierwszymi drzewami ktoś już na ciebie patrzy.' },
  { name: 'Mokradła', text: 'Ścieżka kończy się w czarnej wodzie. Ślady łap idą dalej po kępach, jakby ktoś pokazywał drogę. Ruszasz za nimi, bo innej drogi nie ma.' },
  { name: 'Spalony młyn', text: 'Młyn spłonął sto lat temu, a koło nadal się obraca. Gdy księżyc wychodzi zza komina, spod podłogi odzywa się wycie.' },
  { name: 'Wilczy jar', text: 'W jarze jagody rosną tak gęsto, że gałęzie leżą na ziemi. Im głębiej schodzisz, tym więcej ich jest i tym trudniej zawrócić.' },
  { name: 'Noc pełni', text: 'Wilk siada naprzeciwko i czeka. Skarb należy do niego, ale tej nocy pozwala ci wybrać, jak po niego sięgniesz.' }
];
const POWER_TEXT = [
  { name: 'Podwójny łup', text: 'Każda wygrana ×2' },
  { name: 'Wilk prowadzi', text: 'Wilk zastępuje każdy owoc' },
  { name: 'Wycie', text: 'Średnio co czwarty spin cały bęben zamienia się w dzikie wilki' },
  { name: 'W głąb jaru', text: 'Mnożnik rośnie o 1 z każdym spinem, aż do ×10' }
];
const SCENES = (() => {
  const sky = (id, a, b, c) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".62" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const pine = (x, h, c, base = 900) => { let d = ''; for (let i = 0; i < 4; i++) { const t = base - h + i * h * 0.2, b = t + h * 0.36, w = h * (0.1 + i * 0.055); d += `M${x} ${t}L${x + w} ${b}L${x - w} ${b}Z`; } return `<path d="${d}M${x - 7} ${base - h * 0.1}H${x + 7}V${base}H${x - 7}Z" fill="${c}"/>`; };
  const row = (n, h, v, c, base) => Array.from({ length: n }, (_, i) => pine((i + 0.5) * 1600 / n + ((i * 73) % 41) - 20, h + ((i * 97) % v), c, base)).join('');
  const stars = c => Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 367) % 1600}" cy="${(i * 211) % 430}" r="${1 + i % 3 * 0.7}" fill="${c}" opacity="${0.3 + i % 4 * 0.2}"/>`).join('');
  const moon = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${c}" opacity=".07"/><circle cx="${x}" cy="${y}" r="${r * 1.45}" fill="${c}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><g fill="#06131f" opacity=".13"><circle cx="${x - r * 0.3}" cy="${y - r * 0.25}" r="${r * 0.22}"/><circle cx="${x + r * 0.35}" cy="${y + r * 0.1}" r="${r * 0.16}"/><circle cx="${x - r * 0.05}" cy="${y + r * 0.45}" r="${r * 0.13}"/></g>`;
  const eyes = (x, y) => `<path d="M${x} ${y}l20 7-14 6zM${x + 54} ${y}l-20 7 14 6z" fill="#ffc22e"/>`;
  const wrap = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><defs>${defs}</defs><rect width="1600" height="900" fill="url(#s)"/>${body}</svg>`;
  const reeds = Array.from({ length: 44 }, (_, i) => { const x = (i * 83) % 1600, h = 90 + (i * 57) % 130; return `<path d="M${x} 900Q${x + 6} ${900 - h * 0.6} ${x + (i % 5 - 2) * 9} ${900 - h}" stroke="#03130f" stroke-width="5" fill="none"/><ellipse cx="${x + (i % 5 - 2) * 9}" cy="${900 - h}" rx="6" ry="20" fill="#03130f"/>`; }).join('');
  const deadTree = (x, k) => `<g transform="translate(${x} 900) scale(${k} 1)" stroke="#03130f" fill="none" stroke-linecap="round"><path d="M0 0Q-14-220 10-420" stroke-width="34"/><path d="M2-230Q70-290 90-390M4-310Q-60-360-84-450M8-390Q40-450 34-520M90-330Q130-350 150-400" stroke-width="13"/></g>`;
  const wheel = Array.from({ length: 12 }, (_, i) => `<path d="M0 0V-128" stroke-width="9" transform="rotate(${i * 30})"/><path d="M-24-128H24" stroke-width="16" transform="rotate(${i * 30})"/>`).join('');
  const glow = (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="#4f8dff" opacity=".18"/><circle cx="${x}" cy="${y}" r="7" fill="#9cc4ff"/>`;
  return [
    wrap(sky('s', '#0c3357', '#0b5460', '#06202c'), stars('#cfefff') + moon(1310, 150, 62, '#dff3ff') + row(20, 330, 190, '#0b3b4b', 900) + row(13, 400, 260, '#06222f', 930) + eyes(330, 640) + row(9, 330, 200, '#030f18', 980)),
    wrap(sky('s', '#05323a', '#0e6b57', '#04231d'), stars('#c8ffe9') + moon(280, 170, 54, '#d6ffe9') + row(18, 190, 120, '#0a4a40', 690) + '<rect y="680" width="1600" height="220" fill="#06352e"/><path d="M90 730H520M300 770H760M860 720H1380M980 790H1500M180 830H640" stroke="#45e0b0" stroke-width="4" opacity=".35"/>' + deadTree(1330, 1) + deadTree(140, -1) + reeds),
    wrap(sky('s', '#0a1c3a', '#3c2a35', '#b4501a'), stars('#ffe3c0') + moon(1180, 190, 70, '#ffe0a0') + row(20, 170, 100, '#1b1a2c', 820) + `<g fill="#080b16"><path d="M980 900V430L1130 290L1280 430V900Z"/><path d="M1190 380V240H1235V420Z"/><path d="M940 440L1130 262L1320 440L1300 462L1130 304L960 462Z"/></g><g fill="#ff9a2e"><path d="M1060 500h46v60h-46zM1160 500h46v60h-46z" opacity=".9"/><path d="M1108 640h48v90h-48z" opacity=".5"/></g><g transform="translate(930 740)" stroke="#080b16" fill="none"><circle r="128" stroke-width="14"/><circle r="70" stroke-width="9"/>${wheel}</g>` + row(11, 200, 130, '#05070f', 960)),
    wrap(sky('s', '#0e2f6b', '#14538a', '#051a30'), stars('#dbe9ff') + moon(800, 190, 74, '#e6f0ff') + `<path d="M0 0H430L500 170L410 330L540 520L470 700L600 900H0Z" fill="#07203f"/><path d="M1600 0H1190L1110 200L1210 360L1070 560L1140 720L1010 900H1600Z" fill="#07203f"/><path d="M0 120L270 210L210 420L360 600L300 900H0Z" fill="#041327"/><path d="M1600 90L1350 240L1420 450L1270 640L1330 900H1600Z" fill="#041327"/>` + [[470, 540], [420, 350], [350, 620], [510, 730], [1130, 590], [1190, 390], [1260, 660], [1090, 740], [300, 480], [1390, 470]].map(p => glow(...p)).join('') + row(10, 130, 80, '#020a16', 930)),
    wrap(sky('s', '#071a2e', '#123c4a', '#0a2018'), stars('#fff3cf') + moon(800, 330, 250, '#ffd978') + row(20, 210, 120, '#08262b', 880) + `<path d="M520 900Q600 720 720 690Q830 660 930 720Q1060 760 1110 900Z" fill="#020a10"/><path d="M742 700Q736 640 758 596Q770 560 800 536Q806 500 826 476L846 428L858 462L905 424Q914 422 912 434L886 478Q874 500 868 520Q872 560 858 600Q862 650 872 694L846 698L836 640Q820 656 800 660Q806 682 812 700Z" fill="#020a10"/><path d="M752 690Q700 700 676 660Q668 640 680 628Q690 664 744 660Z" fill="#020a10"/>` + row(9, 250, 150, '#01060b', 990))
  ];
})();
