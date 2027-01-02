import {
  TILE, SKY_H, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, WORLD_H, rowToY, SHIFT_DURATION,
  FEVER_DURATION, FEVER_SPEED_MULT, FEVER_TIP_MULT,
  VIP_TIME_MULT, VIP_TIP_MULT, MAX_STREAK_MULT,
  ITEM_META, RECIPES, THEMES, CHAPTERS, LEVELS, validateLevelConfig
} from './levels.js';
import { sfx, vibrate } from './audio.js';
import {
  dom, layout, game, clouds, patrons, PATRON_BREEDS, roomba, laser, kitten, weather, raccoon, raccoons,
  resetWeather, resetRaccoon, lerpAngle,
  spawnParticles, pushParticle, spawnServeBurst, addShake, addPopup, showBanner, updateHUD
} from './state.js';
import { getIconSVG, renderStarsHTML, drawIconStamp, drawPopupIcon } from './icons.js';
import {
  setGameState, getLocalMoveVector, enterFullscreenAndLock,
  toggleFullscreenAndLock, updateLayoutAndCanvas, initInput, applyJoystickPrefs
} from './input.js';
import { clampDt, syncChefPawframeFields } from './sim/engine.js';
import { getPrefs, updatePrefs, getShiftProgress, getTotalStars, recordShiftResult, markIntroSeen } from './storage.js';
import { getCoopStatusLabel } from './net.js';
import {
  makeStation, buildBistro, findTargetStation, resolveCircleRect,
  invalidateKitchenCaches, getCartOffsetX, getBargeOffsetY, getTruckGapState, getLazyAngle, getShiftElapsed,
  drawTwilightSkyAndPatrons, drawTerraceWings, drawWoodDeck, drawItemIcon,
  drawStations, drawChopPrompts, drawStringLights,
  drawWeatherEffects, drawWeatherIndicator, drawRaccoon
} from './kitchen.js';
import { getMiniChibiSVG, createChef, drawChef } from './cats.js';
import {
  isRoombaActive, resetRoomba, isRoombaTargeted, getRoombaActionLabel,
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
    { icon: 'milk_cup', label: 'Milk' },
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
    if (dom.swapLabel) dom.swapLabel.textContent = '⇄';
  } else {
    dom.btnSwap.classList.add('is-stella');
    dom.btnSwap.classList.remove('is-ofelia');
    dom.btnSwap.title = 'Active: Stella — Tap to switch to Ofelia (Tab)';
    if (dom.swapIcon) dom.swapIcon.innerHTML = getMiniChibiSVG(true);
    if (dom.swapLabel) dom.swapLabel.textContent = '⇄';
  }
}

const RECIPE_ICON_STEPS = {
  milk: ['milk_cup', '→', 'steam'],
  salmon: ['salmon_raw', '→', 'knife', '→', 'flame', '→', 'plate'],
  tartare: ['tuna_raw', '→', 'knife', '+', 'herb', '→', 'plate']
};

function renderIconEquationHTML(recipeId, iconSize = 11) {
  const seq = RECIPE_ICON_STEPS[recipeId] || [recipeId];
  return seq.map((tok) => {
    if (tok === '→' || tok === '+') {
      return '<span class="t-op">' + tok + '</span>';
    }
    return getIconSVG(tok, iconSize, 't-ico');
  }).join('');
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
      div.style.boxShadow = '0 0 8px rgba(251, 191, 36, 0.72)';
    }
    const priceLabel = o.vip
      ? getIconSVG('crown', 10) + '<span>' + (rec.price * VIP_TIP_MULT) + '</span>'
      : getIconSVG('coin', 9) + '<span>' + rec.price + '</span>';
    const initPct = Math.max(0, (o.timeLeft / o.maxTime) * 100);
    div.innerHTML =
      '<div class="ticket-head"><span class="ticket-title">' + getIconSVG(o.recipeId, 13) + '</span><span class="ticket-price">' + priceLabel + '</span></div>' +
      '<div class="ticket-flow">' + renderIconEquationHTML(o.recipeId, 10) + '</div>' +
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
    el.classList.toggle('urgent', pct < 25);
    if (pct < 25) {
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

function getPawSVG(size = 10) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' +
    '<ellipse cx="8" cy="10.8" rx="3.8" ry="3.1"/>' +
    '<circle cx="3.3" cy="6.6" r="1.6"/><circle cx="6.2" cy="4.2" r="1.6"/>' +
    '<circle cx="9.8" cy="4.2" r="1.6"/><circle cx="12.7" cy="6.6" r="1.6"/>' +
  '</svg>';
}

function getMiniLayoutSVG(kind, swatch) {
  const accent = (swatch && swatch[1]) || '#f59e0b';
  const hi = (swatch && swatch[2]) || '#d6b18f';
  const frame = '<rect x="1" y="1" width="42" height="20" rx="2.5" fill="none" stroke="' + hi + '" stroke-width="1.8" stroke-opacity="0.72"/>';
  let inner = '';
  if (kind === 'island') {
    inner = '<rect x="17" y="9" width="10" height="4" rx="1" fill="' + accent + '"/>';
  } else if (kind === 'greenhouse') {
    inner = '<rect x="14" y="9" width="8" height="4" rx="1" fill="' + accent + '"/>' +
      '<circle cx="28" cy="11" r="2.6" fill="#ea8a3c"/>';
  } else if (kind === 'split') {
    inner = '<rect x="19" y="3" width="3" height="11" rx="0.8" fill="' + accent + '"/>' +
      '<ellipse cx="11" cy="14" rx="3" ry="1.8" fill="#7dd3fc" opacity="0.85"/>' +
      '<ellipse cx="32" cy="13" rx="3.2" ry="1.8" fill="#7dd3fc" opacity="0.85"/>';
  } else if (kind === 'boats') {
    inner = '<rect x="2.5" y="2.5" width="7" height="17" rx="1" fill="#0f5c6e"/>' +
      '<rect x="3.5" y="4.5" width="5" height="4" rx="1.5" fill="' + accent + '"/>' +
      '<rect x="3.5" y="12" width="5" height="4" rx="1.5" fill="#fb8564"/>';
  } else if (kind === 'roomba') {
    inner = '<rect x="17" y="8" width="10" height="3.5" rx="1" fill="' + accent + '"/>' +
      '<circle cx="22" cy="15.5" r="2.8" fill="#f1f5f9" stroke="#1e293b" stroke-width="0.9"/>' +
      '<circle cx="11" cy="13" r="2.1" fill="#f9a8d4" opacity="0.8"/>';
  } else if (kind === 'barges') {
    inner = '<rect x="18.5" y="2" width="7" height="18" fill="#0e7490"/>' +
      '<rect x="4" y="5" width="13" height="10" rx="1.5" fill="' + accent + '" fill-opacity="0.35" stroke="' + accent + '" stroke-width="1"/>' +
      '<rect x="27" y="7" width="13" height="10" rx="1.5" fill="' + accent + '" fill-opacity="0.35" stroke="' + accent + '" stroke-width="1"/>';
  } else if (kind === 'subway') {
    inner = '<rect x="12" y="9" width="20" height="4" rx="1" fill="' + accent + '"/>' +
      '<path d="M34 5 L38 11 L34 17" fill="none" stroke="#fde047" stroke-width="1.3"/>';
  } else if (kind === 'cart') {
    inner = '<line x1="8" y1="11" x2="36" y2="11" stroke="#fbbf24" stroke-width="1.4" stroke-dasharray="2 1.5"/>' +
      '<rect x="16" y="8" width="11" height="6" rx="1.2" fill="' + accent + '" stroke="#fef3c7" stroke-width="0.9"/>';
  } else if (kind === 'ice') {
    inner = '<ellipse cx="12" cy="11" rx="5.5" ry="3.2" fill="#7dd3fc" opacity="0.65"/>' +
      '<ellipse cx="32" cy="11" rx="5.5" ry="3.2" fill="#7dd3fc" opacity="0.65"/>' +
      '<rect x="19" y="9" width="6" height="4" rx="1" fill="' + hi + '"/>';
  } else if (kind === 'trucks') {
    inner = '<rect x="18" y="2" width="8" height="18" fill="#1f242c"/>' +
      '<line x1="22" y1="4" x2="22" y2="18" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 2.5"/>' +
      '<rect x="3" y="4" width="13" height="14" rx="2" fill="' + accent + '" fill-opacity="0.4"/>' +
      '<rect x="28" y="4" width="13" height="14" rx="2" fill="' + accent + '" fill-opacity="0.4"/>';
  } else if (kind === 'lazysusan') {
    inner = '<circle cx="22" cy="11" r="6.5" fill="' + accent + '" fill-opacity="0.35" stroke="' + accent + '" stroke-width="1.3"/>' +
      '<circle cx="22" cy="11" r="1.8" fill="#fde047"/>';
  }
  return '<svg class="lc-mini-map" viewBox="0 0 44 22" aria-hidden="true">' + frame + inner + '</svg>';
}

function buildMiniGridSilhouette(lv, sw) {
  const accent = (sw && sw[1]) || '#f59e0b';
  const hi = (sw && sw[2]) || '#d6b18f';
  const stations = lv.stations || [];
  let rects = '';
  for (const s of stations) {
    const x = s.col * 3.5 + 1;
    const y = (s.row - 1) * 3.6 + 2;
    let fill = hi;
    if (s.type === 'window') fill = '#fbbf24';
    else if (s.type === 'grill' || s.type === 'steam') fill = '#fb923c';
    else if (s.type === 'sink') fill = '#38bdf8';
    else if (s.type === 'chop') fill = '#fef3c7';
    else if (s.type === 'plate_stack' || s.type === 'plate_return') fill = '#e2e8f0';
    else if (s.type === 'salmon_bin' || s.type === 'tuna_bin' || s.type === 'herb_bin' || s.type === 'milk_bin') fill = accent;
    rects += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="3.1" height="3.1" rx="0.5" fill="' + fill + '"/>';
  }
  return '<svg class="lc-mini-map" viewBox="0 0 44 22" aria-hidden="true">' +
    '<rect x="0.6" y="1" width="42.8" height="20" rx="2.5" fill="rgba(12,10,24,0.62)" stroke="' + accent + '" stroke-opacity="0.45" stroke-width="0.9"/>' +
    rects + '</svg>';
}

