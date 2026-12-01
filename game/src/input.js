// Keyboard + mouse controls for the pilot. One frame's worth of intent is read with
// readPilotControls(); edge flags (pressed this frame) are consumed on read.

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createPilotInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 640, mouseY: 560, mouseDown: false,
    stretchReleased: false, // edge: Space or mouse released this frame
    startPressed: false, // edge: Space / Enter / click on title or game-over
    restartPressed: false, // edge: R
    pausePressed: false, // edge: P or Escape
    mutePressed: false, // edge: M
    clicked: false, // edge: a mouse click (anywhere on the canvas)
    clickX: 0, clickY: 0,
    stretchWasHeld: false,
  };

  const canvasPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pausePressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = true;
    input.clickX = p.x;
    input.clickY = p.y;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

// Read one frame of pilot intent. Edge flags reset after this read.
export function readPilotControls(input) {
  let moveX = 0;
  let moveY = 0;
  for (const code of input.keys) {
    const dir = MOVE_KEYS[code];
    if (dir) {
      moveX += dir[0];
      moveY += dir[1];
    }
  }
  const len = Math.hypot(moveX, moveY);
  if (len > 0) {
    moveX /= len;
    moveY /= len;
  }
  const stretchHeld = input.keys.has('Space') || input.mouseDown;
  const stretchReleased = input.stretchWasHeld && !stretchHeld;
  input.stretchWasHeld = stretchHeld;
  const out = {
    moveX, moveY,
    mouseActive: input.mouseDown,
    mouseX: input.mouseX, mouseY: input.mouseY,
    stretchHeld, stretchReleased,
    startPressed: input.startPressed,
    restartPressed: input.restartPressed,
    pausePressed: input.pausePressed,
    mutePressed: input.mutePressed,
    clicked: input.clicked,
    clickX: input.clickX, clickY: input.clickY,
  };
  input.startPressed = false;
  input.restartPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.clicked = false;
  return out;
}
