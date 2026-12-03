// DUSTLINE GP — the world: one object holding the whole race, and the step that
// moves it forward. Screens: title, countdown, race, results. The cars run
// clockwise; lap 1 begins when the lights go out.
import { BEST_KEY, CAR, COUNTDOWN, FIELD, LAPS, RACERS, STEP, TRACK_HALF } from './config.js';
import { buildTrack, nearestSample } from './track.js';
import { advanceProgress, createCar, stepCar } from './car.js';
import { driveAI, rubberBand } from './ai.js';
import { addText, spawnDust, stepParticles, stepTexts } from './particles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNT = 'count';
export const SCREEN_RACE = 'race';
export const SCREEN_DONE = 'done';
export const EVENT_DONE = 1;

export function createWorld(seed) {
  const track = buildTrack();
  return {
    track,
    rngSeed: seed || 1,
    screen: SCREEN_TITLE,
    time: 0,
    raceTime: 0,
    countTime: 0,
    countLight: 0,
    cars: [],
    player: null,
    particles: [],
    texts: [],
    best: Number(localStorage.getItem(BEST_KEY) || 0),
    bestLap: 0,
    lapStart: 0,
    lastLap: 0,
    raceOver: false,
    results: null,
    shake: 0,
  };
}

/** Line the cars up on the grid behind the start line, two by two. */
function gridCars(w) {
  const track = w.track;
  const n = track.count;
  // The start line is at sample 0; the grid sits a little behind it.
  const cars = [];
  RACERS.forEach((def, i) => {
    const back = 26 + Math.floor(i / 2) * 42;
    const side = i % 2 === 0 ? -26 : 26;
    const idx = (((-back) % n) + n) % n;
    const s = track.samples[idx];
    const nx = -Math.sin(s.angle);
    const ny = Math.cos(s.angle);
    const car = createCar(def, s.x + nx * side, s.y + ny * side, s.angle);
    car.sample = idx;
    car.progress = idx;
    // Behind the start line: a negative distance until the lights go out.
    car.dist = -back * (track.total / track.count);
    cars.push(car);
  });
  return cars;
}

export function resetWorld(w, seed) {
  const fresh = createWorld(seed);
  Object.assign(w, fresh);
  w.best = fresh.best;
  w.cars = gridCars(w);
  w.player = w.cars[0];
}

function totalDistance(car) {
  return car.dist;
}

/** Live position of a car (1st..4th) by lap then distance along the track. */
export function positionOf(w, car) {
  const mine = totalDistance(car);
  let pos = 1;
  for (const other of w.cars) {
    if (other === car) continue;
    if (totalDistance(other) > mine) pos += 1;
  }
  return pos;
}

/** Begin the countdown: cars on the grid, lights about to fall. */
export function startRace(w, seed) {
  resetWorld(w, seed);
  w.screen = SCREEN_COUNT;
  w.countTime = 0;
  w.countLight = 0;
  w.raceTime = 0;
  w.lapStart = 0;
  w.lastLap = 0;
  w.bestLap = 0;
  w.raceOver = false;
  w.results = null;
}

/** Format a time in seconds as M:SS.mmm. */
export function fmt(t) {
  if (!isFinite(t) || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t * 1000) % 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function finishRace(w, audio) {
  const p = w.player;
  const pos = positionOf(w, p);
  const total = w.raceTime;
  if (w.best === 0 || total < w.best) {
    w.best = total;
    localStorage.setItem(BEST_KEY, String(w.best));
  }
  w.results = {
    position: pos,
    total,
    bestLap: w.bestLap,
    best: w.best,
    isBest: total <= w.best,
  };
  w.screen = SCREEN_DONE;
  w.raceOver = true;
  audio.finish();
}

/** One fixed step. Returns a bitmask of events (EVENT_DONE when the race ends). */
export function stepWorld(w, dt, input, audio) {
  w.time += dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 30);
  stepParticles(w.particles, dt);
  stepTexts(w.texts, dt);
  if (w.screen === SCREEN_COUNT) {
    w.countTime += dt;
    const lights = Math.floor(w.countTime / COUNTDOWN.light);
    if (lights !== w.countLight) {
      w.countLight = lights;
      if (lights < 3) audio.beep();
      else {
        audio.go();
        w.screen = SCREEN_RACE;
        w.raceTime = 0;
        w.lapStart = 0;
      }
    }
    return 0;
  }
  if (w.screen !== SCREEN_RACE) return 0;

  w.raceTime += dt;
  const p = w.player;
  const ctrl = input.drive();
  stepCar(p, dt, ctrl, w.track);
  audio.engine(Math.abs(p.speed), CAR.maxSpeed, true);
  if (p.drifting) {
    spawnDust(w.particles, p.x - Math.cos(p.heading) * 14, p.y - Math.sin(p.heading) * 14, '#e8e2d2', 4, 70, 7);
    if (Math.random() < 0.3) audio.skid();
  } else if (p.offTrack && Math.abs(p.speed) > 80) {
    spawnDust(w.particles, p.x, p.y, '#7a9a5a', 2, 50);
  }

  // Rivals: follow the line, brake for corners, rubber-band to the player.
  for (let i = 1; i < w.cars.length; i += 1) {
    const ai = w.cars[i];
    if (ai.finished) continue;
    const band = rubberBand(ai, p, w.track);
    const target = ai.def.maxSpeed * ai.def.skill * band;
    const c = driveAI(ai, w.track, dt, target);
    stepCar(ai, dt, c, w.track);
    if (ai.drifting) spawnDust(w.particles, ai.x, ai.y, '#cfc8b8', 1, 50);
  }

  // Car-to-car contact: push apart and trade a little speed.
  for (let i = 0; i < w.cars.length; i += 1) {
    for (let j = i + 1; j < w.cars.length; j += 1) {
      const a = w.cars[i];
      const b = w.cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = CAR.radius * 2;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (closing < 0) {
          const imp = -closing * 0.4;
          a.vx -= nx * imp;
          a.vy -= ny * imp;
          b.vx += nx * imp;
          b.vy += ny * imp;
          if (a === p || b === p) {
            w.shake = 6;
            audio.bump();
            spawnDust(w.particles, (a.x + b.x) / 2, (a.y + b.y) / 2, '#ffd94d', 6, 120);
          }
        }
      }
    }
  }

  // Lap counting: the continuous distance wraps a full loop per lap.
  for (const car of w.cars) advanceProgress(car, w.track);
  const pLap = Math.floor(p.dist / w.track.total);
  if (pLap > p.lap) {
    const lapTime = w.raceTime - w.lapStart;
    w.lapStart = w.raceTime;
    p.lap = pLap;
    if (lapTime > 2) {
      if (w.bestLap === 0 || lapTime < w.bestLap) w.bestLap = lapTime;
      w.lastLap = lapTime;
      addText(w.texts, p.x, p.y - 40, `LAP ${p.lap}  ${fmt(lapTime)}`, '#ffd94d', 22);
      audio.lap();
    }
    if (p.lap >= LAPS) {
      p.finished = true;
      p.finishTime = w.raceTime;
      finishRace(w, audio);
      return EVENT_DONE;
    }
  }
  for (let i = 1; i < w.cars.length; i += 1) {
    w.cars[i].lap = Math.floor(w.cars[i].dist / w.track.total);
  }
  return 0;
}
