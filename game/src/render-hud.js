// Lit instrument panel + big-number HUD: ALT, SPD, HDG, SCORE, FUEL, HULL,
// rings, timer, compass tape, artificial horizon, throttle and route strip.
import { VIEW, COLORS, fmt, headingLabel, clamp } from './config.js';
import { altFt, progress, timeLeft, nextObjective } from './flight-model.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function bigStat(ctx, x, y, label, value, unit, color = '#fff7e6') {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui';
  ctx.fillText(label, x, y);
  ctx.fillStyle = color; ctx.font = '900 40px system-ui';
  ctx.fillText(value, x, y + 40);
  const w = ctx.measureText(value).width;
  ctx.fillStyle = '#bcd6f2'; ctx.font = '800 16px system-ui';
  ctx.fillText(unit, x + w + 6, y + 40);
}
function bar(ctx, x, y, w, frac, color, label, valueText) {
  ctx.fillStyle = '#ffd166'; ctx.font = '800 14px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff7e6'; ctx.font = '900 17px system-ui';
  ctx.fillText(valueText, x + w, y - 6); ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 16, 8); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(14, w * clamp(frac, 0, 1)), 16, 8); ctx.fill();
}
function gauge(ctx, cx, cy, r, frac, label, value) {
  ctx.fillStyle = '#0d2138'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? '#fff7e6' : 'rgba(255,247,230,0.5)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = '#ff5964'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12)); ctx.stroke();
  ctx.fillStyle = '#fff7e6'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
  ctx.font = '800 11px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166';
  ctx.fillText(label, cx, cy + r * 0.52);
  ctx.font = '900 15px system-ui'; ctx.fillStyle = '#fff7e6';
  ctx.fillText(value, cx, cy + r * 0.52 + 17);
}
function horizonBall(ctx, cx, cy, r, f) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-f.bank * 0.8); ctx.translate(0, f.pitchVis * 16);
  ctx.fillStyle = '#3d9be9'; ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke();
  for (const d of [-0.5, 0.5]) { ctx.beginPath(); ctx.moveTo(-r * 0.4, d * r); ctx.lineTo(r * 0.4, d * r); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.2, cy); ctx.lineTo(cx, cy + 7);
  ctx.lineTo(cx + r * 0.2, cy); ctx.lineTo(cx + r * 0.62, cy); ctx.stroke();
}
function compassTape(ctx, f) {
  panel(ctx, 440, 14, 400, 52, 12);
  ctx.save(); ctx.beginPath(); ctx.roundRect(448, 18, 384, 44, 9); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round(f.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = 640 + (hdg - f.heading + (hdg - f.heading > 180 ? -360 : hdg - f.heading < -180 ? 360 : 0)) * 3.1;
    if (x < 450 || x > 830) continue;
    ctx.fillStyle = hdg % 90 === 0 ? '#ffd166' : '#bcd6f2';
    ctx.font = hdg % 90 === 0 ? '900 19px system-ui' : '700 14px system-ui';
    ctx.fillText(hdg % 90 === 0 ? headingLabel(hdg) : String(hdg), x, 48);
    ctx.fillRect(x - 1, 54, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#ff5964';
  ctx.beginPath(); ctx.moveTo(640, 66); ctx.lineTo(630, 54); ctx.lineTo(650, 54); ctx.closePath(); ctx.fill();
}
export function drawHud(ctx, f, t, hideObjective = false) {
  const m = f.mission;
  // Top-left: mission + score. Top-right: timer + rings.
  panel(ctx, 16, 14, 330, 92);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = '900 21px system-ui';
  ctx.fillText(`✉ ${m.name}`, 34, 46);
  ctx.fillStyle = '#fff7e6'; ctx.font = '700 15px system-ui';
  ctx.fillText(m.job, 34, 70, 298);
  ctx.fillStyle = '#bcd6f2'; ctx.font = '800 14px system-ui';
  ctx.fillText(`SCORE  ${fmt(f.score)}${m.wind > 0 ? `    WIND ${f.windNow >= 0 ? '▶' : '◀'} ${Math.abs(Math.round(f.windNow * 40))} kt` : ''}`, 34, 94);
  panel(ctx, 934, 14, 330, 92);
  const tl = timeLeft(f);
  bigStat(ctx, 952, 40, 'TIME LEFT', `${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, '0')}`, '', tl < 20 ? COLORS.bad : '#fff7e6');
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui'; ctx.fillText('RINGS', 1120, 40);
  ctx.fillStyle = '#fff7e6'; ctx.font = '900 40px system-ui';
  ctx.fillText(`${f.ringsHit}/${m.rings}`, 1120, 80);
  ctx.fillStyle = '#bcd6f2'; ctx.font = '800 14px system-ui';
  ctx.fillText(`★ ${f.starsHit}   ✉ ${f.cargoHit}/${m.cargoPads}   crates ${f.cargoLeft}`, 952, 98);
  compassTape(ctx, f);
  // Objective arrow under the compass (the cover banner takes this slot).
  if (!hideObjective) {
    const obj = nextObjective(f);
    panel(ctx, 500, 74, 280, 44, 12);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e6'; ctx.font = '900 19px system-ui';
    const arrow = obj.x - f.x > 0.14 ? '▶' : obj.x - f.x < -0.14 ? '◀' : '▲';
    ctx.fillText(`${arrow} ${obj.label}  ${fmt(obj.metres)} m`, 640, 103);
  }
  // Bottom instrument panel: the three flight numbers, huge.
  panel(ctx, 16, 596, 1248, 110, 16);
  bigStat(ctx, 36, 632, 'ALTITUDE', fmt(altFt(f)), 'FT', f.y < 0.14 ? COLORS.warn : '#fff7e6');
  bigStat(ctx, 292, 632, 'AIRSPEED', String(Math.round(f.speedKt)), 'KT', f.stall ? COLORS.bad : '#fff7e6');
  bigStat(ctx, 512, 632, 'HEADING', `${String(Math.round(f.heading)).padStart(3, '0')}°`, headingLabel(f.heading));
  gauge(ctx, 742, 651, 46, f.speedKt / 220, 'KT', String(Math.round(f.speedKt)));
  horizonBall(ctx, 848, 651, 46, f);
  gauge(ctx, 954, 651, 46, altFt(f) / 3200, 'ALT ×100', String(Math.round(altFt(f) / 100)));
  bar(ctx, 1024, 632, 214, f.fuel / 100, f.fuel < 22 ? COLORS.bad : COLORS.good, '⛽ FUEL', `${Math.round(f.fuel)}%`);
  bar(ctx, 1024, 678, 214, f.hull / 100, f.hull < 35 ? COLORS.bad : '#ffb703', '🛡 HULL', `${Math.round(f.hull)}%`);
  // Throttle lever + route progress strip.
  ctx.fillStyle = '#ffd166'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('THR', 36, 690);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(76, 678, 150, 13, 6); ctx.fill();
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath(); ctx.roundRect(76, 678, Math.max(12, 150 * f.throttle), 13, 6); ctx.fill();
  ctx.fillStyle = '#fff7e6'; ctx.font = '900 14px system-ui';
  ctx.fillText(`${Math.round(f.throttle * 100)}%`, 234, 690);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 13px system-ui';
  ctx.fillText(`ROUTE ${fmt(f.dist)} / ${fmt(m.lengthM)} m`, 292, 690);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(470, 678, 230, 13, 6); ctx.fill();
  ctx.fillStyle = '#12b5a5';
  ctx.beginPath(); ctx.roundRect(470, 678, Math.max(12, 230 * progress(f)), 13, 6); ctx.fill();
  ctx.font = '15px system-ui'; ctx.fillText('✈', 462 + 230 * progress(f), 692);
  // Camera name lives in the pause/help text; the panel stays numbers-only.
  // Warnings + popups.
  if (f.mode === 'flying' && (f.stall || f.fuel < 18 || f.hull < 32)) {
    const msg = f.stall ? '⚠ STALL — NOSE DOWN, ADD THROTTLE' : f.fuel < 18 ? '⚠ LOW FUEL — FIND A RED CAN' : '⚠ HULL CRITICAL';
    if (Math.floor(t * 2.4) % 2 === 0) {
      panel(ctx, 390, 132, 500, 48, 12);
      ctx.fillStyle = COLORS.bad; ctx.font = '900 23px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(msg, 640, 164);
    }
  }
  ctx.textAlign = 'center';
  f.popups.forEach((p, i) => {
    ctx.globalAlpha = clamp(1.7 - p.t, 0, 1);
    ctx.font = '900 31px system-ui';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,25,45,0.85)';
    const y = (hideObjective ? 232 : 212) + i * 40 - p.t * 26;
    ctx.strokeText(p.text, 640, y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, 640, y);
    ctx.globalAlpha = 1;
  });
  void VIEW;
}
