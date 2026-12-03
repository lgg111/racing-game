// The rival drivers: they steer toward a lookahead point on the racing line,
// brake for corners, and rubber-band a little so the field stays close for a
// whole race. Returns the same control shape the player uses.
import { curvatureAhead } from './track.js';

/** Steer toward a point: -1 (left) to 1 (right), from the heading error. */
function steerToward(car, tx, ty) {
  const want = Math.atan2(ty - car.y, tx - car.x);
  let err = want - car.heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  return Math.max(-1, Math.min(1, err * 2.2));
}

export function driveAI(car, track, dt, targetSpeed) {
  const n = track.count;
  const speed = Math.abs(car.speed);
  const look = Math.max(14, Math.min(46, Math.floor(speed * 0.09)));
  const aim = track.samples[(car.sample + look) % n];
  const steer = steerToward(car, aim.x, aim.y);
  // Brake when the road ahead bends hard.
  const bend = Math.abs(curvatureAhead(track, car.sample, Math.max(24, look * 2)));
  const cornerSpeed = bend > 0.35 ? 150 : bend > 0.18 ? 240 : targetSpeed;
  const want = Math.min(targetSpeed, cornerSpeed);
  const throttle = speed < want ? 1 : 0;
  const brake = speed > want + 30 ? 1 : 0;
  return { throttle, brake, steer, drift: false };
}

/** Rubber-band the rival's target speed toward the player: faster when behind. */
export function rubberBand(ai, player, track) {
  const gap = playerDistance(player, track) - playerDistance(ai, track);
  if (gap > 500) return 1.07;
  if (gap < -500) return 0.94;
  return 1.0;
}

function playerDistance(car) {
  return car.dist;
}
