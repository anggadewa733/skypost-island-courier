// SKYPOST entry: game loop, route flow (menu -> flying -> debrief -> next),
// camera/mute/pause actions, and the deterministic screenshot scenes.
import { VIEW } from './config.js';
import { MISSIONS } from './missions.js';
import { newFlight, stepFlight, dropCargo } from './flight-model.js';
import { PilotInput } from './input.js';
import { CockpitAudio } from './audio.js';
import { drawWorld } from './render-terrain.js';
import { drawPlane } from './render-plane.js';
import { drawHud } from './render-hud.js';
import { drawMenu, drawPause, drawDone, drawTitleBanner } from './screens.js';
import { shotFlight } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = new CockpitAudio();
const params = new URLSearchParams(location.search);
let selected = 0;
let flight = shotFlight(params.get('shot')) || newFlight(0);
let paused = false;
let menuDrift = 0;

function announce(text) { if (status) status.textContent = text; }
function startRoute(index, carryScore = 0) {
  selected = index;
  flight = newFlight(index, carryScore);
  flight.mode = 'flying';
  paused = false;
  announce(`${flight.mission.name}: ${flight.mission.job}`);
}
function toMenu() {
  const keep = flight.missionIndex;
  flight = newFlight(keep);
  selected = keep;
  paused = false;
}
function onAction(key) {
  audio.unlock();
  if (flight.frozenShot) return;
  if (key === 'm') { announce(audio.toggleMute() ? 'Sound off' : 'Sound on'); return; }
  if (flight.mode === 'menu') {
    if (['1', '2', '3', '4'].includes(key)) { selected = Number(key) - 1; flight = newFlight(selected); }
    else if (key === 'enter' || key === ' ') startRoute(selected);
    else if (key === 'pointer') startRoute(selected);
    return;
  }
  if (key === 'p' || key === 'escape' && flight.mode === 'flying') { paused = !paused; return; }
  if (paused) { if (key === 'r') startRoute(flight.missionIndex); return; }
  if (key === 'c') { flight.camera = flight.camera === 'chase' ? 'cockpit' : 'chase'; announce(`${flight.camera} camera`); }
  if (key === 'x') dropCargo(flight, audio);
  if (key === 'r' && flight.mode !== 'menu') startRoute(flight.missionIndex, flight.mode === 'done' ? 0 : flight.score - 0);
  if (flight.mode === 'done') {
    if (key === 'escape') toMenu();
    else if (key === 'enter') {
      if (flight.missionIndex < MISSIONS.length - 1 && flight.landed) startRoute(flight.missionIndex + 1, flight.score);
      else if (flight.missionIndex < MISSIONS.length - 1) startRoute(flight.missionIndex, 0);
      else toMenu();
    }
  }
}
const input = new PilotInput(canvas, onAction);
function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.style.left = `${(innerWidth - VIEW.width * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - VIEW.height * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (flight.mode === 'menu') {
    // Attract mode: the world drifts behind the route cards.
    menuDrift += dt * 90;
    flight.dist = 900 + (menuDrift % 2400);
    flight.bank = Math.sin(t * 0.5) * 0.3;
    flight.y = 0.54 + Math.sin(t * 0.7) * 0.05;
    flight.heading = (27 + Math.sin(t * 0.3) * 24 + 360) % 360;
  } else if (!paused && !flight.frozenShot) {
    stepFlight(flight, input.intent(), dt, audio);
  }
  audio.setEngine(flight.throttle, flight.speedKt, flight.mode === 'flying' && !paused);
  ctx.save();
  if (flight.shake > 0) ctx.translate((Math.random() - 0.5) * flight.shake * 22, (Math.random() - 0.5) * flight.shake * 16);
  drawWorld(ctx, flight, t);
  drawPlane(ctx, flight, t);
  ctx.restore();
  if (flight.mode !== 'menu') drawHud(ctx, flight, t, !!flight.showBanner);
  if (flight.showBanner) drawTitleBanner(ctx, flight);
  if (flight.mode === 'menu') drawMenu(ctx, flight, selected);
  if (paused && flight.mode === 'flying') drawPause(ctx);
  if (flight.mode === 'done') drawDone(ctx, flight, flight.missionIndex === MISSIONS.length - 1);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('SKYPOST island courier flight. Press 1 to 4 to pick a route, Enter to fly.');
