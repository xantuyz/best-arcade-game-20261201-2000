// The arena simulation: pilot movement, enemy drift, tether snaps, collisions,
// lives, waves and scoring. Pure state in, state out — the renderer only draws it.

import { mulberry32 } from './random.js';
import { createWaveFormation, createEnemy } from './waves.js';
import { previewTetherSnap, resolveTetherSnap } from './tether.js';

export const ARENA = {
  width: 1280, height: 720, hudHeight: 88,
  minX: 28, maxX: 1252, minY: 112, maxY: 688,
  reactorX: 640, reactorY: 404, reactorRadius: 34,
};

export const PILOT_SPEED = 340;
export const PILOT_RADIUS = 14;
const SNAP_DURATION = 0.22;
const DEATH_PAUSE = 1.7;
const RESPAWN_INVULNERABLE = 1.5;
const WAVE_CLEAR_BONUS = 500;

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem('snapline.best');
    const n = raw === null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(best) {
  try {
    window.localStorage.setItem('snapline.best', String(best));
  } catch {
    // Storage may be unavailable (private window); the game plays on regardless.
  }
}

// A fresh run. `seed` drives waves and spawn jitter; the title screen shows first.
export function createArenaRun(seed) {
  return {
    seed,
    rng: mulberry32(seed),
    screen: 'title', // title | play | paused | over
    time: 0,
    pilot: { x: 640, y: 580, vx: 0, vy: 0, angle: -Math.PI / 2 },
    stretching: false,
    snap: null, // { x0, y0, x1, y1, t, dur, cuts }
    invulnerableUntil: 0,
    enemies: [],
    spawnQueue: [],
    spawnTimer: 0,
    wave: 1,
    remaining: 0,
    waveClearTimer: 0,
    waveBonusText: null,
    warnSector: null,
    lives: 3,
    score: 0,
    best: loadBestScore(),
    bestCut: 0,
    newBest: false,
    death: null, // { cause, x, y, enemy, trail, until }
    preview: null,
    particles: [],
    floats: [],
    shake: 0,
    flash: 0,
    muted: false,
    reducedMotion: false,
    stats: { snaps: 0, cuts: 0 },
    shot: null,
  };
}

export function beginArenaWave(state) {
  const formation = createWaveFormation(state.wave, state.rng);
  state.spawnQueue = formation.queue;
  state.spawnTimer = 0;
  state.remaining = formation.total;
  state.warnSector = formation.warnSector;
}

export function startArenaRun(state) {
  state.screen = 'play';
  state.score = 0;
  state.lives = 3;
  state.wave = 1;
  state.bestCut = 0;
  state.newBest = false;
  state.enemies = [];
  state.particles = [];
  state.floats = [];
  state.death = null;
  state.snap = null;
  state.stretching = false;
  state.pilot.x = 640;
  state.pilot.y = 580;
  state.pilot.vx = 0;
  state.pilot.vy = 0;
  state.invulnerableUntil = state.time + RESPAWN_INVULNERABLE;
  beginArenaWave(state);
}

function addFloat(state, x, y, text, color, big) {
  state.floats.push({ x, y, text, color, life: 1.4, big: Boolean(big) });
}

function burstParticles(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const speed = 60 + state.rng() * 220;
    state.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.5 + state.rng() * 0.5, color, size: 2 + state.rng() * 3,
    });
  }
}

function triggerDeath(state, cause, enemy, trail) {
  state.lives -= 1;
  state.death = {
    cause, // 'PILOT HIT' | 'REACTOR BREACHED'
    x: enemy ? enemy.x : ARENA.reactorX,
    y: enemy ? enemy.y : ARENA.reactorY,
    enemy: enemy ? { type: enemy.type, x: enemy.x, y: enemy.y, radius: enemy.radius } : null,
    trail: trail ? trail.slice() : [],
    until: state.time + DEATH_PAUSE,
  };
  state.stretching = false;
  state.snap = null;
  burstParticles(state, state.pilot.x, state.pilot.y, '#FF5268', 26);
  if (!state.reducedMotion) state.shake = 10;
  if (enemy) {
    const i = state.enemies.indexOf(enemy);
    if (i >= 0) state.enemies.splice(i, 1);
  }
}

