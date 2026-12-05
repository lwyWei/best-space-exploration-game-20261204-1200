// main.js — one job: boot the game and run its frame loop.
// Title → playing → over/complete, with pause, mute, restart and the
// ?shot= modes the screenshots are taken from.

import { VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { createSounds } from './sound.js';
import { buildSystems, currentSystem, updateOrbits } from './systems.js';
import { createState, setScreen, addLog, showMessage } from './state.js';
import { updateShip, updateParticles } from './ship.js';
import { updateFuel } from './fuel.js';
import { updateOxygen } from './oxygen.js';
import { updateExplore } from './explore.js';
import { updateHazards, damageShip } from './hazards.js';
import { drawWorld } from './render.js';
import { drawHUD, drawTitle, drawEnd } from './hud.js';
import { demoPlayState, demoCompleteState, demoOverState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const sounds = createSounds();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

let state = createState(seed);
state.systems = buildSystems(seed);
updateOrbits(state, 0);

if (shot === 'play') {
  state = demoPlayState(state);
} else if (shot === 'complete') {
  state = demoCompleteState(state);
} else if (shot === 'over') {
  state = demoOverState(state);
} else if (shot === 'start') {
  state.screen = 'title';
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let frames = 0;

function launch() {
  state.screen = 'playing';
  state.elapsed = 0;
  addLog(state, 'Wayfinder launched from Veridian Station. Chart the Reach!');
  showMessage(state, 'Survey the Reach — scan planets with E, land with L', 4);
  sounds.unlock();
  sounds.discover();
}

function restart() {
  const seedNow = state.seed;
  state = createState(seedNow);
  state.systems = buildSystems(seedNow);
  updateOrbits(state, 0);
  state.screen = 'playing';
  addLog(state, 'Wayfinder launched again. Chart the Reach!');
  sounds.unlock();
}

function fireTowardMouse() {
  const s = state.ship;
  if (s.landed || s.docked) return;
  const scaleX = VIEW_W / canvas.clientWidth;
  const scaleY = VIEW_H / canvas.clientHeight;
  const mx = input.mouse.x * scaleX;
  const my = input.mouse.y * scaleY;
  const wx = mx - VIEW_W / 2 + state.camera.x;
  const wy = my - VIEW_H / 2 + state.camera.y;
  const a = Math.atan2(wy - s.y, wx - s.x);
  state.bullets.push({
    x: s.x + Math.cos(a) * 20, y: s.y + Math.sin(a) * 20,
    vx: Math.cos(a) * 520 + s.vx * 0.4, vy: Math.sin(a) * 520 + s.vy * 0.4,
    life: 1.4,
  });
  sounds.shoot();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  frames++;

  // Global keys.
  if (input.wasPressed('m')) {
    state.muted = !state.muted;
    sounds.setMuted(state.muted);
  }
  if (input.wasPressed('p') && state.screen === 'playing') {
    state.paused = !state.paused;
  }
  if (input.wasPressed('Enter') && state.screen === 'title') launch();
  if (input.mouse.clicked && state.screen === 'title') launch();
  if (input.wasPressed('r') && (state.screen === 'over' || state.screen === 'complete')) restart();
  if (input.wasPressed('Enter') && (state.screen === 'over' || state.screen === 'complete')) restart();

  if (state.screen === 'playing' && !state.paused) {
    state.elapsed += dt;
    updateOrbits(state, dt);
    updateShip(state, input, dt);
    updateFuel(state, dt);
    updateOxygen(state, dt);
    updateExplore(state, input, dt, sounds);
    updateHazards(state, dt, sounds);
    updateParticles(state, dt);
    if (input.mouse.clicked) fireTowardMouse();
    // Oxygen running out ends the run.
    if (state.ship.oxygen <= 0 && state.screen === 'playing') {
      damageShip(state, 1000, 'Oxygen ran out in deep space');
    }
    // Camera follows the ship, smoothly.
    const cam = state.camera;
    cam.x += (state.ship.x - cam.x) * Math.min(1, dt * 4);
    cam.y += (state.ship.y - cam.y) * Math.min(1, dt * 4);
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.flash > 0) state.flash -= dt;
    sounds.setThrust(state.ship.thrusting && !state.ship.landed && !state.ship.docked);
    // Screen-reader status line.
    if (frames % 120 === 0) {
      const sys = currentSystem(state);
      statusEl.textContent = `${sys.name} system. Fuel ${Math.round(state.ship.fuel)}, oxygen ${Math.round(state.ship.oxygen)}, hull ${Math.round(state.ship.hull)}. ${state.inv.ore} ore, ${state.inv.water} water, ${state.inv.artifact} artifacts, ${state.inv.credits} credits.`;
    }
  } else {
    sounds.setThrust(false);
  }

  // Draw.
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
  } else if (state.screen === 'over' || state.screen === 'complete') {
    drawWorld(ctx, state);
    drawEnd(ctx, state);
  } else {
    drawWorld(ctx, state);
    drawHUD(ctx, state);
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, state.flash)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  input.endFrame();
  if (frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
