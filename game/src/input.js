// input.js — mouse and keyboard. One job: turning clicks/keys into actions.
import { BUILD_ORDER } from './config.js';
import {
  buildOnSlot, buyAdvert, endDay, hireStaff, nextDay, sellBuilding,
  startGame, upgradeBuilding,
} from './simulation.js';
import { resetGame } from './state.js';
import { getZones } from './render.js';
import { blip } from './sound.js';

export function attachInput(canvas, state, onAction) {
  function scalePoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (1280 / rect.width),
      y: (e.clientY - rect.top) * (720 / rect.height),
    };
  }

  canvas.addEventListener('click', (e) => {
    const p = scalePoint(e);
    const hit = getZones().find((z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h);
    if (!hit) return;
    handleAction(state, hit.id);
    blip(state);
    if (onAction) onAction(hit.id);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
      startGame(state); blip(state); return;
    }
    if (state.screen === 'report' && (k === 'enter' || k === 'n')) {
      nextDay(state); return;
    }
    if ((state.screen === 'final' || state.screen === 'bankrupt') && (k === 'enter' || k === 'r')) {
      resetGame(state); state.screen = 'title'; return;
    }
    if (state.screen !== 'play') return;
    if (k >= '1' && k <= '5') {
      state.selectedBuild = BUILD_ORDER[Number(k) - 1];
      return;
    }
    if (k === ' ') { state.paused = !state.paused; e.preventDefault(); return; }
    if (k === 'escape') { state.selectedSlot = null; state.selectedBuild = null; return; }
    if (k === 'n') { endDay(state); return; }
  });
}

export function handleAction(state, id) {
  if (id === 'start') { startGame(state); return; }
  if (id === 'again') { resetGame(state); state.screen = 'title'; return; }
  if (id === 'nextday') { nextDay(state); return; }
  if (id === 'pause') { state.paused = !state.paused; return; }
  if (id === 'speed') { state.speed = state.speed === 2 ? 1 : 2; return; }
  if (id === 'upgrade' && state.selectedSlot !== null) { upgradeBuilding(state, state.selectedSlot); return; }
  if (id === 'sell' && state.selectedSlot !== null) { sellBuilding(state, state.selectedSlot); return; }
  if (id === 'advert') { buyAdvert(state); return; }
  if (id === 'endday') { endDay(state); return; }
  if (id.startsWith('hire:')) { hireStaff(state, id.slice(5)); return; }
  if (id.startsWith('build:')) {
    const key = id.slice(6);
    state.selectedBuild = state.selectedBuild === key ? null : key;
    return;
  }
  if (id.startsWith('slot:')) {
    const idx = Number(id.slice(5));
    const slot = state.slots[idx];
    if (state.selectedBuild && !slot.building && state.screen === 'play') {
      const err = buildOnSlot(state, idx, state.selectedBuild);
      if (!err) state.selectedBuild = null;
    } else {
      state.selectedSlot = idx;
    }
  }
}
