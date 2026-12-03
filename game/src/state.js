// state.js — the whole game state and how to start/reset it. One job: state.

// mulberry32: small deterministic RNG so screenshot states are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function slotRect(index) {
  // Plot area: x 24..856, y 76..660. 3x3 grid with gaps and a path row.
  const cols = 3, rows = 3;
  const x0 = 28, y0 = 84, w = 252, h = 158, gx = 22, gy = 20;
  const col = index % cols, row = Math.floor(index / cols);
  return {
    x: x0 + col * (w + gx), y: y0 + row * (h + gy),
    w, h, col, row,
  };
}

export function newGame(seed) {
  const rng = makeRng(seed || 20261203);
  const slots = [];
  for (let i = 0; i < 9; i++) {
    const r = slotRect(i);
    slots.push({
      index: i, x: r.x, y: r.y, w: r.w, h: r.h,
      col: r.col, row: r.row,
      traffic: [0.8, 1.0, 1.25][r.row],
      building: null,
    });
  }
  return {
    screen: 'title', // title | play | report | final | bankrupt
    seed: seed || 20261203,
    rng,
    day: 1,
    money: 600,
    todayRevenue: 0,
    todayExpenses: 0,
    todayVisitors: 0,
    todayServed: 0,
    todayTurnedAway: 0,
    weekRevenue: 0,
    weekExpenses: 0,
    weekVisitors: 0,
    history: [], // {day, event, revenue, expenses, net, visitors}
    timeInDay: 0,
    speed: 1,
    paused: false,
    soundOn: true,
    slots,
    customers: [],
    coins: [], // floating "+$12" popups
    staff: [], // {kind}
    selectedSlot: null,
    selectedBuild: null, // building key chosen in the palette
    showStaff: false,
    event: null,
    adBoostTomorrow: 0, // 0.4 when an advert was bought for tomorrow
    adBoostToday: 0,
    spawnAcc: 0,
    log: [], // ledger lines, newest first, max 6
    bestWeek: 0,
    report: null, // last day-end report {day, revenue, expenses, net, visitors}
    finalStars: 0,
    flash: 0, // screen flash timer for coin bursts
  };
}

export function resetGame(state, seed) {
  const fresh = newGame(seed || state.seed);
  fresh.bestWeek = state.bestWeek;
  Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 6) state.log.length = 6;
}

export function staffCount(state, kind) {
  return state.staff.filter((s) => s.kind === kind).length;
}

export function totalAppeal(state) {
  let sum = 0;
  for (const s of state.slots) {
    if (!s.building) continue;
    const def = s.building.def;
    sum += def.appeal + 2 * (s.building.level - 1);
  }
  return sum;
}

export function dailyWages(state) {
  let w = 0;
  for (const s of state.staff) w += s.kind === 'runner' ? 15 : 20;
  return w;
}

export function starRating(money, goal) {
  if (money >= goal) return 3;
  if (money >= goal * 0.6) return 2;
  if (money >= 0) return 1;
  return 0;
}
