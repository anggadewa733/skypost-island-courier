// Flight state and rules: throttle discipline, stall, wind, fuel, hull, scoring.
import { PLANE, SCORE, clamp } from './config.js';
import { buildRoute, missionByIndex } from './missions.js';

export function newFlight(missionIndex, carryScore = 0) {
  const mission = missionByIndex(missionIndex);
  return {
    missionIndex, mission, items: buildRoute(mission),
    mode: 'menu', time: 0, dist: 0, x: 0, y: 0.52, bank: 0, pitchVis: 0,
    heading: 27, speedKt: 112, throttle: 0.62, fuel: mission.startFuel, hull: 100,
    score: carryScore, ringsHit: 0, starsHit: 0, cargoHit: 0, cargoLeft: mission.cargoPads,
    crates: [], particles: [], popups: [], shake: 0, flash: 0, message: '', messageT: 0,
    stall: false, windNow: 0, finished: false, landed: false, grade: '', camera: 'chase',
    invulnT: 0, alarmT: 0, bestCombo: 0, combo: 0,
  };
}
export function altFt(f) { return Math.round(f.y * PLANE.maxAltFt); }
export function progress(f) { return clamp(f.dist / f.mission.lengthM, 0, 1); }
export function timeLeft(f) { return Math.max(0, f.mission.timeLimitSec - f.time); }
function popup(f, text, color = '#fff7e6') { f.popups.push({ text, color, t: 0 }); if (f.popups.length > 4) f.popups.shift(); }
function burst(f, x, y, color, n = 16) {
  for (let i = 0; i < n; i++) f.particles.push({ x, y, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5, t: 0, color });
}
export function dropCargo(f, audio) {
  if (f.mode !== 'flying' || f.cargoLeft <= 0) return false;
  f.cargoLeft--;
  f.crates.push({ dist: f.dist + 30, x: f.x, y: f.y, vy: 0, done: false });
  popup(f, 'CRATE AWAY!', '#ffd166'); audio?.cargo();
  return true;
}
function damage(f, amount, why, audio) {
  if (f.invulnT > 0) return;
  f.hull = Math.max(0, f.hull - amount);
  f.shake = Math.max(f.shake, 0.55); f.flash = 0.5; f.invulnT = 1.1; f.combo = 0;
  popup(f, `${why}  HULL ${Math.round(f.hull)}%`, '#ff5964');
  burst(f, f.x, f.y, '#ff8c42', 22);
  audio?.thud();
  if (f.hull <= 0) endFlight(f, false, 'HULL GONE — DITCHED IN THE BAY', audio);
}
export function endFlight(f, won, reason, audio) {
  if (f.finished) return;
  f.finished = true; f.mode = 'done'; f.landed = won; f.message = reason;
  const ringRate = f.mission.rings ? f.ringsHit / f.mission.rings : 1;
  f.grade = !won ? '—' : (ringRate >= 0.9 && f.hull > 80 ? 'S · POSTMASTER' : ringRate >= 0.7 ? 'A · SKY COURIER' : ringRate >= 0.45 ? 'B · MAIL PILOT' : 'C · ROOKIE RUNNER');
  if (won) { f.score += Math.round(f.fuel * 4 + f.hull * 3 + timeLeft(f) * 8); audio?.fanfare(); }
}
export function stepFlight(f, intent, dt, audio) {
  f.messageT = Math.max(0, f.messageT - dt);
  f.shake = Math.max(0, f.shake - dt * 1.8);
  f.flash = Math.max(0, f.flash - dt * 1.6);
  f.invulnT = Math.max(0, f.invulnT - dt);
  for (const p of f.popups) p.t += dt;
  f.popups = f.popups.filter((p) => p.t < 1.7);
  for (const p of f.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt - dt * 0.12; }
  f.particles = f.particles.filter((p) => p.t < 0.9);
  if (f.mode !== 'flying') return;
  f.time += dt;
  // Throttle is a decision: climb and boost spend the fuel gauge.
  if (intent.throttleUp) f.throttle = clamp(f.throttle + dt * 0.55, 0, 1);
  if (intent.throttleDown) f.throttle = clamp(f.throttle - dt * 0.65, 0, 1);
  const boosting = intent.boost && f.fuel > 0;
  const targetSpeed = PLANE.minSpeedKt + f.throttle * (PLANE.maxSpeedKt - PLANE.minSpeedKt)
    + (boosting ? PLANE.boostThrustKt : 0) - (intent.brake ? 38 : 0) - intent.pitch * 14;
  f.speedKt += clamp(targetSpeed - f.speedKt, -dt * 42, dt * 30);
  f.fuel = Math.max(0, f.fuel - dt * (PLANE.fuelBurnPerSec * (0.35 + f.throttle) + (boosting ? PLANE.boostBurnPerSec : 0)));
  f.stall = f.speedKt < PLANE.stallKt;
  if (f.stall) { f.alarmT -= dt; if (f.alarmT <= 0) { audio?.alarm(); f.alarmT = 0.55; } }
  // Bank turns the nose; pitch trades speed for altitude.
  f.bank += clamp(intent.roll * 0.92 - f.bank, -dt * 3.2, dt * 3.2);
  f.pitchVis += clamp(intent.pitch - f.pitchVis, -dt * 4, dt * 4);
  f.heading = (f.heading + f.bank * dt * 26 + 360) % 360;
  f.windNow = f.mission.wind * Math.sin(f.time * 0.7 + f.dist * 0.0012) * 0.34;
  f.x = clamp(f.x + (f.bank * PLANE.lateralRate + f.windNow) * dt, -1.25, 1.25);
  const lift = f.stall ? -0.34 : intent.pitch * PLANE.climbRate * clamp(f.speedKt / PLANE.cruiseKt, 0.45, 1.25);
  f.y = clamp(f.y + lift * dt - (f.fuel <= 0 ? dt * 0.07 : 0), 0, 1);
  const prevDist = f.dist;
  f.dist += f.speedKt * 0.514 * dt * 2.1; // arcade metres: a route is a 60-90 s sortie
  // Ground contact: a landing only counts on the final strip, slow and centred.
  if (f.y <= 0.012) {
    const onStrip = f.mission.landing && f.dist > f.mission.lengthM - 650 && Math.abs(f.x) < 0.3;
    if (onStrip && f.speedKt < 96) {
      const soft = f.speedKt < 78 && Math.abs(f.bank) < 0.25;
      f.score += soft ? SCORE.softLanding : SCORE.landing;
      popup(f, soft ? `SOFT LANDING +${SCORE.softLanding}` : `LANDED +${SCORE.landing}`, '#39e08a');
      endFlight(f, true, soft ? 'TOUCHDOWN — BUTTER-SMOOTH ON RWY 27' : 'TOUCHDOWN ON RWY 27', audio);
    } else if (f.dist > 300) damage(f, 34, 'GROUND STRIKE!', audio), f.y = 0.16;
  }
  // Route items resolve as they pass the nose.
  for (const it of f.items) {
    if (it.done || it.missed || it.hit) continue;
    if (it.kind === 'bird') { it.x += Math.sin(f.time * 2 + it.phase) * dt * 0.22; it.y += Math.cos(f.time * 3 + it.phase) * dt * 0.05; }
    if (prevDist < it.dist && f.dist >= it.dist) {
      const dx = Math.abs(it.x - f.x), dy = Math.abs((it.y ?? 0) - f.y);
      if (it.kind === 'ring') {
        if (dx < 0.3 && dy < 0.24) {
          it.done = true; f.ringsHit++; f.combo++; f.bestCombo = Math.max(f.bestCombo, f.combo);
          const perfect = dx < 0.11 && dy < 0.09;
          const pts = (perfect ? SCORE.perfectRing : SCORE.ring) + Math.min(200, (f.combo - 1) * 25);
          f.score += pts; popup(f, `${perfect ? 'PERFECT RING' : 'RING'} +${pts}  (${f.ringsHit}/${f.mission.rings})`, perfect ? '#ffd166' : '#39e08a');
          burst(f, it.x, it.y, '#ffb703', 20); audio?.ring(perfect);
        } else { it.missed = true; f.combo = 0; popup(f, 'RING MISSED', '#ffd166'); }
      } else if (it.kind === 'star' && dx < 0.24 && dy < 0.2) {
        it.done = true; f.starsHit++; f.score += SCORE.star; popup(f, `STAR +${SCORE.star}`, '#ffe66d'); burst(f, it.x, it.y, '#ffe66d', 12); audio?.star();
      } else if (it.kind === 'fuel' && dx < 0.26 && dy < 0.22) {
        it.done = true; f.fuel = Math.min(100, f.fuel + 34); f.score += SCORE.fuelCan;
        popup(f, 'FUEL +34%', '#39e08a'); burst(f, it.x, it.y, '#39e08a', 14); audio?.fuel();
      } else if (it.kind === 'tower' && dx < 0.17 && f.y < it.h) {
        it.hit = true; damage(f, 22, 'TOWER CLIP!', audio);
      } else if (it.kind === 'bird' && dx < 0.18 && dy < 0.16) {
        it.hit = true; damage(f, 13, 'BIRD STRIKE!', audio);
      }
    }
  }
  // Falling crates: lead the pad, drop early at speed.
  for (const c of f.crates) {
    if (c.done) continue;
    c.vy += dt * 0.42; c.y -= c.vy * dt; c.dist += f.speedKt * 0.514 * dt * 2.0; // keeps the plane's momentum: lead the pad ~200 m
    if (c.y <= 0.02) {
      c.done = true;
      const pad = f.items.find((it) => it.kind === 'pad' && !it.done && Math.abs(it.dist - c.dist) < 260 && Math.abs(it.x - c.x) < 0.34);
      if (pad) { pad.done = true; f.cargoHit++; f.score += SCORE.cargo; popup(f, `CARGO DELIVERED +${SCORE.cargo} (${f.cargoHit}/${f.mission.cargoPads})`, '#39e08a'); audio?.cargo(); }
      else popup(f, 'CRATE IN THE SEA…', '#ffd166');
    }
  }
  if (f.fuel <= 0 && f.y <= 0.05 && !f.finished) endFlight(f, false, 'OUT OF FUEL — DEAD-STICK DITCHING', audio);
  if (timeLeft(f) <= 0 && !f.finished) endFlight(f, false, 'SHIFT OVER — THE MAIL IS LATE', audio);
  if (f.dist >= f.mission.lengthM && !f.finished) {
    if (f.mission.landing) endFlight(f, false, 'FLEW PAST RWY 27 — NO LANDING, NO PAY', audio);
    else endFlight(f, true, 'ROUTE COMPLETE — MAIL DELIVERED', audio);
  }
}
export function nextObjective(f) {
  const ahead = f.items.filter((it) => !it.done && !it.missed && it.dist > f.dist && (it.kind === 'ring' || it.kind === 'pad'));
  if (ahead.length) { const n = ahead[0]; return { label: n.kind === 'ring' ? 'NEXT RING' : 'DROP PAD', metres: Math.max(0, Math.round(n.dist - f.dist)), x: n.x, y: n.y }; }
  return { label: f.mission.landing ? 'RWY 27' : 'FINISH', metres: Math.max(0, Math.round(f.mission.lengthM - f.dist)), x: 0, y: 0.1 };
}
