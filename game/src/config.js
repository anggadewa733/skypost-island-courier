// SKYPOST tuning: one place for every number the HUD and the flight model share.
export const VIEW = { width: 1280, height: 720, horizon: 318 };
export const PLANE = {
  minSpeedKt: 48, stallKt: 64, cruiseKt: 118, maxSpeedKt: 196,
  maxAltFt: 3200, groundFt: 0, rollRate: 2.6, pitchRate: 1.9,
  lateralRate: 1.55, climbRate: 0.62, fuelBurnPerSec: 0.92,
  boostBurnPerSec: 3.4, boostThrustKt: 46,
};
export const SCORE = { ring: 250, perfectRing: 400, star: 100, cargo: 600, fuelCan: 50, landing: 1000, softLanding: 1500 };
export const COLORS = {
  ink: '#10233a', paper: '#fff7e6', amber: '#ffb703', coral: '#ff6b4a',
  teal: '#12b5a5', skyInk: '#0b2a4a', panel: 'rgba(8,25,45,0.88)',
  panelEdge: 'rgba(255,214,120,0.85)', good: '#39e08a', warn: '#ffd166', bad: '#ff5964',
};
export const KEYS_HELP = [
  'A / D or ← →  bank and turn', '↑ / ↓  climb and descend',
  'W / S  throttle up / down', 'SPACE  boost (burns fuel)',
  'B  brake + flaps', 'X  drop cargo crate', 'C  chase / cockpit camera',
  'P pause · M mute · R restart · mouse steers too',
];
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
export function headingLabel(deg) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
