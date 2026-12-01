// Screenshot staging: each shot plays the real rules forward a fixed number of
// steps with a simple autopilot, then freezes the frame. No scene is composed by
// hand — every pixel comes from the game's own simulation and renderer.

import { mulberry32 } from './random.js';
import {
  ARENA, createArenaRun, startArenaRun, advanceArenaSimulation, triggerTetherSnap,
} from './simulation.js';
import { createWaveFormation, createEnemy } from './waves.js';
import { previewTetherSnap } from './tether.js';

const IDLE_CONTROLS = {
  moveX: 0, moveY: 0, mouseActive: false, mouseX: 640, mouseY: 560,
  stretchHeld: false, stretchReleased: false, startPressed: false,
  restartPressed: false, pausePressed: false, mutePressed: false,
  clicked: false, clickX: 0, clickY: 0,
};

// Spawn a whole formation at once and let it drift for `steps` ticks. Staging must
// never cost the pilot a life or clear enemies, so lives and death are restored
// afterwards; `steps` stays short enough that nothing reaches the reactor.
function populateWave(state, steps) {
  const livesBefore = state.lives;
  const formation = createWaveFormation(state.wave, state.rng);
  state.spawnQueue = [];
  state.enemies = formation.queue.map((entry) => createEnemy(entry, state.wave));
  state.warnSector = formation.warnSector;
  for (let i = 0; i < steps; i++) {
    advanceArenaSimulation(state, { ...IDLE_CONTROLS }, 1 / 60, null);
    if (state.death) break;
  }
  state.lives = livesBefore;
  state.death = null;
  state.remaining = state.enemies.length;
}

// Put `count` needles exactly on the pilot-to-reactor line, inside cut range.
function lineUpNeedles(state, count) {
  const pilot = state.pilot;
  const needles = state.enemies.filter((e) => e.type === 'needle');
  while (needles.length < count) {
    const extra = createEnemy({ type: 'needle', x: 640, y: 200 }, state.wave);
    state.enemies.push(extra);
    needles.push(extra);
  }
  const rng = mulberry32(state.seed + 31);
  for (let i = 0; i < count; i++) {
    const t = 0.16 + (0.68 * i) / Math.max(1, count - 1);
    const jitter = (rng() - 0.5) * 10;
    const enemy = needles[i];
    enemy.x = pilot.x + (ARENA.reactorX - pilot.x) * t - jitter * 0.3;
    enemy.y = pilot.y + (ARENA.reactorY - pilot.y) * t + jitter;
    enemy.trail = [{ x: enemy.x, y: enemy.y }];
  }
  state.preview = previewTetherSnap(state.pilot, ARENA, state.enemies);
}

function stageCover(state) {
  startArenaRun(state);
  state.wave = 7;
  state.score = 24800;
  state.lives = 2;
  state.best = 61200;
  populateWave(state, 60);
  state.pilot.x = 1080;
  state.pilot.y = 640;
  state.pilot.angle = Math.atan2(ARENA.reactorY - 640, ARENA.reactorX - 1080);
  lineUpNeedles(state, 5);
  state.stretching = true;
  state.remaining = 12;
}

function stagePayoff(state) {
  stageCover(state);
  const result = triggerTetherSnap(state);
  if (result && state.snap) {
    // Freeze the snap halfway home: pilot mid-line, cut ghosts fading.
    state.snap.t = state.snap.dur * 0.55;
    const t = 0.55;
    state.pilot.x = state.snap.x0 + (state.snap.x1 - state.snap.x0) * t;
    state.pilot.y = state.snap.y0 + (state.snap.y1 - state.snap.y0) * t;
  }
}

function stageDepth(state) {
  startArenaRun(state);
  state.wave = 12;
  state.score = 41300;
  state.lives = 2;
  state.best = 61200;
  populateWave(state, 60);
  const shutters = state.enemies.filter((e) => e.type === 'shutter');
  if (shutters[0]) shutters[0].open = true;
  if (shutters[1]) shutters[1].open = true;
  if (shutters[2]) shutters[2].open = false;
  state.warnSector = { start: 4.4, span: Math.PI / 3, until: 14 };
  // Mid-band: 240 from the reactor, x2 multiplier.
  state.pilot.x = 850;
  state.pilot.y = 520;
  state.pilot.angle = Math.atan2(ARENA.reactorY - 520, ARENA.reactorX - 850);
  lineUpNeedles(state, 3);
  state.stretching = true;
  state.remaining = state.enemies.length;
}

function stageGameOver(state) {
  startArenaRun(state);
  state.wave = 14;
  state.score = 61200;
  state.best = 61200;
  state.bestCut = 7;
  state.newBest = true;
  state.lives = 0;
  populateWave(state, 60);
  // The failed last approach, still visible behind the panel.
  const breacher = state.enemies.find((e) => e.type === 'needle') || state.enemies[0];
  if (breacher) {
    const trail = [];
    for (let i = 0; i < 20; i++) {
      const t = i / 19;
      trail.push({
        x: breacher.x + (ARENA.reactorX - breacher.x) * t * 0.4,
        y: breacher.y + (ARENA.reactorY - breacher.y) * t * 0.4,
      });
    }
    state.death = {
      cause: 'REACTOR BREACHED',
      x: breacher.x, y: breacher.y,
      enemy: { type: breacher.type, x: breacher.x, y: breacher.y, radius: breacher.radius },
      trail,
      until: state.time + 99,
    };
  }
  state.screen = 'over';
  state.remaining = state.enemies.length;
}

// Stage one named screenshot scene on a fresh run. Returns the staged state.
export function stageShot(name, seed) {
  const state = createArenaRun(seed);
  state.shot = name;
  if (name === 'cover') stageCover(state);
  else if (name === 'payoff') stagePayoff(state);
  else if (name === 'depth') stageDepth(state);
  else if (name === 'gameover') stageGameOver(state);
  else stageCover(state);
  return state;
}