function renderLevels() {
  if (!levelGridEl) return;
  levelGridEl.innerHTML = '';

  const totalEl = document.getElementById('level-total-stars');
  if (totalEl) {
    const total = Math.max(
      getTotalStars(LEVELS.map(l => l.id)),
      (game.levelStars || []).reduce((acc, v) => acc + (Number(v) || 0), 0)
    );
    totalEl.innerHTML = getIconSVG('star', 13) + '<span>' + total + ' / ' + (LEVELS.length * 3) + '</span>';
  }

  LEVELS.forEach((lv, idx) => {
    const theme = THEMES[lv.themeId] || THEMES.rooftop;
    const ch = CHAPTERS.find(c => c.id === lv.chapter) || CHAPTERS[0];
    const sw = theme.swatch || ['#1e1b4b', '#f59e0b', '#7c4e32'];
    const prog = getShiftProgress(lv.id);
    const st = Math.max(game.levelStars[idx] || 0, prog.bestStars || 0);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'level-card' + (idx === game.selectedLevelIdx ? ' selected' : '') + (prog.perfect ? ' is-perfect' : '');
    const pawCount = (lv.raccoonConfig && lv.raccoonConfig.pawCount) || 1;
    const pawsHtml = '<span class="lc-paws" title="Raccoon heist ' + pawCount + '/3">' + getPawSVG(9).repeat(pawCount) + '</span>';
    const fireBadge = lv.allowFire ? '<span class="lc-fire-ico" title="Grease Fire Risk">' + getIconSVG('warn_flame', 10) + '</span>' : '';
    const roombaBadge = lv.roombaEnabled ? '<span class="lc-roomba-ico" title="Helper Roomba">' + getIconSVG('roomba', 11) + '</span>' : '';
    const perfBadge = prog.perfect ? '<span class="lc-perfect-pill">' + getIconSVG('crown', 9) + '</span>' : '';
    const recipeIcons = lv.recipes.map(id => getIconSVG(id, 13)).join('');
    const starChip = (n, amt) =>
      '<span class="lc-target-chip">' + getIconSVG('star', 8).repeat(n) + '<span>$' + amt + '</span></span>';
    const swatchGrad = 'linear-gradient(90deg, ' + sw[0] + ' 0%, ' + sw[1] + ' 55%, ' + sw[2] + ' 100%)';
    card.innerHTML =
      '<div class="lc-swatch-bar" style="background:' + swatchGrad + '"></div>' +
      '<div class="lc-top">' +
        '<div>' +
          '<div class="lc-meta-row">' +
            '<span class="lc-ch-tag" style="background:' + ch.color + '26;border-color:' + ch.color + ';color:#fff">C' + ch.id + '</span>' +
            '<span class="lc-num">#' + (idx + 1) + '</span>' +
            '<span class="lc-gimmick-tag" style="border-color:' + sw[1] + ';color:#fff">' + (lv.gimmickTag || 'Classic') + '</span>' +
            roombaBadge + fireBadge + pawsHtml + perfBadge +
          '</div>' +
          '<div class="lc-name">' + lv.name + '</div>' +
        '</div>' +
        '<div class="lc-stars">' + renderStarsHTML(st, 3, 12) + '</div>' +
      '</div>' +
      '<div class="lc-mid">' +
        '<div class="lc-desc">' + lv.desc + '</div>' +
        buildMiniGridSilhouette(lv, sw) +
      '</div>' +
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
      if (!rec) return '';
      const eq = renderIconEquationHTML(rId, 18);
      return (
        '<div class="recipe-flow-card">' +
          '<div class="rf-head">' +
            '<span class="rf-icon">' + getIconSVG(rId, 26) + '</span>' +
            '<div class="rf-price">' + getIconSVG('coin', 12) + '<span>' + rec.price + '</span></div>' +
          '</div>' +
          '<div class="rf-steps">' + eq + '</div>' +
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
    showBanner('crown', 'VIP 2x', 2.4);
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

  resetWeather(Boolean(game.level.hasWeather));
  resetRaccoon();
  buildBistro(game.level);
  invalidateKitchenCaches();
  const missingStations = validateLevelConfig(game.level);
  if (missingStations.length > 0) {
    console.warn('Level config missing required stations for', game.level.id, missingStations);
  }
  resetRoomba();

  // Reset per-shift gimmick states cleanly
  game.puddleSpawnTimer = 6.0;
  game.nappingCatStationId = null;
  game.nappingCatTimer = 0;
  game.nappingCatTwitch = false;
  game.boats = [];
  game.brakeTimer = 0;
  game.brakeWarn = false;
  game.lastBrakeCycle = -1;
  game.truckGapPx = 0;
  game.truckWarn = false;
  game.lastTruckWarn = false;

  const gInit = game.level.gimmick || { type: 'none' };
  if (gInit.type === 'napping_cat' && Array.isArray(gInit.spots) && gInit.spots.length > 0) {
    game.nappingCatStationId = gInit.spots[0];
    game.nappingCatTimer = gInit.interval || 15.5;
  } else if (gInit.type === 'puddles') {
    game.spills.push({ x: 3.2 * TILE, y: rowToY(3.45), kind: 'puddle', ph: 0.4, life: 19 });
    game.spills.push({ x: 8.15 * TILE, y: rowToY(2.55), kind: 'puddle', ph: 2.1, life: 22 });
  } else if (gInit.type === 'bubbles') {
    game.spills.push({ x: 3.2 * TILE, y: rowToY(3.2), kind: 'bubble', ph: 0.3 });
    game.spills.push({ x: 8.8 * TILE, y: rowToY(3.1), kind: 'bubble', ph: 1.8 });
    game.spills.push({ x: 6.0 * TILE, y: rowToY(4.45), kind: 'bubble', ph: 3.2 });
  } else if (gInit.type === 'ice_patches') {
    game.spills.push({ x: 3.1 * TILE, y: rowToY(3.0), kind: 'ice', ph: 0.1 });
    game.spills.push({ x: 8.9 * TILE, y: rowToY(3.0), kind: 'ice', ph: 1.2 });
    game.spills.push({ x: 6.0 * TILE, y: rowToY(4.35), kind: 'ice', ph: 2.4 });
  } else if (gInit.type === 'boats') {
    const items = gInit.items || ['salmon_raw', 'tuna_raw', 'herb'];
    const spacing = gInit.spacing || 92;
    const total = Math.ceil((WORLD_H - SKY_H + 160) / spacing);
    for (let i = 0; i < total; i++) {
      game.boats.push({ x: TILE * 0.5, y: SKY_H + i * spacing, item: items[i % items.length] });
    }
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

  game.missedOrders = 0;
  game.lastCountdownSec = 11;
  game.timesUpTimer = 0;
  game.shiftTimer = game.level.shiftDuration || SHIFT_DURATION;
  game.introTimer = 1.6;
  game.introBeat = 'READY?';

  // Unified overlay dismissal & phase entry (INTRO locks clock + input until ORDER UP!)
  showMenuOverlay('none');
  dom.summaryOverlay.classList.add('hidden');
  dom.coopOverlay.classList.add('hidden');
  const pOv = document.getElementById('pause-overlay');
  if (pOv) pOv.classList.add('hidden');
  dom.hud.classList.remove('dimmed');
  updateUrgencyVignette();
  setGameState('INTRO');
  sfx.setSizzleLevel(0);
  sfx.setMusicState(false, false);

  const unseen = !getShiftProgress(game.level.id).seenIntro;
  const hint = unseen && game.level.gimmickTag && game.level.gimmickTag !== 'Classic' ? game.level.gimmickTag : '';
  showPhaseBanner('READY?', '', hint);

  updateCoopHudBadge();
  updateSwapBadge();
  updateHUD();
  renderOrdersDOM();
  updateLayoutAndCanvas();

  flushCoopSnapshot();
}

let receiptAnimRaf = 0;
let receiptFinalLabel = '';

function showPhaseBanner(text, variantClass = '', subText = '') {
  const ov = document.getElementById('phase-overlay');
  const pill = document.getElementById('phase-pill');
  const txt = document.getElementById('phase-text');
  const sub = document.getElementById('phase-sub');
  if (!ov || !pill || !txt) return;
  ov.classList.remove('hidden');
  pill.classList.remove('is-order-up', 'is-times-up', 'pop');
  if (variantClass) pill.classList.add(variantClass);
  txt.textContent = text;
  if (sub) {
    if (subText) {
      sub.textContent = subText;
      sub.classList.remove('hidden');
    } else {
      sub.classList.add('hidden');
    }
  }
  void pill.offsetWidth;
  pill.classList.add('pop');
}

function hidePhaseBanner() {
  const ov = document.getElementById('phase-overlay');
  if (ov) ov.classList.add('hidden');
  const sub = document.getElementById('phase-sub');
  if (sub) sub.classList.add('hidden');
}

function flashSkylineCountdown(num) {
  const el = document.getElementById('skyline-countdown');
  if (!el) return;
  el.textContent = String(num);
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function updateUrgencyVignette() {
  const vig = document.getElementById('urgency-vignette');
  if (!vig) return;
  const active = game.state === 'PLAYING' && game.shiftTimer > 0 && game.shiftTimer <= 10 && !getPrefs().reduceMotion;
  vig.classList.toggle('active', active);
}

function clearPacingOverlays() {
  hidePhaseBanner();
  const vig = document.getElementById('urgency-vignette');
  if (vig) vig.classList.remove('active');
  const sc = document.getElementById('skyline-countdown');
  if (sc) sc.classList.remove('pop');
}

function triggerTimesUp() {
  if (game.state === 'TIMES_UP' || game.state === 'SUMMARY') return;
  game.shiftTimer = 0;
  game.timesUpTimer = 1.1;
  setGameState('TIMES_UP');
  sfx.setSizzleLevel(0);
  sfx.setMusicState(false, false);
  sfx.playBuzzer();
  sfx.playServiceBell(true);
  updateUrgencyVignette();
  updateHUD();
  showPhaseBanner("TIME'S UP!", 'is-times-up', '');
}

function showSummaryOverlay(st, badgeSuffix = '') {
  document.getElementById('sum-level').textContent = game.level.name;
  document.getElementById('sum-stars').innerHTML = renderStarsHTML(st, 3, 34);
  document.getElementById('sum-stats').textContent = 'Orders Served: ' + game.ordersServed + ' • Best Streak: x' + Math.max(1, game.bestStreak);

  const sumScoreEl = document.getElementById('sum-score');
  const targetScore = Math.max(0, Math.round(game.score || 0));
  receiptFinalLabel = 'Total Tips: $' + targetScore + badgeSuffix;
  if (receiptAnimRaf) { cancelAnimationFrame(receiptAnimRaf); receiptAnimRaf = 0; }
  if (sumScoreEl) {
    const startTs = performance.now();
    const durMs = targetScore > 0 ? 780 : 0;
    const step = (now) => {
      const p = durMs > 0 ? Math.min(1, (now - startTs) / durMs) : 1;
      const eased = 1 - Math.pow(1 - p, 3);
      if (p < 1) {
        sumScoreEl.textContent = 'Total Tips: $' + Math.round(targetScore * eased);
        receiptAnimRaf = requestAnimationFrame(step);
      } else {
        sumScoreEl.textContent = receiptFinalLabel;
        receiptAnimRaf = 0;
      }
    };
    if (durMs > 0) {
      sumScoreEl.textContent = 'Total Tips: $0';
      receiptAnimRaf = requestAnimationFrame(step);
    } else {
      sumScoreEl.textContent = receiptFinalLabel;
    }
  }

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
  hidePhaseBanner();
  setGameState('SUMMARY');
  sfx.setSizzleLevel(0);
  sfx.setMusicState(false, false);

  let st = 0;
  if (game.score >= game.level.stars[0]) st = 1;
  if (game.score >= game.level.stars[1]) st = 2;
  if (game.score >= game.level.stars[2]) st = 3;
  const isPerfect = st === 3 && (game.missedOrders || 0) === 0;
  const saved = recordShiftResult(game.level.id, game.score, st, isPerfect);
  if (st > game.levelStars[game.selectedLevelIdx]) {
    game.levelStars[game.selectedLevelIdx] = st;
    saveStars();
  }
  for (let i = 1; i <= st; i++) {
    setTimeout(() => sfx.playStarChord(i), i * 190);
  }

  if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
    coopMod.sendGameOver({
      score: game.score,
      ordersServed: game.ordersServed,
      bestStreak: game.bestStreak,
      stars: st
    });
  }
  const suffix = (saved.isNewBest ? '  ★ NEW BEST!' : '') + (isPerfect ? '  👑 PERFECT!' : '');
  showSummaryOverlay(st, suffix);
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
      hy: r1(c.hopY), tl: r2(c.tilt || 0), tr: r1(c.turboTimer || 0)
    })),
    s: activeStations,
    rm: [
      r1(roomba.x), r1(roomba.y), r2(roomba.angle), r1(roomba.spin),
      roomba.item, roomba.mode, r1(roomba.turboTimer), r2(roomba.ledBlink),
      r2(Number.isFinite(roomba.visualAngle) ? roomba.visualAngle : roomba.angle),
      r2(roomba.boopWave || 0), r2(roomba.boopSquash || 0)
    ],
    w: [weather.mode, r1(weather.timer), weather.windDir, Math.round(weather.windX), Math.round(weather.windY)],
    rcs: raccoons.filter(r => r && r.active).map(r => [
      r.id, r.phase, r1(r.x), r1(r.y), r.facingX,
      r.stolenItem, r2(r.stealTimer), r2(r.stealDuration),
      r1(r.hopZ), r1(r.animT), r.scared ? 1 : 0, r.scuffCount || 0,
      r2(r.escapeTimer || 0), r2(r.bribeTimer || 0), r.bribeItem || null,
      r1(r.entryX || r.x), r1(r.entryY || r.y)
    ]),
    ls: laser.active ? [r1(laser.x), r1(laser.y), laser.trail.map(pt => [r1(pt.x), r1(pt.y)])] : null,
    kt: kitten.active ? [r1(kitten.x), r1(kitten.y), kitten.stationId] : null,
    ti: game.tossedItems.map(it => [
      it.id || 0, it.item, r1(it.x), r1(it.y), r1(it.z),
      r2(it.angle || 0), it.ownerIdx,
      r1(it.vx || 0), r1(it.vy || 0), r1(it.vz || 0),
      r1(it.spinVel !== undefined ? it.spinVel : 10)
    ]),
    fi: game.floorItems.map(f => [f.item, r1(f.x), r1(f.y), r1(f.z)]),
    sp: game.spills.map(sp => [r1(sp.x), r1(sp.y), sp.kind === 'pawprint' ? 5 : (sp.kind === 'ice' ? 4 : (sp.kind === 'bubble' ? 3 : (sp.kind === 'puddle' ? 2 : (sp.kind === 'dust' ? 1 : 0))))]),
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
    addPopup(wx + 12, wy + 8, '+$' + scoreDelta, '#fde047', 1.15, 'coin');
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
        if (typeof sc.tr === 'number') c.turboTimer = sc.tr;
      } else {
        // Remote chef (Host P1 Ofelia): smooth interpolation (angle lerps in update loop)
        if (Math.hypot(sc.x - c.x, sc.y - c.y) > 110) {
          c.x = sc.x; c.y = sc.y;
          setChefFacingAngle(c, targetAngle);
        }
        c.vx = sc.vx; c.vy = sc.vy;
        c.held = sc.h;
        c.dashTimer = sc.dt; c.workTimer = sc.wt; c.walkPhase = sc.wp;
        if (typeof sc.tr === 'number') c.turboTimer = sc.tr;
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
    if (typeof rm[8] === 'number') roomba.visualAngle = rm[8];
    if (typeof rm[9] === 'number') roomba.boopWave = rm[9];
    if (typeof rm[10] === 'number') roomba.boopSquash = rm[10];
  }

  // Weather
  if (snap.w) {
    weather.mode = snap.w[0];
    weather.timer = snap.w[1];
    weather.windDir = snap.w[2];
    weather.windX = snap.w[3];
    weather.windY = snap.w[4];
  }

  // Multi-raccoon heist sync (up to 2 raccoons for Shift 9-11 double raids)
  if (Array.isArray(snap.rcs)) {
    const incoming = snap.rcs;
    if (incoming.length === 0) {
      raccoon.active = false;
      raccoons.length = 1;
      raccoons[0] = raccoon;
      game.raccoons = raccoons;
      guestTargetRaccoon = null;
    } else {
      for (let i = 0; i < incoming.length; i++) {
        const rc = incoming[i];
        let slot = raccoons[i];
        if (!slot) { slot = makeRaccoonSlot(rc[0] || (i + 1)); raccoons[i] = slot; }
        const wasActive = slot.active;
        slot.id = rc[0]; slot.active = true; slot.phase = rc[1];
        if (i === 0) guestTargetRaccoon = { x: rc[2], y: rc[3], hz: rc[8] };
        if (!wasActive || Math.hypot(rc[2] - slot.x, rc[3] - slot.y) > 110) {
          slot.x = rc[2]; slot.y = rc[3]; slot.hopZ = rc[8];
        } else if (i > 0) {
          slot.x += (rc[2] - slot.x) * 0.45;
          slot.y += (rc[3] - slot.y) * 0.45;
          slot.hopZ = rc[8];
        }
        slot.facingX = rc[4]; slot.stolenItem = rc[5];
        slot.stealTimer = rc[6]; slot.stealDuration = rc[7];
        slot.animT = rc[9]; slot.scared = Boolean(rc[10]);
        slot.scuffCount = rc[11] || 0; slot.escapeTimer = rc[12] || 0;
        slot.bribeTimer = rc[13] || 0; slot.bribeItem = rc[14] || null;
        slot.entryX = rc[15]; slot.entryY = rc[16];
      }
      raccoons.length = incoming.length;
      game.raccoons = raccoons;
    }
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
  const SPILL_KINDS = ['crumb', 'dust', 'puddle', 'bubble', 'ice', 'pawprint'];
  game.spills = (snap.sp || []).map(pt => ({ x: pt[0], y: pt[1], kind: SPILL_KINDS[pt[2]] || 'crumb' }));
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
  game.floorItems.push({ item, x: pt.x, y: pt.y, z: 10, vz: initialVz, bounce: 0.45, graceUntil: null });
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
    addPopup(s.x + TILE / 2, s.y + 6, '', '#fb923c', 1.0, 'flame');
  } else if (landing.action === 'start_steam') {
    s.item = 'milk_cup'; s.progress = 0;
    sfx.playSteam();
    spawnParticles(s.x + TILE / 2, s.y + 16, 'rgba(255,252,245,0.82)', 6, 55, 4.2, { kind: 'steam', upBias: 32, grow: 5 });
    spawnParticles(s.x + TILE / 2, s.y + 18, '#e0f2fe', 7, 45, 4.5, { kind: 'puff', upBias: 42, grow: 5 });
  } else if (landing.action === 'combine') {
    s.item = landing.result; s.progress = 0; s.burnProgress = 0;
    sfx.playPop();
    const isPlated = landing.result === 'plate_salmon' || landing.result === 'plate_tartare';
    spawnParticles(s.x + TILE / 2, s.y + TILE / 2, isPlated ? '#fde047' : '#34d399', 8, 95, 4.2, { kind: 'sparkle', upBias: 20, drag: 2.4 });
    addPopup(s.x + TILE / 2, s.y + 6, '', isPlated ? '#fde047' : '#34d399', 1.05, isPlated ? 'plate' : 'check');
  }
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
          showBanner('wind', weather.windDir > 0 ? '→ → →' : '← ← ←', 2.8);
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
          showBanner('rain', '-30%', 2.8);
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

const RACCOON_BRIBE_ITEMS = new Set(['burnt', 'salmon_raw', 'tuna_raw', 'herb', 'milk_cup']);

function getRaccoonCfg() {
  return (game.level && game.level.raccoonConfig) || {
    maxActive: 1, baseCooldown: 24, minCooldown: 14, stealTime: 2.3,
    sprintSpeed: 130, decoyChance: 0, pawCount: 1, entries: ['left_low', 'right_low'], tier: 1
  };
}

function getItemHeistPriority(item) {
  if (!item || item === 'burnt' || item === 'plate_clean' || item === 'plate_dirty') return 0;
  if (item === 'plate_salmon' || item === 'plate_tartare' || item === 'milk_warm') return 4;
  if (item === 'salmon_grilled' || item === 'tartare_ready') return 3;
  if (item === 'salmon_sliced' || item === 'tuna_diced' || item === 'plate_tuna' || item === 'plate_herb') return 2;
  return 1;
}

function getRaccoonEntryCoords(entryId) {
  switch (entryId) {
    case 'left_high':  return { sx: -34, sy: rowToY(2.4), ex: 18, ey: rowToY(2.4), face: 1 };
    case 'right_high': return { sx: WORLD_W + 34, sy: rowToY(2.4), ex: WORLD_W - 18, ey: rowToY(2.4), face: -1 };
    case 'right_mid':  return { sx: WORLD_W + 34, sy: rowToY(3.3), ex: WORLD_W - 18, ey: rowToY(3.3), face: -1 };
    case 'bot_mid':    return { sx: WORLD_W * 0.5, sy: WORLD_H + 24, ex: WORLD_W * 0.5, ey: FLOOR_BOT_Y - 12, face: 1 };
    case 'right_low':  return { sx: WORLD_W + 34, sy: rowToY(4.4), ex: WORLD_W - 18, ey: rowToY(4.4), face: -1 };
    case 'left_low':
    default:           return { sx: -34, sy: rowToY(4.4), ex: 18, ey: rowToY(4.4), face: 1 };
  }
}

function findBestHeistTarget() {
  let best = null;
  let bestScore = -1;
  for (const s of game.stations) {
    if (s.type !== 'counter' && s.type !== 'chop' && s.type !== 'grill' && s.type !== 'steam') continue;
    if (game.nappingCatStationId && game.nappingCatStationId === s.id) continue;
    const pr = getItemHeistPriority(s.item);
    if (pr <= 0) continue;
    const score = pr * 10 + Math.random() * 2.5;
    if (score > bestScore) {
      bestScore = score;
      let tx = s.x + TILE / 2;
      let ty = s.row >= 5 ? s.y - 18 : s.y + TILE + 18;
      tx = Math.max(TILE + 20, Math.min(WORLD_W - TILE - 20, tx));
      ty = Math.max(FLOOR_TOP_Y + 20, Math.min(FLOOR_BOT_Y - 20, ty));
      best = { kind: 'station', stationId: s.id, x: tx, y: ty, item: s.item };
    }
  }
  for (let i = 0; i < game.floorItems.length; i++) {
    const f = game.floorItems[i];
    if ((f.z || 0) > 2) continue;
    const pr = getItemHeistPriority(f.item);
    if (pr <= 0) continue;
    const score = pr * 9.2 + Math.random() * 2;
    if (score > bestScore) {
      bestScore = score;
      best = { kind: 'floor', floorIdx: i, x: f.x, y: f.y, item: f.item };
    }
  }
  return best;
}

function emitRaccoonEvt(payload) {
  if (coopRole === 'host' && coopMod && isCoopRemoteConnected() && coopMod.sendRaccoonEvent) {
    coopMod.sendRaccoonEvent(payload);
  }
}

function spawnPawPrintTrail(rc) {
  const count = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const ox = (Math.random() - 0.5) * 34;
    const oy = (Math.random() - 0.5) * 20;
    const px = Math.max(TILE + 22, Math.min(WORLD_W - TILE - 22, rc.x + ox));
    const py = Math.max(FLOOR_TOP_Y + 18, Math.min(FLOOR_BOT_Y - 18, rc.y + 8 + oy));
    const hitSt = game.stations.some(s => px > s.x - 10 && px < s.x + (s.w || TILE) + 10 && py > s.y - 10 && py < s.y + TILE + 10);
    if (!hitSt && game.spills.length < 10) {
      game.spills.push({ x: px, y: py, kind: 'pawprint', life: 8.0 });
    }
  }
}

