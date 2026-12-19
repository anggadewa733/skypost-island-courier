// The courier plane, drawn as a built machine: twin-boom mail plane with
// spinning prop, lit nav lights, mail sacks, contrails and bank/pitch pose.
import { VIEW, clamp } from './config.js';

export function planeScreenPos(f) {
  return {
    x: VIEW.width / 2 + f.bank * 46,
    y: 486 - f.pitchVis * 34 + Math.sin(performance.now() / 380) * 3,
  };
}
function wing(ctx, side, bank) {
  const lift = side * bank * 34;
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath();
  ctx.moveTo(side * 26, -6);
  ctx.lineTo(side * 238, -30 - lift);
  ctx.lineTo(side * 252, -8 - lift);
  ctx.lineTo(side * 40, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath();
  ctx.moveTo(side * 196, -25 - lift); ctx.lineTo(side * 238, -30 - lift);
  ctx.lineTo(side * 252, -8 - lift); ctx.lineTo(side * 208, -2 - lift);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,35,58,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(side * 60, 8); ctx.lineTo(side * 220, -18 - lift); ctx.stroke();
  // Nav light: red left, green right, blinking strobe at the tip.
  const blink = Math.floor(performance.now() / 520) % 2 === 0;
  ctx.fillStyle = side < 0 ? '#ff2e4d' : '#2eff8b';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 22 : 6;
  ctx.beginPath(); ctx.arc(side * 248, -18 - lift, 7, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
}
export function drawPlane(ctx, f, t) {
  if (f.camera === 'cockpit') return drawCockpitNose(ctx, f, t);
  const p = planeScreenPos(f);
  // Contrails stream from both wingtips, longer at speed.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(p.x + side * 238, p.y - 18 - side * f.bank * 34);
    ctx.quadraticCurveTo(p.x + side * 300, p.y + 66, p.x + side * 330, p.y + 150 + f.speedKt * 0.4);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(f.bank * 0.5);
  ctx.scale(1, 1 - Math.abs(f.pitchVis) * 0.1);
  // Soft shadow blob far below sells altitude.
  wing(ctx, -1, f.bank); wing(ctx, 1, f.bank);
  // Tailplane + twin fins with the post horn.
  ctx.fillStyle = '#e86a2e';
  ctx.beginPath(); ctx.moveTo(-96, 62); ctx.lineTo(96, 62); ctx.lineTo(78, 86); ctx.lineTo(-78, 86); ctx.closePath(); ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(side * 78, 84); ctx.lineTo(side * 92, 30); ctx.lineTo(side * 112, 34); ctx.lineTo(side * 104, 84);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#10233a'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('✉', side * 94, 66);
  }
  // Fuselage: cream body, teal cheatline, rivets.
  const body = ctx.createLinearGradient(0, -66, 0, 92);
  body.addColorStop(0, '#fff7e6'); body.addColorStop(0.55, '#ffe3b3'); body.addColorStop(1, '#e8a558');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(40, -70, 52, -18, 46, 34);
  ctx.bezierCurveTo(42, 72, 24, 94, 0, 98);
  ctx.bezierCurveTo(-24, 94, -42, 72, -46, 34);
  ctx.bezierCurveTo(-52, -18, -40, -70, 0, -78);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,35,58,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#12b5a5'; ctx.fillRect(-47, 30, 94, 13);
  ctx.fillStyle = '#10233a'; ctx.font = '900 16px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('SKYPOST', 0, 66);
  ctx.font = '800 11px system-ui'; ctx.fillText('MAIL · 27', 0, 82);
  // Canopy glass with a pilot silhouette and a lit dash glow.
  const glass = ctx.createLinearGradient(0, -72, 0, -6);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#2b6ea8');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -74);
  ctx.bezierCurveTo(30, -66, 38, -34, 34, -8);
  ctx.lineTo(-34, -8);
  ctx.bezierCurveTo(-38, -34, -30, -66, 0, -74);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#10233a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#10233a';
  ctx.beginPath(); ctx.arc(0, -40, 13, 0, 7); ctx.fill(); // helmet
  ctx.fillStyle = '#ffb703'; ctx.fillRect(-13, -46, 26, 6); // goggle strap
  ctx.fillStyle = 'rgba(255,183,3,0.85)';
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 11, -14, 3.2, 0, 7); ctx.fill(); } // lit instruments
  // Mail sacks slung under the wings.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#b07d3c';
    ctx.beginPath(); ctx.ellipse(side * 108, 34, 27, 19, side * 0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4a1f'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff7e6'; ctx.font = '900 15px system-ui'; ctx.fillText('✉', side * 108, 40);
  }
  // Propeller blur disc + spinner, speed-blurred.
  ctx.save(); ctx.translate(0, -82);
  ctx.fillStyle = 'rgba(230,240,255,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 0, 96, 17, 0, 0, 7); ctx.fill();
  ctx.rotate(Math.sin(t * 40) * 0.06);
  ctx.fillStyle = 'rgba(16,35,58,0.75)';
  ctx.beginPath(); ctx.ellipse(-52, 0, 52, 7, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(52, 0, 52, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff5964'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff7e6'; ctx.beginPath(); ctx.arc(-4, -4, 4, 0, 7); ctx.fill();
  ctx.restore();
  // Exhaust puffs scale with throttle.
  if (f.mode === 'flying') {
    ctx.fillStyle = 'rgba(240,244,248,0.5)';
    for (let i = 0; i < 3; i++) {
      const yy = 104 + i * 22 + Math.sin(t * 18 + i) * 4;
      ctx.beginPath(); ctx.arc((i % 2 ? 9 : -9), yy, 6 + i * 4 + f.throttle * 5, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  if (f.flash > 0) { ctx.fillStyle = `rgba(255,60,60,${f.flash * 0.35})`; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
}
function drawCockpitNose(ctx, f, t) {
  // Cockpit camera: nose, prop arc and glareshield frame the same world.
  ctx.save(); ctx.translate(VIEW.width / 2, VIEW.height + 40); ctx.rotate(f.bank * 0.22);
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath(); ctx.moveTo(-330, 60); ctx.lineTo(-90, -150); ctx.lineTo(90, -150); ctx.lineTo(330, 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(230,240,255,0.3)';
  ctx.beginPath(); ctx.ellipse(0, -196, 240, 42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(16,35,58,0.8)';
  ctx.beginPath(); ctx.ellipse(-120, -196 + Math.sin(t * 40) * 3, 120, 13, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(120, -196 - Math.sin(t * 40) * 3, 120, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff5964'; ctx.beginPath(); ctx.arc(0, -196, 26, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(8,20,38,0.9)'; ctx.lineWidth = 26;
  ctx.strokeRect(6, 6, VIEW.width - 12, VIEW.height - 12);
  void clamp;
}
