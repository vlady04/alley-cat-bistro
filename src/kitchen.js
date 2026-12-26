import { TILE, WORLD_W, WORLD_H, ITEM_META } from './levels.js';
import { dom, game, stars, clouds, patrons } from './state.js';

// =========================================================================
// KITCHEN LAYOUT & STATION HELPERS
// =========================================================================
export function makeStation(id, type, col, row, extra) {
  const ex = extra || {};
  return {
    id, type, col, row,
    x: col * TILE,
    y: row * TILE,
    item: ex.item || null,
    progress: 0,
    burnProgress: 0,
    stackCount: ex.stackCount || 0
  };
}

export function buildBistro() {
  game.stations = [];
  // Top Row (row 1)
  game.stations.push(makeStation('c_t1', 'counter', 1, 1));
  game.stations.push(makeStation('c_t2', 'counter', 2, 1));
  game.stations.push(makeStation('c_t3', 'counter', 3, 1));
  game.stations.push(makeStation('win_1', 'window', 4, 1));
  game.stations.push(makeStation('win_2', 'window', 5, 1));
  game.stations.push(makeStation('ret_1', 'plate_return', 6, 1, { stackCount: 0 }));
  game.stations.push(makeStation('plt_1', 'plate_stack', 7, 1, { stackCount: 4 }));
  game.stations.push(makeStation('sink_1', 'sink', 8, 1, { stackCount: 0 }));
  game.stations.push(makeStation('trash_1', 'trash', 9, 1));
  game.stations.push(makeStation('c_t10', 'counter', 10, 1));
  game.stations.push(makeStation('c_t11', 'counter', 11, 1));
  game.stations.push(makeStation('bin_milk', 'milk_bin', 12, 1));

  // Left Wall (col 0)
  game.stations.push(makeStation('bin_salmon', 'salmon_bin', 0, 2));
  game.stations.push(makeStation('bin_tuna', 'tuna_bin', 0, 3));
  game.stations.push(makeStation('bin_herb', 'herb_bin', 0, 4));
  game.stations.push(makeStation('c_l5', 'counter', 0, 5));

  // Right Wall (col 13)
  game.stations.push(makeStation('grill_1', 'grill', 13, 2));
  game.stations.push(makeStation('grill_2', 'grill', 13, 3));
  game.stations.push(makeStation('steam_1', 'steam', 13, 4));
  game.stations.push(makeStation('c_r5', 'counter', 13, 5));

  // Bottom Wall (row 6)
  for (let c = 1; c <= 12; c++) {
    if (c === 4) game.stations.push(makeStation('chop_1', 'chop', c, 6));
    else if (c === 9) game.stations.push(makeStation('chop_2', 'chop', c, 6));
    else game.stations.push(makeStation('c_b' + c, 'counter', c, 6));
  }

  // Center Prep Island (row 3)
  game.stations.push(makeStation('isl_1', 'counter', 5, 3));
  game.stations.push(makeStation('isl_2', 'counter', 6, 3));
  game.stations.push(makeStation('isl_3', 'counter', 7, 3));
  game.stations.push(makeStation('isl_4', 'counter', 8, 3));
}

