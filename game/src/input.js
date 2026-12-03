// Keyboard and mouse state, read once per frame by the world.
// Drive: Up/W accelerate, Down/S brake/reverse, Left/Right (or A/D) steer,
// Space handbrake (drift). Enter / click starts, R restarts, P pauses.
export function createInput(canvas) {
  const keys = new Set();
  let paused = false;
  let restart = false;
  let started = false;

  const keyName = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    if (k === 'p' || k === 'escape') paused = !paused;
    if (k === 'r') restart = true;
    if (k === 'enter') started = true;
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousedown', () => {
    started = true;
  });

  return {
    get paused() {
      return paused;
    },
    set paused(v) {
      paused = v;
    },
    /** The driving controls for this frame. */
    drive() {
      const up = keys.has('w') || keys.has('arrowup');
      const down = keys.has('s') || keys.has('arrowdown');
      const left = keys.has('a') || keys.has('arrowleft');
      const right = keys.has('d') || keys.has('arrowright');
      return {
        throttle: up ? 1 : 0,
        brake: down ? 1 : 0,
        steer: (left ? -1 : 0) + (right ? 1 : 0),
        drift: keys.has(' '),
      };
    },
    /** True once after R is pressed; the world clears it. */
    takeRestart() {
      const r = restart;
      restart = false;
      return r;
    },
    /** True once after Enter or a click; the world clears it. */
    takeStart() {
      const s = started;
      started = false;
      return s;
    },
  };
}
