import { TILE, WORLD_W, WORLD_H, SHIFT_DURATION, ITEM_META, RECIPES, LEVELS } from './levels.js';
import { sfx, vibrate } from './audio.js';
import {
  dom, layout, game, clouds, patrons, roomba, laser, kitten,
  spawnParticles, addPopup, showBanner, updateHUD
} from './state.js';
import {
  setGameState, getLocalMoveVector, enterFullscreenAndLock,
  toggleFullscreenAndLock, updateLayoutAndCanvas, initInput
} from './input.js';
import {
  buildBistro, findTargetStation, resolveCircleRect,
  drawTwilightSkyAndPatrons, drawWoodDeck, drawItemIcon,
  drawStations, drawStringLights
} from './kitchen.js';
import { getMiniChibiSVG, createChef, drawChef } from './cats.js';
import {
  resetRoomba, isRoombaTargeted, getRoombaActionLabel,
  handleRoombaAct, updateRoomba, drawRoomba
} from './roomba.js';

// =========================================================================
// UI HELPERS
// =========================================================================
function updateSwapBadge() {
  if (game.activeChefIdx === 0) {
    dom.swapIcon.innerHTML = getMiniChibiSVG(false);
    dom.swapLabel.textContent = 'BISCUIT';
  } else {
    dom.swapIcon.innerHTML = getMiniChibiSVG(true);
    dom.swapLabel.textContent = 'MOCHI';
  }
}

function renderOrdersDOM() {
  dom.ordersStrip.innerHTML = '';
  for (const o of game.orders) {
    const rec = RECIPES[o.recipeId];
    const div = document.createElement('div');
    div.className = 'ticket' + (o.vip ? ' vip' : '') + (laser.active ? ' mesmerized' : '');
    div.id = 'ord-' + o.id;
    div.innerHTML =
      '<div class="ticket-head"><span>' + rec.icon + ' ' + rec.name + '</span><span>$' + rec.price + '</span></div>' +
      '<div class="ticket-sub">' + rec.sub + '</div>' +
      '<div class="ticket-bar-bg"><div class="ticket-bar-fill" style="width:' + ((o.timeLeft / o.maxTime) * 100) + '%"></div></div>';
    dom.ordersStrip.appendChild(div);
  }
}

function updateOrderBarsDOM() {
  for (const o of game.orders) {
    const el = document.getElementById('ord-' + o.id);
    if (!el) continue;
    el.classList.toggle('mesmerized', laser.active);
    const fill = el.querySelector('.ticket-bar-fill');
    const pct = Math.max(0, (o.timeLeft / o.maxTime) * 100);
    fill.style.width = pct + '%';
    fill.style.background = pct < 30 ? '#ef4444' : (pct < 60 ? '#f59e0b' : '#10b981');
  }
}

function renderLevels() {
  dom.levelListEl.innerHTML = '';
  LEVELS.forEach((lv, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'level-btn' + (idx === game.selectedLevelIdx ? ' selected' : '');
    const st = game.levelStars[idx] || 0;
    btn.innerHTML =
      '<div><div class="lb-name">' + (idx + 1) + '. ' + lv.name + '</div>' +
      '<div class="lb-desc">' + lv.desc + '</div></div>' +
      '<div style="font-size:13px;">' + '⭐'.repeat(st) + '☆'.repeat(3 - st) + '</div>';
    btn.addEventListener('click', () => {
      game.selectedLevelIdx = idx;
      renderLevels();
    });
    dom.levelListEl.appendChild(btn);
  });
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
  game.orders.push({
    id: game.nextOrderId++,
    recipeId: rId,
    vip: isVip,
    timeLeft: isVip ? rec.patience * 0.85 : rec.patience,
    maxTime: isVip ? rec.patience * 0.85 : rec.patience
  });
  renderOrdersDOM();
}

function startService(lvlIdx) {
  sfx.unlock();

  game.selectedLevelIdx = lvlIdx;
  game.level = LEVELS[lvlIdx];

  game.shiftTimer = SHIFT_DURATION;
  game.score = 0;
  game.ordersServed = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.orders = [];
  game.nextOrderId = 1;
  game.orderSpawnTimer = 1.4;
  game.dirtyReturnTimers = [];
  game.tossedItems = [];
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

  resetRoomba();

  buildBistro();
  game.chefs = [
    createChef(0, 3.5 * TILE, 4.7 * TILE),
    createChef(1, 10.5 * TILE, 4.7 * TILE)
  ];
  game.activeChefIdx = 0;

  spawnOrder();
  spawnOrder();

  dom.titleOverlay.classList.add('hidden');
  dom.summaryOverlay.classList.add('hidden');
  dom.hud.classList.remove('dimmed');
  setGameState('PLAYING');
  updateSwapBadge();
  updateHUD();
  renderOrdersDOM();
  updateLayoutAndCanvas();
}

