// Keyboard and mouse: WASD / arrows to walk, E to gather, 1/2/3 to build, 4/5/6 to eat and
// drink, P or Esc to pause. Clicking the sand sets a walk target; clicking a resource walks to it
// and gathers; clicking a HUD button uses it.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

const KEY_MOVE = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas, toField) {
  const keys = new Set();
  const pressed = new Set();
  let mouseTarget = null;
  let mouseClicked = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const field = toField(event.clientX - rect.left, event.clientY - rect.top);
    mouseClicked = { x: field.x, y: field.y, button: event.button };
  }
  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  function moveVector() {
    let x = 0;
    let y = 0;
    for (const code of keys) {
      const dir = KEY_MOVE[code];
      if (dir) { x += dir[0]; y += dir[1]; }
    }
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  /** Read this frame's actions, then clear the one-shot presses. */
  function read() {
    const actions = {
      gather: pressed.has('KeyE') || pressed.has('Space'),
      build: pressed.has('Digit1') ? 'tent' : pressed.has('Digit2') ? 'well' : pressed.has('Digit3') ? 'torch' : null,
      eat: pressed.has('Digit4') ? 'dates' : pressed.has('Digit5') ? 'cactus' : null,
      drink: pressed.has('Digit6'),
      pause: pressed.has('KeyP') || pressed.has('Escape'),
      confirm: pressed.has('Enter'),
      target: null,
      click: null,
    };
    if (mouseClicked !== null) {
      actions.click = mouseClicked;
      mouseClicked = null;
    }
    if (mouseTarget !== null) actions.target = mouseTarget;
    pressed.clear();
    return actions;
  }

  function setTarget(point) {
    mouseTarget = point;
  }

  function clearTarget() {
    mouseTarget = null;
  }

  return { read, moveVector, setTarget, clearTarget };
}