// Release the tether: the pilot snaps home along the line, cutting everything on it.
export function triggerTetherSnap(state) {
  const result = resolveTetherSnap(state.pilot, ARENA, state.enemies);
  if (!result) {
    state.stretching = false;
    return null;
  }
  state.enemies = result.survivors;
  state.snap = {
    x0: state.pilot.x, y0: state.pilot.y,
    x1: ARENA.reactorX, y1: ARENA.reactorY,
    t: 0, dur: SNAP_DURATION, cuts: result.cuts,
  };
  state.stats.snaps += 1;
  state.stats.cuts += result.count;
  if (result.count > 0) {
    state.score += result.points;
    if (result.count > state.bestCut) state.bestCut = result.count;
    const midX = (state.pilot.x + ARENA.reactorX) / 2;
    const midY = (state.pilot.y + ARENA.reactorY) / 2;
    addFloat(state, midX, midY - 30, `${result.count} CUT · +${result.points.toLocaleString('en-US')}`, '#FFD34E', true);
    for (const enemy of result.cuts) burstParticles(state, enemy.x, enemy.y, '#FFD34E', 10);
    if (!state.reducedMotion) state.shake = Math.min(4 + result.count * 2, 12);
    state.flash = 0.25;
  }
  state.stretching = false;
  state.preview = null;
  return result;
}

function movePilot(state, controls, dt) {
  const pilot = state.pilot;
  let tx = 0;
  let ty = 0;
  if (controls.moveX !== 0 || controls.moveY !== 0) {
    tx = controls.moveX * PILOT_SPEED;
    ty = controls.moveY * PILOT_SPEED;
  } else if (controls.mouseActive) {
    const dx = controls.mouseX - pilot.x;
    const dy = controls.mouseY - pilot.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      tx = (dx / d) * PILOT_SPEED;
      ty = (dy / d) * PILOT_SPEED;
    }
  }
  // Snappy but not teleporting: velocity chases its target in one frame's step.
  const k = Math.min(1, dt * 14);
  pilot.vx += (tx - pilot.vx) * k;
  pilot.vy += (ty - pilot.vy) * k;
  pilot.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, pilot.x + pilot.vx * dt));
  pilot.y = Math.max(ARENA.minY, Math.min(ARENA.maxY, pilot.y + pilot.vy * dt));
  if (Math.hypot(pilot.vx, pilot.vy) > 20) {
    pilot.angle = Math.atan2(pilot.vy, pilot.vx);
  }
}

function moveEnemy(state, enemy, dt) {
  const dx = ARENA.reactorX - enemy.x;
  const dy = ARENA.reactorY - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  if (enemy.type === 'hook') {
    // Drift sideways on a sine before the final approach — the turn is
    // telegraphed by a dotted curve the renderer draws.
    const sway = Math.sin(state.time * 1.6 + enemy.phase) * 90;
    enemy.x += (ux * enemy.speed - uy * sway) * dt;
    enemy.y += (uy * enemy.speed + ux * sway) * dt;
  } else {
    enemy.x += ux * enemy.speed * dt;
    enemy.y += uy * enemy.speed * dt;
  }
  if (enemy.type === 'shutter') {
    enemy.openTimer -= dt;
    if (enemy.openTimer <= 0) {
      enemy.open = !enemy.open;
      enemy.openTimer = enemy.open ? 1.5 : 1.3;
    }
  }
  enemy.trail.push({ x: enemy.x, y: enemy.y });
  if (enemy.trail.length > 26) enemy.trail.shift();
}

function checkCollisions(state, audio) {
  const pilot = state.pilot;
  const invulnerable = state.time < state.invulnerableUntil || state.snap !== null;
  if (!invulnerable) {
    for (const enemy of state.enemies) {
      const d = Math.hypot(enemy.x - pilot.x, enemy.y - pilot.y);
      if (d < enemy.radius + PILOT_RADIUS - 2) {
        triggerDeath(state, 'PILOT HIT', enemy, enemy.trail);
        if (audio) audio.playSnapImpact('hit', 0);
        return;
      }
    }
  }
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - ARENA.reactorX, enemy.y - ARENA.reactorY);
    if (d < ARENA.reactorRadius + enemy.radius * 0.6) {
      triggerDeath(state, 'REACTOR BREACHED', enemy, enemy.trail);
      if (audio) audio.playSnapImpact('breach', 0);
      return;
    }
  }
}

