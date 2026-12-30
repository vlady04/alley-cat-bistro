import {
  TILE, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, WORLD_H, rowToY, SHIFT_DURATION,
  FEVER_DURATION, FEVER_SPEED_MULT, FEVER_TIP_MULT,
  VIP_TIME_MULT, VIP_TIP_MULT, MAX_STREAK_MULT,
  ITEM_META, RECIPES, LEVELS
} from './levels.js';
import { sfx, vibrate } from './audio.js';
import {
  dom, layout, game, clouds, patrons, PATRON_BREEDS, roomba, laser, kitten, weather, raccoon,
  resetWeather, resetRaccoon, lerpAngle,
  spawnParticles, pushParticle, spawnServeBurst, addShake, addPopup, showBanner, updateHUD
} from './state.js';
import { getIconSVG, renderStarsHTML } from './icons.js';
import {
  setGameState, getLocalMoveVector, enterFullscreenAndLock,
  toggleFullscreenAndLock, updateLayoutAndCanvas, initInput
} from './input.js';
import {
  makeStation, buildBistro, findTargetStation, resolveCircleRect,
  drawTwilightSkyAndPatrons, drawTerraceWings, drawWoodDeck, drawItemIcon,
  drawStations, drawChopPrompts, drawStringLights, drawAimReticle,
  drawWeatherEffects, drawWeatherIndicator, drawRaccoon
} from './kitchen.js';
import { getMiniChibiSVG, createChef, drawChef } from './cats.js';
import {
  resetRoomba, isRoombaTargeted, getRoombaActionLabel,
  handleRoombaAct, updateRoomba, drawRoomba
} from './roomba.js';

function setChefFacingAngle(chef, angle) {
  if (!chef || !Number.isFinite(angle)) return;
  chef.facingAngle = angle;
  chef.facingX = Math.cos(angle);
  chef.facingY = Math.sin(angle);
}

// =========================================================================
// LAZY-LOADED 2-PHONE CO-OP BRIDGE (NULL IN OFFLINE SOLO MODE)
// =========================================================================
const COOP_SYNC_INTERVAL = 1 / 25;   // 25Hz Host lean snapshots
const COOP_INPUT_INTERVAL = 1 / 30;  // 30Hz Guest inputs
let coopMod = null;
let coopRole = null; // 'host' (P1 Ofelia) | 'guest' (P2 Stella) | null
let coopSyncAccum = 0;
let coopInputAccum = 0;
let lastSentP2 = { x: 0, y: 0 };
let guestPrevScore = 0;
let guestPrevServed = 0;
let guestPrevBanner = '';
let guestTargetChefs = null;
let guestReconcilePos = null; // { x, y } soft pull target for Guest's predicted chef (6–48px drift)
let guestTargetRoomba = null;
let guestTargetRaccoon = null;
let nextTossId = 1;
let guestActionSeq = 0;
let hostLastGuestAq = 0;
const pendingGuestActions = new Map(); // seq -> { type, stationId, expiresAt }
const coopStationById = new Map();     // reused across snapshots to avoid per-frame allocations
let summaryActionLocked = false;
const ACTION_BUFFER_MS = 130;
const actionBuffer = { type: null, opts: null, expiresAt: 0 };
let patronBreedCursor = 2;

function rotatePatronBreed(slotIdx) {
  const p = patrons[slotIdx];
  if (!p) return;
  const next = PATRON_BREEDS[patronBreedCursor % PATRON_BREEDS.length];
  patronBreedCursor++;
  p.variant = next;
}

function isCoopRemoteConnected() {
  return Boolean(coopMod && coopMod.coopSession && coopMod.coopSession.remoteConnected);
}

function updateCoopPingBadge(ms) {
  let el = document.getElementById('hud-ping');
  if (!el) {
    if (typeof ms !== 'number') return;
    const btnCoop = document.getElementById('btn-coop');
    if (!btnCoop || !btnCoop.parentElement) return;
    el = document.createElement('div');
    el.id = 'hud-ping';
    el.className = 'hud-pill static';
    el.style.cssText = 'font-size:9.5px;padding:1px 5px;height:22px;min-width:38px;justify-content:center;border-radius:6px;letter-spacing:0.2px;';
    btnCoop.parentElement.insertBefore(el, btnCoop);
  }
  if (!coopRole || typeof ms !== 'number' || !Number.isFinite(ms)) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'flex';
  el.textContent = ms + 'ms';
  if (ms < 65) {
    el.style.color = '#86efac';
    el.style.borderColor = 'rgba(74, 222, 128, 0.55)';
  } else if (ms <= 130) {
    el.style.color = '#fde68a';
    el.style.borderColor = 'rgba(251, 191, 36, 0.55)';
  } else {
    el.style.color = '#fda4af';
    el.style.borderColor = 'rgba(244, 63, 94, 0.6)';
  }
}

function updateCoopHudBadge() {
  const btn = document.getElementById('btn-coop');
  if (!btn) return;
  const label = coopRole === 'host' ? 'P1' : (coopRole === 'guest' ? 'P2' : '2P');
  btn.innerHTML = getIconSVG('coop', 14) + '<span>' + label + '</span>';
  if (!coopRole) updateCoopPingBadge(null);
}

// =========================================================================
// UI HELPERS
// =========================================================================
const STARS_STORAGE_KEY = 'acb_level_stars_v1';

function loadSavedStars() {
  try {
    const raw = window.localStorage && window.localStorage.getItem(STARS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (let i = 0; i < LEVELS.length; i++) {
        const val = Number(parsed[i]) || 0;
        game.levelStars[i] = Math.max(0, Math.min(3, Math.floor(val)));
      }
    }
  } catch (_) {}
}

function saveStars() {
  try {
    if (window.localStorage) {
      window.localStorage.setItem(STARS_STORAGE_KEY, JSON.stringify(game.levelStars));
    }
  } catch (_) {}
}

const RECIPE_TUTORIAL_STEPS = {
  salmon: [
    { icon: 'salmon_raw', label: 'Salmon' },
    { icon: 'chop', label: 'Chop' },
    { icon: 'cook', label: 'Grill' },
    { icon: 'plate', label: 'Plate' },
    { icon: 'serve', label: 'Serve' }
  ],
  tartare: [
    { icon: 'tuna_raw', label: 'Tuna' },
    { icon: 'chop', label: 'Chop' },
    { icon: 'herb', label: '+Herb' },
    { icon: 'plate', label: 'Plate' },
    { icon: 'serve', label: 'Serve' }
  ],
  milk: [
    { icon: 'milk_cup', label: 'Saucer' },
    { icon: 'steam', label: 'Steam' },
    { icon: 'serve', label: 'Serve' }
  ]
};

const levelSelectOverlay = document.getElementById('level-select-overlay');
const levelGridEl = document.getElementById('level-grid');
const briefingOverlay = document.getElementById('briefing-overlay');

function showMenuOverlay(which) {
  dom.titleOverlay.classList.toggle('hidden', which !== 'title');
  if (levelSelectOverlay) levelSelectOverlay.classList.toggle('hidden', which !== 'levels');
  if (briefingOverlay) briefingOverlay.classList.toggle('hidden', which !== 'briefing');
  dom.summaryOverlay.classList.add('hidden');
}

function updateSwapBadge() {
  if (!dom.btnSwap) return;
  // Hide solo swap pill during 2P Co-op
  if (coopRole) {
    dom.btnSwap.classList.add('hidden');
    return;
  }
  dom.btnSwap.classList.remove('hidden', 'coop-locked');
  dom.btnSwap.disabled = false;
  if (game.activeChefIdx === 0) {
    dom.btnSwap.classList.add('is-ofelia');
    dom.btnSwap.classList.remove('is-stella');
    dom.btnSwap.title = 'Active: Ofelia — Tap to switch to Stella (Tab)';
    if (dom.swapIcon) dom.swapIcon.innerHTML = getMiniChibiSVG(false);
    if (dom.swapLabel) dom.swapLabel.textContent = '⇄ STELLA';
  } else {
    dom.btnSwap.classList.add('is-stella');
    dom.btnSwap.classList.remove('is-ofelia');
    dom.btnSwap.title = 'Active: Stella — Tap to switch to Ofelia (Tab)';
    if (dom.swapIcon) dom.swapIcon.innerHTML = getMiniChibiSVG(true);
    if (dom.swapLabel) dom.swapLabel.textContent = '⇄ OFELIA';
  }
}

function renderOrdersDOM() {
  dom.ordersStrip.innerHTML = '';
  for (const o of game.orders) {
    const rec = RECIPES[o.recipeId];
    const div = document.createElement('div');
    div.className = 'ticket' + (o.vip ? ' vip' : '') + (laser.active ? ' mesmerized' : '');
    div.id = 'ord-' + o.id;
    if (o.vip) {
      div.style.border = '1.5px solid #f59e0b';
      div.style.boxShadow = '0 0 10px rgba(251, 191, 36, 0.72)';
    }
    const priceLabel = o.vip
      ? getIconSVG('crown', 10) + '<span>$' + (rec.price * VIP_TIP_MULT) + '</span>'
      : '<span>$' + rec.price + '</span>';
    const subLabel = o.vip ? 'VIP 2x • ' + rec.sub : rec.sub;
    const initPct = Math.max(0, (o.timeLeft / o.maxTime) * 100);
    div.innerHTML =
      '<div class="ticket-head"><span class="ticket-title">' + getIconSVG(o.recipeId, 12) + '<span>' + rec.name + '</span></span><span class="ticket-price">' + priceLabel + '</span></div>' +
      '<div class="ticket-sub">' + subLabel + '</div>' +
      '<div class="ticket-bar-bg"><div class="ticket-bar-fill" style="width:' + initPct + '%"></div></div>';
    dom.ordersStrip.appendChild(div);
  }
}

function updateOrderBarsDOM() {
  for (const o of game.orders) {
    const el = document.getElementById('ord-' + o.id);
    if (!el) continue;
    el.classList.toggle('mesmerized', laser.active);
    if (o.vip && !laser.active) {
      el.style.borderColor = '#f59e0b';
      el.style.boxShadow = '0 0 10px rgba(251, 191, 36, 0.72)';
    }
    const fill = el.querySelector('.ticket-bar-fill');
    const pct = Math.max(0, Math.min(100, (o.timeLeft / o.maxTime) * 100));
    fill.style.width = pct + '%';
    if (pct < 30) {
      fill.style.background = 'linear-gradient(90deg, #dc2626 0%, #ef4444 100%)';
    } else if (pct < 60) {
      fill.style.background = 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)';
    } else {
      fill.style.background = o.vip
        ? 'linear-gradient(90deg, #eab308 0%, #fde047 100%)'
        : 'linear-gradient(90deg, #059669 0%, #10b981 100%)';
    }
  }
}

function renderLevels() {
  if (!levelGridEl) return;
  levelGridEl.innerHTML = '';
  LEVELS.forEach((lv, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'level-card' + (idx === game.selectedLevelIdx ? ' selected' : '');
    const st = game.levelStars[idx] || 0;
    const recipeIcons = lv.recipes.map(id => getIconSVG(id, 16)).join('');
    const starChip = (n, amt) =>
      '<span class="lc-target-chip">' + getIconSVG('star', 10).repeat(n) + '<span>$' + amt + '</span></span>';
    card.innerHTML =
      '<div class="lc-top">' +
        '<div>' +
          '<div class="lc-num">Shift ' + (idx + 1) + '</div>' +
          '<div class="lc-name">' + lv.name + '</div>' +
        '</div>' +
        '<div class="lc-stars">' + renderStarsHTML(st, 3, 14) + '</div>' +
      '</div>' +
      '<div class="lc-desc">' + lv.desc + '</div>' +
      '<div class="lc-bottom">' +
        '<div class="lc-targets">' + starChip(1, lv.stars[0]) + starChip(2, lv.stars[1]) + starChip(3, lv.stars[2]) + '</div>' +
        '<div class="lc-recipes">' + recipeIcons + '</div>' +
      '</div>';
    card.addEventListener('click', () => {
      sfx.unlock();
      game.selectedLevelIdx = idx;
      openBriefing(idx);
    });
    levelGridEl.appendChild(card);
  });
}

function openBriefing(lvlIdx) {
  const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, lvlIdx));
  game.selectedLevelIdx = safeIdx;
  const lv = LEVELS[safeIdx];
  const st = game.levelStars[safeIdx] || 0;

  const subEl = document.getElementById('briefing-subtitle');
  const starsEl = document.getElementById('briefing-stars');
  const targetsEl = document.getElementById('briefing-targets');
  const recipesEl = document.getElementById('briefing-recipes');
  const startBtn = document.getElementById('btn-start-shift');

  if (subEl) subEl.textContent = 'Level ' + (safeIdx + 1) + ' • ' + lv.name;
  if (starsEl) starsEl.innerHTML = renderStarsHTML(st, 3, 16);
  if (targetsEl) {
    targetsEl.innerHTML =
      '<span class="target-chip">' + getIconSVG('star', 11) + '<span>$' + lv.stars[0] + '</span></span>' +
      '<span class="target-chip">' + getIconSVG('star', 11).repeat(2) + '<span>$' + lv.stars[1] + '</span></span>' +
      '<span class="target-chip">' + getIconSVG('star', 11).repeat(3) + '<span>$' + lv.stars[2] + '</span></span>';
  }
  if (recipesEl) {
    recipesEl.innerHTML = lv.recipes.map((rId) => {
      const rec = RECIPES[rId];
      const steps = RECIPE_TUTORIAL_STEPS[rId] || [];
      if (!rec) return '';
      const flowHtml = steps.map((step, i) =>
        '<span class="rf-step">' + getIconSVG(step.icon, 13) + '<span>' + step.label + '</span></span>' +
        (i < steps.length - 1 ? '<span class="rf-arrow">→</span>' : '')
      ).join('');
      return (
        '<div class="recipe-flow-card">' +
          '<div class="rf-head">' +
            '<span class="rf-icon">' + getIconSVG(rId, 22) + '</span>' +
            '<div><div class="rf-name">' + rec.name + '</div><div class="rf-price">$' + rec.price + ' tip</div></div>' +
          '</div>' +
          '<div class="rf-steps">' + flowHtml + '</div>' +
        '</div>'
      );
    }).join('');
  }
  if (startBtn) {
    if (coopRole === 'guest') {
      startBtn.disabled = true;
      startBtn.textContent = 'WAITING FOR HOST...';
    } else {
      startBtn.disabled = false;
      startBtn.textContent = (coopRole === 'host' && isCoopRemoteConnected()) ? 'START SHIFT (2P)' : 'START SHIFT';
    }
  }
  showMenuOverlay('briefing');
}

// =========================================================================
// START / END SERVICE
// =========================================================================
function spawnOrder() {
  if (game.orders.length >= 4) return;
  const pool = game.level.recipes;
  const rId = pool[Math.floor(Math.random() * pool.length)];
  const rec = RECIPES[rId];
  const isVip = Math.random() < game.level.vipChance;
  const limit = isVip ? rec.patience * VIP_TIME_MULT : rec.patience;
  game.orders.push({
    id: game.nextOrderId++,
    recipeId: rId,
    vip: isVip,
    timeLeft: limit,
    maxTime: limit
  });
  if (isVip && game.state === 'PLAYING') {
    showBanner('crown', 'VIP CAT PATRON! 2x TIPS • HURRY!', 2.5);
  }
  renderOrdersDOM();
}

function flushCoopSnapshot() {
  if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
    coopSyncAccum = 0;
    coopMod.sendStateSync(buildCoopSnapshot());
  }
}

function startService(lvlIdx, opts) {
  sfx.unlock();

  const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, Number(lvlIdx) || 0));
  if (opts && opts.role) coopRole = opts.role;
  coopSyncAccum = 0;
  coopInputAccum = 0;
  lastSentP2 = { x: 0, y: 0 };
  guestPrevScore = 0;
  guestPrevServed = 0;
  guestPrevBanner = '';
  guestTargetChefs = null;
  guestReconcilePos = null;
  guestTargetRoomba = null;
  guestTargetRaccoon = null;
  nextTossId = 1;
  guestActionSeq = 0;
  hostLastGuestAq = 0;
  pendingGuestActions.clear();
  summaryActionLocked = false;
  actionBuffer.type = null;
  actionBuffer.opts = null;
  actionBuffer.expiresAt = 0;

  game.selectedLevelIdx = safeIdx;
  game.level = LEVELS[safeIdx];

  game.shiftTimer = SHIFT_DURATION;
  game.score = 0;
  game.ordersServed = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.feverTimer = 0;
  game.orders = [];
  game.nextOrderId = 1;
  game.orderSpawnTimer = 1.4;
  game.dirtyReturnTimers = [];
  game.tossedItems = [];
  game.floorItems = [];
  game.particles = [];
  game.popups = [];
  game.spills = [];
  game.spillTimer = 6.0;
  game.bellBounce = [0, 0];

  laser.active = false;
  laser.cooldown = 12;
  laser.trail = [];
  kitten.active = false;
  kitten.cooldown = 16;

  resetWeather(safeIdx >= 1);
  resetRaccoon();
  resetRoomba();

  if (game.level.customStations) {
    game.stations = game.level.customStations.map(st =>
      makeStation(st.id, st.type, st.col, st.row, st.stackCount !== undefined ? { stackCount: st.stackCount } : undefined)
    );
  } else {
    buildBistro();
  }
  const sp = game.level.chefSpawns || [{ x: 2.5, y: 4.5 }, { x: 9.5, y: 4.5 }];
  game.chefs = [
    createChef(0, sp[0].x * TILE, rowToY(sp[0].y)),
    createChef(1, sp[1].x * TILE, rowToY(sp[1].y))
  ];
  // Strict role locking: Guest is ALWAYS Player 2 (Stella, idx 1)
  game.activeChefIdx = coopRole === 'guest' ? 1 : 0;

  if (coopRole !== 'guest') {
    spawnOrder();
    spawnOrder();
  }

  // Unified overlay dismissal & control unlock
  showMenuOverlay('none');
  dom.summaryOverlay.classList.add('hidden');
  dom.coopOverlay.classList.add('hidden');
  dom.hud.classList.remove('dimmed');
  setGameState('PLAYING');
  updateCoopHudBadge();
  updateSwapBadge();
  updateHUD();
  renderOrdersDOM();
  updateLayoutAndCanvas();

  flushCoopSnapshot();
}