function computeScaledCooldown(cfg) {
  // Reward tidy kitchens: trash clutter & settled floor items shorten raid cooldown by up to ~35%
  const clutter = Math.min(5, (game.trashClutter || 0) + game.floorItems.length * 0.8);
  const mult = Math.max(0.65, 1.0 - clutter * 0.07);
  const base = cfg.minCooldown + Math.random() * Math.max(2, cfg.baseCooldown - cfg.minCooldown);
  return Math.max(cfg.minCooldown * 0.72, base * mult);
}

function scareSingleRaccoon(rc) {
  if (!rc || !rc.active || (rc.phase === 'ESCAPE' && rc.scared) || rc.phase === 'TELEGRAPH' || rc.phase === 'DECOY_PEEK') return;
  const hadStolen = Boolean(rc.stolenItem);
  if (rc.stolenItem) {
    dropItemToFloor(rc.stolenItem, rc.x, rc.y, 165);
    rc.stolenItem = null;
  }
  rc.phase = 'ESCAPE';
  rc.scared = true;
  rc.scuffCount = 0;
  rc.hopZ = 10;
  spawnPawPrintTrail(rc);

  // Harder shifts (tier >= 3): bolting raccoon occasionally nudges 1 nearby counter item onto the floor
  const cfg = getRaccoonCfg();
  if ((cfg.tier || 1) >= 3 && Math.random() < 0.42) {
    const nearSt = game.stations.find(s =>
      (s.type === 'counter' || s.type === 'chop') && s.item &&
      Math.hypot(s.x + TILE / 2 - rc.x, s.y + TILE / 2 - rc.y) < 76
    );
    if (nearSt) {
      dropItemToFloor(nearSt.item, rc.x + (Math.random() - 0.5) * 20, rc.y, 120);
      nearSt.item = null;
      addPopup(nearSt.x + TILE / 2, nearSt.y + 4, '', '#fb923c', 0.95, 'warn');
    }
  }

  game.score += 15;
  sfx.playCatch();
  vibrate([10, 14, 18]);
  addShake(2.4);
  spawnParticles(rc.x, rc.y - 8, '#fde047', 10, 132, 5.2, { kind: 'sparkle', upBias: 24, drag: 2.3 });
  addPopup(rc.x, rc.y - 28, '+$15', hadStolen ? '#34d399' : '#fde047', 1.12, 'raccoon');
  emitRaccoonEvt({ evt: 'INTERCEPT', id: rc.id, x: Math.round(rc.x), y: Math.round(rc.y), saved: hadStolen });
  updateHUD();
}

function scareRaccoon() {
  scareSingleRaccoon(raccoon);
}

function tryBribeRaccoon(rc, item) {
  if (!rc || !rc.active || rc.phase === 'TELEGRAPH' || rc.phase === 'DECOY_PEEK' || rc.phase === 'BRIBED') return false;
  if (!RACCOON_BRIBE_ITEMS.has(item)) return false;
  if (rc.stolenItem) {
    dropItemToFloor(rc.stolenItem, rc.x, rc.y, 150);
    rc.stolenItem = null;
  }
  rc.phase = 'BRIBED';
  rc.bribeItem = item;
  rc.bribeTimer = 5.5;
  rc.scuffCount = 0;
  sfx.playPop();
  spawnParticles(rc.x, rc.y - 8, '#34d399', 8, 95, 4.0, { kind: 'sparkle', upBias: 22, drag: 2.4 });
  addPopup(rc.x, rc.y - 28, '5.5s', '#34d399', 1.02, 'raccoon');
  emitRaccoonEvt({ evt: 'BRIBE', id: rc.id, item, x: Math.round(rc.x), y: Math.round(rc.y) });
  return true;
}

