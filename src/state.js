import { TILE, SKY_H, WORLD_W, SHIFT_DURATION, HUD_HEIGHT, MAX_STREAK_MULT, LEVELS, rowToY } from './levels.js';
import { getIconSVG } from './icons.js';

// =========================================================================
// 360° ANGLE HELPERS
// =========================================================================
export function normalizeAngle(a) {
  let out = a % (Math.PI * 2);
  if (out > Math.PI) out -= Math.PI * 2;
  if (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function lerpAngle(from, to, t) {
  const diff = normalizeAngle(to - from);
  return normalizeAngle(from + diff * Math.max(0, Math.min(1, t)));
}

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
  levelStars: [0, 0, 0, 0],
  shiftTimer: SHIFT_DURATION,
  score: 0,
  ordersServed: 0,
  streak: 0,
  bestStreak: 0,
  feverTimer: 0,
  totalTime: 0,
  screenShake: 0,
  bannerTimer: 0,
  bannerIconKey: 'sparkle',
  introTimer: 0,
  introBeat: '',
  timesUpTimer: 0,
  lastCountdownSec: 11,
  activeChefIdx: 0, // 0 = Ofelia (Calico), 1 = Stella (Black Cat)
  chefs: [],
  stations: [],
  orders: [],
  nextOrderId: 1,
  orderSpawnTimer: 1.6,
  dirtyReturnTimers: [],
  tossedItems: [],
  floorItems: [],
  particles: [],
  popups: [],
  spills: [],
  spillTimer: 7.0,
  bellBounce: [0, 0]
};

export const MAX_PARTICLES = 140;

export const stars = Array.from({ length: 34 }, (_, i) => {
  const depth = i % 3 === 0 ? 0.35 : (i % 3 === 1 ? 0.65 : 1.0);
  return {
    x: Math.random() * WORLD_W,
    y: 4 + Math.random() * (SKY_H - 12),
    r: (0.65 + Math.random() * 1.0) * (0.75 + depth * 0.35),
    ph: Math.random() * Math.PI * 2,
    depth,
    bright: i % 7 === 0
  };
});

export const clouds = [
  { x: 80,  y: 19, w: 96,  h: 8.5, spd: 4.5, layer: 0 },
  { x: 320, y: 13, w: 112, h: 9.0, spd: 3.5, layer: 0 },
  { x: 560, y: 18, w: 88,  h: 8.0, spd: 5.0, layer: 0 },
  { x: 180, y: 23, w: 74,  h: 7.0, spd: 9.5, layer: 1 },
  { x: 450, y: 15, w: 92,  h: 8.0, spd: 8.0, layer: 1 },
  { x: 650, y: 22, w: 68,  h: 7.0, spd: 10.5, layer: 1 }
];

export const PATRON_BREEDS = [
  'tabby',        // Orange Tabby with stripes
  'siamese',      // Siamese with dark ears & face mask
  'tuxedo',       // Tuxedo cat
  'russian_blue', // Russian Blue
  'tortie',       // Tortoiseshell
  'persian'       // White Persian
];

export const patrons = [
  { x: 2.5 * TILE, y: SKY_H - 12, variant: 'tabby', heartTimer: 0, bobPhase: 0.2 },
  { x: 3.5 * TILE, y: SKY_H - 12, variant: 'siamese', heartTimer: 0, bobPhase: 1.9 }
];

export const roomba = {
  x: 6.0 * TILE, y: rowToY(4.5),
  vx: 0, vy: 0,
  impulseX: 0, impulseY: 0,
  r: 20, angle: 0, visualAngle: 0, spin: 0, spinBoost: 0,
  item: null, mode: 'PATROL',
  patrolDir: 1,
  ferryTargetIdx: 1,
  turboTimer: 0,
  ledBlink: 0,
  bumpCooldown: 0,
  boopSquash: 0,
  boopWave: 0,
  dustSpawnTimer: 4.5,
  targetMess: null
};

export const laser = { active: false, x: 408, y: 210, tx: 260, ty: 260, timer: 0, cooldown: 14, trail: [] };
export const kitten = { active: false, x: 408, y: 180, stationId: null, timer: 0, maxTimer: 9.0, cooldown: 18 };

export const weather = {
  mode: 'CLEAR', // CLEAR | WIND_GUST | LIGHT_RAIN
  timer: 0,
  duration: 15,
  eventsLeft: 0,
  nextEventTimer: 26,
  nextMode: 'WIND_GUST',
  windDir: 1,
  windX: 0,
  windY: 0,
  streaks: [],
  leaves: [],
  drops: [],
  splashes: []
};

export const raccoon = {
  id: 1,
  active: false,
  phase: 'TELEGRAPH', // TELEGRAPH | DECOY_PEEK | CLIMB_IN | STEALING | BRIBED | ESCAPE
  x: -36,
  y: rowToY(4.5),
  entryX: -24,
  entryY: rowToY(4.5),
  exitX: -48,
  exitY: rowToY(4.5),
  targetX: 0,
  targetY: 0,
  targetStationId: null,
  targetFloorIdx: -1,
  stealTimer: 0,
  stealDuration: 2.5,
  telegraphTimer: 0,
  bribeTimer: 0,
  escapeTimer: 0,
  escapeDuration: 3.0,
  scuffCount: 0,
  scuffResetTimer: 0,
  stolenItem: null,
  bribeItem: null,
  scared: false,
  isDecoy: false,
  cooldown: 22,
  facingX: 1,
  animT: 0,
  hopZ: 0
};

// Up to 2 concurrent raccoons for Shift 9-11 double raids (index 0 mirrors legacy raccoon export)
export const raccoons = [raccoon];

export function resetWeather(hasEvents) {
  weather.mode = 'CLEAR';
  weather.timer = 0;
  weather.eventsLeft = hasEvents ? 2 : 0;
  weather.nextEventTimer = 14 + Math.random() * 6;
  weather.nextMode = Math.random() < 0.5 ? 'WIND_GUST' : 'LIGHT_RAIN';
  weather.windDir = 1;
  weather.windX = 0;
  weather.windY = 0;
  weather.streaks = [];
  weather.leaves = [];
  weather.drops = [];
  weather.splashes = [];
}

export function resetRaccoon() {
  raccoon.active = false;
  raccoon.phase = 'TELEGRAPH';
  raccoon.stolenItem = null;
  raccoon.bribeItem = null;
  raccoon.targetStationId = null;
  raccoon.targetFloorIdx = -1;
  raccoon.stealTimer = 0;
  raccoon.telegraphTimer = 0;
  raccoon.bribeTimer = 0;
  raccoon.escapeTimer = 0;
  raccoon.scuffCount = 0;
  raccoon.scuffResetTimer = 0;
  raccoon.scared = false;
  raccoon.isDecoy = false;
  const rcCfg = (game.level && game.level.raccoonConfig) || {};
  raccoon.cooldown = Math.min(20, (rcCfg.baseCooldown || 22) * 0.62);
  raccoon.animT = 0;
  raccoon.hopZ = 0;
  raccoons.length = 1;
  raccoons[0] = raccoon;
  game.trashClutter = 0;
  game.secondRaccoonCooldown = 26;
}

// =========================================================================
// SHARED FEEDBACK & HUD HELPERS (60FPS MOBILE PARTICLE CAP)
// =========================================================================
export function addShake(amount) {
  game.screenShake = Math.min(7, Math.max(game.screenShake, amount));
}

export function pushParticle(p, isAmbient = false) {
  if (game.particles.length >= MAX_PARTICLES) {
    if (isAmbient) return false;
    // Evict oldest ambient particle first, or oldest overall for crisp feedback bursts
    const ambIdx = game.particles.findIndex(item => item.ambient);
    game.particles.splice(ambIdx !== -1 ? ambIdx : 0, 1);
  }
  game.particles.push(p);
  return true;
}

export function spawnParticles(x, y, color, count, speed, size, opts) {
  const o = opts || {};
  const cnt = count || 10;
  const spdMax = speed || 130;
  const sz = size || 3.5;
  const kind = o.kind || 'dot';
  const gravity = o.gravity || 0;
  const drag = o.drag || 0;
  const grow = o.grow || 0;
  const upBias = o.upBias !== undefined ? o.upBias : 18;
  const lifeMin = o.lifeMin !== undefined ? o.lifeMin : 0.35;
  const lifeVar = o.lifeVar !== undefined ? o.lifeVar : 0.3;
  const ambient = Boolean(o.ambient);

  for (let i = 0; i < cnt; i++) {
    const ang = o.dir !== undefined
      ? o.dir + (Math.random() - 0.5) * (o.spread !== undefined ? o.spread : Math.PI * 2)
      : Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * spdMax;
    const life = lifeMin + Math.random() * lifeVar;
    pushParticle({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - upBias,
      color,
      size: sz * (0.6 + Math.random() * 0.8),
      life,
      maxLife: life,
      kind,
      gravity,
      drag,
      grow,
      spin: Math.random() * Math.PI * 2,
      spinVel: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 8),
      ambient
    }, ambient);
  }
}

