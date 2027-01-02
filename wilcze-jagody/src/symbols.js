// Rysunki symboli: własne SVG 120x120, klucze jak w Engine.SYMBOLS
const ART = (() => {
  const rad = (id, stops, at = 'cx=".38" cy=".3" r=".8"') => `<radialGradient id="${id}" ${at}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  const lin = (id, a, b) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const LEAF = lin('lf', '#7bf09a', '#0b6b47');
  const wrap = (glow, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><defs>${LEAF}${rad('glow', [[0.3, glow, 0.5], [1, glow, 0]], 'cx=".5" cy=".5" r=".5"')}${defs}</defs><circle cx="60" cy="62" r="59" fill="url(#glow)"/>${body}</svg>`;
  const leaf = (x, y, r, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 0C4-16 24-22 44-10C34 8 12 12 0 0Z" fill="url(#lf)"/><path d="M2-1Q20-9 40-9" stroke="#04382a" stroke-width="2" fill="none"/><path d="M8-6Q20-15 34-13" stroke="#d8ffe0" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
  const stem = d => `<path d="${d}" stroke="#2c1a10" stroke-width="7" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#a8743c" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const shine = (x, y, rx, ry, r) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="#fff" opacity=".78"/>`;
  const poly = list => list.map(([p, f]) => `<path d="M${p}Z" fill="${f}" stroke="${f}" stroke-width=".6"/>`).join('');

  // Wilk: połowa pyska z płaskich faset, druga to odbicie
  const half = poly([
    ['20 4L12 50L44 38L42 22', '#4d7fa8'], ['23 17L19 45L37 35', '#071523'], ['42 22L44 38L60 44L60 30', '#a9cfe6'],
    ['12 50L44 38L40 58L22 64', '#2f5b82'], ['44 38L60 44L60 68L40 58', '#d9eef8'],
    ['12 50L4 68L16 70L10 83L24 83L22 97L40 90L40 58L22 64', '#1c3c5c'], ['40 58L22 64L24 83L40 90L46 76', '#47789f'],
    ['60 68L48 66L44 86L50 102L60 104', '#f2fbff'], ['46 74L40 90L50 102L46 86', '#7eacc9'],
    ['60 86L49 84L51 93L60 99', '#05101c'], ['50 102L60 104L60 117L52 113', '#2f5b82'], ['49 101L53 112L57 103', '#fff']
  ]) + `<path d="M28 57L53 67L46 72L36 70Z" fill="#05101c"/><path d="M33 60.5L50 67L44 70L37 68Z" fill="#ffc22e"/><circle cx="43.5" cy="66" r="2.2" fill="#05101c"/>`;

  const arils = [[46, 62, 0], [57, 58, 20], [68, 60, 50], [41, 73, -20], [52, 71, 0], [63, 70, 20], [74, 71, 50], [47, 84, -10], [58, 82, 10], [69, 82, 30], [57, 93, 0]]
    .map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="5.6" ry="6.8" fill="url(#ar)"/><ellipse cx="-1.8" cy="-2.6" rx="1.5" ry="2.2" fill="#fff" opacity=".9"/></g>`).join('');

  const berry = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#be)"/><path d="M${x - r * 0.7} ${y + r * 0.45}A${r * 0.84} ${r * 0.84} 0 0 0 ${x + r * 0.8} ${y + r * 0.2}" stroke="#6fe0ff" stroke-width="3" fill="none" opacity=".75" stroke-linecap="round"/>${shine(x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.17, -35)}`;
  const calyx = (x, y, k, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">${[0, 72, 144, 216, 288].map(a => `<path d="M-8-8Q-9-26 0-34Q9-26 8-8Z" transform="rotate(${a})" fill="url(#lf)" stroke="#04382a" stroke-width="1.5"/>`).join('')}</g>`;

  const drupes = [[60, 104], [47, 97], [73, 97], [38, 84], [53, 86], [68, 86], [82, 84], [32, 69], [46, 72], [60, 73], [75, 72], [88, 69], [34, 54], [49, 57], [64, 57], [79, 56], [88, 54], [43, 44], [58, 43], [74, 43]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="url(#dr)"/><circle cx="${x - 3}" cy="${y - 4}" r="2.3" fill="#fff" opacity=".85"/>`).join('');

  return {
    W: wrap('#2fa8ff', '', `<g>${half}</g><g transform="matrix(-1 0 0 1 120 0)">${half}</g><path d="M60 46L63 56L60 66L57 56Z" fill="#ffc22e"/>`),
    N: wrap('#ff3b5c', rad('po', [[0, '#ff8a7a'], [0.35, '#e01f3f'], [1, '#5c0416']]) + rad('ar', [[0, '#ff9aa8'], [0.45, '#ff1744'], [1, '#8e0020']]) + lin('pc', '#ff7a5c', '#a30f2b'), `
      <path d="M44 32L36 7L50 16L60 3L70 16L84 7L76 32Z" fill="url(#pc)"/><path d="M50 27L47 17L56 21L60 12L64 21L73 17L70 27Z" fill="#5c0416"/>
      <circle cx="60" cy="69" r="45" fill="url(#po)"/>
      <path d="M58 46Q76 46 84 62Q88 80 74 94Q60 108 46 98Q32 84 34 66Q40 48 58 46Z" fill="#ffe2b0"/>
      <path d="M58 50Q74 50 80 63Q84 78 71 91Q59 103 48 94Q37 82 38 67Q43 52 58 50Z" fill="#4a0212"/>${arils}
      ${shine(31, 48, 11, 5, -48)}<path d="M92 94Q104 80 101 60" stroke="#ff9aa8" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>`),
    G: wrap('#d9e021', rad('pe', [[0, '#fffbb0'], [0.35, '#f5d21a'], [0.75, '#c98a05'], [1, '#6a3b00']], 'cx=".36" cy=".52" r=".72"'), `
      ${stem('M61 24Q59 13 66 6')}<path d="M61 20Q46 21 45 42Q44 55 32 66Q19 80 26 97Q35 115 61 114Q87 115 95 97Q101 80 88 66Q77 55 76 42Q75 21 61 20Z" fill="url(#pe)"/>
      ${shine(41, 76, 6, 15, 24)}${shine(54, 36, 3.6, 9, 12)}<path d="M70 108Q90 104 92 84" stroke="#fff3a0" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>${leaf(64, 18, 12)}`),
    M: wrap('#ff8a1e', rad('ap', [[0, '#ffd98a'], [0.4, '#ff8a1e'], [1, '#8f2a00']]) + rad('fl', [[0, '#ffe9a8'], [0.6, '#ffb02e'], [1, '#e8740a']], 'cx=".5" cy=".5" r=".55"') + rad('pi', [[0, '#d98f52'], [1, '#4a1d08']]), `
      ${stem('M42 30Q40 20 46 12')}<circle cx="46" cy="62" r="36" fill="url(#ap)"/><path d="M44 28Q30 46 37 74" stroke="#a63c00" stroke-width="3" fill="none" opacity=".7"/>${shine(27, 50, 5, 11, 24)}${leaf(46, 22, 4)}
      <circle cx="80" cy="80" r="33" fill="#8f2a00"/><circle cx="79" cy="79" r="31" fill="url(#fl)"/>
      <path d="M80 60Q95 65 95 81Q92 97 80 99Q67 95 65 81Q66 64 80 60Z" fill="url(#pi)"/><path d="M79 67Q72 80 79 92M86 70Q82 80 87 89" stroke="#2f1003" stroke-width="2" fill="none"/>${shine(62, 64, 3, 8, 38)}`),
    J: wrap('#6dff3b', rad('gr', [[0, '#eaffb0'], [0.35, '#7be01e'], [0.78, '#1f8a1a'], [1, '#063d12']]), `
      ${stem('M60 36Q60 20 53 9')}<path d="M60 35Q46 24 31 30Q11 40 15 69Q21 106 45 113Q54 114 60 110Q66 114 75 113Q99 106 105 69Q109 40 89 30Q74 24 60 35Z" fill="url(#gr)"/>
      <path d="M44 36Q60 48 76 36Q68 42 60 42Q52 42 44 36Z" fill="#063d12"/>${shine(31, 54, 6, 15, 20)}${shine(40, 38, 5, 2.6, -18)}<path d="M84 102Q99 90 99 66" stroke="#d8ff8a" stroke-width="3.5" fill="none" opacity=".7" stroke-linecap="round"/>${leaf(58, 25, -6)}`),
    B: wrap('#3a6bff', rad('be', [[0, '#8fa8ff'], [0.3, '#2b3fc4'], [0.75, '#0b1157'], [1, '#02041f']]), `
      <path d="M60 4Q58 24 36 44M60 14Q66 28 86 46M60 10Q62 40 60 68" stroke="#1f8a5a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      ${calyx(34, 58, 0.95, 10)}${calyx(87, 60, 0.95, -10)}${calyx(60, 88, 0.95, 0)}${berry(34, 60, 20)}${berry(87, 62, 20)}${berry(60, 90, 21)}`),
    A: wrap('#ff2fa0', rad('dr', [[0, '#ffb3dc'], [0.4, '#ff2f93'], [1, '#7a0048']]), `
      <path d="M60 32Q28 34 26 62Q30 100 60 113Q90 100 94 62Q92 34 60 32Z" fill="#6a003f"/>${drupes}
      ${[-62, -30, 0, 30, 62].map(a => `<path d="M-6 0Q-8-20 0-30Q8-20 6 0Z" transform="translate(60 34) rotate(${a + 180}) scale(1 .95)" fill="url(#lf)" stroke="#04382a" stroke-width="1.5"/>`).join('')}${stem('M60 32Q59 18 66 8')}`),
    K: wrap('#ffd24a', rad('mo', [[0, '#fffdf0'], [0.55, '#ffe69a'], [1, '#c98a1a']]), `
      <circle cx="60" cy="60" r="55" fill="#06182b"/><circle cx="60" cy="60" r="55" fill="none" stroke="#ffc22e" stroke-width="4"/><circle cx="60" cy="60" r="49.5" fill="none" stroke="#25e6c8" stroke-width="1.6"/>
      <circle cx="60" cy="56" r="37" fill="url(#mo)"/>
      <g fill="#c99a3c" opacity=".5"><circle cx="46" cy="46" r="8"/><circle cx="73" cy="38" r="5"/><circle cx="77" cy="58" r="7"/><circle cx="56" cy="68" r="5"/><circle cx="39" cy="64" r="4"/></g>
      <path d="M12 86Q26 76 36 82L40 66L44 80L50 84L55 60L60 84L66 80L71 68L75 82Q92 74 108 86Q94 109 60 109.500Q26 109 12 86Z" fill="#04101d"/>
      <path d="M20 87Q60 76 100 87" stroke="#25e6c8" stroke-width="1.6" fill="none" opacity=".6"/>`)
  };
})();
