// Rysunki symboli: własne SVG 120x120, klucze jak w Engine.SYMBOLS
const ART = (() => {
  const INK = '#43122b';
  const leaf = (x, y, r, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 0C6-14 24-16 36-6C28 8 10 10 0 0Z" fill="#4c9a3a"/><path d="M3-1Q18-5 31-5" stroke-width="2.5" fill="none"/></g>`;
  const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
  const berry = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3d5fc4"/><path d="M${x - r + 5} ${y + 4}A${r - 5} ${r - 5} 0 0 0 ${x + 6} ${y + r - 5}" stroke="#2a3f93" stroke-width="5" fill="none"/><path d="M${x - 7} ${y - 6}l5 3 2-6 3 6 6-2-3 5 4 4-6 1-1 5-4-4-5 2 1-6z" fill="#22306f" stroke-width="2"/>`;
  const seeds = [[44, 54], [60, 50], [76, 54], [36, 66], [52, 66], [68, 66], [84, 66], [46, 79], [60, 80], [74, 79], [54, 93], [67, 92]]
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3.4" fill="#ffe08a" stroke="none"/>`).join('');
  return {
    S: wrap(`
      <path d="M28 40Q20 46 20 58V98Q20 110 32 110H88Q100 110 100 98V58Q100 46 92 40Z" fill="#fff4f6"/>
      <path d="M24 56Q42 50 60 56T96 56V97Q96 106 87 106H33Q24 106 24 97Z" fill="#c4134a" stroke="none"/>
      <circle cx="40" cy="90" r="11" fill="#f2a22c" stroke-width="3"/><circle cx="80" cy="92" r="10" fill="#7d1f6a" stroke-width="3"/><circle cx="62" cy="98" r="7" fill="#ee5a7d" stroke-width="3"/>
      <rect x="36" y="60" width="48" height="23" rx="4" fill="#fff6dc" stroke-width="3"/>
      <path d="M60 79C50 72 50 65 55 65Q59 65 60 69Q61 65 65 65C70 65 70 72 60 79Z" fill="#d81e5b" stroke="none"/>
      <path d="M26 62V94" stroke="#fff" stroke-width="5" opacity=".7"/>
      <path d="M24 34L14 46Q22 50 29 45Q37 51 45 45Q52 51 60 45Q68 51 75 45Q83 51 91 45Q98 50 106 46L96 34Z" fill="#f6b93b"/>
      <path d="M26 34Q26 14 60 14T94 34Q60 42 26 34Z" fill="#ffd766"/>
      <path d="M42 18L37 36M60 14V38M78 18L83 36M30 25Q60 31 90 25" stroke="#d98a16" stroke-width="3" fill="none"/>
      <path d="M23 37Q60 46 97 37" stroke="#1f4fb5" stroke-width="5" fill="none"/>`),
    T: wrap(`
      <path d="M60 110C36 102 20 74 24 54Q28 36 46 38Q54 38 60 42Q66 38 74 38Q92 36 96 54C100 74 84 102 60 110Z" fill="#e8274b"/>
      <path d="M31 72Q38 92 56 102" stroke="#b01039" stroke-width="6" fill="none"/>${seeds}
      <path d="M60 40L40 52Q40 42 28 38Q42 30 52 31Q54 22 60 16Q66 22 68 31Q78 30 92 38Q80 42 80 52Z" fill="#4c9a3a"/>
      <path d="M60 26Q60 14 70 8" fill="none" stroke-width="5"/>`),
    G: wrap(`
      <path d="M60 24Q46 26 46 44Q45 56 34 66Q22 78 28 94Q36 111 60 110Q84 111 92 94Q98 78 86 66Q75 56 74 44Q74 26 60 24Z" fill="#f2cf3a"/>
      <path d="M88 76Q92 94 76 103Q66 108 58 107Q82 96 76 66Z" fill="#dd9a22" stroke="none"/>
      <path d="M50 46Q49 60 39 71" stroke="#fff6bd" stroke-width="6" fill="none"/>
      <circle cx="52" cy="86" r="1.6" fill="${INK}" stroke="none"/><circle cx="64" cy="78" r="1.6" fill="${INK}" stroke="none"/><circle cx="60" cy="96" r="1.6" fill="${INK}" stroke="none"/>
      <path d="M60 25Q58 14 64 7" fill="none" stroke-width="6"/>${leaf(63, 17, 8)}`),
    M: wrap(`
      <path d="M44 32C20 34 12 54 18 74Q26 98 50 98Q76 96 78 68Q78 34 44 32Z" fill="#f58a2c"/>
      <path d="M46 33Q30 50 36 76Q40 92 50 97" stroke="#c9580f" fill="none"/>
      <path d="M25 54Q24 66 29 76" stroke="#ffd09a" stroke-width="6" fill="none"/>
      <path d="M78 52Q108 52 108 80Q106 108 78 109Q50 107 50 80Q51 53 78 52Z" fill="#ffc168"/>
      <path d="M78 58Q102 59 102 80Q100 102 78 103Q56 101 56 80Q57 59 78 58Z" fill="#ff9f3f" stroke="none"/>
      <path d="M79 66Q92 70 91 82Q89 95 78 97Q67 93 67 81Q68 69 79 66Z" fill="#8a4a25" stroke-width="3"/>
      <path d="M76 73Q72 82 76 90" stroke="#c98352" stroke-width="3" fill="none"/>
      <path d="M45 32Q44 22 50 15" fill="none" stroke-width="5"/>${leaf(48, 24, 4)}`),
    J: wrap(`
      <path d="M60 38Q48 28 34 33Q16 41 19 68Q24 104 46 110Q54 111 60 107Q66 111 74 110Q96 104 101 68Q104 41 86 33Q72 28 60 38Z" fill="#8cc63f"/>
      <path d="M93 48Q99 86 74 105Q92 78 82 42Z" fill="#d9483b" stroke="none" opacity=".75"/>
      <path d="M30 50Q27 66 34 82" stroke="#e3f5b0" stroke-width="7" fill="none"/>
      <path d="M48 39Q60 47 72 39" fill="none"/><path d="M60 42Q59 24 52 13" fill="none" stroke-width="6"/>${leaf(58, 26, -8)}`),
    B: wrap(`${leaf(58, 38, -18, 1.15)}<g transform="matrix(-1 0 0 1 120 0)">${leaf(60, 38, -8, 1.15)}</g>
      ${berry(38, 62, 24)}${berry(83, 64, 23)}${berry(60, 88, 24)}`),
    R: wrap(`
      <path d="M62 40L78 106Q84 112 92 105L76 36Z" fill="#f08aa6"/><path d="M58 40L30 104Q34 113 44 110L70 42Z" fill="#e0416f"/><path d="M57 38L55 108Q62 114 69 108L70 38Z" fill="#f2668c"/>
      <path d="M62 50V102M52 62L39 99M76 54L85 98" stroke="#ffd0db" stroke-width="3" fill="none"/>
      <path d="M62 46Q40 52 30 42Q14 42 18 28Q16 14 32 16Q40 4 54 12Q66 2 78 12Q94 8 98 22Q110 32 98 41Q84 52 62 46Z" fill="#3f8f45"/>
      <path d="M62 45Q60 28 64 16M62 42Q46 36 34 26M64 42Q80 36 88 26" stroke="#a8d67c" stroke-width="3" fill="none"/>
      <path d="M44 84Q62 92 80 82" stroke="#1f4fb5" stroke-width="7" fill="none"/>`),
    P: wrap(`
      <circle cx="60" cy="60" r="54" fill="#fff" stroke="#1f4fb5" stroke-width="5"/>
      <circle cx="60" cy="60" r="46" fill="#bfe3f5" stroke="none"/>
      <g transform="rotate(-14 60 62)">
      <ellipse cx="50" cy="38" rx="13" ry="21" transform="rotate(-24 50 38)" fill="#fff"/><ellipse cx="72" cy="38" rx="13" ry="21" transform="rotate(20 72 38)" fill="#fff"/>
      <path d="M94 68L106 71L94 75Z" fill="${INK}"/>
      <ellipse cx="62" cy="70" rx="34" ry="22" fill="#ffc62e"/>
      <path d="M58 49Q64 70 58 91M73 50Q80 70 73 90" stroke-width="9" fill="none"/>
      <circle cx="34" cy="68" r="17" fill="#ffd968"/><circle cx="29" cy="66" r="3.4" fill="${INK}" stroke="none"/><circle cx="39" cy="66" r="3.4" fill="${INK}" stroke="none"/>
      <circle cx="24" cy="73" r="3" fill="#f08a6a" stroke="none"/><path d="M29 75Q34 79 39 75" stroke-width="3" fill="none"/>
      <path d="M28 52Q24 42 17 42M38 51Q38 41 32 36" stroke-width="3.5" fill="none"/></g>`)
  };
})();
