// Keyboard and mouse input: movement keys, one-shot actions, and the mouse
// position translated into playfield coordinates for gather/attack aiming.
export const ACTION_GATHER = 1;
export const ACTION_ATTACK = 2;
export const ACTION_EAT = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_CRAFT_FIRE = 32;
export const ACTION_CRAFT_TORCH = 64;
export const ACTION_CRAFT_SHELTER = 128;

const KEY_ACTIONS = {
  e: ACTION_GATHER,
  ' ': ACTION_ATTACK,
  f: ACTION_EAT,
  enter: ACTION_CONFIRM,
  p: ACTION_PAUSE,
  escape: ACTION_PAUSE,
  1: ACTION_CRAFT_FIRE,
  2: ACTION_CRAFT_TORCH,
  3: ACTION_CRAFT_SHELTER,
};

const MOVE_KEYS = {
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let mouse = { x: 0, y: 0, inside: false };
  let mouseClicked = false;

  function keyOf(event) {
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    const key = keyOf(event);
    if (MOVE_KEYS[key] || KEY_ACTIONS[key]) event.preventDefault();
    if (!event.repeat) {
      held.add(key);
      if (KEY_ACTIONS[key]) queued |= KEY_ACTIONS[key];
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(keyOf(event));
  });
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
      inside: true,
    };
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
      inside: true,
    };
    mouseClicked = true;
  });

  return {
    /** Normalised movement vector from the keys held down right now. */
    direction() {
      let x = 0;
      let y = 0;
      for (const key of held) {
        const move = MOVE_KEYS[key];
        if (move) {
          x += move[0];
          y += move[1];
        }
      }
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    /** One-shot actions pressed since the last read, plus a mouse click. */
    takeActions() {
      let actions = queued;
      queued = 0;
      // Holding E keeps gathering and holding Space keeps swinging: a single
      // keypress only feeds one fixed step, which is far shorter than a
      // gather takes, so held keys must re-assert every frame.
      if (held.has('e')) actions |= ACTION_GATHER;
      if (held.has(' ')) actions |= ACTION_ATTACK;
      if (mouseClicked) {
        mouseClicked = false;
        actions |= ACTION_GATHER | ACTION_ATTACK;
      }
      return actions;
    },
    mouse() {
      return mouse;
    },
    /** Put action bits back in the queue: the menu handler reads the same
     * press the game loop still needs (a craft key, an eat key). */
    unread(bits) {
      queued |= bits;
    },
  };
}