function showSummaryOverlay(st) {
  document.getElementById('sum-level').textContent = game.level.name;
  document.getElementById('sum-stars').innerHTML = renderStarsHTML(st, 3, 34);
  document.getElementById('sum-score').textContent = 'Total Tips: $' + game.score;
  document.getElementById('sum-stats').textContent = 'Orders Served: ' + game.ordersServed + ' • Best Streak: x' + Math.max(1, game.bestStreak);

  const btnPlay = document.getElementById('btn-play-again');
  const btnNext = document.getElementById('btn-next-level');
  const sumStatus = document.getElementById('sum-coop-status');
  const hasNext = game.selectedLevelIdx + 1 < LEVELS.length;

  summaryActionLocked = false;
  btnPlay.disabled = false;
  btnNext.disabled = false;
  btnPlay.classList.remove('coop-restart-pulse');
  btnNext.classList.remove('coop-restart-pulse');
  btnPlay.textContent = 'PLAY AGAIN';
  btnNext.classList.toggle('hidden', !hasNext);

  if (coopRole === 'guest') {
    sumStatus.textContent = 'Tap Play Again / Next Level to nudge Host (P1), or wait for Host to restart both phones.';
    sumStatus.className = 'coop-status-box is-waiting';
  } else if (coopRole === 'host' && isCoopRemoteConnected()) {
    sumStatus.textContent = 'Player 2 (Stella) is still connected — Play Again / Next Level restarts both phones together!';
    sumStatus.className = 'coop-status-box is-connected';
  } else {
    sumStatus.className = 'coop-status-box hidden';
  }

  dom.summaryOverlay.classList.remove('hidden');
}

function endService() {
  setGameState('SUMMARY');
  sfx.playServiceBell(true);

  let st = 0;
  if (game.score >= game.level.stars[0]) st = 1;
  if (game.score >= game.level.stars[1]) st = 2;
  if (game.score >= game.level.stars[2]) st = 3;
  if (st > game.levelStars[game.selectedLevelIdx]) {
    game.levelStars[game.selectedLevelIdx] = st;
    saveStars();
  }

  if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
    coopMod.sendGameOver({
      score: game.score,
      ordersServed: game.ordersServed,
      bestStreak: game.bestStreak,
      stars: st
    });
  }
  showSummaryOverlay(st);
}

function buildCoopSnapshot() {
  const r1 = (n) => Math.round((n || 0) * 10) / 10;
  const r2 = (n) => Math.round((n || 0) * 100) / 100;
  // Compact lean snapshot: excludes purely visual effects & static station layouts.
  // All spatial coordinates rounded to 1 decimal place; facingAngle (fa) to 2 decimals.
  const activeStations = [];
  for (const st of game.stations) {
    if (st.item || st.progress > 0 || st.burnProgress > 0 || st.stackCount > 0) {
      activeStations.push([st.id, st.item, r2(st.progress), r2(st.burnProgress), st.stackCount]);
    }
  }
  return {
    t: r1(game.shiftTimer),
    sc: game.score,
    sv: game.ordersServed,
    sk: game.streak,
    bs: game.bestStreak,
    fv: r1(game.feverTimer),
    sh: r1(game.screenShake),
    laq: hostLastGuestAq,
    bb: [r1(game.bellBounce[0]), r1(game.bellBounce[1])],
    o: game.orders.map(o => [o.id, o.recipeId, o.vip ? 1 : 0, r1(o.timeLeft), r1(o.maxTime)]),
    c: game.chefs.map(c => ({
      x: r1(c.x), y: r1(c.y), vx: r1(c.vx), vy: r1(c.vy),
      fa: r2(Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX)),
      fx: r2(c.facingX), fy: r2(c.facingY), h: c.held,
      dt: r2(c.dashTimer), wt: r2(c.workTimer), wp: r1(c.walkPhase),
      bl: c.blinking ? 1 : 0, sx: r2(c.scaleX), sy: r2(c.scaleY),
      hy: r1(c.hopY), tl: r2(c.tilt || 0)
    })),
    s: activeStations,
    rm: [
      r1(roomba.x), r1(roomba.y), r2(roomba.angle), r1(roomba.spin),
      roomba.item, roomba.mode, r1(roomba.turboTimer), r2(roomba.ledBlink)
    ],
    w: [weather.mode, r1(weather.timer), weather.windDir, Math.round(weather.windX), Math.round(weather.windY)],
    rc: raccoon.active ? [
      raccoon.phase, r1(raccoon.x), r1(raccoon.y), raccoon.facingX,
      raccoon.stolenItem, r2(raccoon.stealTimer), r2(raccoon.stealDuration),
      r1(raccoon.hopZ), r1(raccoon.animT)
    ] : null,
    ls: laser.active ? [r1(laser.x), r1(laser.y), laser.trail.map(pt => [r1(pt.x), r1(pt.y)])] : null,
    kt: kitten.active ? [r1(kitten.x), r1(kitten.y), kitten.stationId] : null,
    ti: game.tossedItems.map(it => [
      it.id || 0, it.item, r1(it.x), r1(it.y), r1(it.z),
      r2(it.angle || 0), it.ownerIdx,
      r1(it.vx || 0), r1(it.vy || 0), r1(it.vz || 0),
      r1(it.spinVel !== undefined ? it.spinVel : 10)
    ]),
    fi: game.floorItems.map(f => [f.item, r1(f.x), r1(f.y), r1(f.z)]),
    sp: game.spills.map(sp => [r1(sp.x), r1(sp.y)]),
    pv: patrons.map(p => p.variant),
    bn: game.bannerTimer > 0 ? [game.bannerIconKey || 'sparkle', dom.eventText.textContent] : null
  };
}

function applyCoopSnapshot(snap) {
  if (!snap || coopRole !== 'guest') return;

  // Prune acknowledged or expired optimistic Guest actions so stale snapshots never rubber-band
  const nowMs = performance.now();
  const ackSeq = typeof snap.laq === 'number' ? snap.laq : 0;
  let hasPendingInvAction = false;
  const protectedStations = new Set();
  for (const [seq, pa] of pendingGuestActions.entries()) {
    if (seq <= ackSeq || nowMs > pa.expiresAt) {
      pendingGuestActions.delete(seq);
    } else {
      if (pa.type === 'act' || pa.type === 'toss') hasPendingInvAction = true;
      if (pa.stationId) protectedStations.add(pa.stationId);
    }
  }

  const scoreDelta = snap.sc - guestPrevScore;
  const servedDelta = snap.sv - guestPrevServed;
  if (scoreDelta > 0 && servedDelta > 0) {
    sfx.playServiceBell(snap.sk >= 3);
    const winSt = game.stations.find(st => st.type === 'window');
    const wx = winSt ? winSt.x + TILE : 3.0 * TILE;
    const wy = winSt ? winSt.y + TILE * 0.35 : rowToY(1.35);
    spawnServeBurst(wx, wy, scoreDelta >= 60);
    addPopup(wx + 12, wy + 8, '+$' + scoreDelta, '#fde047', 1.15);
  } else if (scoreDelta > 0) {
    sfx.playCatch();
  }
  guestPrevScore = snap.sc;
  guestPrevServed = snap.sv;

  game.shiftTimer = snap.t;
  game.score = snap.sc;
  game.ordersServed = snap.sv;
  game.streak = snap.sk;
  game.bestStreak = snap.bs;
  game.feverTimer = snap.fv;
  game.screenShake = Math.max(game.screenShake, snap.sh || 0);
  if (snap.bb) { game.bellBounce[0] = snap.bb[0]; game.bellBounce[1] = snap.bb[1]; }

  if (snap.bn && snap.bn[1]) {
    if (snap.bn[1] !== guestPrevBanner) {
      guestPrevBanner = snap.bn[1];
      showBanner(snap.bn[0] || 'sparkle', snap.bn[1], 2.8);
    }
  } else {
    guestPrevBanner = '';
  }

  // Orders DOM: rebuild only when order IDs/VIP flags change
  const prevSig = game.orders.map(o => o.id + ':' + (o.vip ? 1 : 0)).join(',');
  const nextOrders = (snap.o || []).map(o => ({
    id: o[0], recipeId: o[1], vip: Boolean(o[2]), timeLeft: o[3], maxTime: o[4]
  }));
  const nextSig = nextOrders.map(o => o.id + ':' + (o.vip ? 1 : 0)).join(',');
  game.orders = nextOrders;
  if (prevSig !== nextSig) renderOrdersDOM();
  else updateOrderBarsDOM();

  // Chefs:
  //   - Remote chefs (idx !== 1): smooth interpolation target (including shortest-angle facingAngle)
  //   - Local predicted chef (idx === 1): soft reconciliation (<6px ignore, 6–48px lerp, >48px snap)
  if (snap.c && snap.c.length >= 2) {
    const localMv = getLocalMoveVector();
    const localMoving = Math.hypot(localMv.x, localMv.y) > 0.12;
    guestTargetChefs = snap.c.map(c => ({
      x: c.x,
      y: c.y,
      fa: Number.isFinite(c.fa) ? c.fa : Math.atan2(c.fy || 1, c.fx || 0)
    }));

    for (let i = 0; i < snap.c.length; i++) {
      const sc = snap.c[i];
      const c = game.chefs[i];
      if (!c) continue;
      const targetAngle = Number.isFinite(sc.fa) ? sc.fa : Math.atan2(sc.fy || 1, sc.fx || 0);

      if (i === 1) {
        // Local Guest prediction reconciliation
        const drift = Math.hypot(sc.x - c.x, sc.y - c.y);
        if (drift > 48) {
          c.x = sc.x;
          c.y = sc.y;
          c.vx = sc.vx;
          c.vy = sc.vy;
          guestReconcilePos = null;
        } else if (drift >= 6) {
          guestReconcilePos = { x: sc.x, y: sc.y };
        } else {
          guestReconcilePos = null;
        }
        // Keep optimistic local held/work state until Host acknowledges pending sequence
        if (!hasPendingInvAction) {
          c.held = sc.h;
          c.workTimer = sc.wt;
        }
        c.blinking = Boolean(sc.bl);
        if (!localMoving) {
          setChefFacingAngle(c, targetAngle);
          c.walkPhase = sc.wp;
          c.hopY = sc.hy;
          c.tilt = sc.tl;
        }
        if (c.dashTimer <= 0 && sc.dt > 0) c.dashTimer = sc.dt;
      } else {
        // Remote chef (Host P1 Ofelia): smooth interpolation (angle lerps in update loop)
        if (Math.hypot(sc.x - c.x, sc.y - c.y) > 110) {
          c.x = sc.x; c.y = sc.y;
          setChefFacingAngle(c, targetAngle);
        }
        c.vx = sc.vx; c.vy = sc.vy;
        c.held = sc.h;
        c.dashTimer = sc.dt; c.workTimer = sc.wt; c.walkPhase = sc.wp;
        c.blinking = Boolean(sc.bl);
        c.scaleX = sc.sx; c.scaleY = sc.sy;
        c.hopY = sc.hy; c.tilt = sc.tl;
      }
    }
  }

  // Stations (reuse Map to avoid per-snapshot allocations; skip stations under optimistic grace)
  if (snap.s) {
    coopStationById.clear();
    for (const st of snap.s) coopStationById.set(st[0], st);
    for (const st of game.stations) {
      if (protectedStations.has(st.id)) continue;
      const ss = coopStationById.get(st.id);
      if (ss) {
        st.item = ss[1];
        st.progress = ss[2];
        st.burnProgress = ss[3];
        st.stackCount = ss[4];
      } else {
        st.item = null;
        st.progress = 0;
        st.burnProgress = 0;
        st.stackCount = 0;
      }
    }
  }

  // Roomba
  if (snap.rm) {
    const rm = snap.rm;
    guestTargetRoomba = { x: rm[0], y: rm[1], a: rm[2] };
    if (Math.hypot(rm[0] - roomba.x, rm[1] - roomba.y) > 110) {
      roomba.x = rm[0]; roomba.y = rm[1]; roomba.angle = rm[2];
    }
    roomba.spin = rm[3];
    roomba.item = rm[4];
    roomba.mode = rm[5];
    roomba.turboTimer = rm[6];
    roomba.ledBlink = rm[7];
  }

  // Weather
  if (snap.w) {
    weather.mode = snap.w[0];
    weather.timer = snap.w[1];
    weather.windDir = snap.w[2];
    weather.windX = snap.w[3];
    weather.windY = snap.w[4];
  }

  // Raccoon (smooth lerp on Guest)
  if (snap.rc) {
    const rc = snap.rc;
    const wasActive = raccoon.active;
    raccoon.active = true;
    raccoon.phase = rc[0];
    guestTargetRaccoon = { x: rc[1], y: rc[2], hz: rc[7] };
    if (!wasActive || Math.hypot(rc[1] - raccoon.x, rc[2] - raccoon.y) > 110) {
      raccoon.x = rc[1]; raccoon.y = rc[2]; raccoon.hopZ = rc[7];
    }
    raccoon.facingX = rc[3];
    raccoon.stolenItem = rc[4];
    raccoon.stealTimer = rc[5];
    raccoon.stealDuration = rc[6];
    raccoon.animT = rc[8];
  } else {
    raccoon.active = false;
    guestTargetRaccoon = null;
  }

  // Laser & Kitten
  if (snap.ls) {
    laser.active = true;
    laser.x = snap.ls[0]; laser.y = snap.ls[1];
    laser.trail = (snap.ls[2] || []).map(pt => ({ x: pt[0], y: pt[1] }));
  } else {
    laser.active = false;
    laser.trail = [];
  }
  if (snap.kt) {
    kitten.active = true;
    kitten.x = snap.kt[0]; kitten.y = snap.kt[1]; kitten.stationId = snap.kt[2];
  } else {
    kitten.active = false;
  }

  // Reconcile tossed items by ID so Guest smoothly lerps + extrapolates instead of popping
  const existingById = new Map();
  for (const prev of game.tossedItems) {
    if (prev.id) existingById.set(prev.id, prev);
  }
  game.tossedItems = (snap.ti || []).map(it => {
    const id = it[0], item = it[1], x = it[2], y = it[3], z = it[4];
    const angle = it[5], ownerIdx = it[6], vx = it[7], vy = it[8], vz = it[9], spinVel = it[10];
    const prev = id ? existingById.get(id) : null;
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 110) {
      prev.targetX = x;
      prev.targetY = y;
      prev.targetZ = z;
      prev.vx = vx || 0;
      prev.vy = vy || 0;
      prev.vz = vz || 0;
      prev.spinVel = spinVel !== undefined ? spinVel : 10;
      prev.item = item;
      prev.ownerIdx = ownerIdx;
      return prev;
    }
    return {
      id: id || 0,
      item, x, y, z,
      targetX: x, targetY: y, targetZ: z,
      angle, ownerIdx,
      vx: vx || 0, vy: vy || 0, vz: vz || 0,
      spinVel: spinVel !== undefined ? spinVel : 10
    };
  });
  game.floorItems = (snap.fi || []).map(f => ({
    item: f[0], x: f[1], y: f[2], z: f[3], vz: 0, bounce: 0
  }));
  game.spills = (snap.sp || []).map(pt => ({ x: pt[0], y: pt[1] }));
  if (snap.pv) {
    snap.pv.forEach((v, i) => { if (patrons[i] && v) patrons[i].variant = v; });
  }
  game.activeChefIdx = 1; // Always keep Guest locked to P2 Stella
}

// =========================================================================
// CATCH & DROP, WEATHER EVENTS & ALLEY RACCOON THIEVES
// =========================================================================
function dropItemToFloor(item, x, y, initialVz = 140) {
  const pt = { x, y, radius: 14 };
  for (let pass = 0; pass < 2; pass++) {
    for (const s of game.stations) resolveCircleRect(pt, s);
    pt.x = Math.max(TILE + 18, Math.min(WORLD_W - TILE - 18, pt.x));
    pt.y = Math.max(FLOOR_TOP_Y + 18, Math.min(FLOOR_BOT_Y - 18, pt.y));
  }
  game.floorItems.push({ item, x: pt.x, y: pt.y, z: 10, vz: initialVz, bounce: 0.45 });
}

