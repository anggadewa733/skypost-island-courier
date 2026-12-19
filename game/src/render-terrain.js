// Chase-view world: gradient sky, parallax hills, a perspective island strip,
// and every route object (rings, towers, birds, pads, runway) projected by depth.
import { VIEW, clamp, lerp } from './config.js';

export function horizonY(f) { return VIEW.horizon + f.pitchVis * 46 + (0.52 - f.y) * 70; }
// World (lateral x, altitude y, metres ahead) -> screen point + scale.
export function project(f, x, y, aheadM) {
  const z = Math.max(18, aheadM);
  const s = 15000 / (z + 260);
  return {
    sx: VIEW.width / 2 + (x - f.x * 0.82) * 430 * (s / 22) - f.bank * 26,
    sy: horizonY(f) + (f.y - y) * 330 * (s / 22) + (s < 4 ? (4 - s) * 9 : 0),
    s,
  };
}
function skyAndSea(ctx, f, t) {
  const m = f.mission;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, m.sky[0]); g.addColorStop(0.55, m.sky[1]); g.addColorStop(0.72, m.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun / moon with a halo.
  const halo = ctx.createRadialGradient(m.sunX, m.sunY, 8, m.sunX, m.sunY, 150);
  halo.addColorStop(0, m.sun); halo.addColorStop(0.25, 'rgba(255,244,200,0.55)'); halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(m.sunX, m.sunY, 150, 0, 7); ctx.fill();
  ctx.fillStyle = m.sun; ctx.beginPath(); ctx.arc(m.sunX, m.sunY, f.missionIndex === 3 ? 34 : 44, 0, 7); ctx.fill();
  if (f.missionIndex === 3) { // stars + moon shadow
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 90; i++) { const x = (i * 173) % 1280, y = (i * 97) % 300; ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, 2); }
    ctx.fillStyle = m.sky[0]; ctx.beginPath(); ctx.arc(m.sunX + 18, m.sunY - 8, 30, 0, 7); ctx.fill();
  }
  // Clouds drift with distance so speed reads even in stills.
  ctx.fillStyle = m.cloud;
  for (let i = 0; i < 14; i++) {
    const depth = ((i * 977 + f.dist * (0.5 + (i % 4) * 0.22)) % 5200);
    const cx = ((i * 331) % 1400) - 60 - f.x * 60 * (1 - depth / 5200);
    const cy = 56 + (i % 5) * 44 + depth * 0.012;
    const w = 60 + (i % 4) * 34 + depth * 0.02;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, w * 0.26, 0, 0, 7);
    ctx.ellipse(cx + w * 0.45, cy + 6, w * 0.62, w * 0.2, 0, 0, 7);
    ctx.ellipse(cx - w * 0.5, cy + 8, w * 0.55, w * 0.18, 0, 0, 7);
    ctx.fill();
  }
  void t;
}
function hills(ctx, f) {
  const m = f.mission, hy = horizonY(f);
  for (const [color, amp, off] of [[m.hillFar, 74, 0.25], [m.hill, 48, 0.55]]) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, hy + 6);
    for (let x = 0; x <= VIEW.width; x += 32) {
      const ph = (x + f.dist * off + f.x * 300 * off) * 0.006;
      ctx.lineTo(x, hy - 8 - Math.abs(Math.sin(ph)) * amp - Math.sin(ph * 2.7) * 14);
    }
    ctx.lineTo(VIEW.width, hy + 6); ctx.closePath(); ctx.fill();
  }
}
function groundStrip(ctx, f) {
  const m = f.mission, hy = horizonY(f);
  ctx.fillStyle = m.sea; ctx.fillRect(0, hy, VIEW.width, VIEW.height - hy);
  // Sea sparkle lanes.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const yy = hy + 14 + ((i * 61 + f.dist * 0.55) % Math.max(60, VIEW.height - hy - 30));
    const xx = (i * 211) % 1240 + 20;
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 26 + (yy - hy) * 0.12, yy); ctx.stroke();
  }
  // Island strip: perspective quads scrolling toward the pilot.
  const rows = 22;
  for (let r = rows - 1; r >= 0; r--) {
    const z0 = 60 + Math.pow(r / rows, 1.7) * 3400;
    const z1 = 60 + Math.pow((r + 1) / rows, 1.7) * 3400;
    const seg = Math.floor((f.dist + z0) / 240);
    const a = project(f, -1.35, 0, z0), b = project(f, 1.35, 0, z0);
    const c = project(f, 1.35, 0, z1), d = project(f, -1.35, 0, z1);
    ctx.fillStyle = m.land[Math.abs(seg) % m.land.length];
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.closePath(); ctx.fill();
    // Field divisions + a centre road with dashes.
    ctx.strokeStyle = 'rgba(20,60,40,0.35)'; ctx.lineWidth = Math.max(1, a.s * 0.1);
    for (const lx of [-0.68, 0.68]) {
      const p0 = project(f, lx, 0, z0), p1 = project(f, lx, 0, z1);
      ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
    }
    if (seg % 2 === 0) {
      const r0 = project(f, 0, 0, z0), r1 = project(f, 0, 0, z1);
      ctx.strokeStyle = 'rgba(255,247,230,0.85)'; ctx.lineWidth = Math.max(1.5, a.s * 0.22);
      ctx.beginPath(); ctx.moveTo(r0.sx, r0.sy); ctx.lineTo(r1.sx, r1.sy); ctx.stroke();
    }
    // Houses / trees as depth-scaled blobs on the strip edges.
    if (seg % 3 === 0) for (const side of [-1.08, 1.08]) {
      const p = project(f, side, 0, z0 + 90);
      const s = clamp(p.s, 1, 26);
      ctx.fillStyle = '#14532d';
      ctx.beginPath(); ctx.moveTo(p.sx, p.sy - s * 2.4); ctx.lineTo(p.sx - s * 0.8, p.sy); ctx.lineTo(p.sx + s * 0.8, p.sy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7e6'; ctx.fillRect(p.sx + s * 0.9, p.sy - s * 0.9, s * 1.1, s * 0.9);
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.moveTo(p.sx + s * 0.8, p.sy - s * 0.9); ctx.lineTo(p.sx + s * 1.45, p.sy - s * 1.5); ctx.lineTo(p.sx + s * 2.1, p.sy - s * 0.9); ctx.closePath(); ctx.fill();
    }
  }
}
function drawRing(ctx, f, it, t) {
  if (it.dist - f.dist < 170) return; // passing through it: don't fill the frame
  const p = project(f, it.x, it.y, it.dist - f.dist);
  const r = clamp(p.s * 3.5, 4, 150);
  if (p.sy < -220 || p.sy > 900) return;
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  ctx.save(); ctx.translate(p.sx, p.sy); ctx.scale(pulse, pulse * 0.96);
  ctx.lineWidth = clamp(r * 0.16, 2, 26);
  ctx.strokeStyle = it.done ? '#39e08a' : it.missed ? 'rgba(160,160,160,0.6)' : '#ffb703';
  ctx.shadowColor = 'rgba(255,183,3,0.8)'; ctx.shadowBlur = clamp(r * 0.25, 0, 34);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0; ctx.lineWidth = clamp(r * 0.05, 1, 7); ctx.strokeStyle = '#fff7e6';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, 7); ctx.stroke();
  // Chevrons point the way through.
  ctx.fillStyle = '#fff7e6';
  const cs = clamp(r * 0.22, 3, 30);
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * r * 1.18, -cs); ctx.lineTo(sx * r * 0.94, 0); ctx.lineTo(sx * r * 1.18, cs); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawTower(ctx, f, it) {
  if (it.dist - f.dist < 230) return; // already abeam: don't fill the frame
  const base = project(f, it.x, 0, it.dist - f.dist);
  const top = project(f, it.x, it.h, it.dist - f.dist);
  const w = clamp(base.s * 1.3, 2, 42);
  if (base.sy < horizonY(f) - 10) return;
  ctx.fillStyle = it.hit ? '#6b4a3a' : '#8d5a3b';
  ctx.fillRect(base.sx - w / 2, top.sy, w, base.sy - top.sy);
  ctx.fillStyle = '#e8dcc8';
  for (let i = 0; i < 4; i++) ctx.fillRect(base.sx - w / 2, lerp(top.sy, base.sy, i / 4), w, clamp(w * 0.16, 1, 8));
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(base.sx - w * 0.75, top.sy); ctx.lineTo(base.sx, top.sy - w * 0.9); ctx.lineTo(base.sx + w * 0.75, top.sy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = Math.floor(performance.now() / 450) % 2 ? '#ff5964' : '#ffd166';
  ctx.beginPath(); ctx.arc(base.sx, top.sy - w * 0.95, clamp(w * 0.2, 2, 9), 0, 7); ctx.fill();
}
function drawBird(ctx, f, it, t) {
  const p = project(f, it.x, it.y, it.dist - f.dist);
  const s = clamp(p.s * 1.15, 2, 46);
  const flap = Math.sin(t * 11 + it.phase) * s * 0.55;
  ctx.strokeStyle = '#10233a'; ctx.lineWidth = clamp(s * 0.16, 1.5, 6); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.sx - s, p.sy - flap); ctx.quadraticCurveTo(p.sx - s * 0.4, p.sy + s * 0.25, p.sx, p.sy);
  ctx.quadraticCurveTo(p.sx + s * 0.4, p.sy + s * 0.25, p.sx + s, p.sy - flap);
  ctx.stroke();
  ctx.fillStyle = '#ff6b4a'; ctx.beginPath(); ctx.arc(p.sx, p.sy, clamp(s * 0.2, 1.5, 7), 0, 7); ctx.fill();
}
function drawPickup(ctx, f, it, t) {
  const p = project(f, it.x, it.y, it.dist - f.dist);
  const s = clamp(p.s * 1.5, 3, 58);
  ctx.save(); ctx.translate(p.sx, p.sy + Math.sin(t * 3 + it.dist) * s * 0.12);
  if (it.kind === 'star') {
    ctx.fillStyle = '#ffe66d'; ctx.strokeStyle = '#e09f00'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else { // fuel can
    ctx.fillStyle = '#e63946'; ctx.fillRect(-s * 0.55, -s * 0.7, s * 1.1, s * 1.4);
    ctx.fillStyle = '#fff7e6'; ctx.fillRect(-s * 0.55, -s * 0.18, s * 1.1, s * 0.4);
    ctx.fillStyle = '#10233a'; ctx.font = `900 ${clamp(s * 0.5, 6, 24)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('FUEL', 0, s * 0.14);
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(s * 0.2, -s * 0.95, s * 0.42, s * 0.3);
  }
  ctx.restore();
}
function drawPad(ctx, f, it, t) {
  if (it.dist - f.dist < 190) return;
  const a = project(f, it.x - 0.34, 0, it.dist - f.dist - 130);
  const b = project(f, it.x + 0.34, 0, it.dist - f.dist - 130);
  const c = project(f, it.x + 0.34, 0, it.dist - f.dist + 130);
  const d = project(f, it.x - 0.34, 0, it.dist - f.dist + 130);
  ctx.fillStyle = it.done ? 'rgba(57,224,138,0.75)' : 'rgba(255,183,3,0.8)';
  ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.closePath(); ctx.fill();
  const p = project(f, it.x, 0.02, it.dist - f.dist);
  const s = clamp(p.s * 2.2, 4, 72);
  ctx.fillStyle = '#10233a'; ctx.font = `900 ${s}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText(it.done ? '✓' : 'DROP', p.sx, p.sy);
  if (!it.done) { // light pillar so the pad reads from altitude
    const top = project(f, it.x, 0.55, it.dist - f.dist);
    ctx.strokeStyle = `rgba(255,214,120,${0.35 + Math.sin(t * 5) * 0.2})`;
    ctx.lineWidth = clamp(p.s * 0.5, 2, 16);
    ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(top.sx, top.sy); ctx.stroke();
  }
}
function drawRunway(ctx, f) {
  if (!f.mission.landing) return;
  const start = f.mission.lengthM - 650;
  const a = project(f, -0.44, 0, start - f.dist), b = project(f, 0.44, 0, start - f.dist);
  const c = project(f, 0.44, 0, f.mission.lengthM - f.dist), d = project(f, -0.44, 0, f.mission.lengthM - f.dist);
  ctx.fillStyle = '#232b36';
  ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(d.sx, d.sy); ctx.moveTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const z = start + i * 95 - f.dist;
    const p0 = project(f, 0, 0, z), p1 = project(f, 0, 0, z + 46);
    ctx.lineWidth = clamp(p0.s * 0.35, 2, 14);
    ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
  }
  // Approach + edge lights, lit amber.
  for (let i = 0; i < 9; i++) {
    const z = start - 700 + i * 85 - f.dist;
    for (const lx of [-0.34, 0.34]) {
      const p = project(f, lx, 0.015, z);
      ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, clamp(p.s * 0.3, 2, 9), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  const label = project(f, 0, 0.02, start + 180 - f.dist);
  ctx.fillStyle = '#fff7e6'; ctx.font = `900 ${clamp(label.s * 2.4, 8, 64)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('27', label.sx, label.sy);
}
function drawFinishArch(ctx, f) {
  if (f.mission.landing) return;
  const ahead = f.mission.lengthM - f.dist;
  if (ahead > 2600 || ahead < -80) return;
  const l = project(f, -0.95, 0, ahead), r = project(f, 0.95, 0, ahead);
  const lt = project(f, -0.95, 0.95, ahead), rt = project(f, 0.95, 0.95, ahead);
  ctx.strokeStyle = '#10233a'; ctx.lineWidth = clamp(l.s * 0.5, 2, 18);
  ctx.beginPath(); ctx.moveTo(l.sx, l.sy); ctx.lineTo(lt.sx, lt.sy); ctx.moveTo(r.sx, r.sy); ctx.lineTo(rt.sx, rt.sy); ctx.stroke();
  const cols = ['#ff5964', '#fff7e6', '#10233a', '#fff7e6'];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = cols[i % 4];
    const x0 = lerp(lt.sx, rt.sx, i / 12), x1 = lerp(lt.sx, rt.sx, (i + 1) / 12);
    ctx.fillRect(x0, lt.sy - clamp(l.s, 2, 30), x1 - x0, clamp(l.s * 1.6, 3, 44));
  }
}
export function drawWorld(ctx, f, t) {
  skyAndSea(ctx, f, t);
  hills(ctx, f);
  groundStrip(ctx, f);
  drawRunway(ctx, f);
  drawFinishArch(ctx, f);
  const visible = f.items.filter((it) => it.dist - f.dist > -160 && it.dist - f.dist < 3000)
    .sort((a, b) => b.dist - a.dist);
  for (const it of visible) {
    if (it.done && it.kind !== 'ring' && it.kind !== 'pad') continue;
    if (it.kind === 'ring') drawRing(ctx, f, it, t);
    else if (it.kind === 'tower') drawTower(ctx, f, it);
    else if (it.kind === 'bird' && !it.hit) drawBird(ctx, f, it, t);
    else if (it.kind === 'star' || it.kind === 'fuel') drawPickup(ctx, f, it, t);
    else if (it.kind === 'pad') drawPad(ctx, f, it, t);
  }
  for (const c of f.crates) {
    if (c.done) continue;
    const p = project(f, c.x, c.y, c.dist - f.dist);
    const s = clamp(p.s * 1.3, 3, 44);
    ctx.fillStyle = '#b07d3c'; ctx.fillRect(p.sx - s / 2, p.sy - s / 2, s, s);
    ctx.strokeStyle = '#6b4a1f'; ctx.lineWidth = 2; ctx.strokeRect(p.sx - s / 2, p.sy - s / 2, s, s);
    ctx.fillStyle = '#ff6b4a'; // parachute
    ctx.beginPath(); ctx.arc(p.sx, p.sy - s * 0.75, s * 0.72, Math.PI, 0); ctx.closePath(); ctx.fill();
  }
  for (const p of f.particles) {
    const sp = project(f, p.x, p.y, 240);
    ctx.globalAlpha = 1 - p.t / 0.9; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  if (f.missionIndex === 2) { // storm rain streaks
    ctx.strokeStyle = 'rgba(200,220,255,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const x = (i * 149 + t * 620) % 1340 - 30, y = (i * 83 + t * 980) % 760 - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26); ctx.stroke();
    }
  }
}
