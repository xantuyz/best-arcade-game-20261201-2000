// Boot and the 60 Hz fixed-step loop. `?shot=<name>&seed=N` stages one screenshot
// scene and freezes it; otherwise the game runs live from the title screen.

import { createArenaRun, advanceArenaSimulation } from './simulation.js';
import { createPilotInput, readPilotControls } from './input.js';
import { drawSnaplineArena } from './renderer.js';
import { createSnapAudio } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') ?? '7', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 7 };
}

// Click zones for the bottom-right toggles (sound, then motion), in logical pixels.
function handleToggleClick(state, audio, controls) {
  if (!controls.clicked) return;
  if (controls.clickY > 680 && controls.clickY < 712) {
    if (controls.clickX > 1060 && controls.clickX <= 1160) {
      state.muted = !state.muted;
      audio.muted = state.muted;
    } else if (controls.clickX > 1160 && controls.clickX <= 1260) {
      state.reducedMotion = !state.reducedMotion;
    }
  }
}

export function startSnapline() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const { shot, seed } = readShotParams();
  const audio = createSnapAudio();
  const input = createPilotInput(canvas);

  let state;
  if (shot) {
    state = stageShot(shot, seed);
  } else {
    state = createArenaRun(seed);
  }

  // Read-only live state for automated play-testing (score, lives, wave, screen).
  window.__snaplineState = () => ({
    screen: state.screen,
    score: state.score,
    best: state.best,
    lives: state.lives,
    wave: state.wave,
    remaining: state.remaining,
    enemies: state.enemies.length,
    bestCut: state.bestCut,
    death: state.death ? state.death.cause : null,
    stretching: state.stretching,
    preview: state.preview,
    pilot: { x: Math.round(state.pilot.x), y: Math.round(state.pilot.y) },
  });

  let last = performance.now();
  let accumulator = 0;
  let paints = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;

    if (state.shot) {
      // Staged scene: render only, twice, then signal readiness.
      drawSnaplineArena(ctx, state);
      paints += 1;
      if (paints >= 2) window.__shotReady = true;
      return;
    }

    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      const controls = readPilotControls(input);
      handleToggleClick(state, audio, controls);
      advanceArenaSimulation(state, controls, STEP, audio);
      accumulator -= STEP;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
    drawSnaplineArena(ctx, state);
  }

  // First gesture unlocks sound; the game itself needs no gesture to start.
  window.addEventListener('pointerdown', () => {
    if (audio.ctx === null) audio.playSnapImpact('start', 0);
  }, { once: true });

  requestAnimationFrame(frame);
}

startSnapline();
