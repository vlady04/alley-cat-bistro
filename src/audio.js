// =========================================================================
// SAFE HAPTICS HELPER
// =========================================================================
export function vibrate(pattern) {
  try {
    if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch (_) {}
}

// =========================================================================
// PROCEDURAL WEB AUDIO SYNTHESIZER (ZERO EXTERNAL FILES, 100% GUARDED)
// =========================================================================
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (_) {}
  }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
  playPop() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(420, now);
      o.frequency.exponentialRampToValueAtTime(700, now + 0.065);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.08);
    } catch (_) {}
  }
  playRoombaChirp() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [620, 880].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.055);
        g.gain.setValueAtTime(0.075, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.09);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.055); o.stop(now + i * 0.055 + 0.1);
      });
    } catch (_) {}
  }
  playRoombaBump() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(190, now);
      o.frequency.exponentialRampToValueAtTime(110, now + 0.07);
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.085);
    } catch (_) {}
  }
  playDash() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(240, now);
      o.frequency.exponentialRampToValueAtTime(620, now + 0.09);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.12);
    } catch (_) {}
  }
  playChop() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(280, now);
      o.frequency.exponentialRampToValueAtTime(92, now + 0.05);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.06);
    } catch (_) {}
  }
  playSizzle() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime, dur = 0.24;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(now);
    } catch (_) {}
  }
  playSteam() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime, dur = 0.22;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp).connect(g).connect(this.ctx.destination);
      src.start(now);
    } catch (_) {}
  }
  playBubble() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(440, now);
      o.frequency.exponentialRampToValueAtTime(900, now + 0.08);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.095);
    } catch (_) {}
  }
  playReadyDing() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1174.66, now);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.34);
    } catch (_) {}
  }
  playServiceBell(isFever) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = isFever ? [1046.5, 659.25, 783.99, 1046.5, 1318.5] : [1046.5, 659.25, 783.99, 987.77];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.06);
        g.gain.setValueAtTime(0.1, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.3);
      });
    } catch (_) {}
  }
  playVipChime() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [880, 1174.66, 1396.91, 1760, 2093];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.055);
        g.gain.setValueAtTime(0.11, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.34);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.055); o.stop(now + i * 0.055 + 0.36);
      });
    } catch (_) {}
  }
  playFeverStart() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.05);
        g.gain.setValueAtTime(0.12, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.32);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.05); o.stop(now + i * 0.05 + 0.34);
      });
    } catch (_) {}
  }
  playMeow() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(540, now);
      o.frequency.exponentialRampToValueAtTime(780, now + 0.08);
      o.frequency.exponentialRampToValueAtTime(480, now + 0.22);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.25);
    } catch (_) {}
  }
  playLaserBleep() {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1400, now);
      o.frequency.exponentialRampToValueAtTime(920, now + 0.14);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.17);
    } catch (_) {}
  }
}

export const sfx = new SoundEngine();
