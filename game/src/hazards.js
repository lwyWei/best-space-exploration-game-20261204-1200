// hazards.js — one job: everything that can hurt the Wayfinder.
// Asteroid belts, solar flares, and void pirates with slow plasma shots.

import { ASTEROID, FLARE, PIRATE } from './config.js';
import { currentSystem } from './systems.js';
import { addLog, setScreen } from './state.js';

export function updateHazards(state, dt, sounds) {
  const s = state.ship;
  const sys = currentSystem(state);

  // --- Solar flare cycle: calm, then a warning, then the flare itself.
  const flare = state.flare;
  flare.timer += dt;
  if (flare.phase === 'calm' && flare.timer > FLARE.period) {
    flare.phase = 'warn';
    flare.timer = 0;
    addLog(state, 'SOLAR FLARE WARNING — take shelter on a planet or dock!');
    sounds.alarm();
  } else if (flare.phase === 'warn' && flare.timer > FLARE.warnSeconds) {
    flare.phase = 'flare';
    flare.timer = 0;
    state.flash = 0.4;
    sounds.alarm();
  } else if (flare.phase === 'flare' && flare.timer > FLARE.flareSeconds) {
    flare.phase = 'calm';
    flare.timer = 0;
  }
  if (flare.phase === 'flare' && !s.landed && !s.docked) {
    damageShip(state, FLARE.dps * dt, 'Caught in a solar flare with no shelter');
  }

  if (s.landed || s.docked) return;

  // --- Asteroids: a hit damages the hull and knocks the ship away.
  for (const a of sys.asteroids) {
    const d = Math.hypot(a.x - s.x, a.y - s.y);
    if (d < a.radius + 14) {
      damageShip(state, ASTEROID.damage, 'Hull torn open by an asteroid');
      const push = Math.max(1, d);
      s.vx += ((s.x - a.x) / push) * 220;
      s.vy += ((s.y - a.y) / push) * 220;
      a.angle += 0.2;
      burst(state, s.x, s.y, '#c9c9c9', 10);
      sounds.hit();
      break;
    }
  }

  // --- Pirates: drift in, shoot when close, pay a bounty when destroyed.
  if (sys.pirates.length < PIRATE.count && Math.random() < dt * 0.08) {
    const a = Math.random() * Math.PI * 2;
    sys.pirates.push({
      x: s.x + Math.cos(a) * 900, y: s.y + Math.sin(a) * 900,
      vx: 0, vy: 0, hull: PIRATE.hull, cooldown: 1.5, angle: 0,
    });
    addLog(state, 'Void pirates on the scope — they are closing in.');
  }
  for (const p of sys.pirates) {
    const dx = s.x - p.x;
    const dy = s.y - p.y;
    const d = Math.hypot(dx, dy);
    p.angle = Math.atan2(dy, dx);
    if (d < PIRATE.aggroRange) {
      p.vx += (dx / d) * 60 * dt;
      p.vy += (dy / d) * 60 * dt;
    }
    p.vx *= Math.exp(-0.4 * dt);
    p.vy *= Math.exp(-0.4 * dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.cooldown -= dt;
    if (d < PIRATE.fireRange && p.cooldown <= 0) {
      p.cooldown = PIRATE.fireCooldown;
      state.pirateShots.push({
        x: p.x, y: p.y,
        vx: Math.cos(p.angle) * PIRATE.bulletSpeed,
        vy: Math.sin(p.angle) * PIRATE.bulletSpeed,
        life: 3,
      });
      sounds.shoot();
    }
  }
  for (const shot of state.pirateShots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (Math.hypot(shot.x - s.x, shot.y - s.y) < 16) {
      shot.life = 0;
      damageShip(state, PIRATE.bulletDamage, 'Shot down by void pirates');
      burst(state, s.x, s.y, '#ff5a5a', 8);
      sounds.hit();
    }
  }
  state.pirateShots = state.pirateShots.filter((sh) => sh.life > 0);

  // --- Player shots: mouse click fires toward the cursor.
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    for (const p of sys.pirates) {
      if (Math.hypot(b.x - p.x, b.y - p.y) < 18) {
        b.life = 0;
        p.hull -= 10;
        burst(state, b.x, b.y, '#ffd76a', 6);
        sounds.hit();
        if (p.hull <= 0) {
          p.dead = true;
          state.inv.credits += PIRATE.bounty;
          state.stats.piratesDown++;
          addLog(state, `Pirate raider destroyed — bounty +${PIRATE.bounty} cr.`);
          burst(state, p.x, p.y, '#ff9a4d', 22);
          sounds.explosion();
        }
      }
    }
  }
  state.bullets = state.bullets.filter((b) => b.life > 0);
  sys.pirates = sys.pirates.filter((p) => !p.dead);
}

export function damageShip(state, amount, reason) {
  const s = state.ship;
  if (state.screen !== 'playing') return;
  s.hull = Math.max(0, s.hull - amount);
  if (s.hull <= 0) {
    burst(state, s.x, s.y, '#ff7a2a', 30);
    setScreen(state, 'over', reason);
    addLog(state, `MISSION FAILED — ${reason}.`);
  }
}

export function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.6 + Math.random() * 0.5, maxLife: 1.1, size: 2 + Math.random() * 3,
      color,
    });
  }
}
