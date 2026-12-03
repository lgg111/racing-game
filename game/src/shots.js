// The screenshot scenes behind ?shot=start|race|corner|finish. Each one plays the
// real rules forward from a fresh race, steered by the same racing-line driver
// the rivals use, so the frame is what a short race really looks like and the
// same seed always gives the same frame.
import { CAR, STEP } from './config.js';
import { curvatureAhead } from './track.js';
import { driveAI } from './ai.js';
import { EVENT_DONE, SCREEN_COUNT, SCREEN_DONE, SCREEN_RACE, SCREEN_TITLE, resetWorld, startRace, stepWorld } from './world.js';

const RACE_SECONDS = 20;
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

/**
 * Set `world` to the named scene (start, race, corner or finish; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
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
    for (let i = 0; i < RACE_SECONDS / STEP; i += 1) {
      if (stepWorld(world, STEP, input, SILENT) & EVENT_DONE) break;
    }
    return { screen: SCREEN_RACE };
  }
  if (name === 'corner') {
    for (let i = 0; i < CORNER_TIMEOUT / STEP; i += 1) {
      if (stepWorld(world, STEP, input, SILENT) & EVENT_DONE) break;
      const bend = Math.abs(curvatureAhead(world.track, world.player.sample, 30));
      if (world.raceTime > 10 && bend > 0.28 && Math.abs(world.player.speed) > 180) break;
    }
    return { screen: SCREEN_RACE };
  }
  for (let i = 0; i < FINISH_TIMEOUT / STEP; i += 1) {
    if (stepWorld(world, STEP, input, SILENT) & EVENT_DONE) break;
  }
  return { screen: world.screen === SCREEN_DONE ? SCREEN_DONE : SCREEN_RACE };
}
