// The screenshot scenes behind ?shot=start|play|night|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (walk to
// the nearest thing you need, gather it, eat and drink when low, build a tent when you can, run
// from scorpions), so the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 55;
const NIGHT_SECONDS = 78;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Distance from the player to a point. */
function distTo(state, x, y) {
  return Math.hypot(state.player.x - x, state.player.y - y);
}

/**
 * The autopilot: each step it picks a move direction and the actions to take. `brave` false means
 * it eats, drinks and flees properly; true means it ignores its needs and wanders into danger,
 * so the end scene really ends.
 */
function autopilot(world, brave) {
  const state = world.state;
  const p = state.player;
  const actions = { gather: false, build: null, eat: null, drink: false, target: null };
  let move = { x: 0, y: 0 };

  // Flee a close scorpion first.
  let threat = null;
  let threatD = Infinity;
  for (const s of state.scorpions) {
    const d = distTo(state, s.x, s.y);
    if (d < threatD) { threatD = d; threat = s; }
  }
  if (threat !== null && threatD < 130 && !brave) {
    const d = threatD || 1;
    move = { x: (p.x - threat.x) / d, y: (p.y - threat.y) / d };
    return { move, actions };
  }

  // Needs first: water when thirsty, dates when hungry.
  if (!brave && p.thirst < 45 && p.inv.water > 0) actions.drink = true;
  if (!brave && p.hunger < 45 && p.inv.dates > 0) actions.eat = 'dates';
  if (!brave && p.hunger < 45 && p.inv.dates <= 0 && p.inv.cactus > 0) actions.eat = 'cactus';

  // Build a tent once we can afford one and have none.
  const hasTent = state.buildings.some((b) => b.kind === 'tent');
  if (!brave && !hasTent && p.inv.wood >= 3) {
    actions.build = 'tent';
    return { move, actions };
  }
  // Light a torch at dusk when we can.
  if (!brave && world.isNight() && p.torches === 0 && p.inv.wood >= 1 && p.inv.fiber >= 1) {
    actions.build = 'torch';
    return { move, actions };
  }

  // Walk to the nearest thing we need most.
  const needWood = !hasTent && p.inv.wood < 3;
  const kind = p.thirst < 55 ? 'pond' : p.hunger < 55 ? 'palm' : needWood ? 'bush' : null;
  const found = world.nearestResource(kind);
  if (found !== null) {
    const r = found.resource;
    if (found.dist < 56) {
      actions.gather = true;
    } else {
      const d = found.dist || 1;
      move = { x: (r.x - p.x) / d, y: (r.y - p.y) / d };
    }
    return { move, actions };
  }
  // Nothing left to gather: idle near the oasis.
  const o = world.oasis;
  const d = distTo(state, o.x, o.y);
  if (d > 120) move = { x: (o.x - p.x) / d, y: (o.y - p.y) / d };
  return { move, actions };
}

/** Step the world forward with the autopilot for `seconds`, or until it ends. */
function playForward(world, seconds, brave) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const { move, actions } = autopilot(world, brave);
    const events = world.step(STEP, move, actions);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
}

/**
 * Set `world` to the named scene (start, play, night or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'night') {
    playForward(world, NIGHT_SECONDS, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    playForward(world, END_LIMIT_SECONDS, true);
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // start: a few seconds in, title over a living world. Pose the traveller in the open,
  // bottom-left of the panel, so the cover shows the character as well as the world.
  playForward(world, START_SECONDS, false);
  world.state.player.x = 210;
  world.state.player.y = 555;
  world.state.player.facing = 1;
  return { screen: SCREEN_TITLE, best: 0 };
}
