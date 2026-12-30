import { TILE, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, rowToY } from './levels.js';
import { sfx, vibrate } from './audio.js';
import { dom, game, roomba, raccoon, spawnParticles, pushParticle, addPopup, updateHUD } from './state.js';
import { drawItemIcon, resolveCircleRect } from './kitchen.js';

const ROOMBA_COL_R = 16.5;       // Slightly smaller physics collider (<0.5 tile) for smooth 1-tile lane clearance
const ENTITY_BUMP_COOLDOWN = 1.2; // Per-chef ~1.2s cooldown preventing rapid BOOP/bump spam
const BOOP_ACT_COOLDOWN = 1.2;    // Cooldown before re-triggering manual BOOP!/TURBO!
const WATCHDOG_INTERVAL = 0.7;    // Check net displacement over ~0.7s
const WATCHDOG_MIN_MOVE = 0.4 * TILE;
const entityBumpCooldowns = new Map();
let boopActCooldown = 0;
let watchdogTimer = 0;
let watchdogX = 0;
let watchdogY = 0;
let escapeTimer = 0;
let escapeTarget = null;
let lastColNormX = 0;
let lastColNormY = 0;
let dustMoteAccum = 0;

export function isRoombaActive() {
  return Boolean(game.level && game.level.roombaEnabled);
}

function getRoombaCfg() {
  return (game.level && game.level.roomba) || { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 };
}

function getDynamicWaypoints() {
  const cfg = getRoombaCfg();
  const minX = cfg.minCol * TILE;
  const maxX = cfg.maxCol * TILE;
  const midX = (minX + maxX) * 0.5;
  const pY = rowToY(cfg.patrolRow);
  const upY = rowToY(2.5);
  return [
    { x: minX + 0.5 * TILE, y: upY },
    { x: midX, y: upY },
    { x: maxX - 0.5 * TILE, y: upY },
    { x: minX + 0.5 * TILE, y: pY },
    { x: midX, y: pY },
    { x: maxX - 0.5 * TILE, y: pY }
  ];
}

function lerpAngle(from, to, t) {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * t;
}

function isPointClearOfStations(px, py, pad = ROOMBA_COL_R + 4) {
  if (px < TILE + pad || px > WORLD_W - TILE - pad || py < FLOOR_TOP_Y + pad || py > FLOOR_BOT_Y - pad) {
    return false;
  }
  for (const s of game.stations) {
    const sw = s.w || TILE;
    if (px > s.x - pad && px < s.x + sw + pad && py > s.y - pad && py < s.y + TILE + pad) {
      return false;
    }
  }
  return true;
}

function isChefWorkingAtStation(chef) {
  if (!chef) return false;
  const spd = Math.hypot(chef.vx || 0, chef.vy || 0);
  if ((chef.workTimer || 0) > 0) return true;
  if (spd > 38) return false;
  for (const s of game.stations) {
    if (s.type === 'counter') continue;
    const cx = s.x + TILE / 2;
    const cy = s.y + TILE / 2;
    if (Math.hypot(chef.x - cx, chef.y - cy) < 1.04 * TILE) return true;
  }
  return false;
}

function pickEscapeWaypoint(fromX, fromY, normX, normY) {
  const waypoints = getDynamicWaypoints();
  let best = null;
  let bestScore = -Infinity;
  for (const wp of waypoints) {
    if (!isPointClearOfStations(wp.x, wp.y)) continue;
    const dx = wp.x - fromX;
    const dy = wp.y - fromY;
    const d = Math.hypot(dx, dy);
    if (d < 0.9 * TILE) continue;
    const align = normX || normY ? (dx * normX + dy * normY) / d : 0;
    const score = align * 140 - Math.abs(d - 2.2 * TILE) * 0.45;
    if (score > bestScore) {
      bestScore = score;
      best = wp;
    }
  }
  const cfg = getRoombaCfg();
  return best || { x: cfg.spawn.x * TILE, y: rowToY(cfg.spawn.y) };
}

function separateCircleFromRectMTV(pos, r, rectX, rectY, rectW, rectH) {
  const cx = Math.max(rectX, Math.min(pos.x, rectX + rectW));
  const cy = Math.max(ryOr(rectY), Math.min(pos.y, rectY + rectH));
  const dx = pos.x - cx;
  const dy = pos.y - cy;
  const dSq = dx * dx + dy * dy;

  if (dSq === 0) {
    const leftPen = pos.x - rectX;
    const rightPen = rectX + rectW - pos.x;
    const topPen = pos.y - rectY;
    const botPen = rectY + rectH - pos.y;
    const minPen = Math.min(leftPen, rightPen, topPen, botPen);
    if (minPen === topPen) { pos.y = rectY - r; return { nx: 0, ny: -1 }; }
    if (minPen === botPen) { pos.y = rectY + rectH + r; return { nx: 0, ny: 1 }; }
    if (minPen === leftPen) { pos.x = rectX - r; return { nx: -1, ny: 0 }; }
    pos.x = rectX + rectW + r;
    return { nx: 1, ny: 0 };
  }

  if (dSq < r * r) {
    const d = Math.sqrt(dSq);
    const nx = dx / d;
    const ny = dy / d;
    const push = r - d;
    pos.x += nx * push;
    pos.y += ny * push;
    return { nx, ny };
  }
  return null;
}

function ryOr(v) { return v; }

function canBumpEntity(key, nowSec) {
  const until = entityBumpCooldowns.get(key) || 0;
  if (nowSec < until) return false;
  entityBumpCooldowns.set(key, nowSec + ENTITY_BUMP_COOLDOWN);
  return true;
}

