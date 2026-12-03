// All drawing: the grass, the circuit, the cars, the dust, the HUD with lap,
// position and speed, the minimap, the countdown lights and the results screen.
// Nothing here changes the race state.
import { CAR, FIELD, FONT, LAPS, PALETTE, TRACK_HALF } from './config.js';
import { fmt, positionOf } from './world.js';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The road as a path through the centreline samples. */
function roadPath(ctx, track) {
  ctx.beginPath();
  const s0 = track.samples[0];
  ctx.moveTo(s0.x, s0.y);
  for (let i = 1; i < track.count; i += 1) ctx.lineTo(track.samples[i].x, track.samples[i].y);
  ctx.closePath();
}

function drawTrack(ctx, w) {
  const track = w.track;
  // Grass.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 173) % 1200) + 40;
    const y = ((i * 269) % 640) + 40;
    circle(ctx, x, y, 26 + (i % 3) * 14);
  }
  // Road: white edge, then asphalt, then a dashed centre line.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  roadPath(ctx, track);
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = TRACK_HALF * 2 + 6;
  ctx.stroke();
  roadPath(ctx, track);
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = TRACK_HALF * 2;
  ctx.stroke();
  roadPath(ctx, track);
  ctx.strokeStyle = PALETTE.centreLine;
  ctx.lineWidth = 2;
  ctx.setLineDash([20, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Kerbs on the corners: alternating red and white ticks on the outer edge.
  for (let i = 0; i < track.count; i += 4) {
    const a0 = track.samples[(i - 10 + track.count) % track.count].angle;
    const a1 = track.samples[(i + 10) % track.count].angle;
    let d = a1 - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) < 0.22) continue;
    const s = track.samples[i];
    const side = d > 0 ? 1 : -1;
    const nx = -Math.sin(s.angle) * side;
    const ny = Math.cos(s.angle) * side;
    const ex = s.x + nx * (TRACK_HALF + 2);
    const ey = s.y + ny * (TRACK_HALF + 2);
    ctx.strokeStyle = (i / 4) % 2 === 0 ? PALETTE.kerbRed : PALETTE.kerbWhite;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + nx * 9, ey + ny * 9);
    ctx.stroke();
  }
  // Tyre stacks guarding the outside of the corners.
  for (let i = 0; i < track.count; i += 18) {
    const a0 = track.samples[(i - 12 + track.count) % track.count].angle;
    const a1 = track.samples[(i + 12) % track.count].angle;
    let d = a1 - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) < 0.3) continue;
    const s = track.samples[i];
    const side = d > 0 ? 1 : -1;
    const nx = -Math.sin(s.angle) * side;
    const ny = Math.cos(s.angle) * side;
    const bx = s.x + nx * (TRACK_HALF + 26);
    const by = s.y + ny * (TRACK_HALF + 26);
    for (let t = 0; t < 3; t += 1) {
      ctx.fillStyle = '#1c1e24';
      circle(ctx, bx + nx * t * 12, by + ny * t * 12, 7);
      ctx.fillStyle = '#3a3d47';
      circle(ctx, bx + nx * t * 12, by + ny * t * 12, 3.5);
    }
  }
  // Start/finish: a checkered band across the road at sample 0.
  const s = track.samples[0];
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  const tx = Math.cos(s.angle);
  const ty = Math.sin(s.angle);
  for (let r = -2; r < 2; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const cx = s.x + tx * (r * 7 + 3.5) + nx * (-TRACK_HALF + c * (TRACK_HALF * 2 / 8) + TRACK_HALF / 8);
      const cy = s.y + ty * (r * 7 + 3.5) + ny * (-TRACK_HALF + c * (TRACK_HALF * 2 / 8) + TRACK_HALF / 8);
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f2f2f2';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.angle);
      ctx.fillRect(-3.5, -TRACK_HALF / 8, 7, TRACK_HALF / 4);
      ctx.restore();
    }
  }
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  const def = car.def;
  // Wheels.
  ctx.fillStyle = '#111111';
  ctx.fillRect(-12, -CAR.width / 2 - 2, 9, 4);
  ctx.fillRect(4, -CAR.width / 2 - 2, 9, 4);
  ctx.fillRect(-12, CAR.width / 2 - 2, 9, 4);
  ctx.fillRect(4, CAR.width / 2 - 2, 9, 4);
  // Body.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 5);
  ctx.fill();
  // Nose stripe and cockpit.
  ctx.fillStyle = def.dark;
  ctx.fillRect(CAR.length / 2 - 10, -3, 7, 6);
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.roundRect(-4, -6, 12, 12, 3);
  ctx.fill();
  // Racing number on the roof, so each car reads apart at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number || 1), 2, 0);
  // Headlights at the nose.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(CAR.length / 2 - 1, -CAR.width / 2 + 3, 2, 0, Math.PI * 2);
  ctx.arc(CAR.length / 2 - 1, CAR.width / 2 - 3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = def.dark;
  ctx.fillRect(-CAR.length / 2 - 2, -CAR.width / 2 - 1, 4, CAR.width + 2);
  // Player marker: a small white ring so the eye finds your car.
  if (def.player) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, CAR.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMinimap(ctx, w) {
  const track = w.track;
  const bx = 18;
  const by = FIELD.height - 108;
  const bw = 190;
  const bh = 90;
  ctx.fillStyle = 'rgba(13, 18, 38, 0.8)';
  ctx.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x);
    minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x);
    maxY = Math.max(maxY, s.y);
  }
  const sc = Math.min(bw / (maxX - minX), bh / (maxY - minY));
  const ox = bx + (bw - (maxX - minX) * sc) / 2;
  const oy = by + (bh - (maxY - minY) * sc) / 2;
  ctx.strokeStyle = '#8b93a3';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    const x = ox + (s.x - minX) * sc;
    const y = oy + (s.y - minY) * sc;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();
  for (const car of w.cars) {
    ctx.fillStyle = car.def.color;
    circle(ctx, ox + (car.x - minX) * sc, oy + (car.y - minY) * sc, car.def.player ? 5 : 3.5);
  }
}

