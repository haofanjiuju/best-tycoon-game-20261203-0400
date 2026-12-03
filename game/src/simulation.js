// simulation.js — the economy: days, visitors, service, money. One job: rules.
import {
  ADVERT_COST, BUILDINGS, DAILY_RENT, DAY_LENGTH_SECONDS, DAYS_TOTAL,
  EVENTS, MAX_CUSTOMERS, MAX_STAFF, STAFF, buildingAppeal, buildingPrice,
  serviceCapacity, serviceTimeSeconds, upgradeCost,
} from './config.js';
import { addLog, dailyWages, pickFrom, staffCount, starRating, totalAppeal } from './state.js';

export const GATE = { x: 440, y: 692 }; // where customers enter / leave

export function startDay(state) {
  state.event = pickFrom(state.rng, EVENTS);
  state.timeInDay = 0;
  state.todayRevenue = 0;
  state.todayExpenses = 0;
  state.todayVisitors = 0;
  state.todayServed = 0;
  state.todayTurnedAway = 0;
  state.adBoostToday = state.adBoostTomorrow;
  state.adBoostTomorrow = 0;
  state.spawnAcc = 1; // first visitor arrives right away — no dead opening
  state.screen = 'play';
  addLog(state, `Day ${state.day} — ${state.event.name}: ${state.event.desc}`);
}

export function startGame(state) {
  state.money = 600;
  state.day = 1;
  state.weekRevenue = 0;
  state.weekExpenses = 0;
  state.weekVisitors = 0;
  state.history = [];
  state.customers = [];
  state.coins = [];
  state.staff = [];
  for (const s of state.slots) s.building = null;
  startDay(state);
}

// --- player actions ---------------------------------------------------------

export function canAfford(state, amount) {
  return state.money >= amount;
}

export function buildOnSlot(state, slotIndex, key) {
  const slot = state.slots[slotIndex];
  const def = BUILDINGS[key];
  if (!slot || slot.building || !def) return 'That plot is taken.';
  if (state.money < def.cost) return 'Not enough money for that.';
  state.money -= def.cost;
  slot.building = {
    def, level: 1, earned: 0, served: 0,
    queue: [], serving: [],
  };
  state.selectedSlot = slotIndex;
  addLog(state, `Built ${def.name} for $${def.cost} (plot ${slotIndex + 1})`);
  return null;
}

export function upgradeBuilding(state, slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot || !slot.building) return 'Nothing to upgrade.';
  const b = slot.building;
  if (b.level >= 3) return 'Already at max level.';
  const cost = upgradeCost(b.def, b.level);
  if (state.money < cost) return 'Not enough money to upgrade.';
  state.money -= cost;
  b.level += 1;
  addLog(state, `${b.def.name} upgraded to level ${b.level} for $${cost}`);
  return null;
}

export function sellBuilding(state, slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot || !slot.building) return 'Nothing to sell.';
  const b = slot.building;
  const refund = Math.round(b.def.cost * (0.5 + 0.15 * (b.level - 1)));
  state.money += refund;
  addLog(state, `Sold ${b.def.name} for $${refund}`);
  slot.building = null;
  return null;
}

export function hireStaff(state, kind) {
  const def = STAFF[kind];
  if (!def) return 'Unknown staff.';
  if (state.staff.length >= MAX_STAFF) return 'Staff is full (max 3).';
  if (state.money < def.hire) return 'Not enough money to hire.';
  state.money -= def.hire;
  state.staff.push({ kind });
  addLog(state, `Hired a ${def.name} for $${def.hire} (+$${def.wage}/day)`);
  return null;
}

export function buyAdvert(state) {
  if (state.adBoostTomorrow > 0) return 'Advert already running for tomorrow.';
  if (state.money < ADVERT_COST) return 'Not enough money to advertise.';
  state.money -= ADVERT_COST;
  state.adBoostTomorrow = 0.4;
  addLog(state, `Advert bought for $${ADVERT_COST}: +40% visitors tomorrow`);
  return null;
}

// --- the day tick -----------------------------------------------------------

function arrivalRate(state) {
  const appeal = totalAppeal(state);
  if (appeal === 0) return 0.05; // a trickle even with an empty market
  let rate = 0.22 + appeal * 0.055;
  rate *= state.event ? state.event.mult : 1;
  rate *= 1 + state.adBoostToday;
  rate *= 1 + 0.25 * staffCount(state, 'barker');
  return rate;
}

function pickBuildingFor(state, rng) {
  const open = state.slots.filter((s) => s.building);
  if (open.length === 0) return null;
  let total = 0;
  const weights = open.map((s) => {
    const w = buildingAppeal(s.building.def, s.building.level) * s.traffic
      * (s.building.def.food && state.event && state.event.key === 'foodfair' ? 1.6 : 1);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < open.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return open[i];
  }
  return open[open.length - 1];
}

function spawnCustomer(state) {
  const slot = pickBuildingFor(state, state.rng);
  const c = {
    x: GATE.x + (state.rng() * 80 - 40),
    y: GATE.y,
    tx: GATE.x, ty: GATE.y,
    state: 'walk', // walk | queue | served | leave | angry
    slot: slot ? slot.index : -1,
    wait: 0,
    patience: 14 + state.rng() * 8,
    color: ['#ffd166', '#ef8354', '#8ecae6', '#90be6d', '#f9c74f', '#f3722c', '#43aa8b'][Math.floor(state.rng() * 7)],
    speed: 140 + state.rng() * 60,
    bob: state.rng() * Math.PI * 2,
  };
  if (slot) {
    c.tx = slot.x + slot.w / 2 + (state.rng() * 60 - 30);
    c.ty = slot.y + slot.h + 14;
  }
  state.customers.push(c);
  state.todayVisitors += 1;
  state.weekVisitors += 1;
}

function moveToward(c, dt) {
  const dx = c.tx - c.x, dy = c.ty - c.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) { c.x = c.tx; c.y = c.ty; return true; }
  const step = Math.min(d, c.speed * dt);
  c.x += (dx / d) * step;
  c.y += (dy / d) * step;
  c.bob += dt * 10;
  return false;
}

