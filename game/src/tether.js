// The tether: stretch it, preview the cut, release to snap home. Scoring pays for
// risk — cuts in one snap are worth 100 + 200 + 300 ..., times the distance band
// the pilot released from (inner x1, middle x2, outer x3).

export const BAND_INNER = 170; // pilot distance from the reactor: x1
export const BAND_MIDDLE = 300; // pilot distance from the reactor: x2 (beyond: x3)
export const SNAP_MIN_LENGTH = 70; // a tether shorter than this is not a snap

// The reactor arrives as { x, y } from a point or as the ARENA constants
// ({ reactorX, reactorY }); accept both so a caller can pass either.
function reactorPoint(reactor) {
  return { x: reactor.x ?? reactor.reactorX, y: reactor.y ?? reactor.reactorY };
}

// Distance-band multiplier for a release at `distance` from the reactor.
export function tetherBandMultiplier(distance) {
  if (distance < BAND_INNER) return 1;
  if (distance < BAND_MIDDLE) return 2;
  return 3;
}

// Points for cutting `cutCount` enemies in one snap at `multiplier`.
export function snapCutScore(cutCount, multiplier) {
  let points = 0;
  for (let k = 1; k <= cutCount; k++) points += 100 * k;
  return points * multiplier;
}

// Distance from a point to the segment (x1,y1)-(x2,y2).
function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return { dist: Math.hypot(px - cx, py - cy), along: t };
}

// Which enemies the snap line from pilot to reactor would cut, in the order the
// pilot meets them. A closed shutter cannot be cut — its core is shielded.
export function predictTetherCut(pilot, reactor, enemies) {
  const r = reactorPoint(reactor);
  const cuts = [];
  for (const enemy of enemies) {
    if (enemy.type === 'shutter' && !enemy.open) continue;
    const hit = distanceToSegment(enemy.x, enemy.y, pilot.x, pilot.y, r.x, r.y);
    if (hit.dist < enemy.radius + 16) cuts.push({ enemy, along: hit.along });
  }
  cuts.sort((a, b) => a.along - b.along);
  return { cuts: cuts.map((c) => c.enemy), count: cuts.length };
}

// The live preview while the tether is stretched: how many are lined up, what the
// snap would pay, and at which multiplier. Null when nothing is lined up.
export function previewTetherSnap(pilot, reactor, enemies) {
  const r = reactorPoint(reactor);
  const dx = r.x - pilot.x;
  const dy = r.y - pilot.y;
  const distance = Math.hypot(dx, dy);
  if (distance < SNAP_MIN_LENGTH) return null;
  const { cuts, count } = predictTetherCut(pilot, reactor, enemies);
  if (count === 0) return null;
  const multiplier = tetherBandMultiplier(distance);
  return {
    count,
    points: snapCutScore(count, multiplier),
    multiplier,
    cuts,
  };
}

// Resolve a released snap: remove the cut enemies and return what happened.
export function resolveTetherSnap(pilot, reactor, enemies) {
  const r = reactorPoint(reactor);
  const dx = r.x - pilot.x;
  const dy = r.y - pilot.y;
  const distance = Math.hypot(dx, dy);
  if (distance < SNAP_MIN_LENGTH) return null;
  const { cuts, count } = predictTetherCut(pilot, reactor, enemies);
  const multiplier = tetherBandMultiplier(distance);
  const points = snapCutScore(count, multiplier);
  const cutSet = new Set(cuts);
  const survivors = enemies.filter((e) => !cutSet.has(e));
  return { cuts, count, points, multiplier, survivors, distance };
}
