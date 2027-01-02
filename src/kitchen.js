import { TILE, COLS, ROWS, SKY_H, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, WORLD_H, rowToY, ITEM_META, THEMES, LEVELS, SHIFT_DURATION } from './levels.js';
import { dom, game, stars, clouds, patrons, weather, raccoon } from './state.js';
import {
  drawExtraFloorPattern, drawExtraSky, drawExtraWings,
  drawExtraOverhead, drawGimmickDeckOverlays, drawNappingCat, drawSubwayBrakeWarning
} from './themes.js';
import {
  invalidateWorldRendererCache, drawZoneFloorMats, drawNumericBadge,
  drawSleepingRoombaDock, getStaticAutoTiledCanvas
} from './renderer/world.js';
import { drawBadgeIcon } from './icons.js';

export function getActiveTheme() {
  const tid = (game.level && game.level.themeId) || 'rooftop';
  return THEMES[tid] || THEMES.rooftop;
}

export function getShiftElapsed() {
  return Math.max(0, SHIFT_DURATION - (Number.isFinite(game.shiftTimer) ? game.shiftTimer : SHIFT_DURATION));
}

export function getCartOffsetX(level, elapsed = getShiftElapsed()) {
  const g = level && level.gimmick;
  if (!g || g.type !== 'sliding_cart') return 0;
  const period = g.period || 11.5;
  const u = 0.5 - 0.5 * Math.cos((elapsed * Math.PI * 2) / period);
  return (g.minCol + (g.maxCol - g.minCol) * u) * TILE;
}

export function getBargeOffsetY(side, level, elapsed = getShiftElapsed()) {
  const g = level && level.gimmick;
  if (!g || g.type !== 'barges') return 0;
  const amp = g.amplitude || 22;
  const period = g.period || 10.5;
  const phase = side === 'right' ? Math.PI : 0;
  return Math.sin((elapsed * Math.PI * 2) / period + phase) * amp;
}

export function getTruckGapState(level, elapsed = getShiftElapsed()) {
  const g = level && level.gimmick;
  if (!g || g.type !== 'truck_gap') return { gap: 0, warn: false };
  const cycle = g.cycle || 17.5;
  const openDur = g.openDur || 7.5;
  const warnTime = g.warnTime || 1.6;
  const ph = elapsed % cycle;
  const closedDur = cycle - openDur;
  const warn = ph >= closedDur - warnTime && ph < closedDur;
  if (ph < closedDur) return { gap: 0, warn };
  const op = (ph - closedDur) / openDur;
  const smooth = Math.sin(Math.min(1, Math.max(0, op)) * Math.PI);
  return { gap: Math.round(smooth * 54), warn: false };
}

export function getLazyAngle(level, elapsed = getShiftElapsed()) {
  const g = level && level.gimmick;
  if (!g || g.type !== 'lazy_susan') return 0;
  return (elapsed * Math.PI * 2) / (g.period || 14.0);
}

// =========================================================================
// KITCHEN LAYOUT & STATION HELPERS
// =========================================================================
export function makeStation(id, type, col, row, extra) {
  const ex = extra || {};
  return {
    id, type, col, row,
    baseX: col * TILE,
    baseY: rowToY(row),
    x: col * TILE,
    y: rowToY(row),
    w: ex.w || TILE,
    isCart: Boolean(ex.isCart),
    cartSlot: ex.cartSlot || 0,
    isLazySlot: Boolean(ex.isLazySlot),
    lazySlot: ex.lazySlot || 0,
    bargeSide: ex.bargeSide || null,
    truckSide: ex.truckSide || null,
    item: ex.item || null,
    progress: 0,
    burnProgress: 0,
    stackCount: ex.stackCount || 0
  };
}

