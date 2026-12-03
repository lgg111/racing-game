// DUSTLINE GP — the loop: fixed-step simulation, scaled rendering, screens and
// the staged screenshot scenes behind ?shot=start|race|corner|finish&seed=N.
import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_COUNT, SCREEN_DONE, SCREEN_RACE, SCREEN_TITLE, createWorld, resetWorld, startRace, stepWorld } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(1);
resetWorld(world, 1);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let screen = SCREEN_TITLE;
let paused = false;
let last = performance.now();
let acc = 0;

function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(FIELD.width * dpr);
  canvas.height = Math.floor(FIELD.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = Math.floor(FIELD.width * scale) + 'px';
  canvas.style.height = Math.floor(FIELD.height * scale) + 'px';
}
window.addEventListener('resize', fit);
fit();

function announce() {
  const p = world.player;
  status.textContent =
    screen === SCREEN_TITLE
      ? 'Dustline GP. Click or press Enter to race.'
      : screen === SCREEN_DONE
        ? `Race over. Finished ${world.results ? world.results.position : ''}. Total ${world.results ? world.results.total : ''}. Press R to race again.`
        : `Lap ${Math.min(3, p.lap + 1)} of 3, speed ${Math.round(Math.abs(p.speed) * 0.55)} kilometres per hour.`;
}

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  render(ctx, world, screen, false, world.time);
  window.__shotReady = true;
  announce();
} else {
  const frame = (now) => {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    if (input.paused && (screen === SCREEN_RACE || screen === SCREEN_COUNT)) paused = !paused;
    input.paused = false;
    if (input.takeStart()) audio.unlock();
    if (screen === SCREEN_TITLE && input.takeStart()) {
      audio.unlock();
      startRace(world, (Math.random() * 1e9) | 0);
      screen = SCREEN_COUNT;
    } else if (screen === SCREEN_DONE && (input.takeStart() || input.takeRestart())) {
      audio.unlock();
      startRace(world, (Math.random() * 1e9) | 0);
      screen = SCREEN_COUNT;
    } else if (screen === SCREEN_RACE && input.takeRestart()) {
      startRace(world, (Math.random() * 1e9) | 0);
      screen = SCREEN_COUNT;
    }
    if (!paused && (screen === SCREEN_RACE || screen === SCREEN_COUNT)) {
      acc += dt;
      while (acc >= STEP) {
        stepWorld(world, STEP, input, audio);
        acc -= STEP;
        if (world.screen === SCREEN_RACE) screen = SCREEN_RACE;
        if (world.screen === SCREEN_COUNT) screen = SCREEN_COUNT;
        if (world.screen === SCREEN_DONE) screen = SCREEN_DONE;
      }
    }
    render(ctx, world, screen, paused, world.time);
    announce();
  };
  requestAnimationFrame(frame);
}