export function spawnServeBurst(x, y, isBig) {
  const coinCount = isBig ? 9 : 5;
  for (let i = 0; i < coinCount; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
    const spd = 85 + Math.random() * (isBig ? 110 : 75);
    const life = 0.65 + Math.random() * 0.35;
    pushParticle({
      x: x + (Math.random() - 0.5) * 18,
      y: y - 4,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      color: i % 3 === 0 ? '#fde047' : '#f59e0b',
      size: isBig ? 6.2 : 5.4,
      life,
      maxLife: life,
      kind: 'coin',
      gravity: 340,
      drag: 1.4,
      grow: 0,
      spin: Math.random() * Math.PI * 2,
      spinVel: 10 + Math.random() * 8,
      ambient: false
    });
  }
  spawnParticles(x, y - 6, '#fef9c3', isBig ? 10 : 6, 130, isBig ? 6.5 : 5.2, {
    kind: 'sparkle',
    upBias: 36,
    drag: 2.2,
    lifeMin: 0.4,
    lifeVar: 0.3
  });
}

export function addPopup(x, y, text, color, scaleVal, icon) {
  game.popups.push({
    x, y, text: text == null ? '' : String(text),
    color: color || '#fcd34d',
    scale: scaleVal || 1,
    icon: icon || null,
    life: 0.95,
    maxLife: 0.95
  });
}

