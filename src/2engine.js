/* ===================== CombatEngine: czysta logika walki (bez DOM) ===================== */
const CombatEngine = (() => {
  const { CONFIG: C, CLASSES, ACTIONS, ALL, EFFECTS } = GameData;
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const FIST = { id: 'fist', cls: 'fist', name: 'Gołe pięści', min: 2, max: 5, acc: 4, crit: 0, req: 0, reach: 12, hands: 1, weight: 0, bonus: {} };
  const wornMult = d => d == null ? 1 : d <= 0 ? .6 : d < 40 ? .8 : 1;

  /* src = {stats, gear:{slot:id}, lvl, wear?:{slot:0..100}} -> wartości pochodne */
  function derive(src) {
    const s = { ...src.stats }, g = src.gear || {}, wear = src.wear || {};
    let armor = 0, weight = 0;
    Object.entries(g).forEach(([slot, id]) => {
      const it = ALL[id]; if (!it) return;
      Object.entries(it.bonus || {}).forEach(([k, v]) => s[k] += v);
      weight += it.weight || 0;
      if (slot !== 'weapon') armor += (it.armor || 0) * wornMult(wear[slot]);
    });
    const w = ALL[g.weapon] || FIST, sh = w.hands === 2 ? null : ALL[g.shield];
    const cap = 14 + s.str * 3, over = weight > cap, miss = Math.max(0, (w.req || 0) - s.str), wm = wornMult(wear.weapon);
    const A = armor + s.def * 1.4;
    return {
      s, weapon: w, shield: sh, lvl: src.lvl, weight, cap, over, miss, armorRaw: armor,
      maxHp: Math.round(48 + s.vit * 9 + src.lvl * 6),
      maxSta: Math.round(50 + s.sta * 6 + src.lvl * 2),
      regen: Math.round(7 + s.sta * .8),
      move: clamp(Math.round((8 + s.agi * .35) * (over ? .65 : 1)), 4, 20),
      armor: Math.round(A), mit: Math.min(.7, A / (A + 85)),
      evade: s.agi * .8 + s.def * .5, acc: s.att * 1.5 + w.acc - miss * 4,
      dmgMul: (1 + s.str * .038) * wm * Math.max(.5, 1 - miss * .04), dmgAdd: s.str * .5,
      min: Math.round(w.min * (1 + s.str * .038) * wm * Math.max(.5, 1 - miss * .04) + s.str * .5),
      max: Math.round(w.max * (1 + s.str * .038) * wm * Math.max(.5, 1 - miss * .04) + s.str * .5),
      crit: clamp(4 + w.crit + s.agi * .35, 0, 45),
      block: sh ? clamp(Math.round(sh.block * wornMult(wear.shield) + s.def * .4), 0, 55) : 0,
      costMul: over ? 1.3 : 1, hazard: clamp(25 + s.agi * 3, 25, 92),
      discount: clamp(s.cha * .8, 0, 30), heal: clamp(5 + s.vit * .8, 5, 40)
    };
  }
  function fighter(src, side) {
    const d = derive(src);
    return { side, name: src.name, src, d, hp: clamp(src.hp ?? d.maxHp, 1, d.maxHp), sta: clamp(src.staNow ?? d.maxSta, 0, d.maxSta), x: side ? 70 : 30, fx: {}, belt: [...(src.belt || [])], ai: src.ai || { aggro: .9, taunt: .2, kite: .1, guard: .3, skill: .8 }, dealt: 0, crits: 0, hits: 0, swings: 0 };
  }
  const foeSource = f => ({ name: f.name, stats: GameData.spread(f.w, f.pts), gear: f.gear, lvl: f.lvl, belt: f.belt, ai: f.ai });

  function create(a, b, o = {}) {
    const R = rng(o.seed ?? (Math.random() * 2 ** 32)), B = { f: [fighter(a, 0), fighter(b, 1)], R, pit: !!o.pit, round: 1, turns: 0, over: false, winner: null, favor: 0 };
    B.favor = clamp(15 + B.f[0].d.s.cha, 0, 60);
    const i0 = B.f[0].d.s.agi + R() * 10, i1 = B.f[1].d.s.agi + R() * 10; B.cur = i0 >= i1 ? 0 : 1; B.first = B.cur;
    return B;
  }
  const foe = (B, f) => B.f[1 - f.side], dist = B => Math.abs(B.f[0].x - B.f[1].x);
  const dirOf = f => f.side ? -1 : 1;
  const zone = d => d <= 16 ? 'Blisko' : d <= 30 ? 'Średnio' : 'Daleko';
  const actDef = (f, id) => id === 'skill' ? { ...ACTIONS.skill, ...CLASSES[f.d.weapon.cls].skill } : ACTIONS[id];
  const cost = (f, id) => Math.round((actDef(f, id).cost || 0) * f.d.costMul);
  const reach = (f, id) => f.d.weapon.reach + (actDef(f, id).reach || 0);
  const moveLen = f => f.d.move * (f.fx.slow ? .5 : 1) * (f.fx.haste ? 1.5 : 1);

  function hitChance(B, f, id) {
    const t = foe(B, f), a = actDef(f, id); let h = a.hit + f.d.acc - t.d.evade;
    if (f.fx.demor) h -= 12; if (f.fx.haste) h += 8;
    if (t.fx.air) h -= 15; if (t.fx.haste) h -= 8; if (t.fx.slow) h += 8; if (t.fx.open) h += 10; if (t.fx.stun) h += 15;
    if (f.d.weapon.cls === 'spear' && dist(B) < 12) h -= 12;
    return Math.round(clamp(h, C.HIT_MIN, C.HIT_MAX));
  }
  function dmgScale(f, t, a) {
    const mit = t.d.mit * (1 - (a.pierce || 0));
    return 1.2 * (f.fx.demor ? .88 : 1) * (f.fx.weak ? .7 : 1) * (1 - mit) * (t.fx.guard && !a.breakG ? .55 : 1);
  }
  function preview(B, f, id) {
    const t = foe(B, f), a = actDef(f, id), k = a.mult * dmgScale(f, t, a), n = a.hits || 1, D = f.d;
    const rc = id === 'charge' ? f.d.weapon.reach + moveLen(f) * 2.2 : reach(f, id);
    return { hit: hitChance(B, f, id), min: Math.max(1, Math.round((D.weapon.min * D.dmgMul + D.dmgAdd) * k)) * n, max: Math.max(1, Math.round((D.weapon.max * D.dmgMul + D.dmgAdd) * k)) * n, crit: Math.round(D.crit + (a.crit || 0)), cost: cost(f, id), reach: Math.round(rc), dist: Math.round(dist(B)), inRange: dist(B) <= rc + .01, block: a.breakG ? 0 : blockPct(t), mit: Math.round(t.d.mit * (1 - (a.pierce || 0)) * 100) };
  }
  const blockPct = t => t.d.block ? clamp(t.d.block + (t.fx.guard ? 25 : 0), 0, 75) : 0;
  const tauntPct = (B, f) => Math.round(clamp(48 + (f.d.s.cha - foe(B, f).d.s.cha) * 3 + (f.side ? 0 : (B.favor - 40) * .2), 15, 92));

  /* Dlaczego akcja jest niedostępna (null = wolno) */
  function blocked(B, f, id, arg) {
    const a = actDef(f, id); if (!a) return 'Nieznana akcja.';
    if (id === 'item') { const it = ALL[f.belt[arg]]; return !it ? 'Pusta kieszeń pasa.' : null; }
    if (cost(f, id) > f.sta) return 'Za mało energii. Użyj gardy albo oddechu.';
    if (a.type === 'attack' && dist(B) > reach(f, id) + .01) return `Poza zasięgiem: dystans ${Math.round(dist(B))}, zasięg ${Math.round(reach(f, id))}.`;
    if ((id === 'fwd' || id === 'jump' || id === 'charge') && dist(B) <= C.GAP + .5) return 'Stoisz już twarzą w twarz z rywalem.';
    if (id === 'back' && (f.side ? f.x >= 97.5 : f.x <= 2.5)) return 'Za tobą jest już tylko mur.';
    return null;
  }

  const log = (ev, text, cls) => ev.push({ t: 'log', text, cls });
  function hurt(B, ev, f, n, kind) {
    n = Math.max(1, Math.round(n)); f.hp = Math.max(0, f.hp - n); foe(B, f).dealt += n;
    ev.push({ t: 'dmg', who: f.side, n, kind, hp: f.hp });
    if (f.hp <= 0 && !B.over) { B.over = true; B.winner = 1 - f.side; ev.push({ t: 'ko', who: f.side }); log(ev, `${f.name} pada na piach!`, 'big'); }
  }
  function addFx(B, ev, f, id, n) {
    if (f.hp <= 0) return;
    if (id === 'stun') { if (f.fx.stun || f.fx.steady) { ev.push({ t: 'text', who: f.side, text: 'ODPORNOŚĆ', kind: 'info' }); return; } }
    if ((id === 'bleed' || id === 'burn') && f.d.s.vit >= 12) n = Math.max(1, n - 1);
    f.fx[id] = Math.max(f.fx[id] || 0, n); ev.push({ t: 'fx', who: f.side, id });
    log(ev, `${f.name}: ${EFFECTS[id][0].toLowerCase()} (${n} t.)`, 'fx');
  }
  const cheer = (B, f, n) => { if (f.side === 0) B.favor = clamp(B.favor + n, 0, 100); else B.favor = clamp(B.favor - n * .3, 0, 100); };

  /* Ruch z obsługą dołu i murów. Nigdy nie zatrzymuje się w dole. */
  function shift(B, ev, f, to, kind) {
    const t = foe(B, f), from = f.x, [p0, p1] = C.PIT; let spikes = false, wall = false;
    to = f.side ? Math.max(to, t.x + C.GAP) : Math.min(to, t.x - C.GAP);
    if (kind === 'knock' && (to < 2 || to > 98)) wall = true;
    to = clamp(to, 2, 98);
    if (B.pit && from !== to) {
      const lo = Math.min(from, to), hi = Math.max(from, to);
      if (lo < p1 && hi > p0) {
        if (kind !== 'jump') spikes = true;
        if (to > p0 && to < p1) {
          const ahead = to > from ? p1 : p0, back = to > from ? p0 : p1;
          const ok = f.side ? ahead >= t.x + C.GAP : ahead <= t.x - C.GAP;
          to = ok ? ahead : back; if (!ok && kind !== 'jump' && kind !== 'knock') spikes = false;
        }
      }
    }
    f.x = to; ev.push({ t: 'move', who: f.side, from, to, kind });
    if (spikes || wall) {
      if (B.R() * 100 < f.d.hazard) { ev.push({ t: 'text', who: f.side, text: 'O WŁOS!', kind: 'info' }); log(ev, `${f.name} cudem omija kolce.`); }
      else { ev.push({ t: 'spikes', who: f.side }); log(ev, `${f.name} nadziewa się na kolce!`, 'bad'); hurt(B, ev, f, 4 + f.d.maxHp * .06, 'spikes'); addFx(B, ev, f, 'slow', 2); }
    }
  }
  function strike(B, ev, f, id) {
    const t = foe(B, f), a = actDef(f, id), D = f.d, n = a.hits || 1; let total = 0;
    for (let i = 0; i < n && !B.over; i++) {
      const h = hitChance(B, f, id), r = B.R() * 100; f.swings++;
      const sw = { t: 'swing', who: f.side, id, anim: id === 'skill' ? a.anim : id === 'charge' ? CLASSES[D.weapon.cls].anim : id === 'quick' && CLASSES[D.weapon.cls].anim !== 'punch' && D.weapon.cls !== 'maul' ? (D.weapon.cls === 'spear' || D.weapon.cls === 'dagger' ? 'thrust' : 'slash') : id === 'power' && CLASSES[D.weapon.cls].anim === 'slash' ? 'over' : CLASSES[D.weapon.cls].anim, heavy: id === 'power' || (id === 'skill' && n === 1), fast: id === 'quick' || n > 1 };
      ev.push(sw);
      if (a.low && t.fx.air) { sw.res = 'dodge'; log(ev, `${t.name} przeskakuje nad ciosem!`); cheer(B, t, 6); continue; }
      if (r >= h) { sw.res = r < h + t.d.evade * .8 + 5 ? 'dodge' : 'miss'; log(ev, sw.res === 'dodge' ? `${t.name} robi unik.` : `${f.name} pudłuje: ${a.name}.`); continue; }
      const crit = B.R() * 100 < D.crit + (a.crit || 0), bl = !a.breakG && B.R() * 100 < blockPct(t);
      let d = (D.weapon.min + B.R() * (D.weapon.max - D.weapon.min)) * D.dmgMul + D.dmgAdd;
      d *= a.mult * dmgScale(f, t, a) * (crit ? 1.7 : 1) * (bl ? .4 : 1); d = Math.max(1, Math.round(d)); total += d;
      sw.res = bl ? 'block' : crit ? 'crit' : 'hit'; sw.metal = t.d.armorRaw >= 10; f.hits++; if (crit) { f.crits++; cheer(B, f, 12); } else cheer(B, f, a.mult > 1.4 ? 6 : 3);
      log(ev, `${f.name}: ${a.name} ${bl ? 'w tarczę' : 'trafia'} za ${d}${crit ? ' (KRYTYK!)' : ''}.`, f.side ? 'bad' : 'good');
      hurt(B, ev, t, d, sw.res); if (B.over) break;
      if (!bl) {
        if (a.bleed && B.R() * 100 < a.bleed) addFx(B, ev, t, 'bleed', 3);
        if (a.stun && B.R() * 100 < a.stun - t.d.s.vit * .5) addFx(B, ev, t, 'stun', 1);
        if (D.weapon.cls === 'maul' && id !== 'skill' && B.R() < .08) addFx(B, ev, t, 'stun', 1);
      }
      const kb = (a.knock || 0) + (a.knock ? D.s.str * .15 - t.d.weight * .08 : 0);
      if (kb > 1 && i === n - 1) shift(B, ev, t, t.x + dirOf(f) * kb * (bl ? .5 : 1), 'knock');
    }
    return total;
  }
  function spell(B, ev, f, it) {
    const t = foe(B, f), D = f.d;
    ev.push({ t: 'cast', who: f.side, spell: it.spell });
    const h = clamp(92 - t.d.s.agi * .5 + D.s.cha * .5 - (t.fx.air ? 10 : 0), 40, 97);
    if (B.R() * 100 >= h) { ev.push({ t: 'text', who: 1 - f.side, text: 'UNIK!', kind: 'info' }); log(ev, `${t.name} unika zaklęcia.`); return; }
    cheer(B, f, 7);
    if (it.max) { let d = it.min + B.R() * (it.max - it.min) + D.lvl * 1.6 + D.s.cha * .6; d *= it.pierce ? 1 : 1 - t.d.mit * .6; if (t.fx.guard) d *= .75; log(ev, `${it.name} rani: ${t.name}, ${Math.round(d)}.`, f.side ? 'bad' : 'good'); hurt(B, ev, t, d, it.spell); }
    if (B.over) return;
    if (it.burn) addFx(B, ev, t, 'burn', it.burn); if (it.weak) addFx(B, ev, t, 'weak', it.weak + 1); if (it.slow) addFx(B, ev, t, 'slow', it.slow + 1);
    if (it.knock) shift(B, ev, t, t.x + dirOf(f) * it.knock, 'knock');
  }
  function heal(ev, f, n, res) { n = Math.round(n); if (res === 'sta') f.sta = Math.min(f.d.maxSta, f.sta + n); else f.hp = Math.min(f.d.maxHp, f.hp + n); ev.push({ t: 'heal', who: f.side, n, res }); }

  function act(B, f, id, arg) {
    const ev = [], t = foe(B, f), a = actDef(f, id), why = blocked(B, f, id, arg);
    if (why) return null;
    const pay = cost(f, id), m = moveLen(f), dir = dirOf(f); f.sta -= pay;
    if (pay) ev.push({ t: 'sta', who: f.side });
    if (id === 'fwd') shift(B, ev, f, f.x + dir * m, 'step');
    else if (id === 'back') { shift(B, ev, f, f.x - dir * m, 'back'); cheer(B, f, -4); }
    else if (id === 'jump') { shift(B, ev, f, f.x + dir * m * 1.5, 'jump'); addFx(B, ev, f, 'air', 1); cheer(B, f, 4); }
    else if (id === 'charge') { const stop = t.x - dir * Math.max(C.GAP, f.d.weapon.reach - 2), want = f.x + dir * m * 2.2; shift(B, ev, f, dir > 0 ? Math.max(f.x, Math.min(want, stop)) : Math.min(f.x, Math.max(want, stop)), 'charge'); if (!B.over && dist(B) <= f.d.weapon.reach + .01) strike(B, ev, f, 'charge'); else if (!B.over) log(ev, `${f.name} szarżuje, ale nie dobiega.`); }
    else if (a.type === 'attack') {
      if (a.lunge && dist(B) > f.d.weapon.reach - 2) shift(B, ev, f, t.x - dir * Math.max(C.GAP, f.d.weapon.reach - 2), 'lunge');
      if (!B.over) strike(B, ev, f, id);
    }
    else if (id === 'defend') { addFx(B, ev, f, 'guard', 1); heal(ev, f, f.d.maxSta * .22, 'sta'); }
    else if (id === 'rest') { heal(ev, f, f.d.maxSta * .45, 'sta'); addFx(B, ev, f, 'open', 1); log(ev, `${f.name} łapie oddech.`); cheer(B, f, -3); }
    else if (id === 'taunt') {
      const p = tauntPct(B, f), r = B.R() * 100; ev.push({ t: 'taunt', who: f.side, line: GameData.TAUNTS[Math.floor(B.R() * GameData.TAUNTS.length)], ok: r < p });
      if (r < p) { const dr = Math.min(t.sta, Math.round(8 + f.d.s.cha * .8)); t.sta -= dr; const eg = Math.round(1 + f.d.s.cha * .6); log(ev, `Okrzyk działa! ${t.name} traci ${dr} energii i ${eg} zdrowia (urażona duma).`, f.side ? 'bad' : 'good'); ev.push({ t: 'sta', who: t.side }); hurt(B, ev, t, eg, 'ego'); addFx(B, ev, t, 'demor', 3); if (r < p * .22 + f.d.s.cha * .3) addFx(B, ev, t, 'stun', 1); cheer(B, f, 9); }
      else { log(ev, `${t.name} tylko ziewa.`); ev.push({ t: 'text', who: 1 - f.side, text: 'ZIEW', kind: 'info' }); cheer(B, f, -5); }
    }
    else if (id === 'item') {
      const it = ALL[f.belt[arg]]; f.belt[arg] = null; f.used = (f.used || 0) + 1; log(ev, `${f.name} używa: ${it.name}.`);
      if (it.kind === 'scroll') spell(B, ev, f, it);
      else {
        ev.push({ t: 'drink', who: f.side, col: it.col });
        if (it.kind === 'heal') heal(ev, f, it.flat + f.d.maxHp * it.heal, 'hp');
        if (it.kind === 'sta') heal(ev, f, f.d.maxSta * it.sta, 'sta');
        if (it.kind === 'cleanse') { ['bleed', 'burn', 'weak', 'demor', 'slow'].forEach(k => delete f.fx[k]); heal(ev, f, 8, 'hp'); }
        if (it.kind === 'haste') addFx(B, ev, f, 'haste', 5);
      }
    }
    return ev;
  }
  function beginTurn(B) {
    const f = B.f[B.cur], ev = []; B.turns++;
    if (B.round >= C.BORED_ROUND) { log(ev, 'Znudzony tłum rzuca pomidorami!', 'bad'); ev.push({ t: 'tomato', who: f.side }); hurt(B, ev, f, f.d.maxHp * (.03 + .01 * (B.round - C.BORED_ROUND)), 'tomato'); }
    delete f.fx.guard; delete f.fx.air; delete f.fx.open;
    for (const k of ['bleed', 'burn']) if (f.fx[k] && !B.over) { log(ev, `${f.name}: ${EFFECTS[k][0].toLowerCase()} boli.`, 'fx'); hurt(B, ev, f, 2 + f.d.maxHp * .035, k); }
    const stun = !!f.fx.stun && !B.over;
    Object.keys(f.fx).forEach(k => { if (--f.fx[k] <= 0) delete f.fx[k]; });
    if (!B.over && B.turns > 2) f.sta = Math.min(f.d.maxSta, f.sta + f.d.regen);
    ev.push({ t: 'sta', who: f.side });
    if (stun) { f.fx.steady = 2; ev.push({ t: 'text', who: f.side, text: 'OGŁUSZENIE!', kind: 'stun' }); log(ev, `${f.name} widzi gwiazdki i traci turę.`, 'fx'); }
    return { ev, skip: stun };
  }
  function endTurn(B) { B.cur = 1 - B.cur; if (B.cur === B.first) B.round++; }

  /* ---------- AI: ocena użyteczności każdej akcji ---------- */
  function choose(B, f) {
    const t = foe(B, f), p = f.ai, d = dist(B), c = [], hpR = f.hp / f.d.maxHp, stR = f.sta / f.d.maxSta, own = f.d.weapon.reach, R = B.R;
    const ok = (id, arg) => !blocked(B, f, id, arg), add = (id, s, arg) => { if (ok(id, arg)) c.push({ id, arg, s: s * (1 + (R() - .5) * (1.3 - p.skill)) }); };
    const pitAhead = B.pit && (f.side ? f.x >= C.PIT[1] && t.x <= C.PIT[0] : f.x <= C.PIT[0] && t.x >= C.PIT[1]);
    for (const id of ['quick', 'normal', 'power', 'skill']) {
      if (!ok(id)) continue; const v = preview(B, f, id), a = actDef(f, id), avg = (v.min + v.max) / 2 * v.hit / 100 * (1 - v.block * .006);
      let s = avg / Math.max(20, t.d.maxHp) * 260; if (v.min >= t.hp) s += 45 * v.hit / 100;
      s -= v.cost / Math.max(20, f.sta) * 12; if (a.stun && !t.fx.stun && !t.fx.steady) s += a.stun * .2; if (a.bleed && !t.fx.bleed) s += a.bleed * .12;
      add(id, (s + 10) * (.6 + p.aggro * .5));
    }
    if (d > own) {
      const cheap = cost(f, 'quick'), v = preview(B, f, 'charge');
      add('fwd', (pitAhead ? 9 : 24) * p.aggro * (stR < .2 ? .3 : 1));
      if (v.inRange) add('charge', (16 + (v.min + v.max) / 2 * v.hit / 100 / t.d.maxHp * 240) * (f.sta > v.cost + cheap ? 1 : .5) * (pitAhead && p.skill > .5 ? .5 : 1));
      add('jump', pitAhead ? 32 : 9);
    }
    if (p.kite && d < own - 6 && t.d.weapon.reach < own && (f.side ? f.x < 88 : f.x > 12) && stR > .25 && !(f.lastBack > B.round - 3)) add('back', 30 * p.kite);
    if (hpR < .3 && f.sta < 12 && d < 20) add('back', 14);
    add('defend', (hpR < .5 ? 12 : 5) * (.5 + p.guard) + (stR < .25 ? 22 : 0) + (f.fx.slow && d > own ? 3 : 0));
    add('rest', stR < .2 ? 24 + (d > 25 ? 12 : 0) : stR < .45 && d > 30 ? 14 : 0.5);
    if (!t.fx.demor) add('taunt', (d > own ? 17 : 11) * p.taunt * 1.6 * tauntPct(B, f) / 60 + (t.hp / t.d.maxHp < .35 ? 5 * p.taunt : 0));
    f.belt.forEach((id, i) => {
      const it = ALL[id]; if (!it) return;
      if (it.kind === 'heal' && hpR < .42) add('item', 46 + (1 - hpR) * 40, i);
      if (it.kind === 'sta' && stR < .25) add('item', 34, i);
      if (it.kind === 'cleanse' && (f.fx.bleed > 1 || f.fx.burn > 1 || f.fx.weak > 1)) add('item', 20, i);
      if (it.kind === 'haste' && !f.fx.haste && B.round > 1) add('item', 16, i);
      if (it.kind === 'scroll') { if (it.spell === 'curse' ? !t.fx.weak && d < 40 : true) add('item', p.caster ? 34 : 22, i); }
    });
    if (!c.length) return { id: 'rest' };
    c.sort((a, b) => b.s - a.s); if (c[0].id === 'back') f.lastBack = B.round;
    return c[0];
  }
  /* Szybka symulacja bez animacji (panel balansu i testy) */
  function simulate(a, b, o) { const B = create(a, b, o); let guard = 0; while (!B.over && guard++ < 400) { const { skip } = beginTurn(B); if (B.over) break; if (!skip) { const f = B.f[B.cur], m = choose(B, f); if (!act(B, f, m.id, m.arg)) act(B, f, 'rest'); } if (!B.over) endTurn(B); } return B; }

  return { derive, fighter, foeSource, create, blocked, preview, act, beginTurn, endTurn, choose, simulate, dist, zone, actDef, cost, reach, hitChance, tauntPct, blockPct, moveLen, rng, FIST };
})();
