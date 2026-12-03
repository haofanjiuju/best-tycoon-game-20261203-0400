// shots.js — deterministic staged states for screenshots (?shot=...).
// One job: put the game into a photogenic, honest state for each shot.
// Every shot is the real game rendered by the real code, just staged.
import { BUILDINGS, EVENTS } from './config.js';
import { startDay } from './simulation.js';
import { makeRng } from './state.js';

function place(state, slotIndex, key, level, earned, served) {
  const def = BUILDINGS[key];
  state.slots[slotIndex].building = {
    def, level: level || 1, earned: earned || 0, served: served || 0,
    queue: [], serving: [],
  };
}

function seedCustomers(state, n, slotIndexes) {
  const rng = makeRng(77);
  for (let i = 0; i < n; i++) {
    const slotIdx = slotIndexes[i % slotIndexes.length];
    const slot = state.slots[slotIdx];
    const spread = (i % 5) - 2;
    state.customers.push({
      x: slot.x + slot.w / 2 + spread * 34 + (rng() * 20 - 10),
      y: slot.y + slot.h + 16 + (i % 3) * 12,
      tx: slot.x + slot.w / 2, ty: slot.y + slot.h + 16,
      state: i % 4 === 3 ? 'served' : 'queue',
      slot: slotIdx, wait: 1 + rng() * 3, patience: 20,
      color: ['#ffd166', '#ef8354', '#8ecae6', '#90be6d', '#f9c74f', '#f3722c', '#43aa8b'][i % 7],
      speed: 60, bob: rng() * 6,
    });
    if (state.slots[slotIdx].building) state.slots[slotIdx].building.queue.push(state.customers[state.customers.length - 1]);
  }
}

export function applyShot(state, shot) {
  state.rng = makeRng(20261203);
  if (shot === 'title') {
    // Title over a lively market: pre-build three stalls and a crowd behind it.
    state.screen = 'play';
    place(state, 0, 'tea', 2, 214, 12);
    place(state, 1, 'lantern', 1, 96, 12);
    place(state, 4, 'dumpling', 1, 144, 12);
    place(state, 6, 'puppet', 1, 120, 5);
    state.money = 1280;
    state.day = 3;
    state.todayRevenue = 342;
    state.todayVisitors = 38;
    state.event = EVENTS[0];
    state.timeInDay = 22;
    seedCustomers(state, 9, [0, 1, 4, 6]);
    state.screen = 'title';
    return;
  }

  // All play shots start a real day.
  state.money = 640;
  state.day = 3;
  startDay(state);
  state.event = EVENTS[0]; // Lantern Festival
  state.timeInDay = 24;

  if (shot === 'build') {
    place(state, 0, 'tea', 2, 214, 12);
    place(state, 4, 'lantern', 1, 96, 12);
    state.money = 640;
    state.todayRevenue = 186;
    state.todayVisitors = 21;
    state.selectedBuild = 'dumpling';
    state.selectedSlot = 5; // empty prime plot, highlighted
    state.log = [
      'Built Tea House for $250 (plot 1)',
      'Built Lantern Stall for $120 (plot 5)',
      'Day 3 — Lantern Festival: The whole town is out tonight!',
    ];
    seedCustomers(state, 4, [0, 4]);
    return;
  }

  if (shot === 'crowd') {
    place(state, 0, 'tea', 2, 214, 12);
    place(state, 1, 'dumpling', 2, 288, 24);
    place(state, 3, 'puppet', 1, 120, 5);
    place(state, 4, 'lantern', 3, 402, 31);
    place(state, 7, 'firework', 1, 210, 6);
    state.staff = [{ kind: 'runner' }, { kind: 'barker' }];
    state.money = 1840;
    state.todayRevenue = 486;
    state.todayVisitors = 57;
    state.todayServed = 44;
    state.selectedSlot = 4;
    state.coins = [
      { x: 160, y: 130, text: '+$27', t: 0.2, life: 1.1 },
      { x: 440, y: 300, text: '+$12', t: 0.4, life: 1.1 },
      { x: 700, y: 130, text: '+$35', t: 0.1, life: 1.1 },
      { x: 160, y: 470, text: '+$24', t: 0.5, life: 1.1 },
    ];
    state.log = [
      'Hired a Barker for $150 (+$20/day)',
      'Hired a Runner for $100 (+$15/day)',
      'Puppet Stage upgraded to level 2 for $256',
      'Built Firework Booth for $400 (plot 8)',
    ];
    seedCustomers(state, 18, [0, 1, 3, 4, 7]);
    return;
  }

  if (shot === 'profit') {
    // End of the week: a full final profit screen with a real 7-day history,
    // over a market that visibly grew into it.
    place(state, 0, 'tea', 2, 214, 12);
    place(state, 1, 'dumpling', 2, 288, 24);
    place(state, 3, 'puppet', 1, 120, 5);
    place(state, 4, 'lantern', 3, 402, 31);
    place(state, 7, 'firework', 1, 210, 6);
    state.staff = [{ kind: 'runner' }, { kind: 'barker' }];
    state.history = [
      { day: 1, event: 'Quiet Evening', revenue: 96, expenses: 40, net: 56, visitors: 12 },
      { day: 2, event: 'Starry Night', revenue: 214, expenses: 55, net: 159, visitors: 22 },
      { day: 3, event: 'Lantern Festival', revenue: 486, expenses: 75, net: 411, visitors: 57 },
      { day: 4, event: 'Food Fair', revenue: 402, expenses: 75, net: 327, visitors: 44 },
      { day: 5, event: 'Rainy Evening', revenue: 188, expenses: 75, net: 113, visitors: 19 },
      { day: 6, event: 'Starry Night', revenue: 512, expenses: 75, net: 437, visitors: 61 },
      { day: 7, event: 'Lantern Festival', revenue: 648, expenses: 75, net: 573, visitors: 74 },
    ];
    state.weekRevenue = 2546;
    state.weekExpenses = 470;
    state.weekVisitors = 289;
    state.money = 2676;
    state.day = 7;
    state.finalStars = 3;
    state.report = {
      day: 7, event: 'Lantern Festival', revenue: 648, expenses: 75,
      rent: 40, wages: 35, net: 573, visitors: 74, served: 68,
      turnedAway: 2, money: 2676,
    };
    state.screen = 'final';
    return;
  }
}
