# Snapline

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/xantuyz/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/xantuyz/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Snapline** — stretch a tether of light from the central reactor, then release to
snap home through the column of creatures closing in — betting a life on one more
straight line. An original arcade game: position, nerve, and when to cash out.

## How to play

- **Move** with WASD / arrow keys, or hold the left mouse button to steer toward
  the cursor.
- **Hold Space** (or the mouse button) while moving away from the reactor to
  stretch the golden tether between reactor and pilot.
- **Release** to snap home along the line, cutting every enemy it crosses. The
  pilot is invulnerable during the snap.
- Touching an enemy while positioning costs a life. An enemy reaching the
  reactor costs a life. Every death is explained on screen — **PILOT HIT** or
  **REACTOR BREACHED** — with the killer outlined and the last approach drawn.
- **Scoring pays for risk:** enemies cut in one snap are worth 100 + 200 + 300…
  (5 in one snap = 1,500), times the distance band released from — inner ×1,
  middle ×2, outer ×3. The HUD previews the exact payout before you release:
  `5 LINED UP · 4,500 · ×3`.
- **Waves escalate:** Needles (slow triangles), Hooks (sideways drifters whose
  turns are telegraphed by dotted curves), Shutters (brackets whose ivory core
  is cuttable only while open). Every 4th wave, shutters guard a dense needle
  column — the spectacular snap. From wave 9, a warned perimeter sector goes
  live and takes away the safe outer band.
- **R** restarts instantly from game over; **Space** / click restarts too.
  **P** pauses, **M** toggles sound. Best score is kept in localStorage.

## Run it

Open `game/index.html` in a desktop browser (or serve the folder with any
static server, e.g. `node serve.ts` → http://localhost:8080). No network
requests, no external assets, no build step. Sound is synthesized with WebAudio.

## Structure

- `game/src/main.js` — `startSnapline()`: boot, 60 Hz fixed-step loop, screens
- `game/src/input.js` — `readPilotControls()`: keyboard, Space, mouse, R, P
- `game/src/simulation.js` — `advanceArenaSimulation()`: movement, spawn,
  collisions, lives, score, wave state
- `game/src/tether.js` — `resolveTetherSnap()`: cut prediction, snap scoring,
  distance-band multipliers
- `game/src/waves.js` — `createWaveFormation()`: Needle / Hook / Shutter
  formations and encounter waves
- `game/src/renderer.js` — `drawSnaplineArena()`: arena, band rings, HUD,
  cut effects, game-over panel
- `game/src/audio.js` — `playSnapImpact()`: synthesized WebAudio impacts
- `game/src/random.js` — seeded mulberry32 RNG for repeatable scenes
- `game/src/shots.js` — `stageShot()`: autopilot staging for screenshots
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`
