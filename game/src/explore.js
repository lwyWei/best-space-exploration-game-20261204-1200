// explore.js — one job: scanning, landing and surveying planets, plus
// docking at stations and jumping through gates. This is where the
// discoveries happen and the log fills up.

import { DOCK, GATE, LAND, RESOURCE_PRICES, SCAN } from './config.js';
import { currentSystem, nearestPlanet } from './systems.js';
import { addLog, showMessage } from './state.js';
import { bumpMission, setMission } from './missions.js';
import { collectResource, sellCargo } from './resources.js';
import { refuelAtStation } from './fuel.js';

const DISCOVERY_TEXT = {
  water: [
    'subsurface ocean detected — water ice in the regolith',
    'a river delta, frozen mid-flow, glitters below',
    'geysers venting vapour into a thin sky',
  ],
  ore: [
    'exposed metal veins run for kilometres across the plain',
    'a crater floor paved with raw ore nodules',
    'magnetic anomaly: a buried nickel-iron mass',
  ],
  artifact: [
    'a black monolith, warm to the touch, humming faintly',
    'ruins of a ring-shaped structure, older than any record',
    'a vault door etched with a star chart nobody recognises',
  ],
};

function discoveryLine(planet, rngPick) {
  const lines = DISCOVERY_TEXT[planet.resource] || ['strange readings, worth a closer look'];
  return lines[rngPick % lines.length];
}

export function updateExplore(state, input, dt, sounds) {
  const s = state.ship;
  const sys = currentSystem(state);
  const { planet, distance } = nearestPlanet(state);
  const speed = Math.hypot(s.vx, s.vy);

  // --- Scanning: hold E near an unscanned planet.
  if (planet && !planet.scanned && distance < SCAN.range && !s.landed && !s.docked) {
    if (input.isDown('e')) {
      state.scan.target = planet;
      state.scan.progress += dt / SCAN.seconds;
      if (Math.random() < dt * 6) sounds.ping();
      if (state.scan.progress >= 1) {
        planet.scanned = true;
        state.scan.target = null;
        state.scan.progress = 0;
        state.stats.scanned++;
        bumpMission(state, 'first-scan');
        addLog(state, `Scanned ${planet.name} (${planet.type}): ${planet.remaining} ${planet.resource} here.`);
        showMessage(state, `${planet.name} scanned — ${planet.remaining} ${planet.resource}`, 2.5);
        sounds.discover();
      }
    } else {
      state.scan.target = planet;
      state.scan.progress = Math.max(0, state.scan.progress - dt * 2);
    }
  } else {
    state.scan.target = null;
    state.scan.progress = 0;
  }

  // --- Landing: press L, slow, close to a scanned planet.
  if (input.wasPressed('l') && !s.landed && !s.docked && planet) {
    if (!planet.scanned) {
      showMessage(state, 'Scan this planet first (hold E)', 2);
    } else if (planet.surveyed && planet.remaining <= 0) {
      showMessage(state, `${planet.name} is already surveyed — nothing left here`, 2);
    } else if (distance > LAND.range) {
      showMessage(state, 'Too far to land — get closer', 2);
    } else if (speed > LAND.maxSpeed) {
      showMessage(state, 'Too fast to land — brake (Space) first', 2);
    } else {
      s.landed = planet;
      state.survey.target = planet;
      state.survey.progress = 0;
      showMessage(state, `Landed on ${planet.name} — surveying…`, 2);
      sounds.land();
    }
  }

  // --- Surveying while landed: hold still, the survey runs itself.
  if (s.landed) {
    state.survey.progress += dt / LAND.surveySeconds;
    if (Math.random() < dt * 3) sounds.tick();
    if (state.survey.progress >= 1) {
      const p = s.landed;
      const got = collectResource(state, p, p.remaining);
      const line = discoveryLine(p, state.stats.discoveries);
      state.stats.discoveries++;
      if (!p.surveyed) {
        p.surveyed = true;
        state.stats.surveyed++;
        bumpMission(state, 'cartographer');
        setMission(state, 'prospector', state.inv.ore);
        setMission(state, 'relic-hunter', state.inv.artifact);
      }
      addLog(state, `Surveyed ${p.name}: ${line}. Collected ${got} ${p.resource}.`);
      showMessage(state, `Surveyed ${p.name} — ${line}`, 4);
      sounds.discover();
      s.landed = null;
      state.survey.target = null;
      state.survey.progress = 0;
    }
    // Take off early with W.
    if (input.isDown('w', 'ArrowUp')) {
      s.landed = null;
      state.survey.target = null;
      state.survey.progress = 0;
      showMessage(state, 'Lifted off — survey interrupted', 2);
    }
  }

  // --- Docking: press L near the station, slow.
  const stationDist = Math.hypot(sys.station.x - s.x, sys.station.y - s.y);
  if (input.wasPressed('l') && !s.landed && !s.docked && stationDist < DOCK.range) {
    if (speed > DOCK.maxSpeed) {
      showMessage(state, 'Too fast to dock — brake (Space) first', 2);
    } else {
      s.docked = true;
      showMessage(state, 'Docked — refuelling, refilling oxygen, selling cargo…', 2.5);
      sounds.dock();
    }
  }
  if (s.docked) {
    refuelAtStation(state, dt);
    if (state.dock.progress === 0) {
      const value = sellCargo(state);
      if (value > 0) showMessage(state, `Docked — sold cargo for +${value} cr`, 3);
      state.dock.progress = 1;
    }
    if (input.isDown('w', 'ArrowUp')) {
      s.docked = false;
      state.dock.progress = 0;
      showMessage(state, 'Undocked — fly safe, Wayfinder', 2);
    }
  }

  // --- Jump gate: press J inside the ring.
  const gateDist = Math.hypot(sys.gate.x - s.x, sys.gate.y - s.y);
  if (input.wasPressed('j') && !s.landed && !s.docked && gateDist < GATE.range) {
    const next = (state.systemIndex + 1) % state.systems.length;
    state.systemIndex = next;
    state.visitedSystems.add(next);
    setMission(state, 'master-chart', state.visitedSystems.size);
    state.stats.jumps++;
    const target = currentSystem(state);
    state.ship.x = 0;
    state.ship.y = 620;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -Math.PI / 2;
    state.camera.x = 0;
    state.camera.y = 620;
    state.flash = 0.5;
    addLog(state, `Jumped through the gate into the ${target.name} system.`);
    showMessage(state, `Entered the ${target.name} system`, 3);
    sounds.jump();
  }
  return { planet, distance, stationDist, gateDist };
}
