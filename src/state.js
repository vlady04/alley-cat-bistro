import { TILE, WORLD_W, SHIFT_DURATION, HUD_HEIGHT, LEVELS } from './levels.js';

// =========================================================================
// DOM REFERENCES
// =========================================================================
const canvas = document.getElementById('game-canvas');

export const dom = {
  shellEl: document.getElementById('game-shell'),
  canvas,
  ctx: canvas.getContext('2d'),
  hud: document.getElementById('hud'),
  hudLevel: document.getElementById('hud-level'),
  hudScore: document.getElementById('hud-score'),
  hudCombo: document.getElementById('hud-combo'),
  hudTimer: document.getElementById('hud-timer'),
  ordersStrip: document.getElementById('orders-strip'),
  eventBanner: document.getElementById('event-banner'),
  eventIcon: document.getElementById('event-icon'),
  eventText: document.getElementById('event-text'),
  btnMute: document.getElementById('btn-mute'),
  joystickZone: document.getElementById('joystick-zone'),
  floatingJoy: document.getElementById('floating-joy'),
  joyKnob: document.getElementById('joy-knob'),
  btnAct: document.getElementById('btn-act'),
  actLabel: document.getElementById('act-label'),
  btnToss: document.getElementById('btn-toss'),
  btnDash: document.getElementById('btn-dash'),
  btnSwap: document.getElementById('btn-swap'),
  swapIcon: document.getElementById('swap-icon'),
  swapLabel: document.getElementById('swap-label'),
  mainStageEl: document.getElementById('main-stage'),
  rightControlsEl: document.getElementById('right-controls'),
  titleOverlay: document.getElementById('title-overlay'),
  coopOverlay: document.getElementById('coop-overlay'),
  summaryOverlay: document.getElementById('summary-overlay'),
  levelListEl: document.getElementById('level-list')
};

// =========================================================================
// VIEWPORT / LAYOUT METRICS
// =========================================================================
export const layout = {
  isPortrait: false,
  shellW: window.innerWidth,
  shellH: window.innerHeight,
  stageW: window.innerWidth,
  stageH: Math.max(200, window.innerHeight - HUD_HEIGHT),
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  scale: 1,
  offsetX: 0,
  offsetY: 0
};

// =========================================================================
// GAME STATE & ENTITIES
// =========================================================================
export const game = {
  state: 'TITLE', // TITLE | PLAYING | SUMMARY
  selectedLevelIdx: 0,
  level: LEVELS[0],
  levelStars: [0, 0, 0],
  shiftTimer: SHIFT_DURATION,
  score: 0,
  ordersServed: 0,
  streak: 0,
  bestStreak: 0,
  totalTime: 0,
  screenShake: 0,
  bannerTimer: 0,
  activeChefIdx: 0, // 0 = Mochi (Calico), 1 = Biscuit (Black Cat)
  chefs: [],
  stations: [],
  orders: [],
  nextOrderId: 1,
  orderSpawnTimer: 1.6,
  dirtyReturnTimers: [],
  tossedItems: [],
  particles: [],
  popups: [],
  spills: [],
  spillTimer: 7.0,
  bellBounce: [0, 0]
};

export const stars = Array.from({ length: 34 }, () => ({
  x: Math.random() * WORLD_W,
  y: 6 + Math.random() * 44,
  r: 0.8 + Math.random() * 1.4,
  ph: Math.random() * Math.PI * 2
}));

export const clouds = [
  { x: 110, y: 24, w: 96, spd: 8 },
  { x: 460, y: 18, w: 120, spd: 6 },
  { x: 780, y: 28, w: 88, spd: 9 }
];

export const patrons = [
  { x: 4.5 * TILE, y: 0.72 * TILE, variant: 'tuxedo', heartTimer: 0 },
  { x: 5.5 * TILE, y: 0.72 * TILE, variant: 'calico', heartTimer: 0 }
];

export const roomba = {
  x: 7.0 * TILE, y: 4.5 * TILE,
  vx: 0, vy: 0,
  impulseX: 0, impulseY: 0,
  r: 20, angle: 0, spin: 0, spinBoost: 0,
  item: null, mode: 'PATROL',
  patrolDir: 1,
  ferryTargetIdx: 1,
  turboTimer: 0,
  ledBlink: 0,
  bumpCooldown: 0
};

export const laser = { active: false, x: 450, y: 260, tx: 300, ty: 300, timer: 0, cooldown: 14, trail: [] };
export const kitten = { active: false, x: 450, y: 200, stationId: null, timer: 0, maxTimer: 9.0, cooldown: 18 };

// =========================================================================
// SHARED FEEDBACK & HUD HELPERS
// =========================================================================
export function spawnParticles(x, y, color, count, speed, size) {
  const cnt = count || 10, spdMax = speed || 130, sz = size || 3.5;
  for (let i = 0; i < cnt; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * spdMax;
    game.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 18,
      color,
      size: sz * (0.6 + Math.random() * 0.8),
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65
    });
  }
}

export function addPopup(x, y, text, color, scaleVal) {
  game.popups.push({
    x, y, text,
    color: color || '#fcd34d',
    scale: scaleVal || 1,
    life: 0.95,
    maxLife: 0.95
  });
}

export function showBanner(icon, text, dur) {
  dom.eventIcon.textContent = icon;
  dom.eventText.textContent = text;
  dom.eventBanner.classList.add('visible');
  game.bannerTimer = dur || 3.2;
}

export function updateHUD() {
  dom.hudLevel.textContent = 'Lv ' + (game.selectedLevelIdx + 1);
  dom.hudScore.textContent = '$' + game.score;
  const m = Math.floor(game.shiftTimer / 60);
  const s = Math.floor(game.shiftTimer % 60);
  dom.hudTimer.textContent = m + ':' + String(s).padStart(2, '0');
  dom.hudTimer.classList.toggle('urgent', game.shiftTimer <= 20);

  if (game.streak >= 2) {
    dom.hudCombo.textContent = 'x' + game.streak;
    dom.hudCombo.classList.add('active');
    dom.hudCombo.classList.toggle('fever', game.streak >= 3);
  } else {
    dom.hudCombo.classList.remove('active', 'fever');
  }
}
