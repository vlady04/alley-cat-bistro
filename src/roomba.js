import { TILE, WORLD_W, WORLD_H } from './levels.js';
import { sfx, vibrate } from './audio.js';
import { dom, game, roomba, raccoon, spawnParticles, addPopup, updateHUD } from './state.js';
import { drawItemIcon, resolveCircleRect } from './kitchen.js';

export function resetRoomba() {
  roomba.x = 7.0 * TILE;
  roomba.y = 4.6 * TILE;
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
  // 3d. Boop empty Roomba for 5-second Turbo Boost!
  if (!chef.held && !roomba.item) {
    roomba.turboTimer = 5.0;
    roomba.spinBoost = 1.0;
    roomba.ledBlink = 0.4;
    sfx.playRoombaChirp();
    vibrate([10, 12, 16]);
    spawnParticles(roomba.x, roomba.y - 8, '#f472b6', 10, 110, 3.8);
    spawnParticles(roomba.x, roomba.y - 8, '#fde047', 8, 120, 3.2);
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
  const baseSpd = roomba.mode === 'PATROL' ? 76 : (roomba.mode === 'CHASE_RACCOON' ? 168 : 114);
  const spd = baseSpd * (isTurbo ? 1.65 : 1.0) * (isFever ? 1.25 : 1.0);

  if (roomba.mode === 'CHASE_RACCOON' && raccoon.active) {
    tx = raccoon.x;
    ty = raccoon.y;
    if (racDist < roomba.r + 24) {
      // Bump raccoon off the rooftop!
      if (raccoon.stolenItem) {
        const drop = { x: raccoon.x, y: raccoon.y, radius: 14 };
        for (let pass = 0; pass < 2; pass++) {
          for (const st of game.stations) resolveCircleRect(drop, st);
          drop.x = Math.max(TILE + 18, Math.min(WORLD_W - TILE - 18, drop.x));
          drop.y = Math.max(2 * TILE + 18, Math.min(WORLD_H - TILE - 18, drop.y));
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
    if (Math.hypot(roomba.x - tx, roomba.y - ty) < 18) {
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
    if (Math.hypot(roomba.x - tx, roomba.y - ty) < 18) {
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
      const cdx = targetChef.x - roomba.x;
      const cdy = targetChef.y - roomba.y;
      const cdist = Math.hypot(cdx, cdy) || 1;
      if (cdist > 52) {
        tx = targetChef.x;
        ty = targetChef.y;
      }
    }
  } else {
    tx = roomba.patrolDir > 0 ? 11.2 * TILE : 2.8 * TILE;
    ty = 4.6 * TILE;
    if (Math.abs(roomba.x - tx) < 18) roomba.patrolDir *= -1;
  }

  const dx = tx - roomba.x, dy = ty - roomba.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist > 5) {
    roomba.vx = (dx / dist) * spd;
    roomba.vy = (dy / dist) * spd;
    roomba.angle = Math.atan2(dy, dx);
  } else {
    roomba.vx = 0;
    roomba.vy = 0;
  }

  // Apply movement + soft bump/dash impulse decay
  roomba.x += (roomba.vx + roomba.impulseX) * dt;
  roomba.y += (roomba.vy + roomba.impulseY) * dt;
  const damp = Math.exp(-7.5 * dt);
  roomba.impulseX *= damp;
  roomba.impulseY *= damp;

  // Soft physical collision & playful dash nudge with both chefs
  for (const c of game.chefs) {
    const bdx = roomba.x - c.x;
    const bdy = roomba.y - c.y;
    const bdist = Math.hypot(bdx, bdy) || 0.001;
    const minD = roomba.r + c.radius;
    if (bdist < minD) {
      const nx = bdx / bdist;
      const ny = bdy / bdist;
      const overlap = minD - bdist;
      // Push Roomba mostly aside so chefs never snag
      roomba.x += nx * overlap * 0.78;
      roomba.y += ny * overlap * 0.78;
      c.x -= nx * overlap * 0.22;
      c.y -= ny * overlap * 0.22;

      if (c.dashTimer > 0) {
        roomba.impulseX = nx * 360;
        roomba.impulseY = ny * 360;
        roomba.spinBoost = 1.0;
        roomba.ledBlink = 0.4;
        if (roomba.bumpCooldown <= 0) {
          roomba.bumpCooldown = 0.45;
          sfx.playRoombaBump();
          vibrate(14);
          spawnParticles(roomba.x, roomba.y + 8, 'rgba(255,249,240,0.85)', 8, 110, 3.6);
          addPopup(roomba.x, roomba.y - 22, 'WHEEE!', '#38bdf8', 1.0);
        }
      } else {
        roomba.impulseX += nx * 95;
        roomba.impulseY += ny * 95;
        roomba.ledBlink = 0.25;
        if (roomba.bumpCooldown <= 0) {
          roomba.bumpCooldown = 0.55;
          sfx.playRoombaBump();
        }
      }
    }
  }

  // Keep Roomba cleanly inside walkable deck & out of stations
  for (const s of game.stations) {
    const rx = s.x, ry = s.y, rw = TILE, rh = TILE;
    const cx = Math.max(rx, Math.min(roomba.x, rx + rw));
    const cy = Math.max(ry, Math.min(roomba.y, ry + rh));
    const sdx = roomba.x - cx, sdy = roomba.y - cy;
    const sdSq = sdx * sdx + sdy * sdy;
    if (sdSq > 0.0001 && sdSq < roomba.r * roomba.r) {
      const sd = Math.sqrt(sdSq);
      const push = roomba.r - sd;
      roomba.x += (sdx / sd) * push;
      roomba.y += (sdy / sd) * push;
    }
  }
  roomba.x = Math.max(TILE + roomba.r + 2, Math.min(WORLD_W - TILE - roomba.r - 2, roomba.x));
  roomba.y = Math.max(2 * TILE + roomba.r + 2, Math.min(WORLD_H - TILE - roomba.r - 2, roomba.y));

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
  const myChef = game.chefs[game.activeChefIdx];
  const targeted = game.state === 'PLAYING' && isRoombaTargeted(myChef);
  const promptText = targeted ? getRoombaActionLabel(myChef) : null;
  const isTurbo = roomba.turboTimer > 0;

  ctx.save();
  ctx.translate(roomba.x, roomba.y);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 6, 22, 16, 0, 0, Math.PI * 2); ctx.fill();

  // Glowing golden selection ring when active chef is in reach
  if (targeted && promptText) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#fcd34d';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, roomba.r + 7 + Math.sin(game.totalTime * 8) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Spinning cyan-gold Turbo LED ring (or golden Rush Hour Fever aura)
  if (isTurbo || game.feverTimer > 0) {
    ctx.save();
    ctx.rotate(game.totalTime * (isTurbo ? 6 : 3.5));
    ctx.strokeStyle = isTurbo ? '#38bdf8' : 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = isTurbo ? 3 : 2.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, roomba.r + 3, 0, Math.PI * 2); ctx.stroke();
    if (isTurbo) {
      ctx.strokeStyle = '#fde047';
      ctx.lineDashOffset = 7;
      ctx.beginPath(); ctx.arc(0, 0, roomba.r + 3, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Spinning 3-prong side brushes
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(Math.cos(roomba.angle + side * 0.8) * 18, Math.sin(roomba.angle + side * 0.8) * 18);
    ctx.rotate(roomba.spin * side);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
    for (let b = 0; b < 3; b++) {
      const a = (b * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); ctx.stroke();
    }
    ctx.restore();
  }

  // Matte charcoal chassis & curved front bumper
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, roomba.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, roomba.r - 1.5, roomba.angle - 0.85, roomba.angle + 0.85);
  ctx.stroke();

  // Silver faceplate & wooden/brass serving tray ring
  ctx.fillStyle = '#475569';
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8b5e34';
  ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();

  // Status LED (cyan = patrol, amber = bussing/carrying, gold = turbo, white flash on bump)
  let ledCol = '#38bdf8';
  if (roomba.ledBlink > 0) ledCol = '#ffffff';
  else if (isTurbo) ledCol = '#fde047';
  else if (roomba.item || roomba.mode !== 'PATROL') ledCol = '#f59e0b';

  ctx.fillStyle = ledCol;
  ctx.beginPath();
  ctx.arc(Math.cos(roomba.angle) * 14, Math.sin(roomba.angle) * 14, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (roomba.item) {
    drawItemIcon(roomba.item, roomba.x, roomba.y - 6, 20);
  }

  // Floating prompt badge when chef is in reach
  if (targeted && promptText) {
    ctx.save();
    ctx.font = '800 10px sans-serif';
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
