import { WORLD_W, WORLD_H, HUD_HEIGHT } from './levels.js';
import { sfx } from './audio.js';
import { dom, layout, game } from './state.js';

// =========================================================================
// CONTROLS STATE & PORTRAIT ROTATE GATE
// =========================================================================
export const keys = {};
export const STICK_MAX_R = 44;
export const joy = { pointerId: null, ox: 0, oy: 0, dx: 0, dy: 0 };

const SWIPE_DASH_PX = 28;
const DOUBLE_TAP_MS = 240;
const TAP_MAX_DURATION_MS = 300;

let portraitBlocked = false;
let rightGesture = null;
let lastRightTapTime = 0;
let lastRightTapWasStationAction = false;
let singleTapTimer = null;
let joySizeScale = 1.0;

const rotateOverlayEl = document.getElementById('rotate-overlay');
const gestureZoneEl = document.getElementById('gesture-zone');
const gestureFeedbackEl = document.getElementById('gesture-feedback');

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
// NATIVE LANDSCAPE COORDINATE MAPPING & FULL-WIDTH LAYOUT
// =========================================================================
export function toLocalCoords(clientX, clientY) {
  return { x: clientX, y: clientY };
}

export function updateLayoutAndCanvas() {
  layout.isPortrait = window.innerHeight > window.innerWidth;
  updateRotateOverlay();

  layout.shellW = window.innerWidth;
  layout.shellH = window.innerHeight;
  const measuredW = dom.mainStageEl ? dom.mainStageEl.clientWidth : 0;
  const measuredH = dom.mainStageEl ? dom.mainStageEl.clientHeight : 0;
  layout.stageW = Math.max(200, measuredW > 0 ? measuredW : layout.shellW);
  layout.stageH = Math.max(160, measuredH > 0 ? measuredH : (layout.shellH - HUD_HEIGHT));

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

function clearPendingTap() {
  if (singleTapTimer) {
    clearTimeout(singleTapTimer);
    singleTapTimer = null;
  }
  lastRightTapTime = 0;
}

export function resetInputs() {
  joy.pointerId = null;
  joy.dx = 0;
  joy.dy = 0;
  dom.floatingJoy.classList.remove('active');
  dom.joyKnob.style.transform = 'translate(0px, 0px)';
  rightGesture = null;
  clearPendingTap();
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

function showRipple(clientX, clientY, isToss) {
  if (!gestureFeedbackEl || !gestureZoneEl) return;
  const rect = gestureZoneEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'gesture-ripple' + (isToss ? ' toss' : '');
  el.style.left = (clientX - rect.left) + 'px';
  el.style.top = (clientY - rect.top) + 'px';
  gestureFeedbackEl.appendChild(el);
  setTimeout(() => el.remove(), 340);
}

function showSwipeTrail(x1, y1, x2, y2) {
  if (!gestureFeedbackEl || !gestureZoneEl) return;
  const rect = gestureZoneEl.getBoundingClientRect();
  const sx = x1 - rect.left;
  const sy = y1 - rect.top;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.min(120, Math.max(36, Math.hypot(dx, dy)));
  const deg = Math.atan2(dy, dx) * (180 / Math.PI);

  const el = document.createElement('div');
  el.className = 'gesture-swipe-trail';
  el.style.left = sx + 'px';
  el.style.top = sy + 'px';
  el.style.width = len + 'px';
  el.style.transform = 'rotate(' + deg.toFixed(1) + 'deg)';
  gestureFeedbackEl.appendChild(el);
  setTimeout(() => el.remove(), 300);
}

// =========================================================================
// FULL-SCREEN SPLIT-ZONE GESTURE CONTROLS + KEYBOARD
// Left Half: Floating Joystick  |  Right Half: Tap=ACT, Slide=DASH, 2xTap=TOSS
// =========================================================================
export function initInput(triggerAction, opts) {
  const options = typeof opts === 'function' ? { onDoubleTapToss: opts } : (opts || {});
  const onDoubleTapToss = options.onDoubleTapToss || null;
  const canDoubleTapToss = options.canDoubleTapToss || (() => false);

  const isChoppingTap = options.isChoppingTap || (() => false);

  function clientToWorld(clientX, clientY) {
    const rect = dom.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - layout.offsetX) / (layout.scale || 1),
      y: (sy - layout.offsetY) / (layout.scale || 1)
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

  // LEFT HALF: Floating Virtual Joystick
  dom.joystickZone.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING' || portraitBlocked) return;
    if (joy.pointerId === null) {
      e.preventDefault();
      sfx.unlock();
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

  // RIGHT HALF: Full-Screen Gesture Zone (Instant ACT on pointerdown/up, Slide >26px=DASH, safe non-blocking 2xTap=TOSS)
  if (gestureZoneEl) {
    gestureZoneEl.addEventListener('pointerdown', (e) => {
      if (game.state !== 'PLAYING' || portraitBlocked) return;
      if (rightGesture !== null) return;
      e.preventDefault();
      sfx.unlock();
      const worldPt = clientToWorld(e.clientX, e.clientY);
      const choppingNow = isChoppingTap(worldPt.x, worldPt.y);

      if (choppingNow) {
        // Manual tap-to-chop fires IMMEDIATELY on pointerdown (0ms latency, exempt from Toss)
        clearPendingTap();
        lastRightTapWasStationAction = true;
        showRipple(e.clientX, e.clientY, false);
        triggerAction('act');
        rightGesture = {
          pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
          startTime: performance.now(), swiped: false, handledOnDown: true
        };
        return;
      }

      // Check rapid second tap for non-blocking TOSS (never fires after chop/station act!)
      const now = performance.now();
      const allowToss = canDoubleTapToss() && !lastRightTapWasStationAction;
      if (allowToss && now - lastRightTapTime <= DOUBLE_TAP_MS) {
        clearPendingTap();
        showRipple(e.clientX, e.clientY, true);
        if (typeof onDoubleTapToss === 'function') onDoubleTapToss(worldPt.x, worldPt.y);
        else triggerAction('toss');
        rightGesture = {
          pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
          startTime: now, swiped: false, handledOnDown: true
        };
        return;
      }

      rightGesture = {
        pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
        startTime: now, swiped: false, handledOnDown: false
      };
    });
  }

  window.addEventListener('pointermove', (e) => {
    if (game.state !== 'PLAYING' || portraitBlocked) return;

    // Left Joystick Drag
    if (joy.pointerId !== null && e.pointerId === joy.pointerId) {
      const loc = toLocalCoords(e.clientX, e.clientY);
      const dx = loc.x - joy.ox;
      const dy = loc.y - joy.oy;
      const mag = Math.hypot(dx, dy);
      const maxR = getStickMaxR();
      const cl = Math.min(mag, maxR);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * cl;
      const ky = Math.sin(ang) * cl;
      dom.joyKnob.style.transform = 'translate(' + kx + 'px, ' + ky + 'px)';
      joy.dx = mag > 7 ? kx / maxR : 0;
      joy.dy = mag > 7 ? ky / maxR : 0;
    }

    // Right Gesture Slide -> DASH (>= 26px)
    if (rightGesture && e.pointerId === rightGesture.pointerId && !rightGesture.swiped && !rightGesture.handledOnDown) {
      const dx = e.clientX - rightGesture.startX;
      const dy = e.clientY - rightGesture.startY;
      const dist = Math.hypot(dx, dy);
      if (dist >= 26) {
        rightGesture.swiped = true;
        clearPendingTap();
        const nx = dx / dist;
        const ny = dy / dist;
        showSwipeTrail(rightGesture.startX, rightGesture.startY, e.clientX, e.clientY);
        triggerAction('dash', { dx: nx, dy: ny });
      }
    }
  });

  function handlePointerEnd(e) {
    if (joy.pointerId !== null && e.pointerId === joy.pointerId) {
      joy.pointerId = null;
      joy.dx = 0;
      joy.dy = 0;
      dom.floatingJoy.classList.remove('active');
      dom.joyKnob.style.transform = 'translate(0px, 0px)';
    }

    if (rightGesture && e.pointerId === rightGesture.pointerId) {
      const g = rightGesture;
      rightGesture = null;
      if (g.handledOnDown || e.type !== 'pointerup' || g.swiped || game.state !== 'PLAYING' || portraitBlocked) return;

      const now = performance.now();
      if (now - g.startTime > TAP_MAX_DURATION_MS) return;

      lastRightTapTime = now;
      showRipple(e.clientX, e.clientY, false);
      const acted = triggerAction('act');
      lastRightTapWasStationAction = Boolean(acted);
    }
  }
  window.addEventListener('pointerup', handlePointerEnd);
  window.addEventListener('pointercancel', handlePointerEnd);

  if (dom.btnSwap) {
    dom.btnSwap.addEventListener('pointerdown', (e) => {
      if (game.state !== 'PLAYING' || portraitBlocked) return;
      e.preventDefault();
      e.stopPropagation();
      sfx.unlock();
      triggerAction('swap');
    });
  }

  // Desktop keyboard bindings (WASD/Arrows, E/Space/J=Act, Shift/K=Dash, F/L=Toss, Tab/Q=Swap, P/Esc=Pause)
  window.addEventListener('keydown', (e) => {
    if (portraitBlocked) return;
    if (game.state === 'PLAYING' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    const was = keys[e.code];
    keys[e.code] = true;
    if (!was) {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (game.state === 'PLAYING' || game.state === 'PAUSED') triggerAction('pause');
      } else if (game.state === 'PLAYING') {
        if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyJ' || e.code === 'Enter') triggerAction('act');
        if (e.code === 'KeyF' || e.code === 'KeyL') triggerAction('toss');
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') triggerAction('dash');
        if (e.code === 'Tab' || e.code === 'KeyQ' || e.code === 'KeyC') triggerAction('swap');
      }
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
}

function getStickMaxR() {
  return Math.round(STICK_MAX_R * joySizeScale);
}

export function applyJoystickPrefs(size = 'M', opacity = 0.78) {
  joySizeScale = size === 'S' ? 0.82 : (size === 'L' ? 1.2 : 1.0);
  const px = Math.round(104 * joySizeScale);
  if (dom.floatingJoy) {
    dom.floatingJoy.style.width = px + 'px';
    dom.floatingJoy.style.height = px + 'px';
    dom.floatingJoy.style.marginLeft = -(px / 2) + 'px';
    dom.floatingJoy.style.marginTop = -(px / 2) + 'px';
    dom.floatingJoy.style.setProperty('--joy-opacity', String(Math.max(0.35, Math.min(1.0, opacity))));
  }
}
