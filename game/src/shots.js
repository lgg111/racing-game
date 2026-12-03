// The screenshot scenes behind ?shot=start|race|corner|finish. Each one plays the
// real rules forward from a fresh race, steered by the same racing-line driver
// the rivals use, so the frame is what a short race really looks like and the
// same seed always gives the same frame.
import { CAR, STEP } from './config.js';
import { curvatureAhead } from './track.js';
import { driveAI } from './ai.js';
import { EVENT_DONE, SCREEN_COUNT, SCREEN_DONE, SCREEN_RACE, SCREEN_TITLE, resetWorld, startRace, stepWorld } from './world.js';

const RACE_TIMEOUT = 60;
const CORNER_TIMEOUT = 70;
const FINISH_TIMEOUT = 200;

/** A silent audio stand-in: staged shots make no sound. */
const SILENT = {
  engine() {},
  beep() {},
  go() {},
  lap() {},
  bump() {},
  skid() {},
  finish() {},
};

/** An input that drives the player's car on the racing line. */
function pilotInput(world) {
  return {
    drive() {
      return driveAI(world.player, world.track, STEP, CAR.maxSpeed);
    },
    takeRestart() {
      return false;
    },
    takeStart() {
      return false;
    },
    paused: false,
  };
}

/** A pilot that also pulls the handbrake in the corners, so the tyres smoke. */
function driftPilotInput(world) {
  return {
    drive() {
      const c = driveAI(world.player, world.track, STEP, CAR.maxSpeed);
      const bend = Math.abs(curvatureAhead(world.track, world.player.sample, 30));
      c.drift = bend > 0.2 && Math.abs(world.player.speed) > 140;
      return c;
    },
    takeRestart() {
      return false;
    },
    takeStart() {
      return false;
    },
    paused: false,
  };
}

/**
 * Set `world` to the named scene (start, race, corner or finish; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'start') {
    // The cover: the grid under the start lights, two red lamps lit, the HUD
    // already up — the game running, not a title card.
    const input = pilotInput(world);
    startRace(world, 1);
    while (world.screen === SCREEN_COUNT && world.countLight < 2) {
      stepWorld(world, STEP, input, SILENT);
    }
    return { screen: SCREEN_COUNT };
  }
  if (name !== 'race' && name !== 'corner' && name !== 'finish') {
    resetWorld(world, 1);
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  const input = pilotInput(world);
  startRace(world, 1);
  // Run the countdown out, then drive.
  while (world.screen === SCREEN_COUNT) stepWorld(world, STEP, input, SILENT);
  if (name === 'race') {
    // Wait for a fast straight, preferably with a rival alongside: speed up,
    // cars close, the road ahead open.
    for (let i = 0; i < RACE_TIMEOUT / STEP; i += 1) {
      if (stepWorld(world, STEP, input, SILENT) & EVENT_DONE) break;
      const bend = Math.abs(curvatureAhead(world.track, world.player.sample, 30));
      let close = Infinity;
      for (let j = 1; j < world.cars.length; j += 1) {
        close = Math.min(close, Math.hypot(world.cars[j].x - world.player.x, world.cars[j].y - world.player.y));
      }
      const fast = world.raceTime > 8 && bend < 0.08 && Math.abs(world.player.speed) > 300;
      if (fast && (close < 110 || world.raceTime > 25)) break;
    }
    return { screen: SCREEN_RACE };
  }
  if (name === 'corner') {
    const drift = driftPilotInput(world);
    for (let i = 0; i < CORNER_TIMEOUT / STEP; i += 1) {
      if (stepWorld(world, STEP, drift, SILENT) & EVENT_DONE) break;
      const bend = Math.abs(curvatureAhead(world.track, world.player.sample, 30));
      if (world.raceTime > 10 && bend > 0.28 && Math.abs(world.player.speed) > 180 && world.player.drifting) break;
    }
    return { screen: SCREEN_RACE };
  }
  for (let i = 0; i < FINISH_TIMEOUT / STEP; i += 1) {
    if (stepWorld(world, STEP, input, SILENT) & EVENT_DONE) break;
  }
  return { screen: world.screen === SCREEN_DONE ? SCREEN_DONE : SCREEN_RACE };
}