function findNearbyFloorItem(chef) {
  let best = null, bestD = 50;
  for (let i = 0; i < game.floorItems.length; i++) {
    const f = game.floorItems[i];
    const d = Math.hypot(chef.x - f.x, chef.y - f.y);
    if (d < bestD) { bestD = d; best = { idx: i, item: f }; }
  }
  return best;
}

const PLATED_HOLDABLES = new Set(['plate_clean', 'plate_dirty', 'plate_tuna', 'plate_herb', 'plate_salmon', 'plate_tartare']);

function isPlatedDish(id) {
  return id === 'plate_tuna' || id === 'plate_herb' || id === 'plate_salmon' || id === 'plate_tartare';
}

function getCombineResult(a, b) {
  if (!a || !b) return null;
  if ((a === 'plate_clean' && b === 'salmon_grilled') || (b === 'plate_clean' && a === 'salmon_grilled')) return 'plate_salmon';
  if ((a === 'plate_clean' && b === 'tartare_ready') || (b === 'plate_clean' && a === 'tartare_ready')) return 'plate_tartare';
  if ((a === 'herb' && b === 'tuna_diced') || (b === 'herb' && a === 'tuna_diced')) return 'tartare_ready';
  if ((a === 'plate_clean' && b === 'tuna_diced') || (b === 'plate_clean' && a === 'tuna_diced')) return 'plate_tuna';
  if ((a === 'plate_clean' && b === 'herb') || (b === 'plate_clean' && a === 'herb')) return 'plate_herb';
  if ((a === 'plate_tuna' && b === 'herb') || (b === 'plate_tuna' && a === 'herb')) return 'plate_tartare';
  if ((a === 'plate_herb' && b === 'tuna_diced') || (b === 'plate_herb' && a === 'tuna_diced')) return 'plate_tartare';
  return null;
}

function getStationLandingFor(item, s) {
  if (!s) return null;
  if (s.type === 'chop' && !s.item && (item === 'salmon_raw' || item === 'tuna_raw')) {
    return { station: s, kind: 'good', action: 'place_chop', label: 'CHOP' };
  }
  if (s.type === 'grill' && !s.item && item === 'salmon_sliced') {
    return { station: s, kind: 'good', action: 'start_grill', label: 'GRILL' };
  }
  if (s.type === 'steam' && !s.item && item === 'milk_cup') {
    return { station: s, kind: 'good', action: 'start_steam', label: 'STEAM' };
  }
  if (s.type === 'grill' && item === 'plate_clean' && s.item === 'salmon_grilled') {
    return { station: s, kind: 'good', action: 'combine', result: 'plate_salmon', label: 'PLATE' };
  }
  if (s.type === 'counter' || s.type === 'chop') {
    const combo = getCombineResult(item, s.item);
    if (combo) {
      const label = combo === 'tartare_ready' ? 'COMBINE' : 'PLATE';
      return { station: s, kind: 'good', action: 'combine', result: combo, label };
    }
    if (!s.item) {
      return { station: s, kind: 'neutral', action: 'place', label: '' };
    }
  }
  return null;
}

function resolveStationLanding(item, tx, ty) {
  let best = null, bestD = 54;
  for (const s of game.stations) {
    const d = Math.hypot(tx - (s.x + TILE / 2), ty - (s.y + TILE / 2));
    if (d < bestD) { bestD = d; best = s; }
  }
  return getStationLandingFor(item, best);
}

function applyStationLanding(landing, item) {
  const s = landing.station;
  if (landing.action === 'place_chop' || landing.action === 'place') {
    s.item = item; s.progress = 0;
    sfx.playPop();
  } else if (landing.action === 'start_grill') {
    s.item = 'salmon_sliced'; s.progress = 0; s.burnProgress = 0;
    sfx.playSizzle();
    spawnParticles(s.x + TILE / 2, s.y + 16, '#fdba74', 7, 80, 3.0, { upBias: 28, drag: 2.2 });
    addPopup(s.x + TILE / 2, s.y + 6, 'SIZZLE!', '#fb923c', 0.95);
  } else if (landing.action === 'start_steam') {
    s.item = 'milk_cup'; s.progress = 0;
    sfx.playSteam();
    spawnParticles(s.x + TILE / 2, s.y + 16, 'rgba(255,252,245,0.82)', 6, 55, 4.2, { kind: 'steam', upBias: 32, grow: 5 });
    addPopup(s.x + TILE / 2, s.y + 6, 'STEAMING!', '#bae6fd', 0.95);
  } else if (landing.action === 'combine') {
    s.item = landing.result; s.progress = 0; s.burnProgress = 0;
    sfx.playPop();
    const isPlated = landing.result === 'plate_salmon' || landing.result === 'plate_tartare';
    spawnParticles(s.x + TILE / 2, s.y + TILE / 2, isPlated ? '#fde047' : '#34d399', 8, 95, 4.2, { kind: 'sparkle', upBias: 20, drag: 2.4 });
    addPopup(s.x + TILE / 2, s.y + 6, isPlated ? 'PLATED!' : 'COMBINED!', isPlated ? '#fde047' : '#34d399', 1.0);
  }
}

function buildArcPoints(sx, sy, tx, ty, peakZ) {
  const pts = [];
  const steps = 12;
  const windBow = weather.mode === 'WIND_GUST' ? weather.windDir * 16 : 0;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const bow = Math.sin(u * Math.PI) * windBow;
    pts.push({
      x: sx + (tx - sx) * u + bow,
      y: sy + (ty - sy) * u,
      z: 14 * (1 - u) + Math.sin(u * Math.PI) * peakZ
    });
  }
  return pts;
}

function computeAimPreview(chef) {
  if (!chef || !chef.held) return null;
  const meta = ITEM_META[chef.held];
  if (!meta || !meta.raw) return null;

  const aimAng = Number.isFinite(chef.facingAngle) ? chef.facingAngle : Math.atan2(chef.facingY, chef.facingX);
  const fx = Math.cos(aimAng), fy = Math.sin(aimAng);
  const partner = game.chefs[chef.idx === 0 ? 1 : 0];

  // 1. Direct lock on empty-handed partner chef (touching/adjacent OR forward cone)
  if (partner && !partner.held) {
    const dx = partner.x - chef.x, dy = partner.y - chef.y;
    const d = Math.hypot(dx, dy) || 1;
    const dot = (dx * fx + dy * fy) / d;
    if (d < 68 || (d < 340 && dot > 0.6)) {
      const peakZ = Math.max(26, Math.min(54, d * 0.22));
      return {
        points: buildArcPoints(chef.x, chef.y, partner.x, partner.y, peakZ),
        x: partner.x, y: partner.y,
        mode: 'catch',
        targetChefIdx: partner.idx,
        station: null,
        kind: 'good'
      };
    }
  }

  // 2. Direct lock on active Alley Raccoon Thief in forward cone
  if (raccoon.active && raccoon.phase !== 'ESCAPE') {
    const dx = raccoon.x - chef.x, dy = raccoon.y - chef.y;
    const d = Math.hypot(dx, dy) || 1;
    const dot = (dx * fx + dy * fy) / d;
    if (d < 320 && dot > 0.66) {
      const peakZ = Math.max(26, Math.min(52, d * 0.22));
      return {
        points: buildArcPoints(chef.x, chef.y, raccoon.x, raccoon.y, peakZ),
        x: raccoon.x, y: raccoon.y,
        mode: 'raccoon',
        station: null,
        kind: 'good'
      };
    }
  }

  // 3. Direct lock on empty Helper Roomba in forward cone
  if (!roomba.item) {
    const dx = roomba.x - chef.x, dy = roomba.y - chef.y;
    const d = Math.hypot(dx, dy) || 1;
    const dot = (dx * fx + dy * fy) / d;
    if (d < 290 && dot > 0.7) {
      const peakZ = Math.max(24, Math.min(48, d * 0.2));
      return {
        points: buildArcPoints(chef.x, chef.y, roomba.x, roomba.y, peakZ),
        x: roomba.x, y: roomba.y,
        mode: 'roomba',
        station: null,
        kind: 'good'
      };
    }
  }

  // 4. Check wind-drifted parabolic trajectory
  let sx = chef.x, sy = chef.y;
  let vx = fx * 370, vy = fy * 370;
  let z = 14, vz = 225;
  const points = [];
  const stepDt = 0.04;

  for (let step = 0; step < 24; step++) {
    points.push({ x: sx, y: sy, z: Math.max(0, z) });
    if (partner && !partner.held && Math.hypot(sx - partner.x, sy - partner.y) < 42) {
      return { points, x: partner.x, y: partner.y, mode: 'catch', targetChefIdx: partner.idx, station: null, kind: 'good' };
    }
    if (raccoon.active && raccoon.phase !== 'ESCAPE' && Math.hypot(sx - raccoon.x, sy - raccoon.y) < 44) {
      return { points, x: raccoon.x, y: raccoon.y, mode: 'raccoon', station: null, kind: 'good' };
    }
    vx += weather.windX * stepDt;
    vy += weather.windY * stepDt;
    sx += vx * stepDt;
    sy += vy * stepDt;
    z += vz * stepDt;
    vz -= 780 * stepDt;
    if (z <= 0) break;
  }

  points.push({ x: sx, y: sy, z: 0 });
  const landing = resolveStationLanding(chef.held, sx, sy);
  if (landing && landing.kind === 'good') {
    return {
      points: buildArcPoints(chef.x, chef.y, landing.station.x + TILE / 2, landing.station.y + TILE / 2, 46),
      x: landing.station.x + TILE / 2,
      y: landing.station.y + TILE / 2,
      mode: 'station',
      station: landing.station,
      landing,
      label: landing.label,
      kind: 'good'
    };
  }

  // 5. Generous forward-cone lock onto best valid cooking/chopping/plating station
  let bestLock = null, bestScore = Infinity;
  for (const s of game.stations) {
    const cx = s.x + TILE / 2, cy = s.y + TILE / 2;
    const dx = cx - chef.x, dy = cy - chef.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 46 || d > 310) continue;
    const dot = (dx * fx + dy * fy) / d;
    if (dot < 0.74) continue;
    const cand = getStationLandingFor(chef.held, s);
    if (cand && cand.kind === 'good') {
      const score = d * (1.6 - dot);
      if (score < bestScore) { bestScore = score; bestLock = cand; }
    }
  }
  if (bestLock) {
    const tx = bestLock.station.x + TILE / 2;
    const ty = bestLock.station.y + TILE / 2;
    const d = Math.hypot(tx - chef.x, ty - chef.y);
    return {
      points: buildArcPoints(chef.x, chef.y, tx, ty, Math.max(28, Math.min(54, d * 0.22))),
      x: tx, y: ty,
      mode: 'station',
      station: bestLock.station,
      landing: bestLock,
      label: bestLock.label,
      kind: 'good'
    };
  }

  if (landing) {
    return {
      points,
      x: landing.station.x + TILE / 2,
      y: landing.station.y + TILE / 2,
      mode: 'station',
      station: landing.station,
      landing,
      label: '',
      kind: 'neutral'
    };
  }

  const dropPt = { x: sx, y: sy, radius: 14 };
  for (let pass = 0; pass < 2; pass++) {
    for (const s of game.stations) resolveCircleRect(dropPt, s);
    dropPt.x = Math.max(TILE + 18, Math.min(WORLD_W - TILE - 18, dropPt.x));
    dropPt.y = Math.max(FLOOR_TOP_Y + 18, Math.min(FLOOR_BOT_Y - 18, dropPt.y));
  }
  return { points, x: dropPt.x, y: dropPt.y, mode: 'floor', station: null, kind: 'neutral' };
}

function updateWeather(dt) {
  if (weather.mode === 'CLEAR') {
    if (weather.eventsLeft > 0) {
      weather.nextEventTimer -= dt;
      if (weather.nextEventTimer <= 0) {
        weather.eventsLeft--;
        weather.mode = weather.nextMode;
        weather.nextMode = weather.mode === 'WIND_GUST' ? 'LIGHT_RAIN' : 'WIND_GUST';
        weather.timer = weather.duration;
        weather.nextEventTimer = 24 + Math.random() * 8;

        if (weather.mode === 'WIND_GUST') {
          weather.windDir = Math.random() < 0.5 ? 1 : -1;
          weather.windX = weather.windDir * 240;
          weather.windY = (Math.random() - 0.5) * 44;
          weather.streaks = Array.from({ length: 14 }, () => ({
            x: Math.random() * WORLD_W,
            y: Math.random() * WORLD_H,
            len: 36 + Math.random() * 38,
            spd: 340 + Math.random() * 180
          }));
          const leafColors = ['#f59e0b', '#84cc16', '#ea580c', '#fcd34d'];
          weather.leaves = Array.from({ length: 9 }, (_, i) => ({
            x: Math.random() * WORLD_W,
            y: Math.random() * WORLD_H,
            spd: 120 + Math.random() * 90,
            rot: Math.random() * Math.PI * 2,
            rotSpd: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4),
            sz: 4 + Math.random() * 2.5,
            ph: Math.random() * Math.PI * 2,
            color: leafColors[i % leafColors.length]
          }));
          sfx.playWindWhoosh();
          showBanner('wind', 'WIND GUST! STRONG CROSSWIND ' + (weather.windDir > 0 ? 'RIGHT →' : '← LEFT'), 3.2);
        } else {
          weather.windX = 0;
          weather.windY = 0;
          weather.drops = Array.from({ length: 34 }, () => ({
            x: Math.random() * WORLD_W,
            y: Math.random() * WORLD_H,
            len: 11 + Math.random() * 9,
            spd: 360 + Math.random() * 140
          }));
          weather.splashes = [];
          sfx.playRainCue();
          showBanner('rain', 'LIGHT RAIN! SLIPPERY DECK • 30% SLOWER BURN', 3.2);
        }
      }
    }
    return;
  }

  weather.timer -= dt;
  if (weather.mode === 'WIND_GUST') {
    for (const s of weather.streaks) {
      s.x += s.spd * weather.windDir * dt;
      s.y += s.spd * 0.14 * dt;
      if (weather.windDir > 0 && s.x > WORLD_W + 60) { s.x = -60; s.y = Math.random() * WORLD_H; }
      else if (weather.windDir < 0 && s.x < -60) { s.x = WORLD_W + 60; s.y = Math.random() * WORLD_H; }
    }
    for (const lv of weather.leaves) {
      lv.x += lv.spd * weather.windDir * dt;
      lv.y += (24 + Math.sin(game.totalTime * 3.5 + lv.ph) * 28) * dt;
      lv.rot += lv.rotSpd * dt;
      if (weather.windDir > 0 && lv.x > WORLD_W + 30) { lv.x = -24; lv.y = Math.random() * (WORLD_H - 40); }
      else if (weather.windDir < 0 && lv.x < -30) { lv.x = WORLD_W + 24; lv.y = Math.random() * (WORLD_H - 40); }
    }
  } else if (weather.mode === 'LIGHT_RAIN') {
    for (const d of weather.drops) {
      d.x -= 85 * dt;
      d.y += d.spd * dt;
      if (d.y > WORLD_H + 10) {
        if (weather.splashes.length < 14 && Math.random() < 0.32 && d.y > FLOOR_TOP_Y) {
          weather.splashes.push({
            x: 20 + Math.random() * (WORLD_W - 40),
            y: FLOOR_TOP_Y + 12 + Math.random() * (FLOOR_BOT_Y - FLOOR_TOP_Y - 24),
            life: 0.32,
            maxLife: 0.32
          });
        }
        d.y = -12 - Math.random() * 40;
        d.x = Math.random() * (WORLD_W + 100);
      }
    }
    for (let i = weather.splashes.length - 1; i >= 0; i--) {
      weather.splashes[i].life -= dt;
      if (weather.splashes[i].life <= 0) weather.splashes.splice(i, 1);
    }
  }

  if (weather.timer <= 0) {
    weather.mode = 'CLEAR';
    weather.timer = 0;
    weather.windX = 0;
    weather.windY = 0;
    weather.streaks = [];
    weather.leaves = [];
    weather.drops = [];
    weather.splashes = [];
  }
}

function scareRaccoon() {
  if (!raccoon.active || raccoon.phase === 'ESCAPE') return;
  if (raccoon.stolenItem) {
    dropItemToFloor(raccoon.stolenItem, raccoon.x, raccoon.y, 160);
    raccoon.stolenItem = null;
  }
  raccoon.phase = 'ESCAPE';
  raccoon.scared = true;
  raccoon.hopZ = 9;
  game.score += 15;
  sfx.playCatch();
  vibrate([10, 14, 18]);
  addShake(2.2);
  spawnParticles(raccoon.x, raccoon.y - 8, '#fde047', 10, 130, 5.2, { kind: 'sparkle', upBias: 24, drag: 2.3 });
  addPopup(raccoon.x, raccoon.y - 26, 'SHOO BONUS +$15!', '#fde047', 1.12);
  updateHUD();
}

