// resources.js — one job: the cargo hold and the credit purse.
// Surveying a planet loads its resource; docking sells the cargo.

import { RESOURCE_LABELS, RESOURCE_PRICES } from './config.js';
import { addLog } from './state.js';

export function collectResource(state, planet, amount) {
  const take = Math.min(amount, planet.remaining);
  if (take <= 0) return 0;
  planet.remaining -= take;
  state.inv[planet.resource] += take;
  return take;
}

export function cargoTotal(state) {
  return state.inv.ore + state.inv.water + state.inv.artifact;
}

export function sellCargo(state) {
  const { ore, water, artifact } = state.inv;
  const value = ore * RESOURCE_PRICES.ore + water * RESOURCE_PRICES.water + artifact * RESOURCE_PRICES.artifact;
  if (value <= 0) return 0;
  state.inv.ore = 0;
  state.inv.water = 0;
  state.inv.artifact = 0;
  state.inv.credits += value;
  addLog(state, `Sold cargo at the station: ${ore} ore, ${water} water, ${artifact} artifacts → +${value} cr.`);
  return value;
}

export function resourceLabel(resource) {
  return RESOURCE_LABELS[resource] ?? resource;
}
