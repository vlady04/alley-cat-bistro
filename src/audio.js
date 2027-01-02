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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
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
  playCatch() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(520, now);
      o.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.095);
    } catch (_) {}
  }
  playWindWhoosh() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime, dur = 0.7;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const env = Math.sin((i / d.length) * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env;
      }
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, now);
      bp.frequency.exponentialRampToValueAtTime(950, now + dur * 0.45);
      bp.frequency.exponentialRampToValueAtTime(280, now + dur);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(now);
    } catch (_) {}
  }
  playRainCue() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime, dur = 0.55;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
      }
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp).connect(g).connect(this.ctx.destination);
      src.start(now);
      // Soft droplet plink
      const o = this.ctx.createOscillator(), og = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(860, now + 0.08);
      o.frequency.exponentialRampToValueAtTime(1280, now + 0.16);
      og.gain.setValueAtTime(0.05, now + 0.08);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(og).connect(this.ctx.destination);
      o.start(now + 0.08); o.stop(now + 0.24);
    } catch (_) {}
  }
  playRaccoonWarning() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [680, 920].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, now + i * 0.08);
        o.frequency.exponentialRampToValueAtTime(f * 1.18, now + i * 0.08 + 0.06);
        g.gain.setValueAtTime(0.045, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.09);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.1);
      });
    } catch (_) {}
  }
  playRaccoonLaugh() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [740, 620, 520].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.075);
        o.frequency.exponentialRampToValueAtTime(f * 0.72, now + i * 0.075 + 0.06);
        g.gain.setValueAtTime(0.08, now + i * 0.075);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.075);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.075); o.stop(now + i * 0.075 + 0.085);
      });
    } catch (_) {}
  }
  playRoombaAngry() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [340, 460].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(f, now + i * 0.075);
        g.gain.setValueAtTime(0.055, now + i * 0.075);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.07);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.075); o.stop(now + i * 0.075 + 0.08);
      });
    } catch (_) {}
  }

  // ---- v2 Preferences & Foley ----
  setPrefs(musicEnabled, sfxEnabled) {
    this.musicEnabled = Boolean(musicEnabled);
    this.sfxEnabled = Boolean(sfxEnabled);
    this.muted = !this.musicEnabled && !this.sfxEnabled;
    if (!this.musicEnabled || this.muted) this.stopMusic();
    if (!this.sfxEnabled || this.muted) this.setSizzleLevel(0);
  }
  playChopSnip() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(920, now);
      o.frequency.exponentialRampToValueAtTime(1480, now + 0.055);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.08);
    } catch (_) {}
  }
  playPlateClink() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [1420, 2140].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(i === 0 ? 0.055 : 0.03, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.connect(g).connect(this.ctx.destination);
        o.start(now); o.stop(now + 0.15);
      });
    } catch (_) {}
  }
  playTrashClatter() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(155, now);
      o.frequency.exponentialRampToValueAtTime(78, now + 0.09);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.12);
    } catch (_) {}
  }
  playFireAlarm() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [540, 410].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, now + i * 0.09);
        g.gain.setValueAtTime(0.045, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.11);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.12);
      });
    } catch (_) {}
  }
  playFoamHiss() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime, dur = 0.22;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length * 0.6);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(now);
    } catch (_) {}
  }
  playHorn() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [215, 270].forEach(f => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        o.connect(g).connect(this.ctx.destination);
        o.start(now); o.stop(now + 0.36);
      });
    } catch (_) {}
  }
  playTick(urgent = false, bright = false, isEven = false) {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = bright ? 'triangle' : 'sine';
      const baseFreq = bright ? 1240 : (urgent ? (isEven ? 960 : 840) : (isEven ? 780 : 650));
      o.frequency.setValueAtTime(baseFreq, now);
      o.frequency.exponentialRampToValueAtTime(baseFreq * 0.82, now + 0.045);
      const vol = bright ? 0.085 : (urgent ? 0.062 : 0.045);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.06);
    } catch (_) {}
  }
  playBuzzer() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [880, 1175, 1320].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.06);
        g.gain.setValueAtTime(0.08, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.42);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.45);
      });
    } catch (_) {}
  }
  playStarChord(starNum) {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const f = notes[Math.min(notes.length - 1, Math.max(0, starNum - 1))];
    try {
      const now = this.ctx.currentTime;
      [f, f * 1.25].forEach((freq, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + i * 0.03);
        g.gain.setValueAtTime(0.075, now + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        o.connect(g).connect(this.ctx.destination);
        o.start(now + i * 0.03); o.stop(now + 0.38);
      });
    } catch (_) {}
  }
  playMissed() {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(240, now);
      o.frequency.exponentialRampToValueAtTime(140, now + 0.18);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 0.22);
    } catch (_) {}
  }

  // ---- Continuous filtered-noise grill sizzle scaled by active grill count ----
  setSizzleLevel(activeGrills = 0) {
    if (!this.ctx) return;
    const target = (!this.sfxEnabled || this.muted || activeGrills <= 0) ? 0 : Math.min(0.045, activeGrills * 0.02);
    try {
      if (target > 0 && !this._sizzleGain) {
        const len = this.ctx.sampleRate * 1.5;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buf; src.loop = true;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = 1.2;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, this.ctx.currentTime);
        src.connect(bp).connect(g).connect(this.ctx.destination);
        src.start();
        this._sizzleSrc = src;
        this._sizzleGain = g;
      }
      if (this._sizzleGain) {
        this._sizzleGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    } catch (_) {}
  }

  // ---- Cozy procedural bistro music loop (+15% tempo bump under 0:30) ----
  startMusic() {
    if (this._musicTimer) return;
    if (this.musicEnabled === undefined) this.musicEnabled = true;
    if (this.sfxEnabled === undefined) this.sfxEnabled = true;
    this._musicStep = 0;
    this._musicUrgent = false;
    const schedule = () => {
      const stepMs = this._musicUrgent ? 215 : 250; // ~+16% faster under 0:30
      if (this.ctx && this.ctx.state === 'running' && this.musicEnabled && !this.muted && this._musicPlaying) {
        const seq = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0];
        const bass = [130.81, 0, 146.83, 0, 110.0, 0, 130.81, 0];
        const i = this._musicStep % seq.length;
        const now = this.ctx.currentTime;
        try {
          const o = this.ctx.createOscillator(), g = this.ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(seq[i], now);
          g.gain.setValueAtTime(0.014, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          o.connect(g).connect(this.ctx.destination);
          o.start(now); o.stop(now + 0.21);
          if (bass[i]) {
            const b = this.ctx.createOscillator(), bg = this.ctx.createGain();
            b.type = 'triangle';
            b.frequency.setValueAtTime(bass[i], now);
            bg.gain.setValueAtTime(0.016, now);
            bg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            b.connect(bg).connect(this.ctx.destination);
            b.start(now); b.stop(now + 0.24);
          }
        } catch (_) {}
        this._musicStep++;
      }
      this._musicTimer = setTimeout(schedule, stepMs);
    };
    this._musicPlaying = true;
    schedule();
  }
  setMusicState(playing, urgent = false) {
    this._musicPlaying = Boolean(playing);
    this._musicUrgent = Boolean(urgent);
    if (playing && this.musicEnabled && !this.muted && !this._musicTimer) this.startMusic();
    if (!playing) this.setSizzleLevel(0);
  }
  stopMusic() {
    this._musicPlaying = false;
    if (this._musicTimer) { clearTimeout(this._musicTimer); this._musicTimer = null; }
  }
}

export const sfx = new SoundEngine();
sfx.musicEnabled = true;
sfx.sfxEnabled = true;

