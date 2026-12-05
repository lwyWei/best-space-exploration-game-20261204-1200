// shots.js — one job: deterministic states for the screenshots.
// ?shot=start shows the title, ?shot=play a rich mid-game frame,
// ?shot=complete the mission-complete screen, ?shot=over the game-over
// screen. Each is built from the same seeded world, so a screenshot
// taken twice looks the same.

import { buildSystems } from './systems.js';
import { addLog, createState, setScreen } from './state.js';
import { bumpMission, setMission } from './missions.js';

export function buildShotState(shot, seed) {
  const state = createState(seed);
  state.systems = buildSystems(seed);
  return state;
}

// Fill a mid-game frame: the ship beside a scanned planet, cargo in the
// hold, two missions done, and a log full of discoveries.
export function demoPlayState(state) {
  const sys = state.systems[0];
  const planet = sys.planets[0]; // Thalassa
  planet.angle = 0.6;
  planet.x = Math.cos(planet.angle) * planet.orbit;
  planet.y = Math.sin(planet.angle) * planet.orbit;
  planet.scanned = true;
  planet.remaining = 12;
  const second = sys.planets[1]; // Kestrel
  second.scanned = true;
  second.surveyed = true;
  second.remaining = 0;
  state.ship.x = planet.x + planet.radius + 130;
  state.ship.y = planet.y - 60;
  state.ship.vx = 24;
  state.ship.vy = -12;
  state.ship.angle = -0.5;
  state.ship.fuel = 62;
  state.ship.oxygen = 78;
  state.ship.hull = 88;
  state.ship.thrusting = true;
  state.inv = { ore: 18, water: 6, artifact: 1, credits: 120 };
  state.elapsed = 372;
  state.time = 372;
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  state.scan.target = planet;
  state.scan.progress = 0.55;
  state.stats.surveyed = 1;
  state.stats.scanned = 2;
  state.stats.discoveries = 3;
  state.stats.jumps = 1;
  state.visitedSystems.add(1);
  bumpMission(state, 'first-scan');
  setMission(state, 'cartographer', 1);
  setMission(state, 'prospector', 18);
  state.missions[0].done = true;
  addLog(state, 'Surveyed Kestrel: exposed metal veins run for kilometres across the plain. Collected 30 ore.');
  addLog(state, 'Scanned Thalassa (Ocean world): 24 water here.');
  addLog(state, 'Jumped through the gate into the Ember system.');
  addLog(state, 'Docked at Veridian Station — refuelled, oxygen refilled, cargo sold (+84 cr).');
  // A pirate closing in, for drama.
  sys.pirates.push({ x: state.ship.x + 320, y: state.ship.y - 220, vx: -30, vy: 18, hull: 30, cooldown: 1.2, angle: 2.6 });
  state.screen = 'playing';
  return state;
}

export function demoCompleteState(state) {
  demoPlayState(state);
  state.missions.forEach((m) => { m.done = true; m.progress = m.target; });
  state.inv = { ore: 0, water: 0, artifact: 0, credits: 486 };
  state.stats.surveyed = 6;
  state.stats.scanned = 9;
  state.stats.discoveries = 8;
  state.stats.jumps = 4;
  state.stats.piratesDown = 2;
  state.stats.distance = 48200;
  state.elapsed = 1184;
  state.visitedSystems = new Set([0, 1, 2]);
  setScreen(state, 'complete', 'All five survey missions complete — the Veridian Reach is charted.');
  return state;
}

export function demoOverState(state) {
  demoPlayState(state);
  state.ship.hull = 0;
  state.elapsed = 486;
  state.stats.distance = 12400;
  setScreen(state, 'over', 'Hull torn open by an asteroid in the Veridian belt.');
  return state;
}
