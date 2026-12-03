// DUSTLINE GP — tuning numbers, colours and the track in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The circuit, as control points for a closed Catmull-Rom loop. The start/finish
 * line sits on the bottom straight, between points 0 and 1, and the cars run
 * clockwise. The dip at (620, 280) is the S-chicane over the top. */
export const TRACK_POINTS = [
  [200, 540],
  [640, 580],
  [1080, 540],
  [1140, 360],
  [1020, 180],
  [700, 150],
  [620, 280],
  [480, 150],
  [220, 180],
  [140, 360],
];

/** Half the road width, in logical pixels. */
export const TRACK_HALF = 55;
/** How far past the road edge a car may run before the soft wall pushes it back. */
export const RUNOFF = 70;

export const CAR = {
  radius: 13,
  length: 30,
  width: 16,
  maxSpeed: 430,
  reverseMax: 90,
  accel: 320,
  brake: 520,
  drag: 0.55,
  offTrackDrag: 2.2,
  offTrackMax: 170,
  turnRate: 2.6,
  grip: 8.0,
  driftGrip: 1.6,
  driftTurn: 3.6,
};

/** Laps in a race. */
export const LAPS = 3;

/** The four cars on the grid: the player plus three rivals. */
export const RACERS = [
  { name: 'YOU', color: '#59d8ff', dark: '#0e5a78', maxSpeed: 430, skill: 1.0, player: true, number: 1 },
  { name: 'ROOK', color: '#ff5d73', dark: '#7a1020', maxSpeed: 424, skill: 0.98, player: false, number: 7 },
  { name: 'JINX', color: '#ffb02e', dark: '#7a4d00', maxSpeed: 418, skill: 0.96, player: false, number: 12 },
  { name: 'NOVA', color: '#c86bff', dark: '#4d1a78', maxSpeed: 412, skill: 0.94, player: false, number: 23 },
];

/** Countdown lights before the start, in seconds. */
export const COUNTDOWN = { light: 0.7, go: 0.5 };

export const PALETTE = {
  grass: '#1d4d2b',
  grassDark: '#173d22',
  asphalt: '#33363d',
  asphaltEdge: '#e8e8e8',
  kerbRed: '#d43a3a',
  kerbWhite: '#f2f2f2',
  centreLine: '#c8a83a',
  text: '#eef1f5',
  muted: '#9aa3b2',
  panel: '#0d1226',
  speed: '#ffd94d',
  danger: '#ff5d73',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best total race time is kept between visits (this browser only). */
export const BEST_KEY = 'dustline-gp.best';
