// Synthesised sound effects with plain WebAudio: no audio files, nothing loaded
// over the network. The engine hum tracks the player's speed. The context is
// created on the first user gesture.
export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.14;
      master.connect(ctx.destination);
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 900;
      engine.connect(filt);
      filt.connect(engineGain);
      engineGain.connect(master);
      engine.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, when) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch {
      // Sound is decoration; a failure never stops the game.
    }
  }

  function noise(dur, vol, low) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = low || 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t);
    } catch {
      // Sound is decoration; a failure never stops the game.
    }
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    /** Continuous engine note; call every frame with speed 0..max. */
    engine(speed, max, racing) {
      if (!ensure() || muted) return;
      try {
        const f = 55 + (speed / max) * 190;
        engine.frequency.setTargetAtTime(f, ctx.currentTime, 0.05);
        engineGain.gain.setTargetAtTime(racing ? 0.05 + (speed / max) * 0.05 : 0, ctx.currentTime, 0.1);
      } catch {
        // Sound is decoration; a failure never stops the game.
      }
    },
    beep() {
      tone(660, 0.12, 'square', 0.3, 660);
    },
    go() {
      tone(880, 0.3, 'square', 0.35, 880);
    },
    lap() {
      tone(660, 0.1, 'sine', 0.35, 660);
      tone(990, 0.16, 'sine', 0.3, 990, 0.09);
    },
    bump() {
      noise(0.1, 0.35, 500);
    },
    skid() {
      noise(0.18, 0.16, 2400);
    },
    finish() {
      tone(523, 0.16, 'triangle', 0.35, 523);
      tone(659, 0.16, 'triangle', 0.35, 659, 0.14);
      tone(784, 0.16, 'triangle', 0.35, 784, 0.28);
      tone(1046, 0.4, 'triangle', 0.35, 1046, 0.42);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
