// A racing car: a velocity vector, a heading, and arcade grip. The engine pushes
// along the heading; grip pulls the velocity back toward the heading (fast on
// the road, slow while drifting), so a handbrake turn slides the tail out.
import { CAR, RUNOFF, TRACK_HALF } from './config.js';
import { nearestSample } from './track.js';

export function createCar(def, x, y, heading) {
  return {
    def,
    number: def.number || 1,
    x,
    y,
    vx: 0,
    vy: 0,
    heading,
    offTrack: false,
    drifting: false,
    speed: 0,
    sample: 0,
    progress: 0,
    /** Continuous distance along the track (negative behind the start line). */
    dist: 0,
    lap: 0,
    finished: false,
    finishTime: 0,
  };
}

/** One step of driving. `c` is {throttle, brake, steer, drift} (-1..1, 0/1, -1..1, bool). */
export function stepCar(car, dt, c, track) {
  const fx = Math.cos(car.heading);
  const fy = Math.sin(car.heading);
  // Forward speed along the heading.
  const forward = car.vx * fx + car.vy * fy;
  const off = nearestSample(track, car.x, car.y, car.sample);
  car.sample = off.index;
  car.offTrack = off.dist > TRACK_HALF;
  const max = car.offTrack ? CAR.offTrackMax : car.def.maxSpeed;
  const drag = car.offTrack ? CAR.offTrackDrag : CAR.drag;

  if (c.throttle > 0 && forward < max) {
    car.vx += fx * CAR.accel * c.throttle * dt;
    car.vy += fy * CAR.accel * c.throttle * dt;
  }
  if (c.brake > 0) {
    if (forward > 4) {
      car.vx -= fx * CAR.brake * dt;
      car.vy -= fy * CAR.brake * dt;
    } else if (forward > -CAR.reverseMax) {
      car.vx -= fx * CAR.accel * 0.6 * dt;
      car.vy -= fy * CAR.accel * 0.6 * dt;
    }
  }
  const damp = Math.exp(-drag * dt);
  car.vx *= damp;
  car.vy *= damp;

  // Steering: stronger with speed, and stronger (but looser) while drifting.
  const speedFactor = Math.max(0.25, Math.min(1, Math.abs(forward) / 130));
  const turn = (c.drift ? CAR.driftTurn : CAR.turnRate) * speedFactor * Math.sign(forward || 1);
  car.heading += c.steer * turn * dt;

  // Grip: pull the lateral velocity toward the heading.
  car.drifting = c.drift && Math.abs(forward) > 120;
  const nfx = Math.cos(car.heading);
  const nfy = Math.sin(car.heading);
  const fwd = car.vx * nfx + car.vy * nfy;
  let latX = car.vx - nfx * fwd;
  let latY = car.vy - nfy * fwd;
  const grip = Math.exp(-(car.drifting ? CAR.driftGrip : CAR.grip) * dt);
  latX *= grip;
  latY *= grip;
  car.vx = nfx * fwd + latX;
  car.vy = nfy * fwd + latY;
  car.speed = fwd;

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Soft wall: past the runoff, push the car back toward the road and scrub speed.
  const after = nearestSample(track, car.x, car.y, car.sample);
  if (after.dist > TRACK_HALF + RUNOFF) {
    const s = track.samples[after.index];
    const dx = car.x - s.x;
    const dy = car.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    const push = after.dist - (TRACK_HALF + RUNOFF);
    car.x -= (dx / d) * push;
    car.y -= (dy / d) * push;
    car.vx *= 0.6;
    car.vy *= 0.6;
  }
  return off;
}

/** Advance the car's continuous distance along the track; returns the step. */
export function advanceProgress(car, track) {
  const n = track.count;
  const idx = car.sample;
  let delta = idx - car.progress;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  car.progress = idx;
  const step = (track.total / n) * delta;
  car.dist += step;
  return step;
}
