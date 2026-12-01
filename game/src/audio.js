// Synthesized sound: plain WebAudio oscillators, no audio files, no network.
// The context is created on the first real player gesture; shot staging never
// touches it, so screenshots stay silent and deterministic.

export function createSnapAudio() {
  const audio = { ctx: null, muted: false };
  audio.playSnapImpact = (kind, count = 0) => playSnapImpact(audio, kind, count);
  return audio;
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    return audio.ctx;
  } catch {
    return null;
  }
}

function blip(ctx, freqFrom, freqTo, duration, type, gainValue, when = 0) {
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + duration);
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

// One named impact. `count` layers the cut blips for multi-cuts.
export function playSnapImpact(audio, kind, count = 0) {
  if (!audio || audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
    return;
  }
  try {
    if (kind === 'snap') {
      blip(ctx, 520, 180, 0.16, 'sine', 0.16);
    } else if (kind === 'cut') {
      blip(ctx, 880, 220, 0.2, 'triangle', 0.2);
      const layers = Math.min(5, Math.max(1, count));
      for (let i = 0; i < layers; i++) {
        blip(ctx, 660 + i * 160, 1400 + i * 160, 0.12, 'square', 0.07, i * 0.05);
      }
    } else if (kind === 'hit') {
      blip(ctx, 160, 40, 0.35, 'sawtooth', 0.22);
    } else if (kind === 'breach') {
      blip(ctx, 220, 50, 0.5, 'sawtooth', 0.2);
      blip(ctx, 110, 30, 0.5, 'square', 0.1, 0.08);
    } else if (kind === 'wave') {
      blip(ctx, 523, 523, 0.1, 'sine', 0.12);
      blip(ctx, 784, 784, 0.14, 'sine', 0.12, 0.09);
    } else if (kind === 'start') {
      blip(ctx, 330, 660, 0.14, 'sine', 0.12);
    }
  } catch {
    // Audio is decoration; a failure must never break the game.
  }
}
