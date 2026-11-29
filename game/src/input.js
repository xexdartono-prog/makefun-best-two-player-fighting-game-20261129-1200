// Keyboard and mouse input: held keys, fresh presses, and canvas clicks.
// Fighters read a plain intent object each frame, so the CPU opponent can
// produce exactly the same shape as a human player.

const held = new Set();
const pressed = new Set();
let clickPoint = null;

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickPoint = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
}

export function wasPressed(code) {
  return pressed.has(code);
}

export function takeClick() {
  const point = clickPoint;
  clickPoint = null;
  return point;
}

export function endInputFrame() {
  pressed.clear();
}

// Turn one player's key map into this frame's intent.
export function readIntent(map) {
  return {
    left: held.has(map.left),
    right: held.has(map.right),
    jump: pressed.has(map.jump),
    crouch: held.has(map.crouch),
    light: pressed.has(map.light),
    heavy: pressed.has(map.heavy),
    block: held.has(map.block),
    special: pressed.has(map.special),
  };
}

export function emptyIntent() {
  return {
    left: false,
    right: false,
    jump: false,
    crouch: false,
    light: false,
    heavy: false,
    block: false,
    special: false,
  };
}