function grantTurboBuff(chef, isBoopPop = false) {
  roomba.turboTimer = 5.0;
  roomba.spinBoost = 1.0;
  roomba.ledBlink = 0.45;
  roomba.boopSquash = 0.36;
  roomba.boopWave = 0.42;
  if (chef) {
    chef.turboTimer = Math.max(chef.turboTimer || 0, 5.0);
  }
  sfx.playRoombaChirp();
  vibrate([10, 12, 16]);
  spawnParticles(roomba.x, roomba.y - 8, '#fb7185', 10, 118, 4.0);
  spawnParticles(roomba.x, roomba.y - 8, '#fde047', 10, 132, 4.2, { kind: 'sparkle', upBias: 22, drag: 2.5 });
  addPopup(roomba.x, roomba.y - 26, isBoopPop ? 'BOOP! TURBO! ♥' : 'TURBO! ♥', '#fb7185', 1.08);
}

function findNearestFloorMess() {
  const now = game.totalTime;
  let best = null;
  let bestD = Infinity;

  // 1) Spills / crumbs / harmless dust bunnies / puddles / laundromat soap-bubble puddles
  for (let i = 0; i < game.spills.length; i++) {
    const sp = game.spills[i];
    if (sp.kind === 'pawprint') continue;
    if (!isPointClearOfStations(sp.x, sp.y, 10)) continue;
    const d = Math.hypot(sp.x - roomba.x, sp.y - roomba.y);
    const weight = sp.kind === 'bubble' ? d * 0.65 : d;
    if (weight < bestD) {
      bestD = weight;
      best = { kind: 'spill', idx: i, x: sp.x, y: sp.y, isDust: sp.kind === 'dust', isBubble: sp.kind === 'bubble', isPuddle: sp.kind === 'puddle' };
    }
  }

  // 2) Settled floor items ONLY after their ~1.0s recovery grace period
  for (let i = 0; i < game.floorItems.length; i++) {
    const f = game.floorItems[i];
    if ((f.z || 0) > 0.5 || Math.abs(f.vz || 0) > 1) continue;
    if (!Number.isFinite(f.graceUntil) || now < f.graceUntil) continue;
    if (!isPointClearOfStations(f.x, f.y, 10)) continue;
    const d = Math.hypot(f.x - roomba.x, f.y - roomba.y);
    if (d < bestD) { bestD = d; best = { kind: 'floorItem', idx: i, x: f.x, y: f.y }; }
  }
  return best;
}

function computeLookaheadAvoidance(dirX, dirY) {
  const probeDist = 36;
  const probeR = ROOMBA_COL_R + 4;
  const baseAng = Math.atan2(dirY, dirX);
  const blockedCenter = !isPointClearOfStations(
    roomba.x + Math.cos(baseAng) * probeDist,
    roomba.y + Math.sin(baseAng) * probeDist,
    probeR
  );
  if (!blockedCenter) return { x: 0, y: 0 };

  // Probe left & right curves to round the 2-tile center island or walls smoothly
  const sideStep = 0.62;
  const leftClear = isPointClearOfStations(
    roomba.x + Math.cos(baseAng - sideStep) * (probeDist + 4),
    roomba.y + Math.sin(baseAng - sideStep) * (probeDist + 4),
    probeR - 2
  );
  const rightClear = isPointClearOfStations(
    roomba.x + Math.cos(baseAng + sideStep) * (probeDist + 4),
    roomba.y + Math.sin(baseAng + sideStep) * (probeDist + 4),
    probeR - 2
  );
  let turnSign = 0;
  if (leftClear && !rightClear) turnSign = -1;
  else if (rightClear && !leftClear) turnSign = 1;
  else {
    // Pick the side closer to the middle open lane
    const midY = (FLOOR_TOP_Y + FLOOR_BOT_Y) * 0.5;
    const perpX = -dirY, perpY = dirX;
    turnSign = ((midY - roomba.y) * perpY >= 0) ? 1 : -1;
    if (Math.abs(perpX) > 0.7) {
      turnSign = ((WORLD_W * 0.5 - roomba.x) * perpX >= 0) ? 1 : -1;
    }
  }
  return { x: -dirY * turnSign * 1.15, y: dirX * turnSign * 1.15 };
}

function maybeSpawnDecorativeDust(dt) {
  if (game.state !== 'PLAYING') return;
  if (game.spills.length >= 2 || game.floorItems.length > 0) return;
  roomba.dustSpawnTimer = (roomba.dustSpawnTimer ?? 4.5) - dt;
  if (roomba.dustSpawnTimer > 0) return;
  roomba.dustSpawnTimer = 8 + Math.random() * 5;

  for (let tries = 0; tries < 8; tries++) {
    const px = (1.8 + Math.random() * 8.4) * TILE;
    const py = rowToY(2.3 + Math.random() * 2.4);
    if (!isPointClearOfStations(px, py, 20)) continue;
    if (Math.hypot(px - roomba.x, py - roomba.y) < 1.8 * TILE) continue;
    const nearChef = game.chefs.some(c => Math.hypot(px - c.x, py - c.y) < 1.0 * TILE);
    if (nearChef) continue;
    game.spills.push({ x: px, y: py, kind: 'dust', ph: Math.random() * Math.PI * 2 });
    return;
  }
}

export function resetRoomba() {
  const cfg = getRoombaCfg();
  roomba.x = cfg.spawn.x * TILE;
  roomba.y = rowToY(cfg.spawn.y);
  roomba.vx = 0;
  roomba.vy = 0;
  roomba.impulseX = 0;
  roomba.impulseY = 0;
  roomba.angle = 0;
  roomba.visualAngle = 0;
  roomba.item = null;
  roomba.mode = 'PATROL';
  roomba.patrolDir = 1;
  roomba.turboTimer = 0;
  roomba.ledBlink = 0;
  roomba.spinBoost = 0;
  roomba.bumpCooldown = 0;
  roomba.boopSquash = 0;
  roomba.boopWave = 0;
  roomba.dustSpawnTimer = 5.0;
  roomba.targetMess = null;
  entityBumpCooldowns.clear();
  boopActCooldown = 0;
  watchdogTimer = 0;
  watchdogX = roomba.x;
  watchdogY = roomba.y;
  escapeTimer = 0;
  escapeTarget = null;
  lastColNormX = 0;
  lastColNormY = 0;
  dustMoteAccum = 0;
}

