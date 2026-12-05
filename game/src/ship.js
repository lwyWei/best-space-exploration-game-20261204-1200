// ship.js — one job: the Wayfinder's flight model.
// Thrust accelerates, drag bleeds speed, and the ship drifts: flying is
// steering a moving mass, not pointing a cursor.

import { SHIP } from './config.js';

export function updateShip(state, input, dt) {
  const s = state.ship;
  if (s.landed || s.docked) {
    s.vx = 0;
    s.vy = 0;
    s.thrusting = false;
    return;
  }
  const thrust = input.isDown('w', 'ArrowUp');
  const brake = input.isDown(' ') || input.isDown('s', 'ArrowDown');
  const left = input.isDown('a', 'ArrowLeft');
  const right = input.isDown('d', 'ArrowRight');

  if (left) s.angle -= SHIP.turnSpeed * dt;
  if (right) s.angle += SHIP.turnSpeed * dt;

  s.thrusting = false;
  if (thrust && s.fuel > 0) {
    s.vx += Math.cos(s.angle) * SHIP.thrustAccel * dt;
    s.vy += Math.sin(s.angle) * SHIP.thrustAccel * dt;
    s.thrusting = true;
    s.fuel = Math.max(0, s.fuel - SHIP.fuelBurn * dt);
    spawnExhaust(state, dt);
  }
  if (brake) {
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brake * dt);
      s.vx -= (s.vx / speed) * cut;
      s.vy -= (s.vy / speed) * cut;
    }
    s.braking = true;
  } else {
    s.braking = false;
  }

  // Drag and the speed cap.
  const drag = Math.exp(-SHIP.drag * dt);
  s.vx *= drag;
  s.vy *= drag;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > SHIP.maxSpeed) {
    s.vx = (s.vx / speed) * SHIP.maxSpeed;
    s.vy = (s.vy / speed) * SHIP.maxSpeed;
  }

  s.x += s.vx * dt;
  s.y += s.vy * dt;
  state.stats.distance += speed * dt;

  // The Reach has an edge: the gate is the way out, not the void.
  const edge = 2350;
  const dist = Math.hypot(s.x, s.y);
  if (dist > edge) {
    const push = (dist - edge) / dist;
    s.x -= s.x * push * 0.02;
    s.y -= s.y * push * 0.02;
  }
}

function spawnExhaust(state, dt) {
  const s = state.ship;
  const bx = s.x - Math.cos(s.angle) * 16;
  const by = s.y - Math.sin(s.angle) * 16;
  state.particles.push({
    x: bx, y: by,
    vx: -Math.cos(s.angle) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(s.angle) * 90 + (Math.random() - 0.5) * 40,
    life: 0.45, maxLife: 0.45, size: 3.5,
    color: Math.random() < 0.5 ? '#ffb347' : '#ff7a2a',
  });
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}
