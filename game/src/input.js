// Keyboard and mouse input, reduced to the game's three verbs: jump, slide,
// and confirm (start, restart, unpause). Keys are edge-triggered: holding
// Space does not keep re-jumping, and a click on the canvas jumps too.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let pending = 0;
  let slideHeld = false;
  let jumpHeld = false;

  // Space is both jump and confirm, so the checks are independent: an
  // else-if chain would swallow the confirm and the title screen would
  // never start on Space.
  function press(event) {
    let handled = false;
    if (JUMP_KEYS.has(event.code)) {
      pending |= ACTION_JUMP;
      jumpHeld = true;
      handled = true;
    }
    if (SLIDE_KEYS.has(event.code)) {
      pending |= ACTION_SLIDE;
      slideHeld = true;
      handled = true;
    }
    if (CONFIRM_KEYS.has(event.code)) {
      pending |= ACTION_CONFIRM;
      handled = true;
    }
    if (PAUSE_KEYS.has(event.code)) {
      pending |= ACTION_PAUSE;
      handled = true;
    }
    if (MUTE_KEYS.has(event.code)) {
      pending |= ACTION_MUTE;
      handled = true;
    }
    if (handled) event.preventDefault();
  }

  function release(event) {
    if (JUMP_KEYS.has(event.code)) jumpHeld = false;
    if (SLIDE_KEYS.has(event.code)) slideHeld = false;
  }

  function pointer(event) {
    // A click or tap on the canvas is a jump; the title and end screens
    // treat it as confirm instead (main.js decides by screen).
    pending |= ACTION_JUMP | ACTION_CONFIRM;
    event.preventDefault();
  }

  window.addEventListener('keydown', press);
  window.addEventListener('keyup', release);
  canvas.addEventListener('pointerdown', pointer);

  return {
    /** The actions pressed since the last call, then cleared. */
    takeActions() {
      const actions = pending;
      pending = 0;
      return actions;
    },
    /** True while a slide key is held down. */
    get slideHeld() {
      return slideHeld;
    },
    /** True while a jump key is held down (for a higher jump). */
    get jumpHeld() {
      return jumpHeld;
    },
  };
}
