// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, paused, game over and win.
//
// ?seed=N fixes the desert's layout. ?shot=start|play|night|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUILD, EVENT_GATHER, EVENT_HIT, EVENT_OVER, EVENT_STORM, EVENT_WIN } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(scene.screen, world, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toField(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastDay = 1;

  function announce(text) {
    status.textContent = text;
  }

  function handleClick(click) {
    if (screen !== SCREEN_PLAY) return;
    // Clicking a resource walks to it and gathers; clicking sand walks there.
    const found = world.nearestResource(null);
    if (found !== null && Math.hypot(click.x - found.resource.x, click.y - found.resource.y) < 40) {
      input.setTarget({ x: found.resource.x, y: found.resource.y });
    } else {
      input.setTarget({ x: click.x, y: click.y });
    }
  }

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;
    const actions = input.read();
    if (actions.click) handleClick(actions.click);

    if (screen === SCREEN_PLAY) {
      if (actions.pause) {
        screen = SCREEN_PAUSED;
        announce('Game dijeda.');
      } else {
        while (accumulator >= STEP) {
          accumulator -= STEP;
          const move = input.moveVector();
          const events = world.step(STEP, move, actions);
          actions.gather = false;
          actions.build = null;
          actions.eat = null;
          actions.drink = false;
          if (events & EVENT_GATHER) audio.pickup();
          if (events & EVENT_BUILD) audio.build();
          if (events & EVENT_HIT) audio.hit();
          if (events & EVENT_STORM) audio.storm();
          if (world.state.day !== lastDay) {
            lastDay = world.state.day;
            audio.dawn();
          }
          if (events & EVENT_OVER) {
            screen = SCREEN_OVER;
            if (world.state.score > best) { best = world.state.score; saveBest(best); }
            announce(`Game over. ${world.state.cause}. Skor ${world.state.score}.`);
            break;
          }
          if (events & EVENT_WIN) {
            screen = SCREEN_WIN;
            audio.win();
            if (world.state.score > best) { best = world.state.score; saveBest(best); }
            announce(`Kamu bertahan! Skor ${world.state.score}.`);
            break;
          }
        }
      }
    } else if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) {
      if (actions.confirm) {
        audio.unlock();
        world.reset();
        lastDay = 1;
        screen = SCREEN_PLAY;
        announce('Bertahanlah di gurun!');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions.pause || actions.confirm) {
        screen = SCREEN_PLAY;
        announce('Lanjut bermain.');
      }
    }

    renderer.draw(screen, world, best);
    requestAnimationFrame(frame);
  }

  announce('Oasis Gurun. Tekan Enter untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
