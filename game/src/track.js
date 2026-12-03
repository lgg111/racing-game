// The circuit: a closed Catmull-Rom loop sampled into a centreline, and the
// helpers that place a car on it (nearest sample, distance from the road,
// lap progress). The loop is sampled once, at boot.
import { TRACK_HALF, TRACK_POINTS } from './config.js';

/** Samples per segment between two control points. */
const PER_SEGMENT = 64;

/** One Catmull-Rom point between p1 and p2, with p0 and p3 as neighbours. */
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

/** Build the centreline: an array of {x, y, angle, dist} with cumulative distance. */
export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let k = 0; k < PER_SEGMENT; k += 1) {
      raw.push(catmull(p0, p1, p2, p3, k / PER_SEGMENT));
    }
  }
  const samples = [];
  let dist = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const [x, y] = raw[i];
    const [nx, ny] = raw[(i + 1) % raw.length];
    const [px, py] = raw[(i - 1 + raw.length) % raw.length];
    const angle = Math.atan2(ny - py, nx - px);
    if (i > 0) dist += Math.hypot(x - raw[i - 1][0], y - raw[i - 1][1]);
    samples.push({ x, y, angle, dist });
  }
  // Close the loop: the last sample's distance to the first.
  const total = dist + Math.hypot(raw[0][0] - raw[raw.length - 1][0], raw[0][1] - raw[raw.length - 1][1]);
  return { samples, total, count: samples.length };
}

/**
 * The sample nearest a point, searching only a window around `hint` so progress
 * can never jump across the loop. Returns {index, dist, lateral}: the signed
 * lateral offset from the centreline (positive is left of the direction of travel).
 */
export function nearestSample(track, x, y, hint) {
  const n = track.count;
  const window = 28;
  let best = -1;
  let bestD = Infinity;
  for (let o = -window; o <= window; o += 1) {
    const i = (((hint + o) % n) + n) % n;
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const s = track.samples[best];
  const dx = x - s.x;
  const dy = y - s.y;
  const lateral = -Math.sin(s.angle) * dx + Math.cos(s.angle) * dy;
  return { index: best, dist: Math.sqrt(bestD), lateral };
}

/** Signed distance from the road edge: negative is on the road, positive is off it. */
export function offRoad(track, x, y, hint) {
  const near = nearestSample(track, x, y, hint);
  return { ...near, off: near.dist - TRACK_HALF };
}

/** The curvature ahead of a sample, as the angle change over the next samples. */
export function curvatureAhead(track, index, ahead) {
  const n = track.count;
  const a0 = track.samples[index].angle;
  const a1 = track.samples[(index + ahead) % n].angle;
  let d = a1 - a0;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
