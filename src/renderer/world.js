// =========================================================================
// v2 WORLD RENDERER: 4-NEIGHBOR AUTO-TILED CONNECTED COUNTERS,
// ZONE-CODED FLOOR MATS, DIRECTIONAL CAST SHADOWS & SLEEPING PROP
// Zero per-frame ctx.shadowBlur; static layers baked to offscreen canvas.
// =========================================================================
import { TILE, COLS, ROWS, SKY_H, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, WORLD_H, rowToY } from '../levels.js';

export const PROP_OUTLINE = '#1E1B18';

// 4-neighbor cardinal bitmask
export const N_BIT = 1;
export const E_BIT = 2;
export const S_BIT = 4;
export const W_BIT = 8;

const worldCache = {
  key: '',
  stationCanvas: null,
  floorMatCanvas: null
};

export function invalidateWorldRendererCache() {
  worldCache.key = '';
  worldCache.stationCanvas = null;
  worldCache.floorMatCanvas = null;
}

export function buildAutoTileGrid(stations, gType) {
  const isSplitEdge = gType === 'barges' || gType === 'truck_gap';
  const isBoatEdge = gType === 'boats';
  const map = new Map();
  const key = (c, r) => c + ',' + r;

  // Perimeter structural corner caps join seamlessly with touching stations
  if (!isSplitEdge) {
    if (!isBoatEdge) {
      map.set(key(0, 1), { col: 0, row: 1, type: 'corner_cap', isCap: true });
      map.set(key(0, ROWS - 1), { col: 0, row: ROWS - 1, type: 'corner_cap', isCap: true });
    }
    map.set(key(COLS - 1, 1), { col: COLS - 1, row: 1, type: 'corner_cap', isCap: true });
    map.set(key(COLS - 1, ROWS - 1), { col: COLS - 1, row: ROWS - 1, type: 'corner_cap', isCap: true });
  }

  for (const s of stations) {
    if (s.bargeSide || s.truckSide || s.isCart || s.isLazySlot) continue;
    map.set(key(s.col, s.row), s);
  }
  return map;
}

export function getNeighborMask(tileMap, col, row) {
  let mask = 0;
  if (tileMap.has(col + ',' + (row - 1))) mask |= N_BIT;
  if (tileMap.has((col + 1) + ',' + row)) mask |= E_BIT;
  if (tileMap.has(col + ',' + (row + 1))) mask |= S_BIT;
  if (tileMap.has((col - 1) + ',' + row)) mask |= W_BIT;
  return mask;
}

export function getAutoTileSlabColors(theme, sType) {
  const isNeon = theme.id === 'neon_express';
  const isStainless = isNeon || theme.id === 'subway_diner' || theme.id === 'diner';
  if (sType === 'window') {
    return {
      top0: '#fde68a', top1: '#d97706',
      skirt0: '#78350f', skirt1: '#451a03',
      trim: '#fbbf24', bevel: 'rgba(255, 251, 235, 0.7)',
      isWood: false
    };
  }
  if (sType === 'grill') {
    return {
      top0: '#57534e', top1: '#292524',
      skirt0: '#3f2e28', skirt1: '#1c1512',
      trim: '#ea580c', bevel: 'rgba(255, 220, 185, 0.25)',
      isWood: false
    };
  }
  if (sType === 'sink') {
    return {
      top0: '#94a3b8', top1: '#475569',
      skirt0: '#334155', skirt1: '#1e293b',
      trim: '#38bdf8', bevel: 'rgba(224, 242, 254, 0.45)',
      isWood: false
    };
  }
  if (isStainless) {
    return {
      top0: '#cbd5e1', top1: '#64748b',
      skirt0: '#334155', skirt1: '#0f172a',
      trim: isNeon ? '#22d3ee' : '#e2e8f0',
      bevel: 'rgba(248, 250, 252, 0.55)',
      isWood: false
    };
  }
  if (theme.id === 'rainy_alley') {
    return {
      top0: '#a8b0bc', top1: '#687382',
      skirt0: '#3b4252', skirt1: '#252a36',
      trim: '#94a3b8', bevel: 'rgba(226, 232, 240, 0.35)',
      isWood: false
    };
  }
  return {
    top0: theme.counterTop || '#e8c391',
    top1: theme.counterMid || '#c48f54',
    skirt0: theme.counterSkirt || '#6b4226',
    skirt1: theme.counterDark || '#3e2414',
    trim: theme.counterTrim || '#d9a066',
    bevel: 'rgba(255, 248, 230, 0.42)',
    isWood: true
  };
}

