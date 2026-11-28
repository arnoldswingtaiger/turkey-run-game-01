// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot that
// jumps the jumpable obstacles and slides under the swinging knives, so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The end scene starts the run 15 m short of the forest, so it
// shows the escape itself rather than a hundred metres of running.

import { ESCAPE_DISTANCE, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 22;
const CHASE_SECONDS = 40;
const END_LIMIT_SECONDS = 30;

/** Slide under a knife once it is this close, so the slide still covers it. */
const SLIDE_AHEAD = 170;

/** The nearest obstacle still ahead of the turkey, if any. */
function nextObstacle(state) {
  let nearest = null;
  for (const obstacle of state.obstacles) {
    // An obstacle whose back edge has passed the turkey's middle is done with.
    if (obstacle.x + obstacle.width < TURKEY.x + 20) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  return nearest;
}

/**
 * Jump late enough that the turkey is near the top of its arc while the
 * obstacle passes underneath it: the trigger sits a quarter of a second of
 * travel ahead, so the whole overlap window — obstacle front to turkey's
 * beak until obstacle back to turkey's tail — falls inside the high part
 * of the jump at every speed.
 */
function jumpAhead(state) {
  return Math.max(50, state.speed * 0.25);
}

/** Jump over fences, ovens, hay and pumpkins; slide under swinging knives. */
function autopilot(state) {
  const obstacle = nextObstacle(state);
  if (obstacle === null || !state.onGround) return 0;
  const gap = obstacle.x - (TURKEY.x + TURKEY.width);
  if (obstacle.kind === 'knife') {
    // Keep sliding while the knife is anywhere near: every step re-arms
    // the slide, so the turkey only stands up once the blade has passed.
    return gap < SLIDE_AHEAD && gap > -40 ? 2 : 0;
  }
  if (gap <= 0) return 0;
  if (obstacle.kind === 'mud') return 0;
  return gap < jumpAhead(state) ? 1 : 0;
}

/** A careless pilot: it never jumps or slides, so it takes hits and the
 * farmer closes in — the chase scene's drama, honestly earned. */
function carelessPilot() {
  return 0;
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    // Title: the farm scrolls by in attract mode behind the panel.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'end') {
    // Start 15 m from the forest and play it out to the escape.
    state.distance = ESCAPE_DISTANCE - 15;
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(state), false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: Math.floor(state.score) };
  }

  if (name === 'chase') {
    // Stumble through the opening so the farmer closes in, then play well
    // and hold the gap: the frame shows the farmer right behind the turkey.
    let careless = true;
    for (let i = 0; i < CHASE_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, careless ? carelessPilot() : autopilot(state), false);
      if (events & EVENT_OVER) break;
      if (careless && state.lives <= 1) careless = false;
      if (!careless && state.farmerGap < 120) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(state.score) };
  }

  // Play: a solid mid-run with the HUD, obstacles and corn all visible.
  for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
    if (world.step(STEP, autopilot(state), false) & EVENT_OVER) break;
  }
  return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(state.score) };
}