function updateRaccoon(dt) {
  if (game.selectedLevelIdx < 1) return;

  if (!raccoon.active) {
    raccoon.cooldown -= dt;
    if (raccoon.cooldown <= 0) {
      const cands = game.stations.filter(s => s.type === 'counter' && s.item && s.item !== 'burnt' && s.item !== 'plate_clean');
      if (cands.length === 0) {
        raccoon.cooldown = 3.5;
        return;
      }
      const pick = cands[Math.floor(Math.random() * cands.length)];
      // Approach point adjacent to the counter inside walkable space
      let tx = pick.x + TILE / 2;
      let ty = pick.y + TILE + 18;
      if (pick.row >= 5) ty = pick.y - 18;
      else if (pick.row === 1) ty = pick.y + TILE + 18;
      tx = Math.max(TILE + 20, Math.min(WORLD_W - TILE - 20, tx));
      ty = Math.max(FLOOR_TOP_Y + 20, Math.min(FLOOR_BOT_Y - 20, ty));

      const fromLeft = tx < WORLD_W / 2;
      raccoon.active = true;
      raccoon.phase = 'CLIMB_IN';
      raccoon.scared = false;
      raccoon.stolenItem = null;
      raccoon.targetStationId = pick.id;
      raccoon.targetX = tx;
      raccoon.targetY = ty;
      raccoon.x = fromLeft ? -34 : WORLD_W + 34;
      raccoon.y = Math.max(FLOOR_TOP_Y + 18, Math.min(FLOOR_BOT_Y - 18, ty));
      raccoon.exitX = fromLeft ? -48 : WORLD_W + 48;
      raccoon.exitY = raccoon.y;
      raccoon.facingX = fromLeft ? 1 : -1;
      raccoon.stealTimer = 0;
      raccoon.animT = 0;
      raccoon.hopZ = 0;
      sfx.playRaccoonWarning();
      showBanner('raccoon', 'ALLEY RACCOON! SHOO IT FOR +$15!', 2.8);
    }
    return;
  }

  raccoon.animT += dt;
  if (raccoon.hopZ > 0) raccoon.hopZ = Math.max(0, raccoon.hopZ - dt * 36);

  // Chef proximity / dash counterplay
  if (raccoon.phase !== 'ESCAPE') {
    for (const c of game.chefs) {
      const triggerR = c.dashTimer > 0 ? 74 : 54;
      if (Math.hypot(c.x - raccoon.x, c.y - raccoon.y) < triggerR) {
        scareRaccoon();
        break;
      }
    }
  }

  const targetSt = game.stations.find(s => s.id === raccoon.targetStationId);

  if (raccoon.phase === 'CLIMB_IN') {
    if (!targetSt || !targetSt.item || targetSt.item === 'burnt' || targetSt.item === 'plate_clean') {
      raccoon.phase = 'ESCAPE';
      return;
    }
    const dx = raccoon.targetX - raccoon.x;
    const dy = raccoon.targetY - raccoon.y;
    const dist = Math.hypot(dx, dy) || 1;
    raccoon.facingX = dx >= 0 ? 1 : -1;
    if (dist < 10) {
      raccoon.phase = 'STEALING';
      raccoon.stealTimer = 0;
    } else {
      raccoon.x += (dx / dist) * 88 * dt;
      raccoon.y += (dy / dist) * 88 * dt;
    }
  } else if (raccoon.phase === 'STEALING') {
    if (!targetSt || !targetSt.item || targetSt.item === 'burnt' || targetSt.item === 'plate_clean') {
      raccoon.phase = 'ESCAPE';
      return;
    }
    raccoon.stealTimer += dt;
    if (raccoon.stealTimer >= raccoon.stealDuration) {
      const stolen = targetSt.item;
      targetSt.item = null;
      raccoon.stolenItem = stolen;
      raccoon.phase = 'ESCAPE';
      const meta = ITEM_META[stolen];
      const itemLabel = meta ? meta.name.toUpperCase() : 'ITEM';
      sfx.playRaccoonLaugh();
      addPopup(raccoon.x, raccoon.y - 26, '-' + itemLabel + '!', '#f06565', 1.1);
      spawnParticles(targetSt.x + TILE / 2, targetSt.y + TILE / 2, '#9ca3af', 8, 95, 3.6, { kind: 'puff', drag: 2.8 });
    }
  } else if (raccoon.phase === 'ESCAPE') {
    const dx = raccoon.exitX - raccoon.x;
    const dy = raccoon.exitY - raccoon.y;
    const dist = Math.hypot(dx, dy) || 1;
    raccoon.facingX = dx >= 0 ? 1 : -1;
    const escSpd = raccoon.scared ? 225 : 145;
    raccoon.x += (dx / dist) * escSpd * dt;
    raccoon.y += (dy / dist) * escSpd * dt;
    if (dist < 14 || raccoon.x < -42 || raccoon.x > WORLD_W + 42) {
      // Never permanently remove a plate from the kitchen economy
      if (raccoon.stolenItem && PLATED_HOLDABLES.has(raccoon.stolenItem)) {
        game.dirtyReturnTimers.push(3.5);
      }
      raccoon.active = false;
      raccoon.stolenItem = null;
      raccoon.scared = false;
      raccoon.cooldown = 25 + Math.random() * 15;
    }
  }
}

// =========================================================================
// STATION INTERACTIONS (ACT, TOSS, DASH, SWAP)
// =========================================================================
function getContextActLabel(chef) {
  if (laser.active && Math.hypot(chef.x - laser.x, chef.y - laser.y) < 58) return 'POUNCE';
  if (kitten.active && Math.hypot(chef.x - kitten.x, chef.y - kitten.y) < 64) return 'PET';
  if (raccoon.active && raccoon.phase !== 'ESCAPE' && Math.hypot(chef.x - raccoon.x, chef.y - raccoon.y) < 68) return 'SHOO';
  if (isRoombaTargeted(chef)) {
    const rLabel = getRoombaActionLabel(chef);
    if (rLabel) return rLabel;
  }
  if (!chef.held && findNearbyFloorItem(chef)) return 'GRAB';
  const s = findTargetStation(chef);
  if (!s) return 'ACT';
  if (s.type === 'window' && (chef.held === 'plate_salmon' || chef.held === 'plate_tartare' || chef.held === 'milk_warm')) return 'SERVE';
  if (s.type === 'trash' && chef.held) return isPlatedDish(chef.held) ? 'EMPTY' : 'TRASH';
  if (s.type === 'chop' && !chef.held && (s.item === 'salmon_raw' || s.item === 'tuna_raw')) return 'CHOP';
  if (s.type === 'sink' && !chef.held && s.stackCount > 0) return 'WASH';
  if (s.type === 'grill' && chef.held === 'salmon_sliced' && !s.item) return 'GRILL';
  if (s.type === 'steam' && chef.held === 'milk_cup' && !s.item) return 'STEAM';
  if (s.type === 'plate_stack' && s.stackCount > 0 && getCombineResult('plate_clean', chef.held)) return 'PLATE';
  const combo = (s.type === 'counter' || s.type === 'chop' || s.type === 'grill') ? getCombineResult(chef.held, s.item) : null;
  if (combo) return combo === 'tartare_ready' ? 'COMBINE' : 'PLATE';
  if (chef.held) return 'DROP';
  return 'GRAB';
}

function performAct(chef) {
  chef.autoStationId = null;

  // 0. Shoo Alley Raccoon if within reach (+$15)
  if (raccoon.active && raccoon.phase !== 'ESCAPE' && Math.hypot(chef.x - raccoon.x, chef.y - raccoon.y) < 68) {
    scareRaccoon();
    return;
  }

  // 1. Pounce on Stray Laser Pointer (+$15)
  if (laser.active && Math.hypot(chef.x - laser.x, chef.y - laser.y) < 58) {
    laser.active = false;
    laser.cooldown = 16;
    game.score += 15;
    sfx.playMeow();
    vibrate([12, 16, 20]);
    spawnParticles(laser.x, laser.y, '#ef4444', 14, 150, 4);
    addPopup(laser.x, laser.y - 16, 'POUNCED +$15!', '#fcd34d', 1.15);
    updateHUD();
    return;
  }

  // 2. Pet Curious Kitten (+$20 Purr Bonus)
  if (kitten.active && Math.hypot(chef.x - kitten.x, chef.y - kitten.y) < 64) {
    kitten.active = false;
    kitten.cooldown = 18;
    game.score += 20;
    sfx.playMeow();
    vibrate([12, 18, 22]);
    spawnParticles(kitten.x, kitten.y - 6, '#f472b6', 14, 140, 4);
    addPopup(kitten.x, kitten.y - 20, 'PURR BONUS +$20!', '#f472b6', 1.15);
    updateHUD();
    return;
  }

  // 3. Direct Helper Roomba Interaction (Grab, Place/Ferry, Combine, Boop Turbo)
  if (handleRoombaAct(chef)) return;

  // 3.5. Pick up dropped floor item
  if (!chef.held) {
    const floorHit = findNearbyFloorItem(chef);
    if (floorHit) {
      chef.held = floorHit.item.item;
      game.floorItems.splice(floorHit.idx, 1);
      chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80;
      sfx.playPop();
      return;
    }
  }

  const s = findTargetStation(chef);
  if (!s) return;

  // 4. Serving Pass
  if (s.type === 'window') {
    if (chef.held === 'plate_salmon' || chef.held === 'plate_tartare' || chef.held === 'milk_warm') {
      const matchIdx = game.orders.findIndex(o => RECIPES[o.recipeId].dish === chef.held);
      if (matchIdx !== -1) {
        const ord = game.orders[matchIdx];
        const rec = RECIPES[ord.recipeId];
        game.orders.splice(matchIdx, 1);
        game.ordersServed++;
        game.streak++;
        if (game.streak > game.bestStreak) game.bestStreak = game.streak;

        // Trigger 12-second RUSH HOUR FEVER on 3+ streak
        const triggeredFever = game.streak >= 3 && game.feverTimer <= 0;
        if (triggeredFever) {
          game.feverTimer = FEVER_DURATION;
          showBanner('fever', 'RUSH HOUR FEVER! 12s • FAST COOK + BONUS TIPS', 3.4);
        }

        const streakMult = Math.min(MAX_STREAK_MULT, Math.max(1, game.streak));
        const feverBonus = game.feverTimer > 0 ? FEVER_TIP_MULT : 1.0;
        const vipBonus = ord.vip ? VIP_TIP_MULT : 1.0;
        const earned = Math.round(rec.price * game.level.tipMult * streakMult * feverBonus * vipBonus);
        game.score += earned;

        if (chef.held !== 'milk_warm') game.dirtyReturnTimers.push(4.0);
        chef.held = null;
        const pSlot = s.id === 'win_1' ? 0 : 1;
        game.bellBounce[pSlot] = 1.0;
        patrons[pSlot].heartTimer = 1.4;
        setTimeout(() => { if (game.state === 'PLAYING') rotatePatronBreed(pSlot); }, 1100);

        if (ord.vip) {
          sfx.playVipChime();
          if (triggeredFever) sfx.playFeverStart();
        } else if (triggeredFever) {
          sfx.playFeverStart();
        } else {
          sfx.playServiceBell(game.streak >= 3 || game.feverTimer > 0);
        }
        vibrate([14, 18, 24]);
        const isHighValue = ord.vip || earned >= 50 || game.streak >= 3 || triggeredFever;
        spawnServeBurst(s.x + TILE / 2, s.y + TILE / 2 - 4, isHighValue);
        spawnParticles(s.x + TILE / 2, s.y + TILE / 2, ord.vip ? '#fde047' : '#fcd34d', isHighValue ? 14 : 8, 155, 3.8);
        if (isHighValue) addShake(ord.vip || triggeredFever ? 4.0 : 2.8);
        chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -95;
        const label = ord.vip ? 'VIP +$' + earned + '!' : (triggeredFever ? 'FEVER +$' + earned + '!' : '+$' + earned + '!');
        addPopup(s.x + TILE / 2, s.y + 8, label, ord.vip ? '#fde047' : (triggeredFever ? '#fb923c' : '#fcd34d'), isHighValue ? 1.35 : 1.2);
        if (game.orders.length < 2) spawnOrder();
        updateHUD();
        renderOrdersDOM();
      } else {
        chef.scaleX = 1.1; chef.scaleY = 0.92;
        const msg = game.orders.length === 0 ? 'NO ORDERS' : 'CHECK ORDER';
        addPopup(s.x + TILE / 2, s.y + 8, msg, '#f06565', 1.0);
      }
    } else if (!chef.held) {
      addPopup(s.x + TILE / 2, s.y + 8, 'GRAB A DISH', '#fde68a', 0.95);
    } else {
      chef.scaleX = 1.08; chef.scaleY = 0.93;
      addPopup(s.x + TILE / 2, s.y + 8, 'PLATE FIRST!', '#fbbf24', 0.95);
    }
    return;
  }

  // 5. Trash (empty plated dishes back to plate_clean so plates are never lost)
  if (s.type === 'trash') {
    if (chef.held && chef.held !== 'plate_clean' && chef.held !== 'plate_dirty') {
      chef.held = isPlatedDish(chef.held) ? 'plate_clean' : null;
      chef.scaleX = 1.12; chef.scaleY = 0.9;
      sfx.playPop();
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#94a3b8', 8, 90, 3.2, { kind: 'puff', drag: 3.0 });
    }
    return;
  }

  // 6. Ingredient Bins
  if (s.type === 'salmon_bin' && !chef.held) { chef.held = 'salmon_raw'; chef.scaleX = 0.88; chef.scaleY = 1.16; chef.hopVy = -85; sfx.playPop(); return; }
  if (s.type === 'tuna_bin' && !chef.held) { chef.held = 'tuna_raw'; chef.scaleX = 0.88; chef.scaleY = 1.16; chef.hopVy = -85; sfx.playPop(); return; }
  if (s.type === 'herb_bin' && !chef.held) { chef.held = 'herb'; chef.scaleX = 0.88; chef.scaleY = 1.16; chef.hopVy = -85; sfx.playPop(); return; }
  if (s.type === 'milk_bin' && !chef.held) { chef.held = 'milk_cup'; chef.scaleX = 0.88; chef.scaleY = 1.16; chef.hopVy = -85; sfx.playPop(); return; }

  // 7. Plates & Dirty Return (also allows direct plating onto chef's held item)
  if (s.type === 'plate_stack') {
    if (!chef.held && s.stackCount > 0) {
      s.stackCount--; chef.held = 'plate_clean'; chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80; sfx.playPop();
    } else if (chef.held === 'plate_clean') {
      s.stackCount++; chef.held = null; chef.scaleX = 1.12; chef.scaleY = 0.9; sfx.playPop();
    } else if (s.stackCount > 0) {
      const plated = getCombineResult('plate_clean', chef.held);
      if (plated) {
        s.stackCount--; chef.held = plated; chef.scaleX = 0.88; chef.scaleY = 1.16; chef.hopVy = -85;
        sfx.playPop();
        spawnParticles(s.x + TILE / 2, s.y + 16, '#fde047', 6, 90, 4.0, { kind: 'sparkle', upBias: 20, drag: 2.4 });
      }
    }
    return;
  }
  if (s.type === 'plate_return') {
    if (!chef.held && s.stackCount > 0) { s.stackCount--; chef.held = 'plate_dirty'; chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80; sfx.playPop(); }
    return;
  }

  // 8. Wash Sink
  if (s.type === 'sink') {
    if (chef.held === 'plate_dirty') {
      s.stackCount++; chef.held = null; chef.scaleX = 1.12; chef.scaleY = 0.9; sfx.playBubble(); return;
    }
    if (!chef.held && s.stackCount > 0) {
      s.progress += 0.34 * (game.feverTimer > 0 ? FEVER_SPEED_MULT : 1.0);
      chef.workTimer = 0.24;
      chef.autoStationId = s.id;
      chef.scaleX = 1.12; chef.scaleY = 0.89; chef.hopVy = -45;
      sfx.playBubble();
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#bae6fd', 6, 85, 3.4, { kind: 'puff', upBias: 30, drag: 2.5 });
      if (s.progress >= 1) {
        s.progress = 0;
        s.stackCount--;
        const ps = game.stations.find(st => st.type === 'plate_stack');
        if (ps) ps.stackCount++;
        addPopup(s.x + TILE / 2, s.y + 8, 'CLEAN PLATE!', '#2ec4b6', 1.0);
        spawnParticles(s.x + TILE / 2, s.y + 12, '#e0f2fe', 6, 110, 4.8, { kind: 'sparkle', upBias: 24, drag: 2.4 });
      }
    }
    return;
  }

  // 9. Charcoal Grill
  if (s.type === 'grill') {
    if (!s.item && chef.held === 'salmon_sliced') {
      s.item = 'salmon_sliced'; s.progress = 0; s.burnProgress = 0;
      chef.held = null; chef.scaleX = 1.12; chef.scaleY = 0.9; sfx.playSizzle();
      spawnParticles(s.x + TILE / 2, s.y + 16, '#fdba74', 6, 75, 2.8, { upBias: 28, drag: 2.2 });
      return;
    }
    if (chef.held === 'plate_clean' && s.item === 'salmon_grilled') {
      chef.held = 'plate_salmon'; s.item = null; s.progress = 0; s.burnProgress = 0;
      chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80;
      sfx.playPop(); return;
    }
    if (!chef.held && (s.item === 'salmon_grilled' || s.item === 'burnt')) {
      chef.held = s.item; s.item = null; s.progress = 0; s.burnProgress = 0;
      chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80;
      sfx.playPop(); return;
    }
    return;
  }

  // 10. Milk Steamer
  if (s.type === 'steam') {
    if (!s.item && chef.held === 'milk_cup') {
      s.item = 'milk_cup'; s.progress = 0; chef.held = null;
      chef.scaleX = 1.12; chef.scaleY = 0.9; sfx.playSteam();
      spawnParticles(s.x + TILE / 2, s.y + 16, 'rgba(255,252,245,0.8)', 5, 50, 4.2, { kind: 'steam', upBias: 32, grow: 5, lifeMin: 0.45, lifeVar: 0.25 });
      return;
    }
    if (!chef.held && s.item === 'milk_warm') {
      chef.held = 'milk_warm'; s.item = null; s.progress = 0;
      chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80;
      sfx.playPop(); return;
    }
    return;
  }

  // 11. Chopping Boards & Counters
  if (s.type === 'chop' || s.type === 'counter') {
    if (s.type === 'chop' && !chef.held && (s.item === 'salmon_raw' || s.item === 'tuna_raw')) {
      s.progress += 0.34 * (game.feverTimer > 0 ? FEVER_SPEED_MULT : 1.0);
      chef.workTimer = 0.22;
      chef.autoStationId = null;
      chef.scaleX = 1.16; chef.scaleY = 0.85; chef.hopVy = -58;
      sfx.playChop();
      vibrate(8);
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2 - 4, '#fff9f0', 6, 95, 3.2, { kind: 'puff', drag: 3.0 });
      if (s.progress >= 1) {
        s.item = s.item === 'salmon_raw' ? 'salmon_sliced' : 'tuna_diced';
        s.progress = 0;
        spawnParticles(s.x + TILE / 2, s.y + 14, '#fef08a', 8, 110, 4.8, { kind: 'sparkle', upBias: 26, drag: 2.4 });
        addPopup(s.x + TILE / 2, s.y + 4, 'CHOPPED!', '#fcd34d', 1.0);
      } else {
        spawnParticles(s.x + TILE / 2, s.y + 16, '#fde68a', 4, 85, 3.2, { kind: 'sparkle', upBias: 18, drag: 2.8 });
        addPopup(s.x + TILE / 2, s.y + 6, 'CHOP!', '#fef08a', 0.82);
      }
      return;
    }

    const combo = getCombineResult(chef.held, s.item);
    if (combo) {
      s.item = combo;
      s.progress = 0;
      s.burnProgress = 0;
      chef.held = null;
      chef.scaleX = 1.12; chef.scaleY = 0.9;
      sfx.playPop();
      const isFinalPlate = combo === 'plate_salmon' || combo === 'plate_tartare';
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, isFinalPlate ? '#fde047' : '#34d399', 8, 92, 4.0, {
        kind: isFinalPlate ? 'sparkle' : 'dot', drag: 2.5
      });
      if (isFinalPlate) addPopup(s.x + TILE / 2, s.y + 6, 'PLATED!', '#fde047', 1.0);
      else if (combo === 'tartare_ready') addPopup(s.x + TILE / 2, s.y + 6, 'COMBINED!', '#34d399', 0.95);
      return;
    }

    if (!s.item && chef.held) {
      s.item = chef.held; s.progress = 0; chef.held = null;
      chef.scaleX = 1.11; chef.scaleY = 0.91; sfx.playPop();
    } else if (s.item && !chef.held) {
      chef.held = s.item; s.item = null; s.progress = 0;
      chef.scaleX = 0.88; chef.scaleY = 1.15; chef.hopVy = -80; sfx.playPop();
    }
  }
}