/**
 * Compute convex corner radii ONLY where both touching cardinal edges are exposed.
 */
function cornerRadii(mask, r) {
  const tl = !(mask & N_BIT) && !(mask & W_BIT) ? r : 0;
  const tr = !(mask & N_BIT) && !(mask & E_BIT) ? r : 0;
  const br = !(mask & S_BIT) && !(mask & E_BIT) ? r : 0;
  const bl = !(mask & S_BIT) && !(mask & W_BIT) ? r : 0;
  return [tl, tr, br, bl];
}

/**
 * Paint one auto-tiled connected counter slab.
 * Touching tiles overlap by 0.5px with NO internal divider stroke so they read
 * as one sculpted Overcooked-style countertop island or perimeter wrap.
 */
export function drawAutoTiledSlab(ctx, tile, mask, theme, opts = {}) {
  const x = tile.col * TILE;
  const y = rowToY(tile.row);
  const hasN = (mask & N_BIT) !== 0;
  const hasE = (mask & E_BIT) !== 0;
  const hasS = (mask & S_BIT) !== 0;
  const hasW = (mask & W_BIT) !== 0;
  const r = Math.round(TILE * 0.16);
  const skirtH = hasS ? 0 : 16;
  const slabInsetTop = 0;
  const topY = y;
  const topH = TILE - slabInsetTop - skirtH;
  const padE = hasE ? 0.6 : 0;
  const padW = hasW ? 0.6 : 0;
  const padN = hasN ? 0.6 : 0;
  const padS = hasS ? 0.6 : 0;

  const col = getAutoTileSlabColors(theme, tile.type);
  const radii = cornerRadii(mask, r);

  // Directional soft-edged drop shadow (top-left light -> SE shadow)
  if (!opts.skipShadow && (!hasS || !hasE)) {
    ctx.fillStyle = 'rgba(15, 16, 30, 0.28)';
    if (!hasS) {
      ctx.beginPath();
      ctx.roundRect(x + (hasW ? 0 : 4), y + TILE - 4, TILE + (hasE ? 1 : 2) - (hasW ? 0 : 2), 13, [0, 0, hasE ? 0 : 8, hasW ? 0 : 8]);
      ctx.fill();
    }
    if (!hasE) {
      ctx.beginPath();
      ctx.roundRect(x + TILE - 3, topY + 6, 8, TILE - 6 - slabInsetTop + (hasS ? 2 : 5), [0, hasN ? 0 : 6, hasS ? 0 : 6, 0]);
      ctx.fill();
    }
  }

  // Front cabinet skirt ONLY when south neighbor is empty (S === 0)
  if (!hasS) {
    const skGrad = ctx.createLinearGradient(0, y + TILE - skirtH, 0, y + TILE);
    skGrad.addColorStop(0, col.skirt0);
    skGrad.addColorStop(1, col.skirt1);
    ctx.fillStyle = skGrad;
    ctx.beginPath();
    ctx.roundRect(x - padW, y + TILE - skirtH - 2, TILE + padW + padE, skirtH + 2, [0, 0, hasE ? 0 : r * 0.75, hasW ? 0 : r * 0.75]);
    ctx.fill();

    // Subtle recessed cabinet panel detail on plain/counter/chop tiles
    if (tile.type === 'counter' || tile.type === 'chop' || tile.type === 'corner_cap') {
      ctx.fillStyle = 'rgba(14, 10, 12, 0.24)';
      ctx.fillRect(x + 8, y + TILE - skirtH + 3, TILE - 16, Math.max(4, skirtH - 7));
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + TILE - skirtH + 3.5);
      ctx.lineTo(x + TILE - 9, y + TILE - skirtH + 3.5);
      ctx.stroke();
    }
    // Crisp trim strip separating countertop overhang from skirt
    ctx.fillStyle = col.trim;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x - padW, y + TILE - skirtH - 1, TILE + padW + padE, 2.2);
    ctx.globalAlpha = 1.0;
  }

  // Continuous countertop slab fill
  const topGrad = ctx.createLinearGradient(0, topY, 0, topY + topH);
  topGrad.addColorStop(0, col.top0);
  topGrad.addColorStop(1, col.top1);
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(x - padW, topY - padN, TILE + padW + padE, topH + padN + padS, hasS ? [radii[0], radii[1], 0, 0] : [radii[0], radii[1], 0, 0]);
  ctx.fill();

  // Subtle wood grain lines crossing seamlessly across connected horizontal neighbors
  if (col.isWood) {
    const seed = (tile.row * 11 + tile.col * 7) % 5;
    ctx.strokeStyle = 'rgba(62, 34, 18, 0.16)';
    ctx.lineWidth = 1;
    for (let gy = 14; gy < topH - 6; gy += 13) {
      ctx.beginPath();
      ctx.moveTo(x - (hasW ? 1 : -5), topY + gy);
      ctx.quadraticCurveTo(x + TILE * 0.5, topY + gy + (seed % 2 === 0 ? -1.4 : 1.4), x + TILE + (hasE ? 1 : -5), topY + gy);
      ctx.stroke();
    }
  } else if (theme.id === 'neon_express' || theme.id === 'subway_diner') {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 6, topY + 14); ctx.lineTo(x + TILE - 6, topY + 14);
    ctx.moveTo(x + 6, topY + 30); ctx.lineTo(x + TILE - 6, topY + 30);
    ctx.stroke();
  }

  // Exposed N / W bevel highlights for crisp sculptural depth
  ctx.strokeStyle = col.bevel;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  if (!hasN) {
    ctx.beginPath();
    ctx.moveTo(x + (hasW ? 0 : r * 0.8), topY + 1.8);
    ctx.lineTo(x + TILE - (hasE ? 0 : r * 0.8), topY + 1.8);
    ctx.stroke();
  }
  if (!hasW) {
    ctx.beginPath();
    ctx.moveTo(x + 1.8, topY + (hasN ? 0 : r * 0.8));
    ctx.lineTo(x + 1.8, y + TILE - (hasS ? 0 : skirtH + 2));
    ctx.stroke();
  }

  // Distinct outer #1E1B18 outline drawn ONLY on exposed edges (bit === 0)
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (!hasN) {
    ctx.moveTo(x + (hasW ? 0 : r * 0.6), topY + 0.8);
    ctx.lineTo(x + TILE - (hasE ? 0 : r * 0.6), topY + 0.8);
  }
  if (!hasS) {
    ctx.moveTo(x + (hasW ? 0 : r * 0.5), y + TILE - 0.8);
    ctx.lineTo(x + TILE - (hasE ? 0 : r * 0.5), y + TILE - 0.8);
    // Soft overhang edge separating slab top from vertical skirt
    ctx.moveTo(x + (hasW ? 0 : 1.5), y + TILE - skirtH - 1.2);
    ctx.lineTo(x + TILE - (hasE ? 0 : 1.5), y + TILE - skirtH - 1.2);
  }
  if (!hasW) {
    ctx.moveTo(x + 0.8, topY + (hasN ? 0 : r * 0.6));
    ctx.lineTo(x + 0.8, y + TILE - (hasS ? 0 : r * 0.5));
  }
  if (!hasE) {
    ctx.moveTo(x + TILE - 0.8, topY + (hasN ? 0 : r * 0.6));
    ctx.lineTo(x + TILE - 0.8, y + TILE - (hasS ? 0 : r * 0.5));
  }
  ctx.stroke();

  // Inner subtle joint bevel for concave inner corners where diagonal void meets
  if (tile.type === 'window') {
    // Gleaming pass-through counter threshold bar
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.fillRect(x + 6, topY + 6, TILE - 12, topH - 14);
  }
}