export function findTargetStation(chef) {
  const reachX = chef.x + chef.facingX * 42;
  const reachY = chef.y + chef.facingY * 42;
  let best = null, bestD = 58;
  for (const s of game.stations) {
    const d = Math.hypot(reachX - (s.x + TILE / 2), reachY - (s.y + TILE / 2));
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function resolveCircleRect(c, r) {
  const rx = r.x, ry = r.y, rw = TILE, rh = TILE;
  const closestX = Math.max(rx, Math.min(c.x, rx + rw));
  const closestY = Math.max(ry, Math.min(c.y, ry + rh));
  const dx = c.x - closestX;
  const dy = c.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq <= 0.0001) {
    const penL = Math.abs(c.x - rx);
    const penR = Math.abs((rx + rw) - c.x);
    const penT = Math.abs(c.y - ry);
    const penB = Math.abs((ry + rh) - c.y);
    const minP = Math.min(penL, penR, penT, penB);
    if (minP === penL) c.x = rx - c.radius;
    else if (minP === penR) c.x = rx + rw + c.radius;
    else if (minP === penT) c.y = ry - c.radius;
    else c.y = ry + rh + c.radius;
  } else if (distSq < c.radius * c.radius) {
    const d = Math.sqrt(distSq);
    const push = c.radius - d;
    c.x += (dx / d) * push;
    c.y += (dy / d) * push;
  }
}

// =========================================================================
// PAINTERLY TWILIGHT RENDERING
// =========================================================================
export function drawTwilightSkyAndPatrons() {
  const ctx = dom.ctx;
  const sky = ctx.createLinearGradient(0, 0, 0, TILE);
  sky.addColorStop(0, '#131126');
  sky.addColorStop(0.55, '#3b2454');
  sky.addColorStop(1, '#c96f53');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, TILE);

  for (const st of stars) {
    const a = 0.4 + 0.55 * Math.sin(game.totalTime * 2.4 + st.ph);
    ctx.fillStyle = 'rgba(255, 250, 220, ' + a + ')';
    ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 210, 185, 0.16)';
  for (const cl of clouds) {
    ctx.beginPath(); ctx.ellipse(cl.x, cl.y, cl.w / 2, 10, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = '#1b1633';
  const bldgs = [
    [20, 26, 48], [80, 18, 56], [148, 30, 44], [210, 22, 52],
    [660, 20, 54], [730, 28, 46], [790, 16, 58], [865, 26, 48]
  ];
  for (const [bx, by, bw] of bldgs) {
    ctx.fillRect(bx, by, bw, TILE - by);
    ctx.fillStyle = '#fde68a';
    for (let wy = by + 6; wy < TILE - 10; wy += 10) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
        if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 5, 6);
      }
    }
    ctx.fillStyle = '#1b1633';
  }
  ctx.fillRect(102, 10, 16, 10);

  for (const px of [120, 260, 680, 820]) {
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath(); ctx.arc(px, TILE - 6, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#52b788';
    ctx.beginPath(); ctx.arc(px + 8, TILE - 8, 9, Math.PI, 0); ctx.fill();
  }

  for (const p of patrons) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.variant === 'tuxedo' ? '#1f2029' : '#fff7e6';
    ctx.beginPath(); ctx.arc(0, 6, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-11, -3); ctx.lineTo(-13, -14); ctx.lineTo(-4, -7);
    ctx.moveTo(11, -3); ctx.lineTo(13, -14); ctx.lineTo(4, -7);
    ctx.fill();
    if (p.variant === 'calico') {
      ctx.fillStyle = '#f4a261';
      ctx.beginPath(); ctx.arc(6, 2, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath(); ctx.arc(-4.5, 4, 2, 0, Math.PI * 2); ctx.arc(4.5, 4, 2, 0, Math.PI * 2); ctx.fill();
    if (p.heartTimer > 0) {
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💛', 0, -16 - (1.4 - p.heartTimer) * 14);
    }
    ctx.restore();
  }
}

export function drawWoodDeck() {
  const ctx = dom.ctx;
  ctx.fillStyle = '#6c4229';
  ctx.fillRect(0, TILE, WORLD_W, WORLD_H - TILE);

  ctx.strokeStyle = 'rgba(36, 20, 12, 0.32)';
  ctx.lineWidth = 1.5;
  for (let y = TILE; y < WORLD_H; y += 22) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke();
  }

  ctx.save();
  ctx.fillStyle = 'rgba(139, 76, 46, 0.45)';
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1.5 * TILE, 2.1 * TILE, 11 * TILE, 3.8 * TILE, 12);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawItemIcon(itemKey, cx, cy, sz) {
  const ctx = dom.ctx;
  const meta = ITEM_META[itemKey];
  if (!meta) return;
  ctx.save();
  if (meta.plated) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy + 2, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.font = (sz || 24) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(meta.icon, cx, cy + 2);
  ctx.restore();
}

