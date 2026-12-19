// Menu, pause and debrief screens, drawn over the live world behind them.
import { COLORS, KEYS_HELP, fmt } from './config.js';
import { MISSIONS } from './missions.js';
import { timeLeft } from './flight-model.js';

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,24,43,0.9)';
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();
}
export function drawTitleBanner(ctx, f) {
  ctx.textAlign = 'center';
  ctx.font = '900 68px system-ui';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(8,25,45,0.9)';
  ctx.strokeText('✉ SKYPOST', 640, 152);
  const g = ctx.createLinearGradient(0, 92, 0, 156);
  g.addColorStop(0, '#fff7e6'); g.addColorStop(1, '#ffb703');
  ctx.fillStyle = g; ctx.fillText('✉ SKYPOST', 640, 152);
  ctx.font = '900 24px system-ui'; ctx.lineWidth = 6;
  ctx.strokeText('ISLAND COURIER FLIGHT — rings · cargo · fuel · landings', 640, 188);
  ctx.fillStyle = '#fff7e6';
  ctx.fillText('ISLAND COURIER FLIGHT — rings · cargo · fuel · landings', 640, 188);
  void f;
}
export function drawMenu(ctx, f, selected) {
  ctx.fillStyle = 'rgba(5,16,30,0.34)'; ctx.fillRect(0, 0, 1280, 720);
  drawTitleBanner(ctx, f);
  MISSIONS.forEach((m, i) => {
    const x = 56 + i * 302, y = 196, w = 282, h = 196;
    const active = i === selected;
    ctx.fillStyle = active ? 'rgba(255,183,3,0.96)' : 'rgba(7,24,43,0.92)';
    ctx.strokeStyle = active ? '#fff7e6' : COLORS.panelEdge; ctx.lineWidth = active ? 4 : 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? '#10233a' : '#ffd166'; ctx.font = '900 23px system-ui';
    ctx.fillText(m.name, x + 18, y + 40);
    ctx.fillStyle = active ? '#10233a' : '#fff7e6'; ctx.font = '700 16.5px system-ui';
    const words = m.job.split(' '); let line = '', ly = y + 70;
    for (const word of words) {
      if ((line + word).length > 27) { ctx.fillText(line, x + 18, ly); ly += 23; line = ''; }
      line += word + ' ';
    }
    ctx.fillText(line, x + 18, ly);
    ctx.font = '800 15px system-ui'; ctx.fillStyle = active ? '#7a3b00' : '#bcd6f2';
    ctx.fillText(`◎ ${m.rings} rings   ★ ${m.stars}   ⛽ ${m.startFuel}%`, x + 18, y + 150);
    ctx.fillText(`${fmt(m.lengthM)} m · ${m.timeLimitSec}s${m.cargoPads ? ` · ✉ ${m.cargoPads} crates` : ''}${m.landing ? ' · LAND' : ''}`, x + 18, y + 174);
    ctx.font = '900 30px system-ui'; ctx.fillStyle = active ? '#10233a' : '#ffd166';
    ctx.textAlign = 'right'; ctx.fillText(String(i + 1), x + w - 16, y + 42); ctx.textAlign = 'left';
  });
  card(ctx, 236, 416, 808, 196);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = '900 24px system-ui';
  ctx.fillText('PRESS  1–4  TO PICK A ROUTE · ENTER TO FLY', 640, 452);
  ctx.fillStyle = '#fff7e6'; ctx.font = '700 17.5px system-ui';
  KEYS_HELP.forEach((line, i) => {
    ctx.fillText(line, i % 2 ? 846 : 434, 488 + Math.floor(i / 2) * 30);
  });
  ctx.fillStyle = '#bcd6f2'; ctx.font = '700 15px system-ui';
  ctx.fillText('Throttle burns fuel. Slow + nose-up = stall. Towers and birds bite. Soft landings pay.', 640, 596);
}
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,16,30,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  card(ctx, 390, 250, 500, 210);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = '900 52px system-ui';
  ctx.fillText('⏸ PAUSED', 640, 330);
  ctx.fillStyle = '#fff7e6'; ctx.font = '700 20px system-ui';
  ctx.fillText('P resume · R restart route · M mute', 640, 380);
  ctx.fillText('W/S throttle · SPACE boost · X drop crate', 640, 414);
}
export function drawDone(ctx, f, isLastMission) {
  ctx.fillStyle = 'rgba(5,16,30,0.45)'; ctx.fillRect(0, 0, 1280, 720);
  card(ctx, 300, 150, 680, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = f.landed ? '#39e08a' : '#ff5964'; ctx.font = '900 46px system-ui';
  ctx.fillText(f.landed ? '✉ DELIVERED!' : '✈ SORTIE OVER', 640, 222);
  ctx.fillStyle = '#fff7e6'; ctx.font = '800 21px system-ui';
  ctx.fillText(f.message, 640, 262, 620);
  ctx.font = '900 64px system-ui'; ctx.fillStyle = '#ffd166';
  ctx.fillText(fmt(f.score), 640, 344);
  ctx.font = '800 16px system-ui'; ctx.fillStyle = '#bcd6f2';
  ctx.fillText('TOTAL SCORE', 640, 372);
  ctx.fillStyle = '#fff7e6'; ctx.font = '800 21px system-ui';
  ctx.fillText(`◎ rings ${f.ringsHit}/${f.mission.rings}    ★ ${f.starsHit}    ✉ cargo ${f.cargoHit}/${f.mission.cargoPads}    combo ×${f.bestCombo}`, 640, 416);
  ctx.fillText(`⛽ fuel ${Math.round(f.fuel)}%    🛡 hull ${Math.round(f.hull)}%    ⏱ ${Math.round(timeLeft(f))}s spare`, 640, 450);
  ctx.fillStyle = '#ffb703'; ctx.font = '900 27px system-ui';
  ctx.fillText(`GRADE  ${f.grade}`, 640, 496);
  ctx.fillStyle = '#fff7e6'; ctx.font = '800 19px system-ui';
  ctx.fillText(isLastMission ? 'ENTER menu · R fly it again' : 'ENTER next route · R fly it again · ESC menu', 640, 532);
}