function makeRaccoonSlot(id) {
  return {
    id, active: false, phase: 'TELEGRAPH',
    x: -36, y: rowToY(4.5), entryX: 18, entryY: rowToY(4.5),
    exitX: -48, exitY: rowToY(4.5), targetX: 0, targetY: 0,
    targetStationId: null, targetFloorIdx: -1,
    stealTimer: 0, stealDuration: 2.5, telegraphTimer: 0,
    bribeTimer: 0, escapeTimer: 0, escapeDuration: 3.0,
    scuffCount: 0, scuffResetTimer: 0,
    stolenItem: null, bribeItem: null,
    scared: false, isDecoy: false,
    cooldown: 22, facingX: 1, animT: 0, hopZ: 0
  };
}

function beginRaccoonRaid(rc, cfg, avoidEntry = null) {
  const target = findBestHeistTarget();
  if (!target) {
    rc.cooldown = 3.2;
    return false;
  }
  const entries = (cfg.entries && cfg.entries.length > 0 ? cfg.entries : ['left_low', 'right_low'])
    .filter(e => e !== avoidEntry);
  const entryId = entries[Math.floor(Math.random() * entries.length)] || 'left_low';
  const ec = getRaccoonEntryCoords(entryId);
  const doDecoy = (cfg.decoyChance || 0) > 0 && Math.random() < cfg.decoyChance;

  rc.active = true;
  rc.isDecoy = doDecoy;
  rc.phase = doDecoy ? 'DECOY_PEEK' : 'TELEGRAPH';
  rc.telegraphTimer = doDecoy ? 1.05 : 1.25;
  rc.entryId = entryId;
  rc.entryX = ec.ex; rc.entryY = ec.ey;
  rc.x = ec.sx; rc.y = ec.sy;
  rc.exitX = ec.sx - ec.face * 18; rc.exitY = ec.sy;
  rc.facingX = ec.face;
  rc.targetStationId = target.kind === 'station' ? target.stationId : null;
  rc.targetFloorIdx = target.kind === 'floor' ? target.floorIdx : -1;
  rc.targetX = target.x; rc.targetY = target.y;
  rc.stealTimer = 0; rc.stealDuration = cfg.stealTime || 2.3;
  rc.escapeTimer = 0; rc.escapeDuration = 3.0;
  rc.bribeTimer = 0; rc.bribeItem = null;
  rc.stolenItem = null; rc.scared = false;
  rc.scuffCount = 0; rc.scuffResetTimer = 0;
  rc.animT = 0; rc.hopZ = 0;

  sfx.playRaccoonWarning();
  showBanner('raccoon', doDecoy ? '? !' : '!', 2.2);
  emitRaccoonEvt({ evt: 'SPAWN', id: rc.id, decoy: doDecoy, entryId });
  return true;
}

function updateSingleRaccoon(rc, dt, cfg) {
  if (!rc.active) {
    rc.cooldown -= dt;
    if (rc.cooldown <= 0) {
      const otherEntry = raccoons.find(o => o !== rc && o.active)?.entryId || null;
      beginRaccoonRaid(rc, cfg, otherEntry);
    }
    return;
  }

  rc.animT += dt;
  if (rc.hopZ > 0) rc.hopZ = Math.max(0, rc.hopZ - dt * 36);
  if (rc.scuffResetTimer > 0) {
    rc.scuffResetTimer -= dt;
    if (rc.scuffResetTimer <= 0) rc.scuffCount = 0;
  }

  // Real intercept: DASH collision ONLY (no passive walking scare!)
  if (rc.phase === 'CLIMB_IN' || rc.phase === 'STEALING' || (rc.phase === 'ESCAPE' && !rc.scared)) {
    for (const c of game.chefs) {
      if (c.dashTimer > 0 && Math.hypot(c.x - rc.x, c.y - rc.y) < 68) {
        scareSingleRaccoon(rc);
        break;
      }
    }
  }

  if (rc.phase === 'DECOY_PEEK') {
    rc.telegraphTimer -= dt;
    if (rc.telegraphTimer <= 0) {
      // Switch to opposite entry edge for the real raid!
      const opp = (rc.entryId && rc.entryId.startsWith('left')) ? 'right_low' : 'left_low';
      const ec = getRaccoonEntryCoords(opp);
      rc.entryId = opp;
      rc.entryX = ec.ex; rc.entryY = ec.ey;
      rc.x = ec.sx; rc.y = ec.sy;
      rc.exitX = ec.sx - ec.face * 18; rc.exitY = ec.sy;
      rc.facingX = ec.face;
      rc.isDecoy = false;
      rc.phase = 'TELEGRAPH';
      rc.telegraphTimer = 1.15;
      sfx.playRaccoonWarning();
    }
    return;
  }

  if (rc.phase === 'TELEGRAPH') {
    rc.telegraphTimer -= dt;
    if (rc.telegraphTimer <= 0) {
      rc.phase = 'CLIMB_IN';
    }
    return;
  }

  if (rc.phase === 'BRIBED') {
    rc.bribeTimer -= dt;
    if (rc.bribeTimer <= 0) {
      rc.bribeItem = null;
      rc.phase = 'ESCAPE';
      rc.scared = true;
    }
    return;
  }

  const targetSt = rc.targetStationId ? game.stations.find(s => s.id === rc.targetStationId) : null;
  const targetFl = (!targetSt && rc.targetFloorIdx >= 0) ? game.floorItems[rc.targetFloorIdx] : null;
  const targetItem = targetSt ? targetSt.item : (targetFl ? targetFl.item : null);

  if (rc.phase === 'CLIMB_IN') {
    if (!targetItem || getItemHeistPriority(targetItem) <= 0) {
      const next = findBestHeistTarget();
      if (!next) { rc.phase = 'ESCAPE'; return; }
      rc.targetStationId = next.kind === 'station' ? next.stationId : null;
      rc.targetFloorIdx = next.kind === 'floor' ? next.floorIdx : -1;
      rc.targetX = next.x; rc.targetY = next.y;
    }
    const dx = rc.targetX - rc.x, dy = rc.targetY - rc.y;
    const dist = Math.hypot(dx, dy) || 1;
    rc.facingX = dx >= 0 ? 1 : -1;
    if (dist < 12) {
      rc.phase = 'STEALING';
      rc.stealTimer = 0;
    } else {
      const walkSpd = (cfg.sprintSpeed || 130) * 0.72;
      rc.x += (dx / dist) * walkSpd * dt;
      rc.y += (dy / dist) * walkSpd * dt;
    }
  } else if (rc.phase === 'STEALING') {
    if (!targetItem || getItemHeistPriority(targetItem) <= 0) {
      rc.phase = 'ESCAPE';
      return;
    }
    rc.stealTimer += dt;
    if (rc.stealTimer >= rc.stealDuration) {
      let stolen = null;
      if (targetSt && targetSt.item) { stolen = targetSt.item; targetSt.item = null; }
      else if (targetFl) { stolen = targetFl.item; game.floorItems.splice(rc.targetFloorIdx, 1); }
      if (stolen) {
        rc.stolenItem = stolen;
        rc.phase = 'ESCAPE';
        rc.escapeTimer = 0;
        rc.escapeDuration = 3.0;
        const meta = ITEM_META[stolen];
        sfx.playRaccoonLaugh();
        addPopup(rc.x, rc.y - 28, '!', '#fb923c', 1.08, 'raccoon');
        spawnParticles(rc.x, rc.y - 4, '#9ca3af', 8, 95, 3.6, { kind: 'puff', drag: 2.8 });
        emitRaccoonEvt({ evt: 'STEAL', id: rc.id, item: stolen });
      } else {
        rc.phase = 'ESCAPE';
      }
    }
  } else if (rc.phase === 'ESCAPE') {
    const dx = rc.exitX - rc.x, dy = rc.exitY - rc.y;
    const dist = Math.hypot(dx, dy) || 1;
    rc.facingX = dx >= 0 ? 1 : -1;
    const escSpd = rc.scared ? 240 : (cfg.sprintSpeed || 130);
    rc.x += (dx / dist) * escSpd * dt;
    rc.y += (dy / dist) * escSpd * dt;

    if (rc.stolenItem && !rc.scared) {
      rc.escapeTimer += dt;
    }

    const escaped = dist < 16 || rc.x < -44 || rc.x > WORLD_W + 44 || rc.y > WORLD_H + 34 || (rc.stolenItem && !rc.scared && rc.escapeTimer >= rc.escapeDuration);
    if (escaped) {
      if (rc.stolenItem) {
        if (PLATED_HOLDABLES.has(rc.stolenItem)) game.dirtyReturnTimers.push(3.5);
        sfx.playRaccoonLaugh();
        addPopup(Math.max(54, Math.min(WORLD_W - 54, rc.x)), Math.max(FLOOR_TOP_Y + 20, Math.min(FLOOR_BOT_Y - 12, rc.y - 18)), '−', '#ef4444', 1.15, 'raccoon');
      }
      rc.active = false;
      rc.stolenItem = null;
      rc.bribeItem = null;
      rc.scared = false;
      rc.scuffCount = 0;
      rc.cooldown = computeScaledCooldown(cfg);
    }
  }
}

function updateRaccoon(dt) {
  const cfg = getRaccoonCfg();
  const maxActive = cfg.maxActive || 1;
  while (raccoons.length < maxActive) {
    const r2 = makeRaccoonSlot(raccoons.length + 1);
    r2.cooldown = computeScaledCooldown(cfg) + 12;
    raccoons.push(r2);
  }
  if (raccoons.length > maxActive) raccoons.length = maxActive;
  game.raccoons = raccoons;
  for (const rc of raccoons) {
    updateSingleRaccoon(rc, dt, cfg);
  }
}

function findInteractableRaccoon(chef) {
  for (const rc of raccoons) {
    if (!rc || !rc.active) continue;
    if (rc.phase === 'TELEGRAPH' || rc.phase === 'DECOY_PEEK' || rc.phase === 'BRIBED') continue;
    if (rc.phase === 'ESCAPE' && rc.scared) continue;
    if (Math.hypot(chef.x - rc.x, chef.y - rc.y) < 70) return rc;
  }
  return null;
}