function endService() {
  setGameState('SUMMARY');
  sfx.playServiceBell(true);

  let st = 0;
  if (game.score >= game.level.stars[0]) st = 1;
  if (game.score >= game.level.stars[1]) st = 2;
  if (game.score >= game.level.stars[2]) st = 3;
  if (st > game.levelStars[game.selectedLevelIdx]) game.levelStars[game.selectedLevelIdx] = st;

  document.getElementById('sum-level').textContent = game.level.name;
  document.getElementById('sum-stars').textContent = '⭐'.repeat(st) + '☆'.repeat(3 - st);
  document.getElementById('sum-score').textContent = 'Total Tips: $' + game.score;
  document.getElementById('sum-stats').textContent = 'Orders Served: ' + game.ordersServed + ' • Best Streak: x' + Math.max(1, game.bestStreak);
  dom.summaryOverlay.classList.remove('hidden');
}

// =========================================================================
// STATION INTERACTIONS (ACT, TOSS, DASH, SWAP)
// =========================================================================
function getContextActLabel(chef) {
  if (laser.active && Math.hypot(chef.x - laser.x, chef.y - laser.y) < 58) return 'POUNCE';
  if (kitten.active && Math.hypot(chef.x - kitten.x, chef.y - kitten.y) < 64) return 'PET';
  if (isRoombaTargeted(chef)) {
    const rLabel = getRoombaActionLabel(chef);
    if (rLabel) return rLabel;
  }
  const s = findTargetStation(chef);
  if (!s) return 'ACT';
  if (s.type === 'window' && (chef.held === 'plate_salmon' || chef.held === 'plate_tartare' || chef.held === 'milk_warm')) return 'SERVE';
  if (s.type === 'trash' && chef.held) return 'TRASH';
  if (s.type === 'chop' && !chef.held && (s.item === 'salmon_raw' || s.item === 'tuna_raw')) return 'CHOP';
  if (s.type === 'sink' && !chef.held && s.stackCount > 0) return 'WASH';
  if (s.type === 'grill' && chef.held === 'salmon_sliced' && !s.item) return 'GRILL';
  if (s.type === 'steam' && chef.held === 'milk_cup' && !s.item) return 'STEAM';
  if (chef.held === 'plate_clean' && (s.item === 'salmon_grilled' || s.item === 'tartare_ready')) return 'PLATE';
  return chef.held ? 'PLACE' : 'GRAB';
}

