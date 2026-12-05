// render.js — one job: draw the world on the canvas.
// Stars, nebulae, the sun, planets with rings, the station, the gate,
// asteroids, pirates, the Wayfinder, particles and shots.

import { VIEW_H, VIEW_W } from './config.js';
import { currentSystem } from './systems.js';

export function drawWorld(ctx, state) {
  const cam = state.camera;
  const sys = currentSystem(state);

  // Deep space.
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebula wash, fixed to the world.
  drawNebula(ctx, cam, '#1a2a55', -900, -700, 900);
  drawNebula(ctx, cam, '#3d1a4d', 1100, 800, 800);
  drawNebula(ctx, cam, '#0d3a3a', 300, -1100, 700);

  // Parallax starfield.
  const t = state.time;
  for (const st of sys.stars) {
    const px = st.x - cam.x * 0.55 + VIEW_W / 2;
    const py = st.y - cam.y * 0.55 + VIEW_H / 2;
    if (px < -4 || px > VIEW_W + 4 || py < -4 || py > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.5 + st.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(px, py, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbit guides.
  ctx.strokeStyle = 'rgba(140,170,255,0.10)';
  ctx.lineWidth = 1;
  for (const p of sys.planets) {
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The sun.
  const sx = VIEW_W / 2 - cam.x;
  const sy = VIEW_H / 2 - cam.y;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
  glow.addColorStop(0, sys.color);
  glow.addColorStop(0.25, sys.color + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sys.color;
  ctx.beginPath();
  ctx.arc(sx, sy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();

  // Asteroid belt.
  for (const a of sys.asteroids) drawAsteroid(ctx, a, cam);

  // Jump gate.
  drawGate(ctx, sys.gate, cam, state.time);

  // Station.
  drawStation(ctx, sys.station, cam, state.time);

  // Planets.
  for (const p of sys.planets) drawPlanet(ctx, p, cam, state);

  // Pirates.
  for (const p of sys.pirates) drawPirate(ctx, p, cam);

  // Shots.
  ctx.fillStyle = '#ffd76a';
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x - cam.x + VIEW_W / 2, b.y - cam.y + VIEW_H / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff5a5a';
  for (const b of state.pirateShots) {
    ctx.beginPath();
    ctx.arc(b.x - cam.x + VIEW_W / 2, b.y - cam.y + VIEW_H / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x + VIEW_W / 2, p.y - cam.y + VIEW_H / 2, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The Wayfinder.
  if (state.screen !== 'title') drawShip(ctx, state);

  // Scan ring.
  if (state.scan.target && state.scan.progress > 0) {
    const p = state.scan.target;
    const px = p.x - cam.x + VIEW_W / 2;
    const py = p.y - cam.y + VIEW_H / 2;
    ctx.strokeStyle = '#7ee8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scan.progress);
    ctx.stroke();
  }
}

function drawNebula(ctx, cam, color, x, y, r) {
  const px = x - cam.x * 0.25 + VIEW_W / 2;
  const py = y - cam.y * 0.25 + VIEW_H / 2;
  const g = ctx.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, color + '33');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawAsteroid(ctx, a, cam) {
  const px = a.x - cam.x + VIEW_W / 2;
  const py = a.y - cam.y + VIEW_H / 2;
  if (px < -60 || px > VIEW_W + 60 || py < -60 || py > VIEW_H + 60) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(a.angle * 0.4);
  ctx.fillStyle = '#8a8f9e';
  ctx.strokeStyle = '#5a5f6e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const rr = a.radius * (0.75 + ((i * 37) % 10) / 28);
    if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGate(ctx, gate, cam, t) {
  const px = gate.x - cam.x + VIEW_W / 2;
  const py = gate.y - cam.y + VIEW_H / 2;
  if (px < -120 || px > VIEW_W + 120 || py < -120 || py > VIEW_H + 120) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(t * 0.4);
  ctx.strokeStyle = '#b48ce8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(180,140,232,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#e8d8ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JUMP GATE  ·  press J', px, py + 82);
}

function drawStation(ctx, st, cam, t) {
  const px = st.x - cam.x + VIEW_W / 2;
  const py = st.y - cam.y + VIEW_H / 2;
  if (px < -120 || px > VIEW_W + 120 || py < -120 || py > VIEW_H + 120) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.sin(t * 0.5) * 0.08);
  ctx.fillStyle = '#2a3550';
  ctx.strokeStyle = '#7ee8ff';
  ctx.lineWidth = 2;
  ctx.fillRect(-34, -12, 68, 24);
  ctx.strokeRect(-34, -12, 68, 24);
  ctx.fillStyle = '#7ee8ff';
  ctx.fillRect(-8, -26, 16, 14);
  ctx.fillRect(-8, 12, 16, 14);
  ctx.restore();
  const blink = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#7ee8ff';
  ctx.beginPath();
  ctx.arc(px, py - 32, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#cfe9ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STATION  ·  dock with L', px, py + 52);
}

function drawPlanet(ctx, p, cam, state) {
  const px = p.x - cam.x + VIEW_W / 2;
  const py = p.y - cam.y + VIEW_H / 2;
  if (px < -160 || px > VIEW_W + 160 || py < -160 || py > VIEW_H + 160) return;
  const g = ctx.createRadialGradient(px - p.radius * 0.35, py - p.radius * 0.35, p.radius * 0.1, px, py, p.radius);
  g.addColorStop(0, lighten(p.color));
  g.addColorStop(0.6, p.color);
  g.addColorStop(1, shade(p.color));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(px, py, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface mottling, fixed per planet.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const seed = p.id.charCodeAt(2) * 7 + p.id.charCodeAt(3);
  for (let i = 0; i < 4; i++) {
    const a = ((seed + i * 97) % 360) * (Math.PI / 180);
    const rr = p.radius * (0.35 + ((seed + i * 13) % 40) / 100);
    ctx.beginPath();
    ctx.arc(px + Math.cos(a) * rr, py + Math.sin(a) * rr, p.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.ring) {
    ctx.strokeStyle = 'rgba(220,225,255,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(px, py, p.radius * 1.6, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Survey state markers.
  if (p.surveyed) {
    ctx.strokeStyle = '#5fbf6a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.scanned) {
    ctx.strokeStyle = 'rgba(126,232,255,0.8)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, px, py - p.radius - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px system-ui, sans-serif';
  const status = p.surveyed ? 'surveyed ✓' : p.scanned ? `${p.type} · ${p.remaining} ${p.resource}` : p.type;
  ctx.fillText(status, px, py + p.radius + 24);
}

function drawPirate(ctx, p, cam) {
  const px = p.x - cam.x + VIEW_W / 2;
  const py = p.y - cam.y + VIEW_H / 2;
  if (px < -60 || px > VIEW_W + 60 || py < -60 || py > VIEW_H + 60) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#c22f3d';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff8a8a';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PIRATE', px, py - 22);
}

function drawShip(ctx, state) {
  const s = state.ship;
  const cam = state.camera;
  const px = s.x - cam.x + VIEW_W / 2;
  const py = s.y - cam.y + VIEW_H / 2;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(s.angle);
  if (s.thrusting) {
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - fl, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eefc';
  ctx.strokeStyle = '#7ee8ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a3550';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (s.landed) {
    ctx.fillStyle = '#5fbf6a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const pct = Math.round(state.survey.progress * 100);
    ctx.fillText(`SURVEYING ${s.landed.name}… ${pct}%`, px, py + 42);
  } else if (s.docked) {
    ctx.fillStyle = '#7ee8ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED — refuelled · oxygen refilled · cargo sold', px, py + 42);
  }
}

function lighten(hex) {
  return shadeHex(hex, 70);
}
function shade(hex) {
  return shadeHex(hex, -60);
}
function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
