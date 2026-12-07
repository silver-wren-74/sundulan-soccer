// Sundulan — 5v5 street soccer. One file, one job: keyboard and mouse.
// The game reads this, never the DOM events directly, so a screenshot scene
// can drive the same state without a hand on the keys.

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    pass: false, // edge-triggered by main.js
    shoot: false, // edge-triggered by main.js
    switchPlayer: false,
    pause: false,
    confirm: false,
    restart: false,
    mouseX: 640,
    mouseY: 360,
    mouseClicked: false, // edge-triggered by main.js
    mouseDown: false,
    anyKey: false,
  };
  const keys = new Set();
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    input.anyKey = true;
    sync();
    if (e.key === ' ' || e.key.toLowerCase() === 'j') input.pass = true;
    if (e.key.toLowerCase() === 'x' || e.key.toLowerCase() === 'k') input.shoot = true;
    if (e.key.toLowerCase() === 'q' || e.key === 'Tab') {
      input.switchPlayer = true;
      e.preventDefault();
    }
    if (e.key.toLowerCase() === 'p' || e.key === 'Escape') input.pause = true;
    if (e.key === 'Enter') input.confirm = true;
    if (e.key.toLowerCase() === 'r') input.restart = true;
  };
  const up = (e) => {
    keys.delete(e.key.toLowerCase());
    sync();
  };
  function sync() {
    input.up = keys.has('w') || keys.has('arrowup');
    input.down = keys.has('s') || keys.has('arrowdown');
    input.left = keys.has('a') || keys.has('arrowleft');
    input.right = keys.has('d') || keys.has('arrowright');
    input.sprint = keys.has('shift');
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = 1280 / r.width;
    const sy = 720 / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.mouseClicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}

// Edge flags are consumed once per frame by the game loop.
export function consumeEdges(input) {
  const edges = {
    pass: input.pass,
    shoot: input.shoot,
    switchPlayer: input.switchPlayer,
    pause: input.pause,
    confirm: input.confirm,
    restart: input.restart,
    mouseClicked: input.mouseClicked,
  };
  input.pass = false;
  input.shoot = false;
  input.switchPlayer = false;
  input.pause = false;
  input.confirm = false;
  input.restart = false;
  input.mouseClicked = false;
  input.anyKey = false;
  return edges;
}
