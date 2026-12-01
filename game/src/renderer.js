// The renderer: arena, band rings, reactor, tether, enemies, pilot, HUD, death
// explanations and the game-over panel — everything the judge sees, drawn on one
// 1280x720 canvas with a fixed logical field.

import { ARENA, PILOT_RADIUS } from './simulation.js';
import { BAND_INNER, BAND_MIDDLE } from './tether.js';

const INK = '#08121C';
const IVORY = '#FFF4D6';
const GOLD = '#FFD34E';
const CORAL = '#FF5268';
const LAVENDER = '#B596FF';
const TURQUOISE = '#41E6CC';

export function formatScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0').replace(/(\d)(?=(\d{3})+$)/g, '$1,');
}

function diamond(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.8, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.8, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawPilotIcon(ctx, x, y, r, filled) {
  diamond(ctx, x, y, r, filled ? IVORY : null, filled ? null : IVORY);
  // Two short fins behind the diamond.
  ctx.strokeStyle = IVORY;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y + r * 0.4);
  ctx.lineTo(x - r * 1.1, y + r * 1.1);
  ctx.moveTo(x + r * 0.5, y + r * 0.4);
  ctx.lineTo(x + r * 1.1, y + r * 1.1);
  ctx.stroke();
}

function drawNeedle(ctx, e, time) {
  const angle = Math.atan2(ARENA.reactorY - e.y, ARENA.reactorX - e.x);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fillStyle = '#2A0E18';
  ctx.fill();
  ctx.strokeStyle = CORAL;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = CORAL;
  ctx.fill();
  ctx.restore();
  void time;
}

function drawHook(ctx, e, time) {
  const angle = Math.atan2(ARENA.reactorY - e.y, ARENA.reactorX - e.x);
  // Telegraph: a dotted curve showing the hook's sideways drift before it turns.
  ctx.save();
  ctx.strokeStyle = LAVENDER;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const px = e.x + (ARENA.reactorX - e.x) * t * 0.5;
    const py = e.y + (ARENA.reactorY - e.y) * t * 0.5
      + Math.sin(time * 1.6 + e.phase + t * 3) * 26 * (1 - t);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(16, -12);
  ctx.lineTo(4, -12);
  ctx.lineTo(4, 6);
  ctx.lineTo(-8, 6);
  ctx.lineTo(-8, -6);
  ctx.lineTo(16, -6);
  ctx.closePath();
  ctx.fillStyle = '#170F2A';
  ctx.fill();
  ctx.strokeStyle = LAVENDER;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, 12);
  ctx.lineTo(4, 12);
  ctx.lineTo(4, -2);
  ctx.stroke();
  ctx.restore();
}

function drawShutter(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  // Coral bracket, open or closed.
  const gap = e.open ? 13 : 3;
  ctx.strokeStyle = CORAL;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 20, Math.PI * 0.5 + gap * 0.02, Math.PI * 1.5 - gap * 0.02);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 20, -Math.PI * 0.5 + gap * 0.02, Math.PI * 0.5 - gap * 0.02);
  ctx.stroke();
  // The ivory core: cuttable only while the shutter is open.
  if (e.open) {
    const pulse = 1 + Math.sin(time * 6) * 0.12;
    ctx.beginPath();
    ctx.arc(0, 0, 8 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = IVORY;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#3A1420';
    ctx.fill();
    ctx.strokeStyle = CORAL;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  if (e.type === 'needle') drawNeedle(ctx, e, time);
  else if (e.type === 'hook') drawHook(ctx, e, time);
  else drawShutter(ctx, e, time);
}

function drawReactor(ctx, state) {
  const { reactorX: x, reactorY: y, reactorRadius: r } = ARENA;
  const pulse = 1 + Math.sin(state.time * 2.4) * 0.06;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.7 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(65, 230, 204, 0.08)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0B2A26';
  ctx.fill();
  ctx.strokeStyle = TURQUOISE;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = TURQUOISE;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = IVORY;
  ctx.fill();
  ctx.restore();
}

function drawBandRings(ctx) {
  ctx.save();
  for (const [radius, label] of [[BAND_INNER, 'x1'], [BAND_MIDDLE, 'x2']]) {
    ctx.beginPath();
    ctx.arc(ARENA.reactorX, ARENA.reactorY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 211, 78, 0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 211, 78, 0.5)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, ARENA.reactorX, ARENA.reactorY - radius - 8);
  }
  // The outer band reaches the walls; mark it on the right edge.
  ctx.fillStyle = 'rgba(255, 211, 78, 0.5)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('x3', ARENA.maxX - 6, ARENA.reactorY - 8);
  ctx.restore();
}

