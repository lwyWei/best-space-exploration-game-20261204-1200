// oxygen.js — one job: oxygen. It drains slowly everywhere except docked
// or landed, and running out ends the run. The station is the only refill.

import { SHIP } from './config.js';
import { addLog } from './state.js';

export function updateOxygen(state, dt) {
  const s = state.ship;
  if (s.landed || s.docked) {
    s.oxygen = Math.min(SHIP.oxygenMax, s.oxygen + 22 * dt);
    return;
  }
  s.oxygen = Math.max(0, s.oxygen - SHIP.oxygenDrain * dt);
  if (s.oxygen < 25 && !s.lowO2warned) {
    s.lowO2warned = true;
    addLog(state, 'WARNING: oxygen below 25%. Return to a station to refill.');
  }
  if (s.oxygen > 30) s.lowO2warned = false;
}