function performAct(chef) {
  chef.autoStationId = null;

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
        const mult = Math.min(3, 1 + (game.streak - 1) * 0.25);
        const vipBonus = ord.vip ? 1.5 : 1.0;
        const earned = Math.round(rec.price * game.level.tipMult * mult * vipBonus);
        game.score += earned;

        if (chef.held !== 'milk_warm') game.dirtyReturnTimers.push(4.0);
        chef.held = null;
        game.bellBounce[s.id === 'win_1' ? 0 : 1] = 1.0;
        patrons[s.id === 'win_1' ? 0 : 1].heartTimer = 1.4;

        sfx.playServiceBell(game.streak >= 3);
        vibrate([14, 18, 24]);
        spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#fcd34d', 16, 160, 4);
        addPopup(s.x + TILE / 2, s.y + 8, '+$' + earned + '!', '#fcd34d', 1.25);
        if (game.orders.length < 2) spawnOrder();
        updateHUD();
        renderOrdersDOM();
      } else {
        addPopup(s.x + TILE / 2, s.y + 8, 'NO ORDER!', '#f06565', 1.0);
      }
    }
    return;
  }

  // 5. Trash
  if (s.type === 'trash') {
    if (chef.held && chef.held !== 'plate_clean' && chef.held !== 'plate_dirty') {
      chef.held = null;
      sfx.playPop();
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#94a3b8', 8, 90, 3);
    }
    return;
  }

  // 6. Ingredient Bins
  if (s.type === 'salmon_bin' && !chef.held) { chef.held = 'salmon_raw'; sfx.playPop(); return; }
  if (s.type === 'tuna_bin' && !chef.held) { chef.held = 'tuna_raw'; sfx.playPop(); return; }
  if (s.type === 'herb_bin' && !chef.held) { chef.held = 'herb'; sfx.playPop(); return; }
  if (s.type === 'milk_bin' && !chef.held) { chef.held = 'milk_cup'; sfx.playPop(); return; }

  // 7. Plates & Dirty Return
  if (s.type === 'plate_stack') {
    if (!chef.held && s.stackCount > 0) { s.stackCount--; chef.held = 'plate_clean'; sfx.playPop(); }
    else if (chef.held === 'plate_clean') { s.stackCount++; chef.held = null; sfx.playPop(); }
    return;
  }
  if (s.type === 'plate_return') {
    if (!chef.held && s.stackCount > 0) { s.stackCount--; chef.held = 'plate_dirty'; sfx.playPop(); }
    return;
  }

  // 8. Wash Sink
  if (s.type === 'sink') {
    if (chef.held === 'plate_dirty') {
      s.stackCount++; chef.held = null; sfx.playBubble(); return;
    }
    if (!chef.held && s.stackCount > 0) {
      s.progress += 0.34;
      chef.workTimer = 0.24;
      chef.autoStationId = s.id;
      sfx.playBubble();
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#bae6fd', 6, 85, 3);
      if (s.progress >= 1) {
        s.progress = 0;
        s.stackCount--;
        const ps = game.stations.find(st => st.type === 'plate_stack');
        if (ps) ps.stackCount++;
        addPopup(s.x + TILE / 2, s.y + 8, 'CLEAN PLATE!', '#2ec4b6', 1.0);
      }
    }
    return;
  }

  // 9. Charcoal Grill
  if (s.type === 'grill') {
    if (!s.item && chef.held === 'salmon_sliced') {
      s.item = 'salmon_sliced'; s.progress = 0; s.burnProgress = 0;
      chef.held = null; sfx.playSizzle(); return;
    }
    if (chef.held === 'plate_clean' && s.item === 'salmon_grilled') {
      chef.held = 'plate_salmon'; s.item = null; s.progress = 0; s.burnProgress = 0;
      sfx.playPop(); return;
    }
    if (!chef.held && (s.item === 'salmon_grilled' || s.item === 'burnt')) {
      chef.held = s.item; s.item = null; s.progress = 0; s.burnProgress = 0;
      sfx.playPop(); return;
    }
    return;
  }

  // 10. Milk Steamer
  if (s.type === 'steam') {
    if (!s.item && chef.held === 'milk_cup') {
      s.item = 'milk_cup'; s.progress = 0; chef.held = null; sfx.playSteam(); return;
    }
    if (!chef.held && s.item === 'milk_warm') {
      chef.held = 'milk_warm'; s.item = null; s.progress = 0; sfx.playPop(); return;
    }
    return;
  }

  // 11. Chopping Boards & Counters
  if (s.type === 'chop' || s.type === 'counter') {
    if (s.type === 'chop' && !chef.held && (s.item === 'salmon_raw' || s.item === 'tuna_raw')) {
      s.progress += 0.34;
      chef.workTimer = 0.24;
      chef.autoStationId = s.id;
      sfx.playChop();
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#fff9f0', 5, 80, 3);
      if (s.progress >= 1) {
        s.item = s.item === 'salmon_raw' ? 'salmon_sliced' : 'tuna_diced';
        s.progress = 0;
        addPopup(s.x + TILE / 2, s.y + 8, 'CHOPPED!', '#fcd34d', 0.95);
      }
      return;
    }

    if ((chef.held === 'herb' && s.item === 'tuna_diced') || (chef.held === 'tuna_diced' && s.item === 'herb')) {
      s.item = 'tartare_ready'; chef.held = null; sfx.playPop();
      spawnParticles(s.x + TILE / 2, s.y + TILE / 2, '#34d399', 8, 90, 3);
      return;
    }

    if (chef.held === 'plate_clean' && (s.item === 'salmon_grilled' || s.item === 'tartare_ready')) {
      s.item = s.item === 'salmon_grilled' ? 'plate_salmon' : 'plate_tartare';
      chef.held = null; sfx.playPop(); return;
    }
    if ((chef.held === 'salmon_grilled' || chef.held === 'tartare_ready') && s.item === 'plate_clean') {
      s.item = chef.held === 'salmon_grilled' ? 'plate_salmon' : 'plate_tartare';
      chef.held = null; sfx.playPop(); return;
    }

    if (!s.item && chef.held) {
      s.item = chef.held; s.progress = 0; chef.held = null; sfx.playPop();
    } else if (s.item && !chef.held) {
      chef.held = s.item; s.item = null; s.progress = 0; sfx.playPop();
    }
  }
}