// =========================================================================
// STATION INTERACTIONS (ACT, TOSS, DASH, SWAP)
// =========================================================================
function getContextActLabel(chef) {
  if (laser.active && Math.hypot(chef.x - laser.x, chef.y - laser.y) < 58) return 'POUNCE';
  if (kitten.active && Math.hypot(chef.x - kitten.x, chef.y - kitten.y) < 64) return 'PET';
  const nearRc = findInteractableRaccoon(chef);
  if (nearRc) return nearRc.scuffCount >= 1 ? 'SHOO!' : 'SCUFF';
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

  // 0. Real raccoon intercept: requires 2 rapid ACT taps (or instant Dash collision)
  const nearRc = findInteractableRaccoon(chef);
  if (nearRc) {
    nearRc.scuffCount = (nearRc.scuffCount || 0) + 1;
    nearRc.scuffResetTimer = 1.25;
    if (nearRc.scuffCount >= 2) {
      scareSingleRaccoon(nearRc);
    } else {
      nearRc.hopZ = 6;
      sfx.playPop();
      vibrate(8);
      spawnParticles(nearRc.x, nearRc.y - 6, '#fde047', 5, 80, 3.0);
      addPopup(nearRc.x, nearRc.y - 26, '1/2', '#fde047', 0.98, 'raccoon');
    }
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
    addPopup(laser.x, laser.y - 16, '+$15', '#fcd34d', 1.12, 'laser');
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
    addPopup(kitten.x, kitten.y - 20, '+$20', '#f472b6', 1.12, 'cat');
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

  // 3.6. Grab raw ingredient from passing floating boat (Shift 4: Sakura Pondside Tea Deck)
  if (!chef.held && Array.isArray(game.boats) && game.boats.length > 0 && chef.x < TILE * 2.15) {
    let bestBoat = null, bestBD = 88;
    for (const b of game.boats) {
      const d = Math.hypot(chef.x - b.x, chef.y - b.y);
      if (d < bestBD) { bestBD = d; bestBoat = b; }
    }
    if (bestBoat) {
      chef.held = bestBoat.item;
      chef.scaleX = 0.88; chef.scaleY = 1.16; chef.hopVy = -82;
      sfx.playPop();
      spawnParticles(bestBoat.x + 12, bestBoat.y, '#fbcfe8', 5, 70, 3.0);
      return;
    }
  }

  const s = findTargetStation(chef);
  if (!s) return;

  // Block Shift 2 counter currently occupied by the chubby napping tabby
  if (game.nappingCatStationId && game.nappingCatStationId === s.id) {
    addPopup(s.x + TILE / 2, s.y + 8, 'zzz', '#fef08a', 0.98, 'cat');
    sfx.playMeow();
    return;
  }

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
          showBanner('fever', 'FEVER 12s', 3.0);
        }

        const streakMult = Math.min(MAX_STREAK_MULT, Math.max(1, game.streak));
        const feverBonus = game.feverTimer > 0 ? FEVER_TIP_MULT : 1.0;
        const vipBonus = ord.vip ? VIP_TIP_MULT : 1.0;
        const earned = Math.round(rec.price * game.level.tipMult * streakMult * feverBonus * vipBonus);
        game.score += earned;

        if (chef.held !== 'milk_warm') game.dirtyReturnTimers.push(4.5 + Math.random() * 5.0);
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
        const label = '+$' + earned;
        addPopup(s.x + TILE / 2, s.y + 8, label, ord.vip ? '#fde047' : (triggeredFever ? '#fb923c' : '#fcd34d'), isHighValue ? 1.28 : 1.16, ord.vip ? 'crown' : (triggeredFever ? 'fever' : 'coin'));
        if (game.orders.length < 2) spawnOrder();
        updateHUD();
        renderOrdersDOM();
      } else {
        chef.scaleX = 1.1; chef.scaleY = 0.92;
        const msg = game.orders.length === 0 ? '∅' : '?';
        addPopup(s.x + TILE / 2, s.y + 8, msg, '#f06565', 1.05, 'serve');
      }
    } else if (!chef.held) {
      addPopup(s.x + TILE / 2, s.y + 8, '', '#fde68a', 1.05, 'plate');
    } else {
      chef.scaleX = 1.08; chef.scaleY = 0.93;
      addPopup(s.x + TILE / 2, s.y + 8, '!', '#fbbf24', 1.02, 'plate');
    }
    return;
  }

  // 5. Trash (empty plated dishes back to plate_clean so plates are never lost)
  if (s.type === 'trash') {
    if (chef.held && chef.held !== 'plate_clean' && chef.held !== 'plate_dirty') {
      chef.held = isPlatedDish(chef.held) ? 'plate_clean' : null;
      game.trashClutter = Math.min(5, (game.trashClutter || 0) + 0.8);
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
        addPopup(s.x + TILE / 2, s.y + 8, '', '#2ec4b6', 1.1, 'check');
        spawnParticles(s.x + TILE / 2, s.y + 12, '#e0f2fe', 6, 110, 4.8, { kind: 'sparkle', upBias: 24, drag: 2.4 });
      }
    }
    return;
  }

  // 9. Charcoal Grill
  if (s.type === 'grill') {
    if (s.onFire) {
      s.extinguishProgress = (s.extinguishProgress || 0) + 0.36;
      chef.workTimer = 0.2;
      chef.scaleX = 1.1; chef.scaleY = 0.9;
      sfx.playFoamHiss();
      spawnParticles(s.x + TILE / 2, s.y + 18, '#e0f2fe', 9, 95, 5.2, { kind: 'puff', upBias: 24, drag: 2.3, grow: 5 });
      if (s.extinguishProgress >= 1) {
        s.onFire = false;
        s.fireTimer = 0;
        s.extinguishProgress = 0;
        s.item = null;
        s.progress = 0;
        s.burnProgress = 0;
        spawnParticles(s.x + TILE / 2, s.y + 18, '#ffffff', 12, 110, 5.8, { kind: 'puff', upBias: 35, drag: 2.1, grow: 6 });
        sfx.playPop();
      }
      return;
    }
    if (!s.item && chef.held === 'salmon_sliced') {
      s.item = 'salmon_sliced'; s.progress = 0; s.burnProgress = 0; s.fireTimer = 0; s.onFire = false;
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
      s.chopPop = 0.16;
      chef.workTimer = 0.22;
      chef.autoStationId = null;
      chef.scaleX = 1.16; chef.scaleY = 0.85; chef.hopVy = -58;
      sfx.playChop();
      vibrate(8);
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2 - 4, '#fff9f0', 5, 92, 3.0, { kind: 'puff', drag: 3.0 });
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2 - 2, '#d9a066', 4, 108, 2.4, { upBias: 24, drag: 2.2 });
      if (s.progress >= 1) {
        s.item = s.item === 'salmon_raw' ? 'salmon_sliced' : 'tuna_diced';
        s.progress = 0;
        spawnParticles(s.x + TILE / 2, s.y + 14, '#fef08a', 8, 110, 4.8, { kind: 'sparkle', upBias: 26, drag: 2.4 });
        addPopup(s.x + TILE / 2, s.y + 4, '', '#fcd34d', 1.1, 'check');
      } else {
        spawnParticles(s.x + TILE / 2, s.y + 16, '#fde68a', 4, 85, 3.2, { kind: 'sparkle', upBias: 18, drag: 2.8 });
        addPopup(s.x + TILE / 2, s.y + 6, '', '#fef08a', 0.92, 'knife');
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
      if (isFinalPlate) addPopup(s.x + TILE / 2, s.y + 6, '', '#fde047', 1.08, 'plate');
      else if (combo === 'tartare_ready') addPopup(s.x + TILE / 2, s.y + 6, '', '#34d399', 1.05, 'check');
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

function performToss(chef, rawLaunch = null) {
  if (!chef.held) return null;
  const meta = ITEM_META[chef.held];
  if (!meta || !meta.raw) {
    chef.scaleX = 1.08; chef.scaleY = 0.93;
    addPopup(chef.x, chef.y - 24, 'RAW', '#f06565', 0.95, 'knife');
    return null;
  }

  const item = chef.held;
  chef.held = null;
  chef.scaleX = 1.2; chef.scaleY = 0.82; chef.hopVy = -70;
  sfx.playPop();
  vibrate(10);

  const tossAng = (rawLaunch && Number.isFinite(rawLaunch.fa))
    ? rawLaunch.fa
    : (Number.isFinite(chef.facingAngle) ? chef.facingAngle : Math.atan2(chef.facingY, chef.facingX));
  const tossFx = Math.cos(tossAng);
  const tossFy = Math.sin(tossAng);
  const ox = (rawLaunch && Number.isFinite(rawLaunch.x)) ? rawLaunch.x : chef.x;
  const oy = (rawLaunch && Number.isFinite(rawLaunch.y)) ? rawLaunch.y : chef.y;
  const vx = (rawLaunch && Number.isFinite(rawLaunch.vx)) ? rawLaunch.vx : tossFx * 370;
  const vy = (rawLaunch && Number.isFinite(rawLaunch.vy)) ? rawLaunch.vy : tossFy * 370;
  const vz = (rawLaunch && Number.isFinite(rawLaunch.vz)) ? rawLaunch.vz : 225;

  spawnParticles(ox + tossFx * 12, oy - 4, '#fff9f0', 5, 85, 3.6, { kind: 'puff', drag: 3.0, upBias: 12 });

  // Pure manual free-aim parabolic toss along the chef's actual heading (no homing, no snap, no lock)
  game.tossedItems.push({
    id: nextTossId++,
    item,
    x: ox, y: oy,
    vx, vy,
    z: 14, vz,
    angle: 0,
    spinVel: (vx >= 0 ? 1 : -1) * 10.5,
    ownerIdx: chef.idx
  });
  return { x: ox, y: oy, vx, vy, vz, fa: tossAng };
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
    // Optimistic pure manual toss along P2's actual facing angle (0ms visual/audio feedback)
    const seq = ++guestActionSeq;
    pendingGuestActions.set(seq, { type: 'toss', stationId: null, expiresAt: performance.now() + 450 });
    const launched = performToss(p2);
    if (launched && coopMod && isCoopRemoteConnected()) {
      const mv = getLocalMoveVector();
      lastSentP2 = { x: mv.x, y: mv.y };
      coopInputAccum = 0;
      coopMod.sendP2Input(mv.x, mv.y);
      coopMod.sendP2Toss({ x: launched.x, y: launched.y, fa: launched.fa }, { vx: launched.vx, vy: launched.vy, vz: launched.vz }, seq);
    }
    return;
  }
  const chef = game.chefs[coopRole === 'host' ? 0 : game.activeChefIdx];
  if (!chef || isAtChoppableBoard(chef, wx, wy)) return;
  performToss(chef);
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
  if (type === 'pause') {
    togglePauseOverlay();
    return;
  }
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
        if (coopMod && isCoopRemoteConnected()) {
          const mv = getLocalMoveVector();
          lastSentP2 = { x: mv.x, y: mv.y };
          coopInputAccum = 0;
          coopMod.sendP2Input(mv.x, mv.y);
          coopMod.sendP2Action(type, seq);
        }
        return Boolean(tgt);
      } else {
        actionBuffer.type = 'act';
        actionBuffer.opts = null;
        actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
        return Boolean(findTargetStation(p2));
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
      const tgt = findTargetStation(chef);
      actionBuffer.type = null;
      actionBuffer.opts = null;
      performAct(chef);
      flushCoopSnapshot();
      return Boolean(tgt);
    } else {
      actionBuffer.type = 'act';
      actionBuffer.opts = null;
      actionBuffer.expiresAt = performance.now() + ACTION_BUFFER_MS;
      return Boolean(findTargetStation(chef));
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
    addPopup(next.x, next.y - 26, '', game.activeChefIdx === 0 ? '#f59e0b' : '#2ec4b6', 1.05, 'cat');
  }
}

