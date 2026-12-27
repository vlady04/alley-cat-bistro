import { WORLD_W, WORLD_H, HUD_HEIGHT } from './levels.js';
import { sfx } from './audio.js';
import { dom, layout, game } from './state.js';

// =========================================================================
// CONTROLS STATE & PORTRAIT ROTATE GATE
// =========================================================================
export const keys = {};
export const STICK_MAX_R = 44;
export const joy = { pointerId: null, ox: 0, oy: 0, dx: 0, dy: 0 };

let portraitBlocked = false;
const rotateOverlayEl = document.getElementById('rotate-overlay');

function isMobileTouchViewport() {
  const coarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = (navigator && navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
  return coarsePointer || hasTouch;
}

function updateRotateOverlay() {
  portraitBlocked = layout.isPortrait && isMobileTouchViewport();
  if (rotateOverlayEl) {
    rotateOverlayEl.classList.toggle('hidden', !portraitBlocked);
    rotateOverlayEl.setAttribute('aria-hidden', String(!portraitBlocked));
  }
  dom.shellEl.classList.toggle('portrait-blocked', portraitBlocked);
  if (portraitBlocked) resetInputs();
}

// =========================================================================
// NATIVE LANDSCAPE COORDINATE MAPPING & LAYOUT
// =========================================================================
export function toLocalCoords(clientX, clientY) {
  return { x: clientX, y: clientY };
}

export function updateLayoutAndCanvas() {
  layout.isPortrait = window.innerHeight > window.innerWidth;
  updateRotateOverlay();

  layout.shellW = window.innerWidth;
  layout.shellH = window.innerHeight;
  const rightW = Math.max(128, Math.min(168, Math.round(layout.shellW * 0.17)));
  const measuredW = dom.mainStageEl ? dom.mainStageEl.clientWidth : 0;
  const measuredH = dom.mainStageEl ? dom.mainStageEl.clientHeight : 0;
  layout.stageW = Math.max(200, measuredW > 0 ? measuredW : (layout.shellW - rightW - 4));
  layout.stageH = Math.max(160, measuredH > 0 ? measuredH : (layout.shellH - HUD_HEIGHT - 4));

  layout.dpr = Math.min(window.devicePixelRatio || 1, 2);
  dom.canvas.width = Math.floor(layout.stageW * layout.dpr);
  dom.canvas.height = Math.floor(layout.stageH * layout.dpr);
  dom.ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);

  layout.scale = Math.min(layout.stageW / WORLD_W, layout.stageH / WORLD_H);
  layout.offsetX = (layout.stageW - WORLD_W * layout.scale) / 2;
  layout.offsetY = (layout.stageH - WORLD_H * layout.scale) / 2;
}

export function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export function tryNativeLandscapeLock() {
  try {
    if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
      const res = screen.orientation.lock('landscape');
      if (res && typeof res.catch === 'function') res.catch(() => {});
    }
  } catch (_) {}
}

// Fire-and-forget: never block or delay UI taps (e.g. iOS Safari lacks requestFullscreen)
export function enterFullscreenAndLock() {
  try {
    if (isFullscreenActive()) {
      tryNativeLandscapeLock();
      return;
    }
    const el = document.documentElement;
    const req = el && (el.requestFullscreen || el.webkitRequestFullscreen);
    if (typeof req !== 'function') return;

    const res = req.call(el);
    if (res && typeof res.then === 'function') {
      res.then(() => { tryNativeLandscapeLock(); }).catch(() => {});
    } else {
      tryNativeLandscapeLock();
    }
  } catch (_) {}
}

export function toggleFullscreenAndLock() {
  if (isFullscreenActive()) {
    try {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exit === 'function') {
        const res = exit.call(document);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (_) {}
    return;
  }
  enterFullscreenAndLock();
}

function updateFullscreenButton() {
  const btn = document.getElementById('btn-fullscreen');
  if (!btn) return;
  const active = isFullscreenActive();
  btn.classList.toggle('is-fullscreen', active);
  btn.setAttribute('aria-pressed', String(active));
  btn.setAttribute('aria-label', active ? 'Exit Fullscreen' : 'Enter Fullscreen');
  btn.setAttribute('title', active ? 'Exit Fullscreen' : 'Fullscreen');
}

export function resetInputs() {
  joy.pointerId = null;
  joy.dx = 0;
  joy.dy = 0;
  dom.floatingJoy.classList.remove('active');
  dom.joyKnob.style.transform = 'translate(0px, 0px)';
  for (const k in keys) keys[k] = false;
}

export function setGameState(nextState) {
  game.state = nextState;
  dom.shellEl.classList.toggle('state-playing', game.state === 'PLAYING');
  if (game.state !== 'PLAYING') resetInputs();
}

export function getLocalMoveVector() {
  if (portraitBlocked) return { x: 0, y: 0 };
  let mx = joy.dx, my = joy.dy;
  if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) my += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  return { x: mx, y: my };
}

function bindActionBtn(el, type, triggerAction) {
  el.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING' || portraitBlocked) return;
    e.preventDefault();
    e.stopPropagation();
    el.classList.add('pressed');
    triggerAction(type);
  });
  const unpress = () => el.classList.remove('pressed');
  el.addEventListener('pointerup', unpress);
  el.addEventListener('pointercancel', unpress);
  el.addEventListener('pointerleave', unpress);
}

