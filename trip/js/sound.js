// Soft object sounds, made from filtered noise and low thumps. No tones, no music, no voices.
import { TUNE } from './tuning.js?v=1';

let ctx = null, master = null, noiseBuf = null, muted = false;

export function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : TUNE.volume; }
export const isMuted = () => muted;

// Called on every tap: creates the audio context on the first one, and wakes it if iOS put it to sleep.
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { }
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : TUNE.volume; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); let s = 7;
      for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => { });
  } catch (e) { }
}

function noise({ dur = 0.1, type = 'lowpass', freq = 800, q = 0.7, gain = 0.5, attack = 0.004, when = 0, sweep = null }) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}

export const sfx = {
  // a wooden game piece set down
  tock() { noise({ dur: 0.09, type: 'bandpass', freq: 520, q: 4, gain: 0.9 }); noise({ dur: 0.05, type: 'lowpass', freq: 240, gain: 0.6 }); },
  // a card or tile laid on the table
  tick() { noise({ dur: 0.035, type: 'bandpass', freq: 2400, q: 1.5, gain: 0.5 }); },
  // pencil on paper
  pencil() { for (let i = 0; i < 3; i++) noise({ dur: 0.05, type: 'bandpass', freq: 3200 + i * 300, q: 2, gain: 0.25, when: i * 0.045 }); },
  // paper sliding (a page turning, a puzzle knocked off the table)
  paper() { noise({ dur: 0.38, type: 'bandpass', freq: 1400, q: 0.8, gain: 0.32, attack: 0.08, sweep: 700 }); },
  // a soft thump (ball in the basket, chip in a cup)
  thump() { noise({ dur: 0.14, type: 'lowpass', freq: 180, gain: 0.95 }); },
  // a stamp pressed down
  stamp() { noise({ dur: 0.12, type: 'lowpass', freq: 300, gain: 1 }); noise({ dur: 0.06, type: 'bandpass', freq: 1200, q: 1, gain: 0.25, when: 0.01 }); },
  // scratching a ticket
  scratch() { noise({ dur: 0.12, type: 'highpass', freq: 2600, gain: 0.18 }); },
  // a little rattle of treats
  treats() { for (let i = 0; i < 3; i++) noise({ dur: 0.03, type: 'bandpass', freq: 1800 + i * 500, q: 3, gain: 0.35, when: i * 0.06 }); },
  // wicker rim
  rim() { noise({ dur: 0.07, type: 'bandpass', freq: 900, q: 3, gain: 0.6 }); },
  // a peg tap in plinko
  peg() { noise({ dur: 0.025, type: 'bandpass', freq: 1600, q: 3, gain: 0.18 }); },
};