function serveTick(state, dt) {
  const runners = staffCount(state, 'runner');
  for (const slot of state.slots) {
    const b = slot.building;
    if (!b) continue;
    // pull from queue into service
    while (b.serving.length < serviceCapacity(b.level) && b.queue.length > 0) {
      const c = b.queue.shift();
      b.serving.push({ customer: c, t: serviceTimeSeconds(b.level, runners) });
    }
    // advance service
    for (let i = b.serving.length - 1; i >= 0; i--) {
      const s = b.serving[i];
      s.t -= dt;
      if (s.t <= 0) {
        b.serving.splice(i, 1);
        const price = buildingPrice(b.def, b.level);
        state.money += price;
        state.todayRevenue += price;
        state.weekRevenue += price;
        b.earned += price;
        b.served += 1;
        state.todayServed += 1;
        const c = s.customer;
        c.state = 'served';
        c.tx = GATE.x + (state.rng() * 60 - 30);
        c.ty = GATE.y;
        state.coins.push({
          x: slot.x + slot.w / 2, y: slot.y + 18,
          text: `+$${price}`, t: 0, life: 1.1,
        });
      }
    }
  }
}

function customersTick(state, dt) {
  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    if (c.state === 'walk') {
      if (moveToward(c, dt)) {
        if (c.slot < 0) { state.customers.splice(i, 1); continue; }
        const slot = state.slots[c.slot];
        const b = slot.building;
        if (!b) { c.state = 'leave'; c.tx = GATE.x; c.ty = GATE.y; continue; }
        if (b.queue.length >= 4) {
          c.state = 'angry';
          c.tx = GATE.x; c.ty = GATE.y;
          state.todayTurnedAway += 1;
          continue;
        }
        c.state = 'queue';
        b.queue.push(c);
        // queue spot: spread along the front of the building
        const qi = b.queue.length - 1;
        c.tx = slot.x + 26 + qi * 44;
        c.ty = slot.y + slot.h + 14;
      }
    } else if (c.state === 'queue') {
      moveToward(c, dt);
      c.wait += dt;
      if (c.wait > c.patience) {
        const slot = state.slots[c.slot];
        if (slot.building) {
          const qi = slot.building.queue.indexOf(c);
          if (qi >= 0) slot.building.queue.splice(qi, 1);
        }
        c.state = 'angry';
        c.tx = GATE.x; c.ty = GATE.y;
        state.todayTurnedAway += 1;
      }
    } else if (c.state === 'served' || c.state === 'angry' || c.state === 'leave') {
      if (moveToward(c, dt)) state.customers.splice(i, 1);
    }
  }
}

export function tick(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  const scaled = dt * state.speed;
  state.timeInDay += scaled;
  // spawn visitors
  state.spawnAcc += arrivalRate(state) * scaled;
  while (state.spawnAcc >= 1 && state.customers.length < MAX_CUSTOMERS) {
    state.spawnAcc -= 1;
    spawnCustomer(state);
  }
  if (state.spawnAcc > 3) state.spawnAcc = 3;
  serveTick(state, scaled);
  customersTick(state, scaled);
  // coins float up and fade
  for (let i = state.coins.length - 1; i >= 0; i--) {
    const coin = state.coins[i];
    coin.t += dt;
    coin.y -= 34 * dt;
    if (coin.t >= coin.life) state.coins.splice(i, 1);
  }
  if (state.flash > 0) state.flash -= dt;
  // day end
  if (state.timeInDay >= DAY_LENGTH_SECONDS) endDay(state);
}

export function endDay(state) {
  const rent = DAILY_RENT;
  const wages = dailyWages(state);
  const expenses = rent + wages;
  state.money -= expenses;
  state.todayExpenses = expenses;
  state.weekExpenses += expenses;
  const net = state.todayRevenue - expenses;
  state.report = {
    day: state.day,
    event: state.event ? state.event.name : '—',
    revenue: state.todayRevenue,
    expenses,
    rent,
    wages,
    net,
    visitors: state.todayVisitors,
    served: state.todayServed,
    turnedAway: state.todayTurnedAway,
    money: state.money,
  };
  state.history.push({
    day: state.day, event: state.report.event,
    revenue: state.todayRevenue, expenses, net, visitors: state.todayVisitors,
  });
  addLog(state, `Day ${state.day} closed: +$${state.todayRevenue} −$${expenses} = ${net >= 0 ? '+' : ''}$${net}`);
  state.customers = [];
  state.coins = [];
  for (const s of state.slots) {
    if (s.building) { s.building.queue = []; s.building.serving = []; s.building.earned = 0; }
  }
  if (state.money < 0) {
    state.screen = 'bankrupt';
    return;
  }
  if (state.day >= DAYS_TOTAL) {
    state.finalStars = starRating(state.money, 2500);
    if (state.money > state.bestWeek) state.bestWeek = state.money;
    state.screen = 'final';
    return;
  }
  state.day += 1;
  state.screen = 'report';
}

export function nextDay(state) {
  startDay(state);
}