// =========================================================================
// PHYSICS & SIMULATION UPDATE
// =========================================================================
function moveChef(chef, dx, dy, dt) {
  if (chef.workTimer > 0) chef.workTimer -= dt;
  if ((chef.turboTimer || 0) > 0) {
    chef.turboTimer = Math.max(0, chef.turboTimer - dt);
    if (Math.random() < dt * 11) {
      pushParticle({
        x: chef.x + (Math.random() - 0.5) * 18,
        y: chef.y + 4 + (Math.random() - 0.5) * 14,
        vx: -chef.vx * 0.14 + (Math.random() - 0.5) * 18,
        vy: -22 - Math.random() * 18,
        color: Math.random() < 0.55 ? '#fb7185' : '#fde047',
        size: 3.8 + Math.random() * 1.4,
        life: 0.45, maxLife: 0.45,
        kind: Math.random() < 0.55 ? 'heart' : 'sparkle',
        gravity: 0, drag: 1.8, grow: 0, spin: 0, spinVel: 0, ambient: true
      }, true);
    }
  }
  const wasDashing = chef.dashTimer > 0;
  if (chef.dashTimer > 0) chef.dashTimer -= dt;
  if (chef.dashCooldown > 0) chef.dashCooldown -= dt;

  chef.blinkTimer -= dt;
  if (chef.blinkTimer <= 0) {
    chef.blinking = !chef.blinking;
    chef.blinkTimer = chef.blinking ? 0.12 : 2.2 + Math.random() * 2.5;
  }

  const turboMult = (chef.turboTimer || 0) > 0 ? 1.22 : 1.0;
  const baseSpd = (chef.dashTimer > 0 ? 440 : 235) * turboMult;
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
  if ((chef.puddleTimer || 0) > 0) chef.puddleTimer = Math.max(0, chef.puddleTimer - dt);
  chef.slickKind = null;
  for (const sp of game.spills) {
    if (sp.kind !== 'puddle' && sp.kind !== 'bubble' && sp.kind !== 'ice' && sp.kind !== 'pawprint') continue;
    const hitR = sp.kind === 'ice' ? 42 : (sp.kind === 'bubble' ? 32 : (sp.kind === 'pawprint' ? 20 : 28));
    if (Math.hypot(chef.x - sp.x, chef.y + 12 - sp.y) < hitR) {
      if ((chef.puddleTimer || 0) <= 0.05 && Math.hypot(chef.vx, chef.vy) > 40) {
        const sc = sp.kind === 'bubble' ? '#f9a8d4' : (sp.kind === 'ice' ? '#bae6fd' : (sp.kind === 'pawprint' ? '#78716c' : '#7dd3fc'));
        spawnParticles(chef.x, chef.y + 15, sc, 4, 72, 2.5, { kind: 'dot', upBias: 20, drag: 2.0 });
      }
      chef.puddleTimer = sp.kind === 'ice' ? 0.52 : (sp.kind === 'bubble' ? 0.48 : 0.38);
      chef.slickKind = sp.kind;
      break;
    }
  }

  const targetVx = chef.dashTimer > 0 ? Math.cos(dashAng) * baseSpd : dx * baseSpd;
  const targetVy = chef.dashTimer > 0 ? Math.sin(dashAng) * baseSpd : dy * baseSpd;
  const isSlippy = (weather.mode === 'LIGHT_RAIN' || (chef.puddleTimer || 0) > 0) && chef.dashTimer <= 0;
  if (isSlippy) {
    const sk = chef.slickKind;
    const isStrong = sk === 'ice' || sk === 'bubble';
    const isPuddle = (chef.puddleTimer || 0) > 0;
    const rate = moveMag > 0.12 ? (isStrong ? 2.5 : (isPuddle ? 3.2 : 4.2)) : (isStrong ? 1.25 : (isPuddle ? 1.85 : 2.6));
    const grip = 1 - Math.exp(-rate * dt);
    const boost = isStrong && moveMag > 0.12 ? 1.22 : (isPuddle && moveMag > 0.12 ? 1.15 : 1.0);
    chef.vx += (targetVx * boost - chef.vx) * grip;
    chef.vy += (targetVy * boost - chef.vy) * grip;
    if (Math.hypot(chef.vx, chef.vy) > (isPuddle ? 80 : 65) && (isPuddle || moveMag <= 0.12) && Math.random() < dt * (isPuddle ? 15 : 12)) {
      pushParticle({
        x: chef.x + (Math.random() - 0.5) * 12,
        y: chef.y + 15,
        vx: -chef.vx * 0.18,
        vy: -14 - Math.random() * 14,
        color: sk === 'bubble' ? 'rgba(249, 168, 212, 0.78)' : 'rgba(186, 230, 253, 0.78)',
        size: 2.6, life: 0.24, maxLife: 0.24,
        kind: 'dot', gravity: 120, drag: 1.5, grow: 0, spin: 0, spinVel: 0, ambient: true
      }, true);
    }
  } else {
    chef.vx = targetVx;
    chef.vy = targetVy;
  }
  const windPushX = weather.mode === 'WIND_GUST' ? weather.windDir * 34 : 0;
  let beltPushX = 0;
  const gConv = game.level && game.level.gimmick;
  if (gConv && gConv.type === 'conveyor') {
    const bMinX = gConv.startCol * TILE;
    const bMaxX = (gConv.endCol + 1) * TILE;
    const bMinY = rowToY(gConv.row);
    const bMaxY = bMinY + TILE;
    if (chef.x >= bMinX && chef.x <= bMaxX && chef.y + 10 >= bMinY && chef.y <= bMaxY) {
      beltPushX = (gConv.speed || 68) * (gConv.dir || 1) * 0.72;
    }
  }
  const intendedX = chef.x + (chef.vx + windPushX + beltPushX) * dt;
  const intendedY = chef.y + chef.vy * dt;
  chef.x = intendedX;
  chef.y = intendedY;

  for (let pass = 0; pass < 2; pass++) {
    for (const s of game.stations) resolveCircleRect(chef, s);
    chef.x = Math.max(TILE + chef.radius, Math.min(WORLD_W - TILE - chef.radius, chef.x));
    chef.y = Math.max(FLOOR_TOP_Y + chef.radius, Math.min(FLOOR_BOT_Y - chef.radius, chef.y));
    // Keep chefs safely on their deck edge for Shift 6 barges and Shift 10 open truck gap
    if (gConv && gConv.type === 'barges') {
      const chMin = gConv.channelMinCol * TILE;
      const chMax = gConv.channelMaxCol * TILE;
      const mid = (chMin + chMax) * 0.5;
      if (chef.x > chMin - chef.radius && chef.x < chMax + chef.radius) {
        chef.x = chef.x < mid ? chMin - chef.radius : chMax + chef.radius;
      }
    } else if (gConv && gConv.type === 'truck_gap' && (game.truckGapPx || 0) > 6) {
      const chMin = gConv.baseMinCol * TILE - game.truckGapPx * 0.5;
      const chMax = gConv.baseMaxCol * TILE + game.truckGapPx * 0.5;
      const mid = WORLD_W * 0.5;
      if (chef.x > chMin - chef.radius && chef.x < chMax + chef.radius) {
        chef.x = chef.x < mid ? chMin - chef.radius : chMax + chef.radius;
      }
    }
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

function syncSlidingCart() {
  const g = game.level && game.level.gimmick;
  if (!g || g.type !== 'sliding_cart') return;
  const elapsed = getShiftElapsed();
  const baseX = getCartOffsetX(game.level, elapsed);
  const cartSlots = game.stations.filter(s => s.isCart);
  if (cartSlots.length === 0) return;

  for (const s of cartSlots) {
    s.prevX = s.x;
    s.x = baseX + s.cartSlot * TILE;
  }

  // Softly nudge chefs & Roomba sideways if overlapping the moving cart (re-clamped so nobody is crushed)
  const sampleDelta = cartSlots[0].x - (cartSlots[0].prevX ?? cartSlots[0].x);
  const nudgeActors = [...game.chefs, roomba];
  for (const act of nudgeActors) {
    if (!act) continue;
    const rad = act.radius || act.r || 16;
    for (const s of cartSlots) {
      if (act.y + rad <= s.y || act.y - rad >= s.y + TILE) continue;
      if (act.x + rad > s.x && act.x - rad < s.x + TILE) {
        if (Math.abs(sampleDelta) > 0.01) {
          act.x += sampleDelta > 0 ? Math.max(sampleDelta, 0.5) : Math.min(sampleDelta, -0.5);
        }
        resolveCircleRect({ x: act.x, y: act.y, radius: rad }, s);
        const pt = { x: act.x, y: act.y, radius: rad };
        for (const st of game.stations) resolveCircleRect(pt, st);
        act.x = Math.max(TILE + rad, Math.min(WORLD_W - TILE - rad, pt.x));
        act.y = Math.max(FLOOR_TOP_Y + rad, Math.min(FLOOR_BOT_Y - rad, pt.y));
      }
    }
  }
}

function syncDeterministicGimmick() {
  const g = game.level && game.level.gimmick;
  if (!g || g.type === 'none') return;
  const elapsed = getShiftElapsed();

  if (g.type === 'sliding_cart') {
    syncSlidingCart();
  } else if (g.type === 'barges') {
    const offL = getBargeOffsetY('left', game.level, elapsed);
    const offR = getBargeOffsetY('right', game.level, elapsed);
    for (const s of game.stations) {
      if (s.bargeSide === 'left') s.y = s.baseY + offL;
      else if (s.bargeSide === 'right') s.y = s.baseY + offR;
    }
  } else if (g.type === 'truck_gap') {
    const ts = getTruckGapState(game.level, elapsed);
    game.truckGapPx = ts.gap;
    game.truckWarn = ts.warn;
    for (const s of game.stations) {
      if (s.truckSide === 'left') s.x = s.baseX - ts.gap * 0.5;
      else if (s.truckSide === 'right') s.x = s.baseX + ts.gap * 0.5;
    }
    if (ts.warn && !game.lastTruckWarn) {
      sfx.playRoombaChirp();
      showBanner('warning', '⇄', 1.8);
    }
    game.lastTruckWarn = ts.warn;
  } else if (g.type === 'lazy_susan') {
    const ang = getLazyAngle(game.level, elapsed);
    const count = g.slots || 4;
    const rad = (g.radius || 52) * 0.62;
    const cx = g.cx * TILE;
    const cy = rowToY(g.cy);
    for (const s of game.stations) {
      if (!s.isLazySlot) continue;
      const a = ang + (s.lazySlot * Math.PI * 2) / count;
      s.x = cx + Math.cos(a) * rad - TILE * 0.5;
      s.y = cy + Math.sin(a) * rad - TILE * 0.5;
    }
  } else if (g.type === 'boats') {
    const items = g.items || ['salmon_raw', 'tuna_raw', 'herb'];
    const spacing = g.spacing || 92;
    const spd = g.speed || 62;
    const span = (WORLD_H - SKY_H + 160);
    const count = Math.ceil(span / spacing);
    if (!game.boats || game.boats.length !== count) {
      game.boats = Array.from({ length: count }, (_, i) => ({ x: TILE * 0.5, y: SKY_H + i * spacing, item: items[i % items.length] }));
    }
    for (let i = 0; i < game.boats.length; i++) {
      const y = SKY_H - 60 + ((elapsed * spd + i * spacing) % span);
      game.boats[i].x = TILE * 0.5;
      game.boats[i].y = y;
      game.boats[i].item = items[i % items.length];
    }
  }
}

function updateStageGimmick(dt) {
  const g = game.level && game.level.gimmick;
  if (!g || g.type === 'none') return;

  // Deterministic moving positions shared seamlessly by Host & Guest
  syncDeterministicGimmick();

  // Fade out muddy raccoon paw prints after ~8s
  for (let i = game.spills.length - 1; i >= 0; i--) {
    const sp = game.spills[i];
    if (sp.kind === 'pawprint' || sp.kind === 'puddle') {
      if (Number.isFinite(sp.life)) {
        sp.life -= dt;
        if (sp.life <= 0) game.spills.splice(i, 1);
      }
    }
  }

  if (g.type === 'napping_cat') {
    const spots = g.spots || [];
    if (spots.length > 0) {
      game.nappingCatTimer = (game.nappingCatTimer ?? 15.5) - dt;
      game.nappingCatTwitch = game.nappingCatTimer <= 2.2;
      if (game.nappingCatTimer <= 0) {
        game.nappingCatTimer = g.interval || 15.5;
        game.nappingCatTwitch = false;
        const curIdx = spots.indexOf(game.nappingCatStationId);
        const nextId = spots[(curIdx + 1) % spots.length];
        game.nappingCatStationId = nextId;
        const st = game.stations.find(x => x.id === nextId);
        if (st) {
          sfx.playMeow();
          spawnParticles(st.x + TILE / 2, st.y + 20, '#fef08a', 6, 65, 3.0);
        }
      }
    }
  } else if (g.type === 'puddles') {
    const puddleCount = game.spills.filter(sp => sp.kind === 'puddle').length;
    game.puddleSpawnTimer = (game.puddleSpawnTimer ?? 6.0) - dt;
    if (game.puddleSpawnTimer <= 0 && puddleCount < 3) {
      game.puddleSpawnTimer = 14 + Math.random() * 8;
      for (let tries = 0; tries < 10; tries++) {
        const px = (1.8 + Math.random() * 8.4) * TILE;
        const py = rowToY(2.3 + Math.random() * 2.35);
        const blocked = game.stations.some(s =>
          px > s.x - 24 && px < s.x + (s.w || TILE) + 24 && py > s.y - 24 && py < s.y + TILE + 24
        );
        if (blocked) continue;
        if (game.spills.some(sp => Math.hypot(sp.x - px, sp.y - py) < 1.3 * TILE)) continue;
        game.spills.push({ x: px, y: py, kind: 'puddle', ph: Math.random() * Math.PI * 2, life: 20 });
        break;
      }
    }
  } else if (g.type === 'bubbles') {
    const bCount = game.spills.filter(sp => sp.kind === 'bubble').length;
    game.puddleSpawnTimer = (game.puddleSpawnTimer ?? 7.0) - dt;
    if (game.puddleSpawnTimer <= 0 && bCount < 4) {
      game.puddleSpawnTimer = 10 + Math.random() * 5;
      for (let tries = 0; tries < 10; tries++) {
        const px = (1.8 + Math.random() * 8.4) * TILE;
        const py = rowToY(2.3 + Math.random() * 2.35);
        const blocked = game.stations.some(s =>
          px > s.x - 24 && px < s.x + (s.w || TILE) + 24 && py > s.y - 24 && py < s.y + TILE + 24
        );
        if (blocked) continue;
        if (game.spills.some(sp => Math.hypot(sp.x - px, sp.y - py) < 1.2 * TILE)) continue;
        game.spills.push({ x: px, y: py, kind: 'bubble', ph: Math.random() * Math.PI * 2 });
        break;
      }
    }
  } else if (g.type === 'subway_brake') {
    const elapsed = getShiftElapsed();
    const interval = g.interval || 13.0;
    const warnTime = g.warnTime || 1.5;
    const cycle = Math.floor(elapsed / interval);
    const inCycle = elapsed % interval;
    game.brakeWarn = cycle > 0 && inCycle >= interval - warnTime;
    if (elapsed > interval && cycle !== game.lastBrakeCycle && inCycle < 0.5) {
      game.lastBrakeCycle = cycle;
      game.brakeWarn = false;
      addShake(5.5);
      sfx.playRoombaBump();
      const push = g.joltPush || 110;
      for (const c of game.chefs) {
        c.x = Math.min(WORLD_W - TILE - c.radius, c.x + push * 0.45);
        for (const s of game.stations) resolveCircleRect(c, s);
      }
      for (const f of game.floorItems) {
        f.x = Math.min(WORLD_W - TILE - 18, f.x + push * 0.55);
      }
      addPopup(WORLD_W * 0.5, FLOOR_TOP_Y + 18, '!', '#fde047', 1.15, 'warn');
    }
  } else if (g.type === 'barges' || g.type === 'truck_gap') {
    // Gracefully clear any dropped floor item that slips into water/asphalt gap
    const chMin = (g.type === 'barges' ? g.channelMinCol : g.baseMinCol) * TILE - (g.type === 'truck_gap' ? (game.truckGapPx || 0) * 0.5 : 0);
    const chMax = (g.type === 'barges' ? g.channelMaxCol : g.baseMaxCol) * TILE + (g.type === 'truck_gap' ? (game.truckGapPx || 0) * 0.5 : 0);
    if (g.type === 'barges' || (game.truckGapPx || 0) > 10) {
      for (let i = game.floorItems.length - 1; i >= 0; i--) {
        const f = game.floorItems[i];
        if (f.z <= 1 && f.x > chMin + 4 && f.x < chMax - 4) {
          spawnParticles(f.x, f.y, g.type === 'barges' ? '#7dd3fc' : '#fb923c', 10, 95, 3.6);
          addPopup(f.x, f.y - 10, g.type === 'barges' ? '' : '−', '#7dd3fc', 1.0, g.type === 'barges' ? 'water' : 'trash');
          if (PLATED_HOLDABLES.has(f.item)) game.dirtyReturnTimers.push(3.0);
          game.floorItems.splice(i, 1);
        }
      }
    }
  } else if (g.type === 'conveyor') {
    const minX = g.startCol * TILE;
    const maxX = (g.endCol + 1) * TILE;
    const minY = rowToY(g.row);
    const maxY = minY + TILE;
    const dir = g.dir || 1;
    const spd = g.speed || 68;
    const catchSt = game.stations.find(s => s.id === 'conv_out');
    for (let i = game.floorItems.length - 1; i >= 0; i--) {
      const f = game.floorItems[i];
      if (f.z > 2) continue;
      if (f.x >= minX && f.x <= maxX && f.y >= minY - 4 && f.y <= maxY + 4) {
        f.x += dir * spd * dt;
        f.y += (minY + TILE * 0.5 - f.y) * Math.min(1, 5 * dt);
        f.graceUntil = game.totalTime + 0.8;
        const exitEdge = dir > 0 ? maxX - 10 : minX + 10;
        if ((dir > 0 && f.x >= exitEdge) || (dir < 0 && f.x <= exitEdge)) {
          if (catchSt && !catchSt.item) {
            catchSt.item = f.item;
            game.floorItems.splice(i, 1);
            spawnParticles(catchSt.x + TILE / 2, catchSt.y + TILE / 2 - 6, '#22d3ee', 5, 65, 2.8);
          } else {
            f.x = exitEdge;
          }
        }
      }
    }
  }
}

function update(dt) {
  game.totalTime += dt;
  for (const cl of clouds) {
    cl.x += cl.spd * dt;
    if (cl.x > WORLD_W + 80) cl.x = -120;
  }
  for (const p of patrons) if (p.heartTimer > 0) p.heartTimer -= dt;
  for (let i = 0; i < 2; i++) game.bellBounce[i] = Math.max(0, game.bellBounce[i] - dt * 3.5);

  if (game.state === 'INTRO') {
    game.introTimer -= dt;
    if (game.introBeat === 'READY?' && game.introTimer <= 0.72) {
      game.introBeat = 'ORDER UP!';
      showPhaseBanner('ORDER UP!', 'is-order-up', '');
      sfx.playServiceBell(false);
    }
    if (game.introTimer <= 0) {
      game.introTimer = 0;
      game.introBeat = '';
      hidePhaseBanner();
      markIntroSeen(game.level.id);
      setGameState('PLAYING');
      sfx.setMusicState(true, game.shiftTimer <= 30);
      updateHUD();
      flushCoopSnapshot();
    }
    return;
  }

  if (game.state === 'TIMES_UP') {
    game.timesUpTimer -= dt;
    if (game.timesUpTimer <= 0) {
      game.timesUpTimer = 0;
      endService();
    }
    return;
  }

  if (game.state !== 'PLAYING') return;

  game.screenShake = Math.max(0, game.screenShake - dt * 28);
  if (game.bannerTimer > 0) {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0) dom.eventBanner.classList.remove('visible');
  }

  // Guest (P2 Stella): 30Hz input, local 0ms prediction + soft reconciliation, remote interpolation
  if (coopRole === 'guest') {
    syncDeterministicGimmick();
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
    triggerTimesUp();
    return;
  }

  if (game.feverTimer > 0) game.feverTimer = Math.max(0, game.feverTimer - dt);
  const cookSpeedMult = game.feverTimer > 0 ? FEVER_SPEED_MULT : 1.0;

  updateStageGimmick(dt);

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
  if (isRoombaActive() && game.spillTimer <= 0 && game.spills.length < 4) {
    game.spillTimer = 11 + Math.random() * 5;
    const sx = (2 + Math.random() * 8) * TILE;
    const sy = rowToY(4.5) + (Math.random() - 0.5) * 18;
    const hitSt = game.stations.some(s => sx > s.x - 16 && sx < s.x + (s.w || TILE) + 16 && sy > s.y - 16 && sy < s.y + TILE + 16);
    if (!hitSt) game.spills.push({ x: sx, y: sy });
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
        showBanner('laser', '+$15', 2.6);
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
          showBanner('cat', '+$20', 2.6);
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
          addPopup(kitten.x, kitten.y - 16, '!', '#f06565', 1.05, 'cat');
        }
        kitten.active = false;
        kitten.cooldown = 18;
      }
    }
  }

  // Grill & Milk Steamer Timers + dt-paced steam/sizzle/smoke particles
  for (const s of game.stations) {
    if (s.chopPop > 0) s.chopPop = Math.max(0, s.chopPop - dt);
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
          s.fireTimer = (game.level && game.level.allowFire) ? 3.2 : 0;
          addShake(getPrefs().reduceMotion ? 0 : 4.2);
          vibrate([18, 24, 28]);
          spawnParticles(s.x + TILE / 2, s.y + 12, '#475569', 14, 105, 5.8, {
            kind: 'smoke', upBias: 42, grow: 7.0, drag: 1.8, lifeMin: 0.6, lifeVar: 0.35
          });
          sfx.playTrashClatter();
        }
      } else if (s.item === 'burnt' && game.level && game.level.allowFire) {
        if (!s.onFire) {
          if ((s.fireTimer || 0) > 0) {
            s.fireTimer -= dt;
            if (s.fireTimer <= 0) {
              s.onFire = true;
              s.extinguishProgress = 0;
              sfx.playFireAlarm();
              addShake(getPrefs().reduceMotion ? 0 : 5.0);
              spawnParticles(s.x + TILE / 2, s.y + 14, '#f97316', 12, 110, 5.5, { upBias: 48, drag: 2.0 });
            }
          }
        } else if (Math.random() < dt * 9.5) {
          spawnParticles(
            s.x + TILE / 2 + (Math.random() - 0.5) * 18,
            s.y + 12,
            Math.random() < 0.55 ? '#f97316' : 'rgba(51,65,85,0.72)',
            1, 28, 5.2,
            { kind: 'smoke', upBias: 54, grow: 6.5, lifeMin: 0.45, lifeVar: 0.25, ambient: true }
          );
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

  // Tossed Flying Ingredients (pure manual free-aim parabolic flight + wind drift)
  for (let i = game.tossedItems.length - 1; i >= 0; i--) {
    const t = game.tossedItems[i];
    t.vx += weather.windX * dt;
    t.vy += weather.windY * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.z += t.vz * dt;
    t.vz -= 780 * dt;
    t.angle = (t.angle || 0) + (t.spinVel !== undefined ? t.spinVel : 9.5) * dt;

    // Keep free-thrown items strictly inside the rooftop walls (soft bounce off outer rim)
    const minTX = 16, maxTX = WORLD_W - 16;
    const minTY = FLOOR_TOP_Y - TILE + 18, maxTY = WORLD_H - 18;
    if (t.x < minTX) { t.x = minTX; t.vx = Math.abs(t.vx) * 0.45; }
    else if (t.x > maxTX) { t.x = maxTX; t.vx = -Math.abs(t.vx) * 0.45; }
    if (t.y < minTY) { t.y = minTY; t.vy = Math.abs(t.vy) * 0.45; }
    else if (t.y > maxTY) { t.y = maxTY; t.vy = -Math.abs(t.vy) * 0.45; }

    // Natural physical Mid-Air Cat Catch when passing directly through empty-handed partner
    const partner = game.chefs[t.ownerIdx === 0 ? 1 : 0];
    if (partner && !partner.held && Math.hypot(t.x - partner.x, t.y - partner.y) < 34) {
      partner.held = t.item;
      partner.scaleX = 0.84; partner.scaleY = 1.18; partner.hopVy = -98;
      sfx.playCatch();
      vibrate(10);
      spawnParticles(partner.x, partner.y - 8, '#99f6e4', 7, 92, 4.6, { kind: 'sparkle', upBias: 22, drag: 2.5 });
      addPopup(partner.x, partner.y - 26, 'CATCH!', '#2ec4b6', 1.05, 'paw');
      game.tossedItems.splice(i, 1);
      continue;
    }

    // Decoy/bribe throw OR intercept hit against any active raccoon
    let hitRaccoon = false;
    for (const rc of raccoons) {
      if (!rc || !rc.active || rc.phase === 'TELEGRAPH' || rc.phase === 'DECOY_PEEK' || rc.phase === 'BRIBED') continue;
      if (rc.phase === 'ESCAPE' && rc.scared) continue;
      if (Math.hypot(t.x - rc.x, t.y - rc.y) < 52) {
        if (tryBribeRaccoon(rc, t.item)) {
          hitRaccoon = true;
        } else {
          scareSingleRaccoon(rc);
          const land = resolveStationLanding(t.item, t.x, t.y);
          if (land) applyStationLanding(land, t.item);
          else dropItemToFloor(t.item, t.x, t.y, 130);
          hitRaccoon = true;
        }
        break;
      }
    }
    if (hitRaccoon) {
      game.tossedItems.splice(i, 1);
      continue;
    }

    // Toss-to-Station Landing or safe open-floor bounce drop (Roomba ignores mid-flight tosses!)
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

  // Bouncing Safe Floor Items (stamp ~1.0s recovery grace period once settled)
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
          if (!Number.isFinite(f.graceUntil)) f.graceUntil = game.totalTime + 1.0;
        }
      }
    } else if (!Number.isFinite(f.graceUntil)) {
      f.graceUntil = game.totalTime + 1.0;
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
      game.missedOrders = (game.missedOrders || 0) + 1;
      sfx.playMissed();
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

  let activeGrills = 0;
  for (const s of game.stations) {
    if (s.type === 'grill' && s.item && s.item !== 'burnt') activeGrills++;
  }
  sfx.setSizzleLevel(activeGrills);
  sfx.setMusicState(game.state === 'PLAYING', game.shiftTimer <= 30);

  if (game.shiftTimer <= 10 && game.shiftTimer > 0) {
    const sec = Math.ceil(game.shiftTimer);
    if (sec < (game.lastCountdownSec || 11)) {
      game.lastCountdownSec = sec;
      sfx.playTick(sec <= 5, sec <= 3, sec % 2 === 0);
      if (sec <= 5) flashSkylineCountdown(sec);
    }
  }
  updateUrgencyVignette();

  const starArr = (game.level && (game.level.stars || game.level.starTargets)) || [120, 240, 380];
  const outcome = game.score >= starArr[2] ? 'high' : (game.score > 0 ? 'ok' : 'zero');
  for (const c of game.chefs) {
    const nearCook = Boolean(game.stations.some(s => (s.type === 'grill' || s.type === 'steam') && s.item && Math.hypot(s.x + TILE / 2 - c.x, s.y + TILE / 2 - c.y) < TILE * 1.15));
    syncChefPawframeFields(c, nearCook, roomba.turboTimer || 0, outcome);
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
    if (sp.kind === 'bubble') {
      const bob = Math.sin(game.totalTime * 3.1 + (sp.ph || 0)) * 1.4;
      ctx.save();
      ctx.fillStyle = 'rgba(153, 246, 228, 0.28)';
      ctx.strokeStyle = 'rgba(249, 168, 212, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 26, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const bs = [[-12, -3, 6.2], [9, -2, 7.0], [-2, 4, 5.4], [1, -6 + bob, 4.8]];
      for (const [bx, by, br] of bs) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(sp.x + bx, sp.y + by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(sp.x + bx - br * 0.32, sp.y + by - br * 0.3, br * 0.26, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (sp.kind === 'ice') {
      ctx.save();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.32)';
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 34, 18, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sp.x - 16, sp.y - 6); ctx.lineTo(sp.x - 2, sp.y + 4);
      ctx.moveTo(sp.x + 2, sp.y - 8); ctx.lineTo(sp.x + 15, sp.y + 2);
      ctx.stroke();
      ctx.restore();
    } else if (sp.kind === 'pawprint') {
      const a = Number.isFinite(sp.life) ? Math.min(1, sp.life / 2.2) : 0.75;
      ctx.save();
      ctx.globalAlpha = a * 0.78;
      ctx.fillStyle = '#44403c';
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 1, 5.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();
      for (const [tx, ty] of [[-5, -4.5], [-1.6, -6.2], [2.0, -6.0], [5, -4.2]]) {
        ctx.beginPath(); ctx.arc(sp.x + tx, sp.y + ty, 1.9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (sp.kind === 'puddle') {
      const rp = (game.totalTime * 0.75 + (sp.ph || 0)) % 1;
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 24, 12.5, 0.08, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(14, 116, 144, 0.36)';
      ctx.beginPath();
      ctx.ellipse(sp.x + 2, sp.y + 1, 17, 8.2, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Gentle animated water highlight & raindrop ripple ring
      ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.beginPath();
      ctx.ellipse(sp.x - 8, sp.y - 3.5, 6.2, 2.1, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, ' + ((1 - rp) * 0.65).toFixed(2) + ')';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(sp.x + 3, sp.y + 1, 4 + rp * 14, (4 + rp * 14) * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (sp.kind === 'dust') {
      const bob = Math.sin(game.totalTime * 3.2 + (sp.ph || 0)) * 0.9;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 10, 22, 0.24)';
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 4, 8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(sp.x - 3.5, sp.y + bob, 4.1, 0, Math.PI * 2);
      ctx.arc(sp.x + 3.5, sp.y + 0.5 + bob, 3.6, 0, Math.PI * 2);
      ctx.arc(sp.x, sp.y - 2.8 + bob, 4.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(sp.x - 1.2, sp.y - 3.6 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(20, 12, 8, 0.2)';
      ctx.beginPath(); ctx.ellipse(sp.x + 2, sp.y + 3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d6b48c';
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2); ctx.arc(sp.x + 6, sp.y + 3, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Safe dropped floor items with soft contact shadows
  for (const f of game.floorItems) {
    const hRatio = Math.min(1, Math.max(0, f.z / 30));
    ctx.fillStyle = 'rgba(12, 8, 22, ' + (0.28 - hRatio * 0.1).toFixed(2) + ')';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, 12 * (1 - hRatio * 0.3), 5 * (1 - hRatio * 0.3), 0, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(f.item, f.x, f.y - f.z, 20);
  }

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
    } else if (p.kind === 'heart') {
      ctx.globalAlpha = Math.min(1, ratio * 1.25);
      ctx.translate(p.x, p.y);
      const hs = p.size * (0.6 + ratio * 0.45);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.45);
      ctx.bezierCurveTo(-hs * 1.1, -hs * 0.2, -hs * 0.65, -hs * 1.05, 0, -hs * 0.4);
      ctx.bezierCurveTo(hs * 0.65, -hs * 1.05, hs * 1.1, -hs * 0.2, 0, hs * 0.45);
      ctx.fill(); ctx.stroke();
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
    const fs = Math.round(15 * pop.scale);
    const icoSz = Math.round(18 * pop.scale);
    ctx.font = '800 ' + fs + 'px Fredoka, Nunito, sans-serif';
    ctx.fillStyle = pop.color;
    ctx.strokeStyle = '#131126';
    ctx.lineWidth = 3.4;
    ctx.textBaseline = 'middle';
    if (pop.icon && pop.text) {
      const tw = ctx.measureText(pop.text).width;
      const gap = 4;
      const totalW = icoSz + gap + tw;
      const startX = pop.x - totalW / 2;
      drawIconStamp(ctx, 'pop:' + pop.icon, startX + icoSz / 2, pop.y, icoSz, 0, 1, (c, cx, cy, sz) => drawPopupIcon(c, pop.icon, cx, cy, sz));
      ctx.textAlign = 'left';
      ctx.strokeText(pop.text, startX + icoSz + gap, pop.y + 0.5);
      ctx.fillText(pop.text, startX + icoSz + gap, pop.y + 0.5);
    } else if (pop.icon) {
      drawIconStamp(ctx, 'pop:' + pop.icon, pop.x, pop.y, Math.round(21 * pop.scale), 0, 1, (c, cx, cy, sz) => drawPopupIcon(c, pop.icon, cx, cy, sz));
    } else if (pop.text) {
      ctx.textAlign = 'center';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillText(pop.text, pop.x, pop.y);
    }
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
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill();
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
  const dt = clampDt((now - lastTime) / 1000);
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

  if (mode === 'restart') {
    if (coopRole === 'host' && coopMod && isCoopRemoteConnected()) {
      coopMod.sendRestartShift(safeIdx);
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
      onRemoteToss: (raw, slot, aq) => {
        if (coopRole !== 'host' || game.state !== 'PLAYING') return;
        const p2 = game.chefs[1];
        if (p2) performToss(p2, raw);
        if (typeof aq === 'number' && aq > hostLastGuestAq) hostLastGuestAq = aq;
        flushCoopSnapshot();
      },
      onStateSync: (snap) => {
        applyCoopSnapshot(snap);
      },
      onRaccoonEvent: (msg) => {
        if (coopRole !== 'guest' || !msg) return;
        if (msg.evt === 'SPAWN') sfx.playRaccoonWarning();
        else if (msg.evt === 'INTERCEPT') {
          sfx.playCatch();
          spawnParticles(msg.x || WORLD_W * 0.5, (msg.y || 220) - 8, '#fde047', 10, 125, 5.0, { kind: 'sparkle', upBias: 22, drag: 2.3 });
          addPopup(msg.x || WORLD_W * 0.5, (msg.y || 220) - 26, '+$15', msg.saved ? '#34d399' : '#fde047', 1.1, 'raccoon');
        } else if (msg.evt === 'BRIBE') {
          sfx.playPop();
          addPopup(msg.x || WORLD_W * 0.5, (msg.y || 220) - 26, '5.5s', '#34d399', 1.0, 'raccoon');
        } else if (msg.evt === 'STEAL') {
          sfx.playRaccoonLaugh();
        }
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

const pauseOverlayEl = document.getElementById('pause-overlay');

function syncQoLUI() {
  const p = getPrefs();
  const applyTog = (id, on) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('is-on', Boolean(on));
    const st = el.querySelector('.qol-state');
    if (st) st.textContent = on ? 'ON' : 'OFF';
  };
  applyTog('qol-music', p.musicEnabled);
  applyTog('qol-sfx', p.sfxEnabled);
  applyTog('qol-shake', !p.reduceMotion);
  document.querySelectorAll('#qol-joy-size button').forEach(b => {
    b.classList.toggle('active', b.dataset.size === p.joystickSize);
  });
  const op = document.getElementById('qol-joy-opacity');
  if (op) op.value = String(p.joystickOpacity);
  const dotPill = document.getElementById('pause-coop-dot');
  const dotTxt = document.getElementById('pause-coop-text');
  if (dotTxt) dotTxt.textContent = getCoopStatusLabel();
  if (dotPill) dotPill.classList.toggle('warn', Boolean(coopRole && !isCoopRemoteConnected()));
}

function togglePauseOverlay() {
  if (!pauseOverlayEl) return;
  if (game.state === 'PLAYING') {
    setGameState('PAUSED');
    sfx.setSizzleLevel(0);
    sfx.setMusicState(false, false);
    syncQoLUI();
    pauseOverlayEl.classList.remove('hidden');
  } else if (game.state === 'PAUSED') {
    pauseOverlayEl.classList.add('hidden');
    setGameState('PLAYING');
    lastTime = performance.now();
  }
}

document.getElementById('btn-menu').addEventListener('click', () => {
  if (game.state === 'PLAYING' || game.state === 'PAUSED') {
    togglePauseOverlay();
    return;
  }
  clearPacingOverlays();
  leaveCoopIfActive();
  setGameState('TITLE');
  dom.hud.classList.add('dimmed');
  renderLevels();
  showMenuOverlay('title');
});

const qolMusic = document.getElementById('qol-music');
if (qolMusic) qolMusic.addEventListener('click', () => {
  const next = updatePrefs({ musicEnabled: !getPrefs().musicEnabled });
  sfx.setPrefs(next.musicEnabled, next.sfxEnabled);
  dom.btnMute.innerHTML = getIconSVG(sfx.muted ? 'soundOff' : 'soundOn', 15);
  syncQoLUI();
});
const qolSfx = document.getElementById('qol-sfx');
if (qolSfx) qolSfx.addEventListener('click', () => {
  const next = updatePrefs({ sfxEnabled: !getPrefs().sfxEnabled });
  sfx.setPrefs(next.musicEnabled, next.sfxEnabled);
  dom.btnMute.innerHTML = getIconSVG(sfx.muted ? 'soundOff' : 'soundOn', 15);
  syncQoLUI();
});
const qolShake = document.getElementById('qol-shake');
if (qolShake) qolShake.addEventListener('click', () => {
  updatePrefs({ reduceMotion: !getPrefs().reduceMotion });
  updateUrgencyVignette();
  syncQoLUI();
});
document.querySelectorAll('#qol-joy-size button').forEach(btn => {
  btn.addEventListener('click', () => {
    const next = updatePrefs({ joystickSize: btn.dataset.size || 'M' });
    applyJoystickPrefs(next.joystickSize, next.joystickOpacity);
    syncQoLUI();
  });
});
const qolOpacity = document.getElementById('qol-joy-opacity');
if (qolOpacity) qolOpacity.addEventListener('input', (e) => {
  const next = updatePrefs({ joystickOpacity: Number(e.target.value) });
  applyJoystickPrefs(next.joystickSize, next.joystickOpacity);
});
const pRes = document.getElementById('btn-pause-resume');
if (pRes) pRes.addEventListener('click', () => togglePauseOverlay());
const pRst = document.getElementById('btn-pause-restart');
if (pRst) pRst.addEventListener('click', () => {
  if (pauseOverlayEl) pauseOverlayEl.classList.add('hidden');
  launchShift(game.selectedLevelIdx, 'restart');
});
const pExit = document.getElementById('btn-pause-exit');
if (pExit) pExit.addEventListener('click', () => {
  if (pauseOverlayEl) pauseOverlayEl.classList.add('hidden');
  clearPacingOverlays();
  leaveCoopIfActive();
  setGameState('TITLE');
  dom.hud.classList.add('dimmed');
  renderLevels();
  showMenuOverlay('levels');
});

// Tap-to-skip animated Bistro Receipt score count-up
dom.summaryOverlay.addEventListener('pointerdown', (e) => {
  if (e.target && e.target.closest('button')) return;
  if (receiptAnimRaf) {
    cancelAnimationFrame(receiptAnimRaf);
    receiptAnimRaf = 0;
    const sumScoreEl = document.getElementById('sum-score');
    if (sumScoreEl && receiptFinalLabel) sumScoreEl.textContent = receiptFinalLabel;
  }
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  launchShift(game.selectedLevelIdx, 'replay');
});

document.getElementById('btn-next-level').addEventListener('click', () => {
  launchShift(game.selectedLevelIdx + 1, 'next');
});

document.getElementById('btn-back-levels').addEventListener('click', () => {
  clearPacingOverlays();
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
const bootPrefs = getPrefs();
sfx.setPrefs(bootPrefs.musicEnabled, bootPrefs.sfxEnabled);
dom.btnMute.innerHTML = getIconSVG(sfx.muted ? 'soundOff' : 'soundOn', 15);
applyJoystickPrefs(bootPrefs.joystickSize, bootPrefs.joystickOpacity);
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
