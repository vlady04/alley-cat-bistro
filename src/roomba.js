import { TILE, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, rowToY } from './levels.js';
import { sfx, vibrate } from './audio.js';
import { dom, game, roomba, raccoon, spawnParticles, addPopup, updateHUD } from './state.js';
import { drawItemIcon, resolveCircleRect } from './kitchen.js';

const ROOMBA_COL_R = 16.5;       // Slightly smaller physics collider (<0.5 tile) for smooth 1-tile lane clearance
const ENTITY_BUMP_COOLDOWN = 0.9; // Per-entity cooldown (~0.8-1.0s) preventing rapid BOOP/bump spam
const BOOP_ACT_COOLDOWN = 0.95;   // Cooldown before re-triggering manual BOOP!/TURBO!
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

const OPEN_AISLE_WAYPOINTS = [
  { x: 2.5 * TILE, y: rowToY(2.5) },
  { x: 6.0 * TILE, y: rowToY(2.5) },
  { x: 9.5 * TILE, y: rowToY(2.5) },
  { x: 2.5 * TILE, y: rowToY(4.5) },
  { x: 6.0 * TILE, y: rowToY(4.5) },
  { x: 9.5 * TILE, y: rowToY(4.5) }
];

function isPointClearOfStations(px, py, pad = ROOMBA_COL_R + 4) {
  if (px < TILE + pad || px > WORLD_W - TILE - pad || py < FLOOR_TOP_Y + pad || py > FLOOR_BOT_Y - pad) {
    return false;
  }
  for (const s of game.stations) {
    if (px > s.x - pad && px < s.x + TILE + pad && py > s.y - pad && py < s.y + TILE + pad) {
      return false;
    }
  }
  return true;
}

