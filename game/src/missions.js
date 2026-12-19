// The four courier routes. Each is a different job, not a recolour:
// dawn rings, a canyon slalom, a storm cargo run, and a night landing.
export const MISSIONS = [
  {
    id: 'dawn-coast', name: '1 · DAWN COAST', job: 'Thread 8 gold rings over the harbour',
    lengthM: 5200, rings: 8, stars: 10, towers: 5, birds: 3, fuelCans: 2, cargoPads: 0,
    wind: 0, timeLimitSec: 62, startFuel: 100, landing: false,
    sky: ['#7ec8f7', '#cdeffd', '#ffe9b8'], sun: '#fff3b0', sunX: 1010, sunY: 118,
    sea: '#1b7fbf', land: ['#57b25e', '#3f9e57', '#8fd07a', '#e8d28a'], hill: '#2e7d5b', hillFar: '#7fb8a4',
    cloud: 'rgba(255,255,255,0.92)', accent: '#ffb703',
  },
  {
    id: 'canyon-slalom', name: '2 · CANYON SLALOM', job: 'Slalom 10 rings between the red towers',
    lengthM: 6400, rings: 10, stars: 8, towers: 16, birds: 5, fuelCans: 2, cargoPads: 0,
    wind: 0.25, timeLimitSec: 72, startFuel: 92, landing: false,
    sky: ['#f7a56b', '#ffd9a0', '#fff0c9'], sun: '#fff7cc', sunX: 240, sunY: 150,
    sea: '#2a9d8f', land: ['#d98e4a', '#c46a35', '#eab676', '#a8542f'], hill: '#9c4a2d', hillFar: '#cf8552',
    cloud: 'rgba(255,244,220,0.9)', accent: '#ff6b4a',
  },
  {
    id: 'storm-mail', name: '3 · STORM MAIL', job: 'Drop 3 crates on the lit pads — mind the gusts',
    lengthM: 7200, rings: 6, stars: 6, towers: 9, birds: 8, fuelCans: 3, cargoPads: 3,
    wind: 1, timeLimitSec: 82, startFuel: 84, landing: false,
    sky: ['#33415e', '#5b6b8c', '#93a7c4'], sun: '#dfe9ff', sunX: 1080, sunY: 96,
    sea: '#14506e', land: ['#2f6b4f', '#24543f', '#47795a', '#6b7f5e'], hill: '#1d4034', hillFar: '#3d5c52',
    cloud: 'rgba(210,222,240,0.85)', accent: '#12b5a5',
  },
  {
    id: 'night-landing', name: '4 · NIGHT LANDING', job: 'Ride the approach lights and land soft on RWY 27',
    lengthM: 5600, rings: 5, stars: 8, towers: 7, birds: 2, fuelCans: 2, cargoPads: 1,
    wind: 0.4, timeLimitSec: 76, startFuel: 88, landing: true,
    sky: ['#081a38', '#12325e', '#2b4a7a'], sun: '#f4f7ff', sunX: 180, sunY: 92,
    sea: '#0a2e4f', land: ['#173d2e', '#123325', '#1f4d38', '#2a5a40'], hill: '#0e2a22', hillFar: '#1b3d34',
    cloud: 'rgba(180,200,235,0.55)', accent: '#ffd166',
  },
];
export function missionByIndex(i) { return MISSIONS[Math.max(0, Math.min(MISSIONS.length - 1, i))]; }
// Deterministic layout so every pilot flies the same route and screenshots repeat.
export function seededRandom(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function buildRoute(mission, seed = 7) {
  const rnd = seededRandom(seed + mission.lengthM);
  const items = [];
  const spread = (count, from, to) => Array.from({ length: count }, (_, i) => from + (to - from) * ((i + 0.5) / count) + (rnd() - 0.5) * 220);
  for (const d of spread(mission.rings, 650, mission.lengthM - 700))
    items.push({ kind: 'ring', dist: d, x: (rnd() * 2 - 1) * 0.72, y: 0.3 + rnd() * 0.5, done: false, missed: false });
  for (const d of spread(mission.stars, 500, mission.lengthM - 500))
    items.push({ kind: 'star', dist: d, x: (rnd() * 2 - 1) * 0.85, y: 0.22 + rnd() * 0.62, done: false });
  for (const d of spread(mission.towers, 900, mission.lengthM - 600))
    items.push({ kind: 'tower', dist: d, x: (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.75), y: 0, h: 0.34 + rnd() * 0.42, hit: false });
  for (const d of spread(mission.birds, 1100, mission.lengthM - 800))
    items.push({ kind: 'bird', dist: d, x: (rnd() * 2 - 1) * 0.8, y: 0.4 + rnd() * 0.4, phase: rnd() * 6.28, hit: false });
  for (const d of spread(mission.fuelCans, 1600, mission.lengthM - 1200))
    items.push({ kind: 'fuel', dist: d, x: (rnd() * 2 - 1) * 0.6, y: 0.35 + rnd() * 0.35, done: false });
  for (const d of spread(mission.cargoPads, 1800, mission.lengthM - 900))
    items.push({ kind: 'pad', dist: d, x: (rnd() * 2 - 1) * 0.55, y: 0, done: false });
  items.sort((a, b) => a.dist - b.dist);
  return items;
}