export function isRoombaTargeted(chef) {
  if (!isRoombaActive() || !chef) return false;
  return Math.hypot(chef.x - roomba.x, chef.y - roomba.y) < 1.15 * TILE;
}

export function getRoombaComboResult(a, b) {
  if ((a === 'plate_clean' && b === 'salmon_grilled') || (b === 'plate_clean' && a === 'salmon_grilled')) return 'plate_salmon';
  if ((a === 'plate_clean' && b === 'tartare_ready') || (b === 'plate_clean' && a === 'tartare_ready')) return 'plate_tartare';
  if ((a === 'herb' && b === 'tuna_diced') || (b === 'herb' && a === 'tuna_diced')) return 'tartare_ready';
  return null;
}

export function getRoombaActionLabel(chef) {
  if (!isRoombaActive() || !chef) return 'BOOP';
  if (chef.held && roomba.item) {
    return getRoombaComboResult(chef.held, roomba.item) ? 'PLATE' : null;
  }
  if (!chef.held && roomba.item) return 'GRAB';
  if (chef.held && !roomba.item) return 'PLACE';
  return 'BOOP';
}

export function handleRoombaAct(chef) {
  if (!isRoombaActive() || !isRoombaTargeted(chef)) return false;

  // Combine / Plate right on the Roomba tray
  if (chef.held && roomba.item) {
    const combo = getRoombaComboResult(chef.held, roomba.item);
    if (combo) {
      roomba.item = combo;
      chef.held = null;
      roomba.ferryTargetIdx = chef.idx === 0 ? 1 : 0;
      roomba.mode = 'FERRY_CHEF';
      roomba.ledBlink = 0.35;
      sfx.playRoombaChirp();
      vibrate(12);
      spawnParticles(roomba.x, roomba.y - 6, '#fcd34d', 12, 120, 3.8);
      addPopup(roomba.x, roomba.y - 24, combo === 'tartare_ready' ? 'COMBINED!' : 'PLATED!', '#fcd34d', 1.1);
      return true;
    }
  }
  // Grab item off Roomba tray
  if (!chef.held && roomba.item) {
    chef.held = roomba.item;
    roomba.item = null;
    roomba.mode = 'PATROL';
    roomba.ledBlink = 0.25;
    sfx.playPop();
    vibrate(8);
    addPopup(roomba.x, roomba.y - 22, 'GRABBED!', '#38bdf8', 0.95);
    return true;
  }
  // Place item onto Roomba tray to ferry
  if (chef.held && !roomba.item) {
    roomba.item = chef.held;
    chef.held = null;
    roomba.ferryTargetIdx = chef.idx === 0 ? 1 : 0;
    roomba.mode = roomba.item === 'plate_dirty' ? 'DELIVER_SINK' : 'FERRY_CHEF';
    roomba.ledBlink = 0.3;
    sfx.playRoombaChirp();
    vibrate(10);
    spawnParticles(roomba.x, roomba.y - 4, '#38bdf8', 8, 95, 3);
    addPopup(roomba.x, roomba.y - 22, roomba.item === 'plate_dirty' ? 'TO SINK!' : 'FERRYING!', '#fcd34d', 1.0);
    return true;
  }
  // Boop empty Roomba for 5-second Turbo Boost (~1.2s cooldown)
  if (!chef.held && !roomba.item) {
    if (boopActCooldown > 0) return true;
    boopActCooldown = BOOP_ACT_COOLDOWN;
    entityBumpCooldowns.set('chef_' + chef.idx, game.totalTime + ENTITY_BUMP_COOLDOWN);
    grantTurboBuff(chef, true);
    return true;
  }
  return false;
}

