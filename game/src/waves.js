// Wave formations: what spawns, from where, and when. One rule set, escalating in
// readable patterns — Needles first, then Hooks, then Shutters, then authored mixes.
// Every 4th wave is an encounter: shutters guarding a dense needle column.

import { randomRange } from './random.js';

export const ENEMY_RADIUS = { needle: 16, hook: 18, shutter: 22 };
export const ENEMY_SPEED = { needle: 58, hook: 74, shutter: 42 };

// A point on the arena perimeter, just inside the walls, at a given angle from the reactor.
function perimeterPoint(angle, rng) {
  const cx = 640;
  const cy = 404;
  const jitter = randomRange(rng, -0.12, 0.12);
  const a = angle + jitter;
  // Walk out from the reactor until the arena wall, then step back inside.
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const tx = dx > 0 ? (1252 - cx) / dx : dx < 0 ? (28 - cx) / dx : Infinity;
  const ty = dy > 0 ? (688 - cy) / dy : dy < 0 ? (112 - cy) / dy : Infinity;
  const t = Math.min(tx, ty) - 8;
  return { x: cx + dx * t, y: cy + dy * t };
}

function spawnEntry(type, angle, delay, rng) {
  const p = perimeterPoint(angle, rng);
  return { type, x: p.x, y: p.y, delay };
}

// Build one wave's spawn queue. `wave` is 1-based. Returns { queue, total }.
export function createWaveFormation(wave, rng) {
  const queue = [];
  let delay = 0.4;
  const stagger = (n) => {
    delay += n;
    return delay;
  };

  const needleCount = Math.min(4 + wave, 14);
  const hookCount = wave >= 5 ? Math.min(2 + (wave - 5), 8) : 0;
  const shutterCount = wave >= 7 ? Math.min(1 + Math.floor((wave - 7) / 2), 5) : 0;
  const encounter = wave % 4 === 0;

  // Needles: small groups from different directions, so the pilot must choose
  // between guarding the reactor and lining up a long cut.
  const needleAngles = [];
  for (let i = 0; i < needleCount; i++) {
    needleAngles.push((i / needleCount) * Math.PI * 2 + randomRange(rng, -0.3, 0.3));
  }
  // Waves 3-4: needles arrive in pairs from opposite sides.
  if (wave >= 3 && wave <= 4) {
    for (let i = 0; i < needleCount; i += 2) {
      const a = randomRange(rng, 0, Math.PI * 2);
      queue.push(spawnEntry('needle', a, stagger(0.55), rng));
      queue.push(spawnEntry('needle', a + Math.PI, stagger(0.15), rng));
    }
  } else {
    for (const a of needleAngles) queue.push(spawnEntry('needle', a, stagger(0.55), rng));
  }

  // Hooks: drift in sideways, telegraphing their turn before the final approach.
  for (let i = 0; i < hookCount; i++) {
    queue.push(spawnEntry('hook', randomRange(rng, 0, Math.PI * 2), stagger(0.7), rng));
  }

  // Shutters: slow brackets whose ivory core can only be cut while open.
  for (let i = 0; i < shutterCount; i++) {
    queue.push(spawnEntry('shutter', randomRange(rng, 0, Math.PI * 2), stagger(0.9), rng));
  }

  // Encounter (every 4th wave): shutters guard a dense needle column — the
  // spectacular high-value snap the whole game is about.
  if (encounter) {
    const colX = randomRange(rng, 420, 860);
    const colTop = randomRange(rng, 150, 240);
    for (let i = 0; i < 6; i++) {
      queue.push({ type: 'needle', x: colX, y: colTop + i * 52, delay: stagger(0.35) });
    }
    queue.push({ type: 'shutter', x: colX - 90, y: colTop + 130, delay: stagger(0.3) });
    queue.push({ type: 'shutter', x: colX + 90, y: colTop + 130, delay: stagger(0.3) });
  }

  // Wave 9+: one perimeter sector is warned, then goes live — the safe outer
  // band is not safe forever.
  const warnSector = wave >= 9
    ? { start: randomRange(rng, 0, Math.PI * 2), span: Math.PI / 3, until: 14 }
    : null;

  queue.sort((a, b) => a.delay - b.delay);
  return { queue, total: queue.length, warnSector };
}

// Fresh enemy state for a spawn entry.
export function createEnemy(entry, wave) {
  const speed = ENEMY_SPEED[entry.type] + wave * 2.5;
  return {
    type: entry.type,
    x: entry.x, y: entry.y,
    radius: ENEMY_RADIUS[entry.type],
    speed,
    phase: Math.random() * Math.PI * 2,
    // Shutters open and close on a cycle; the core is cuttable only while open.
    open: entry.type === 'shutter' ? Math.random() < 0.5 : true,
    openTimer: 0.7 + Math.random() * 1.2,
    trail: [],
  };
}
