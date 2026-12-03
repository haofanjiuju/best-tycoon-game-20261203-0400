// config.js — balance, building catalogue, daily events. One job: the numbers.
// Game: Lantern Market Tycoon — run a night lantern market for one week.

export const GAME_TITLE = 'Lantern Market Tycoon';
export const DAYS_TOTAL = 7;
export const START_MONEY = 600;
export const DAY_LENGTH_SECONDS = 45;
export const DAILY_RENT = 40;
export const GOAL_MONEY = 2500; // money at end of day 7 for a 3-star week
export const MAX_CUSTOMERS = 26;

// Plot geometry: 3 x 3 buildable slots. Front row (row 2, near the gate)
// gets the most foot traffic; the back row the least. Placement matters.
export const SLOT_ROWS = 3;
export const SLOT_COLS = 3;
export const SLOT_TRAFFIC = [0.8, 1.0, 1.25]; // back, middle, front

// Building catalogue. Five original types; each has a distinct silhouette,
// price per served visitor, appeal (draws visitors) and upgrade path.
export const BUILDINGS = {
  lantern: {
    key: 'lantern', name: 'Lantern Stall', short: 'Lantern',
    cost: 120, price: 8, appeal: 3,
    color: '#f2a541', dark: '#b97a1e',
    blurb: 'Paper lanterns, steady trade',
  },
  dumpling: {
    key: 'dumpling', name: 'Dumpling Cart', short: 'Dumpling',
    cost: 180, price: 12, appeal: 4, food: true,
    color: '#e2607a', dark: '#a83a52',
    blurb: 'Steaming baskets, hungry crowds',
  },
  tea: {
    key: 'tea', name: 'Tea House', short: 'Tea House',
    cost: 250, price: 18, appeal: 6,
    color: '#5fae7d', dark: '#3a7d55',
    blurb: 'Slow tea, high spenders',
  },
  puppet: {
    key: 'puppet', name: 'Puppet Stage', short: 'Puppet',
    cost: 320, price: 24, appeal: 8,
    color: '#8a6fd6', dark: '#5d439f',
    blurb: 'A show that pulls a crowd',
  },
  firework: {
    key: 'firework', name: 'Firework Booth', short: 'Firework',
    cost: 400, price: 35, appeal: 10,
    color: '#e2574c', dark: '#a83226',
    blurb: 'Sky rockets, big spenders',
  },
};
export const BUILD_ORDER = ['lantern', 'dumpling', 'tea', 'puppet', 'firework'];

export function upgradeCost(def, level) {
  return Math.round(def.cost * 0.8 * level);
}
export function sellRefund(def, level) {
  return Math.round(def.cost * (0.5 + 0.15 * (level - 1)));
}
export function buildingPrice(def, level) {
  return Math.round(def.price * Math.pow(1.5, level - 1));
}
export function buildingAppeal(def, level) {
  return def.appeal + 2 * (level - 1);
}
export function serviceCapacity(level) {
  return 2 + level; // visitors served at once
}
export function serviceTimeSeconds(level, runners) {
  return Math.max(1.2, 2.8 - 0.5 * level - 0.4 * runners);
}

// Staff catalogue.
export const STAFF = {
  runner: {
    key: 'runner', name: 'Runner', hire: 100, wage: 15,
    blurb: 'Serves faster everywhere',
  },
  barker: {
    key: 'barker', name: 'Barker', hire: 150, wage: 20,
    blurb: '+25% visitors each day',
  },
};
export const MAX_STAFF = 3;
export const ADVERT_COST = 50; // +40% visitors tomorrow

// One event per day, drawn at dawn. Demand shifts; food stalls boom on Food Fair.
export const EVENTS = [
  { key: 'festival', name: 'Lantern Festival', mult: 1.6, foodMult: 1.0, desc: 'The whole town is out tonight!' },
  { key: 'starry', name: 'Starry Night', mult: 1.3, foodMult: 1.0, desc: 'Clear skies, strolling crowds.' },
  { key: 'foodfair', name: 'Food Fair', mult: 1.2, foodMult: 1.6, desc: 'Food stalls are the talk of town.' },
  { key: 'quiet', name: 'Quiet Evening', mult: 1.0, foodMult: 1.0, desc: 'A calm night at the market.' },
  { key: 'rain', name: 'Rainy Evening', mult: 0.7, foodMult: 1.0, desc: 'Rain keeps half the town home.' },
];

export const CUSTOMER_COLORS = [
  '#ffd166', '#ef8354', '#8ecae6', '#90be6d', '#f9c74f',
  '#f3722c', '#43aa8b', '#f9844a', '#577590', '#e07a5f',
];
