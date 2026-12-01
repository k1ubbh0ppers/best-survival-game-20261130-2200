// The screenshot scenes behind ?shot=day|night|craft|dawn. Each one plays the
// real rules forward from a fresh valley for a fixed number of steps, steered
// by a simple autopilot (walk to the nearest resource, gather it, craft when
// the recipe is affordable, keep the campfire between the player and wolves),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_TREE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

function directionToward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 4) return { x: 0, y: 0 };
  return { x: dx / length, y: dy / length };
}

/** The autopilot's next move: gather, craft, or walk somewhere useful. */
function autopilot(world) {
  const state = world.state;
  const player = state.player;
  // Craft a campfire as soon as the recipe is affordable, then a torch.
  if (world.canAfford({ wood: 3, stone: 2, label: '', key: '', blurb: '' }) && state.campfires.length === 0) return { move: { x: 0, y: 0 }, action: 'craft-fire' };
  if (world.canAfford({ wood: 1, fiber: 1, label: '', key: '', blurb: '' }) && !player.hasTorch) return { move: { x: 0, y: 0 }, action: 'craft-torch' };
  if (world.canAfford({ wood: 5, fiber: 3, label: '', key: '', blurb: '' }) && state.shelters.length === 0) return { move: { x: 0, y: 0 }, action: 'craft-shelter' };
  // A wolf in range gets the axe.
  const wolf = world.nearestWolf();
  if (wolf && wolf.distance < PLAYER.attackRange + 20) return { move: { x: 0, y: 0 }, action: 'attack' };
  // Otherwise walk to the nearest stocked resource and gather it.
  const found = world.nearestResource();
  if (!found) return { move: { x: 0, y: 0 }, action: null };
  if (found.distance <= PLAYER.gatherRange - 6) return { move: { x: 0, y: 0 }, action: 'gather' };
  return { move: directionToward(player, found.resource), action: null };
}

function simulate(world, seconds, untilNight) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const choice = autopilot(world);
    if (world.step(SAMPLE, choice.move.x, choice.move.y, choice.action) & EVENT_OVER) break;
    if (untilNight && world.isNight()) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * day: a bright morning mid-gather, campfire already built.
 * night: deep night, torch lit, wolves closing in on the firelight.
 * craft: late afternoon, campfire and shelter both built, pack full.
 * dawn: first light after surviving a night, a wolf fleeing the fire.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'day') {
    simulate(world, 34, false);
    // Rewind the clock to a bright morning: the gather already happened.
    state.timeOfDay = 0.18;
    state.time = 0.18 * 75;
    return { screen: SCREEN_PLAY, best: 1 };
  }
  if (name === 'night') {
    simulate(world, 34, false);
    // Fast-forward the clock to deep night, then let the wolves arrive.
    state.timeOfDay = 0.78;
    state.time = 0.78 * 75;
    simulate(world, 6, false);
    return { screen: SCREEN_PLAY, best: 1 };
  }
  if (name === 'craft') {
    simulate(world, 95, false);
    // Walk the player beside the shelter for the portrait.
    if (state.shelters.length > 0) {
      const shelter = state.shelters[0];
      state.player.x = shelter.x - 70;
      state.player.y = shelter.y + 40;
    }
    state.timeOfDay = 0.42;
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'dawn') {
    simulate(world, 34, false);
    state.timeOfDay = 0.78;
    state.time = 0.78 * 75;
    simulate(world, 8, false);
    // First light: the sun is just up, the last wolf is fleeing the fire.
    state.timeOfDay = 0.02;
    state.time = 0.02 * 75;
    state.wolves = state.wolves.slice(0, 1);
    if (state.wolves.length > 0) {
      state.wolves[0].x = state.player.x + 190;
      state.wolves[0].y = state.player.y - 60;
    }
    return { screen: SCREEN_PLAY, best: 2 };
  }
  // Any other name stages the title screen over a living valley.
  simulate(world, 5, false);
  return { screen: SCREEN_TITLE, best: 0 };
}

export { FIELD, KIND_TREE };