function performToss(chef) {
  if (!chef.held) return;
  const meta = ITEM_META[chef.held];
  if (!meta || !meta.raw) {
    chef.scaleX = 1.08; chef.scaleY = 0.93;
    addPopup(chef.x, chef.y - 24, 'RAW ONLY!', '#f06565', 0.9);
    return;
  }

  const item = chef.held;
  const partner = game.chefs[chef.idx === 0 ? 1 : 0];
  const preview = computeAimPreview(chef);

  // Instant adjacent snap-catch handoff when directly touching/facing an empty-handed partner
  if (partner && !partner.held && Math.hypot(partner.x - chef.x, partner.y - chef.y) < 72) {
    chef.held = null;
    partner.held = item;
    chef.scaleX = 1.14; chef.scaleY = 0.88;
    partner.scaleX = 0.84; partner.scaleY = 1.18; partner.hopVy = -96;
    sfx.playCatch();
    vibrate(10);
    spawnParticles(partner.x, partner.y - 8, '#99f6e4', 8, 95, 4.8, { kind: 'sparkle', upBias: 22, drag: 2.4 });
    addPopup(partner.x, partner.y - 26, 'CATCH!', '#2ec4b6', 1.1);
    return;
  }

  chef.held = null;
  chef.scaleX = 1.2; chef.scaleY = 0.82; chef.hopVy = -70;
  sfx.playPop();
  vibrate(10);
  const tossAng = Number.isFinite(chef.facingAngle) ? chef.facingAngle : Math.atan2(chef.facingY, chef.facingX);
  const tossFx = Math.cos(tossAng);
  const tossFy = Math.sin(tossAng);
  spawnParticles(chef.x + tossFx * 12, chef.y - 4, '#fff9f0', 5, 85, 3.6, { kind: 'puff', drag: 3.0, upBias: 12 });

  // Guaranteed homing arc when green reticle is locked onto partner/roomba/raccoon/valid station
  if (preview && preview.kind === 'good') {
    setChefFacingAngle(chef, Math.atan2(preview.y - chef.y, preview.x - chef.x));
    const dist = Math.hypot(preview.x - chef.x, preview.y - chef.y);
    const duration = Math.max(0.24, Math.min(0.56, dist / 460));
    const peakZ = Math.max(26, Math.min(54, dist * 0.22));
    game.tossedItems.push({
      id: nextTossId++,
      item,
      x: chef.x, y: chef.y,
      vx: 0, vy: 0,
      z: 14, vz: 0,
      angle: 0,
      spinVel: (preview.x >= chef.x ? 1 : -1) * 11,
      ownerIdx: chef.idx,
      homing: {
        mode: preview.mode,
        startX: chef.x,
        startY: chef.y,
        targetX: preview.x,
        targetY: preview.y,
        targetChefIdx: preview.targetChefIdx !== undefined ? preview.targetChefIdx : null,
        targetStationId: preview.station ? preview.station.id : null,
        windBow: weather.mode === 'WIND_GUST' ? weather.windDir * 16 : 0,
        peakZ,
        duration,
        elapsed: 0
      }
    });
    return;
  }

  // Free wind-drifted parabolic toss along continuous 360° facingAngle
  game.tossedItems.push({
    id: nextTossId++,
    item,
    x: chef.x, y: chef.y,
    vx: tossFx * 370,
    vy: tossFy * 370,
    z: 14, vz: 225,
    angle: 0,
    spinVel: (tossFx >= 0 ? 1 : -1) * 10.5,
    ownerIdx: chef.idx
  });
}

function performTossToTarget(chef, wx, wy) {
  if (!chef || !chef.held) return false;
  const meta = ITEM_META[chef.held];
  if (!meta || !meta.raw) {
    chef.scaleX = 1.08; chef.scaleY = 0.93;
    addPopup(chef.x, chef.y - 24, 'RAW ONLY!', '#f06565', 0.9);
    return false;
  }

  const item = chef.held;
  const partner = game.chefs[chef.idx === 0 ? 1 : 0];
  let mode = null;
  let targetX = wx;
  let targetY = wy;
  let targetChefIdx = null;
  let targetStationId = null;

  // 1) Tapped directly on partner chef (empty hands preferred)
  if (partner && Math.hypot(wx - partner.x, wy - partner.y) <= 44) {
    if (!partner.held) {
      if (Math.hypot(partner.x - chef.x, partner.y - chef.y) < 72) {
        chef.held = null;
        partner.held = item;
        setChefFacingAngle(chef, Math.atan2(partner.y - chef.y, partner.x - chef.x));
        chef.scaleX = 1.14; chef.scaleY = 0.88;
        partner.scaleX = 0.84; partner.scaleY = 1.18; partner.hopVy = -96;
        sfx.playCatch();
        vibrate(10);
        spawnParticles(partner.x, partner.y - 8, '#99f6e4', 8, 95, 4.8, { kind: 'sparkle', upBias: 22, drag: 2.4 });
        addPopup(partner.x, partner.y - 26, 'CATCH!', '#2ec4b6', 1.1);
        return true;
      }
      mode = 'catch';
      targetX = partner.x;
      targetY = partner.y;
      targetChefIdx = partner.idx;
    }
  }

  // 2) Tapped on active raccoon thief
  if (!mode && raccoon.active && raccoon.phase !== 'ESCAPE' && Math.hypot(wx - raccoon.x, wy - raccoon.y) <= 44) {
    mode = 'raccoon';
    targetX = raccoon.x;
    targetY = raccoon.y;
  }

  // 3) Tapped on empty Helper Roomba
  if (!mode && !roomba.item && Math.hypot(wx - roomba.x, wy - roomba.y) <= 42) {
    mode = 'roomba';
    targetX = roomba.x;
    targetY = roomba.y;
  }

  // 4) Tapped on a valid station (grill, steam, chop, counter, or combinable plate)
  if (!mode) {
    let best = null;
    for (const s of game.stations) {
      if (wx >= s.x - 10 && wx <= s.x + TILE + 10 && wy >= s.y - 10 && wy <= s.y + TILE + 10) {
        best = s;
        break;
      }
    }
    if (best) {
      const land = getStationLandingFor(item, best);
      if (land) {
        mode = 'station';
        targetX = best.x + TILE / 2;
        targetY = best.y + TILE / 2;
        targetStationId = best.id;
      }
    }
  }

  if (!mode) return false;

  const dx = targetX - chef.x;
  const dy = targetY - chef.y;
  const dist = Math.hypot(dx, dy) || 1;
  setChefFacingAngle(chef, Math.atan2(dy, dx));
  chef.held = null;
  chef.scaleX = 1.2; chef.scaleY = 0.82; chef.hopVy = -70;
  sfx.playPop();
  vibrate(10);
  spawnParticles(chef.x + chef.facingX * 12, chef.y - 4, '#fff9f0', 5, 85, 3.6, { kind: 'puff', drag: 3.0, upBias: 12 });

  const duration = Math.max(0.24, Math.min(0.56, dist / 460));
  const peakZ = Math.max(26, Math.min(54, dist * 0.22));
  game.tossedItems.push({
    id: nextTossId++,
    item,
    x: chef.x, y: chef.y,
    vx: dx / duration, vy: dy / duration,
    z: 14, vz: (4 * peakZ) / duration,
    angle: 0,
    spinVel: (targetX >= chef.x ? 1 : -1) * 11,
    ownerIdx: chef.idx,
    homing: {
      mode,
      startX: chef.x,
      startY: chef.y,
      targetX,
      targetY,
      targetChefIdx,
      targetStationId,
      windBow: weather.mode === 'WIND_GUST' ? weather.windDir * 16 : 0,
      peakZ,
      duration,
      elapsed: 0
    }
  });
  return true;
}

