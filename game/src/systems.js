// systems.js — one job: build the three star systems of the Reach.
// Planets orbit their star; each system has a refuel station, a jump gate
// and an asteroid belt. Seeded, so the same seed builds the same Reach.

import { ASTEROID, PLANET_POOLS, SYSTEM_COLORS, SYSTEM_NAMES, SYSTEM_SUBTITLES } from './config.js';
import { angle, mulberry32, range } from './random.js';

export function buildSystems(seed) {
  const rng = mulberry32(seed);
  const systems = [];
  for (let i = 0; i < 3; i++) {
    const planets = PLANET_POOLS[i].map((def, j) => {
      const orbit = 520 + j * 330 + range(rng, -40, 40);
      return {
        id: `s${i}p${j}`,
        name: def.name,
        type: def.type,
        color: def.color,
        resource: def.resource,
        amount: def.amount,
        orbit,
        radius: range(rng, 42, 78),
        angle: angle(rng),
        speed: range(rng, 0.02, 0.05) * (rng() < 0.5 ? 1 : -1),
        x: 0, y: 0,
        scanned: false,
        surveyed: false,
        remaining: def.amount,
        ring: def.type.includes('world') && rng() < 0.25,
      };
    });
    // A station parked off the star, and a gate at the rim.
    const stationAngle = angle(rng);
    const gateAngle = stationAngle + Math.PI * 0.8;
    const asteroids = [];
    for (let k = 0; k < ASTEROID.beltCount; k++) {
      const a = angle(rng);
      const r = range(rng, 1080, 1420);
      asteroids.push({
        x: Math.cos(a) * r, y: Math.sin(a) * r,
        vx: 0, vy: 0, radius: range(rng, ASTEROID.radiusMin, ASTEROID.radiusMax),
        angle: a, orbit: r, speed: range(rng, 0.03, 0.07), spin: range(rng, -1, 1),
      });
    }
    // Background stars for the parallax starfield, per system.
    const stars = [];
    for (let k = 0; k < 260; k++) {
      stars.push({ x: range(rng, -2600, 2600), y: range(rng, -2600, 2600), r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2) });
    }
    systems.push({
      index: i,
      name: SYSTEM_NAMES[i],
      subtitle: SYSTEM_SUBTITLES[i],
      color: SYSTEM_COLORS[i],
      planets,
      station: { x: Math.cos(stationAngle) * 380, y: Math.sin(stationAngle) * 380 },
      gate: { x: Math.cos(gateAngle) * 1980, y: Math.sin(gateAngle) * 1980 },
      asteroids,
      stars,
      pirates: [],
    });
  }
  return systems;
}

export function currentSystem(state) {
  return state.systems[state.systemIndex];
}

// Advance every orbit by dt seconds; planet positions follow their angle.
export function updateOrbits(state, dt) {
  for (const sys of state.systems) {
    for (const p of sys.planets) {
      p.angle += p.speed * dt;
      p.x = Math.cos(p.angle) * p.orbit;
      p.y = Math.sin(p.angle) * p.orbit;
    }
    for (const a of sys.asteroids) {
      a.angle += a.speed * dt;
      a.x = Math.cos(a.angle) * a.orbit;
      a.y = Math.sin(a.angle) * a.orbit;
    }
  }
}

export function nearestPlanet(state) {
  const sys = currentSystem(state);
  let best = null;
  let bestD = Infinity;
  for (const p of sys.planets) {
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, distance: bestD };
}