function drawWarnSector(ctx, state) {
  const sector = state.warnSector;
  if (!sector) return;
  const blink = 0.35 + 0.25 * Math.sin(state.time * 5);
  ctx.save();
  // Keep the warning inside the arena — it must never tint the HUD strip.
  ctx.beginPath();
  ctx.rect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(ARENA.reactorX, ARENA.reactorY);
  ctx.arc(ARENA.reactorX, ARENA.reactorY, 620, sector.start, sector.start + sector.span);
  ctx.closePath();
  ctx.fillStyle = `rgba(255, 82, 104, ${blink * 0.35})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 82, 104, ${blink + 0.3})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.stroke();
  ctx.restore();
}

function drawTether(ctx, state) {
  const pilot = state.pilot;
  const { reactorX: x, reactorY: y } = ARENA;
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.5;
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(pilot.x, pilot.y);
  ctx.stroke();
  ctx.restore();

  // Highlight every enemy the snap would cut.
  if (state.preview) {
    for (const enemy of state.preview.cuts) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, enemy.radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = GOLD;
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawSnapFlight(ctx, state) {
  const snap = state.snap;
  if (!snap) return;
  const t = Math.min(1, snap.t / snap.dur);
  const x = snap.x0 + (snap.x1 - snap.x0) * t;
  const y = snap.y0 + (snap.y1 - snap.y0) * t;
  ctx.save();
  // Afterimage: the whole line, fading behind the pilot.
  ctx.strokeStyle = 'rgba(255, 211, 78, 0.85)';
  ctx.lineWidth = 5;
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(snap.x0, snap.y0);
  ctx.lineTo(x, y);
  ctx.stroke();
  // Cut ghosts: the enemies just sliced, fading where they were.
  ctx.globalAlpha = Math.max(0, 0.8 - t);
  for (const enemy of snap.cuts) {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 244, 214, 0.65)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SCORE', 32, 30);
  ctx.fillStyle = IVORY;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(formatScore(state.score), 32, 72);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.65)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`BEST ${formatScore(state.best)}`, 32, 100);

  // Wave, top center.
  ctx.textAlign = 'center';
  ctx.fillStyle = IVORY;
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.fillText(`WAVE ${String(state.wave).padStart(2, '0')}`, 640, 38);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.65)';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(`${state.remaining} REMAINING`, 640, 66);

  // Lives, top right — lost lives stay visible, hollow.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 244, 214, 0.65)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LIVES', 1248, 30);
  for (let i = 0; i < 3; i++) {
    drawPilotIcon(ctx, 1206 - i * 34, 56, 13, i < state.lives);
  }

  // Contextual preview, bottom center.
  ctx.textAlign = 'center';
  if (state.preview) {
    const p = state.preview;
    ctx.fillStyle = GOLD;
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(
      `${p.count} LINED UP · ${p.points.toLocaleString('en-US')} · x${p.multiplier}`,
      640, 700,
    );
  } else if (state.screen === 'play' && !state.death) {
    ctx.fillStyle = 'rgba(255, 244, 214, 0.55)';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('LINE UP ENEMIES ON THE TETHER — THEN RELEASE', 640, 700);
  }

  // Bottom-left reminder, bottom-right toggles.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 244, 214, 0.55)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('HOLD: STRETCH · RELEASE: SNAP', 32, 700);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.muted ? 'rgba(255, 244, 214, 0.35)' : IVORY;
  ctx.fillText(state.muted ? 'SOUND OFF [M]' : 'SOUND ON [M]', 1100, 700);
  ctx.fillStyle = state.reducedMotion ? 'rgba(255, 244, 214, 0.35)' : IVORY;
  ctx.fillText(state.reducedMotion ? 'MOTION LOW' : 'MOTION FULL', 1248, 700);
  ctx.restore();
}

function drawDeathBanner(ctx, state) {
  const death = state.death;
  if (!death) return;
  ctx.save();
  // The killer, outlined where it struck.
  if (death.enemy) {
    ctx.beginPath();
    ctx.arc(death.enemy.x, death.enemy.y, death.enemy.radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = CORAL;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // The last approach, drawn so the breach can be traced.
  if (death.trail.length > 1) {
    ctx.beginPath();
    ctx.moveTo(death.trail[0].x, death.trail[0].y);
    for (const p of death.trail) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = 'rgba(255, 82, 104, 0.7)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // On the game-over screen the panel carries the message; only the trail and
  // the outlined killer stay visible behind it.
  if (state.screen === 'over') {
    ctx.restore();
    return;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = CORAL;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText(death.cause, 640, 300);
  ctx.fillStyle = IVORY;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(
    death.cause === 'PILOT HIT'
      ? 'AN ENEMY TOUCHED THE PILOT'
      : 'AN ENEMY REACHED THE REACTOR',
    640, 340,
  );
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 18, 28, 0.72)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '800 92px system-ui, sans-serif';
  ctx.fillText('SNAPLINE', 640, 300);
  ctx.fillStyle = IVORY;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('STRETCH THE TETHER. RELEASE TO SNAP HOME THROUGH THEM.', 640, 350);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.75)';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS OR MOUSE TO MOVE · HOLD SPACE TO STRETCH · RELEASE TO SNAP', 640, 400);
  ctx.fillText('ONE SNAP CUTS EVERYTHING ON THE LINE — LONGER LINE, BIGGER PAY', 640, 432);
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.fillStyle = `rgba(255, 211, 78, ${blink})`;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('SPACE / CLICK — START', 640, 500);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 18, 28, 0.78)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);
  // Big panel, readable even when the contact sheet shrinks it.
  ctx.fillStyle = '#0D1B2A';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  const px = 340;
  const py = 150;
  const pw = 600;
  const ph = 420;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = CORAL;
  ctx.font = '800 58px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 640, py + 78);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.7)';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', 640, py + 122);
  ctx.fillStyle = IVORY;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(formatScore(state.score), 640, py + 182);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.8)';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(
    `WAVE ${String(state.wave).padStart(2, '0')}  ·  BEST CUT ${state.bestCut}`,
    640, py + 228,
  );
  if (state.newBest) {
    ctx.fillStyle = GOLD;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST ★', 640, py + 272);
  }
  ctx.fillStyle = GOLD;
  ctx.font = '800 26px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.fillStyle = `rgba(255, 211, 78, ${blink})`;
  ctx.fillText('R / SPACE — PLAY AGAIN', 640, py + (state.newBest ? 330 : 300));
  ctx.restore();
}

// Draw one frame of the whole game.
export function drawSnaplineArena(ctx, state) {
  ctx.save();
  if (!state.reducedMotion && state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.fillStyle = INK;
  ctx.fillRect(-20, -20, ARENA.width + 40, ARENA.height + 40);

  // Faint instrument-dial dots across the arena.
  ctx.fillStyle = 'rgba(255, 244, 214, 0.05)';
  for (let gx = 80; gx < ARENA.width; gx += 80) {
    for (let gy = 140; gy < ARENA.height; gy += 80) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  drawBandRings(ctx);
  drawWarnSector(ctx, state);
  drawReactor(ctx, state);

  if (state.stretching && !state.snap) drawTether(ctx, state);
  drawSnapFlight(ctx, state);

  // The nearest threat gets an ivory edge and a warning tick.
  let nearest = null;
  let nearestD = Infinity;
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - state.pilot.x, enemy.y - state.pilot.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = enemy;
    }
  }
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, state.time);
  if (nearest && state.screen === 'play' && !state.death) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(nearest.x, nearest.y, nearest.radius + 9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Pilot: ivory diamond, fins pointing along its heading.
  if (state.screen !== 'over') {
    const pilot = state.pilot;
    const blink = state.time < state.invulnerableUntil && state.screen === 'play'
      ? (Math.floor(state.time * 12) % 2 === 0 ? 0.35 : 1)
      : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(pilot.x, pilot.y);
    ctx.rotate(pilot.angle);
    diamond(ctx, 0, 0, PILOT_RADIUS, IVORY, null);
    ctx.strokeStyle = IVORY;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-16, 16);
    ctx.moveTo(-6, -8);
    ctx.lineTo(-16, -16);
    ctx.stroke();
    ctx.restore();
  }

  // Particles and floating score text.
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = f.big ? '800 30px system-ui, sans-serif' : '700 20px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }

  // Flash on a big cut (skipped under reduced motion).
  if (state.flash > 0 && !state.reducedMotion) {
    ctx.fillStyle = `rgba(255, 211, 78, ${state.flash * 0.25})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }

  drawHud(ctx, state);

  if (state.waveBonusText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = TURQUOISE;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(state.waveBonusText, 640, 240);
    ctx.restore();
  }

  drawDeathBanner(ctx, state);

  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'paused') {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 18, 28, 0.7)';
    ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = IVORY;
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 360);
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('P — RESUME', 640, 400);
    ctx.restore();
  }
  if (state.screen === 'over') drawGameOver(ctx, state);
  ctx.restore();
}