function isAtChoppableBoard(chef, wx, wy) {
  if (!chef) return false;
  const target = findTargetStation(chef);
  if (!chef.held && target && target.type === 'chop' && (target.item === 'salmon_raw' || target.item === 'tuna_raw')) {
    return true;
  }
  if (Number.isFinite(wx) && Number.isFinite(wy) && !chef.held) {
    for (const s of game.stations) {
      if (s.type === 'chop' && (s.item === 'salmon_raw' || s.item === 'tuna_raw')) {
        if (wx >= s.x - 10 && wx <= s.x + TILE + 10 && wy >= s.y - 10 && wy <= s.y + TILE + 10) {
          if (Math.hypot(chef.x - (s.x + TILE / 2), chef.y - (s.y + TILE / 2)) < 96) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function handleDoubleTapToss(wx, wy) {
  if (game.state !== 'PLAYING') return;
  if (coopRole === 'guest') {
    const p2 = game.chefs[1];
    if (!p2 || !canTossNow(p2) || isAtChoppableBoard(p2, wx, wy)) return;
    // Optimistic local toss execution (0ms visual/audio feedback)
    const seq = ++guestActionSeq;
    pendingGuestActions.set(seq, { type: 'toss', stationId: null, expiresAt: performance.now() + 450 });
    const didTargeted = performTossToTarget(p2, wx, wy);
    if (!didTargeted) performToss(p2);
    if (coopMod && isCoopRemoteConnected()) {
      const mv = getLocalMoveVector();
      lastSentP2 = { x: mv.x, y: mv.y };
      coopInputAccum = 0;
      coopMod.sendP2Input(mv.x, mv.y);
      if (didTargeted) coopMod.sendP2TossTarget(wx, wy, seq);
      else coopMod.sendP2Action('toss', seq);
    }
    return;
  }
  const chef = game.chefs[coopRole === 'host' ? 0 : game.activeChefIdx];
  if (!chef || isAtChoppableBoard(chef, wx, wy)) return;
  // Double-tap tries direct target lock first; falls back to green-reticle/facing toss
  if (!performTossToTarget(chef, wx, wy)) {
    performToss(chef);
  }
  flushCoopSnapshot();
}

function performDash(chef, dirOverride) {
  if (chef.dashCooldown > 0) return;
  if (dirOverride && (Math.abs(dirOverride.dx) > 0.05 || Math.abs(dirOverride.dy) > 0.05)) {
    setChefFacingAngle(chef, Math.atan2(dirOverride.dy, dirOverride.dx));
  }
  const dashAng = Number.isFinite(chef.facingAngle) ? chef.facingAngle : Math.atan2(chef.facingY, chef.facingX);
  setChefFacingAngle(chef, dashAng);
  chef.dashTimer = 0.18;
  chef.dashCooldown = 0.85;
  chef.dashBumpDone = false;
  chef.scaleX = 1.3;
  chef.scaleY = 0.74;
  chef.hopVy = -62;
  sfx.playDash();
  vibrate(10);
  // Crisp flour/crumb puff burst opposite dash direction
  const backAng = dashAng + Math.PI;
  spawnParticles(chef.x, chef.y + 12, 'rgba(255, 245, 224, 0.88)', 8, 120, 4.8, {
    kind: 'puff',
    dir: backAng,
    spread: 1.3,
    drag: 3.4,
    grow: 3.5,
    upBias: 8,
    lifeMin: 0.28,
    lifeVar: 0.22
  });
}

function canActNow(chef) {
  if (!chef) return false;
  if (raccoon.active && raccoon.phase !== 'ESCAPE' && Math.hypot(chef.x - raccoon.x, chef.y - raccoon.y) < 68) return true;
  if (laser.active && Math.hypot(chef.x - laser.x, chef.y - laser.y) < 58) return true;
  if (kitten.active && Math.hypot(chef.x - kitten.x, chef.y - kitten.y) < 64) return true;
  if (isRoombaTargeted(chef)) return true;
  if (!chef.held && findNearbyFloorItem(chef)) return true;
  return Boolean(findTargetStation(chef));
}

function canTossNow(chef) {
  return Boolean(chef && chef.held && ITEM_META[chef.held] && ITEM_META[chef.held].raw && !isAtChoppableBoard(chef));
}

function flushActionBuffer(chef) {
  if (!actionBuffer.type) return;
  if (performance.now() > actionBuffer.expiresAt) {
    actionBuffer.type = null;
    actionBuffer.opts = null;
    actionBuffer.expiresAt = 0;
    return;
  }
  if (!chef) return;
  if (actionBuffer.type === 'act' && canActNow(chef)) {
    actionBuffer.type = null;
    actionBuffer.opts = null;
    actionBuffer.expiresAt = 0;
    performAct(chef);
    flushCoopSnapshot();
  } else if (actionBuffer.type === 'toss' && canTossNow(chef)) {
    actionBuffer.type = null;
    actionBuffer.opts = null;
    actionBuffer.expiresAt = 0;
    performToss(chef);
    flushCoopSnapshot();
  } else if (actionBuffer.type === 'dash' && chef.dashCooldown <= 0) {
    const dashOpts = actionBuffer.opts;
    actionBuffer.type = null;
    actionBuffer.opts = null;
    actionBuffer.expiresAt = 0;
    performDash(chef, dashOpts);
    flushCoopSnapshot();
  }
}

// CHOP counters are strictly manual tap-to-cut (no passive auto-chop)
function updateChefAutoChop(chef) {
  if (chef) chef.autoStationId = null;
}

function triggerAction(type, opts) {
  if (game.state !== 'PLAYING') return;
  sfx.unlock();

  // Guest (P2 Stella): optimistic local execution + sequence-tagged immediate event flush
  if (coopRole === 'guest') {
    if (type === 'swap') return;
    const p2 = game.chefs[1];
    if (!p2) return;
    const isSwipeDash = type === 'dash' && opts && Number.isFinite(opts.dx) && Number.isFinite(opts.dy);
    const seq = ++guestActionSeq;

    if (type === 'act') {
      if (canActNow(p2)) {
        const tgt = findTargetStation(p2);
        pendingGuestActions.set(seq, { type: 'act', stationId: tgt ? tgt.id : null, expiresAt: performance.now() + 450 });
        performAct(p2);
      } else {
        actionBuffer.type = 'act';
        actionBuffer.opts = null;
        actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
        return;
      }
    } else if (type === 'toss') {
      if (canTossNow(p2)) {
        pendingGuestActions.set(seq, { type: 'toss', stationId: null, expiresAt: performance.now() + 450 });
        performToss(p2);
      } else {
        actionBuffer.type = 'toss';
        actionBuffer.opts = null;
        actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
        return;
      }
    } else if (type === 'dash') {
      if (p2.dashCooldown <= 0) {
        pendingGuestActions.set(seq, { type: 'dash', stationId: null, expiresAt: performance.now() + 300 });
        performDash(p2, isSwipeDash ? opts : null);
      } else {
        actionBuffer.type = 'dash';
        actionBuffer.opts = isSwipeDash ? opts : null;
        actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
        return;
      }
    }

    if (coopMod && isCoopRemoteConnected()) {
      const mv = isSwipeDash ? { x: opts.dx, y: opts.dy } : getLocalMoveVector();
      lastSentP2 = { x: mv.x, y: mv.y };
      coopInputAccum = 0;
      coopMod.sendP2Input(mv.x, mv.y);
      coopMod.sendP2Action(type, seq);
    }
    return;
  }

  // Solo fast-path (!coopRole) skips all network overhead completely.
  // Host (P1 Ofelia): locked to chef 0 during 2P co-op.
  if (coopRole === 'host' && type === 'swap') return;

  const chef = game.chefs[coopRole === 'host' ? 0 : game.activeChefIdx];
  if (!chef) return;
  if (type === 'act') {
    if (canActNow(chef)) {
      actionBuffer.type = null;
      actionBuffer.opts = null;
      performAct(chef);
      flushCoopSnapshot();
    } else {
      actionBuffer.type = 'act';
      actionBuffer.opts = null;
      actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
    }
  } else if (type === 'toss') {
    if (canTossNow(chef)) {
      actionBuffer.type = null;
      actionBuffer.opts = null;
      performToss(chef);
      flushCoopSnapshot();
    } else {
      actionBuffer.type = 'toss';
      actionBuffer.opts = null;
      actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
    }
  } else if (type === 'dash') {
    if (chef.dashCooldown <= 0) {
      actionBuffer.type = null;
      actionBuffer.opts = null;
      performDash(chef, opts || null);
      flushCoopSnapshot();
    } else {
      actionBuffer.type = 'dash';
      actionBuffer.opts = opts || null;
      actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
    }
  } else if (type === 'swap') {
    actionBuffer.type = null;
    actionBuffer.opts = null;
    game.activeChefIdx = game.activeChefIdx === 0 ? 1 : 0;
    const next = game.chefs[game.activeChefIdx];
    next.scaleX = 0.88; next.scaleY = 1.15; next.hopVy = -90;
    updateSwapBadge();
    sfx.playPop();
    vibrate(10);
    addPopup(next.x, next.y - 26, next.name, game.activeChefIdx === 0 ? '#f59e0b' : '#2ec4b6', 1.0);
  }
}

// =========================================================================
// PHYSICS & SIMULATION UPDATE
// =========================================================================
function moveChef(chef, dx, dy, dt) {
  if (chef.workTimer > 0) chef.workTimer -= dt;
  const wasDashing = chef.dashTimer > 0;
  if (chef.dashTimer > 0) chef.dashTimer -= dt;
  if (chef.dashCooldown > 0) chef.dashCooldown -= dt;

  chef.blinkTimer -= dt;
  if (chef.blinkTimer <= 0) {
    chef.blinking = !chef.blinking;
    chef.blinkTimer = chef.blinking ? 0.12 : 2.2 + Math.random() * 2.5;
  }

  const baseSpd = chef.dashTimer > 0 ? 440 : 235;
  const moveMag = Math.hypot(dx, dy);
  if (moveMag > 0.12) {
    const targetAngle = Math.atan2(dy, dx);
    const curAngle = Number.isFinite(chef.facingAngle) ? chef.facingAngle : Math.atan2(chef.facingY, chef.facingX);
    const turnRate = chef.dashTimer > 0 ? 28 : 18;
    const nextAngle = lerpAngle(curAngle, targetAngle, 1 - Math.exp(-turnRate * dt));
    setChefFacingAngle(chef, nextAngle);
    chef.walkPhase += dt * 14;
    chef.autoStationId = null;
    if (chef.dashTimer > 0) {
      pushParticle({
        x: chef.x + (Math.random() - 0.5) * 10,
        y: chef.y + 13,
        vx: -chef.facingX * 35 + (Math.random() - 0.5) * 20,
        vy: -12 - Math.random() * 14,
        color: Math.random() < 0.35 ? 'rgba(245, 219, 178, 0.72)' : 'rgba(255, 249, 238, 0.65)',
        size: 3.8 + Math.random() * 2.4,
        life: 0.3, maxLife: 0.3,
        kind: 'puff', gravity: 0, drag: 3.2, grow: 4.0, spin: 0, spinVel: 0, ambient: true
      }, true);
    } else if (Math.random() < 0.14) {
      pushParticle({
        x: chef.x, y: chef.y + 14,
        vx: -chef.facingX * 25, vy: -10,
        color: 'rgba(255, 249, 240, 0.45)',
        size: 3.0, life: 0.25, maxLife: 0.25,
        kind: 'puff', gravity: 0, drag: 2.5, grow: 2.2, spin: 0, spinVel: 0, ambient: true
      }, true);
    }
  }

  const dashAng = Number.isFinite(chef.facingAngle) ? chef.facingAngle : Math.atan2(chef.facingY, chef.facingX);
  const targetVx = chef.dashTimer > 0 ? Math.cos(dashAng) * baseSpd : dx * baseSpd;
  const targetVy = chef.dashTimer > 0 ? Math.sin(dashAng) * baseSpd : dy * baseSpd;
  if (weather.mode === 'LIGHT_RAIN' && chef.dashTimer <= 0) {
    const rate = moveMag > 0.12 ? 4.2 : 2.6;
    const grip = 1 - Math.exp(-rate * dt);
    chef.vx += (targetVx - chef.vx) * grip;
    chef.vy += (targetVy - chef.vy) * grip;
    // Subtle water-skid splash when sliding on wet deck after releasing stick
    if (moveMag <= 0.12 && Math.hypot(chef.vx, chef.vy) > 65 && Math.random() < dt * 12) {
      pushParticle({
        x: chef.x + (Math.random() - 0.5) * 12,
        y: chef.y + 15,
        vx: -chef.vx * 0.18,
        vy: -14 - Math.random() * 14,
        color: 'rgba(186, 230, 253, 0.72)',
        size: 2.6,
        life: 0.24, maxLife: 0.24,
        kind: 'dot', gravity: 120, drag: 1.5, grow: 0, spin: 0, spinVel: 0, ambient: true
      }, true);
    }
  } else {
    chef.vx = targetVx;
    chef.vy = targetVy;
  }
  const windPushX = weather.mode === 'WIND_GUST' ? weather.windDir * 34 : 0;
  const intendedX = chef.x + (chef.vx + windPushX) * dt;
  const intendedY = chef.y + chef.vy * dt;
  chef.x = intendedX;
  chef.y = intendedY;

  for (let pass = 0; pass < 2; pass++) {
    for (const s of game.stations) resolveCircleRect(chef, s);
    chef.x = Math.max(TILE + chef.radius, Math.min(WORLD_W - TILE - chef.radius, chef.x));
    chef.y = Math.max(FLOOR_TOP_Y + chef.radius, Math.min(FLOOR_BOT_Y - chef.radius, chef.y));
  }

  // Subtle screen micro-shake & opposite squash when dashing into a counter/wall
  if ((chef.dashTimer > 0 || wasDashing) && !chef.dashBumpDone) {
    const pushed = Math.hypot(chef.x - intendedX, chef.y - intendedY);
    if (pushed > 1.8) {
      chef.dashBumpDone = true;
      chef.scaleX = 0.78;
      chef.scaleY = 1.22;
      addShake(2.8);
      vibrate(8);
      spawnParticles(chef.x + chef.facingX * 14, chef.y + chef.facingY * 10, 'rgba(255, 245, 224, 0.85)', 6, 95, 4.0, {
        kind: 'puff', drag: 3.5, grow: 3.0, lifeMin: 0.22, lifeVar: 0.18
      });
    }
  }

  // Smooth spring recovery for squash-and-stretch, hop bounce, and subtle movement lean
  chef.scaleX += (1 - chef.scaleX) * 12 * dt;
  chef.scaleY += (1 - chef.scaleY) * 12 * dt;
  if (chef.hopY < 0 || chef.hopVy < 0) {
    chef.hopVy += 680 * dt;
    chef.hopY += chef.hopVy * dt;
    if (chef.hopY >= 0) {
      chef.hopY = 0;
      chef.hopVy = 0;
    }
  }
  const targetTilt = Math.max(-0.12, Math.min(0.12, chef.vx * 0.00032));
  chef.tilt = (chef.tilt || 0) + (targetTilt - (chef.tilt || 0)) * Math.min(1, 14 * dt);
}

function update(dt) {
  game.totalTime += dt;
  for (const cl of clouds) {
    cl.x += cl.spd * dt;
    if (cl.x > WORLD_W + 80) cl.x = -120;
  }
  for (const p of patrons) if (p.heartTimer > 0) p.heartTimer -= dt;
  for (let i = 0; i < 2; i++) game.bellBounce[i] = Math.max(0, game.bellBounce[i] - dt * 3.5);

  if (game.state !== 'PLAYING') return;

  game.screenShake = Math.max(0, game.screenShake - dt * 28);
  if (game.bannerTimer > 0) {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0) dom.eventBanner.classList.remove('visible');
  }

  // Guest (P2 Stella): 30Hz input, local 0ms prediction + soft reconciliation, remote interpolation
  if (coopRole === 'guest') {
    const mv = getLocalMoveVector();
    coopInputAccum += dt;
    const changed = Math.abs(mv.x - lastSentP2.x) > 0.04 || Math.abs(mv.y - lastSentP2.y) > 0.04;
    if (coopMod && isCoopRemoteConnected() && (coopInputAccum >= COOP_INPUT_INTERVAL || changed)) {
      coopInputAccum = 0;
      lastSentP2 = { x: mv.x, y: mv.y };
      coopMod.sendP2Input(mv.x, mv.y);
    }

    // Local Guest prediction: apply movement & wall/counter collision immediately every frame (0ms delay)
    const myChef = game.chefs[1];
    if (myChef) {
      moveChef(myChef, mv.x, mv.y, dt);
      if (actionBuffer.type && performance.now() <= actionBuffer.expiresAt) {
        const bt = actionBuffer.type;
        if ((bt === 'act' && canActNow(myChef)) || (bt === 'toss' && canTossNow(myChef)) || (bt === 'dash' && myChef.dashCooldown <= 0)) {
          const bOpts = actionBuffer.opts;
          actionBuffer.type = null;
          actionBuffer.opts = null;
          actionBuffer.expiresAt = 0;
          triggerAction(bt, bOpts);
        }
      }
      if (guestReconcilePos) {
        const pull = 1 - Math.exp(-10 * dt);
        myChef.x += (guestReconcilePos.x - myChef.x) * pull;
        myChef.y += (guestReconcilePos.y - myChef.y) * pull;
        if (Math.hypot(guestReconcilePos.x - myChef.x, guestReconcilePos.y - myChef.y) < 1.5) {
          guestReconcilePos = null;
        }
      }
    }

    // Remote chef interpolation (Ofelia / P1 & any future remote slots)
    const remoteChefLerp = 1 - Math.exp(-14 * dt);
    if (guestTargetChefs) {
      for (let i = 0; i < guestTargetChefs.length; i++) {
        if (i === 1) continue; // Local predicted chef uses soft reconciliation above
        const c = game.chefs[i];
        const t = guestTargetChefs[i];
        if (c && t) {
          c.x += (t.x - c.x) * remoteChefLerp;
          c.y += (t.y - c.y) * remoteChefLerp;
          if (Number.isFinite(t.fa)) {
            const curA = Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX);
            setChefFacingAngle(c, lerpAngle(curA, t.fa, remoteChefLerp));
          }
        }
      }
    }
    if (guestTargetRoomba) {
      const rmLerp = 1 - Math.exp(-14 * dt);
      roomba.x += (guestTargetRoomba.x - roomba.x) * rmLerp;
      roomba.y += (guestTargetRoomba.y - roomba.y) * rmLerp;
      if (guestTargetRoomba.a !== undefined) {
        let da = guestTargetRoomba.a - roomba.angle;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        roomba.angle += da * rmLerp;
      }
    }
    if (guestTargetRaccoon && raccoon.active) {
      const rcLerp = 1 - Math.exp(-14 * dt);
      raccoon.x += (guestTargetRaccoon.x - raccoon.x) * rcLerp;
      raccoon.y += (guestTargetRaccoon.y - raccoon.y) * rcLerp;
      raccoon.hopZ += (guestTargetRaccoon.hz - raccoon.hopZ) * rcLerp;
    }

    // Smooth extrapolated + snapshot-lerped tossed-item motion between Host snapshots
    const tossLerp = 1 - Math.exp(-18 * dt);
    for (const t of game.tossedItems) {
      t.x += (t.vx || 0) * dt;
      t.y += (t.vy || 0) * dt;
      t.z = Math.max(0, t.z + (t.vz || 0) * dt);
      if (t.targetX !== undefined) {
        t.x += (t.targetX - t.x) * tossLerp;
        t.y += (t.targetY - t.y) * tossLerp;
        t.z += (t.targetZ - t.z) * tossLerp;
        t.targetX += (t.vx || 0) * dt * 0.25;
        t.targetY += (t.vy || 0) * dt * 0.25;
      }
      t.vz = (t.vz || 0) - 780 * dt;
      t.angle = (t.angle || 0) + (t.spinVel !== undefined ? t.spinVel : 10) * dt;
    }

    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      if (p.drag) {
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp; p.vy *= damp;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grow) p.size += p.grow * dt;
      if (p.spinVel) p.spin = (p.spin || 0) + p.spinVel * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const pop = game.popups[i];
      pop.y -= 28 * dt; pop.life -= dt;
      if (pop.life <= 0) game.popups.splice(i, 1);
    }

    game.activeChefIdx = 1;
    if (dom.actLabel && game.chefs[1]) dom.actLabel.textContent = getContextActLabel(game.chefs[1]);
    updateHUD();
    return;
  }

  game.shiftTimer -= dt;
  if (game.shiftTimer <= 0) {
    game.shiftTimer = 0;
    endService();
    return;
  }

  if (game.feverTimer > 0) game.feverTimer = Math.max(0, game.feverTimer - dt);
  const cookSpeedMult = game.feverTimer > 0 ? FEVER_SPEED_MULT : 1.0;

  // Chef Movement (Host=P1 + remote P2 in co-op, or Solo + sink auto-assist)
  const mv = getLocalMoveVector();
  const remoteP2Active = coopRole === 'host' && isCoopRemoteConnected();
  if (remoteP2Active) {
    game.activeChefIdx = 0;
    moveChef(game.chefs[0], mv.x, mv.y, dt);
    const ri = coopMod.getRemoteInput();
    moveChef(game.chefs[1], ri.mx, ri.my, dt);
    flushActionBuffer(game.chefs[0]);
    updateChefAutoChop(game.chefs[0]);
    updateChefAutoChop(game.chefs[1]);
  } else {
    const activeChef = game.chefs[game.activeChefIdx];
    moveChef(activeChef, mv.x, mv.y, dt);
    flushActionBuffer(activeChef);
    updateChefAutoChop(activeChef);
    const idleChef = game.chefs[game.activeChefIdx === 0 ? 1 : 0];
    moveChef(idleChef, 0, 0, dt);

    // Idle partner assists ONLY at the wash sink (CHOP counters stay manual tap-to-cut)
    const nearSt = idleChef.autoStationId
      ? game.stations.find(x => x.id === idleChef.autoStationId)
      : findTargetStation(idleChef);
    if (nearSt && !idleChef.held && nearSt.type === 'sink' && nearSt.stackCount > 0) {
      nearSt.progress += 0.45 * cookSpeedMult * dt;
      idleChef.workTimer = 0.2;
      if (nearSt.progress >= 1) {
        nearSt.progress = 0; nearSt.stackCount--;
        const ps = game.stations.find(x => x.type === 'plate_stack');
        if (ps) ps.stackCount++;
        if (nearSt.stackCount <= 0) idleChef.autoStationId = null;
      }
    }
  }

  // Helper Roomba, Weather Events, Alley Raccoon Thieves & Floor Crumbs
  updateWeather(dt);
  updateRaccoon(dt);
  updateRoomba(dt);
  game.spillTimer -= dt;
  if (game.spillTimer <= 0 && game.spills.length < 3) {
    game.spillTimer = 11 + Math.random() * 5;
    game.spills.push({ x: (2 + Math.random() * 8) * TILE, y: rowToY(4.5) + (Math.random() - 0.5) * 18 });
  }

  // Stray Laser Pointer (Level 2+)
  if (game.level.hasLaser) {
    if (!laser.active) {
      laser.cooldown -= dt;
      if (laser.cooldown <= 0) {
        laser.active = true;
        laser.timer = 12;
        laser.x = 6 * TILE; laser.y = rowToY(4.5);
        laser.tx = (2.0 + Math.random() * 8) * TILE;
        laser.ty = rowToY(4.4);
        sfx.playLaserBleep();
        showBanner('laser', 'STRAY LASER! POUNCE FOR +$15');
      }
    } else {
      laser.timer -= dt;
      const ldx = laser.tx - laser.x, ldy = laser.ty - laser.y;
      const ld = Math.hypot(ldx, ldy) || 1;
      if (ld < 18) {
        laser.tx = (1.8 + Math.random() * 8.4) * TILE;
        laser.ty = rowToY(2.35 + Math.random() * 2.3);
      } else {
        laser.x += (ldx / ld) * 140 * dt;
        laser.y += (ldy / ld) * 140 * dt;
      }
      laser.trail.push({ x: laser.x, y: laser.y });
      if (laser.trail.length > 10) laser.trail.shift();
      if (laser.timer <= 0) { laser.active = false; laser.cooldown = 16; }
    }
  }

  // Curious Kitten (Level 3)
  if (game.level.hasKitten) {
    if (!kitten.active) {
      kitten.cooldown -= dt;
      if (kitten.cooldown <= 0) {
        const cands = game.stations.filter(s => s.type === 'counter' && s.row === 3);
        const pick = cands[Math.floor(Math.random() * cands.length)];
        if (pick) {
          kitten.active = true;
          kitten.stationId = pick.id;
          kitten.x = pick.x + TILE / 2;
          kitten.y = pick.y + TILE / 2;
          kitten.timer = kitten.maxTimer;
          sfx.playMeow();
          showBanner('cat', 'CURIOUS KITTEN! PET FOR +$20');
        }
      }
    } else {
      kitten.timer -= dt;
      if (kitten.timer <= 0) {
        const st = game.stations.find(s => s.id === kitten.stationId);
        if (st && st.item) {
          const knocked = st.item;
          st.item = null;
          if (knocked === 'plate_clean') {
            const ps = game.stations.find(s => s.type === 'plate_stack');
            if (ps) ps.stackCount++;
          } else if (PLATED_HOLDABLES.has(knocked)) {
            game.dirtyReturnTimers.push(3.0);
          }
          addPopup(kitten.x, kitten.y - 16, 'KNOCKED OFF!', '#f06565', 1.0);
        }
        kitten.active = false;
        kitten.cooldown = 18;
      }
    }
  }

  // Grill & Milk Steamer Timers + dt-paced steam/sizzle/smoke particles
  for (const s of game.stations) {
    if (s.type === 'grill' && s.item) {
      if (s.item === 'salmon_sliced') {
        s.progress += (dt * cookSpeedMult) / 5.2;
        if (Math.random() < dt * 7.5) {
          spawnParticles(s.x + TILE / 2 + (Math.random() - 0.5) * 18, s.y + 20, '#fb923c', 1, 46, 2.5, {
            upBias: 34, lifeMin: 0.25, lifeVar: 0.2, ambient: true
          });
        }
        if (Math.random() < dt * 4.5) {
          spawnParticles(s.x + TILE / 2 + (Math.random() - 0.5) * 16, s.y + 18, 'rgba(255, 248, 236, 0.52)', 1, 18, 4.0, {
            kind: 'steam', upBias: 36, grow: 5.5, lifeMin: 0.55, lifeVar: 0.28, ambient: true
          });
        }
        if (s.progress >= 1) {
          s.item = 'salmon_grilled'; s.progress = 1;
          sfx.playReadyDing();
          spawnParticles(s.x + TILE / 2, s.y + 12, '#fde047', 8, 120, 5.2, { kind: 'sparkle', upBias: 28, drag: 2.2 });
        }
      } else if (s.item === 'salmon_grilled') {
        s.burnProgress += (dt * (weather.mode === 'LIGHT_RAIN' ? 0.7 : 1.0)) / 9.0;
        if (Math.random() < dt * (s.burnProgress > 0.4 ? 8 : 3.2)) {
          const isWarn = s.burnProgress > 0.4;
          spawnParticles(
            s.x + TILE / 2 + (Math.random() - 0.5) * 14,
            s.y + 16,
            isWarn ? 'rgba(71, 85, 105, 0.65)' : 'rgba(255, 245, 224, 0.42)',
            1, 20, isWarn ? 4.8 : 3.8,
            { kind: isWarn ? 'smoke' : 'steam', upBias: 38, grow: 6.0, lifeMin: 0.55, lifeVar: 0.3, ambient: true }
          );
        }
        if (s.burnProgress >= 1) {
          s.item = 'burnt'; s.burnProgress = 0;
          addShake(4.2);
          vibrate([18, 24, 28]);
          spawnParticles(s.x + TILE / 2, s.y + 12, '#475569', 14, 105, 5.8, {
            kind: 'smoke', upBias: 42, grow: 7.0, drag: 1.8, lifeMin: 0.6, lifeVar: 0.35
          });
          addPopup(s.x + TILE / 2, s.y + 4, 'BURNT!', '#ef4444', 1.12);
        }
      }
    } else if (s.type === 'steam' && (s.item === 'milk_cup' || s.item === 'milk_warm')) {
      if (s.item === 'milk_cup') {
        s.progress += (dt * cookSpeedMult) / 3.6;
        if (Math.random() < dt * 8.0) {
          spawnParticles(s.x + TILE / 2 + (Math.random() - 0.5) * 14, s.y + 16, 'rgba(255, 255, 255, 0.68)', 1, 22, 4.2, {
            kind: 'steam', upBias: 42, grow: 6.0, lifeMin: 0.55, lifeVar: 0.32, ambient: true
          });
        }
        if (s.progress >= 1) {
          s.item = 'milk_warm'; s.progress = 1;
          sfx.playReadyDing();
          spawnParticles(s.x + TILE / 2, s.y + 12, '#fff9f0', 7, 100, 4.8, { kind: 'sparkle', upBias: 28, drag: 2.2 });
        }
      } else if (Math.random() < dt * 2.5) {
        spawnParticles(s.x + TILE / 2 + (Math.random() - 0.5) * 10, s.y + 16, 'rgba(255, 252, 245, 0.45)', 1, 14, 3.6, {
          kind: 'steam', upBias: 30, grow: 4.5, lifeMin: 0.5, lifeVar: 0.25, ambient: true
        });
      }
    }
  }

  // Dirty Plate Returns
  for (let i = game.dirtyReturnTimers.length - 1; i >= 0; i--) {
    game.dirtyReturnTimers[i] -= dt;
    if (game.dirtyReturnTimers[i] <= 0) {
      game.dirtyReturnTimers.splice(i, 1);
      const ret = game.stations.find(s => s.type === 'plate_return');
      if (ret) ret.stackCount++;
    }
  }

  // Tossed Flying Ingredients (guaranteed homing arc when green-locked, wind curve on free toss)
  for (let i = game.tossedItems.length - 1; i >= 0; i--) {
    const t = game.tossedItems[i];
    if (t.homing) {
      const h = t.homing;
      h.elapsed += dt;
      const u = Math.min(1, h.elapsed / h.duration);

      // Track live position for moving targets
      let tx = h.targetX;
      let ty = h.targetY;
      if (h.mode === 'catch' && h.targetChefIdx !== null && game.chefs[h.targetChefIdx]) {
        tx = game.chefs[h.targetChefIdx].x;
        ty = game.chefs[h.targetChefIdx].y;
        h.targetX = tx; h.targetY = ty;
      } else if (h.mode === 'roomba') {
        tx = roomba.x; ty = roomba.y;
        h.targetX = tx; h.targetY = ty;
      } else if (h.mode === 'raccoon' && raccoon.active && raccoon.phase !== 'ESCAPE') {
        tx = raccoon.x; ty = raccoon.y;
        h.targetX = tx; h.targetY = ty;
      } else if (h.mode === 'station' && h.targetStationId) {
        const st = game.stations.find(s => s.id === h.targetStationId);
        if (st) {
          tx = st.x + TILE / 2;
          ty = st.y + TILE / 2;
          h.targetX = tx; h.targetY = ty;
        }
      }

      const prevX = t.x, prevY = t.y, prevZ = t.z;
      const bow = Math.sin(u * Math.PI) * (h.windBow || 0);
      t.x = h.startX + (tx - h.startX) * u + bow;
      t.y = h.startY + (ty - h.startY) * u;
      t.z = 14 * (1 - u) + Math.sin(u * Math.PI) * h.peakZ;
      if (dt > 0.001) {
        t.vx = (t.x - prevX) / dt;
        t.vy = (t.y - prevY) / dt;
        t.vz = (t.z - prevZ) / dt;
      }
      t.angle = (t.angle || 0) + (t.spinVel !== undefined ? t.spinVel : 10) * dt;

      if (u >= 1) {
        if (h.mode === 'catch') {
          const targetChef = h.targetChefIdx !== null ? game.chefs[h.targetChefIdx] : null;
          if (targetChef && !targetChef.held) {
            targetChef.held = t.item;
            targetChef.scaleX = 0.84; targetChef.scaleY = 1.18; targetChef.hopVy = -98;
            sfx.playCatch();
            vibrate(10);
            spawnParticles(targetChef.x, targetChef.y - 8, '#99f6e4', 8, 95, 4.8, { kind: 'sparkle', upBias: 22, drag: 2.4 });
            addPopup(targetChef.x, targetChef.y - 26, 'CATCH!', '#2ec4b6', 1.1);
          } else {
            const land = resolveStationLanding(t.item, t.x, t.y);
            if (land) applyStationLanding(land, t.item);
            else dropItemToFloor(t.item, t.x, t.y, 130);
          }
        } else if (h.mode === 'roomba') {
          if (!roomba.item) {
            roomba.item = t.item;
            roomba.ferryTargetIdx = t.ownerIdx === 0 ? 1 : 0;
            roomba.mode = 'FERRY_CHEF';
            roomba.ledBlink = 0.35;
            sfx.playRoombaChirp();
            vibrate(12);
            spawnParticles(roomba.x, roomba.y - 6, '#fcd34d', 10, 125, 4.8, { kind: 'sparkle', upBias: 22, drag: 2.4 });
            addPopup(roomba.x, roomba.y - 24, 'CAUGHT!', '#38bdf8', 1.05);
          } else {
            const land = resolveStationLanding(t.item, t.x, t.y);
            if (land) applyStationLanding(land, t.item);
            else dropItemToFloor(t.item, t.x, t.y, 130);
          }
        } else if (h.mode === 'raccoon') {
          if (raccoon.active && raccoon.phase !== 'ESCAPE') scareRaccoon();
          const land = resolveStationLanding(t.item, t.x, t.y);
          if (land) applyStationLanding(land, t.item);
          else dropItemToFloor(t.item, t.x, t.y, 130);
        } else if (h.mode === 'station') {
          const st = h.targetStationId ? game.stations.find(s => s.id === h.targetStationId) : null;
          const lockedLanding = getStationLandingFor(t.item, st);
          const landing = lockedLanding || resolveStationLanding(t.item, t.x, t.y);
          if (landing) {
            applyStationLanding(landing, t.item);
            spawnParticles(landing.station.x + TILE / 2, landing.station.y + TILE / 2, landing.kind === 'good' ? '#4ade80' : '#fff9f0', 7, 85, 3.6, { kind: 'puff', drag: 3.1, grow: 2.2 });
          } else {
            dropItemToFloor(t.item, t.x, t.y, 135);
            spawnParticles(t.x, t.y, '#fff9f0', 6, 80, 3.4, { kind: 'puff', drag: 3.2, grow: 2.5 });
          }
        } else {
          const landing = resolveStationLanding(t.item, t.x, t.y);
          if (landing) applyStationLanding(landing, t.item);
          else dropItemToFloor(t.item, t.x, t.y, 135);
        }
        game.tossedItems.splice(i, 1);
      }
      continue;
    }

    t.vx += weather.windX * dt;
    t.vy += weather.windY * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.z += t.vz * dt;
    t.vz -= 780 * dt;
    t.angle = (t.angle || 0) + (t.spinVel !== undefined ? t.spinVel : 9.5) * dt;

    // Mid-Air Cat Catch
    const partner = game.chefs[t.ownerIdx === 0 ? 1 : 0];
    if (partner && !partner.held && Math.hypot(t.x - partner.x, t.y - partner.y) < 38) {
      partner.held = t.item;
      partner.scaleX = 0.84; partner.scaleY = 1.18; partner.hopVy = -98;
      sfx.playCatch();
      vibrate(10);
      spawnParticles(partner.x, partner.y - 8, '#99f6e4', 7, 92, 4.6, { kind: 'sparkle', upBias: 22, drag: 2.5 });
      addPopup(partner.x, partner.y - 26, 'CATCH!', '#2ec4b6', 1.08);
      game.tossedItems.splice(i, 1);
      continue;
    }

    // Scare off Alley Raccoon Thief with tossed item
    if (raccoon.active && raccoon.phase !== 'ESCAPE' && Math.hypot(t.x - raccoon.x, t.y - raccoon.y) < 42) {
      scareRaccoon();
      const land = resolveStationLanding(t.item, t.x, t.y);
      if (land) applyStationLanding(land, t.item);
      else dropItemToFloor(t.item, t.x, t.y, 130);
      game.tossedItems.splice(i, 1);
      continue;
    }

    // Helper Roomba Mid-Air Catch (preserved)
    if (!roomba.item && Math.hypot(t.x - roomba.x, t.y - roomba.y) < 0.65 * TILE) {
      roomba.item = t.item;
      roomba.ferryTargetIdx = t.ownerIdx === 0 ? 1 : 0;
      roomba.mode = 'FERRY_CHEF';
      roomba.ledBlink = 0.35;
      sfx.playRoombaChirp();
      vibrate(12);
      spawnParticles(roomba.x, roomba.y - 6, '#fcd34d', 10, 125, 4.8, { kind: 'sparkle', upBias: 22, drag: 2.4 });
      addPopup(roomba.x, roomba.y - 24, 'CAUGHT!', '#38bdf8', 1.05);
      game.tossedItems.splice(i, 1);
      continue;
    }

    // Toss-to-Station Landing or safe open-floor bounce drop
    if (t.z <= 0) {
      const landing = resolveStationLanding(t.item, t.x, t.y);
      if (landing) {
        applyStationLanding(landing, t.item);
        spawnParticles(landing.station.x + TILE / 2, landing.station.y + TILE / 2, landing.kind === 'good' ? '#4ade80' : '#fff9f0', 6, 80, 3.4, { kind: 'puff', drag: 3.2, grow: 2.2 });
      } else {
        dropItemToFloor(t.item, t.x, t.y, 135);
        spawnParticles(t.x, t.y, '#fff9f0', 6, 80, 3.4, { kind: 'puff', drag: 3.2, grow: 2.5 });
      }
      game.tossedItems.splice(i, 1);
    }
  }

  // Bouncing Safe Floor Items
  for (const f of game.floorItems) {
    if (f.z > 0 || f.vz > 0) {
      f.z += f.vz * dt;
      f.vz -= 680 * dt;
      if (f.z <= 0) {
        f.z = 0;
        if (Math.abs(f.vz) > 45 && f.bounce > 0.15) {
          f.vz = -f.vz * f.bounce;
          f.bounce *= 0.5;
        } else {
          f.vz = 0;
        }
      }
    }
  }

  // Orders Patience & Spawning
  game.orderSpawnTimer -= dt;
  if (game.orderSpawnTimer <= 0) {
    spawnOrder();
    game.orderSpawnTimer = game.level.orderInterval;
  }
  let ordersChanged = false;
  const drainRate = laser.active ? 1.35 : 1.0;
  for (let i = game.orders.length - 1; i >= 0; i--) {
    game.orders[i].timeLeft -= dt * drainRate;
    if (game.orders[i].timeLeft <= 0) {
      game.orders.splice(i, 1);
      game.streak = 0;
      ordersChanged = true;
    }
  }
  if (ordersChanged) renderOrdersDOM();
  else updateOrderBarsDOM();

  // Particles & Popups (gravity, drag, expansion & spin)
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    if (p.drag) {
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
    }
    if (weather.mode === 'WIND_GUST' && p.kind !== 'coin') {
      p.vx += weather.windX * 0.45 * dt;
    }
    if (p.gravity) p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.grow) p.size += p.grow * dt;
    if (p.spinVel) p.spin = (p.spin || 0) + p.spinVel * dt;
    p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pop = game.popups[i];
    pop.y -= 28 * dt; pop.life -= dt;
    if (pop.life <= 0) game.popups.splice(i, 1);
  }

  if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
    coopSyncAccum += dt;
    if (coopSyncAccum >= COOP_SYNC_INTERVAL) {
      coopSyncAccum = 0;
      coopMod.sendStateSync(buildCoopSnapshot());
    }
  }

  const myChef = game.chefs[game.activeChefIdx];
  if (dom.actLabel && myChef) dom.actLabel.textContent = getContextActLabel(myChef);
  updateHUD();
}

