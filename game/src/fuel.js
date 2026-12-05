// fuel.js — one job: fuel. Thrust burns it; the station refills it.
// Running dry does not end the run — it strands the ship, drifting, until
// the rescue drone tops the tank up (at a price in credits).

import { SHIP } from './config.js';
import { addLog, showMessage } from './state.js';

export function updateFuel(state, dt) {
  const s = state.ship;
  if (s.fuel <= 0 && !s.rescueTimer) {
    s.rescueTimer = 6;
    showMessage(state, 'FUEL EMPTY — rescue drone inbound…', 4);
    addLog(state, 'Fuel exhausted. A rescue drone is on its way (fee 20 cr).');
  }
  if (s.rescueTimer !== undefined && s.rescueTimer > 0) {
    s.rescueTimer -= dt;
    if (s.rescueTimer <= 0) {
      s.rescueTimer = undefined;
      s.fuel = 35;
      state.inv.credits = Math.max(0, state.inv.credits - 20);
      addLog(state, 'Rescue drone refuelled the Wayfinder to 35 fuel (−20 cr).');
      showMessage(state, 'Rescue drone refuelled you to 35 fuel', 3);
    }
  }
}

export function refuelAtStation(state, dt) {
  const s = state.ship;
  const before = s.fuel;
  s.fuel = Math.min(SHIP.fuelMax, s.fuel + 34 * dt);
  return s.fuel - before;
}
