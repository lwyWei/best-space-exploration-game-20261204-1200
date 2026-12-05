// sound.js — one job: synthesized sound. No audio files: every sound is
// built with WebAudio oscillators and noise, so the game stays offline.

export function createSounds() {
  let ctx = null;
  let master = null;
  let thrustNodes = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.25, filterFreq = 1200, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.35; },
    isMuted() { return muted; },
    ping() { tone(1180, 0.18, 'sine', 0.12, 880); },
    tick() { tone(660, 0.07, 'square', 0.05); },
    discover() {
      tone(523, 0.16, 'sine', 0.18);
      tone(659, 0.16, 'sine', 0.18, null, 0.09);
      tone(784, 0.3, 'sine', 0.2, null, 0.18);
    },
    land() { noise(0.25, 0.2, 500); tone(220, 0.25, 'triangle', 0.12, 110); },
    dock() { tone(440, 0.12, 'sine', 0.15); tone(587, 0.2, 'sine', 0.15, null, 0.1); },
    jump() { noise(0.7, 0.25, 2400); tone(180, 0.7, 'sawtooth', 0.08, 720); },
    hit() { noise(0.2, 0.3, 800); tone(140, 0.2, 'square', 0.12, 70); },
    shoot() { tone(920, 0.1, 'square', 0.07, 420); },
    explosion() { noise(0.6, 0.4, 900); tone(90, 0.5, 'sawtooth', 0.15, 40); },
    alarm() { tone(880, 0.15, 'square', 0.1); tone(880, 0.15, 'square', 0.1, null, 0.22); },
    setThrust(on) {
      if (muted) on = false;
      const c = ensure();
      if (!c) return;
      if (on && !thrustNodes) {
        const len = c.sampleRate;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 320;
        const g = c.createGain();
        g.gain.value = 0.0;
        g.gain.linearRampToValueAtTime(0.12, c.currentTime + 0.1);
        src.connect(f);
        f.connect(g);
        g.connect(master);
        src.start();
        thrustNodes = { src, g };
      } else if (!on && thrustNodes) {
        const { src, g } = thrustNodes;
        g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.12);
        src.stop(c.currentTime + 0.15);
        thrustNodes = null;
      }
    },
  };
}