function performToss(chef) {
  if (!chef.held) return;
  const meta = ITEM_META[chef.held];
  if (!meta || !meta.raw) {
    addPopup(chef.x, chef.y - 24, 'RAW ONLY!', '#f06565', 0.9);
    return;
  }
  const item = chef.held;
  chef.held = null;
  sfx.playPop();
  vibrate(10);

  game.tossedItems.push({
    item,
    x: chef.x, y: chef.y,
    vx: chef.facingX * 370,
    vy: chef.facingY * 370,
    z: 14, vz: 220,
    ownerIdx: chef.idx
  });
}

function performDash(chef) {
  if (chef.dashCooldown > 0) return;
  chef.dashTimer = 0.18;
  chef.dashCooldown = 0.85;
  chef.scaleX = 1.24;
  chef.scaleY = 0.8;
  sfx.playDash();
  vibrate(10);
  spawnParticles(chef.x, chef.y + 10, 'rgba(255,249,240,0.85)', 8, 110, 4);
}

function triggerAction(type) {
  if (game.state !== 'PLAYING') return;
  sfx.unlock();
  const chef = game.chefs[game.activeChefIdx];
  if (!chef) return;
  if (type === 'act') performAct(chef);
  else if (type === 'toss') performToss(chef);
  else if (type === 'dash') performDash(chef);
  else if (type === 'swap') {
    game.activeChefIdx = game.activeChefIdx === 0 ? 1 : 0;
    const next = game.chefs[game.activeChefIdx];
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
    chef.facingX = dx / moveMag;
    chef.facingY = dy / moveMag;
    chef.walkPhase += dt * 14;
    chef.autoStationId = null;
    if (Math.random() < 0.14) {
      game.particles.push({
        x: chef.x, y: chef.y + 14,
        vx: -chef.facingX * 25, vy: -10,
        color: 'rgba(255, 249, 240, 0.5)',
        size: 3, life: 0.25, maxLife: 0.25
      });
    }
  }

  chef.vx = chef.dashTimer > 0 ? chef.facingX * baseSpd : dx * baseSpd;
  chef.vy = chef.dashTimer > 0 ? chef.facingY * baseSpd : dy * baseSpd;
  chef.x += chef.vx * dt;
  chef.y += chef.vy * dt;

  for (let pass = 0; pass < 2; pass++) {
    for (const s of game.stations) resolveCircleRect(chef, s);
    chef.x = Math.max(TILE + chef.radius, Math.min(WORLD_W - TILE - chef.radius, chef.x));
    chef.y = Math.max(2 * TILE + chef.radius, Math.min(WORLD_H - TILE - chef.radius, chef.y));
  }

  chef.scaleX += (1 - chef.scaleX) * 12 * dt;
  chef.scaleY += (1 - chef.scaleY) * 12 * dt;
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

  game.shiftTimer -= dt;
  if (game.shiftTimer <= 0) {
    game.shiftTimer = 0;
    endService();
    return;
  }

  // Chef Movement & Solo Auto-Assist
  const mv = getLocalMoveVector();
  moveChef(game.chefs[game.activeChefIdx], mv.x, mv.y, dt);
  const idleChef = game.chefs[game.activeChefIdx === 0 ? 1 : 0];
  moveChef(idleChef, 0, 0, dt);

  const nearSt = idleChef.autoStationId
    ? game.stations.find(x => x.id === idleChef.autoStationId)
    : findTargetStation(idleChef);
  if (nearSt && !idleChef.held) {
    if (nearSt.type === 'chop' && (nearSt.item === 'salmon_raw' || nearSt.item === 'tuna_raw')) {
      nearSt.progress += 0.45 * dt;
      idleChef.workTimer = 0.2;
      if (nearSt.progress >= 1) {
        nearSt.item = nearSt.item === 'salmon_raw' ? 'salmon_sliced' : 'tuna_diced';
        nearSt.progress = 0;
        idleChef.autoStationId = null;
      }
    } else if (nearSt.type === 'sink' && nearSt.stackCount > 0) {
      nearSt.progress += 0.45 * dt;
      idleChef.workTimer = 0.2;
      if (nearSt.progress >= 1) {
        nearSt.progress = 0; nearSt.stackCount--;
        const ps = game.stations.find(x => x.type === 'plate_stack');
        if (ps) ps.stackCount++;
        if (nearSt.stackCount <= 0) idleChef.autoStationId = null;
      }
    }
  }

  // Helper Roomba & Floor Crumbs
  updateRoomba(dt);
  game.spillTimer -= dt;
  if (game.spillTimer <= 0 && game.spills.length < 3) {
    game.spillTimer = 11 + Math.random() * 5;
    game.spills.push({ x: (3 + Math.random() * 8) * TILE, y: 4.6 * TILE + (Math.random() - 0.5) * 24 });
  }

  // Stray Laser Pointer (Level 2+)
  if (game.level.hasLaser) {
    if (!laser.active) {
      laser.cooldown -= dt;
      if (laser.cooldown <= 0) {
        laser.active = true;
        laser.timer = 12;
        laser.x = 7 * TILE; laser.y = 4.6 * TILE;
        laser.tx = (2.5 + Math.random() * 9) * TILE;
        laser.ty = 4.5 * TILE;
        sfx.playLaserBleep();
        showBanner('🔴', 'STRAY LASER! POUNCE FOR +$15');
      }
    } else {
      laser.timer -= dt;
      const ldx = laser.tx - laser.x, ldy = laser.ty - laser.y;
      const ld = Math.hypot(ldx, ldy) || 1;
      if (ld < 18) {
        laser.tx = (2.2 + Math.random() * 9.6) * TILE;
        laser.ty = (2.4 + Math.random() * 2.8) * TILE;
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
          showBanner('🐱', 'CURIOUS KITTEN! PET FOR +$20');
        }
      }
    } else {
      kitten.timer -= dt;
      if (kitten.timer <= 0) {
        const st = game.stations.find(s => s.id === kitten.stationId);
        if (st && st.item) { st.item = null; addPopup(kitten.x, kitten.y - 16, 'KNOCKED OFF!', '#f06565', 1.0); }
        kitten.active = false;
        kitten.cooldown = 18;
      }
    }
  }

  // Grill & Milk Steamer Timers
  for (const s of game.stations) {
    if (s.type === 'grill' && s.item) {
      if (s.item === 'salmon_sliced') {
        s.progress += dt / 5.2;
        if (Math.random() < 0.16) spawnParticles(s.x + TILE / 2, s.y + 18, '#fb923c', 1, 50, 2.5);
        if (s.progress >= 1) {
          s.item = 'salmon_grilled'; s.progress = 1;
          sfx.playReadyDing();
          spawnParticles(s.x + TILE / 2, s.y + 12, '#fcd34d', 10, 120, 3.5);
        }
      } else if (s.item === 'salmon_grilled') {
        s.burnProgress += dt / 9.0;
        if (s.burnProgress >= 1) {
          s.item = 'burnt'; s.burnProgress = 0;
          spawnParticles(s.x + TILE / 2, s.y + 12, '#475569', 12, 100, 5);
        }
      }
    } else if (s.type === 'steam' && s.item === 'milk_cup') {
      s.progress += dt / 3.6;
      if (Math.random() < 0.18) spawnParticles(s.x + TILE / 2, s.y + 16, 'rgba(255,255,255,0.8)', 1, 40, 3);
      if (s.progress >= 1) {
        s.item = 'milk_warm'; s.progress = 1;
        sfx.playReadyDing();
        spawnParticles(s.x + TILE / 2, s.y + 12, '#fff9f0', 8, 100, 3.5);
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

  // Tossed Flying Ingredients
  for (let i = game.tossedItems.length - 1; i >= 0; i--) {
    const t = game.tossedItems[i];
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.z += t.vz * dt;
    t.vz -= 780 * dt;

    const partner = game.chefs[t.ownerIdx === 0 ? 1 : 0];
    if (partner && !partner.held && Math.hypot(t.x - partner.x, t.y - partner.y) < 34) {
      partner.held = t.item;
      sfx.playPop();
      addPopup(partner.x, partner.y - 26, 'CAUGHT!', '#2ec4b6', 1.0);
      game.tossedItems.splice(i, 1);
      continue;
    }

    if (!roomba.item && Math.hypot(t.x - roomba.x, t.y - roomba.y) < 0.65 * TILE) {
      roomba.item = t.item;
      roomba.ferryTargetIdx = t.ownerIdx === 0 ? 1 : 0;
      roomba.mode = 'FERRY_CHEF';
      roomba.ledBlink = 0.35;
      sfx.playRoombaChirp();
      vibrate(12);
      spawnParticles(roomba.x, roomba.y - 6, '#fcd34d', 12, 130, 3.8);
      addPopup(roomba.x, roomba.y - 24, 'CAUGHT!', '#38bdf8', 1.05);
      game.tossedItems.splice(i, 1);
      continue;
    }

    if (t.z <= 0) {
      for (const s of game.stations) {
        if ((s.type === 'counter' || s.type === 'chop') && !s.item) {
          if (Math.hypot(t.x - (s.x + TILE / 2), t.y - (s.y + TILE / 2)) < 54) {
            s.item = t.item; break;
          }
        }
      }
      spawnParticles(t.x, t.y, '#fff9f0', 6, 80, 3);
      game.tossedItems.splice(i, 1);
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

  // Particles & Popups
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pop = game.popups[i];
    pop.y -= 28 * dt; pop.life -= dt;
    if (pop.life <= 0) game.popups.splice(i, 1);
  }

  const myChef = game.chefs[game.activeChefIdx];
  if (myChef) dom.actLabel.textContent = getContextActLabel(myChef);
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

  ctx.beginPath(); ctx.rect(0, 0, WORLD_W, WORLD_H); ctx.clip();

  drawTwilightSkyAndPatrons();
  drawWoodDeck();
  drawStations();

  for (const sp of game.spills) {
    ctx.fillStyle = '#d6b48c';
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2); ctx.arc(sp.x + 6, sp.y + 3, 3, 0, Math.PI * 2); ctx.fill();
  }

  drawRoomba();

  const sortedChefs = [...game.chefs].sort((a, b) => a.y - b.y);
  for (const c of sortedChefs) drawChef(c);

  if (kitten.active) {
    ctx.save();
    ctx.translate(kitten.x, kitten.y - 6 + Math.sin(game.totalTime * 10) * 3);
    ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🐱', 0, 0);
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
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(t.item, t.x, t.y - t.z, 22);
  }

  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  for (const pop of game.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = '800 ' + Math.round(16 * pop.scale) + 'px sans-serif';
    ctx.fillStyle = pop.color;
    ctx.strokeStyle = '#131126';
    ctx.lineWidth = 3.5;
    ctx.textAlign = 'center';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  drawStringLights();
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
document.getElementById('btn-open-bistro').addEventListener('click', () => {
  enterFullscreenAndLock();
  startService(game.selectedLevelIdx);
});

function openCoop() {
  sfx.unlock();
  enterFullscreenAndLock();
  import('./coop.js').then(({ openCoopModal }) => {
    openCoopModal(startService);
  });
}
document.getElementById('btn-coop').addEventListener('click', openCoop);
document.getElementById('btn-open-coop-title').addEventListener('click', openCoop);

document.getElementById('btn-fullscreen').addEventListener('click', () => {
  sfx.unlock();
  toggleFullscreenAndLock();
});

document.getElementById('btn-menu').addEventListener('click', () => {
  setGameState('TITLE');
  dom.hud.classList.add('dimmed');
  renderLevels();
  dom.titleOverlay.classList.remove('hidden');
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  enterFullscreenAndLock();
  startService(game.selectedLevelIdx);
});

document.getElementById('btn-back-levels').addEventListener('click', () => {
  setGameState('TITLE');
  dom.summaryOverlay.classList.add('hidden');
  dom.hud.classList.add('dimmed');
  renderLevels();
  dom.titleOverlay.classList.remove('hidden');
});

dom.btnMute.addEventListener('click', () => {
  sfx.unlock();
  dom.btnMute.textContent = sfx.toggleMute() ? '🔇' : '🔊';
});

// =========================================================================
// IMMEDIATE SYNCHRONOUS BOOT
// =========================================================================
initInput(triggerAction);
document.getElementById('title-mochi-icon').innerHTML = getMiniChibiSVG(true);
document.getElementById('title-biscuit-icon').innerHTML = getMiniChibiSVG(false);
updateSwapBadge();
renderLevels();
buildBistro();
game.chefs = [
  createChef(0, 3.5 * TILE, 4.7 * TILE),
  createChef(1, 10.5 * TILE, 4.7 * TILE)
];
updateLayoutAndCanvas();
lastTime = performance.now();
requestAnimationFrame(gameLoop);