export function drawStations() {
  const ctx = dom.ctx;
  const myChef = game.chefs[game.activeChefIdx];
  const targetS = (game.state === 'PLAYING' && myChef) ? findTargetStation(myChef) : null;

  for (const s of game.stations) {
    const x = s.x, y = s.y;
    ctx.save();

    let base = '#7f5539', top = '#b08968', stroke = '#4a2e1b';
    if (s.type === 'window') { base = '#b45309'; top = '#fcd34d'; stroke = '#fef08a'; }
    else if (s.type === 'grill') { base = '#7f1d1d'; top = '#3f3f46'; stroke = '#ef4444'; }
    else if (s.type === 'steam') { base = '#b45309'; top = '#f59e0b'; stroke = '#78350f'; }
    else if (s.type === 'sink') { base = '#0369a1'; top = '#38bdf8'; stroke = '#bae6fd'; }
    else if (s.type === 'chop') { base = '#7f5539'; top = '#e6ccb2'; stroke = '#5c3a21'; }
    else if (s.type === 'trash') { base = '#1e293b'; top = '#475569'; stroke = '#94a3b8'; }

    ctx.fillStyle = base;
    ctx.strokeStyle = (s === targetS) ? '#fde047' : stroke;
    ctx.lineWidth = (s === targetS) ? 3.5 : 1.8;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = top;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, TILE - 10, TILE - 18, 6); ctx.fill();

    const cx = x + TILE / 2, cy = y + TILE / 2;

    if (s.type === 'grill') {
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.5;
      for (let gx = x + 14; gx < x + TILE - 10; gx += 10) {
        ctx.beginPath(); ctx.moveTo(gx, y + 10); ctx.lineTo(gx, y + TILE - 18); ctx.stroke();
      }
      if (s.item) {
        ctx.fillStyle = 'rgba(251, 146, 60, ' + (0.35 + 0.25 * Math.sin(game.totalTime * 12)) + ')';
        ctx.fillRect(x + 8, y + 8, TILE - 16, TILE - 22);
      }
    } else if (s.type === 'sink') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx - 8, cy - 6 + Math.sin(game.totalTime * 5) * 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 9, cy - 10 + Math.cos(game.totalTime * 6) * 2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (s.type === 'window') {
      const bIdx = s.id === 'win_1' ? 0 : 1;
      const bounceY = Math.sin(game.bellBounce[bIdx] * Math.PI) * 6;
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(cx, cy - 8 - bounceY, 8, Math.PI, 0); ctx.fill();
    }

    ctx.font = 'bold 9.5px sans-serif';
    ctx.fillStyle = '#fff9f0';
    ctx.textAlign = 'center';
    if (s.type === 'window') { ctx.fillStyle = '#451a03'; ctx.fillText('SERVE', cx, y + TILE - 6); }
    else if (s.type === 'salmon_bin') { ctx.fillText('SALMON', cx, y + TILE - 6); drawItemIcon('salmon_raw', cx, cy - 6, 20); }
    else if (s.type === 'tuna_bin') { ctx.fillText('TUNA', cx, y + TILE - 6); drawItemIcon('tuna_raw', cx, cy - 6, 20); }
    else if (s.type === 'herb_bin') { ctx.fillText('HERBS', cx, y + TILE - 6); drawItemIcon('herb', cx, cy - 6, 20); }
    else if (s.type === 'milk_bin') { ctx.fillText('SAUCER', cx, y + TILE - 6); drawItemIcon('milk_cup', cx, cy - 6, 20); }
    else if (s.type === 'grill') { ctx.fillText('GRILL', cx, y + TILE - 6); }
    else if (s.type === 'steam') { ctx.fillText('STEAM', cx, y + TILE - 6); }
    else if (s.type === 'chop') { ctx.fillText('CHOP', cx, y + TILE - 6); }
    else if (s.type === 'trash') { ctx.fillText('TRASH', cx, y + TILE - 6); ctx.font = '18px sans-serif'; ctx.fillText('🗑️', cx, cy - 6); }
    else if (s.type === 'sink') {
      ctx.fillText('SINK (' + s.stackCount + ')', cx, y + TILE - 6);
      if (s.stackCount > 0) drawItemIcon('plate_dirty', cx, cy - 6, 19);
    } else if (s.type === 'plate_stack') {
      ctx.fillText('PLATES (' + s.stackCount + ')', cx, y + TILE - 6);
      if (s.stackCount > 0) drawItemIcon('plate_clean', cx, cy - 6, 19);
    } else if (s.type === 'plate_return') {
      ctx.fillText('DIRTY (' + s.stackCount + ')', cx, y + TILE - 6);
      if (s.stackCount > 0) drawItemIcon('plate_dirty', cx, cy - 6, 19);
    }

    if (s.item) drawItemIcon(s.item, cx, cy - 5, 22);

    if (s.progress > 0 && s.progress < 1) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy - 5, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#10b981'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy - 5, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.progress); ctx.stroke();
    }

    if (s.type === 'grill' && s.burnProgress > 0.35 && Math.floor(game.totalTime * 10) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('🔥 BURN!', cx, y - 6);
    }

    ctx.restore();
  }
}

export function drawStringLights() {
  const ctx = dom.ctx;
  ctx.save();
  const sway = Math.sin(game.totalTime * 1.4) * 5;
  ctx.strokeStyle = 'rgba(30, 20, 40, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(WORLD_W / 2, 34 + sway, WORLD_W, 10);
  ctx.stroke();

  ctx.globalCompositeOperation = 'lighter';
  for (let i = 1; i <= 9; i++) {
    const t = i / 10;
    const bx = WORLD_W * t;
    const by = (1 - t) * (1 - t) * 8 + 2 * (1 - t) * t * (34 + sway) + t * t * 10;
    const g = ctx.createRadialGradient(bx, by, 1, bx, by, 16);
    g.addColorStop(0, 'rgba(255, 240, 180, 0.85)');
    g.addColorStop(1, 'rgba(252, 211, 77, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
