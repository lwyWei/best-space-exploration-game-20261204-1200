// state.js — one job: the game's state object and screen transitions.
// Every other module reads or writes this one object.

import { MISSION_DEFS, SHIP } from './config.js';

export function createState(seed) {
  return {
    screen: 'title', // title | playing | over | complete
    seed,
    time: 0,
    elapsed: 0, // seconds spent playing (not on the title screen)
    paused: false,
    ship: {
      x: 0, y: 620, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: SHIP.fuelMax, oxygen: SHIP.oxygenMax, hull: SHIP.hullMax,
      landed: null, docked: false, thrusting: false, braking: false,
    },
    inv: { ore: 0, water: 0, artifact: 0, credits: 0 },
    systemIndex: 0,
    systems: [],
    visitedSystems: new Set([0]),
    missions: MISSION_DEFS.map((m) => ({ ...m, progress: 0, done: false })),
    log: [],
    scan: { target: null, progress: 0 },
    survey: { target: null, progress: 0 },
    dock: { progress: 0 },
    flare: { phase: 'calm', timer: 0 }, // calm | warn | flare
    particles: [],
    bullets: [], // player shots
    pirateShots: [],
    camera: { x: 0, y: 620 },
    flash: 0, // white/red screen flash timer
    message: '', // center-screen toast
    messageTimer: 0,
    endReason: '',
    stats: { jumps: 0, surveyed: 0, scanned: 0, discoveries: 0, piratesDown: 0, distance: 0 },
    muted: false,
  };
}

export function setScreen(state, screen, reason = '') {
  state.screen = screen;
  state.endReason = reason;
  if (screen === 'over' || screen === 'complete') {
    state.ship.thrusting = false;
  }
}

export function addLog(state, text) {
  state.log.unshift({ t: state.elapsed, text });
  if (state.log.length > 30) state.log.length = 30;
}

export function showMessage(state, text, seconds = 2.5) {
  state.message = text;
  state.messageTimer = seconds;
}
