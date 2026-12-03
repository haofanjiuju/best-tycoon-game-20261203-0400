// main.js — boot, game loop, wiring. One job: run the game.
import { newGame } from './state.js';
import { tick } from './simulation.js';
import { draw, W, H } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { coinSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261203') || 20261203;
const state = newGame(seed);
const shot = params.get('shot');
if (shot) applyShot(state, shot);

fitCanvas();
window.addEventListener('resize', fitCanvas);
attachInput(canvas, state);

let last = performance.now();
let lastCoins = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(state, dt);
  if (state.coins.length > lastCoins) coinSound(state);
  lastCoins = state.coins.length;
  draw(state, ctx);
  // screen-reader status, updated sparingly
  if (statusEl && state.screen === 'play') {
    statusEl.textContent = `Day ${state.day} of 7, $${state.money}, ${state.todayVisitors} visitors today.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