// =========================================================================
// FLOATING LEFT JOYSTICK + THUMB-ARC BUTTONS + KEYBOARD
// (Never calls preventDefault on window/document when overlays are open)
// =========================================================================
export function initInput(triggerAction, onCanvasTap) {
  let tapCandidate = null;

  function clientToWorld(clientX, clientY) {
    const rect = dom.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - layout.offsetX) / (layout.scale || 1),
      y: (sy - layout.offsetY) / (layout.scale || 1)
    };
  }

  function isInLeftJoystickSafeZone(clientX) {
    const rect = dom.canvas.getBoundingClientRect();
    const w = rect.width || layout.stageW || 1;
    return (clientX - rect.left) / w < 0.35;
  }

  function startTapCandidate(e) {
    // Ignore taps inside the left 35% of the canvas (joystick repositioning zone)
    if (isInLeftJoystickSafeZone(e.clientX)) {
      tapCandidate = null;
      return;
    }
    tapCandidate = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      moved: false
    };
  }

  window.addEventListener('resize', updateLayoutAndCanvas);
  window.addEventListener('orientationchange', () => setTimeout(updateLayoutAndCanvas, 120));
  const onFullscreenChange = () => {
    if (isFullscreenActive()) tryNativeLandscapeLock();
    updateFullscreenButton();
    updateLayoutAndCanvas();
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  updateFullscreenButton();

  dom.joystickZone.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING' || portraitBlocked) return;
    if (joy.pointerId === null) {
      e.preventDefault();
      sfx.unlock();
      startTapCandidate(e);
      const loc = toLocalCoords(e.clientX, e.clientY);
      joy.pointerId = e.pointerId;
      joy.ox = loc.x;
      joy.oy = loc.y;
      dom.floatingJoy.style.left = loc.x + 'px';
      dom.floatingJoy.style.top = (loc.y - HUD_HEIGHT) + 'px';
      dom.floatingJoy.classList.add('active');
      dom.joyKnob.style.transform = 'translate(0px, 0px)';
      joy.dx = 0;
      joy.dy = 0;
    }
  });

  // Right-side canvas taps (outside #joystick-zone) for Direct Tap-to-Toss
  dom.canvas.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING' || portraitBlocked) return;
    e.preventDefault();
    sfx.unlock();
    startTapCandidate(e);
  });

  window.addEventListener('pointermove', (e) => {
    if (game.state !== 'PLAYING' || portraitBlocked) return;
    if (tapCandidate && e.pointerId === tapCandidate.pointerId) {
      if (Math.hypot(e.clientX - tapCandidate.x, e.clientY - tapCandidate.y) > 12) {
        tapCandidate.moved = true;
      }
    }
    if (joy.pointerId !== null && e.pointerId === joy.pointerId) {
      const loc = toLocalCoords(e.clientX, e.clientY);
      const dx = loc.x - joy.ox;
      const dy = loc.y - joy.oy;
      const mag = Math.hypot(dx, dy);
      const cl = Math.min(mag, STICK_MAX_R);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * cl;
      const ky = Math.sin(ang) * cl;
      dom.joyKnob.style.transform = 'translate(' + kx + 'px, ' + ky + 'px)';
      joy.dx = mag > 7 ? kx / STICK_MAX_R : 0;
      joy.dy = mag > 7 ? ky / STICK_MAX_R : 0;
    }
  });

  function releaseJoy(e) {
    if (tapCandidate && e.pointerId === tapCandidate.pointerId) {
      const elapsed = performance.now() - tapCandidate.time;
      const dist = Math.hypot(e.clientX - tapCandidate.x, e.clientY - tapCandidate.y);
      const isQuickTap = !tapCandidate.moved && dist <= 12 && elapsed <= 260 && !isInLeftJoystickSafeZone(tapCandidate.x);
      const tx = tapCandidate.x;
      const ty = tapCandidate.y;
      tapCandidate = null;
      if (isQuickTap && e.type === 'pointerup' && game.state === 'PLAYING' && !portraitBlocked && typeof onCanvasTap === 'function') {
        const w = clientToWorld(tx, ty);
        onCanvasTap(w.x, w.y);
      }
    }
    if (joy.pointerId !== null && e.pointerId === joy.pointerId) {
      joy.pointerId = null;
      joy.dx = 0;
      joy.dy = 0;
      dom.floatingJoy.classList.remove('active');
      dom.joyKnob.style.transform = 'translate(0px, 0px)';
    }
  }
  window.addEventListener('pointerup', releaseJoy);
  window.addEventListener('pointercancel', releaseJoy);

  bindActionBtn(dom.btnAct, 'act', triggerAction);
  bindActionBtn(dom.btnToss, 'toss', triggerAction);
  bindActionBtn(dom.btnDash, 'dash', triggerAction);
  bindActionBtn(dom.btnSwap, 'swap', triggerAction);

  window.addEventListener('keydown', (e) => {
    if (portraitBlocked) return;
    if (game.state === 'PLAYING' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    const was = keys[e.code];
    keys[e.code] = true;
    if (!was && game.state === 'PLAYING') {
      if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') triggerAction('act');
      if (e.code === 'KeyF' || e.code === 'KeyQ') triggerAction('toss');
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerAction('dash');
      if (e.code === 'Tab' || e.code === 'KeyC') triggerAction('swap');
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
}