function updateParticlesAndFloats(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  state.shake = Math.max(0, state.shake - dt * 30);
  state.flash = Math.max(0, state.flash - dt * 1.4);
}

// One fixed 1/60s step. `controls` comes from readPilotControls(); `audio` is the
// sound object from audio.js (may be null in shot mode).
export function advanceArenaSimulation(state, controls, dt, audio) {
  state.time += dt;

  // Title: any start input begins the first wave.
  if (state.screen === 'title') {
    if (controls.startPressed || controls.clicked) {
      startArenaRun(state);
      if (audio) audio.playSnapImpact('start', 0);
    }
    updateParticlesAndFloats(state, dt);
    return;
  }

  // Game over: R / Space / click restarts instantly, no menu in between.
  if (state.screen === 'over') {
    if (controls.restartPressed || controls.startPressed || controls.clicked) {
      startArenaRun(state);
      if (audio) audio.playSnapImpact('start', 0);
    }
    updateParticlesAndFloats(state, dt);
    return;
  }

  if (controls.pausePressed) {
    state.screen = state.screen === 'paused' ? 'play' : 'paused';
  }
  if (state.screen === 'paused') {
    updateParticlesAndFloats(state, dt);
    return;
  }
  if (controls.mutePressed) state.muted = !state.muted;

  // Death pause: the arena freezes so the cause stays readable.
  if (state.death) {
    updateParticlesAndFloats(state, dt);
    if (state.time >= state.death.until) {
      state.death = null;
      if (state.lives <= 0) {
        state.screen = 'over';
        if (state.score > state.best) {
          state.best = state.score;
          state.newBest = true;
          saveBestScore(state.best);
        }
      } else {
        state.pilot.x = ARENA.reactorX;
        state.pilot.y = ARENA.reactorY + 120;
        state.pilot.vx = 0;
        state.pilot.vy = 0;
        state.invulnerableUntil = state.time + RESPAWN_INVULNERABLE;
      }
    }
    return;
  }

  // Snap in flight: the pilot rides the line home, invulnerable.
  if (state.snap) {
    const snap = state.snap;
    snap.t += dt;
    const t = Math.min(1, snap.t / snap.dur);
    state.pilot.x = snap.x0 + (snap.x1 - snap.x0) * t;
    state.pilot.y = snap.y0 + (snap.y1 - snap.y0) * t;
    if (t >= 1) {
      state.snap = null;
      state.pilot.x = ARENA.reactorX;
      state.pilot.y = ARENA.reactorY + 46;
      state.invulnerableUntil = state.time + 0.8;
    }
    updateParticlesAndFloats(state, dt);
    return;
  }

  movePilot(state, controls, dt);

  // Stretch while held; release snaps home.
  if (controls.stretchHeld) {
    state.stretching = true;
    state.preview = previewTetherSnap(state.pilot, ARENA, state.enemies);
  } else if (state.stretching) {
    const result = triggerTetherSnap(state);
    if (audio && result) audio.playSnapImpact(result.count > 0 ? 'cut' : 'snap', result.count);
  }

  // Spawn the wave on its schedule.
  if (state.spawnQueue.length > 0) {
    state.spawnTimer += dt;
    while (state.spawnQueue.length > 0 && state.spawnQueue[0].delay <= state.spawnTimer) {
      const entry = state.spawnQueue.shift();
      state.enemies.push(createEnemy(entry, state.wave));
    }
  }

  for (const enemy of state.enemies) moveEnemy(state, enemy, dt);
  checkCollisions(state, audio);

  // Wave cleared: bonus, then the next formation.
  state.remaining = state.enemies.length + state.spawnQueue.length;
  if (!state.death && state.remaining === 0 && state.spawnQueue.length === 0) {
    if (state.waveClearTimer <= 0) {
      state.waveClearTimer = 1.4;
      const bonus = WAVE_CLEAR_BONUS + state.wave * 100;
      state.score += bonus;
      state.waveBonusText = `WAVE ${String(state.wave).padStart(2, '0')} CLEAR · +${bonus.toLocaleString('en-US')}`;
      if (audio) audio.playSnapImpact('wave', 0);
    }
  }
  if (state.waveClearTimer > 0) {
    state.waveClearTimer -= dt;
    if (state.waveClearTimer <= 0) {
      state.wave += 1;
      state.waveBonusText = null;
      beginArenaWave(state);
    }
  }

  updateParticlesAndFloats(state, dt);
}