// =========================================================================
// MAIN RENDER & ANIMATION LOOP
// =========================================================================
function render() {
  const ctx = dom.ctx;
  ctx.fillStyle = '#131126';
  ctx.fillRect(0, 0, layout.stageW, layout.stageH);

  ctx.save();
  ctx.translate(layout.offsetX, layout.offsetY);
  ctx.scale(layout.scale, layout.scale);

  if (game.screenShake > 0.2) {
    ctx.translate((Math.random() - 0.5) * game.screenShake, (Math.random() - 0.5) * game.screenShake);
  }

  const invScale = layout.scale > 0 ? 1 / layout.scale : 1;
  const visLeft = -layout.offsetX * invScale;
  const visRight = (layout.stageW - layout.offsetX) * invScale;
  const visTop = -layout.offsetY * invScale;
  const visBot = (layout.stageH - layout.offsetY) * invScale;

  drawTwilightSkyAndPatrons(visLeft, visRight, visTop);
  drawTerraceWings(visLeft, visRight, visBot);
  drawWoodDeck();
  drawStations();

  for (const sp of game.spills) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.2)';
    ctx.beginPath(); ctx.ellipse(sp.x + 2, sp.y + 3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d6b48c';
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2); ctx.arc(sp.x + 6, sp.y + 3, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Safe dropped floor items with soft contact shadows
  for (const f of game.floorItems) {
    const hRatio = Math.min(1, Math.max(0, f.z / 30));
    ctx.fillStyle = 'rgba(12, 8, 22, ' + (0.28 - hRatio * 0.1).toFixed(2) + ')';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, 12 * (1 - hRatio * 0.3), 5 * (1 - hRatio * 0.3), 0, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(f.item, f.x, f.y - f.z, 20);
  }

  // Dotted toss aim preview reticle when active chef holds a tossable item
  if (game.state === 'PLAYING') {
    const activeChef = game.chefs[game.activeChefIdx];
    const preview = computeAimPreview(activeChef);
    if (preview) drawAimReticle(preview);
  }

  // Soft ambient drop shadow beneath Roomba for stronger 2.5D depth
  ctx.fillStyle = 'rgba(12, 8, 22, 0.26)';
  ctx.beginPath(); ctx.ellipse(roomba.x + 2, roomba.y + 9, 27, 17, 0, 0, Math.PI * 2); ctx.fill();
  drawRoomba();

  const sortedChefs = [...game.chefs].sort((a, b) => a.y - b.y);
  for (const c of sortedChefs) {
    // Soft ambient outer contact shadow beneath each chef
    const sFactor = Math.max(0.75, 1 + (c.hopY || 0) * 0.025);
    ctx.fillStyle = 'rgba(12, 8, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(c.x + 2, c.y + 19, 21 * sFactor, 9.5 * sFactor, 0, 0, Math.PI * 2);
    ctx.fill();
    drawChef(c);
  }

  drawRaccoon();
  drawChopPrompts();

  if (kitten.active) {
    ctx.save();
    ctx.translate(kitten.x, kitten.y - 6 + Math.sin(game.totalTime * 10) * 3);
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#231715';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -3); ctx.lineTo(-11, -13); ctx.lineTo(-3, -8); ctx.closePath();
    ctx.moveTo(10, -3); ctx.lineTo(11, -13); ctx.lineTo(3, -8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff8ee';
    ctx.beginPath(); ctx.ellipse(0, 1, 11.5, 9.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#231715';
    ctx.beginPath(); ctx.arc(-4.2, 0.5, 1.8, 0, Math.PI * 2); ctx.arc(4.2, 0.5, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f497a9';
    ctx.beginPath(); ctx.moveTo(-1.8, 2.8); ctx.lineTo(1.8, 2.8); ctx.lineTo(0, 4.8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  if (laser.active) {
    ctx.save();
    for (let i = 0; i < laser.trail.length; i++) {
      const pt = laser.trail[i];
      ctx.fillStyle = 'rgba(239, 68, 68, ' + (((i + 1) / laser.trail.length) * 0.55) + ')';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 3 + i * 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(laser.x, laser.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  for (const t of game.tossedItems) {
    const heightRatio = Math.min(1, Math.max(0, t.z / 56));
    const shScale = 1.0 - heightRatio * 0.42;
    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = 'rgba(12, 8, 22, ' + (0.32 - heightRatio * 0.1).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 9, 13.5 * shScale, 5.8 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    const airScale = 1.0 + heightRatio * 0.2;
    drawItemIcon(t.item, t.x, t.y - t.z, 22, t.angle || 0, airScale);
    ctx.restore();
  }

  for (const p of game.particles) {
    const ratio = Math.max(0, p.life / p.maxLife);
    ctx.save();
    if (p.kind === 'coin') {
      ctx.globalAlpha = Math.min(1, ratio * 1.4);
      ctx.translate(p.x, p.y);
      const rx = Math.max(1.2, Math.abs(Math.cos(p.spin || 0)) * p.size);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, p.size, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 240, 0.85)';
      ctx.beginPath(); ctx.ellipse(-rx * 0.25, -p.size * 0.25, rx * 0.28, p.size * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'sparkle') {
      ctx.globalAlpha = ratio;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin * 0.25);
      const rOuter = p.size * (0.55 + ratio * 0.55);
      const rInner = rOuter * 0.3;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 === 0 ? rOuter : rInner;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'steam' || p.kind === 'smoke' || p.kind === 'puff') {
      ctx.globalAlpha = ratio * (p.kind === 'smoke' ? 0.72 : 0.62);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.globalAlpha = ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  for (const pop of game.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = '800 ' + Math.round(16 * pop.scale) + 'px Fredoka, Nunito, sans-serif';
    ctx.fillStyle = pop.color;
    ctx.strokeStyle = '#131126';
    ctx.lineWidth = 3.5;
    ctx.textAlign = 'center';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // Floating golden VIP crown above pass window when a VIP Cat Patron order is waiting
  const vipOrderCount = game.orders.filter(o => o.vip).length;
  if (vipOrderCount > 0 && game.state === 'PLAYING') {
    const winStations = game.stations.filter(s => s.type === 'window');
    for (let i = 0; i < Math.min(vipOrderCount, winStations.length); i++) {
      const ws = winStations[i];
      const wx = ws.x + TILE / 2;
      const wy = ws.y - 12 + Math.sin(game.totalTime * 5 + i) * 3;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#231715';
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(-10, -5);
      ctx.lineTo(-3.5, 0);
      ctx.lineTo(0, -7);
      ctx.lineTo(3.5, 0);
      ctx.lineTo(10, -5);
      ctx.lineTo(9, 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(0, -7.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  drawStringLights(visLeft, visRight);
  drawWeatherEffects(visLeft, visRight, visTop, visBot);
  drawWeatherIndicator();

  // Warm pulsing golden Rush Hour Fever border glow
  if (game.feverTimer > 0 && game.state === 'PLAYING') {
    const pulse = 0.55 + 0.45 * Math.sin(game.totalTime * 7);
    const fade = Math.min(1, game.feverTimer / 2.0);
    const alpha = (0.28 + 0.28 * pulse) * fade;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, ' + alpha.toFixed(2) + ')';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, WORLD_W - 10, WORLD_H - 10);
    ctx.strokeStyle = 'rgba(254, 240, 138, ' + (alpha * 0.65).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, WORLD_W - 6, WORLD_H - 6);
    ctx.restore();
  }

  ctx.restore();
}

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

// =========================================================================
// MENU & OVERLAY HANDLERS (100% RESPONSIVE ON TOUCH & CLICK)
// =========================================================================
function leaveCoopIfActive() {
  if (coopMod) coopMod.disconnectCoop();
  coopRole = null;
  guestTargetChefs = null;
  guestReconcilePos = null;
  guestTargetRoomba = null;
  guestTargetRaccoon = null;
  actionBuffer.type = null;
  actionBuffer.expiresAt = 0;
  updateCoopHudBadge();
  updateCoopPingBadge(null);
  updateSwapBadge();
}

// Main Menu -> Level Select
document.getElementById('btn-play-levels').addEventListener('click', () => {
  sfx.unlock();
  enterFullscreenAndLock();
  leaveCoopIfActive();
  renderLevels();
  showMenuOverlay('levels');
});

// Controls hint drawer toggle on Main Menu
const btnControlsHint = document.getElementById('btn-controls-hint');
const controlsDrawer = document.getElementById('controls-drawer');
if (btnControlsHint && controlsDrawer) {
  btnControlsHint.addEventListener('click', () => {
    sfx.unlock();
    const isHidden = controlsDrawer.classList.toggle('hidden');
    btnControlsHint.setAttribute('aria-expanded', String(!isHidden));
  });
}

// Level Select -> Back to Main Menu
document.getElementById('btn-levels-back').addEventListener('click', () => {
  sfx.unlock();
  showMenuOverlay('title');
});

// Pre-Level Briefing -> Back to Level Select
document.getElementById('btn-briefing-back').addEventListener('click', () => {
  sfx.unlock();
  renderLevels();
  showMenuOverlay('levels');
});

// Unified close-overlays-and-start helper for START SHIFT, PLAY AGAIN, and NEXT LEVEL
function launchShift(targetIdx, mode) {
  sfx.unlock();
  enterFullscreenAndLock();
  const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, Number(targetIdx) || 0));

  if (mode === 'briefing') {
    if (coopRole === 'guest') {
      showBanner('timer', 'Waiting for Host (P1) to start shift...', 3.0);
      return;
    }
    if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
      coopMod.sendStartGame(safeIdx);
      startService(safeIdx, { role: 'host' });
      return;
    }
    leaveCoopIfActive();
    startService(safeIdx);
    return;
  }

  // Results modal transition guard (prevents double-tap skipping multiple levels)
  if (summaryActionLocked || game.state !== 'SUMMARY') return;
  const isNext = mode === 'next';
  if (coopRole === 'guest') {
    summaryActionLocked = true;
    if (coopMod && isCoopRemoteConnected()) coopMod.sendRequestRestart(safeIdx);
    const sumStatus = document.getElementById('sum-coop-status');
    if (sumStatus) {
      sumStatus.textContent = isNext
        ? 'Requested Level ' + (safeIdx + 1) + ' — Waiting for Host...'
        : 'Waiting for Host (P1) to restart...';
      sumStatus.className = 'coop-status-box is-waiting';
    }
    const btnPlay = document.getElementById('btn-play-again');
    const btnNext = document.getElementById('btn-next-level');
    if (btnPlay) { btnPlay.disabled = true; if (!isNext) btnPlay.textContent = 'WAITING FOR HOST...'; }
    if (btnNext) btnNext.disabled = true;
    return;
  }

  summaryActionLocked = true;
  const btnPlay = document.getElementById('btn-play-again');
  const btnNext = document.getElementById('btn-next-level');
  if (btnPlay) btnPlay.disabled = true;
  if (btnNext) btnNext.disabled = true;

  if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
    coopMod.sendRestartShift(safeIdx);
    startService(safeIdx, { role: 'host' });
    return;
  }
  startService(safeIdx);
}

// Pre-Level Briefing -> START SHIFT (Host launches both players in 2P Co-op)
document.getElementById('btn-start-shift').addEventListener('click', () => {
  launchShift(game.selectedLevelIdx, 'briefing');
});

function openCoop() {
  sfx.unlock();
  enterFullscreenAndLock();
  import('./coop.js').then((mod) => {
    coopMod = mod;
    mod.openCoopModal(startService, {
      onRoleChange: (role) => {
        coopRole = role;
        updateCoopHudBadge();
        updateSwapBadge();
      },
      onPingUpdate: (ms) => {
        updateCoopPingBadge(ms);
      },
      onRemoteAction: (action, slot, aq) => {
        if (coopRole !== 'host' || game.state !== 'PLAYING') return;
        const p2 = game.chefs[1];
        if (!p2) return;
        if (action === 'act') performAct(p2);
        else if (action === 'toss') performToss(p2);
        else if (action === 'dash') performDash(p2);
        if (typeof aq === 'number' && aq > hostLastGuestAq) hostLastGuestAq = aq;
        flushCoopSnapshot();
      },
      onRemoteTossTarget: (tx, ty, slot, aq) => {
        if (coopRole !== 'host' || game.state !== 'PLAYING') return;
        const p2 = game.chefs[1];
        if (p2) performTossToTarget(p2, tx, ty);
        if (typeof aq === 'number' && aq > hostLastGuestAq) hostLastGuestAq = aq;
        flushCoopSnapshot();
      },
      onStateSync: (snap) => {
        applyCoopSnapshot(snap);
      },
      onGameOver: (msg) => {
        if (coopRole !== 'guest') return;
        setGameState('SUMMARY');
        sfx.playServiceBell(true);
        if (typeof msg.score === 'number') game.score = msg.score;
        if (typeof msg.ordersServed === 'number') game.ordersServed = msg.ordersServed;
        if (typeof msg.bestStreak === 'number') game.bestStreak = msg.bestStreak;
        const st = typeof msg.stars === 'number' ? msg.stars : 0;
        if (st > game.levelStars[game.selectedLevelIdx]) {
          game.levelStars[game.selectedLevelIdx] = st;
          saveStars();
        }
        showSummaryOverlay(st);
      },
      onRestartShift: (levelIdx) => {
        if (coopRole !== 'guest') return;
        const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, Number(levelIdx) || 0));
        startService(safeIdx, { role: 'guest' });
      },
      onRequestRestart: (requestedLevelIdx) => {
        if (coopRole !== 'host') return;
        const isNext = Number.isFinite(requestedLevelIdx) && requestedLevelIdx > game.selectedLevelIdx && requestedLevelIdx < LEVELS.length;
        const sumStatus = document.getElementById('sum-coop-status');
        if (sumStatus) {
          sumStatus.textContent = isNext
            ? 'Player 2 (Stella) wants to advance to Level ' + (requestedLevelIdx + 1) + '!'
            : 'Player 2 (Stella) wants to play again!';
          sumStatus.className = 'coop-status-box is-connected';
        }
        const btn = document.getElementById(isNext ? 'btn-next-level' : 'btn-play-again');
        if (btn) btn.classList.add('coop-restart-pulse');
        sfx.playCatch();
      },
      onDisconnect: (reason) => {
        showBanner('signal', reason || 'Co-op connection lost.', 4.0);
      }
    });
  }).catch(() => {
    showBanner('warning', 'Could not open 2P Co-op module.', 3.0);
  });
}
document.getElementById('btn-coop').addEventListener('click', openCoop);
document.getElementById('btn-open-coop-title').addEventListener('click', openCoop);

document.getElementById('btn-fullscreen').addEventListener('click', () => {
  sfx.unlock();
  toggleFullscreenAndLock();
});

document.getElementById('btn-menu').addEventListener('click', () => {
  leaveCoopIfActive();
  setGameState('TITLE');
  dom.hud.classList.add('dimmed');
  renderLevels();
  showMenuOverlay('title');
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  launchShift(game.selectedLevelIdx, 'replay');
});

document.getElementById('btn-next-level').addEventListener('click', () => {
  launchShift(game.selectedLevelIdx + 1, 'next');
});

document.getElementById('btn-back-levels').addEventListener('click', () => {
  leaveCoopIfActive();
  setGameState('TITLE');
  dom.hud.classList.add('dimmed');
  renderLevels();
  showMenuOverlay('levels');
});

dom.btnMute.addEventListener('click', () => {
  sfx.unlock();
  dom.btnMute.innerHTML = getIconSVG(sfx.toggleMute() ? 'soundOff' : 'soundOn', 15);
});

function hydrateStaticIcons() {
  document.querySelectorAll('[data-ico]').forEach((el) => {
    const key = el.getAttribute('data-ico');
    const size = Number(el.getAttribute('data-ico-size')) || 16;
    if (key) el.innerHTML = getIconSVG(key, size);
  });
}

// =========================================================================
// IMMEDIATE SYNCHRONOUS BOOT
// =========================================================================
hydrateStaticIcons();
loadSavedStars();
initInput(triggerAction, {
  onDoubleTapToss: handleDoubleTapToss,
  canDoubleTapToss: () => {
    const idx = coopRole === 'guest' ? 1 : (coopRole === 'host' ? 0 : game.activeChefIdx);
    return canTossNow(game.chefs[idx]);
  },
  isChoppingTap: (wx, wy) => {
    const idx = coopRole === 'guest' ? 1 : (coopRole === 'host' ? 0 : game.activeChefIdx);
    return isAtChoppableBoard(game.chefs[idx], wx, wy);
  }
});
document.getElementById('title-ofelia-icon').innerHTML = getMiniChibiSVG(true);
document.getElementById('title-stella-icon').innerHTML = getMiniChibiSVG(false);
try {
  const ua = (navigator && navigator.userAgent) || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = Boolean(window.navigator && window.navigator.standalone);
  const tip = document.getElementById('ios-pwa-tip');
  if (tip && isIOS && !isStandalone) tip.classList.remove('hidden');
} catch (_) {}
updateSwapBadge();
renderLevels();
buildBistro();
game.chefs = [
  createChef(0, 2.5 * TILE, rowToY(4.5)),
  createChef(1, 9.5 * TILE, rowToY(4.5))
];
updateLayoutAndCanvas();
lastTime = performance.now();
requestAnimationFrame(gameLoop);