function drawHud(ctx, w) {
  const p = w.player;
  const lap = Math.min(LAPS, p.lap + 1);
  const pos = positionOf(w, p);
  const posText = ['1st', '2nd', '3rd', '4th'][pos - 1];
  const kmh = Math.round(Math.abs(p.speed) * 0.55);
  // Lap and position, top left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 34px ' + FONT;
  ctx.fillText(`LAP ${lap}/${LAPS}`, 18, 12);
  ctx.font = '800 26px ' + FONT;
  ctx.fillStyle = pos === 1 ? '#ffd94d' : PALETTE.text;
  ctx.fillText(posText, 18, 50);
  // Race time, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px ' + FONT;
  ctx.fillText(fmt(w.raceTime), FIELD.width / 2, 14);
  ctx.font = '400 15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(w.bestLap > 0 ? `BEST LAP ${fmt(w.bestLap)}` : 'BEST LAP --:--.---', FIELD.width / 2, 44);
  // Speed, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.speed;
  ctx.font = '800 44px ' + FONT;
  ctx.fillText(String(kmh), FIELD.width - 18, 8);
  ctx.font = '400 15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('km/h', FIELD.width - 18, 56);
  // Speed bar under the number.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.fillRect(FIELD.width - 168, 78, 150, 6);
  ctx.fillStyle = PALETTE.speed;
  ctx.fillRect(FIELD.width - 168, 78, 150 * Math.min(1, Math.abs(p.speed) / CAR.maxSpeed), 6);
  drawMinimap(ctx, w);
  // Controls hint, bottom right.
  ctx.textAlign = 'right';
  ctx.font = '400 13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('W accelerate · S brake · A/D steer · SPACE drift · P pause', FIELD.width - 14, FIELD.height - 22);
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(7, 12, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 84px ' + FONT;
  ctx.fillText('DUSTLINE GP', FIELD.width / 2, 170);
  ctx.font = '400 24px ' + FONT;
  ctx.fillStyle = '#59d8ff';
  ctx.fillText('three laps · four cars · one dusty circuit', FIELD.width / 2, 270);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '400 19px ' + FONT;
  ctx.fillText('W / UP accelerate      S / DOWN brake      A / D steer      SPACE drift', FIELD.width / 2, 330);
  ctx.fillText('Brake early for the chicane. Grass is slow. The field stays close.', FIELD.width / 2, 362);
  if (w.best > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 22px ' + FONT;
    ctx.fillText(`BEST RACE ${fmt(w.best)}`, FIELD.width / 2, 410);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 26px ' + FONT;
  ctx.fillText('CLICK OR PRESS ENTER TO RACE', FIELD.width / 2, 480);
}

function drawCountdown(ctx, w) {
  ctx.textAlign = 'center';
  const cx = FIELD.width / 2;
  const cy = 300;
  for (let i = 0; i < 3; i += 1) {
    const lit = w.countLight > i;
    ctx.fillStyle = lit ? '#ff3b30' : '#3a3f4a';
    circle(ctx, cx - 90 + i * 90, cy, 34);
    if (lit) {
      ctx.fillStyle = 'rgba(255, 59, 48, 0.25)';
      circle(ctx, cx - 90 + i * 90, cy, 44);
    }
  }
  if (w.countLight >= 3) {
    ctx.fillStyle = '#2fd94d';
    ctx.font = '800 64px ' + FONT;
    ctx.fillText('GO!', cx, cy + 70);
  }
}

function drawResults(ctx, w) {
  const r = w.results;
  ctx.fillStyle = 'rgba(7, 12, 20, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  const posText = ['1st', '2nd', '3rd', '4th'][r.position - 1];
  ctx.fillStyle = r.position === 1 ? '#ffd94d' : PALETTE.text;
  ctx.font = '800 72px ' + FONT;
  ctx.fillText(r.position === 1 ? 'YOU WIN!' : `FINISHED ${posText}`, FIELD.width / 2, 180);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 40px ' + FONT;
  ctx.fillText(`TOTAL ${fmt(r.total)}`, FIELD.width / 2, 280);
  ctx.font = '400 22px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`BEST LAP ${fmt(r.bestLap)}   ·   BEST RACE ${fmt(r.best)}`, FIELD.width / 2, 336);
  if (r.isBest) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 24px ' + FONT;
    ctx.fillText('NEW BEST RACE TIME!', FIELD.width / 2, 380);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px ' + FONT;
  ctx.fillText('PRESS R OR CLICK TO RACE AGAIN', FIELD.width / 2, 450);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7, 12, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 56px ' + FONT;
  ctx.fillText('PAUSED', FIELD.width / 2, 320);
}

/** Draw the whole frame for the given world and screen. */
export function render(ctx, w, screen, paused, time) {
  ctx.save();
  if (w.shake > 0) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  drawTrack(ctx, w);
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    circle(ctx, pt.x, pt.y, pt.size);
  }
  ctx.globalAlpha = 1;
  // Rivals first, the player on top.
  for (let i = w.cars.length - 1; i >= 0; i -= 1) {
    if (!w.cars[i].def.player) drawCar(ctx, w.cars[i]);
  }
  if (w.player) drawCar(ctx, w.player);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const t of w.texts) {
    ctx.globalAlpha = Math.max(0, t.life / 1.1);
    ctx.fillStyle = t.color;
    ctx.font = '700 ' + t.size + 'px ' + FONT;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  if (screen === 'race' || screen === 'count') drawHud(ctx, w);
  if (screen === 'title') drawTitle(ctx, w);
  if (screen === 'count') drawCountdown(ctx, w);
  if (screen === 'done') drawResults(ctx, w);
  if (paused) drawPaused(ctx);
  ctx.restore();
}