export function updateRoomba(dt) {
  if (!isRoombaActive()) return;
  if (roomba.turboTimer > 0) roomba.turboTimer = Math.max(0, roomba.turboTimer - dt);
  if (roomba.ledBlink > 0) roomba.ledBlink = Math.max(0, roomba.ledBlink - dt);
  if (roomba.bumpCooldown > 0) roomba.bumpCooldown = Math.max(0, roomba.bumpCooldown - dt);
  if (roomba.spinBoost > 0) roomba.spinBoost = Math.max(0, roomba.spinBoost - dt * 1.8);
  if (roomba.boopSquash > 0) roomba.boopSquash = Math.max(0, roomba.boopSquash - dt);
  if (roomba.boopWave > 0) roomba.boopWave = Math.max(0, roomba.boopWave - dt);
  if (boopActCooldown > 0) boopActCooldown = Math.max(0, boopActCooldown - dt);
  if (escapeTimer > 0) {
    escapeTimer = Math.max(0, escapeTimer - dt);
    if (escapeTimer === 0) escapeTarget = null;
  }

  maybeSpawnDecorativeDust(dt);

  const nowSec = game.totalTime;
  const isTurbo = roomba.turboTimer > 0;
  const isFever = game.feverTimer > 0;
  const isCleaning = roomba.mode === 'CLEAN_MESS' || roomba.mode === 'FETCH_DIRTY' || roomba.mode === 'CHASE_RACCOON';
  roomba.spin += dt * (isTurbo ? 22 : (isCleaning ? 16 : (isFever ? 14 : 10))) + roomba.spinBoost * dt * 15;

  // Occasional subtle suction dust motes / floor sheen wisps while patrolling
  dustMoteAccum += dt;
  if (dustMoteAccum >= (isTurbo ? 0.08 : 0.24)) {
    dustMoteAccum = 0;
    const backAng = (roomba.visualAngle || 0) + Math.PI;
    pushParticle({
      x: roomba.x + Math.cos(backAng) * 14 + (Math.random() - 0.5) * 10,
      y: roomba.y + 8 + Math.sin(backAng) * 6,
      vx: -roomba.vx * 0.14 + (Math.random() - 0.5) * 12,
      vy: -8 - Math.random() * 10,
      color: isTurbo ? (Math.random() < 0.5 ? '#fde047' : '#fb7185') : (isCleaning ? '#fde68a' : 'rgba(186, 230, 253, 0.5)'),
      size: isTurbo ? 2.6 : 1.9,
      life: isTurbo ? 0.34 : 0.42,
      maxLife: isTurbo ? 0.34 : 0.42,
      kind: isTurbo && Math.random() < 0.4 ? 'sparkle' : 'dot',
      gravity: 0, drag: 1.8, grow: 0, spin: 0, spinVel: 0, ambient: true
    }, true);
  }

  const ret = game.stations.find(s => s.type === 'plate_return');
  const sink = game.stations.find(s => s.type === 'sink');
  const shouldGuard = false; // Raccoon heist uses dedicated player intercept (dash or 2x ACT)
  const messTarget = (!roomba.item && (!ret || ret.stackCount === 0)) ? findNearestFloorMess() : null;
  roomba.targetMess = messTarget;

  if (shouldGuard) {
    roomba.mode = 'CHASE_RACCOON';
  } else if (!roomba.item && ret && ret.stackCount > 0) {
    roomba.mode = 'FETCH_DIRTY';
  } else if (roomba.item === 'plate_dirty' && sink) {
    roomba.mode = 'DELIVER_SINK';
  } else if (roomba.item && roomba.mode !== 'DELIVER_SINK') {
    roomba.mode = 'FERRY_CHEF';
  } else if (!roomba.item && messTarget) {
    roomba.mode = 'CLEAN_MESS';
  } else if (roomba.mode !== 'PATROL' && (!ret || ret.stackCount === 0) && !roomba.item && !messTarget) {
    roomba.mode = 'PATROL';
  }

  let tx = roomba.x, ty = roomba.y;
  let waitingAtTarget = false;
  const baseSpd = roomba.mode === 'PATROL' ? 76
    : (roomba.mode === 'CHASE_RACCOON' ? 168
    : (roomba.mode === 'CLEAN_MESS' ? 122 : 114));
  const spd = baseSpd * (isTurbo ? 1.55 : 1.0) * (isFever ? 1.22 : 1.0);

  if (escapeTimer > 0 && escapeTarget) {
    tx = escapeTarget.x;
    ty = escapeTarget.y;
    if (Math.hypot(roomba.x - tx, roomba.y - ty) < 20) {
      escapeTimer = 0;
      escapeTarget = null;
    }
  } else if (roomba.mode === 'CHASE_RACCOON' && raccoon.active) {
    tx = raccoon.x;
    ty = raccoon.y;
    if (racDist < ROOMBA_COL_R + 24) {
      if (raccoon.stolenItem) {
        const drop = { x: raccoon.x, y: raccoon.y, radius: 14 };
        for (let pass = 0; pass < 2; pass++) {
          for (const st of game.stations) resolveCircleRect(drop, st);
          drop.x = Math.max(TILE + 18, Math.min(WORLD_W - TILE - 18, drop.x));
          drop.y = Math.max(FLOOR_TOP_Y + 18, Math.min(FLOOR_BOT_Y - 18, drop.y));
        }
        game.floorItems.push({ item: raccoon.stolenItem, x: drop.x, y: drop.y, z: 14, vz: 150, bounce: 0.45, graceUntil: null });
        raccoon.stolenItem = null;
      }
      raccoon.phase = 'ESCAPE';
      raccoon.scared = true;
      raccoon.hopZ = 8;
      game.score += 15;
      roomba.ledBlink = 0.45;
      roomba.spinBoost = 1.0;
      roomba.mode = 'PATROL';
      sfx.playRoombaAngry();
      vibrate([12, 16, 20]);
      spawnParticles(raccoon.x, raccoon.y - 6, '#fde047', 10, 130, 5.2, { kind: 'sparkle', upBias: 24, drag: 2.4 });
      addPopup(roomba.x, roomba.y - 26, 'ROOMBA GUARD +$15!', '#38bdf8', 1.1);
      updateHUD();
    }
  } else if (roomba.mode === 'FETCH_DIRTY' && ret) {
    tx = ret.x + TILE / 2;
    ty = ret.y + TILE + 26;
    if (Math.hypot(roomba.x - tx, roomba.y - ty) < 20) {
      if (ret.stackCount > 0) {
        ret.stackCount--;
        roomba.item = 'plate_dirty';
        roomba.mode = 'DELIVER_SINK';
        roomba.ledBlink = 0.3;
        sfx.playRoombaChirp();
        addPopup(roomba.x, roomba.y - 22, 'BUSSING!', '#38bdf8', 0.95);
      } else {
        roomba.mode = 'PATROL';
      }
    }
  } else if (roomba.mode === 'DELIVER_SINK' && sink) {
    tx = sink.x + TILE / 2;
    ty = sink.y + TILE + 26;
    if (Math.hypot(roomba.x - tx, roomba.y - ty) < 20) {
      sink.stackCount++;
      roomba.item = null;
      roomba.mode = 'PATROL';
      roomba.ledBlink = 0.3;
      sfx.playBubble();
      addPopup(sink.x + TILE / 2, sink.y + 8, 'TO SINK!', '#2ec4b6', 0.95);
    }
  } else if (roomba.mode === 'FERRY_CHEF') {
    const targetChef = game.chefs[roomba.ferryTargetIdx] || game.chefs[0];
    if (targetChef) {
      const cdist = Math.hypot(targetChef.x - roomba.x, targetChef.y - roomba.y) || 1;
      if (cdist > 54) {
        tx = targetChef.x;
        ty = targetChef.y;
      } else {
        waitingAtTarget = true;
      }
    }
  } else if (roomba.mode === 'CLEAN_MESS' && messTarget) {
    tx = messTarget.x;
    ty = messTarget.y;
  } else {
    // Dynamic lower open walkway lane from active level config
    const cfg = getRoombaCfg();
    tx = roomba.patrolDir > 0 ? cfg.maxCol * TILE : cfg.minCol * TILE;
    ty = rowToY(cfg.patrolRow);
    if (Math.abs(roomba.x - tx) < 20) roomba.patrolDir *= -1;
  }

  let steerX = tx - roomba.x;
  let steerY = ty - roomba.y;
  const dist = Math.hypot(steerX, steerY) || 1;
  if (!waitingAtTarget && dist > 5) {
    let dirX = steerX / dist;
    let dirY = steerY / dist;

    // Smooth predictive lookahead steering around walls & 2-tile center island
    const avoid = computeLookaheadAvoidance(dirX, dirY);
    dirX += avoid.x;
    dirY += avoid.y;

    // Station-courtesy soft avoidance around chefs actively working/stationary at stations
    for (const c of game.chefs) {
      if (!isChefWorkingAtStation(c)) continue;
      const cdx = roomba.x - c.x;
      const cdy = roomba.y - c.y;
      const cd = Math.hypot(cdx, cdy) || 0.001;
      const avoidR = ROOMBA_COL_R + c.radius + 26;
      if (cd < avoidR) {
        const w = (1 - cd / avoidR) * 1.65;
        const nx = cdx / cd, ny = cdy / cd;
        const sideSign = ((roomba.x - c.x) * (ty - roomba.y) - (roomba.y - c.y) * (tx - roomba.x)) >= 0 ? 1 : -1;
        dirX += (nx * 0.8 - ny * sideSign * 0.9) * w;
        dirY += (ny * 0.8 + nx * sideSign * 0.9) * w;
      }
    }

    const dLen = Math.hypot(dirX, dirY) || 1;
    const targetVx = (dirX / dLen) * spd;
    const targetVy = (dirY / dLen) * spd;
    const smoothRate = 1 - Math.exp(-9.5 * dt);
    roomba.vx += (targetVx - roomba.vx) * smoothRate;
    roomba.vy += (targetVy - roomba.vy) * smoothRate;
    roomba.angle = Math.atan2(roomba.vy, roomba.vx);
  } else {
    roomba.vx *= Math.exp(-10 * dt);
    roomba.vy *= Math.exp(-10 * dt);
  }

  // Smooth visual heading rotation toward velocity vector
  if (Math.hypot(roomba.vx, roomba.vy) > 10) {
    const targetVis = Math.atan2(roomba.vy, roomba.vx);
    if (!Number.isFinite(roomba.visualAngle)) roomba.visualAngle = targetVis;
    roomba.visualAngle = lerpAngle(roomba.visualAngle, targetVis, 1 - Math.exp(-9 * dt));
  }

  // Apply movement + damped bump/dash impulse
  roomba.x += (roomba.vx + roomba.impulseX) * dt;
  roomba.y += (roomba.vy + roomba.impulseY) * dt;
  const damp = Math.exp(-7.5 * dt);
  roomba.impulseX *= damp;
  roomba.impulseY *= damp;

  // 1) MTV positional separation & gentle aisle deflection against all stations and walls (2 passes)
  let hitStationNormal = null;
  for (let pass = 0; pass < 2; pass++) {
    for (const s of game.stations) {
      const hit = separateCircleFromRectMTV(roomba, ROOMBA_COL_R, s.x, s.y, TILE, TILE);
      if (hit) {
        hitStationNormal = hit;
        lastColNormX = hit.nx;
        lastColNormY = hit.ny;
        const vDot = roomba.vx * hit.nx + roomba.vy * hit.ny;
        if (vDot < 0) {
          roomba.vx -= hit.nx * vDot * 1.1;
          roomba.vy -= hit.ny * vDot * 1.1;
        }
        const iDot = roomba.impulseX * hit.nx + roomba.impulseY * hit.ny;
        if (iDot < 0) {
          roomba.impulseX -= hit.nx * iDot * 1.35;
          roomba.impulseY -= hit.ny * iDot * 1.35;
        }
        if (pass === 0 && roomba.mode === 'PATROL' && Math.abs(hit.nx) > 0.7) {
          roomba.patrolDir = hit.nx > 0 ? 1 : -1;
        }
      }
    }
    const minX = TILE + ROOMBA_COL_R + 2;
    const maxX = WORLD_W - TILE - ROOMBA_COL_R - 2;
    const minY = FLOOR_TOP_Y + ROOMBA_COL_R + 2;
    const maxY = FLOOR_BOT_Y - ROOMBA_COL_R - 2;
    if (roomba.x < minX) { roomba.x = minX; lastColNormX = 1; lastColNormY = 0; roomba.patrolDir = 1; }
    else if (roomba.x > maxX) { roomba.x = maxX; lastColNormX = -1; lastColNormY = 0; roomba.patrolDir = -1; }
    if (roomba.y < minY) { roomba.y = minY; lastColNormX = 0; lastColNormY = 1; }
    else if (roomba.y > maxY) { roomba.y = maxY; lastColNormX = 0; lastColNormY = -1; }
  }

  // 2) Clean chef separation + 1.2s per-chef BOOP!/TURBO! cooldown (never shoves station-busy chefs)
  for (const c of game.chefs) {
    const bdx = roomba.x - c.x;
    const bdy = roomba.y - c.y;
    const bdist = Math.hypot(bdx, bdy) || 0.001;
    const minD = ROOMBA_COL_R + c.radius;
    if (bdist < minD) {
      const nx = bdx / bdist;
      const ny = bdy / bdist;
      const overlap = minD - bdist;
      const stationBusy = isChefWorkingAtStation(c);
      roomba.x += nx * overlap * (stationBusy ? 1.0 : 0.9);
      roomba.y += ny * overlap * (stationBusy ? 1.0 : 0.9);
      if (!stationBusy) {
        c.x -= nx * overlap * 0.1;
        c.y -= ny * overlap * 0.1;
      }
      lastColNormX = nx;
      lastColNormY = ny;

      for (const s of game.stations) {
        separateCircleFromRectMTV(roomba, ROOMBA_COL_R, s.x, s.y, TILE, TILE);
      }

      const entityKey = 'chef_' + c.idx;
      if (c.dashTimer > 0) {
        roomba.impulseX = nx * 320;
        roomba.impulseY = ny * 320;
        if (canBumpEntity(entityKey, nowSec)) {
          grantTurboBuff(c, true);
          spawnParticles(roomba.x, roomba.y + 8, 'rgba(255,249,240,0.85)', 7, 105, 3.6);
        }
      } else {
        const sideSign = ((roomba.x - c.x) * (ty - roomba.y) - (roomba.y - c.y) * (tx - roomba.x)) >= 0 ? 1 : -1;
        roomba.impulseX += (-ny * sideSign * 78) + nx * 52;
        roomba.impulseY += (nx * sideSign * 78) + ny * 52;
        if (!stationBusy && canBumpEntity(entityKey, nowSec)) {
          grantTurboBuff(c, true);
        }
      }
    }
  }

  roomba.x = Math.max(TILE + ROOMBA_COL_R + 2, Math.min(WORLD_W - TILE - ROOMBA_COL_R - 2, roomba.x));
  roomba.y = Math.max(FLOOR_TOP_Y + ROOMBA_COL_R + 2, Math.min(FLOOR_BOT_Y - ROOMBA_COL_R - 2, roomba.y));

  // 3) Stuck watchdog: reroute to nearest clear aisle waypoint if displacement < 0.4 tiles over ~0.7s
  if (waitingAtTarget) {
    watchdogTimer = 0;
    watchdogX = roomba.x;
    watchdogY = roomba.y;
  } else {
    watchdogTimer += dt;
    if (watchdogTimer >= WATCHDOG_INTERVAL) {
      const moved = Math.hypot(roomba.x - watchdogX, roomba.y - watchdogY);
      if (moved < WATCHDOG_MIN_MOVE) {
        escapeTarget = pickEscapeWaypoint(roomba.x, roomba.y, lastColNormX, lastColNormY);
        escapeTimer = 1.1;
        if (hitStationNormal) roomba.patrolDir = hitStationNormal.nx >= 0 ? 1 : -1;
        else roomba.patrolDir *= -1;
      }
      watchdogTimer = 0;
      watchdogX = roomba.x;
      watchdogY = roomba.y;
    }
  }

  // 4) Vacuum floor spills / dust bunnies / rain puddles / soap-bubble puddles (+$5 CLEAN!)
  for (let i = game.spills.length - 1; i >= 0; i--) {
    const sp = game.spills[i];
    if (sp.kind === 'pawprint') continue;
    if (Math.hypot(roomba.x - sp.x, roomba.y - sp.y) < 32) {
      game.score += 5;
      roomba.ledBlink = 0.28;
      roomba.boopSquash = 0.14;
      sfx.playBubble();
      const isBubble = sp.kind === 'bubble';
      const isPuddle = sp.kind === 'puddle';
      const pColor = isBubble ? '#f9a8d4' : (isPuddle ? '#7dd3fc' : (sp.kind === 'dust' ? '#e2e8f0' : '#fcd34d'));
      spawnParticles(sp.x, sp.y, pColor, isBubble || isPuddle ? 12 : 8, 108, 3.6, { kind: 'sparkle', upBias: 18, drag: 2.5 });
      if (isBubble) spawnParticles(sp.x, sp.y, '#99f6e4', 6, 84, 3.2, { kind: 'dot', upBias: 24, drag: 2.2 });
      addPopup(sp.x, sp.y - 12, isBubble ? '+$5 CLEAN!' : (isPuddle ? '+$5 MOPPED!' : '+$5 CLEAN!'), isBubble ? '#99f6e4' : (isPuddle ? '#7dd3fc' : '#fde047'), 0.95);
      game.spills.splice(i, 1);
      updateHUD();
    }
  }

  // 5) Vacuum settled floor items ONLY after their ~1.0s manual-toss recovery grace period
  for (let i = game.floorItems.length - 1; i >= 0; i--) {
    const f = game.floorItems[i];
    if ((f.z || 0) > 0.5 || Math.abs(f.vz || 0) > 1) continue;
    if (!Number.isFinite(f.graceUntil) || nowSec < f.graceUntil) continue;
    if (Math.hypot(roomba.x - f.x, roomba.y - f.y) < 28) {
      game.score += 5;
      roomba.ledBlink = 0.28;
      roomba.boopSquash = 0.16;
      sfx.playRoombaChirp();
      spawnParticles(f.x, f.y - 4, '#fcd34d', 9, 98, 3.5, { kind: 'sparkle', upBias: 20, drag: 2.4 });
      addPopup(f.x, f.y - 14, '+$5 CLEAN!', '#fde047', 0.95);
      game.floorItems.splice(i, 1);
      updateHUD();
    }
  }
}

