/* ===================== SaveManager: sloty, autozapis, eksport i import ===================== */
const SaveManager = (() => {
  const KEY = 'laurilomot_v1', { CONFIG: C, STATS, ALL, LOOK } = GameData; let mem = null, persistent = true;
  const blank = () => ({ v: 1, slots: Array(C.SLOTS).fill(null), hall: [], opt: { speed: 1, wear: false } });
  const int = (v, a, b, d = a) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : d;
  /* Każdy zapis, także wklejony z zewnątrz, przechodzi przez pełną kontrolę. */
  function clean(h) {
    if (!h || typeof h !== 'object' || !h.stats || typeof h.stats !== 'object') return null;
    const r = { name: String(h.name || 'Bezimienny').replace(/[<>&"'`]/g, '').slice(0, 18).trim() || 'Bezimienny', stats: {}, look: {}, gear: {}, wear: {}, bag: [], stock: {}, belt: [] };
    STATS.forEach(([k]) => r.stats[k] = int(h.stats[k], 1, C.STAT_MAX));
    Object.keys(LOOK).forEach(k => r.look[k] = int(h.look?.[k], 0, LOOK[k].length - 1));
    r.lvl = int(h.lvl, 1, C.MAX_LEVEL); r.xp = int(h.xp, 0, 1e6, 0); r.points = int(h.points, 0, 400, 0); r.gold = int(h.gold, 0, 9999999, 0);
    r.tier = int(h.tier, 0, 999, 0); r.wins = int(h.wins, 0, 1e6, 0); r.losses = int(h.losses, 0, 1e6, 0); r.seenEnd = !!h.seenEnd; r.arm = !!h.arm; r.rumor = int(h.rumor, 0, 1e6, 0);
    (Array.isArray(h.bag) ? h.bag : []).slice(0, 80).forEach(b => { const it = ALL[b?.id]; if (it && it.slot !== 'item') r.bag.push({ id: it.id, d: int(b.d, 0, 100, 100) }); });
    ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape'].forEach(s => { const it = Object.hasOwn(ALL, h.gear?.[s]) && ALL[h.gear[s]]; if (it && it.slot === s) { r.gear[s] = it.id; r.wear[s] = int(h.wear?.[s], 0, 100, 100); } });
    if (r.gear.shield && ALL[r.gear.weapon]?.hands === 2) { r.bag.push({ id: r.gear.shield, d: r.wear.shield }); delete r.gear.shield; delete r.wear.shield; }
    for (let i = 0; i < C.BELT; i++) { const id = h.belt?.[i]; r.belt.push(Object.hasOwn(ALL, id) && ALL[id].slot === 'item' ? id : null); }
    Object.entries(h.stock || {}).forEach(([id, n]) => { if (Object.hasOwn(ALL, id) && ALL[id].slot === 'item' && int(n, 0, 99, 0) > 0) r.stock[id] = int(n, 0, 99); });
    const d = CombatEngine.derive(r); r.hp = int(h.hp, 1, d.maxHp, d.maxHp); r.sta = int(h.sta, 0, d.maxSta, d.maxSta); r.at = int(h.at, 0, 9e15, Date.now());
    return r;
  }
  function load() {
    if (mem) return mem; mem = blank();
    try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); mem.slots = mem.slots.map((_, i) => clean(d.slots?.[i])); mem.hall = (Array.isArray(d.hall) ? d.hall : []).slice(-12).map(x => ({ name: String(x.name).replace(/[<>&"'`]/g, '').slice(0, 18), lvl: int(x.lvl, 1, 99), wins: int(x.wins, 0, 1e6, 0), tier: int(x.tier, 0, 999, 0) })); mem.opt = { speed: [1, 1.6, 2.5].includes(d.opt?.speed) ? d.opt.speed : 1, wear: !!d.opt?.wear }; } localStorage.setItem(KEY + '_t', '1'); localStorage.removeItem(KEY + '_t'); }
    catch (e) { persistent = false; console.warn('zapis', e); }
    return mem;
  }
  function flush() { try { localStorage.setItem(KEY, JSON.stringify(mem)); persistent = true; } catch (e) { persistent = false; } return persistent; }
  return {
    load, flush, clean, get persistent() { return persistent; }, get opt() { return load().opt; },
    save(slot, hero) { load(); hero.at = Date.now(); mem.slots[slot] = JSON.parse(JSON.stringify(hero)); return flush(); },
    get(slot) { const h = load().slots[slot]; return h ? clean(h) : null; },
    free() { return load().slots.findIndex(s => !s); },
    retire(slot) { const h = load().slots[slot]; if (h) { mem.hall.push({ name: h.name, lvl: h.lvl, wins: h.wins, tier: h.tier }); mem.hall = mem.hall.slice(-12); } mem.slots[slot] = null; return flush(); },
    export: h => JSON.stringify({ gra: 'laur-i-lomot', v: 1, hero: h }),
    import(txt) { if (txt.length > 50000) return null; try { const d = JSON.parse(txt.trim()); return d && d.gra === 'laur-i-lomot' ? clean(d.hero) : null; } catch (e) { return null; } }
  };
})();