export function showBanner(icon, text, dur) {
  const key = (typeof icon === 'string' && /^[a-zA-Z]+$/.test(icon)) ? icon : 'sparkle';
  game.bannerIconKey = key;
  dom.eventIcon.innerHTML = getIconSVG(key, 16);
  dom.eventText.textContent = text;
  dom.eventBanner.classList.add('visible');
  game.bannerTimer = dur || 3.2;
}

export function updateHUD() {
  dom.hudLevel.textContent = '#' + (game.selectedLevelIdx + 1);
  dom.hudScore.textContent = '$' + game.score;
  const dispSec = game.shiftTimer <= 0 ? 0 : Math.ceil(game.shiftTimer);
  const m = Math.floor(dispSec / 60);
  const s = dispSec % 60;
  dom.hudTimer.textContent = m + ':' + String(s).padStart(2, '0');
  const isCritical = game.state === 'PLAYING' && game.shiftTimer > 0 && game.shiftTimer <= 10;
  dom.hudTimer.classList.toggle('critical', isCritical);
  dom.hudTimer.classList.toggle('urgent', !isCritical && game.shiftTimer > 0 && game.shiftTimer <= 20);

  const mult = Math.min(MAX_STREAK_MULT, Math.max(1, game.streak));
  if (game.feverTimer > 0) {
    dom.hudCombo.innerHTML = getIconSVG('fever', 12) + '<span>x' + mult + ' · ' + Math.ceil(game.feverTimer) + 's</span>';
    dom.hudCombo.classList.add('active', 'fever');
  } else if (game.streak >= 2) {
    dom.hudCombo.textContent = 'x' + mult;
    dom.hudCombo.classList.add('active');
    dom.hudCombo.classList.remove('fever');
  } else {
    dom.hudCombo.classList.remove('active', 'fever');
  }
}