function drawSleepingDockProp() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  const dx = 10.45 * TILE;
  const dy = rowToY(1.48);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  ctx.save();
  ctx.translate(dx, dy);
  // Compact dark charging dock pad
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(-17, -11, 34, 22, 5); ctx.fill(); ctx.stroke();
  // Cute sleeping cat-eared Roomba silhouette (non-colliding cosmetic prop)
  ctx.fillStyle = 'rgba(10, 6, 18, 0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 12.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath(); ctx.ellipse(0, 0, 11.5, 8.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Little cat ears
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 5, -6); ctx.lineTo(s * 9, -11); ctx.lineTo(s * 10, -4); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  // Closed sleeping eyes
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-4, 1, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.moveTo(6.1, 1.5);
  ctx.arc(4, 1, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Slow blinking mint charging LED
  ctx.fillStyle = 'rgba(94, 234, 212, ' + (0.35 + pulse * 0.65).toFixed(2) + ')';
  ctx.beginPath(); ctx.arc(0, -4, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawRoomba() {
  if (!isRoombaActive()) {
    if (game.level && game.level.roombaDock) drawSleepingDockProp();
    return;
  }
  const ctx = dom.ctx;
  const t = game.totalTime;
  const myChef = game.chefs[game.activeChefIdx];
  const targeted = game.state === 'PLAYING' && isRoombaTargeted(myChef);
  const promptText = targeted ? getRoombaActionLabel(myChef) : null;
  const isTurbo = roomba.turboTimer > 0;
  const isBooped = (roomba.boopSquash || 0) > 0 || isTurbo;
  const isCleaning = roomba.mode === 'CLEAN_MESS' || roomba.mode === 'FETCH_DIRTY' || roomba.mode === 'CHASE_RACCOON' || !!roomba.item;
  const outline = '#1E1B18';

  const va = Number.isFinite(roomba.visualAngle) ? roomba.visualAngle : (roomba.angle || 0);
  const dirX = Math.cos(va);
  const dirY = Math.sin(va);
  const isBackView = dirY < -0.28;

  // Squash & stretch bounce when booped or cleaning
  const sq = roomba.boopSquash || 0;
  let sx = 1, sy = 1, liftY = 0;
  if (sq > 0) {
    const k = Math.min(1, sq / 0.36);
    const wave = Math.sin(k * Math.PI * 2.5);
    sx = 1 + wave * 0.18 * k;
    sy = 1 - wave * 0.15 * k;
    liftY = -Math.abs(Math.sin(k * Math.PI)) * 4.5;
  }

  ctx.save();
  ctx.translate(roomba.x, roomba.y);

  // Expanding boop ring wave
  if ((roomba.boopWave || 0) > 0) {
    const p = 1 - roomba.boopWave / 0.42;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 113, 133, ' + ((1 - p) * 0.85).toFixed(2) + ')';
    ctx.lineWidth = 3.2 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 6, 18 + p * 36, (18 + p * 36) * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Grounded soft ambient drop shadow anchored directly beneath
  ctx.fillStyle = 'rgba(12, 8, 22, 0.36)';
  ctx.beginPath(); ctx.ellipse(0, 10, 21.5 * sx, 11.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(12, 8, 22, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 8, 17 * sx, 9, 0, 0, Math.PI * 2); ctx.fill();

  // Glowing golden selection ring when active chef is in reach
  if (targeted && promptText) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 7, roomba.r + 7 + Math.sin(t * 8) * 1.4, (roomba.r + 7) * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle spinning Turbo / Fever aura
  if (isTurbo || game.feverTimer > 0) {
    ctx.save();
    ctx.translate(0, 5);
    ctx.scale(1, 0.62);
    ctx.rotate(t * (isTurbo ? 6.5 : 3.5));
    ctx.strokeStyle = isTurbo ? '#fb7185' : 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = isTurbo ? 3 : 2.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, roomba.r + 5, 0, Math.PI * 2); ctx.stroke();
    if (isTurbo) {
      ctx.strokeStyle = '#fde047';
      ctx.lineDashOffset = 7;
      ctx.beginPath(); ctx.arc(0, 0, roomba.r + 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(0, liftY);
  ctx.scale(sx, sy);

  // Two subtle 3-spoke corner sweeper brushes peeking from front-left & front-right underside
  for (const side of [-1, 1]) {
    const ba = va + side * 0.78;
    const bx = Math.cos(ba) * 18.2;
    const by = 5.5 + Math.sin(ba) * 10.2;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(roomba.spin * side);
    ctx.strokeStyle = isBooped ? '#fda4af' : '#fde68a';
    ctx.lineWidth = 1.75;
    ctx.lineCap = 'round';
    for (let b = 0; b < 3; b++) {
      const a = (b * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 7.8, Math.sin(a) * 5.2); ctx.stroke();
    }
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(0, 0, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 2.5D espresso lower bumper skirt
  ctx.fillStyle = '#3b242c';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 6, 19.5, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Warm cream & sage-gold retro dome body with heading-shifted specular highlight
  const specX = -4.5 + dirX * 3.0;
  const specY = -3.0 + dirY * 1.6;
  const domeGrad = ctx.createRadialGradient(specX, specY, 2, 0, 2, 20);
  domeGrad.addColorStop(0, '#fffdf7');
  domeGrad.addColorStop(0.65, '#f4e8d1');
  domeGrad.addColorStop(1, '#d7c2a3');
  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 2, 18.5, 11.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Directional coral-rose front bumper trim arc following visualAngle
  ctx.strokeStyle = isBooped ? '#f43f5e' : '#fb7185';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 3.2, 16.5, 9.2, 0, va - 0.9, va + 0.9);
  ctx.stroke();

  // Directional cat ears positioned naturally on the dome crest perpendicular to heading
  const perpX = -dirY;
  const perpY = dirX;
  const earBackShift = isBackView ? 0.5 : -2.6;
  for (const s of [-1, 1]) {
    const ex = perpX * s * 9.8 + dirX * earBackShift;
    const ey = -5.2 + perpY * s * 2.6 + dirY * -1.4;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(s * 0.22 + dirX * 0.14);
    ctx.fillStyle = '#f4e8d1';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4.8, 3);
    ctx.lineTo(0, -6.5);
    ctx.lineTo(4.8, 3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (!isBackView) {
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.moveTo(-2.3, 1.8);
      ctx.lineTo(0, -3.2);
      ctx.lineTo(2.3, 1.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Visor & LED eyes rotate smoothly across front, side, and back headings
  const faceX = dirX * 8.2;
  const faceY = 1.6 + dirY * 3.1;
  let eyeCol = '#5eead4'; // Calm cyan/mint patrol
  if (isBooped) eyeCol = '#fda4af';
  else if (roomba.ledBlink > 0) eyeCol = '#ffffff';
  else if (isCleaning) eyeCol = '#fde047';

  if (!isBackView) {
    const visAlpha = Math.max(0, Math.min(1, (dirY + 0.34) / 0.36));
    const visW = 20 * Math.max(0.55, 0.55 + Math.max(0, dirY) * 0.45);
    ctx.save();
    ctx.globalAlpha = visAlpha;
    ctx.fillStyle = '#251c2e';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(faceX - visW / 2, faceY - 3.6, visW, 7.2, 3.6); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = eyeCol;
    ctx.fillStyle = eyeCol;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    const eyeSpread = visW * 0.24;
    if (isBooped || roomba.ledBlink > 0) {
      // Happy ^ ^ eyes when booped or flashing
      for (const s of [-1, 1]) {
        const ex = faceX + s * eyeSpread;
        ctx.beginPath();
        ctx.arc(ex, faceY + 1.4, 2.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else {
      // Cheerful glowing bistro-bot dot eyes
      ctx.beginPath();
      ctx.arc(faceX - eyeSpread, faceY, 2.0, 0, Math.PI * 2);
      ctx.arc(faceX + eyeSpread, faceY, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(faceX - eyeSpread - 0.5, faceY - 0.7, 0.7, 0, Math.PI * 2);
      ctx.arc(faceX + eyeSpread - 0.5, faceY - 0.7, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle whiskers on front-facing arc
    if (dirY > -0.05) {
      ctx.strokeStyle = '#6b4c3b';
      ctx.lineWidth = 1.1;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(faceX + s * (visW * 0.52), faceY - 0.8); ctx.lineTo(faceX + s * (visW * 0.68), faceY - 1.5);
        ctx.moveTo(faceX + s * (visW * 0.52), faceY + 1.2); ctx.lineTo(faceX + s * (visW * 0.67), faceY + 1.8);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else {
    // Cute rear battery vent + mini charging tail nub when heading away
    const rx = -dirX * 4;
    ctx.fillStyle = '#d4b896';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(rx - 5.5, 4.2, 11, 3.6, 1.8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = eyeCol;
    ctx.beginPath(); ctx.arc(rx, 6, 1.1, 0, Math.PI * 2); ctx.fill();
  }

  // Warm miniature wooden/brass serving tray recess on top center
  ctx.fillStyle = '#8b5e34';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, -3.2, 9.2, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // State-colored top beacon bulb: Cyan/Mint (Patrol), Gold pulse (Cleaning/Target), Pink/Coral (Booped/Turbo)
  const beaconPulse = 0.82 + 0.18 * Math.sin(t * (isBooped ? 16 : (isCleaning ? 9 : 3.2)));
  const beaconCol = isBooped ? '#fb7185' : (isCleaning ? '#fbbf24' : '#5eead4');
  const beaconGlowCol = isBooped
    ? 'rgba(251, 113, 133, 0.72)'
    : (isCleaning ? 'rgba(251, 191, 36, 0.62)' : 'rgba(94, 234, 212, 0.45)');
  const bx = dirX * 2.5;
  const by = -10.5 + dirY * 1.1;

  ctx.save();
  const lampGlow = ctx.createRadialGradient(bx, by, 1, bx, by, (isBooped ? 15 : 10.5) * beaconPulse);
  lampGlow.addColorStop(0, beaconGlowCol);
  lampGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(bx, by, (isBooped ? 15 : 10.5) * beaconPulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(bx, -6.5); ctx.lineTo(bx, by + 1.3); ctx.stroke();
  ctx.fillStyle = beaconCol;
  ctx.beginPath(); ctx.arc(bx, by, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(bx - 0.8, by - 0.8, 0.9, 0, Math.PI * 2); ctx.fill();

  ctx.restore();

  if (roomba.item) {
    drawItemIcon(roomba.item, roomba.x, roomba.y - 10 + liftY, 20);
  }

  // Floating prompt badge when chef is in reach
  if (targeted && promptText) {
    ctx.save();
    ctx.font = '800 9.5px "Nunito", sans-serif';
    const tw = ctx.measureText(promptText).width + 12;
    const px = roomba.x - tw / 2;
    const py = roomba.y - roomba.r - 24;
    ctx.fillStyle = 'rgba(19, 17, 38, 0.92)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(px, py, tw, 16, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(promptText, roomba.x, py + 8.5);
    ctx.restore();
  }
}