/**
 * Bake subtle zone-coded floor mats into the deck cache so players navigate by sight.
 */
export function drawZoneFloorMats(ctx, stations) {
  ctx.save();
  for (const s of stations) {
    const x = s.x, y = s.y;
    const isTop = s.row === 1;
    const isBot = s.row === ROWS - 1;
    const isLeft = s.col === 0;
    const isRight = s.col === COLS - 1;

    if (s.type === 'grill' || s.type === 'steam') {
      const mx = isRight ? x - 20 : (isLeft ? x + TILE + 2 : x + 8);
      const my = isRight || isLeft ? y + 10 : (isTop ? y + TILE + 2 : y - 20);
      const mw = isRight || isLeft ? 18 : TILE - 16;
      const mh = isRight || isLeft ? TILE - 20 : 18;
      ctx.fillStyle = 'rgba(30, 27, 24, 0.36)';
      ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 5); ctx.fill();
      ctx.strokeStyle = s.type === 'grill' ? 'rgba(249, 115, 22, 0.25)' : 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (s.type === 'sink') {
      const mx = x + 8;
      const my = isTop ? y + TILE + 7 : y - 22;
      ctx.fillStyle = 'rgba(12, 74, 110, 0.34)';
      ctx.beginPath(); ctx.roundRect(mx, my, TILE - 16, 15, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (s.type === 'chop') {
      const mx = x + 10;
      const my = isBot ? y - 16 : y + TILE + 3;
      ctx.fillStyle = 'rgba(245, 208, 155, 0.14)';
      ctx.beginPath(); ctx.roundRect(mx, my, TILE - 20, 13, 4); ctx.fill();
    } else if (s.type === 'window') {
      const mx = x + 6;
      const my = isTop ? y + TILE + 6 : y - 12;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath(); ctx.roundRect(mx, my, TILE - 12, 9, 3); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw compact numeric badge pill (ONLY for PLATES, DIRTY, SINK stacks).
 */
export function drawNumericBadge(ctx, count, bx, by, bg = '#1e1b18', fg = '#fef9c3', border = 'rgba(254, 240, 138, 0.5)') {
  const label = '×' + count;
  ctx.save();
  ctx.font = '800 10px "Nunito", "Fredoka", sans-serif';
  const tw = ctx.measureText(label).width;
  const pw = Math.max(20, tw + 9);
  const ph = 14;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(bx - pw / 2, by - ph / 2, pw, ph, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx, by + 0.5);
  ctx.restore();
}

/**
 * Render cute harmless sleeping Roomba charging-dock prop on Shift 1 at (0, 5).
 * Non-colliding decorative nod; active Roomba runs strictly in Shift 5 ONLY.
 */
export function drawSleepingRoombaDock(ctx, col, row, t) {
  const x = col * TILE;
  const y = rowToY(row);
  const cx = x + TILE / 2;
  const cy = y + TILE / 2 - 4;
  const breath = 0.5 + 0.5 * Math.sin(t * 1.9);

  ctx.save();
  // Charging pad base
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(cx - 22, cy - 16, 44, 30, 8); ctx.fill(); ctx.stroke();
  // Tiny dock LED strip
  ctx.fillStyle = 'rgba(56, 189, 248, ' + (0.28 + 0.52 * breath).toFixed(2) + ')';
  ctx.beginPath(); ctx.roundRect(cx - 10, cy - 13, 20, 3.2, 1.6); ctx.fill();

  // Parked cat-eared robot vacuum
  ctx.fillStyle = 'rgba(10, 12, 22, 0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 7, 15, 6, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + 1, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Cute tiny cat ears
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 7); ctx.lineTo(cx - 14, cy - 14); ctx.lineTo(cx - 5, cy - 11); ctx.closePath();
  ctx.moveTo(cx + 11, cy - 7); ctx.lineTo(cx + 14, cy - 14); ctx.lineTo(cx + 5, cy - 11); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Dome inner ring
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(cx, cy + 1, 9.5, 0, Math.PI * 2); ctx.fill();
  // Closed sleepy arc eyes
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 4, cy + 1, 2.2, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 1, 2.2, 0.15, Math.PI - 0.15);
  ctx.stroke();
  // Slow breathing status LED
  ctx.fillStyle = 'rgba(74, 222, 128, ' + (0.35 + 0.65 * breath).toFixed(2) + ')';
  ctx.beginPath(); ctx.arc(cx, cy + 6.5, 2.3, 0, Math.PI * 2); ctx.fill();

  // Crisp tiny floating 'z' with dark outline for contrast against wood counters
  const zy = cy - 16 - ((t * 9) % 10);
  const za = Math.max(0.15, 0.92 * (1 - ((t * 9) % 10) / 10));
  ctx.globalAlpha = za;
  ctx.font = '800 10px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.strokeText('z', cx + 15, zy);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('z', cx + 15, zy);
  ctx.restore();
}

/**
 * Draw subtle non-walkable corner micro-clutter on empty corner caps.
 */
export function drawCornerCapProp(ctx, col, row, theme) {
  const x = col * TILE;
  const y = rowToY(row);
  const cx = x + TILE / 2;
  const cy = y + TILE / 2 - 6;
  ctx.save();
  if (col === 0 && row === 1) {
    // Cozy warm potted herb plant
    ctx.fillStyle = '#c2410c';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(cx - 10, cy + 1, 20, 14, [3, 3, 6, 6]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(cx - 7, cy - 3, 8, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, cy - 4, 8, 5, 0.45, 0, Math.PI * 2);
    ctx.ellipse(cx, cy - 8, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (col === COLS - 1 && row === 1) {
    // Small spice/oil bottle duo
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(cx - 10, cy - 6, 9, 18, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.roundRect(cx + 1, cy - 2, 9, 14, 3); ctx.fill(); ctx.stroke();
  } else if (col === COLS - 1 && row === ROWS - 1) {
    // Folded kitchen towel & warm lantern cup
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(cx - 13, cy + 2, 26, 11, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = theme.counterTrim || '#f59e0b';
    ctx.fillRect(cx - 11, cy + 5.5, 22, 2.5);
  }
  ctx.restore();
}

export function getAutoTiledStationCacheKey(level, stations, dpr) {
  let sig = (level ? level.id : 'l0') + ':' + WORLD_W + 'x' + WORLD_H + ':' + (dpr || 1) + '|';
  for (const s of stations) {
    if (s.bargeSide || s.truckSide || s.isCart || s.isLazySlot) continue;
    sig += s.type[0] + s.col + ',' + s.row + ';';
  }
  return sig;
}

export function getStaticAutoTiledCanvas(level, stations, theme, drawDecorFn) {
  const key = getAutoTiledStationCacheKey(level, stations, 1);
  if (worldCache.stationCanvas && worldCache.key === key) {
    return worldCache.stationCanvas;
  }
  const off = document.createElement('canvas');
  off.width = WORLD_W;
  off.height = WORLD_H;
  const c = off.getContext('2d');

  const gType = level && level.gimmick && level.gimmick.type;
  const tileMap = buildAutoTileGrid(stations, gType);

  // Pass 1: directional SE drop shadows under all exposed slabs
  // Pass 2: connected merged slabs (zero internal divider seams!)
  for (const [, tile] of tileMap) {
    const mask = getNeighborMask(tileMap, tile.col, tile.row);
    drawAutoTiledSlab(c, tile, mask, theme);
  }

  // Pass 3: station-specific static details (butcher block, grill base, crate recesses, corner props)
  for (const [, tile] of tileMap) {
    if (tile.isCap) {
      // Shift 1 (0,5) hosts the sleeping Roomba dock dynamically, skip clutter there
      const isSleepingDock = level && level.sleepingProp && tile.col === level.sleepingProp.col && tile.row === level.sleepingProp.row;
      if (!isSleepingDock) drawCornerCapProp(c, tile.col, tile.row, theme);
    } else if (typeof drawDecorFn === 'function') {
      drawDecorFn(c, tile, theme);
    }
  }

  worldCache.stationCanvas = off;
  worldCache.key = key;
  return off;
}
