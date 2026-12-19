// Deterministic screenshot scenes (?shot=cover|canyon|storm|landing):
// the maker frames each route mid-action so the cover shows the real game.
import { newFlight } from './flight-model.js';

export function shotFlight(name) {
  const setups = {
    cover: { mission: 0, dist: 1180, x: -0.12, y: 0.56, bank: 0.34, speed: 128, throttle: 0.72, fuel: 86, hull: 100, score: 1450, rings: 3, stars: 4, heading: 42, banner: true },
    canyon: { mission: 1, dist: 2100, x: 0.22, y: 0.48, bank: -0.48, speed: 142, throttle: 0.8, fuel: 64, hull: 87, score: 3200, rings: 5, stars: 3, heading: 118, banner: false },
    storm: { mission: 2, dist: 2600, x: -0.2, y: 0.6, bank: 0.42, speed: 121, throttle: 0.68, fuel: 41, hull: 74, score: 4750, rings: 3, stars: 2, heading: 206, banner: false },
    landing: { mission: 3, dist: 4680, x: 0.04, y: 0.24, bank: -0.1, speed: 84, throttle: 0.34, fuel: 38, hull: 92, score: 6100, rings: 5, stars: 5, heading: 270, banner: false },
  };
  const s = setups[name];
  if (!s) return null;
  const f = newFlight(s.mission, s.score);
  Object.assign(f, {
    mode: 'flying', dist: s.dist, x: s.x, y: s.y, bank: s.bank, pitchVis: 0.18,
    speedKt: s.speed, throttle: s.throttle, fuel: s.fuel, hull: s.hull,
    ringsHit: s.rings, starsHit: s.stars, heading: s.heading, time: 21,
    cargoLeft: f.mission.cargoPads, showBanner: s.banner, frozenShot: true,
  });
  // Mark already-flown rings done so counters and the world agree.
  let marked = 0;
  for (const it of f.items) {
    if (it.kind === 'ring' && it.dist < f.dist && marked < s.rings) { it.done = true; marked++; }
    if (it.kind === 'star' && it.dist < f.dist) it.done = true;
  }
  // Guarantee one hero ring dead ahead; push the rest back so they read as
  // depth, and clear pickups that would clutter the hero ring.
  const upcoming = f.items.filter((it) => it.kind === 'ring' && !it.done);
  upcoming.forEach((it, i) => {
    if (name === 'landing') { it.done = true; return; }
    it.dist = f.dist + 640 + i * 950;
    it.x = f.x + (i === 0 ? 0.08 : (i % 2 ? -0.42 : 0.45));
    it.y = f.y + (i === 0 ? 0.03 : 0.12);
  });
  for (const it of f.items)
    if ((it.kind === 'star' || it.kind === 'fuel') && it.dist > f.dist && it.dist < f.dist + 1050) it.done = true;
  // One star off the wingtip and one fuel can in view sell the pickups.
  const star = f.items.find((it) => it.kind === 'star' && it.dist > f.dist + 1050);
  if (star) { star.done = false; star.dist = f.dist + 1250; star.x = f.x - 0.92; star.y = f.y + 0.2; }
  f.windNow = f.mission.wind * 0.24;
  const pads = f.items.filter((it) => it.kind === 'pad' && !it.done);
  pads.forEach((it, i) => { it.dist = f.dist + 980 + i * 1100; it.x = f.x + (i % 2 ? -0.3 : 0.34); });
  if (name === 'storm') f.crates.push({ dist: f.dist + 340, x: f.x + 0.1, y: 0.36, vy: 0.2, done: false });
  f.popups.push({ text: name === 'landing' ? 'RWY 27 AHEAD — 84 KT · GEAR DOWN' : `RING +400  (${s.rings}/${f.mission.rings})`, color: '#ffd166', t: 0.2 });
  return f;
}