export function buildBistro(levelOverride = null) {
  const lv = levelOverride || game.level || LEVELS[0];
  const list = (lv && Array.isArray(lv.stations)) ? lv.stations : LEVELS[0].stations;
  game.stations = list.map(st =>
    makeStation(st.id, st.type, st.col, st.row, {
      stackCount: st.stackCount,
      bargeSide: st.bargeSide,
      truckSide: st.truckSide
    })
  );
  // Add deterministic sliding prep-cart / freight-lift slots
  const g = lv && lv.gimmick;
  if (g && g.type === 'sliding_cart') {
    const startX = getCartOffsetX(lv, 0);
    const widthTiles = g.widthTiles || 2;
    for (let i = 0; i < widthTiles; i++) {
      const cs = makeStation('cart_' + (i + 1), 'counter', g.minCol + i, g.row, { isCart: true, cartSlot: i });
      cs.x = startX + i * TILE;
      cs.prevX = cs.x;
      game.stations.push(cs);
    }
  } else if (g && g.type === 'lazy_susan') {
    const count = g.slots || 4;
    for (let i = 0; i < count; i++) {
      const ang = (i * Math.PI * 2) / count;
      const sx = g.cx * TILE + Math.cos(ang) * (g.radius * 0.62) - TILE * 0.5;
      const sy = rowToY(g.cy) + Math.sin(ang) * (g.radius * 0.62) - TILE * 0.5;
      const ls = makeStation('lazy_' + (i + 1), 'counter', g.cx, g.cy, { isLazySlot: true, lazySlot: i });
      ls.x = sx;
      ls.y = sy;
      game.stations.push(ls);
    }
  }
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
  const rx = r.x, ry = r.y, rw = r.w || TILE, rh = TILE;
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
// FULL-BLEED 2.5D ROOFTOP TERRACE WINGS (BEHIND/BESIDE KITCHEN WALLS)
// =========================================================================
export function drawTerraceWings(visLeft, visRight, visBot) {
  const ctx = dom.ctx;
  const theme = getActiveTheme();
  const tid = theme.id;
  const x0 = Math.floor(Math.min(0, visLeft)) - 4;
  const x1 = Math.ceil(Math.max(WORLD_W, visRight)) + 4;
  const yBot = Math.ceil(Math.max(WORLD_H, visBot)) + 4;
  const t = game.totalTime;

  if (drawExtraWings(ctx, tid, x0, x1, yBot, t)) return;

  if (tid === 'rainy_alley') {
    // Moody wet blue-slate alley courtyard wings
    const grad = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.55, '#172030');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, SKY_H, x1 - x0, yBot - SKY_H);

    // Subtle stone courtyard grid seams
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    for (let py = SKY_H; py < yBot; py += 28) {
      ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x1, py); ctx.stroke();
    }
    for (let px = Math.floor(x0 / 38) * 38; px < x1; px += 38) {
      if (px > 0 && px < WORLD_W) continue;
      ctx.beginPath(); ctx.moveTo(px, SKY_H); ctx.lineTo(px, yBot); ctx.stroke();
    }

    // Dark wooden courtyard eave trim aligned with top wall
    ctx.fillStyle = '#2e2220';
    ctx.fillRect(x0, SKY_H - 2, x1 - x0, 8);
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x0, SKY_H + 6); ctx.lineTo(x1, SKY_H + 6); ctx.stroke();

    // Warm paper izakaya lanterns glowing outside the kitchen edge
    const drawIzakaya = (lx, ly, ph) => {
      const pulse = 0.88 + 0.12 * Math.sin(t * 2.0 + ph);
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58 * pulse);
      glow.addColorStop(0, 'rgba(249, 115, 22, 0.28)');
      glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly, 58 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(lx, ly, 8.5, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.ellipse(lx, ly, 4.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E1B18';
      ctx.fillRect(lx - 5.5, ly - 13, 11, 2.8);
      ctx.fillRect(lx - 5.5, ly + 10.5, 11, 2.8);
    };
    if (visLeft < -24) {
      drawIzakaya(-34, SKY_H + 56, 0.4);
      drawIzakaya(-34, SKY_H + 178, 2.1);
    }
    if (visRight > WORLD_W + 24) {
      drawIzakaya(WORLD_W + 34, SKY_H + 56, 1.3);
      drawIzakaya(WORLD_W + 34, SKY_H + 178, 3.0);
    }
    // Subtle angled rain streaks OUTSIDE the kitchen walls only (crisp interior visibility)
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side < 0 ? -14 - ((i * 23) % 75) : WORLD_W + 14 + ((i * 23) % 75);
      const ry = SKY_H + ((t * 240 + i * 47) % Math.max(120, yBot - SKY_H));
      ctx.beginPath(); ctx.moveTo(baseX, ry); ctx.lineTo(baseX - 4, ry + 13); ctx.stroke();
    }
  } else if (tid === 'harbor') {
    // Shimmering blue-teal harbor water along both side wings
    const waterGrad = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    waterGrad.addColorStop(0, '#0e7490');
    waterGrad.addColorStop(0.45, '#115e70');
    waterGrad.addColorStop(1, '#0b3948');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(x0, SKY_H, x1 - x0, yBot - SKY_H);

    // Gentle sunlit water ripple streaks
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.18)';
    ctx.lineWidth = 1.4;
    for (let ry = SKY_H + 18; ry < yBot; ry += 32) {
      const drift = Math.sin(t * 1.4 + ry * 0.08) * 10;
      if (visLeft < -8) {
        ctx.beginPath(); ctx.moveTo(x0 + 8 + drift, ry); ctx.lineTo(-10 + drift * 0.5, ry); ctx.stroke();
      }
      if (visRight > WORLD_W + 8) {
        ctx.beginPath(); ctx.moveTo(WORLD_W + 10 - drift * 0.5, ry + 8); ctx.lineTo(x1 - 8 - drift, ry + 8); ctx.stroke();
      }
    }

    // Timber pier edge curb & rope bollards right alongside kitchen deck
    ctx.fillStyle = '#5c422f';
    ctx.fillRect(-10, SKY_H, 10, WORLD_H - SKY_H);
    ctx.fillRect(WORLD_W, SKY_H, 10, WORLD_H - SKY_H);
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-10, SKY_H, 10, WORLD_H - SKY_H);
    ctx.strokeRect(WORLD_W, SKY_H, 10, WORLD_H - SKY_H);

    const drawBollard = (bx, by) => {
      ctx.fillStyle = 'rgba(8, 28, 38, 0.45)';
      ctx.beginPath(); ctx.ellipse(bx, by + 11, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(bx - 8, by - 6, 16, 18, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d6b48c';
      ctx.fillRect(bx - 9, by + 2, 18, 3.5);
      ctx.strokeRect(bx - 9, by + 2, 18, 3.5);
      ctx.fillStyle = '#a16207';
      ctx.beginPath(); ctx.ellipse(bx, by - 6, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    if (visLeft < -24) {
      drawBollard(-28, SKY_H + 54);
      drawBollard(-28, SKY_H + 178);
      drawBollard(-28, WORLD_H - 58);
    }
    if (visRight > WORLD_W + 24) {
      drawBollard(WORLD_W + 28, SKY_H + 54);
      drawBollard(WORLD_W + 28, SKY_H + 178);
      drawBollard(WORLD_W + 28, WORLD_H - 58);
    }
  } else if (tid === 'neon_express') {
    // Sleek dark midnight bento-train / neon alley wings
    const grad = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    grad.addColorStop(0, '#140f24');
    grad.addColorStop(0.5, '#0f0c1d');
    grad.addColorStop(1, '#090712');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, SKY_H, x1 - x0, yBot - SKY_H);

    // Subtle slow-moving horizontal city speed streaks outside the train car
    const streaks = [
      [SKY_H + 34, '#22d3ee', 48, 120],
      [SKY_H + 92, '#ec4899', 64, 170],
      [SKY_H + 168, '#fbbf24', 52, 145],
      [SKY_H + 248, '#22d3ee', 58, 160],
      [SKY_H + 306, '#a855f7', 46, 130]
    ];
    for (let i = 0; i < streaks.length; i++) {
      const [sy, col, len, spd] = streaks[i];
      const phase = (t * spd + i * 97) % 160;
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      if (visLeft < -10) {
        const lx = -16 - phase;
        ctx.beginPath(); ctx.moveTo(lx, sy); ctx.lineTo(lx - len, sy); ctx.stroke();
      }
      if (visRight > WORLD_W + 10) {
        const rx = WORLD_W + 16 + phase;
        ctx.beginPath(); ctx.moveTo(rx, sy); ctx.lineTo(rx + len, sy); ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle vertical neon signage bars flanking the express car
    const drawSign = (sx, sy, col) => {
      const pulse = 0.8 + 0.2 * Math.sin(t * 2.2 + sy * 0.04);
      const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44 * pulse);
      glow.addColorStop(0, col);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(sx, sy, 44 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#1e1b2e';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(sx - 8, sy - 26, 16, 52, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col;
      ctx.fillRect(sx - 2, sy - 16, 4, 12);
      ctx.fillRect(sx - 2, sy + 2, 4, 14);
      ctx.restore();
    };
    if (visLeft < -24) {
      drawSign(-34, SKY_H + 86, '#ec4899');
      drawSign(-34, SKY_H + 236, '#22d3ee');
    }
    if (visRight > WORLD_W + 24) {
      drawSign(WORLD_W + 34, SKY_H + 86, '#22d3ee');
      drawSign(WORLD_W + 34, SKY_H + 236, '#fbbf24');
    }
  } else {
    // Default Shift 1: Twilight Rooftop patio wood wings with lantern posts & potted plants
    const wingGrad = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    wingGrad.addColorStop(0, '#36221b');
    wingGrad.addColorStop(0.45, '#2b1b18');
    wingGrad.addColorStop(1, '#1c1216');
    ctx.fillStyle = wingGrad;
    ctx.fillRect(x0, SKY_H, x1 - x0, yBot - SKY_H);

    ctx.strokeStyle = 'rgba(14, 7, 10, 0.42)';
    ctx.lineWidth = 1.2;
    for (let py = SKY_H; py < yBot; py += 24) {
      ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x1, py); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 210, 170, 0.04)';
      ctx.beginPath(); ctx.moveTo(x0, py + 1.5); ctx.lineTo(x1, py + 1.5); ctx.stroke();
      ctx.strokeStyle = 'rgba(14, 7, 10, 0.42)';
    }

    ctx.fillStyle = '#472d20';
    ctx.fillRect(x0, SKY_H - 2, x1 - x0, 8);
    ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
    ctx.fillRect(x0, SKY_H - 2, x1 - x0, 1.5);
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x0, SKY_H + 6); ctx.lineTo(x1, SKY_H + 6); ctx.stroke();

    const drawSidePlant = (px, py, sc) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(8, 5, 14, 0.35)';
      ctx.beginPath(); ctx.ellipse(2, 13, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d6a4f';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(-6, -2, 8.5, 0, Math.PI * 2); ctx.arc(6, -1, 8, 0, Math.PI * 2); ctx.arc(0, -8, 9, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#52b788';
      ctx.beginPath(); ctx.arc(-3, -6, 4.5, 0, Math.PI * 2); ctx.arc(4, -3, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9c4a2d';
      ctx.beginPath(); ctx.roundRect(-10, 2, 20, 11, 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    };

    const drawSideLantern = (lx, ly, ph) => {
      const pulse = 0.88 + 0.12 * Math.sin(t * 2.1 + ph);
      ctx.save();
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58 * pulse);
      glow.addColorStop(0, 'rgba(255, 208, 128, 0.2)');
      glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly, 58 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1d28';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(lx - 4, ly + 8, 8, 22, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.roundRect(lx - 7, ly - 8, 14, 16, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3b242c';
      ctx.beginPath(); ctx.roundRect(lx - 9, ly - 10, 18, 4, 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    };

    if (visLeft < -24) {
      drawSideLantern(-38, SKY_H + 54, 0.3);
      drawSidePlant(-36, SKY_H + 162, 0.95);
      drawSidePlant(-42, WORLD_H - 64, 0.85);
      if (visLeft < -92) drawSidePlant(-96, SKY_H + 110, 1.0);
    }
    if (visRight > WORLD_W + 24) {
      drawSideLantern(WORLD_W + 38, SKY_H + 54, 2.2);
      drawSidePlant(WORLD_W + 36, SKY_H + 162, 0.95);
      drawSidePlant(WORLD_W + 42, WORLD_H - 64, 0.85);
      if (visRight > WORLD_W + 92) drawSidePlant(WORLD_W + 96, SKY_H + 110, 1.0);
    }
  }

  // Subtle grounded cast shadow right around the outer perimeter of the kitchen box
  const shOuter = ctx.createLinearGradient(0, WORLD_H, 0, WORLD_H + 14);
  shOuter.addColorStop(0, 'rgba(6, 3, 10, 0.52)');
  shOuter.addColorStop(1, 'rgba(6, 3, 10, 0)');
  ctx.fillStyle = shOuter;
  ctx.fillRect(-4, WORLD_H, WORLD_W + 8, 14);
}

// =========================================================================
// FULL-BLEED PAINTERLY 2.5D TWILIGHT SKY & PATRONS
// =========================================================================
export function drawTwilightSkyAndPatrons(visLeft = 0, visRight = WORLD_W, visTop = 0) {
  const ctx = dom.ctx;
  const tid = getActiveTheme().id;
  const t = game.totalTime;
  const x0 = Math.floor(Math.min(0, visLeft)) - 4;
  const x1 = Math.ceil(Math.max(WORLD_W, visRight)) + 4;
  const yTop = Math.floor(Math.min(0, visTop)) - 4;
  const fullW = x1 - x0;

  if (drawExtraSky(ctx, tid, x0, x1, yTop, t)) {
    // Shared cat patrons drawn below
  } else if (tid === 'rainy_alley') {
    const sky = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sky.addColorStop(0, '#090d1a');
    sky.addColorStop(0.55, '#17253a');
    sky.addColorStop(1, '#2a3c54');
    ctx.fillStyle = sky;
    ctx.fillRect(x0, yTop, fullW, SKY_H - yTop);

    const mist = ctx.createRadialGradient(WORLD_W * 0.5, SKY_H, 10, WORLD_W * 0.5, SKY_H, Math.max(WORLD_W * 0.55, fullW * 0.5));
    mist.addColorStop(0, 'rgba(249, 115, 22, 0.24)');
    mist.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(x0, yTop, fullW, SKY_H - yTop);

    const roofs = [
      [12, 16, 86], [116, 20, 74], [210, 14, 98], [332, 19, 88],
      [442, 15, 104], [568, 21, 78], [666, 16, 94], [776, 19, 62]
    ];
    for (const off of [-WORLD_W, 0, WORLD_W]) {
      for (const [rx, ry, rw] of roofs) {
        const bx = rx + off;
        if (bx + rw < x0 || bx > x1) continue;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(bx, ry, rw, SKY_H - ry);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx - 3, ry - 3, rw + 6, 4.5);
        ctx.fillStyle = 'rgba(253, 186, 116, 0.6)';
        for (let wx = bx + 10; wx < bx + rw - 14; wx += 22) {
          ctx.fillRect(wx, ry + 8, 12, Math.min(12, SKY_H - ry - 10));
        }
      }
    }
    ctx.fillStyle = '#2e2220';
    ctx.fillRect(x0, SKY_H - 6, fullW, 6);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.26)';
    ctx.fillRect(x0, SKY_H - 6, fullW, 1.5);
  } else if (tid === 'harbor') {
    const sky = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sky.addColorStop(0, '#1e3a5f');
    sky.addColorStop(0.42, '#476a8a');
    sky.addColorStop(0.75, '#e8966b');
    sky.addColorStop(1, '#fbd18e');
    ctx.fillStyle = sky;
    ctx.fillRect(x0, yTop, fullW, SKY_H - yTop);

    const sunX = WORLD_W * 0.44;
    const sunHalo = ctx.createRadialGradient(sunX, SKY_H - 8, 4, sunX, SKY_H - 8, 56);
    sunHalo.addColorStop(0, 'rgba(254, 243, 199, 0.85)');
    sunHalo.addColorStop(0.45, 'rgba(251, 146, 60, 0.42)');
    sunHalo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(sunX - 60, yTop, 120, SKY_H - yTop);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(sunX, SKY_H - 12, 9.5, 0, Math.PI * 2); ctx.fill();

    for (const cl of clouds) {
      const hw = cl.w / 2;
      for (const shift of [-WORLD_W, 0, WORLD_W]) {
        const cx = cl.x + shift;
        if (cx + hw < x0 || cx - hw > x1) continue;
        ctx.fillStyle = 'rgba(255, 237, 213, 0.34)';
        ctx.beginPath(); ctx.ellipse(cx, cl.y - 2, hw, cl.h * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = '#0e7490';
    ctx.fillRect(x0, SKY_H - 13, fullW, 13);
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
    ctx.lineWidth = 1.2;
    for (let wx = x0; wx < x1; wx += 44) {
      const d = Math.sin(t * 2 + wx * 0.05) * 4;
      ctx.beginPath(); ctx.moveTo(wx + d, SKY_H - 8); ctx.lineTo(wx + 20 + d, SKY_H - 8); ctx.stroke();
    }

    // Striped lighthouse with gentle sweeping beam
    const lhX = WORLD_W * 0.85;
    const beamA = 0.14 + 0.08 * Math.sin(t * 1.8);
    ctx.fillStyle = 'rgba(254, 249, 195, ' + beamA.toFixed(2) + ')';
    ctx.beginPath(); ctx.moveTo(lhX, 11); ctx.lineTo(lhX - 74, 2); ctx.lineTo(lhX - 74, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(lhX - 5, 11, 10, SKY_H - 22);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(lhX - 5.5, 18, 11, 5);
    ctx.fillRect(lhX - 6, 7, 12, 4);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(lhX, 11.5, 2.8, 0, Math.PI * 2); ctx.fill();

    // Rocking fishing boat silhouette
    const bx = WORLD_W * 0.18 + Math.sin(t * 0.4) * 14;
    const by = SKY_H - 12 + Math.sin(t * 2.2) * 1.2;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(t * 2.2) * 0.04);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.lineTo(13, 6); ctx.lineTo(-14, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5, -8, 12, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-2, -13, 2, 13);
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(4, -4, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (tid === 'neon_express') {
    const sky = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sky.addColorStop(0, '#070512');
    sky.addColorStop(0.55, '#190d2e');
    sky.addColorStop(1, '#33144a');
    ctx.fillStyle = sky;
    ctx.fillRect(x0, yTop, fullW, SKY_H - yTop);

    const cityBlocks = [
      [8, 14, 42, '#ec4899'], [60, 20, 36, '#22d3ee'], [108, 10, 48, '#a855f7'],
      [168, 18, 38, '#fbbf24'], [222, 13, 52, '#22d3ee'], [288, 22, 34, '#ec4899'],
      [338, 12, 46, '#a855f7'], [400, 17, 44, '#fbbf24'], [458, 11, 50, '#ec4899'],
      [524, 19, 40, '#22d3ee'], [580, 14, 46, '#fbbf24'], [640, 21, 38, '#ec4899'],
      [694, 12, 48, '#22d3ee'], [756, 18, 42, '#a855f7']
    ];
    const scroll = (t * 26) % WORLD_W;
    for (const tileOff of [-WORLD_W, 0, WORLD_W]) {
      for (const [bx0, by, bw, col] of cityBlocks) {
        const bx = bx0 + tileOff - scroll;
        if (bx + bw < x0 || bx > x1) continue;
        ctx.fillStyle = '#140f26';
        ctx.fillRect(bx, by, bw, SKY_H - by);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(bx + 4, by + 2, bw - 8, 2.2);
        ctx.globalAlpha = 0.45;
        for (let wy = by + 9; wy < SKY_H - 6; wy += 8) {
          ctx.fillRect(bx + 6, wy, 5, 3);
          ctx.fillRect(bx + bw - 11, wy, 5, 3);
        }
        ctx.globalAlpha = 1.0;
      }
    }
    ctx.fillStyle = '#262837';
    ctx.fillRect(x0, SKY_H - 4, fullW, 4);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.fillRect(x0, SKY_H - 4, fullW, 1.3);
  } else {
  // Deep sunset-to-twilight sky gradient extending edge-to-edge & above frame
  const sky = ctx.createLinearGradient(0, yTop, 0, SKY_H);
  sky.addColorStop(0, '#0b0a1b');
  sky.addColorStop(0.35, '#191331');
  sky.addColorStop(0.65, '#3b2454');
  sky.addColorStop(0.86, '#9a4c4b');
  sky.addColorStop(1, '#e08e5a');
  ctx.fillStyle = sky;
  ctx.fillRect(x0, yTop, fullW, SKY_H - yTop);

  // Warm sunset horizon halo spanning full width
  const horizonGlow = ctx.createRadialGradient(WORLD_W * 0.5, SKY_H + 6, 20, WORLD_W * 0.5, SKY_H + 6, Math.max(WORLD_W * 0.55, fullW * 0.45));
  horizonGlow.addColorStop(0, 'rgba(255, 198, 128, 0.34)');
  horizonGlow.addColorStop(1, 'rgba(255, 198, 128, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(x0, yTop, fullW, SKY_H - yTop);

  // Soft harvest moon placed in clear open sky above skyline
  const moonX = WORLD_W * 0.46;
  const moonY = 12;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, 26);
  moonHalo.addColorStop(0, 'rgba(254, 243, 199, 0.42)');
  moonHalo.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath(); ctx.arc(moonX, moonY, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(moonX, moonY, 7.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24183d';
  ctx.beginPath(); ctx.arc(moonX + 2.8, moonY - 1.2, 6.5, 0, Math.PI * 2); ctx.fill();

  // Parallax twinkling stars tiling cleanly across full viewport width
  for (const st of stars) {
    const rawX = ((st.x + t * (1.2 + st.depth * 2.2)) % WORLD_W);
    for (const shift of [-WORLD_W, 0, WORLD_W]) {
      const sx = rawX + shift;
      if (sx < x0 - 6 || sx > x1 + 6) continue;
      const twinkle = 0.45 + 0.55 * Math.sin(t * (1.8 + st.depth * 1.6) + st.ph);
      ctx.fillStyle = 'rgba(255, 250, 224, ' + (twinkle * (0.45 + st.depth * 0.5)) + ')';
      ctx.beginPath(); ctx.arc(sx, st.y, st.r, 0, Math.PI * 2); ctx.fill();
      if (st.bright && twinkle > 0.72) {
        const len = st.r * 2.4;
        ctx.strokeStyle = 'rgba(255, 250, 224, ' + ((twinkle - 0.5) * 0.9) + ')';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(sx - len, st.y); ctx.lineTo(sx + len, st.y);
        ctx.moveTo(sx, st.y - len); ctx.lineTo(sx, st.y + len);
        ctx.stroke();
      }
    }
  }

  // Far parallax clouds wrapped across full viewport width
  for (const cl of clouds) {
    if (cl.layer !== 0) continue;
    const hw = cl.w / 2;
    for (const shift of [-WORLD_W, 0, WORLD_W]) {
      const cx = cl.x + shift;
      if (cx + hw < x0 || cx - hw > x1) continue;
      ctx.fillStyle = 'rgba(255, 200, 175, 0.14)';
      ctx.beginPath(); ctx.ellipse(cx, cl.y, hw, cl.h, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx - hw * 0.38, cl.y + 2, hw * 0.52, cl.h * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + hw * 0.34, cl.y + 1.5, hw * 0.56, cl.h * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Repeating distant skyline silhouette across full viewport width
  const farPattern = [
    [16, 20, 38], [66, 15, 44], [126, 23, 36], [190, 22, 44],
    [256, 18, 40], [326, 24, 46], [420, 20, 42], [490, 16, 40],
    [560, 21, 44], [630, 17, 46], [700, 22, 40], [760, 18, 46]
  ];
  ctx.fillStyle = '#2d1f49';
  for (const tileOff of [-WORLD_W, 0, WORLD_W]) {
    for (const [bx, by, bw] of farPattern) {
      const x = bx + tileOff;
      if (x + bw < x0 || x > x1) continue;
      ctx.fillRect(x, by, bw, SKY_H - by);
    }
  }

  // Near parallax cloud wisps wrapped edge-to-edge
  for (const cl of clouds) {
    if (cl.layer !== 1) continue;
    const hw = cl.w / 2;
    for (const shift of [-WORLD_W, 0, WORLD_W]) {
      const cx = cl.x + shift;
      if (cx + hw < x0 || cx - hw > x1) continue;
      ctx.fillStyle = 'rgba(255, 224, 196, 0.2)';
      ctx.beginPath(); ctx.ellipse(cx, cl.y, hw, cl.h, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(252, 176, 134, 0.18)';
      ctx.beginPath(); ctx.ellipse(cx + hw * 0.15, cl.y + cl.h * 0.35, hw * 0.7, cl.h * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Repeating foreground indigo city buildings & warm softly glowing windows
  const nearPattern = [
    [10, 17, 42], [62, 11, 46], [122, 18, 40], [286, 15, 42],
    [426, 12, 48], [500, 18, 40], [568, 10, 48], [642, 16, 44],
    [704, 12, 46], [764, 18, 44]
  ];
  for (const tileOff of [-WORLD_W, 0, WORLD_W]) {
    for (const [bx, by, bw] of nearPattern) {
      const x = bx + tileOff;
      if (x + bw < x0 || x > x1) continue;
      ctx.fillStyle = '#1b1633';
      ctx.fillRect(x, by, bw, SKY_H - by);
      ctx.fillStyle = 'rgba(252, 211, 77, 0.12)';
      ctx.fillRect(x, by, bw, 1.4);
      for (let wy = by + 5; wy < SKY_H - 6; wy += 9) {
        for (let wx = x + 5; wx < x + bw - 6; wx += 10) {
          if ((Math.abs(Math.round(bx)) + wx + wy) % 3 !== 0) {
            const glow = 0.72 + 0.22 * Math.sin(t * 1.1 + wx * 0.4 + wy * 0.7);
            ctx.fillStyle = 'rgba(253, 230, 138, ' + glow.toFixed(2) + ')';
            ctx.fillRect(wx, wy, 4.5, 5);
          }
        }
      }
    }
  }
  // Rooftop antenna / water tower silhouettes
  ctx.fillStyle = '#1b1633';
  ctx.fillRect(78, 5, 13, 6);
  ctx.strokeStyle = '#1b1633';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(590, 10); ctx.lineTo(590, 3); ctx.stroke();

  // Rooftop planter foliage along full parapet
  for (const px of [-68, 52, 340, 540, 748, WORLD_W + 68]) {
    if (px < x0 - 20 || px > x1 + 20) continue;
    ctx.fillStyle = 'rgba(12, 10, 24, 0.35)';
    ctx.beginPath(); ctx.ellipse(px + 2, SKY_H - 3, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath(); ctx.arc(px, SKY_H - 5, 10.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#52b788';
    ctx.beginPath(); ctx.arc(px + 6.5, SKY_H - 6.5, 7, Math.PI, 0); ctx.fill();
  }
  } // end rooftop theme sky

  // Cute varied-breed cat patrons dynamically peeking behind the active SERVE pass tiles
  const winStations = game.stations.filter(s => s.type === 'window');
  for (let pi = 0; pi < patrons.length; pi++) {
    const p = patrons[pi];
    if (winStations[pi]) {
      p.x = winStations[pi].x + TILE / 2;
      p.y = SKY_H - 12;
    }
    const v = p.variant || 'tabby';
    const phase = p.bobPhase !== undefined ? p.bobPhase : pi * 1.7;
    const bob = Math.sin(t * 2.9 + phase) * 1.6;
    const earTwitch = Math.sin(t * 3.4 + phase * 2.1) > 0.94 ? 0.14 : 0;

    // Breed palette
    let coat = '#f4a261';
    let earCol = '#e76f51';
    let innerEar = '#f497a9';
    let eyeCol = '#1f2937';
    let noseCol = '#f497a9';
    if (v === 'siamese') { coat = '#f5ead6'; earCol = '#4a3529'; innerEar = '#8c6d58'; eyeCol = '#38bdf8'; noseCol = '#4a3529'; }
    else if (v === 'tuxedo') { coat = '#1f2029'; earCol = '#1f2029'; innerEar = '#f497a9'; eyeCol = '#fcd34d'; noseCol = '#f497a9'; }
    else if (v === 'russian_blue') { coat = '#7c8ea6'; earCol = '#64748b'; innerEar = '#d8b4fe'; eyeCol = '#4ade80'; noseCol = '#475569'; }
    else if (v === 'tortie') { coat = '#3a2b28'; earCol = '#2a1f1d'; innerEar = '#f497a9'; eyeCol = '#fbbf24'; noseCol = '#e8833a'; }
    else if (v === 'persian') { coat = '#fffaf0'; earCol = '#f1ece1'; innerEar = '#f497a9'; eyeCol = '#f59e0b'; noseCol = '#f497a9'; }

    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.translate(p.x, p.y);

    // Soft patron contact shadow
    ctx.fillStyle = 'rgba(15, 10, 25, 0.35)';
    ctx.beginPath(); ctx.ellipse(0, 17, 14.5, 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, bob);

    // White Persian fluffy cheek ruff behind face
    if (v === 'persian') {
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-11, 7, 6.2, 0, Math.PI * 2);
      ctx.arc(11, 7, 6.2, 0, Math.PI * 2);
      ctx.arc(0, 11, 8.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Ears with subtle twitch
    const earH = v === 'persian' ? -11.5 : -14.5;
    ctx.save();
    ctx.translate(-8.5, -5);
    ctx.rotate(-0.12 - earTwitch);
    ctx.fillStyle = earCol;
    ctx.strokeStyle = '#241e2e';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(-4.5, earH + 5); ctx.lineTo(4.5, -1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath(); ctx.moveTo(-2, 0.5); ctx.lineTo(-2.4, earH + 7.5); ctx.lineTo(2.4, -0.5); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(8.5, -5);
    ctx.rotate(0.12 + earTwitch * 0.5);
    ctx.fillStyle = v === 'tortie' ? '#e8833a' : earCol;
    ctx.strokeStyle = '#241e2e';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-4.5, -1); ctx.lineTo(4.5, earH + 5); ctx.lineTo(4, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath(); ctx.moveTo(-2.4, -0.5); ctx.lineTo(2.4, earH + 7.5); ctx.lineTo(2, 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Head base
    ctx.fillStyle = coat;
    ctx.strokeStyle = '#241e2e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 6, v === 'persian' ? 14.8 : 13.8, v === 'persian' ? 12.6 : 12.4, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Breed-specific coat patterns clipped cleanly to head
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 6, v === 'persian' ? 13.8 : 12.8, v === 'persian' ? 11.6 : 11.4, 0, 0, Math.PI * 2);
    ctx.clip();
    if (v === 'tabby') {
      ctx.fillStyle = '#c2410c';
      // Classic M forehead stripes & cheek bars
      ctx.beginPath(); ctx.roundRect(-2, -7, 4, 8, 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-7, -6, 3, 7, 1.5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(4, -6, 3, 7, 1.5); ctx.fill();
      ctx.fillRect(-15, 4, 5, 2); ctx.fillRect(-15, 8, 4.5, 2);
      ctx.fillRect(10, 4, 5, 2); ctx.fillRect(10.5, 8, 4.5, 2);
    } else if (v === 'siamese') {
      ctx.fillStyle = '#4a3529';
      ctx.beginPath(); ctx.ellipse(0, 7.5, 8.2, 6.2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'tuxedo') {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath(); ctx.ellipse(0, 12, 7.8, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(0, 1.5); ctx.lineTo(4, 6); ctx.closePath(); ctx.fill();
    } else if (v === 'russian_blue') {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 5, 11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (v === 'tortie') {
      ctx.fillStyle = '#e8833a';
      ctx.beginPath(); ctx.ellipse(-7, 2, 6.5, 5.2, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath(); ctx.ellipse(8, 8, 5.2, 4.5, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.ellipse(3, -1, 4.2, 3.2, 0.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Eyes with crisp white catchlight
    ctx.fillStyle = eyeCol;
    ctx.beginPath(); ctx.arc(-4.8, 4.5, 2.2, 0, Math.PI * 2); ctx.arc(4.8, 4.5, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-5.4, 3.8, 0.8, 0, Math.PI * 2); ctx.arc(4.2, 3.8, 0.8, 0, Math.PI * 2); ctx.fill();

    // Tiny triangle nose & subtle smile
    ctx.fillStyle = noseCol;
    ctx.beginPath(); ctx.moveTo(-1.8, 7.2); ctx.lineTo(1.8, 7.2); ctx.lineTo(0, 9.0); ctx.closePath(); ctx.fill();

    if (p.heartTimer > 0) {
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💛', 0, -16 - (1.4 - p.heartTimer) * 14);
    }
    ctx.restore();
  }
}

let cachedDeckCanvas = null;
let cachedDeckKey = '';

export function invalidateKitchenCaches() {
  cachedDeckCanvas = null;
  cachedDeckKey = '';
  cachedStationBaseCanvas = null;
  cachedStationSig = '';
  invalidateWorldRendererCache();
}

function getStaticDeckCanvas() {
  const theme = getActiveTheme();
  const lvlId = (game.level && game.level.id) || 'l0';
  const key = lvlId + ':' + theme.id + ':' + WORLD_W + 'x' + WORLD_H;
  if (cachedDeckCanvas && cachedDeckKey === key) {
    return cachedDeckCanvas;
  }
  const off = document.createElement('canvas');
  off.width = WORLD_W;
  off.height = WORLD_H;
  const c = off.getContext('2d');

  // Theme-matched floor base gradient (low-contrast so chefs, rings, food pop crisply)
  const deckGrad = c.createLinearGradient(0, SKY_H, 0, WORLD_H);
  deckGrad.addColorStop(0, theme.floorTop);
  deckGrad.addColorStop(0.5, theme.floorMid);
  deckGrad.addColorStop(1, theme.floorBot);
  c.fillStyle = deckGrad;
  c.fillRect(0, SKY_H, WORLD_W, WORLD_H - SKY_H);

  if (drawExtraFloorPattern(c, theme.floorPattern)) {
    // Rendered into offscreen deck cache
  } else if (theme.floorPattern === 'stone') {
    // Shift 2: Damp blue-slate courtyard stone tiles with subtle grout & moisture sheen
    const tw = 48, th = 34;
    for (let y = SKY_H, r = 0; y < WORLD_H; y += th, r++) {
      const ox = (r % 2) * (tw / 2);
      for (let x = -ox, col = 0; x < WORLD_W; x += tw, col++) {
        const hash = ((r * 13 + col * 29) % 5) - 2;
        if (hash > 0) {
          c.fillStyle = 'rgba(186, 230, 253, ' + (hash * 0.018).toFixed(3) + ')';
          c.fillRect(x + 1, y + 1, tw - 2, th - 2);
        } else if (hash < 0) {
          c.fillStyle = 'rgba(10, 16, 28, ' + (-hash * 0.035).toFixed(3) + ')';
          c.fillRect(x + 1, y + 1, tw - 2, th - 2);
        }
        c.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        c.lineWidth = 1.6;
        c.strokeRect(x, y, tw, th);
        c.strokeStyle = 'rgba(224, 242, 254, 0.06)';
        c.lineWidth = 0.9;
        c.beginPath(); c.moveTo(x + 2, y + 1.5); c.lineTo(x + tw - 2, y + 1.5); c.stroke();
      }
    }
  } else if (theme.floorPattern === 'checker') {
    // Shift 4: Sleek dark-slate/walnut subtle checkered bento-train floor
    const sq = 34;
    for (let y = SKY_H, r = 0; y < WORLD_H; y += sq, r++) {
      for (let x = 0, col = 0; x < WORLD_W; x += sq, col++) {
        c.fillStyle = (r + col) % 2 === 0 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(8, 6, 16, 0.2)';
        c.fillRect(x, y, sq, sq);
        c.strokeStyle = 'rgba(15, 12, 28, 0.35)';
        c.lineWidth = 1;
        c.strokeRect(x, y, sq, sq);
      }
    }
  } else {
    // Shift 1 (wood) & Shift 3 (weathered sunlit harbor dock planks)
    const isDock = theme.floorPattern === 'dock';
    const plankH = isDock ? 22 : 24;
    const plankW = isDock ? 88 : 104;
    for (let y = SKY_H, rowIdx = 0; y < WORLD_H; y += plankH, rowIdx++) {
      const offX = (rowIdx * 49) % plankW;
      for (let x = -offX, colIdx = 0; x < WORLD_W; x += plankW, colIdx++) {
        const hash = ((rowIdx * 17 + colIdx * 31) % 7) - 3;
        if (hash > 0) {
          c.fillStyle = isDock
            ? 'rgba(254, 232, 195, ' + (hash * 0.016).toFixed(3) + ')'
            : 'rgba(255, 212, 168, ' + (hash * 0.012).toFixed(3) + ')';
          c.fillRect(x, y, plankW, plankH);
        } else if (hash < 0) {
          c.fillStyle = 'rgba(18, 8, 6, ' + (-hash * 0.016).toFixed(3) + ')';
          c.fillRect(x, y, plankW, plankH);
        }

        c.strokeStyle = 'rgba(28, 14, 9, 0.16)';
        c.lineWidth = 1;
        const gy = y + 9 + ((rowIdx + colIdx) % 3) * 3;
        c.beginPath();
        c.moveTo(x + 8, gy);
        c.quadraticCurveTo(x + plankW * 0.5, gy + (hash % 2 === 0 ? -2 : 2), x + plankW - 8, gy - 0.5);
        c.stroke();

        if (x > 0) {
          c.strokeStyle = 'rgba(24, 12, 8, 0.36)';
          c.lineWidth = 1.3;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + plankH); c.stroke();
          c.fillStyle = isDock ? 'rgba(15, 23, 42, 0.45)' : 'rgba(24, 12, 8, 0.35)';
          c.beginPath();
          c.arc(x + 4, y + 6, 1.15, 0, Math.PI * 2);
          c.arc(x + 4, y + plankH - 6, 1.15, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.strokeStyle = 'rgba(22, 11, 7, 0.42)';
      c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD_W, y); c.stroke();
      c.strokeStyle = 'rgba(255, 214, 170, 0.06)';
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(0, y + 1.5); c.lineTo(WORLD_W, y + 1.5); c.stroke();
    }
  }

  // Theme-tinted framed runner mat inside the kitchen floor
  const rugX = TILE + 12;
  const rugY = FLOOR_TOP_Y + 8;
  const rugW = WORLD_W - 2 * TILE - 24;
  const rugH = (FLOOR_BOT_Y - FLOOR_TOP_Y) - 16;
  const rugCx = rugX + rugW / 2;
  const rugCy = rugY + rugH / 2;
  c.save();
  c.fillStyle = 'rgba(14, 7, 5, 0.24)';
  c.beginPath(); c.roundRect(rugX + 2, rugY + 4, rugW, rugH, 12); c.fill();

  const rugGrad = c.createRadialGradient(rugCx, rugCy, 34, rugCx, rugCy, rugW * 0.56);
  rugGrad.addColorStop(0, theme.rugFill0);
  rugGrad.addColorStop(1, theme.rugFill1);
  c.fillStyle = rugGrad;
  c.strokeStyle = theme.rugBorder;
  c.lineWidth = 1.8;
  c.beginPath(); c.roundRect(rugX, rugY, rugW, rugH, 12); c.fill(); c.stroke();

  c.strokeStyle = 'rgba(255, 240, 200, 0.1)';
  c.lineWidth = 1;
  c.setLineDash([7, 6]);
  c.beginPath(); c.roundRect(rugX + 8, rugY + 8, rugW - 16, rugH - 16, 8); c.stroke();
  c.setLineDash([]);
  c.restore();

  // Soft ambient shadows tucked along inner perimeter of counters
  const shTop = c.createLinearGradient(0, FLOOR_TOP_Y, 0, FLOOR_TOP_Y + 20);
  shTop.addColorStop(0, 'rgba(12, 6, 8, 0.42)');
  shTop.addColorStop(1, 'rgba(12, 6, 8, 0)');
  c.fillStyle = shTop;
  c.fillRect(TILE, FLOOR_TOP_Y, WORLD_W - 2 * TILE, 20);

  const shBot = c.createLinearGradient(0, FLOOR_BOT_Y, 0, FLOOR_BOT_Y - 14);
  shBot.addColorStop(0, 'rgba(12, 6, 8, 0.28)');
  shBot.addColorStop(1, 'rgba(12, 6, 8, 0)');
  c.fillStyle = shBot;
  c.fillRect(TILE, FLOOR_BOT_Y - 14, WORLD_W - 2 * TILE, 14);

  const shLeft = c.createLinearGradient(TILE, 0, TILE + 16, 0);
  shLeft.addColorStop(0, 'rgba(12, 6, 8, 0.34)');
  shLeft.addColorStop(1, 'rgba(12, 6, 8, 0)');
  c.fillStyle = shLeft;
  c.fillRect(TILE, FLOOR_TOP_Y, 16, FLOOR_BOT_Y - FLOOR_TOP_Y);

  const shRight = c.createLinearGradient(WORLD_W - TILE, 0, WORLD_W - TILE - 16, 0);
  shRight.addColorStop(0, 'rgba(12, 6, 8, 0.34)');
  shRight.addColorStop(1, 'rgba(12, 6, 8, 0)');
  c.fillStyle = shRight;
  c.fillRect(WORLD_W - TILE - 16, FLOOR_TOP_Y, 16, FLOOR_BOT_Y - FLOOR_TOP_Y);

  // Subtle zone-coded floor mats for instant wordless navigation
  drawZoneFloorMats(c, game.stations);

  // Silky-smooth baked ambient light pools (zero per-frame gradient or concentric-ring artifacts)
  c.save();
  c.globalCompositeOperation = 'lighter';
  const poolCol = theme.id === 'rainy_alley'
    ? 'rgba(251, 146, 60, 0.12)'
    : (theme.id === 'neon_express' ? 'rgba(34, 211, 238, 0.11)' : (theme.id === 'harbor' ? 'rgba(254, 243, 199, 0.13)' : 'rgba(255, 220, 140, 0.14)'));
  for (let i = 1; i <= 4; i++) {
    const px = WORLD_W * (i / 5);
    const py = FLOOR_TOP_Y + 12;
    const g = c.createRadialGradient(px, py, 6, px, py, 94);
    g.addColorStop(0, poolCol);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(px, py, 94, 0, Math.PI * 2); c.fill();
  }
  for (let i = 1; i <= 2; i++) {
    const px = WORLD_W * (i / 3);
    const py = rowToY(3.5);
    const g = c.createRadialGradient(px, py, 10, px, py, 118);
    g.addColorStop(0, 'rgba(255, 214, 130, 0.08)');
    g.addColorStop(1, 'rgba(255, 214, 130, 0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(px, py, 118, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  cachedDeckCanvas = off;
  cachedDeckKey = key;
  return off;
}

function drawSlidingCartRail(ctx, g) {
  const ry = rowToY(g.row) + TILE * 0.5;
  const rx0 = g.minCol * TILE - 10;
  const rx1 = (g.maxCol + (g.widthTiles || 2)) * TILE + 10;
  const rw = rx1 - rx0;
  ctx.save();
  // Recessed dark rail groove
  ctx.fillStyle = 'rgba(15, 10, 8, 0.55)';
  ctx.beginPath(); ctx.roundRect(rx0, ry - 15, rw, 30, 6); ctx.fill();
  // Twin polished brass rails
  for (const dy of [-9, 9]) {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.4;
    ctx.fillRect(rx0 + 4, ry + dy - 2.5, rw - 8, 5);
    ctx.strokeRect(rx0 + 4, ry + dy - 2.5, rw - 8, 5);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(rx0 + 6, ry + dy - 1.5, rw - 12, 1.5);
  }
  // End-stop brass bumpers
  for (const ex of [rx0 + 2, rx1 - 8]) {
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(ex, ry - 14, 6, 28, 2.5); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawConveyorBelt(ctx, g) {
  const bx = g.startCol * TILE;
  const by = rowToY(g.row) + 9;
  const bw = (g.endCol - g.startCol + 1) * TILE;
  const bh = TILE - 18;
  const elapsed = getShiftElapsed();
  const scroll = ((elapsed * (g.speed || 68) * (g.dir || 1)) % 26 + 26) % 26;

  ctx.save();
  // Ground shadow under belt frame
  ctx.fillStyle = 'rgba(6, 4, 14, 0.45)';
  ctx.beginPath(); ctx.roundRect(bx, by + 4, bw, bh, 6); ctx.fill();

  // Brushed dark-steel side frame rails
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 7); ctx.fill(); ctx.stroke();

  // Moving dark rubber belt surface
  ctx.fillStyle = '#1e1f2b';
  ctx.beginPath(); ctx.roundRect(bx + 2, by + 4, bw - 4, bh - 8, 4); ctx.fill();

  // Scrolling track slats + glowing amber/cyan directional chevrons
  ctx.save();
  ctx.beginPath(); ctx.roundRect(bx + 2, by + 4, bw - 4, bh - 8, 4); ctx.clip();
  for (let sx = bx - 26 + scroll; sx < bx + bw + 26; sx += 26) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sx, by + 5); ctx.lineTo(sx, by + bh - 5); ctx.stroke();

    ctx.strokeStyle = (g.dir || 1) >= 0 ? 'rgba(34, 211, 238, 0.65)' : 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const d = (g.dir || 1) >= 0 ? 1 : -1;
    const my = by + bh * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx + 8 - d * 4, my - 7);
    ctx.lineTo(sx + 8 + d * 4, my);
    ctx.lineTo(sx + 8 - d * 4, my + 7);
    ctx.stroke();
  }
  ctx.restore();

  // Metallic end rollers & trim rivets
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 1.3;
  for (const rx of [bx + 3, bx + bw - 9]) {
    ctx.beginPath(); ctx.roundRect(rx, by + 5, 6, bh - 10, 2); ctx.fill(); ctx.stroke();
  }
  // Neon cyan top/bottom rail glow accent
  ctx.fillStyle = '#22d3ee';
  ctx.globalAlpha = 0.55;
  ctx.fillRect(bx + 6, by + 1, bw - 12, 1.8);
  ctx.fillRect(bx + 6, by + bh - 2.8, bw - 12, 1.8);
  ctx.restore();
}

export function drawWoodDeck() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  ctx.drawImage(getStaticDeckCanvas(), 0, 0);

  const g = game.level && game.level.gimmick;
  if (g && g.type === 'sliding_cart') drawSlidingCartRail(ctx, g);
  else if (g && g.type === 'conveyor') drawConveyorBelt(ctx, g);
  else if (g && (g.type === 'boats' || g.type === 'barges' || g.type === 'truck_gap' || g.type === 'lazy_susan')) {
    drawGimmickDeckOverlays(ctx, game.level, {
      boats: game.boats || [],
      truckGapPx: game.truckGapPx || 0,
      truckWarn: Boolean(game.truckWarn),
      lazyAngle: getLazyAngle(game.level)
    }, t, drawItemIcon);
  }
  if (g && g.type === 'subway_brake' && game.brakeWarn) {
    drawSubwayBrakeWarning(ctx, t);
  }
}

const PROP_OUTLINE = '#1E1B18';

function drawPillLabel(ctx, text, cx, y, bg, fg, stroke) {
  ctx.save();
  ctx.font = '800 8.5px "Nunito", sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = Math.min(TILE - 8, Math.max(28, tw + 10));
  const ph = 12.5;
  const px = cx - pw / 2;
  const py = y - ph / 2;
  ctx.fillStyle = bg || 'rgba(20, 14, 18, 0.88)';
  ctx.strokeStyle = stroke || 'rgba(255, 240, 210, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg || '#fff9f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 0.5);
  ctx.restore();
}

function drawSalmonFillet(ctx, ox, oy, sc, grilled) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  ctx.fillStyle = grilled ? '#d96b38' : '#fb8564';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.quadraticCurveTo(-9, -8, 4, -7);
  ctx.quadraticCurveTo(12, -5, 11, 3);
  ctx.quadraticCurveTo(6, 9, -6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm upper sheen
  ctx.fillStyle = grilled ? 'rgba(255, 224, 178, 0.35)' : 'rgba(255, 232, 220, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-1, -3.2, 6.5, 2.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  if (grilled) {
    // Bold diagonal sear marks
    ctx.strokeStyle = '#3b1d12';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -4); ctx.lineTo(-1, 4.5);
    ctx.moveTo(0.5, -4.5); ctx.lineTo(4.5, 4);
    ctx.moveTo(5.5, -3); ctx.lineTo(8, 2.5);
    ctx.stroke();
  } else {
    // Cream marbling stripes
    ctx.strokeStyle = '#fde6dc';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5, -2.5); ctx.lineTo(-2.5, 4.5);
    ctx.moveTo(-0.5, -4); ctx.lineTo(2.5, 4.2);
    ctx.moveTo(4.5, -3.5); ctx.lineTo(6.8, 2.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTunaWedge(ctx, ox, oy, sc) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  // Distinct deep ruby-red wedge silhouette (clearly different from salmon fillet)
  ctx.fillStyle = '#b91c3c';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(-3, -8.5);
  ctx.quadraticCurveTo(6, -5, 11, 4);
  ctx.quadraticCurveTo(2, 9, -10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Glossy inner facet
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.moveTo(-7, 3.5);
  ctx.lineTo(-2.5, -5.5);
  ctx.lineTo(5.5, 2.5);
  ctx.closePath();
  ctx.fill();
  // Subtle highlight vein
  ctx.strokeStyle = 'rgba(255, 205, 218, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.5, -3.5); ctx.lineTo(2, 3.5);
  ctx.stroke();
  ctx.restore();
}

function drawTunaCubes(ctx, ox, oy, sc) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  const cubes = [[-5, 2], [4, 2.5], [0, -3.5]];
  for (const [cx, cy] of cubes) {
    ctx.fillStyle = '#be123c';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(cx - 4.5, cy - 4, 9, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.roundRect(cx - 3, cy - 2.6, 4.5, 2.2, 1);
    ctx.fill();
  }
  ctx.restore();
}

function drawHerbSprig(ctx, ox, oy, sc) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 7);
  ctx.quadraticCurveTo(0, 1, 2, -6);
  ctx.stroke();
  const leaves = [
    { x: -4.2, y: 0.5, rx: 5.5, ry: 3.1, a: -0.65, c: '#22c55e' },
    { x: 4.0, y: 0.8, rx: 5.2, ry: 3.0, a: 0.6, c: '#16a34a' },
    { x: 1.5, y: -5.5, rx: 4.8, ry: 2.9, a: -0.15, c: '#4ade80' }
  ];
  for (const lf of leaves) {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.a);
    ctx.fillStyle = lf.c;
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawTartareTower(ctx, ox, oy, sc) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  // Molded ruby tartare cylinder
  ctx.fillStyle = '#9f1239';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-8.5, -2.5, 17, 10, 3);
  ctx.fill();
  ctx.stroke();
  // Textured ruby top
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.ellipse(0, -2.5, 8.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Diced highlights
  ctx.fillStyle = '#fda4af';
  ctx.beginPath();
  ctx.arc(-3, -3, 1.3, 0, Math.PI * 2);
  ctx.arc(3, -1.8, 1.1, 0, Math.PI * 2);
  ctx.fill();
  // Fresh green herb crown
  drawHerbSprig(ctx, 1, -6.5, 0.56);
  ctx.restore();
}

function drawMilkBottleIcon(ctx, ox, oy, sc, warm) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  // Subtle contact shadow
  ctx.fillStyle = 'rgba(18, 10, 8, 0.25)';
  ctx.beginPath(); ctx.ellipse(0, 10.2, 6.8, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  // Cute white/cream glass milk bottle silhouette matching SVG icons
  ctx.fillStyle = warm ? '#fffbeb' : '#fffdf7';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.2, -7.2);
  ctx.lineTo(3.2, -7.2);
  ctx.lineTo(5.6, -2.2);
  ctx.lineTo(5.6, 7.2);
  ctx.quadraticCurveTo(5.6, 9.6, 3.2, 9.6);
  ctx.lineTo(-3.2, 9.6);
  ctx.quadraticCurveTo(-5.6, 9.6, -5.6, 7.2);
  ctx.lineTo(-5.6, -2.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Label band (cool sky-blue for cold milk, warm golden-amber for steamed milk)
  ctx.fillStyle = warm ? '#fde68a' : '#bae6fd';
  ctx.fillRect(-5.0, 0.2, 10.0, 5.2);
  ctx.strokeStyle = warm ? '#f59e0b' : '#0ea5e9';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-5.1, 0.2); ctx.lineTo(5.1, 0.2);
  ctx.moveTo(-5.1, 5.4); ctx.lineTo(5.1, 5.4);
  ctx.stroke();
  // Bottle cap (sky-blue/teal)
  ctx.fillStyle = warm ? '#0ea5e9' : '#38bdf8';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(-3.6, -10.5, 7.2, 3.5, 1.3); ctx.fill(); ctx.stroke();
  // Crisp glass specular streak
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2.7, -1.6); ctx.lineTo(-2.7, 7.3); ctx.stroke();
  if (warm) {
    const sway = Math.sin(game.totalTime * 4.5) * 1.2;
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.92)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3.6, -11.8); ctx.quadraticCurveTo(-5 + sway, -15, -2.8, -17.5);
    ctx.moveTo(3.4, -11.8); ctx.quadraticCurveTo(4.8 - sway, -15, 2.8, -17.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlateBase(ctx, radius, dirty) {
  ctx.fillStyle = 'rgba(18, 10, 8, 0.3)';
  ctx.beginPath(); ctx.ellipse(0, 3.2, radius + 0.5, radius * 0.88, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dirty ? '#f1ede4' : '#ffffff';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Curved rim shading
  ctx.strokeStyle = dirty ? '#c2b39c' : '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, radius * 0.84, Math.PI * 1.1, Math.PI * 1.68); ctx.stroke();
  if (dirty) {
    // Smudges & crumbs
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.ellipse(-4, -2, 3.6, 2.2, 0.4, 0, Math.PI * 2);
    ctx.ellipse(4.5, 3, 2.8, 1.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(3, -5, 1.3, 0, Math.PI * 2);
    ctx.arc(-5, 4.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawItemIcon(itemKey, cx, cy, sz, rot, scaleVal) {
  const ctx = dom.ctx;
  const meta = ITEM_META[itemKey];
  if (!meta) return;
  const iconSz = sz || 22;
  const sc = (iconSz / 22) * (scaleVal || 1);
  ctx.save();
  ctx.globalAlpha = 1.0;
  ctx.globalCompositeOperation = 'source-over';
  ctx.translate(cx, cy + 1);
  if (rot) ctx.rotate(rot);

  if (itemKey === 'plate_clean') {
    drawPlateBase(ctx, 14.5 * Math.min(1.15, sc), false);
    ctx.restore();
    return;
  }
  if (itemKey === 'plate_dirty') {
    drawPlateBase(ctx, 14.5 * Math.min(1.15, sc), true);
    ctx.restore();
    return;
  }

  if (meta.plated) {
    drawPlateBase(ctx, 16 * Math.min(1.12, sc), false);
    if (itemKey === 'plate_salmon') {
      drawSalmonFillet(ctx, 0, 0.5, sc * 0.92, true);
      // Tiny lemon/herb garnish dot
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(8 * sc, -5 * sc, 2.6 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (itemKey === 'plate_tartare') {
      drawTartareTower(ctx, 0, 1.5, sc * 0.95);
    } else if (itemKey === 'plate_tuna') {
      drawTunaCubes(ctx, 0, 0.5, sc * 0.95);
    } else if (itemKey === 'plate_herb') {
      drawHerbSprig(ctx, 0, 0.5, sc * 0.92);
    }
    ctx.restore();
    return;
  }

  // Soft opaque grounding disc for unplated items so they pop sharply against wood/iron
  const r = Math.max(11, iconSz * 0.58);
  ctx.fillStyle = 'rgba(18, 10, 8, 0.25)';
  ctx.beginPath(); ctx.ellipse(0, 3, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = meta.raw ? '#fffaf0' : '#fef3c7';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (itemKey === 'salmon_raw') {
    drawSalmonFillet(ctx, 0, 0, sc * 0.9, false);
  } else if (itemKey === 'salmon_sliced') {
    // 3 fanned sashimi slices
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.translate(i * 4.2 * sc, Math.abs(i) * 1.2 * sc);
      ctx.rotate(i * 0.24);
      ctx.fillStyle = '#fb8564';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 4.1 * sc, 7.6 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fde6dc';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-2 * sc, -3 * sc); ctx.lineTo(2 * sc, -1 * sc); ctx.moveTo(-2 * sc, 1.5 * sc); ctx.lineTo(2 * sc, 3 * sc); ctx.stroke();
      ctx.restore();
    }
  } else if (itemKey === 'salmon_grilled') {
    drawSalmonFillet(ctx, 0, 0, sc * 0.92, true);
  } else if (itemKey === 'tuna_raw') {
    drawTunaWedge(ctx, 0, 0.5, sc * 0.92);
  } else if (itemKey === 'tuna_diced') {
    drawTunaCubes(ctx, 0, 0.5, sc * 0.95);
  } else if (itemKey === 'herb') {
    drawHerbSprig(ctx, 0, 0.5, sc * 0.95);
  } else if (itemKey === 'tartare_ready') {
    drawTartareTower(ctx, 0, 1.5, sc * 0.95);
  } else if (itemKey === 'milk_cup') {
    drawMilkBottleIcon(ctx, 0, 0.5, sc * 0.86, false);
  } else if (itemKey === 'milk_warm') {
    drawMilkBottleIcon(ctx, 0, 1.0, sc * 0.88, true);
  } else if (itemKey === 'burnt') {
    ctx.fillStyle = '#27272a';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-3 * sc, 1 * sc, 5.5 * sc, 0, Math.PI * 2);
    ctx.arc(4 * sc, 1.5 * sc, 5 * sc, 0, Math.PI * 2);
    ctx.arc(0, -3.5 * sc, 5.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little ember dots
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(-2 * sc, 0, 1.2 * sc, 0, Math.PI * 2);
    ctx.arc(3 * sc, -2 * sc, 1.1 * sc, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.font = iconSz + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1f2937';
    ctx.fillText(meta.icon, 0, 0.5);
  }
  ctx.restore();
}

function drawCornerCap(ctx, col, row) {
  const theme = getActiveTheme();
  const x = col * TILE;
  const y = rowToY(row);
  const cx = x + TILE / 2;
  const isTop = row === 1;
  ctx.save();

  ctx.fillStyle = 'rgba(12, 8, 22, 0.28)';
  ctx.beginPath(); ctx.roundRect(x + 3, y + 7, TILE - 4, TILE - 3, 10); ctx.fill();
  ctx.fillStyle = 'rgba(12, 8, 22, 0.22)';
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 4, TILE - 3, TILE - 3, 9); ctx.fill();

  ctx.fillStyle = theme.cabinetBase;
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 8); ctx.fill(); ctx.stroke();

  ctx.fillStyle = theme.cabinetSkirt;
  ctx.beginPath();
  ctx.roundRect(x + 3.2, y + TILE - 15, TILE - 6.4, 12, [0, 0, 6.5, 6.5]);
  ctx.fill();

  const topGrad = ctx.createLinearGradient(x, y + 5, x, y + TILE - 16);
  topGrad.addColorStop(0, theme.counterHi);
  topGrad.addColorStop(0.32, theme.counterTop);
  topGrad.addColorStop(1, theme.counterTop);
  ctx.fillStyle = topGrad;
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, TILE - 10, TILE - 21, 6); ctx.fill();

  ctx.strokeStyle = 'rgba(255, 250, 235, 0.42)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 6.5);
  ctx.lineTo(x + TILE - 10, y + 6.5);
  ctx.stroke();

  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 5.5, y + TILE - 16);
  ctx.lineTo(x + TILE - 5.5, y + TILE - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(66, 38, 22, 0.16)';
  ctx.lineWidth = 1;
  const seed = (col * 7 + row * 13) % 5;
  for (let gy = 13; gy < TILE - 20; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + gy + (seed % 2));
    ctx.quadraticCurveTo(cx, y + gy - 1.5 + ((seed + gy) % 3), x + TILE - 8, y + gy + 0.5);
    ctx.stroke();
  }

  if (isTop) {
    ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
    ctx.beginPath(); ctx.arc(cx, y + 24, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c2410c';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(cx - 8, y + 24, 16, 11, [2, 2, 5, 5]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.ellipse(cx, y + 24, 8, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.ellipse(cx - 5, y + 18, 5, 3.2, -0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 5, y + 18, 5, 3.2, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.ellipse(cx, y + 14.5, 4.4, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = theme.id === 'neon_express' ? '#94a3b8' : '#a16207';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x + 12, y + 13, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + TILE - 12, y + 13, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

let cachedStationBaseCanvas = null;
let cachedStationSig = '';

function isDynamicStation(s) {
  return Boolean(s && (s.isCart || s.isLazySlot || s.bargeSide || s.truckSide));
}

function getStationsSignature() {
  const theme = getActiveTheme();
  let sig = theme.id + ':' + WORLD_W + 'x' + WORLD_H + ':';
  for (const s of game.stations) {
    if (isDynamicStation(s)) continue;
    sig += s.id + ',' + s.type + ',' + s.col + ',' + s.row + ';';
  }
  return sig;
}

function drawButcherBlockStatic(c, x, y, cx, cy) {
  const bx = x + 7.5;
  const by = y + 7.5;
  const bw = TILE - 15;
  const bh = TILE - 26;

  // Board thickness drop shadow on counter
  c.fillStyle = 'rgba(70, 42, 20, 0.34)';
  c.beginPath(); c.roundRect(bx + 0.5, by + 2.8, bw, bh, 5.5); c.fill();

  // Base thickness rim
  c.fillStyle = '#9c6b3b';
  c.strokeStyle = PROP_OUTLINE;
  c.lineWidth = 1.9;
  c.beginPath(); c.roundRect(bx, by, bw, bh, 5.5); c.fill(); c.stroke();

  // Warm honey bamboo wood butcher-block plank face
  const topH = bh - 2.6;
  const boardGrad = c.createLinearGradient(bx, by, bx, by + topH);
  boardGrad.addColorStop(0, '#f4dfb8');
  boardGrad.addColorStop(0.55, '#e8c796');
  boardGrad.addColorStop(1, '#dcB47e');
  c.fillStyle = boardGrad;
  c.beginPath(); c.roundRect(bx + 1, by + 1, bw - 2, topH - 1, 4.5); c.fill();

  // Horizontal bamboo butcher-block plank strips with subtle alternating hues
  c.save();
  c.beginPath(); c.roundRect(bx + 1.5, by + 1.5, bw - 3, topH - 2, 4); c.clip();
  const stripH = (topH - 2) / 5;
  const stripCols = ['rgba(255, 244, 222, 0.28)', 'rgba(180, 120, 62, 0.14)', 'rgba(255, 236, 204, 0.18)', 'rgba(162, 102, 46, 0.15)', 'rgba(255, 241, 214, 0.24)'];
  for (let i = 0; i < 5; i++) {
    c.fillStyle = stripCols[i];
    c.fillRect(bx + 1, by + 1.5 + i * stripH, bw - 2, stripH);
    if (i > 0) {
      c.strokeStyle = 'rgba(110, 68, 32, 0.16)';
      c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(bx + 2, by + 1.5 + i * stripH); c.lineTo(bx + bw - 2, by + 1.5 + i * stripH); c.stroke();
    }
  }
  c.restore();

  // Recessed perimeter juice groove
  c.strokeStyle = 'rgba(118, 72, 34, 0.4)';
  c.lineWidth = 1.4;
  c.beginPath(); c.roundRect(bx + 4.2, by + 4.0, bw - 8.4, topH - 7.8, 3); c.stroke();
  c.strokeStyle = 'rgba(255, 249, 235, 0.45)';
  c.lineWidth = 0.9;
  c.beginPath(); c.roundRect(bx + 5.1, by + 4.9, bw - 10.2, topH - 9.6, 2.5); c.stroke();

  // Subtle diagonal knife score marks in prep area
  c.strokeStyle = 'rgba(105, 62, 28, 0.28)';
  c.lineWidth = 1.0;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx - 14, cy - 11); c.lineTo(cx + 3, cy - 4);
  c.moveTo(cx - 10, cy - 15); c.lineTo(cx + 6, cy - 8);
  c.moveTo(cx - 13, cy - 6); c.lineTo(cx - 1, cy - 1);
  c.stroke();

  // Small brass thumb hole accent on top edge
  c.fillStyle = '#7c4d25';
  c.beginPath(); c.ellipse(bx + 9, by + 7.2, 2.1, 1.3, 0, 0, Math.PI * 2); c.fill();
}

function drawChefsKnife(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx + 12.5, cy - 8.5);
  ctx.rotate(0.28);
  // Soft blade contact shadow
  ctx.fillStyle = 'rgba(65, 38, 18, 0.28)';
  ctx.beginPath(); ctx.ellipse(1.2, 1.8, 3.6, 15.5, 0, 0, Math.PI * 2); ctx.fill();
  // Tapered brushed-steel chef's blade
  const bladeGrad = ctx.createLinearGradient(-3, -15, 3.5, 4);
  bladeGrad.addColorStop(0, '#f8fafc');
  bladeGrad.addColorStop(0.55, '#cbd5e1');
  bladeGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.6, 2.2);
  ctx.lineTo(-2.6, -9.2);
  ctx.quadraticCurveTo(-2.2, -15.2, 1.2, -17.5);
  ctx.quadraticCurveTo(3.6, -11.5, 3.2, 2.2);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Specular cutting edge sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(-1.4, -0.5); ctx.quadraticCurveTo(-1.3, -10.5, 0.8, -14.8); ctx.stroke();
  // Curved metal bolster
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-2.4, 2.0, 5.2, 2.2);
  ctx.strokeRect(-2.4, 2.0, 5.2, 2.2);
  // Riveted espresso-wood handle
  ctx.fillStyle = '#3b241d';
  ctx.beginPath(); ctx.roundRect(-2.1, 4.1, 4.5, 10.2, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0.15, 6.8, 0.9, 0, Math.PI * 2);
  ctx.arc(0.15, 11.4, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGrillStaticBase(c, x, y, cx, cy) {
  const gx = x + 7;
  const gy = y + 7;
  const gw = TILE - 14;
  const gh = TILE - 25;

  // Brushed dark-steel beveled outer rim / frame
  const rimGrad = c.createLinearGradient(gx, gy, gx, gy + gh);
  rimGrad.addColorStop(0, '#71717a');
  rimGrad.addColorStop(0.5, '#52525b');
  rimGrad.addColorStop(1, '#3f3f46');
  c.fillStyle = rimGrad;
  c.strokeStyle = PROP_OUTLINE;
  c.lineWidth = 2.0;
  c.beginPath(); c.roundRect(gx, gy, gw, gh, 5); c.fill(); c.stroke();

  // Top brushed-steel bevel highlight
  c.strokeStyle = 'rgba(244, 244, 245, 0.35)';
  c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(gx + 5, gy + 1.8); c.lineTo(gx + gw - 5, gy + 1.8); c.stroke();

  // Subtle corner rivets on steel rim
  c.fillStyle = '#d4d4d8';
  c.strokeStyle = PROP_OUTLINE;
  c.lineWidth = 0.8;
  for (const [rx, ry] of [[gx + 3.4, gy + 3.4], [gx + gw - 3.4, gy + 3.4], [gx + 3.4, gy + gh - 3.4], [gx + gw - 3.4, gy + gh - 3.4]]) {
    c.beginPath(); c.arc(rx, ry, 1.35, 0, Math.PI * 2); c.fill(); c.stroke();
  }

  // Recessed dark firebox basin
  c.fillStyle = '#261411';
  c.strokeStyle = PROP_OUTLINE;
  c.lineWidth = 1.6;
  c.beginPath(); c.roundRect(gx + 4.5, gy + 4.5, gw - 9, gh - 9, 3); c.fill(); c.stroke();

  // Warm resting charcoal lump silhouettes inside firebox
  const coals = [
    [cx - 11, cy - 11, 5.5, 4.0],
    [cx + 1, cy - 13, 6.2, 4.2],
    [cx + 12, cy - 9, 5.2, 3.8],
    [cx - 6, cy - 1, 6.4, 4.4],
    [cx + 8, cy, 5.6, 4.0],
    [cx - 14, cy + 1, 4.8, 3.4]
  ];
  for (let i = 0; i < coals.length; i++) {
    const [ox, oy, rx, ry] = coals[i];
    c.fillStyle = i % 2 === 0 ? '#451a03' : '#2e150e';
    c.beginPath(); c.ellipse(ox, oy, rx, ry, i * 0.4, 0, Math.PI * 2); c.fill();
  }
}

function drawSingleStationBase(c, s, theme, isNeon) {
  const x = s.x, y = s.y;
  const cx = x + TILE / 2, cy = y + TILE / 2;
  const isIsland = s.row > 1 && s.row < ROWS - 1 && s.col > 0 && s.col < COLS - 1;
  c.save();

  // Multi-pass grounded 2.5D drop shadow (deeper under center island counters)
  const shOff = isIsland ? 11 : 7;
  c.fillStyle = isIsland ? 'rgba(10, 6, 18, 0.38)' : 'rgba(12, 8, 22, 0.28)';
  c.beginPath(); c.roundRect(x + 3, y + shOff, TILE - 4, TILE - 3, 10); c.fill();
  c.fillStyle = isIsland ? 'rgba(10, 6, 18, 0.3)' : 'rgba(12, 8, 22, 0.22)';
  c.beginPath(); c.roundRect(x + 1.5, y + shOff - 3, TILE - 3, TILE - 3, 9); c.fill();

  let base = theme.cabinetBase, skirt = theme.cabinetSkirt, top = theme.counterTop, topHi = theme.counterHi, stroke = PROP_OUTLINE;
  let isWood = theme.floorPattern === 'wood' || theme.floorPattern === 'dock' || theme.floorPattern === 'cedar';
  let accentBorder = isNeon ? 'rgba(34, 211, 238, 0.42)' : (theme.id === 'scaffolding' ? 'rgba(250, 204, 21, 0.34)' : null);
  if (s.type === 'window') { base = '#b45309'; skirt = '#78350f'; top = '#fcd34d'; topHi = '#fef3c7'; accentBorder = '#fde047'; isWood = false; }
  else if (s.type === 'grill') { base = '#5c1f1f'; skirt = '#3b1212'; top = '#52525b'; topHi = '#71717a'; accentBorder = '#ef4444'; isWood = false; }
  else if (s.type === 'steam') { base = '#92400e'; skirt = '#5c2809'; top = '#e09f3e'; topHi = '#f6cb78'; accentBorder = isNeon ? '#fbbf24' : null; isWood = false; }
  else if (s.type === 'sink') { base = '#0c4a6e'; skirt = '#082f49'; top = '#38bdf8'; topHi = '#bae6fd'; accentBorder = '#7dd3fc'; isWood = false; }
  else if (s.type === 'chop') { base = theme.cabinetBase; skirt = theme.cabinetSkirt; top = theme.counterTop; topHi = theme.counterHi; }
  else if (s.type === 'trash') { base = '#1e293b'; skirt = '#0f172a'; top = '#475569'; topHi = '#64748b'; accentBorder = isNeon ? 'rgba(148, 163, 184, 0.5)' : null; isWood = false; }

  const skirtExt = isIsland ? 4 : 0;
  c.fillStyle = base;
  c.strokeStyle = stroke;
  c.lineWidth = 2.2;
  c.beginPath(); c.roundRect(x + 2, y + 2, TILE - 4, TILE - 4 + skirtExt, 8); c.fill(); c.stroke();

  c.fillStyle = skirt;
  c.beginPath();
  c.roundRect(x + 3.2, y + TILE - 15, TILE - 6.4, 12 + skirtExt, [0, 0, 6.5, 6.5]);
  c.fill();
  if (isIsland) {
    c.strokeStyle = isNeon ? 'rgba(186, 230, 253, 0.16)' : 'rgba(255, 224, 178, 0.1)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 18, y + TILE - 13); c.lineTo(x + 18, y + TILE - 2 + skirtExt);
    c.moveTo(x + TILE - 18, y + TILE - 13); c.lineTo(x + TILE - 18, y + TILE - 2 + skirtExt);
    c.stroke();
  }

  if (accentBorder) {
    c.strokeStyle = accentBorder;
    c.lineWidth = 1.6;
    c.beginPath(); c.roundRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7, 7); c.stroke();
  }

  const topGrad = c.createLinearGradient(x, y + 5, x, y + TILE - 16);
  topGrad.addColorStop(0, topHi);
  topGrad.addColorStop(0.32, top);
  topGrad.addColorStop(1, top);
  c.fillStyle = topGrad;
  c.beginPath(); c.roundRect(x + 5, y + 5, TILE - 10, TILE - 21, 6); c.fill();

  c.strokeStyle = isNeon ? 'rgba(224, 242, 254, 0.52)' : 'rgba(255, 250, 235, 0.42)';
  c.lineWidth = 1.25;
  c.beginPath();
  c.moveTo(x + 10, y + 6.5);
  c.lineTo(x + TILE - 10, y + 6.5);
  c.stroke();

  c.strokeStyle = PROP_OUTLINE;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x + 5.5, y + TILE - 16);
  c.lineTo(x + TILE - 5.5, y + TILE - 16);
  c.stroke();

  if (isWood) {
    c.strokeStyle = 'rgba(66, 38, 22, 0.2)';
    c.lineWidth = 1;
    const seed = (s.col * 7 + s.row * 13) % 5;
    for (let gy = 13; gy < TILE - 20; gy += 10) {
      c.beginPath();
      c.moveTo(x + 8, y + gy + (seed % 2));
      c.quadraticCurveTo(cx, y + gy - 1.5 + ((seed + gy) % 3), x + TILE - 8, y + gy + 0.5);
      c.stroke();
    }
  } else if (theme.id === 'rainy_alley' && (s.type === 'counter' || s.type === 'chop')) {
    c.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 10, y + 18); c.lineTo(x + TILE - 14, y + 18);
    c.moveTo(x + 16, y + 32); c.lineTo(x + TILE - 10, y + 32);
    c.stroke();
  } else if ((isNeon || theme.id === 'subway_diner') && (s.type === 'counter' || s.type === 'chop')) {
    c.strokeStyle = 'rgba(226, 232, 240, 0.14)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 10, y + 14); c.lineTo(x + TILE - 10, y + 14);
    c.moveTo(x + 10, y + 26); c.lineTo(x + TILE - 10, y + 26);
    c.moveTo(x + 10, y + 38); c.lineTo(x + TILE - 10, y + 38);
    c.stroke();
  }

  if (s.type === 'chop') {
    drawButcherBlockStatic(c, x, y, cx, cy);
  } else if (s.type === 'grill') {
    drawGrillStaticBase(c, x, y, cx, cy);
  } else if (s.type === 'salmon_bin' || s.type === 'tuna_bin' || s.type === 'herb_bin' || s.type === 'milk_bin') {
    c.fillStyle = s.type === 'milk_bin' ? '#2c4152' : '#432818';
    c.strokeStyle = PROP_OUTLINE;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(x + 10, y + 9, TILE - 20, TILE - 29, 5);
    c.fill();
    c.stroke();
    c.strokeStyle = s.type === 'milk_bin' ? 'rgba(186, 230, 253, 0.24)' : 'rgba(255, 224, 178, 0.14)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 12, y + 17); c.lineTo(x + TILE - 12, y + 17);
    c.moveTo(x + 12, y + 29); c.lineTo(x + TILE - 12, y + 29);
    c.stroke();
  }

  c.restore();
}

function getStaticStationBaseCanvas() {
  const sig = getStationsSignature();
  if (cachedStationBaseCanvas && cachedStationSig === sig) {
    return cachedStationBaseCanvas;
  }
  const off = document.createElement('canvas');
  off.width = WORLD_W;
  off.height = WORLD_H;
  const c = off.getContext('2d');

  const gType = game.level && game.level.gimmick && game.level.gimmick.type;
  const isSplitEdge = gType === 'barges' || gType === 'truck_gap';
  const isBoatEdge = gType === 'boats';
  if (!isSplitEdge) {
    if (!isBoatEdge) drawCornerCap(c, 0, 1);
    drawCornerCap(c, COLS - 1, 1);
    if (!isBoatEdge) drawCornerCap(c, 0, ROWS - 1);
    drawCornerCap(c, COLS - 1, ROWS - 1);
  }

  const theme = getActiveTheme();
  const isNeon = theme.id === 'neon_express';
  for (const s of game.stations) {
    if (isDynamicStation(s)) continue;
    drawSingleStationBase(c, s, theme, isNeon);
  }

  cachedStationBaseCanvas = off;
  cachedStationSig = sig;
  return off;
}

function drawStationTopDecor(c, s) {
  const x = s.x, y = s.y;
  const cx = x + TILE / 2, cy = y + TILE / 2;
  if (s.type === 'chop') {
    drawButcherBlockStatic(c, x, y, cx, cy);
  } else if (s.type === 'grill') {
    drawGrillStaticBase(c, x, y, cx, cy);
  } else if (s.type === 'salmon_bin' || s.type === 'tuna_bin' || s.type === 'herb_bin' || s.type === 'milk_bin') {
    c.fillStyle = s.type === 'milk_bin' ? '#2c4152' : '#432818';
    c.strokeStyle = PROP_OUTLINE;
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(x + 10, y + 10, TILE - 20, TILE - 28, 6);
    c.fill();
    c.stroke();
    c.strokeStyle = s.type === 'milk_bin' ? 'rgba(186, 230, 253, 0.28)' : 'rgba(255, 224, 178, 0.16)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 12, y + 18); c.lineTo(x + TILE - 12, y + 18);
    c.moveTo(x + 12, y + 30); c.lineTo(x + TILE - 12, y + 30);
    c.stroke();
  }
}

export function drawStations() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  const theme = getActiveTheme();
  const isNeon = theme.id === 'neon_express';
  const myChef = game.chefs[game.activeChefIdx];
  const targetS = (game.state === 'PLAYING' && myChef) ? findTargetStation(myChef) : null;

  // Blit connected 4-neighbor auto-tiled counter slabs + directional SE cast shadows + static station tops
  ctx.drawImage(getStaticAutoTiledCanvas(game.level, game.stations, theme, drawStationTopDecor), 0, 0);

  // Shift 1 harmless decorative sleeping Roomba charging dock at (0, 5)
  if (game.level && game.level.sleepingProp) {
    drawSleepingRoombaDock(ctx, game.level.sleepingProp.col, game.level.sleepingProp.row, t);
  }

  for (const s of game.stations) {
    const x = s.x, y = s.y;
    const cx = x + TILE / 2, cy = y + TILE / 2;
    const isIsland = s.row > 1 && s.row < ROWS - 1 && s.col > 0 && s.col < COLS - 1;
    const skirtExt = isIsland ? 4 : 0;
    ctx.save();

    // Dynamic barge / truck stations reuse the exact same cabinet base art
    if (s.bargeSide || s.truckSide) {
      drawSingleStationBase(ctx, s, theme, isNeon);
    } else if (s.isLazySlot) {
      // Compact brass-rimmed circular turntable tray slot (Shift 11 Lazy-Susan)
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy - 3, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.arc(cx, cy - 3, 13.5, 0, Math.PI * 2); ctx.fill();
    }

    // Dynamic rolling 2-tile wood & brass prep-cart / freight lift (Shift 8)
    if (s.isCart) {
      // Soft rolling caster shadow
      ctx.fillStyle = 'rgba(10, 6, 18, 0.36)';
      ctx.beginPath(); ctx.roundRect(x + 2, y + 11, TILE - 4, TILE - 3, s.cartSlot === 0 ? [9, 0, 0, 9] : [0, 9, 9, 0]); ctx.fill();
      // Small peeking caster wheels along front bottom edge
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.4;
      const wheelX = s.cartSlot === 0 ? x + 16 : x + TILE - 16;
      ctx.beginPath(); ctx.arc(wheelX, y + TILE + 1.5, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(wheelX, y + TILE + 1.5, 1.5, 0, Math.PI * 2); ctx.fill();

      // Seamless wood/brass rolling cart cabinet
      const isLeft = s.cartSlot === 0;
      const rad = isLeft ? [8, 0, 0, 8] : [0, 8, 8, 0];
      ctx.fillStyle = '#6b4226';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(x + (isLeft ? 2 : 0), y + 2, TILE - 2, TILE - 1, rad); ctx.fill(); ctx.stroke();
      // Brass trim band
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.roundRect(x + (isLeft ? 3 : 0), y + TILE - 15, TILE - 3, 15, isLeft ? [0, 0, 0, 6.5] : [0, 0, 6.5, 0]); ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + (isLeft ? 4 : 0), y + TILE - 14.5);
      ctx.lineTo(x + TILE - (isLeft ? 0 : 4), y + TILE - 14.5);
      ctx.stroke();

      // Warm plank countertop
      const topGrad = ctx.createLinearGradient(x, y + 5, x, y + TILE - 16);
      topGrad.addColorStop(0, '#f3d09b');
      topGrad.addColorStop(0.35, '#d4a36a');
      topGrad.addColorStop(1, '#c48f54');
      ctx.fillStyle = topGrad;
      ctx.beginPath(); ctx.roundRect(x + (isLeft ? 5 : 0), y + 5, TILE - 5, TILE - 21, isLeft ? [6, 0, 0, 6] : [0, 6, 6, 0]); ctx.fill();

      // Top highlight & subtle wood plank seam
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x + (isLeft ? 9 : 0), y + 6.8); ctx.lineTo(x + TILE - (isLeft ? 0 : 9), y + 6.8); ctx.stroke();
      ctx.strokeStyle = 'rgba(66, 38, 22, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + (isLeft ? 6 : 0), y + 20); ctx.lineTo(x + TILE - (isLeft ? 0 : 6), y + 20);
      ctx.moveTo(x + (isLeft ? 6 : 0), y + 34); ctx.lineTo(x + TILE - (isLeft ? 0 : 6), y + 34);
      ctx.stroke();

      // Outer brass corner brackets
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1;
      if (isLeft) {
        ctx.fillRect(x + 3, y + 3, 6, 6); ctx.strokeRect(x + 3, y + 3, 6, 6);
        ctx.fillRect(x + 3, y + TILE - 12, 6, 6); ctx.strokeRect(x + 3, y + TILE - 12, 6, 6);
      } else {
        ctx.fillRect(x + TILE - 9, y + 3, 6, 6); ctx.strokeRect(x + TILE - 9, y + 3, 6, 6);
        ctx.fillRect(x + TILE - 9, y + TILE - 12, 6, 6); ctx.strokeRect(x + TILE - 9, y + TILE - 12, 6, 6);
      }
      // Subtle center divider seam between cart slots
      if (!isLeft) {
        ctx.strokeStyle = 'rgba(66, 38, 22, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + TILE - 16); ctx.stroke();
      }
    }

    // Dynamic CHOP resting chef's knife + subtle board micro-pulse on each manual tap
    if (s.type === 'chop') {
      if ((s.chopPop || 0) > 0) {
        const k = Math.min(1, s.chopPop / 0.16);
        const pop = Math.sin(k * Math.PI) * 0.055;
        ctx.save();
        ctx.translate(cx, cy - 5);
        ctx.scale(1 + pop, 1 - pop * 0.65);
        ctx.strokeStyle = 'rgba(254, 240, 138, ' + (k * 0.72).toFixed(2) + ')';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.roundRect(-24.5, -19.5, 49, 39, 5); ctx.stroke();
        ctx.restore();
      }
      if (!s.item) {
        drawChefsKnife(ctx, cx, cy);
      }
    }

    // Dynamic GRILL glowing orange-amber charcoal embers, metallic grate bars & heat wisps
    if (s.type === 'grill') {
      const isCooking = s.item === 'salmon_sliced' || s.item === 'salmon_grilled';
      const isBurning = s.item === 'salmon_grilled' && s.burnProgress > 0.35;

      // Glowing charcoal ember bed peeking between cast-iron grates (warm & readable even idle!)
      const flicker = Math.sin(t * (isBurning ? 18 : (isCooking ? 10 : 4.2)) + s.col * 1.7);
      const emberAlpha = isCooking
        ? (isBurning ? 0.78 + 0.18 * flicker : 0.62 + 0.18 * flicker)
        : (0.44 + 0.1 * flicker);
      const emberGrad = ctx.createRadialGradient(cx, cy - 5.5, 2.5, cx, cy - 5.5, 23);
      if (isBurning) {
        emberGrad.addColorStop(0, 'rgba(254, 202, 202, ' + emberAlpha.toFixed(2) + ')');
        emberGrad.addColorStop(0.45, 'rgba(239, 68, 68, ' + (emberAlpha * 0.9).toFixed(2) + ')');
        emberGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
      } else {
        emberGrad.addColorStop(0, 'rgba(254, 240, 138, ' + (emberAlpha * 0.92).toFixed(2) + ')');
        emberGrad.addColorStop(0.45, 'rgba(251, 146, 60, ' + emberAlpha.toFixed(2) + ')');
        emberGrad.addColorStop(1, 'rgba(194, 65, 12, 0)');
      }
      ctx.fillStyle = emberGrad;
      ctx.fillRect(x + 11.5, y + 11.5, TILE - 23, TILE - 34);

      // Extra hot glowing ember flecks peeking through grate gaps
      const specks = [
        [cx - 11, cy - 11, 3.0],
        [cx + 1, cy - 12, 3.4],
        [cx + 11, cy - 9, 2.8],
        [cx - 6, cy - 1, 3.2],
        [cx + 7, cy - 0.5, 2.9]
      ];
      for (let si = 0; si < specks.length; si++) {
        const [sx, sy, sr] = specks[si];
        const sp = 0.65 + 0.35 * Math.sin(t * (isCooking ? 11 : 4.5) + si * 1.9 + s.col);
        ctx.fillStyle = isBurning
          ? 'rgba(254, 202, 202, ' + (0.68 * sp).toFixed(2) + ')'
          : 'rgba(253, 186, 116, ' + ((isCooking ? 0.85 : 0.62) * sp).toFixed(2) + ')';
        ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Crisp cast-iron grates with bright metallic top sheen highlight
      for (let gx = x + 15.5; gx <= x + TILE - 15.5; gx += 9.2) {
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(gx, y + 11.5); ctx.lineTo(gx, y + TILE - 22.5); ctx.stroke();
        ctx.strokeStyle = '#a1a1aa';
        ctx.lineWidth = 1.45;
        ctx.beginPath(); ctx.moveTo(gx - 0.7, y + 12.2); ctx.lineTo(gx - 0.7, y + TILE - 23.2); ctx.stroke();
      }
      // Metallic crossbar support
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(x + 11.5, cy - 5.5); ctx.lineTo(x + TILE - 11.5, cy - 5.5); ctx.stroke();
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(x + 12, cy - 6.1); ctx.lineTo(x + TILE - 12, cy - 6.1); ctx.stroke();

      // Gentle rising heat/smoke wisps (subtle idle, livelier when cooking)
      ctx.save();
      ctx.strokeStyle = isBurning
        ? 'rgba(254, 202, 202, 0.68)'
        : (isCooking ? 'rgba(254, 243, 199, 0.58)' : 'rgba(226, 232, 240, 0.34)');
      ctx.lineWidth = isCooking ? 1.5 : 1.15;
      ctx.lineCap = 'round';
      const wisps = isCooking ? 3 : 2;
      for (let wi = 0; wi < wisps; wi++) {
        const ox = (wi - (wisps - 1) / 2) * 11;
        const lift = ((t * (isCooking ? 1.25 : 0.65) + wi * 0.42 + s.col * 0.2) % 1) * 11;
        const wx = cx + ox + Math.sin(t * 3.8 + wi * 1.5) * 2.1;
        ctx.globalAlpha = (isCooking ? 0.65 : 0.36) * (1 - lift / 13);
        ctx.beginPath();
        ctx.moveTo(wx, cy - 11 - lift * 0.35);
        ctx.quadraticCurveTo(wx + 2.5, cy - 16 - lift * 0.6, wx - 1.5, cy - 21 - lift * 0.8);
        ctx.stroke();
      }
      ctx.restore();

      if (isCooking) {
        const pulse = (t * (isBurning ? 2.4 : 1.3)) % 1;
        ctx.save();
        ctx.strokeStyle = isBurning
          ? 'rgba(239, 68, 68, ' + ((1 - pulse) * 0.8).toFixed(2) + ')'
          : 'rgba(251, 191, 36, ' + ((1 - pulse) * 0.68).toFixed(2) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 6, 11 + pulse * 14, 8.5 + pulse * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (s.type === 'steam') {
      const isSteaming = s.item === 'milk_cup';
      const isWarm = s.item === 'milk_warm';
      // Round bamboo steamer basket
      ctx.fillStyle = 'rgba(20, 12, 8, 0.25)';
      ctx.beginPath(); ctx.ellipse(cx, cy - 2, 18.5, 14.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c88d4b';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy - 5, 18, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Woven rim band
      ctx.fillStyle = '#e2b274';
      ctx.beginPath(); ctx.ellipse(cx, cy - 7, 16, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Bamboo slats
      ctx.strokeStyle = 'rgba(92, 50, 16, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 7); ctx.lineTo(cx + 12, cy - 7);
      ctx.moveTo(cx - 10, cy - 11.5); ctx.lineTo(cx + 10, cy - 11.5);
      ctx.moveTo(cx - 10, cy - 2.5); ctx.lineTo(cx + 10, cy - 2.5);
      ctx.stroke();
      if (!s.item) {
        ctx.strokeStyle = PROP_OUTLINE;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 5, cy - 7); ctx.lineTo(cx + 5, cy - 7); ctx.stroke();
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx - 4.5, cy - 7); ctx.lineTo(cx + 4.5, cy - 7); ctx.stroke();
        // Matching steam emblem pill so players match [steam] ticket symbol with zero text
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x + TILE - 15, y + TILE - 14, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawBadgeIcon(ctx, 'steam', x + TILE - 15, y + TILE - 14, 12);
      }
      ctx.save();
      ctx.strokeStyle = isSteaming ? 'rgba(255, 253, 245, 0.85)' : 'rgba(255, 251, 235, 0.45)';
      ctx.lineWidth = isSteaming ? 2 : 1.4;
      ctx.lineCap = 'round';
      for (let wi = -1; wi <= 1; wi++) {
        const lift = ((t * (isSteaming ? 1.5 : 0.7) + wi * 0.35 + 1) % 1) * 10;
        const wx = cx + wi * 7 + Math.sin(t * 3 + wi) * 2;
        ctx.globalAlpha = (isSteaming ? 0.85 : 0.42) * (1 - lift / 12);
        ctx.beginPath();
        ctx.moveTo(wx, cy - 13 - lift * 0.4);
        ctx.quadraticCurveTo(wx + 2.5, cy - 17 - lift * 0.6, wx - 1, cy - 21 - lift * 0.8);
        ctx.stroke();
      }
      ctx.restore();
      if (isSteaming || isWarm) {
        const pulse = (t * (isSteaming ? 1.8 : 0.9)) % 1;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 251, 235, ' + ((1 - pulse) * (isSteaming ? 0.8 : 0.45)).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy - 6, 10 + pulse * 13, 8 + pulse * 9, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    } else if (s.type === 'sink') {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 9, y + 10, TILE - 18, TILE - 30, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.roundRect(x + 12, y + 13, TILE - 24, TILE - 36, 4); ctx.fill();
      const waterGrad = ctx.createLinearGradient(x + 12, y + 13, x + TILE - 12, y + TILE - 23);
      waterGrad.addColorStop(0, 'rgba(224, 242, 254, 0.5)');
      waterGrad.addColorStop(1, 'rgba(3, 105, 161, 0.3)');
      ctx.fillStyle = waterGrad;
      ctx.beginPath(); ctx.roundRect(x + 12, y + 13, TILE - 24, TILE - 36, 4); ctx.fill();
      const rWave = (t * 0.7) % 1;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(cx, cy - 5, 4 + rWave * 11, 3 + rWave * 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.arc(cx - 9, cy - 5 + Math.sin(t * 5) * 1.4, 3.2, 0, Math.PI * 2);
      ctx.arc(cx + 9, cy - 9 + Math.cos(t * 6) * 1.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, y + 7); ctx.quadraticCurveTo(cx, y + 16, cx + 6, y + 16); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(cx, y + 7); ctx.quadraticCurveTo(cx, y + 16, cx + 6, y + 16); ctx.stroke();
    } else if (s.type === 'trash') {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 12, y + 9, TILE - 24, TILE - 29, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(x + 15, y + 12, TILE - 30, TILE - 35, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(cx - 7, cy - 8, 14, 4.5, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 6, y + TILE - 24, 12, 2.5);
    } else if (s.type === 'window') {
      const bIdx = s.id === 'win_1' ? 0 : 1;
      const bounceY = Math.sin(game.bellBounce[bIdx] * Math.PI) * 6;
      const winGlow = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, 26);
      winGlow.addColorStop(0, 'rgba(255, 251, 220, 0.5)');
      winGlow.addColorStop(1, 'rgba(252, 211, 77, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 26, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy - 4, 11, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(cx, cy - 5 - bounceY, 9.2, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.roundRect(cx - 2.4, cy - 16.5 - bounceY, 4.8, 3.2, 1.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath(); ctx.ellipse(cx - 3.2, cy - 9.5 - bounceY, 2.2, 1.3, -0.5, 0, Math.PI * 2); ctx.fill();
    }

    // Wordless station icons + compact numeric badges ONLY for PLATES / DIRTY / SINK
    ctx.globalAlpha = 1.0;
    const badgeX = x + TILE - 15;
    const badgeY = y + TILE - 14;
    if (s.type === 'salmon_bin') {
      drawItemIcon('salmon_raw', cx, cy - 3, 24);
    } else if (s.type === 'tuna_bin') {
      drawItemIcon('tuna_raw', cx, cy - 3, 24);
    } else if (s.type === 'herb_bin') {
      drawItemIcon('herb', cx, cy - 3, 24);
    } else if (s.type === 'milk_bin') {
      drawMilkBottleIcon(ctx, cx, cy - 3, 1.08, false);
    } else if (s.type === 'sink') {
      if (s.stackCount > 0) {
        drawItemIcon('plate_dirty', cx, cy - 4, 19);
        if (s.stackCount > 1) drawItemIcon('plate_dirty', cx + 1, cy - 8, 19);
        drawNumericBadge(ctx, s.stackCount, badgeX, badgeY, 'rgba(8, 47, 73, 0.94)', '#bae6fd', 'rgba(56, 189, 248, 0.55)');
      }
    } else if (s.type === 'plate_stack') {
      if (s.stackCount > 0) {
        const layers = Math.min(3, s.stackCount);
        for (let li = 0; li < layers; li++) {
          drawItemIcon('plate_clean', cx, cy - 2 - li * 4, 20);
        }
      }
      drawNumericBadge(ctx, s.stackCount, badgeX, badgeY, '#1e1b18', '#fef9c3', 'rgba(254, 240, 138, 0.55)');
    } else if (s.type === 'plate_return') {
      if (s.stackCount > 0) {
        drawItemIcon('plate_dirty', cx - 1, cy - 3, 19, -0.1);
        if (s.stackCount > 1) drawItemIcon('plate_dirty', cx + 2, cy - 7.5, 19, 0.14);
        ctx.fillStyle = '#a16207';
        ctx.strokeStyle = PROP_OUTLINE;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + TILE - 14, y + 10);
        ctx.quadraticCurveTo(x + TILE - 9, y + 17, x + TILE - 14, y + 19);
        ctx.quadraticCurveTo(x + TILE - 19, y + 17, x + TILE - 14, y + 10);
        ctx.fill(); ctx.stroke();
        drawNumericBadge(ctx, s.stackCount, badgeX, badgeY, 'rgba(69, 26, 3, 0.94)', '#fde68a', 'rgba(251, 191, 36, 0.6)');
      }
    }

    if (s.item) {
      // Soft contact shadow under resting counter item
      ctx.fillStyle = 'rgba(18, 10, 8, 0.28)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      drawItemIcon(s.item, cx, cy - 6, 22);
    }

    if (s.progress > 0 && s.progress < 1) {
      const isRainShield = weather.mode === 'LIGHT_RAIN' && (s.type === 'grill' || s.type === 'steam');
      ctx.strokeStyle = isRainShield ? 'rgba(14, 116, 144, 0.55)' : 'rgba(0,0,0,0.45)';
      ctx.lineWidth = isRainShield ? 5.2 : 4;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = isRainShield ? '#38bdf8' : '#10b981';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.progress); ctx.stroke();
    }

    if (s.type === 'grill' && s.item === 'salmon_grilled' && s.burnProgress > 0) {
      const isRainShield = weather.mode === 'LIGHT_RAIN';
      const bw = TILE - 18;
      const bx = x + 9;
      const by = y + 3;
      ctx.fillStyle = isRainShield ? 'rgba(14, 116, 144, 0.7)' : 'rgba(15, 10, 20, 0.65)';
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 5, 3); ctx.fill();
      ctx.fillStyle = isRainShield ? '#38bdf8' : (s.burnProgress > 0.55 ? '#ef4444' : '#f59e0b');
      ctx.beginPath(); ctx.roundRect(bx, by, Math.max(2, bw * Math.min(1, s.burnProgress)), 5, 3); ctx.fill();
    }

    if (s.type === 'grill' && !s.item) {
      // Matching flame emblem pill so players match [flame] ticket symbol with zero text
      ctx.fillStyle = 'rgba(28, 12, 10, 0.86)';
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x + TILE - 15, y + TILE - 14, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawBadgeIcon(ctx, 'flame', x + TILE - 15, y + TILE - 14, 12.5);
    }

    if (s.type === 'grill' && s.onFire) {
      const f = Math.sin(t * 18 + s.col) * 3;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
      ctx.beginPath(); ctx.ellipse(cx, cy - 2, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 6);
      ctx.quadraticCurveTo(cx - 18, cy - 12 + f, cx - 5, cy - 22 - f);
      ctx.quadraticCurveTo(cx, cy - 10, cx + 6, cy - 26 + f);
      ctx.quadraticCurveTo(cx + 18, cy - 12 - f, cx + 16, cy + 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 4);
      ctx.quadraticCurveTo(cx, cy - 14 + f, cx + 8, cy + 4);
      ctx.closePath(); ctx.fill();
      // Pulsing circular extinguish badge
      const ep = 0.8 + 0.2 * Math.sin(t * 10);
      ctx.globalAlpha = ep;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, y - 6, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawBadgeIcon(ctx, 'extinguish', cx, y - 6, 15);
      ctx.restore();
    } else if (s.type === 'grill' && s.burnProgress > 0.35 && Math.floor(t * 10) % 2 === 0) {
      const iconKey = weather.mode === 'LIGHT_RAIN' ? 'water' : 'warn_flame';
      ctx.fillStyle = weather.mode === 'LIGHT_RAIN' ? 'rgba(8, 47, 73, 0.9)' : 'rgba(69, 10, 10, 0.9)';
      ctx.strokeStyle = weather.mode === 'LIGHT_RAIN' ? '#38bdf8' : '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, y - 6, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawBadgeIcon(ctx, iconKey, cx, y - 6, 14);
    } else if ((s.type === 'grill' && s.item === 'salmon_grilled' && s.burnProgress <= 0.35) || (s.type === 'steam' && s.item === 'milk_warm')) {
      // Crisp green ready check micro-badge
      ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x + TILE - 15, y + TILE - 14, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawBadgeIcon(ctx, 'check', x + TILE - 15, y + TILE - 14, 12);
    }

    // Crisp warm cream/gold pulsing pre-interaction highlight (no expensive shadowBlur per frame)
    if (s === targetS) {
      const pulse = 0.72 + 0.28 * Math.sin(t * 7);
      ctx.save();
      ctx.globalAlpha = 1.0;
      // Soft outer halo stroke
      ctx.strokeStyle = 'rgba(253, 224, 71, ' + (0.28 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.roundRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1 + skirtExt, 10);
      ctx.stroke();
      // Crisp cream-gold inner highlight
      ctx.strokeStyle = 'rgba(254, 243, 199, ' + (0.86 + 0.14 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, TILE - 2, TILE - 2 + skirtExt, 9);
      ctx.stroke();
      // Subtle crisp corner ticks
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      const tk = 9;
      ctx.beginPath();
      ctx.moveTo(x - 1, y + tk); ctx.lineTo(x - 1, y + 3); ctx.lineTo(x + tk, y - 1);
      ctx.moveTo(x + TILE - tk, y - 1); ctx.lineTo(x + TILE + 1, y + 3); ctx.lineTo(x + TILE + 1, y + tk);
      ctx.stroke();
      ctx.restore();
    }

    if (game.nappingCatStationId && game.nappingCatStationId === s.id) {
      drawNappingCat(ctx, s, t, Boolean(game.nappingCatTwitch));
    }

    ctx.restore();
  }
}

export function drawChopPrompts() {
  if (game.state !== 'PLAYING') return;
  const ctx = dom.ctx;
  const t = game.totalTime;
  const myChef = game.chefs[game.activeChefIdx];
  const targetS = myChef ? findTargetStation(myChef) : null;

  for (const s of game.stations) {
    if (s.type !== 'chop' || (s.item !== 'salmon_raw' && s.item !== 'tuna_raw') || s.progress >= 1) continue;
    const cx = s.x + TILE / 2;
    const isTargetedChop = s === targetS;
    const tp = 0.8 + 0.2 * Math.sin(t * 9);
    const chopBob = Math.abs(Math.sin(t * 8.5)) * 4;
    const ty = s.y + 6 - chopBob;
    ctx.save();
    ctx.globalAlpha = isTargetedChop ? 1.0 : tp * 0.94;
    ctx.fillStyle = isTargetedChop ? 'rgba(250, 204, 21, 0.98)' : 'rgba(20, 14, 26, 0.92)';
    ctx.strokeStyle = isTargetedChop ? '#1E1B18' : '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, ty, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawBadgeIcon(ctx, 'knife', cx, ty, 15);
    ctx.restore();
  }
}

export function drawStringLights(visLeft = 0, visRight = WORLD_W) {
  const ctx = dom.ctx;
  const theme = getActiveTheme();
  const tid = theme.id;
  const t = game.totalTime;
  const isWind = weather.mode === 'WIND_GUST';
  ctx.save();
  const swayAmp = isWind ? 9.5 : 3.8;
  const swayFreq = isWind ? 2.6 : 1.15;
  const windBias = isWind ? weather.windDir * 5.5 : 0;
  const sway = Math.sin(t * swayFreq) * swayAmp + Math.sin(t * (swayFreq * 1.8)) * (isWind ? 2.8 : 1.1) + windBias * 0.4;
  const sagY = 23 + sway * 0.65;

  const spanStart = Math.min(0, visLeft) - 24;
  const spanEnd = Math.max(WORLD_W, visRight) + 24;
  const segW = WORLD_W / 8;
  const firstAnchor = Math.floor(spanStart / WORLD_W) * WORLD_W;

  if (drawExtraOverhead(ctx, tid, spanStart, spanEnd, firstAnchor, t, sway, windBias)) {
    ctx.restore();
    return;
  }

  if (tid === 'neon_express') {
    // Sleek overhead bento-train light rail with calm cyan, magenta & amber accent nodes
    ctx.fillStyle = 'rgba(15, 13, 28, 0.82)';
    ctx.fillRect(spanStart, 0, spanEnd - spanStart, 6.5);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(spanStart, 6.5); ctx.lineTo(spanEnd, 6.5); ctx.stroke();
    const cols = ['#22d3ee', '#ec4899', '#fbbf24'];
    for (let lx = firstAnchor; lx < spanEnd; lx += 102) {
      for (let i = 0; i < 3; i++) {
        const bx = lx + 26 + i * 34;
        if (bx < spanStart - 30 || bx > spanEnd + 30) continue;
        const c = cols[i % 3];
        const pulse = 0.72 + 0.28 * Math.sin(t * 2.1 + bx * 0.04);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.26 * pulse;
        const ng = ctx.createRadialGradient(bx, 7, 1, bx, 7, 26);
        ng.addColorStop(0, c);
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(bx, 7, 26, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.roundRect(bx - 10, 4.5, 20, 3.5, 2); ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  for (let ax = firstAnchor; ax < spanEnd; ax += WORLD_W) {
    const x0 = ax;
    const x1 = ax + WORLD_W;
    const midX = (x0 + x1) / 2 + windBias;
    const yL = tid === 'rainy_alley' ? 2.5 : 5.5;
    const yR = tid === 'rainy_alley' ? 3.5 : 7;
    const curSag = tid === 'rainy_alley' ? 11 + sway * 0.3 : sagY;

    // Soft shadow cord slightly below wire
    ctx.strokeStyle = 'rgba(16, 12, 28, 0.25)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, yL + 2.5);
    ctx.quadraticCurveTo(midX, curSag + 2.5, x1, yR + 2.5);
    ctx.stroke();

    // Main festoon/pennant cord
    ctx.strokeStyle = tid === 'harbor' ? 'rgba(66, 38, 22, 0.72)' : 'rgba(28, 19, 38, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, yL);
    ctx.quadraticCurveTo(midX, curSag, x1, yR);
    ctx.stroke();

    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      const bx = x0 + WORLD_W * u + 2 * (1 - u) * u * windBias;
      if (bx < spanStart - 40 || bx > spanEnd + 40) continue;
      const by = (1 - u) * (1 - u) * yL + 2 * (1 - u) * u * curSag + u * u * yR;
      const pulse = 0.88 + 0.12 * Math.sin(t * 2.3 + (ax / segW + i) * 1.1);

      if (tid === 'rainy_alley') {
        // Warm glowing paper izakaya lanterns tucked cleanly along the upper courtyard eave
        const lSway = Math.sin(t * (isWind ? 3.2 : 1.6) + i * 1.3) * (isWind ? 0.2 : 0.06);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(lSway);
        ctx.globalCompositeOperation = 'lighter';
        const halo = ctx.createRadialGradient(0, 6.5, 1.5, 0, 6.5, 28 * pulse);
        halo.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
        halo.addColorStop(0.55, 'rgba(234, 88, 12, 0.12)');
        halo.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(0, 6.5, 28 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(lSway);
        ctx.fillStyle = '#1f1618';
        ctx.fillRect(-3.6, -0.5, 7.2, 2.2);
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#ef4444';
        ctx.strokeStyle = '#1E1B18';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(0, 6.6, 5.8, 6.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.52)';
        ctx.beginPath(); ctx.ellipse(-1.2, 5.8, 2.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1f1618';
        ctx.fillRect(-3.4, 11.8, 6.8, 2);
        ctx.restore();
      } else if (tid === 'harbor') {
        // Colorful swaying nautical pennant flags
        const fColors = ['#ef4444', '#fbbf24', '#06b6d4', '#f8fafc', '#f97316'];
        const col = fColors[(i + Math.round(ax / WORLD_W)) % fColors.length];
        const flutter = Math.sin(t * (isWind ? 5.2 : 2.6) + i * 1.4) * (isWind ? 5 : 2.2);
        ctx.save();
        ctx.fillStyle = col;
        ctx.strokeStyle = '#1E1B18';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(bx - 8.5, by);
        ctx.lineTo(bx + 8.5, by);
        ctx.lineTo(bx + flutter, by + 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        // Classic Twilight Rooftop warm festoon string bulbs
        ctx.fillStyle = '#251d36';
        ctx.fillRect(bx - 2, by - 1, 4, 4);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const outer = ctx.createRadialGradient(bx, by + 4, 2, bx, by + 4, 42 * pulse);
        outer.addColorStop(0, 'rgba(255, 214, 128, 0.28)');
        outer.addColorStop(0.55, 'rgba(245, 158, 11, 0.1)');
        outer.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = outer;
        ctx.beginPath(); ctx.arc(bx, by + 4, 42 * pulse, 0, Math.PI * 2); ctx.fill();

        const g = ctx.createRadialGradient(bx, by + 3, 1, bx, by + 3, 15 * pulse);
        g.addColorStop(0, 'rgba(255, 249, 220, 0.96)');
        g.addColorStop(0.45, 'rgba(252, 211, 77, 0.65)');
        g.addColorStop(1, 'rgba(252, 211, 77, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bx, by + 3, 15 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(bx, by + 3.2, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// =========================================================================
// ROOFTOP WEATHER EFFECTS & COMPACT HUD INDICATOR (CAPPED FOR 60FPS)
// =========================================================================
export function drawWeatherEffects(visLeft = 0, visRight = WORLD_W, visTop = 0, visBot = WORLD_H) {
  if (weather.mode === 'CLEAR') return;
  const ctx = dom.ctx;
  const fade = Math.min(1, weather.timer / 1.5, (weather.duration - weather.timer + 0.01) / 1.0);
  if (fade <= 0.02) return;

  ctx.save();
  if (weather.mode === 'WIND_GUST') {
    // Diagonal translucent wind streaks
    ctx.strokeStyle = 'rgba(226, 232, 240, ' + (0.34 * fade).toFixed(2) + ')';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const s of weather.streaks) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.len * weather.windDir, s.y + s.len * 0.14);
      ctx.stroke();
    }
    // Tumbling rooftop leaves
    ctx.globalAlpha = 0.85 * fade;
    for (const lv of weather.leaves) {
      ctx.save();
      ctx.translate(lv.x, lv.y);
      ctx.rotate(lv.rot);
      ctx.fillStyle = lv.color;
      ctx.beginPath(); ctx.ellipse(0, 0, lv.sz, lv.sz * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (weather.mode === 'LIGHT_RAIN') {
    // Soft cool twilight drizzle tint across the entire viewport
    const rl = Math.min(0, visLeft);
    const rt = Math.min(0, visTop);
    const rw = Math.max(WORLD_W, visRight) - rl;
    const rh = Math.max(WORLD_H, visBot) - rt;
    ctx.fillStyle = 'rgba(56, 100, 150, ' + (0.1 * fade).toFixed(2) + ')';
    ctx.fillRect(rl, rt, rw, rh);

    // Expanding deck splash rings
    ctx.strokeStyle = 'rgba(186, 230, 253, ' + (0.45 * fade).toFixed(2) + ')';
    ctx.lineWidth = 1.2;
    for (const sp of weather.splashes) {
      const k = 1 - sp.life / sp.maxLife;
      ctx.globalAlpha = (1 - k) * 0.55 * fade;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 2 + k * 9, 1 + k * 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp diagonal raindrops
    ctx.globalAlpha = 0.52 * fade;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.25;
    for (const d of weather.drops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + d.len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawWeatherIndicator() {
  if (weather.mode === 'CLEAR' || game.state !== 'PLAYING') return;
  const ctx = dom.ctx;
  const isWind = weather.mode === 'WIND_GUST';
  const secs = Math.max(1, Math.ceil(weather.timer));
  const arrow = weather.windDir > 0 ? '→' : '←';
  const label = isWind ? (arrow + ' ' + secs) : String(secs);

  ctx.save();
  ctx.font = '800 11px "Nunito", sans-serif';
  const tw = ctx.measureText(label).width + 32;
  const bx = WORLD_W - tw - 12;
  const by = 8;
  ctx.fillStyle = 'rgba(19, 17, 38, 0.88)';
  ctx.strokeStyle = isWind ? '#fcd34d' : '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 22, 999);
  ctx.fill(); ctx.stroke();

  if (isWind) {
    drawBadgeIcon(ctx, 'steam', bx + 13, by + 11, 13);
  } else {
    drawBadgeIcon(ctx, 'water', bx + 13, by + 11, 13);
  }

  ctx.fillStyle = isWind ? '#fef08a' : '#bae6fd';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + 23, by + 11.5);
  ctx.restore();
}

// =========================================================================
// 2.5D MASKED BANDIT RACCOON THIEF
// =========================================================================
function drawSingleRaccoon(rc) {
  if (!rc || !rc.active) return;
  const ctx = dom.ctx;
  const t = game.totalTime;

  // Telegraph / Decoy Peek: glowing sneaky eye-glint + shaking edge bush/ledge
  if (rc.phase === 'TELEGRAPH' || rc.phase === 'DECOY_PEEK') {
    const gx = Math.max(24, Math.min(WORLD_W - 24, rc.entryX || rc.x));
    const gy = Math.max(FLOOR_TOP_Y + 18, Math.min(FLOOR_BOT_Y - 18, rc.entryY || rc.y));
    const shake = Math.sin(t * 26) * 2.5;
    const pulse = 0.7 + 0.3 * Math.sin(t * 14);
    ctx.save();
    ctx.translate(gx + shake, gy);
    // Shaking dark foliage / ledge shadow
    ctx.fillStyle = rc.phase === 'DECOY_PEEK' ? 'rgba(30, 41, 59, 0.78)' : 'rgba(20, 24, 34, 0.88)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glowing amber bandit eyes peeking out
    ctx.fillStyle = 'rgba(253, 224, 71, ' + pulse.toFixed(2) + ')';
    ctx.beginPath(); ctx.ellipse(-5, -1, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.ellipse(5, -1, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(-5, -1, 1.1, 0, Math.PI * 2); ctx.arc(5, -1, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 10px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(rc.phase === 'DECOY_PEEK' ? '?' : '!', 0, -18);
    ctx.restore();
    return;
  }

  const isStealing = rc.phase === 'STEALING';
  const isBribed = rc.phase === 'BRIBED';
  const isEscape = rc.phase === 'ESCAPE';
  const isScared = rc.scared;
  const tiptoe = Math.sin((rc.animT || 0) * (isScared ? 24 : (isEscape ? 18 : 12)));
  const bobY = (isStealing ? Math.sin(t * 9) * 1.4 : (isBribed ? Math.abs(Math.sin(t * 10)) * -1.8 : Math.abs(tiptoe) * -2.8)) - (rc.hopZ || 0);
  const outline = '#231a18';
  const faceDir = (rc.facingX || 1) >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(rc.x, rc.y);

  // Soft ambient ground shadow
  ctx.fillStyle = 'rgba(12, 8, 22, 0.3)';
  ctx.beginPath(); ctx.ellipse(1, 16, 17.5, 7.2, 0, 0, Math.PI * 2); ctx.fill();

  ctx.translate(0, bobY);
  if (isScared) ctx.scale(1.08, 0.94);

  // Fluffy striped bushy tail swaying behind
  const tailSide = -faceDir;
  const tailWag = Math.sin(t * (isScared ? 18 : (isBribed ? 11 : 7))) * 4;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tailSide * 7, 8);
  ctx.quadraticCurveTo(tailSide * 22, 4 + tailWag, tailSide * 23, -8 + tailWag * 0.6);
  ctx.strokeStyle = outline; ctx.lineWidth = 10.5; ctx.stroke();
  ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#374151'; ctx.lineWidth = 4.2; ctx.setLineDash([4.2, 4.5]); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Sneaky alternating tiptoe paws
  ctx.fillStyle = '#374151'; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
  const lfY = 12 + (isStealing || isBribed ? 0 : Math.max(0, tiptoe) * -3.5);
  const rfY = 12 + (isStealing || isBribed ? 0 : Math.max(0, -tiptoe) * -3.5);
  ctx.beginPath(); ctx.ellipse(-5.5, lfY, 4.2, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(5.5, rfY, 4.2, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Plump grey-taupe bandit body + creamy tummy
  ctx.fillStyle = '#6b7280'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 5, 11.5, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d1d5db';
  ctx.beginPath(); ctx.ellipse(0, 6.5, 6.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  // Ears + head
  ctx.save();
  ctx.translate(0, -8);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#6b7280'; ctx.strokeStyle = outline; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.ellipse(s * 9.5, -8.5, 4.6, 5.2, s * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f3f4f6';
    ctx.beginPath(); ctx.ellipse(s * 9.5, -8.2, 2.3, 2.8, s * 0.25, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#9ca3af'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Charcoal bandit mask
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(-5.5, -0.5, 5.8, 3.8, -0.15, 0, Math.PI * 2);
  ctx.ellipse(5.5, -0.5, 5.8, 3.8, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (happy squint when bribed munching!)
  if (isBribed) {
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-5.2, 0.2, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.moveTo(7.4, -0.2); ctx.arc(5.2, 0.2, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = isScared ? '#fef08a' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(-5.2 + faceDir * 0.7, -0.6, isScared ? 2.6 : 2.1, 0, Math.PI * 2);
    ctx.arc(5.2 + faceDir * 0.7, -0.6, isScared ? 2.6 : 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-5.0 + faceDir * 1.0, -0.5, 1.0, 0, Math.PI * 2);
    ctx.arc(5.4 + faceDir * 1.0, -0.5, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5.7 + faceDir * 0.7, -1.4, 0.8, 0, Math.PI * 2);
    ctx.arc(4.7 + faceDir * 0.7, -1.4, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Muzzle & nose
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath(); ctx.ellipse(0, 4.2, 4.8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath(); ctx.ellipse(0, 2.8, 2.0, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Status badge / progress ring / 1-2 scuff hint
  const wy = -29 + Math.sin(t * 9) * 1.8;
  if (isBribed) {
    const pct = Math.max(0, Math.min(1, (rc.bribeTimer || 0) / 5.5));
    ctx.strokeStyle = 'rgba(0,0,0,0.48)'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, wy, 9.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, wy, 9.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('♥', 0, wy + 0.5);
  } else if (isEscape && rc.stolenItem && !isScared) {
    // Recoverable ~3s escape countdown bar!
    const pct = Math.max(0, Math.min(1, 1 - (rc.escapeTimer || 0) / (rc.escapeDuration || 3.0)));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath(); ctx.roundRect(-20, -48, 40, 7, 3.5); ctx.fill();
    ctx.fillStyle = pct < 0.35 ? '#ef4444' : '#fbbf24';
    ctx.beginPath(); ctx.roundRect(-18.5, -46.5, Math.max(2, 37 * pct), 4, 2); ctx.fill();
  } else if (!isScared && !isEscape) {
    if (isStealing) {
      const pct = Math.min(1, (rc.stealTimer || 0) / (rc.stealDuration || 2.5));
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, wy, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, wy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
    }
    ctx.fillStyle = isStealing ? '#ef4444' : '#f59e0b';
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, wy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, wy + 0.5);
  } else if (isScared) {
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!!', 0, -28);
  }

  // Crisp 1/2 scuff badge when player taps ACT once next to raccoon
  if (!isScared && !isBribed && (rc.scuffCount || 0) === 1) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(-14, 19, 28, 12, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 8px "Nunito", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('1/2', 0, 25.2);
  }

  ctx.restore();

  if (rc.stolenItem) {
    drawItemIcon(rc.stolenItem, rc.x, rc.y - 25 + bobY * 0.5, 20);
  } else if (isBribed && rc.bribeItem) {
    drawItemIcon(rc.bribeItem, rc.x + faceDir * 9, rc.y + 4 + bobY * 0.3, 14);
  }
}

export function drawRaccoon() {
  const list = Array.isArray(game.raccoons) && game.raccoons.length > 0 ? game.raccoons : [raccoon];
  for (const rc of list) drawSingleRaccoon(rc);
}
