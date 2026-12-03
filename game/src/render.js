// render.js — every pixel the player sees. One job: drawing.
// Logical canvas is 1280x720; the page scales it to the window.
import {
  ADVERT_COST, BUILDINGS, BUILD_ORDER, DAYS_TOTAL, DAY_LENGTH_SECONDS,
  GOAL_MONEY, STAFF, buildingPrice, serviceCapacity, upgradeCost,
} from './config.js';
import { staffCount } from './state.js';

export const W = 1280, H = 720;
const PANEL_X = 872;

let zones = [];
export function getZones() { return zones; }
function zone(id, x, y, w, h) { zones.push({ id, x, y, w, h }); }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function button(ctx, id, x, y, w, h, label, opts = {}) {
  const { bg = '#2c4a6b', fg = '#fff', size = 15, disabled = false } = opts;
  ctx.fillStyle = disabled ? '#3a3f47' : bg;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = disabled ? '#555' : '#ffffff55';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#999' : fg, 'center');
  zone(id, x, y, w, h);
}

// --- buildings: five distinct silhouettes, drawn from shapes only -----------

function drawLanterns(ctx, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const lx = x + (i - (count - 1) / 2) * 26;
    ctx.strokeStyle = '#5a4632';
    ctx.beginPath(); ctx.moveTo(lx, y - 14); ctx.lineTo(lx, y); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(lx, y + 8, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.ellipse(lx, y + 8, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBuilding(ctx, def, level, x, y, w, h) {
  const cx = x + w / 2;
  ctx.save();
  if (def.key === 'lantern') {
    // stall: striped awning, counter, hanging lanterns
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 34); ctx.lineTo(x + w - 12, y + 34);
    ctx.lineTo(x + w - 2, y + 58); ctx.lineTo(x + 2, y + 58);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6ead2';
    for (let i = 0; i < 5; i++) {
      if (i % 2 === 0) { ctx.fillRect(x + 12 + i * ((w - 24) / 5), y + 34, (w - 24) / 5, 24); }
    }
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(x + 16, y + 92, w - 32, 40);
    ctx.fillStyle = '#a4713f';
    ctx.fillRect(x + 10, y + 86, w - 20, 10);
    drawLanterns(ctx, cx, y + 66, 3, def.color);
  } else if (def.key === 'dumpling') {
    // cart: steamer stack, wheels, canopy
    ctx.fillStyle = def.dark;
    ctx.fillRect(x + 20, y + 20, w - 40, 12);
    ctx.fillStyle = '#f2ede0';
    for (let i = 0; i < 3; i++) {
      rr(ctx, x + 52 + i * 4, y + 38 + i * 22, w - 104 - i * 8, 20, 6); ctx.fill();
    }
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(x + 30, y + 104, w - 60, 26);
    ctx.fillStyle = '#3a2e26';
    ctx.beginPath(); ctx.arc(x + 52, y + 134, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w - 52, y + 134, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff88'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 20, y + 34); ctx.quadraticCurveTo(cx - 26, y + 18, cx - 16, y + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 16, y + 34); ctx.quadraticCurveTo(cx + 24, y + 16, cx + 12, y + 6); ctx.stroke();
  } else if (def.key === 'tea') {
    // two-storey tea house with glowing windows
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 52); ctx.lineTo(cx, y + 18); ctx.lineTo(x + w - 30, y + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 44, y + 52, w - 88, 82);
    ctx.fillStyle = '#2f4a3a';
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 78); ctx.lineTo(cx, y + 50); ctx.lineTo(x + w - 20, y + 78);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x + 60, y + 88, 34, 26);
    ctx.fillRect(x + w - 94, y + 88, 34, 26);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(cx - 14, y + 104, 28, 30);
  } else if (def.key === 'puppet') {
    // stage: platform, red curtains, two puppets
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x + 14, y + 108, w - 28, 26);
    ctx.fillStyle = def.dark;
    ctx.fillRect(x + 22, y + 30, w - 44, 78);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 30); ctx.lineTo(x + 78, y + 30);
    ctx.lineTo(x + 60, y + 96); ctx.lineTo(x + 22, y + 96);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w - 22, y + 30); ctx.lineTo(x + w - 78, y + 30);
    ctx.lineTo(x + w - 60, y + 96); ctx.lineTo(x + w - 22, y + 96);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(cx - 22, y + 66, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8ecae6';
    ctx.beginPath(); ctx.arc(cx + 22, y + 66, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 22, y + 30); ctx.lineTo(cx - 22, y + 55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 22, y + 30); ctx.lineTo(cx + 22, y + 55); ctx.stroke();
  } else if (def.key === 'firework') {
    // tall booth with rockets and a starburst
    ctx.fillStyle = def.dark;
    ctx.fillRect(x + 30, y + 78, w - 60, 56);
    ctx.fillStyle = '#3a2e26';
    ctx.fillRect(x + 22, y + 66, w - 44, 14);
    ctx.fillStyle = '#e8b4a0';
    ctx.fillRect(x + 40, y + 40, 10, 40);
    ctx.fillRect(cx - 5, y + 28, 10, 52);
    ctx.fillRect(x + w - 50, y + 40, 10, 40);
    ctx.fillStyle = '#f2a541';
    ctx.beginPath(); ctx.arc(cx, y + 22, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 8, y + 8 + Math.sin(a) * 8);
      ctx.lineTo(cx + Math.cos(a) * 20, y + 8 + Math.sin(a) * 20);
      ctx.stroke();
    }
  }
  // level pips
  for (let i = 0; i < level; i++) {
    ctx.fillStyle = '#ffd700';
    ctx.beginPath(); ctx.arc(x + 16 + i * 16, y + 12, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// --- main draw ---------------------------------------------------------------

export function draw(state, ctx) {
  zones = [];
  ctx.clearRect(0, 0, W, H);

  // night sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1a2340');
  sky.addColorStop(0.45, '#2c3355');
  sky.addColorStop(1, '#3a2f4d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // stars
  ctx.fillStyle = '#ffffffcc';
  for (let i = 0; i < 60; i++) {
    const sx = (i * 197.3) % W, sy = (i * 89.7) % 300;
    ctx.globalAlpha = 0.3 + ((i * 7) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.fillStyle = '#ffeeb0';
  ctx.beginPath(); ctx.arc(820, 92, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d28a';
  ctx.beginPath(); ctx.arc(812, 86, 6, 0, Math.PI * 2); ctx.fill();

  // plaza ground
  ctx.fillStyle = '#4a3d33';
  ctx.fillRect(0, 64, PANEL_X, H - 64);
  ctx.fillStyle = '#54463a';
  for (let gy = 84; gy < 660; gy += 46) {
    for (let gx = 12; gx < PANEL_X - 12; gx += 46) {
      ctx.fillRect(gx, gy, 40, 40);
    }
  }
  // path to the gate
  ctx.fillStyle = '#6b5a44';
  ctx.fillRect(392, 600, 96, 120);
  ctx.fillStyle = '#7d6c52';
  for (let py = 606; py < 712; py += 22) ctx.fillRect(398, py, 84, 14);

  drawHud(state, ctx);
  drawSlots(state, ctx);
  drawCustomers(state, ctx);
  drawCoins(state, ctx);
  drawGate(ctx);
  drawPanel(state, ctx);

  if (state.screen === 'title') drawTitle(state, ctx);
  else if (state.screen === 'report') drawReport(state, ctx);
  else if (state.screen === 'final') drawFinal(state, ctx);
  else if (state.screen === 'bankrupt') drawBankrupt(state, ctx);
}

function drawHud(state, ctx) {
  ctx.fillStyle = '#141a2e';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#f2a541';
  ctx.fillRect(0, 56, W, 3);
  text(ctx, '🏮 ' + 'LANTERN MARKET TYCOON', 16, 29, 20, '#ffd166');
  const moneyColor = state.money < 100 ? '#ff7b6b' : '#7be495';
  text(ctx, `DAY ${state.day}/${DAYS_TOTAL}`, 330, 29, 18, '#fff');
  text(ctx, `$${state.money.toLocaleString()}`, 460, 29, 20, moneyColor);
  const todayNet = state.todayRevenue - 0;
  text(ctx, `Today +$${state.todayRevenue}`, 600, 29, 15, '#9fd8ff');
  text(ctx, `Visitors ${state.todayVisitors}`, 740, 29, 15, '#cfd6ff');
  if (state.event) {
    text(ctx, state.event.name, 880, 29, 15, '#ffb3c1');
  }
  // day progress bar
  const prog = state.screen === 'play'
    ? Math.min(1, state.timeInDay / DAY_LENGTH_SECONDS) : 0;
  ctx.fillStyle = '#2a3350';
  ctx.fillRect(1000, 22, 130, 12);
  ctx.fillStyle = '#f2a541';
  ctx.fillRect(1000, 22, 130 * prog, 12);
  text(ctx, state.paused ? 'PAUSED' : (state.speed === 2 ? '2x' : '1x'), 1140, 29, 14, '#fff');
  button(ctx, 'pause', 1180, 12, 44, 32, state.paused ? '▶' : '❚❚', { bg: '#3a4a6b', size: 13 });
  button(ctx, 'speed', 1228, 12, 44, 32, state.speed === 2 ? '1x' : '2x', { bg: '#3a4a6b', size: 13 });
}

function drawSlots(state, ctx) {
  for (const slot of state.slots) {
    const { x, y, w, h } = slot;
    // plot tile
    ctx.fillStyle = '#2e2620';
    rr(ctx, x, y, w, h, 10);
    ctx.fill();
    if (!slot.building) {
      ctx.strokeStyle = state.selectedSlot === slot.index ? '#ffd166' : '#ffffff44';
      ctx.lineWidth = state.selectedSlot === slot.index ? 3 : 2;
      ctx.setLineDash([8, 6]);
      rr(ctx, x + 6, y + 6, w - 12, h - 12, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'EMPTY PLOT', x + w / 2, y + 62, 17, '#cfc4b0', 'center');
      text(ctx, state.selectedBuild
        ? `Click to build ${BUILDINGS[state.selectedBuild].name}`
        : 'Click a building card, then this plot',
        x + w / 2, y + 88, 12, '#9a8f7d', 'center');
      text(ctx, slot.traffic >= 1.25 ? '★ PRIME SPOT ×1.25' : slot.traffic >= 1.0 ? 'Good spot ×1.0' : 'Quiet spot ×0.8',
        x + w / 2, y + 112, 12, slot.traffic >= 1.25 ? '#ffd166' : '#9a8f7d', 'center');
      text(ctx, '+ BUILD', x + w / 2, y + 138, 14, '#7be495', 'center');
    } else {
      const b = slot.building;
      ctx.fillStyle = b.def.color + '22';
      rr(ctx, x + 4, y + 4, w - 8, h - 8, 8);
      ctx.fill();
      ctx.strokeStyle = state.selectedSlot === slot.index ? '#ffd166' : '#ffffff22';
      ctx.lineWidth = state.selectedSlot === slot.index ? 3 : 1;
      rr(ctx, x + 4, y + 4, w - 8, h - 8, 8);
      ctx.stroke();
      drawBuilding(ctx, b.def, b.level, x + 14, y + 6, w - 28, 112);
      text(ctx, `${b.def.name}  Lv${b.level}`, x + 14, y + 130, 13, '#fff');
      text(ctx, `$${buildingPrice(b.def, b.level)}/guest · ${b.served} served · $${b.earned}`,
        x + 14, y + 147, 11, '#cfd6ff');
      // queue (gold) and serving (green) dots, bottom-right corner
      for (let i = 0; i < b.queue.length; i++) {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(x + w - 16 - i * 14, y + h - 7, 4, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < b.serving.length; i++) {
        ctx.fillStyle = '#7be495';
        ctx.beginPath(); ctx.arc(x + w - 16 - (b.queue.length + i) * 14, y + h - 7, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    zone(`slot:${slot.index}`, x, y, w, h);
  }
  // gate label, above the gate so the roof never covers it
  text(ctx, 'GATE — visitors arrive here', 440, 622, 12, '#cfc4b0', 'center');
}

function drawGate(ctx) {
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(404, 668, 12, 52);
  ctx.fillRect(464, 668, 12, 52);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(396, 656, 88, 16);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(440, 664, 6, 0, Math.PI * 2); ctx.fill();
}

function drawCustomers(state, ctx) {
  for (const c of state.customers) {
    const bob = c.state === 'walk' ? Math.sin(c.bob) * 2 : 0;
    const body = c.state === 'angry' ? '#e2574c' : c.color;
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(c.x, c.y - 8 + bob, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(c.x - 8, c.y + 8);
    ctx.lineTo(c.x + 8, c.y + 8);
    ctx.lineTo(c.x + 5, c.y - 2 + bob);
    ctx.lineTo(c.x - 5, c.y - 2 + bob);
    ctx.closePath(); ctx.fill();
    if (c.state === 'angry') {
      text(ctx, '!', c.x, c.y - 22, 14, '#ff6b5e', 'center');
    } else if (c.state === 'served') {
      text(ctx, '♪', c.x, c.y - 22, 12, '#7be495', 'center');
    }
  }
}

function drawCoins(state, ctx) {
  for (const coin of state.coins) {
    const a = 1 - coin.t / coin.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#ffd700';
    ctx.beginPath(); ctx.arc(coin.x, coin.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$', coin.x, coin.y + 1);
    text(ctx, coin.text, coin.x, coin.y - 18, 13, '#ffd700', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawPanel(state, ctx) {
  ctx.fillStyle = '#1d2438';
  ctx.fillRect(PANEL_X, 59, W - PANEL_X, H - 59);
  ctx.fillStyle = '#f2a541';
  ctx.fillRect(PANEL_X, 59, 3, H - 59);
  let y = 84;
  text(ctx, 'BUILD  —  click a card, then a plot', PANEL_X + 16, y, 14, '#ffd166');
  y += 26;
  for (const key of BUILD_ORDER) {
    const def = BUILDINGS[key];
    const sel = state.selectedBuild === key;
    const afford = state.money >= def.cost;
    ctx.fillStyle = sel ? '#3a2f1a' : '#262e45';
    rr(ctx, PANEL_X + 12, y, 384, 54, 8);
    ctx.fill();
    ctx.strokeStyle = sel ? '#ffd166' : '#ffffff22';
    ctx.lineWidth = sel ? 2 : 1;
    rr(ctx, PANEL_X + 12, y, 384, 54, 8);
    ctx.stroke();
    ctx.fillStyle = def.color;
    rr(ctx, PANEL_X + 22, y + 8, 40, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText(def.key === 'firework' ? '✦' : def.key === 'puppet' ? '◉' : def.key === 'tea' ? '♨' : def.key === 'dumpling' ? '◍' : '🏮', PANEL_X + 42, y + 29);
    text(ctx, def.name, PANEL_X + 74, y + 16, 15, '#fff');
    text(ctx, def.blurb, PANEL_X + 74, y + 38, 11, '#aab4d4');
    text(ctx, `$${def.cost}`, PANEL_X + 384, y + 16, 16, afford ? '#7be495' : '#ff7b6b', 'right');
    text(ctx, `$${def.price}/guest · ★${def.appeal}`, PANEL_X + 384, y + 38, 11, '#cfd6ff', 'right');
    zone(`build:${key}`, PANEL_X + 12, y, 384, 54);
    y += 58;
  }

  // selected slot panel
  const sel = state.selectedSlot !== null ? state.slots[state.selectedSlot] : null;
  text(ctx, 'SELECTED PLOT', PANEL_X + 16, y + 8, 13, '#ffd166');
  y += 30;
  if (sel && sel.building) {
    const b = sel.building;
    const up = upgradeCost(b.def, b.level);
    text(ctx, `${b.def.name} — Level ${b.level}/3`, PANEL_X + 16, y + 8, 14, '#fff');
    text(ctx, `Earns $${buildingPrice(b.def, b.level)}/guest · serves ${serviceCapacity(b.level)} at once · $${b.earned} today`,
      PANEL_X + 16, y + 28, 11, '#cfd6ff');
    const canUp = b.level < 3 && state.money >= up;
    button(ctx, 'upgrade', PANEL_X + 16, y + 42, 180, 32,
      b.level >= 3 ? 'MAX LEVEL' : `UPGRADE $${up}`,
      { bg: '#2f6b4f', disabled: !canUp && b.level < 3 });
    button(ctx, 'sell', PANEL_X + 208, y + 42, 180, 32,
      `SELL +$${Math.round(b.def.cost * (0.5 + 0.15 * (b.level - 1)))}`, { bg: '#6b2f2f' });
    y += 78;
  } else if (sel) {
    text(ctx, `Plot ${sel.index + 1} is empty — ${sel.traffic >= 1.25 ? 'prime spot, ×1.25 visitors' : sel.traffic >= 1.0 ? 'good spot, ×1.0 visitors' : 'quiet spot, ×0.8 visitors'}`,
      PANEL_X + 16, y + 8, 12, '#cfd6ff');
    y += 34;
  } else {
    text(ctx, 'Click a plot to inspect it.', PANEL_X + 16, y + 8, 12, '#9aa5c4');
    y += 34;
  }

  // staff
  text(ctx, 'STAFF', PANEL_X + 16, y + 6, 13, '#ffd166');
  const runners = staffCount(state, 'runner');
  const barkers = staffCount(state, 'barker');
  text(ctx, `Runners ${runners} · Barkers ${barkers} · wages $${state.staff.reduce((s, st) => s + (st.kind === 'runner' ? 15 : 20), 0)}/day`,
    PANEL_X + 16, y + 24, 11, '#cfd6ff');
  button(ctx, 'hire:runner', PANEL_X + 16, y + 38, 186, 32,
    `HIRE RUNNER $${STAFF.runner.hire}`, { bg: '#2c4a6b', disabled: state.money < STAFF.runner.hire || state.staff.length >= 3 });
  button(ctx, 'hire:barker', PANEL_X + 210, y + 38, 186, 32,
    `HIRE BARKER $${STAFF.barker.hire}`, { bg: '#2c4a6b', disabled: state.money < STAFF.barker.hire || state.staff.length >= 3 });
  y += 74;

  // actions
  button(ctx, 'advert', PANEL_X + 16, y, 186, 34, `ADVERTISE $${ADVERT_COST}`, { bg: '#5b3a7a' });
  button(ctx, 'endday', PANEL_X + 210, y, 186, 34, 'END DAY ▸', { bg: '#8a6d1f' });
  y += 40;
  text(ctx, state.adBoostTomorrow > 0 ? 'Advert booked: +40% visitors tomorrow' : 'Advertise to boost tomorrow (+40% visitors)',
    PANEL_X + 16, y + 6, 11, '#b9a7d6');
  y += 22;

  // ledger
  text(ctx, 'LEDGER', PANEL_X + 16, y + 6, 12, '#ffd166');
  y += 24;
  ctx.fillStyle = '#aab4d4';
  ctx.font = '11px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  state.log.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line.slice(0, 42), PANEL_X + 16, y + i * 16);
  });
}

function modalBackdrop(ctx) {
  ctx.fillStyle = 'rgba(10,12,24,0.72)';
  ctx.fillRect(0, 0, W, H);
}

function drawReport(state, ctx) {
  modalBackdrop(ctx);
  const r = state.report;
  const x = 360, y = 110, w = 560, h = 480;
  ctx.fillStyle = '#1d2438';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#f2a541'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, `DAY ${r.day} REPORT — ${r.event}`, x + w / 2, y + 36, 20, '#ffd166', 'center');
  const rows = [
    ['Ticket sales', `+$${r.revenue}`, '#7be495'],
    ['Visitors served', `${r.served} of ${r.visitors}`, '#fff'],
    ['Turned away (queue full)', `${r.turnedAway}`, r.turnedAway > 0 ? '#ff7b6b' : '#fff'],
    ['Plot rent', `−$${r.rent}`, '#ff9a8a'],
    ['Staff wages', `−$${r.wages}`, '#ff9a8a'],
  ];
  let ry = y + 84;
  for (const [label, val, color] of rows) {
    text(ctx, label, x + 32, ry, 15, '#cfd6ff');
    text(ctx, val, x + w - 32, ry, 15, color, 'right');
    ry += 34;
  }
  ctx.strokeStyle = '#ffffff33';
  ctx.beginPath(); ctx.moveTo(x + 32, ry); ctx.lineTo(x + w - 32, ry); ctx.stroke();
  ry += 26;
  text(ctx, 'NET PROFIT', x + 32, ry, 15, '#fff');
  text(ctx, `${r.net >= 0 ? '+' : ''}$${r.net}`, x + w - 32, ry, 24, r.net >= 0 ? '#7be495' : '#ff7b6b', 'right');
  ry += 30;
  text(ctx, `Cash now: $${r.money.toLocaleString()}`, x + 32, ry, 14, '#ffd166');
  // bar chart of daily nets
  ry += 34;
  text(ctx, 'PROFIT BY DAY', x + 32, ry, 12, '#9aa5c4');
  ry += 14;
  const bw = 46, gap = 14;
  state.history.forEach((d, i) => {
    const bx = x + 32 + i * (bw + gap);
    const bh = Math.min(40, Math.abs(d.net) / 12);
    ctx.fillStyle = d.net >= 0 ? '#5fae7d' : '#e2574c';
    ctx.fillRect(bx, ry + 40 - bh, bw, bh);
    text(ctx, `D${d.day}`, bx + bw / 2, ry + 54, 11, '#cfd6ff', 'center');
    text(ctx, `${d.net >= 0 ? '+' : ''}$${d.net}`, bx + bw / 2, ry + 40 - bh - 9, 10, '#fff', 'center');
  });
  button(ctx, 'nextday', x + w / 2 - 130, y + h - 56, 260, 44,
    state.day >= DAYS_TOTAL ? 'SEE FINAL RESULTS' : `BEGIN DAY ${state.day} ▸`, { bg: '#2f6b4f', size: 16 });
}

function drawFinal(state, ctx) {
  modalBackdrop(ctx);
  const x = 340, y = 90, w = 600, h = 520;
  ctx.fillStyle = '#1d2438';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, 'WEEK COMPLETE!', x + w / 2, y + 40, 26, '#ffd166', 'center');
  text(ctx, 'Your lantern market ran for 7 nights.', x + w / 2, y + 72, 14, '#cfd6ff', 'center');
  // stars
  let sx = x + w / 2 - 60;
  for (let i = 0; i < 3; i++) {
    text(ctx, '★', sx + i * 60, y + 116, 44, i < state.finalStars ? '#ffd700' : '#444a5e', 'center');
  }
  const rows = [
    ['Total ticket sales', `$${state.weekRevenue.toLocaleString()}`],
    ['Total expenses (rent + wages)', `$${state.weekExpenses.toLocaleString()}`],
    ['Total visitors', `${state.weekVisitors}`],
    ['Final cash', `$${state.money.toLocaleString()}`],
    ['Goal for 3 stars', `$${GOAL_MONEY.toLocaleString()}`],
  ];
  let ry = y + 168;
  for (const [label, val] of rows) {
    text(ctx, label, x + 40, ry, 15, '#cfd6ff');
    text(ctx, val, x + w - 40, ry, 15, '#fff', 'right');
    ry += 32;
  }
  const verdict = state.finalStars === 3 ? 'A legendary market! The town will talk about it all year.'
    : state.finalStars === 2 ? 'A thriving market — a few more lanterns and it would be legendary.'
    : 'A humble market. Next week, build bigger and advertise more.';
  text(ctx, verdict, x + w / 2, ry + 16, 13, '#ffd166', 'center');
  // profit by day bars
  ry += 44;
  text(ctx, 'PROFIT BY DAY', x + 40, ry, 12, '#9aa5c4');
  ry += 14;
  const bw = 52, gap = 16;
  state.history.forEach((d, i) => {
    const bx = x + 40 + i * (bw + gap);
    const bh = Math.min(56, Math.abs(d.net) / 10);
    ctx.fillStyle = d.net >= 0 ? '#5fae7d' : '#e2574c';
    ctx.fillRect(bx, ry + 56 - bh, bw, bh);
    text(ctx, `D${d.day}`, bx + bw / 2, ry + 70, 11, '#cfd6ff', 'center');
  });
  button(ctx, 'again', x + w / 2 - 130, y + h - 52, 260, 44, 'PLAY AGAIN', { bg: '#2f6b4f', size: 16 });
}

function drawBankrupt(state, ctx) {
  modalBackdrop(ctx);
  const x = 380, y = 200, w = 520, h = 300;
  ctx.fillStyle = '#1d2438';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#e2574c'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, 'OUT OF COINS!', x + w / 2, y + 50, 26, '#ff7b6b', 'center');
  text(ctx, 'The market ran out of money after rent and wages.', x + w / 2, y + 96, 14, '#cfd6ff', 'center');
  text(ctx, 'Tip: start with cheap stalls, upgrade later,', x + w / 2, y + 126, 13, '#9aa5c4', 'center');
  text(ctx, 'and never hire staff you cannot pay for.', x + w / 2, y + 148, 13, '#9aa5c4', 'center');
  button(ctx, 'again', x + w / 2 - 110, y + 190, 220, 44, 'TRY AGAIN', { bg: '#2f6b4f', size: 16 });
}

function drawTitle(state, ctx) {
  // dim the market behind the title
  ctx.fillStyle = 'rgba(10,12,24,0.66)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '🏮', W / 2, 150, 64, '#ffd166', 'center');
  text(ctx, 'LANTERN MARKET', W / 2, 230, 58, '#ffd166', 'center');
  text(ctx, 'TYCOON', W / 2, 292, 58, '#fff', 'center');
  text(ctx, 'Build a night market from one stall to a town legend — in 7 nights.', W / 2, 344, 17, '#cfd6ff', 'center');
  text(ctx, 'Buy stalls · Serve visitors · Hire staff · Mind the rent · End the week rich', W / 2, 372, 14, '#9fd8ff', 'center');
  button(ctx, 'start', W / 2 - 140, 410, 280, 56, '▶  START YOUR MARKET', { bg: '#c98a1b', size: 19 });
  text(ctx, 'Mouse: click plots and cards   ·   Keys: 1–5 build, Space pause, N end day', W / 2, 500, 13, '#9aa5c4', 'center');
  text(ctx, '5 building types · Upgrades · Staff · Daily events · 7-day profit race', W / 2, 526, 13, '#9aa5c4', 'center');
  if (state.bestWeek > 0) {
    text(ctx, `Best week so far: $${state.bestWeek.toLocaleString()}`, W / 2, 556, 13, '#ffd166', 'center');
  }
  text(ctx, 'An original game — no network, no accounts, just lanterns.', W / 2, 590, 12, '#777f9a', 'center');
}