function pickEscapeWaypoint(fromX, fromY, normX, normY) {
  let best = null;
  let bestScore = -Infinity;
  for (const wp of OPEN_AISLE_WAYPOINTS) {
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
  return best || { x: 6.0 * TILE, y: rowToY(4.5) };
}

function separateCircleFromRectMTV(pos, r, rectX, rectY, rectW, rectH) {
  const cx = Math.max(rectX, Math.min(pos.x, rectX + rectW));
  const cy = Math.max(rectY, Math.min(pos.y, rectY + rectH));
  const dx = pos.x - cx;
  const dy = pos.y - cy;
  const dSq = dx * dx + dy * dy;

  if (dSq === 0) {
    // Center is inside rect — push cleanly out along the minimum penetration axis!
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

function canBumpEntity(key, nowSec) {
  const until = entityBumpCooldowns.get(key) || 0;
  if (nowSec < until) return false;
  entityBumpCooldowns.set(key, nowSec + ENTITY_BUMP_COOLDOWN);
  return true;
}

export function resetRoomba() {
  roomba.x = 6.0 * TILE;
  roomba.y = rowToY(4.5);
  roomba.vx = 0;
  roomba.vy = 0;
  roomba.impulseX = 0;
  roomba.impulseY = 0;
  roomba.item = null;
  roomba.mode = 'PATROL';
  roomba.patrolDir = 1;
  roomba.turboTimer = 0;
  roomba.ledBlink = 0;
  roomba.spinBoost = 0;
  roomba.bumpCooldown = 0;
  roomba.boopSquash = 0;
  entityBumpCooldowns.clear();
  boopActCooldown = 0;
  watchdogTimer = 0;
  watchdogX = roomba.x;
  watchdogY = roomba.y;
  escapeTimer = 0;
  escapeTarget = null;
  lastColNormX = 0;
  lastColNormY = 0;
}

export function isRoombaTargeted(chef) {
  if (!chef) return false;
  const dist = Math.hypot(chef.x - roomba.x, chef.y - roomba.y);
  return dist < 1.15 * TILE;
}

export function getRoombaComboResult(a, b) {
  if ((a === 'plate_clean' && b === 'salmon_grilled') || (b === 'plate_clean' && a === 'salmon_grilled')) return 'plate_salmon';
  if ((a === 'plate_clean' && b === 'tartare_ready') || (b === 'plate_clean' && a === 'tartare_ready')) return 'plate_tartare';
  if ((a === 'herb' && b === 'tuna_diced') || (b === 'herb' && a === 'tuna_diced')) return 'tartare_ready';
  return null;
}

export function getRoombaActionLabel(chef) {
  if (!chef) return 'BOOP';
  if (chef.held && roomba.item) {
    return getRoombaComboResult(chef.held, roomba.item) ? 'PLATE' : null;
  }
  if (!chef.held && roomba.item) return 'GRAB';
  if (chef.held && !roomba.item) return 'PLACE';
  return 'BOOP';
}

export function handleRoombaAct(chef) {
  if (!isRoombaTargeted(chef)) return false;

  // 3a. Combine / Plate right on the Roomba tray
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
  // 3b. Grab item off Roomba tray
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
  // 3c. Place item onto Roomba tray to ferry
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
  // 3d. Boop empty Roomba for 5-second Turbo Boost (with 0.95s cooldown to prevent spam)
  if (!chef.held && !roomba.item) {
    if (boopActCooldown > 0) return true;
    boopActCooldown = BOOP_ACT_COOLDOWN;
    roomba.turboTimer = 5.0;
    roomba.spinBoost = 1.0;
    roomba.ledBlink = 0.4;
    roomba.boopSquash = 0.34;
    sfx.playRoombaChirp();
    vibrate([10, 12, 16]);
    spawnParticles(roomba.x, roomba.y - 8, '#f472b6', 10, 115, 3.8);
    spawnParticles(roomba.x, roomba.y - 8, '#fde047', 10, 130, 4.0, { kind: 'sparkle', upBias: 20, drag: 2.5 });
    addPopup(roomba.x, roomba.y - 24, 'TURBO! ♥', '#fde047', 1.15);
    return true;
  }
  return false;
}

export function updateRoomba(dt) {
  if (roomba.turboTimer > 0) roomba.turboTimer = Math.max(0, roomba.turboTimer - dt);
  if (roomba.ledBlink > 0) roomba.ledBlink = Math.max(0, roomba.ledBlink - dt);
  if (roomba.bumpCooldown > 0) roomba.bumpCooldown = Math.max(0, roomba.bumpCooldown - dt);
  if (roomba.spinBoost > 0) roomba.spinBoost = Math.max(0, roomba.spinBoost - dt * 1.8);
  if (roomba.boopSquash > 0) roomba.boopSquash = Math.max(0, roomba.boopSquash - dt);
  if (boopActCooldown > 0) boopActCooldown = Math.max(0, boopActCooldown - dt);
  if (escapeTimer > 0) {
    escapeTimer = Math.max(0, escapeTimer - dt);
    if (escapeTimer === 0) escapeTarget = null;
  }

  const nowSec = game.totalTime;
  const isTurbo = roomba.turboTimer > 0;
  const isFever = game.feverTimer > 0;
  roomba.spin += dt * (isTurbo ? 18 : (isFever ? 13 : 9)) + roomba.spinBoost * dt * 14;

  if ((isTurbo || isFever) && Math.random() < (isTurbo ? 0.35 : 0.16) && game.particles.length < 140) {
    game.particles.push({
      x: roomba.x + (Math.random() - 0.5) * 18,
      y: roomba.y + (Math.random() - 0.5) * 12,
      vx: -roomba.vx * 0.25, vy: -14,
      color: isTurbo ? (Math.random() < 0.5 ? '#fde047' : '#38bdf8') : '#fbbf24',
      size: 2.8, life: 0.3, maxLife: 0.3, ambient: true
    });
  }

  const ret = game.stations.find(s => s.type === 'plate_return');
  const sink = game.stations.find(s => s.type === 'sink');
  const racDist = raccoon.active ? Math.hypot(raccoon.x - roomba.x, raccoon.y - roomba.y) : Infinity;
  const shouldGuard = raccoon.active && raccoon.phase !== 'ESCAPE' && (isTurbo || racDist < 3.6 * TILE);

  if (shouldGuard) {
    roomba.mode = 'CHASE_RACCOON';
  } else if (!roomba.item && ret && ret.stackCount > 0) {
    roomba.mode = 'FETCH_DIRTY';
  } else if (roomba.item === 'plate_dirty' && sink) {
    roomba.mode = 'DELIVER_SINK';
  } else if (roomba.item && roomba.mode !== 'DELIVER_SINK') {
    roomba.mode = 'FERRY_CHEF';
  } else if (roomba.mode !== 'PATROL' && (!ret || ret.stackCount === 0) && !roomba.item) {
    roomba.mode = 'PATROL';
  }

  let tx = roomba.x, ty = roomba.y;
  let waitingAtTarget = false;
  const baseSpd = roomba.mode === 'PATROL' ? 76 : (roomba.mode === 'CHASE_RACCOON' ? 168 : 114);
  const spd = baseSpd * (isTurbo ? 1.65 : 1.0) * (isFever ? 1.25 : 1.0);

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
        game.floorItems.push({ item: raccoon.stolenItem, x: drop.x, y: drop.y, z: 14, vz: 150, bounce: 0.45 });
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
  } else {
    // Lower open walkway lane well clear of the 2-tile center island
    tx = roomba.patrolDir > 0 ? 10.0 * TILE : 2.0 * TILE;
    ty = rowToY(4.5);
    if (Math.abs(roomba.x - tx) < 20) roomba.patrolDir *= -1;
  }

  const dx = tx - roomba.x, dy = ty - roomba.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (!waitingAtTarget && dist > 5) {
    roomba.vx = (dx / dist) * spd;
    roomba.vy = (dy / dist) * spd;
    roomba.angle = Math.atan2(dy, dx);
  } else {
    roomba.vx = 0;
    roomba.vy = 0;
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
        // Reflect/slide velocity cleanly along tangent so Roomba glides around island corners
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

  // 2) Clean chef separation + per-entity 0.9s cooldown (gentle glide past idle chefs)
  for (const c of game.chefs) {
    const bdx = roomba.x - c.x;
    const bdy = roomba.y - c.y;
    const bdist = Math.hypot(bdx, bdy) || 0.001;
    const minD = ROOMBA_COL_R + c.radius;
    if (bdist < minD) {
      const nx = bdx / bdist;
      const ny = bdy / bdist;
      const overlap = minD - bdist;
      // Push Roomba cleanly outside chef collider along separation normal
      roomba.x += nx * overlap * 0.85;
      roomba.y += ny * overlap * 0.85;
      c.x -= nx * overlap * 0.15;
      c.y -= ny * overlap * 0.15;
      lastColNormX = nx;
      lastColNormY = ny;

      // Re-clamp against nearby stations immediately so a chef bump never shoves Roomba into a counter
      for (const s of game.stations) {
        separateCircleFromRectMTV(roomba, ROOMBA_COL_R, s.x, s.y, TILE, TILE);
      }

      const entityKey = 'chef_' + c.idx;
      if (c.dashTimer > 0) {
        roomba.impulseX = nx * 320;
        roomba.impulseY = ny * 320;
        roomba.spinBoost = 1.0;
        roomba.ledBlink = 0.4;
        roomba.boopSquash = 0.28;
        if (canBumpEntity(entityKey, nowSec)) {
          sfx.playRoombaBump();
          vibrate(14);
          spawnParticles(roomba.x, roomba.y + 8, 'rgba(255,249,240,0.85)', 8, 110, 3.6);
          spawnParticles(roomba.x, roomba.y - 4, '#fde047', 6, 120, 3.4, { kind: 'sparkle', upBias: 16, drag: 2.6 });
          addPopup(roomba.x, roomba.y - 22, 'WHEEE!', '#38bdf8', 1.0);
        }
      } else {
        // Gentle tangent aisle steer around idle chefs instead of pinning head-on
        const sideSign = ((roomba.x - c.x) * (ty - roomba.y) - (roomba.y - c.y) * (tx - roomba.x)) >= 0 ? 1 : -1;
        roomba.impulseX += (-ny * sideSign * 70) + nx * 45;
        roomba.impulseY += (nx * sideSign * 70) + ny * 45;
        if (canBumpEntity(entityKey, nowSec)) {
          roomba.ledBlink = 0.2;
          sfx.playRoombaBump();
        }
      }
    }
  }

  // Final quick clamp inside walkable deck after chef separation
  roomba.x = Math.max(TILE + ROOMBA_COL_R + 2, Math.min(WORLD_W - TILE - ROOMBA_COL_R - 2, roomba.x));
  roomba.y = Math.max(FLOOR_TOP_Y + ROOMBA_COL_R + 2, Math.min(FLOOR_BOT_Y - ROOMBA_COL_R - 2, roomba.y));

  // 3) Stuck watchdog: if net displacement stays < 0.4 tiles over ~0.7s while trying to move, reroute to open aisle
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

  // Sweep floor crumbs (+$5)
  for (let i = game.spills.length - 1; i >= 0; i--) {
    if (Math.hypot(roomba.x - game.spills[i].x, roomba.y - game.spills[i].y) < 30) {
      game.score += 5;
      sfx.playRoombaChirp();
      spawnParticles(game.spills[i].x, game.spills[i].y, '#fcd34d', 8, 90, 3);
      addPopup(game.spills[i].x, game.spills[i].y - 12, 'SWEPT +$5', '#fcd34d', 0.95);
      game.spills.splice(i, 1);
      updateHUD();
    }
  }
}

export function drawRoomba() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  const myChef = game.chefs[game.activeChefIdx];
  const targeted = game.state === 'PLAYING' && isRoombaTargeted(myChef);
  const promptText = targeted ? getRoombaActionLabel(myChef) : null;
  const isTurbo = roomba.turboTimer > 0;
  const isHappy = isTurbo || (roomba.boopSquash || 0) > 0 || roomba.ledBlink > 0;
  const outline = '#1E1B18';

  // Squash & stretch pop when booped or dash-bumped
  const sq = roomba.boopSquash || 0;
  let sx = 1, sy = 1, liftY = 0;
  if (sq > 0) {
    const k = sq / 0.34;
    const wave = Math.sin(k * Math.PI * 2.5);
    sx = 1 + wave * 0.16 * k;
    sy = 1 - wave * 0.14 * k;
    liftY = -Math.abs(Math.sin(k * Math.PI)) * 4;
  }

  ctx.save();
  ctx.translate(roomba.x, roomba.y);

  // Grounded soft ambient drop shadow (stays anchored on deck)
  ctx.fillStyle = 'rgba(12, 8, 22, 0.36)';
  ctx.beginPath(); ctx.ellipse(0, 10, 21.5 * sx, 11.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(12, 8, 22, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 8, 17 * sx, 9, 0, 0, Math.PI * 2); ctx.fill();

  // Glowing golden selection ring when active chef is in reach
  if (targeted && promptText) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.8;
    ctx.shadowColor = '#fcd34d';
    ctx.shadowBlur = 11;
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
    ctx.rotate(t * (isTurbo ? 6 : 3.5));
    ctx.strokeStyle = isTurbo ? '#38bdf8' : 'rgba(251, 191, 36, 0.72)';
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

  // Subtle brass spinning 3-prong side sweeper brushes
  for (const side of [-1, 1]) {
    const bx = Math.cos(roomba.angle + side * 0.85) * 17;
    const by = 6 + Math.sin(roomba.angle + side * 0.85) * 9.5;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(roomba.spin * side);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    for (let b = 0; b < 3; b++) {
      const a = (b * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 5.2); ctx.stroke();
    }
    ctx.restore();
  }

  // 2.5D espresso lower bumper skirt
  ctx.fillStyle = '#3b242c';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 6, 19.5, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Warm cream & sage-gold retro dome body (distinct from dark floor and orange/teal chef rings!)
  const domeGrad = ctx.createRadialGradient(-5, -3, 2, 0, 2, 20);
  domeGrad.addColorStop(0, '#fffdf7');
  domeGrad.addColorStop(0.65, '#f4e8d1');
  domeGrad.addColorStop(1, '#d7c2a3');
  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 2, 18.5, 11.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Cute coral-rose decorative trim band around dome
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.ellipse(0, 3.2, 16.5, 9.2, 0, 0.18, Math.PI - 0.18); ctx.stroke();

  // Adorable upright cat ears on top rim (oriented subtly with travel direction)
  const faceX = Math.cos(roomba.angle) * 2.2;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(faceX * 0.45 + s * 10.5, -5.5);
    ctx.rotate(s * 0.22);
    ctx.fillStyle = '#f4e8d1';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4.8, 3);
    ctx.lineTo(0, -6.5);
    ctx.lineTo(4.8, 3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Blush-pink inner ear
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.moveTo(-2.3, 1.8);
    ctx.lineTo(0, -3.2);
    ctx.lineTo(2.3, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Dark espresso face visor band on the front edge
  ctx.fillStyle = '#251c2e';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(faceX - 10.5, -0.8, 21, 7.6, 3.8); ctx.fill(); ctx.stroke();

  // Expressive glowing LED eyes inside the visor
  let eyeCol = '#7dd3fc';
  if (roomba.ledBlink > 0) eyeCol = '#ffffff';
  else if (isTurbo) eyeCol = '#fde047';
  else if (roomba.item || roomba.mode !== 'PATROL') eyeCol = '#fbbf24';

  ctx.save();
  ctx.strokeStyle = eyeCol;
  ctx.fillStyle = eyeCol;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  if (isHappy) {
    // Happy ^ ^ eyes when booped, turbo, or flashing
    for (const s of [-1, 1]) {
      const ex = faceX + s * 4.8;
      ctx.beginPath();
      ctx.arc(ex, 4.0, 2.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else {
    // Cute round glowing bistro-bot eyes
    ctx.beginPath();
    ctx.arc(faceX - 4.8, 3.0, 2.1, 0, Math.PI * 2);
    ctx.arc(faceX + 4.8, 3.0, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(faceX - 5.4, 2.3, 0.75, 0, Math.PI * 2);
    ctx.arc(faceX + 4.2, 2.3, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Tiny whisker dashes flanking visor
  ctx.strokeStyle = '#6b4c3b';
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(faceX + s * 11.5, 2.0); ctx.lineTo(faceX + s * 14.5, 1.3);
    ctx.moveTo(faceX + s * 11.5, 4.2); ctx.lineTo(faceX + s * 14.2, 4.7);
    ctx.stroke();
  }

  // Warm miniature wooden/brass serving tray recess on top center
  ctx.fillStyle = '#8b5e34';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, -3.2, 9.2, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Glowing mini rooftop lantern bulb on the front-top lip (casts soft warm glow)
  const lampCol = isTurbo ? '#fde047' : (roomba.item ? '#fb923c' : '#fef3c7');
  ctx.save();
  const lampGlow = ctx.createRadialGradient(faceX, -10.5, 1, faceX, -10.5, isTurbo ? 14 : 9.5);
  lampGlow.addColorStop(0, isTurbo ? 'rgba(253, 224, 71, 0.75)' : 'rgba(255, 232, 163, 0.5)');
  lampGlow.addColorStop(1, 'rgba(255, 232, 163, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(faceX, -10.5, isTurbo ? 14 : 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(faceX, -6.5); ctx.lineTo(faceX, -9.2); ctx.stroke();
  ctx.fillStyle = lampCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(faceX, -10.5, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.restore();

  if (roomba.item) {
    drawItemIcon(roomba.item, roomba.x, roomba.y - 10 + liftY, 20);
  }

  // Floating prompt badge when chef is in reach
  if (targeted && promptText) {
    ctx.save();
    ctx.font = '800 9.5px "Nunito", sans-serif';
    const tw = ctx.measureText(promptText).width + 12;
    const bx = roomba.x - tw / 2;
    const by = roomba.y - roomba.r - 24;
    ctx.fillStyle = 'rgba(19, 17, 38, 0.92)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 16, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(promptText, roomba.x, by + 8.5);
    ctx.restore();
  }
}
