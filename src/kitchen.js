import { TILE, COLS, ROWS, SKY_H, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, WORLD_H, rowToY, ITEM_META } from './levels.js';
import { dom, game, stars, clouds, patrons, weather, raccoon } from './state.js';

// =========================================================================
// KITCHEN LAYOUT & STATION HELPERS
// =========================================================================
export function makeStation(id, type, col, row, extra) {
  const ex = extra || {};
  return {
    id, type, col, row,
    x: col * TILE,
    y: rowToY(row),
    item: ex.item || null,
    progress: 0,
    burnProgress: 0,
    stackCount: ex.stackCount || 0
  };
}

export function buildBistro() {
  game.stations = [];
  // Top Row (row 1, cols 1..10): balanced symmetrical widescreen layout
  game.stations.push(makeStation('c_t1', 'counter', 1, 1));
  game.stations.push(makeStation('win_1', 'window', 2, 1));
  game.stations.push(makeStation('win_2', 'window', 3, 1));
  game.stations.push(makeStation('ret_1', 'plate_return', 4, 1, { stackCount: 0 }));
  game.stations.push(makeStation('plt_1', 'plate_stack', 5, 1, { stackCount: 4 }));
  game.stations.push(makeStation('sink_1', 'sink', 6, 1, { stackCount: 0 }));
  game.stations.push(makeStation('trash_1', 'trash', 7, 1));
  game.stations.push(makeStation('c_t8', 'counter', 8, 1));
  game.stations.push(makeStation('bin_milk', 'milk_bin', 9, 1));
  game.stations.push(makeStation('c_t10', 'counter', 10, 1));

  // Left Wall (col 0, rows 2..4)
  game.stations.push(makeStation('bin_salmon', 'salmon_bin', 0, 2));
  game.stations.push(makeStation('bin_tuna', 'tuna_bin', 0, 3));
  game.stations.push(makeStation('bin_herb', 'herb_bin', 0, 4));

  // Right Wall (col 11, rows 2..4)
  game.stations.push(makeStation('grill_1', 'grill', 11, 2));
  game.stations.push(makeStation('grill_2', 'grill', 11, 3));
  game.stations.push(makeStation('steam_1', 'steam', 11, 4));

  // Bottom Wall (row 5, cols 1..10): symmetrical CHOP stations at cols 3 & 8
  for (let c = 1; c <= COLS - 2; c++) {
    if (c === 3) game.stations.push(makeStation('chop_1', 'chop', c, 5));
    else if (c === 8) game.stations.push(makeStation('chop_2', 'chop', c, 5));
    else game.stations.push(makeStation('c_b' + c, 'counter', c, 5));
  }

  // Symmetrical 2-tile center plating island (row 3, cols 5..6)
  game.stations.push(makeStation('isl_1', 'counter', 5, 3));
  game.stations.push(makeStation('isl_2', 'counter', 6, 3));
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
// FULL-BLEED 2.5D ROOFTOP TERRACE WINGS (BEHIND/BESIDE KITCHEN WALLS)
// =========================================================================
export function drawTerraceWings(visLeft, visRight, visBot) {
  const ctx = dom.ctx;
  const x0 = Math.floor(Math.min(0, visLeft)) - 4;
  const x1 = Math.ceil(Math.max(WORLD_W, visRight)) + 4;
  const yBot = Math.ceil(Math.max(WORLD_H, visBot)) + 4;

  // Low-contrast twilight wood terrace deck continuation
  const wingGrad = ctx.createLinearGradient(0, SKY_H, 0, yBot);
  wingGrad.addColorStop(0, '#36221b');
  wingGrad.addColorStop(0.45, '#2b1b18');
  wingGrad.addColorStop(1, '#1c1216');
  ctx.fillStyle = wingGrad;
  ctx.fillRect(x0, SKY_H, x1 - x0, yBot - SKY_H);

  // Subtle horizontal terrace deck plank lines
  ctx.strokeStyle = 'rgba(14, 7, 10, 0.42)';
  ctx.lineWidth = 1.2;
  for (let py = SKY_H; py < yBot; py += 24) {
    ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x1, py); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 210, 170, 0.04)';
    ctx.beginPath(); ctx.moveTo(x0, py + 1.5); ctx.lineTo(x1, py + 1.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(14, 7, 10, 0.42)';
  }

  // Parapet wooden railing edge aligned seamlessly with top of counters (SKY_H)
  ctx.fillStyle = '#472d20';
  ctx.fillRect(x0, SKY_H - 2, x1 - x0, 8);
  ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
  ctx.fillRect(x0, SKY_H - 2, x1 - x0, 1.5);
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x0, SKY_H + 6); ctx.lineTo(x1, SKY_H + 6); ctx.stroke();

  // Cozy side props (dim warm lantern post + potted plants) outside left & right walls
  const t = game.totalTime;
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
    // Terracotta pot rim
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
    // Post & warm paper lantern head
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
    if (visLeft < -92) {
      drawSidePlant(-96, SKY_H + 110, 1.0);
    }
  }
  if (visRight > WORLD_W + 24) {
    drawSideLantern(WORLD_W + 38, SKY_H + 54, 2.2);
    drawSidePlant(WORLD_W + 36, SKY_H + 162, 0.95);
    drawSidePlant(WORLD_W + 42, WORLD_H - 64, 0.85);
    if (visRight > WORLD_W + 92) {
      drawSidePlant(WORLD_W + 96, SKY_H + 110, 1.0);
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
  const t = game.totalTime;
  const x0 = Math.floor(Math.min(0, visLeft)) - 4;
  const x1 = Math.ceil(Math.max(WORLD_W, visRight)) + 4;
  const yTop = Math.floor(Math.min(0, visTop)) - 4;
  const fullW = x1 - x0;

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

function getStaticDeckCanvas() {
  if (cachedDeckCanvas && cachedDeckCanvas.width === WORLD_W && cachedDeckCanvas.height === WORLD_H) {
    return cachedDeckCanvas;
  }
  const off = document.createElement('canvas');
  off.width = WORLD_W;
  off.height = WORLD_H;
  const c = off.getContext('2d');

  // Warm low-contrast espresso-cedar deck base (dark enough that chefs, rings, and spills pop)
  const deckGrad = c.createLinearGradient(0, SKY_H, 0, WORLD_H);
  deckGrad.addColorStop(0, '#5e3b25');
  deckGrad.addColorStop(0.5, '#50311f');
  deckGrad.addColorStop(1, '#412618');
  c.fillStyle = deckGrad;
  c.fillRect(0, SKY_H, WORLD_W, WORLD_H - SKY_H);

  // Staggered warm wood planks with subtle tone variation, fine grain, bevel seams & nail dots
  const plankH = 24;
  const plankW = 104;
  for (let y = SKY_H, rowIdx = 0; y < WORLD_H; y += plankH, rowIdx++) {
    const offX = (rowIdx * 49) % plankW;
    for (let x = -offX, colIdx = 0; x < WORLD_W; x += plankW, colIdx++) {
      const hash = ((rowIdx * 17 + colIdx * 31) % 7) - 3; // -3..+3
      if (hash > 0) {
        c.fillStyle = 'rgba(255, 212, 168, ' + (hash * 0.012).toFixed(3) + ')';
        c.fillRect(x, y, plankW, plankH);
      } else if (hash < 0) {
        c.fillStyle = 'rgba(18, 8, 6, ' + (-hash * 0.014).toFixed(3) + ')';
        c.fillRect(x, y, plankW, plankH);
      }

      // Organic subtle wood grain curve inside each plank
      c.strokeStyle = 'rgba(28, 14, 9, 0.16)';
      c.lineWidth = 1;
      const gy = y + 9 + ((rowIdx + colIdx) % 3) * 3;
      c.beginPath();
      c.moveTo(x + 8, gy);
      c.quadraticCurveTo(x + plankW * 0.5, gy + (hash % 2 === 0 ? -2 : 2), x + plankW - 8, gy - 0.5);
      c.stroke();

      // Staggered vertical butt joint + subtle nail heads
      if (x > 0) {
        c.strokeStyle = 'rgba(24, 12, 8, 0.36)';
        c.lineWidth = 1.3;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + plankH); c.stroke();

        c.fillStyle = 'rgba(24, 12, 8, 0.35)';
        c.beginPath();
        c.arc(x + 4, y + 6, 1.1, 0, Math.PI * 2);
        c.arc(x + 4, y + plankH - 6, 1.1, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Horizontal plank bevel seam & faint top catch-edge
    c.strokeStyle = 'rgba(22, 11, 7, 0.4)';
    c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD_W, y); c.stroke();

    c.strokeStyle = 'rgba(255, 214, 170, 0.055)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, y + 1.5); c.lineTo(WORLD_W, y + 1.5); c.stroke();
  }

  // Cozy low-contrast woven terracotta bistro runner rug framed inside the compact floor
  const rugX = TILE + 12;
  const rugY = FLOOR_TOP_Y + 8;
  const rugW = WORLD_W - 2 * TILE - 24;
  const rugH = (FLOOR_BOT_Y - FLOOR_TOP_Y) - 16;
  const rugCx = rugX + rugW / 2;
  const rugCy = rugY + rugH / 2;
  c.save();
  c.fillStyle = 'rgba(14, 7, 5, 0.24)';
  c.beginPath();
  c.roundRect(rugX + 2, rugY + 4, rugW, rugH, 12);
  c.fill();

  const rugGrad = c.createRadialGradient(rugCx, rugCy, 34, rugCx, rugCy, rugW * 0.56);
  rugGrad.addColorStop(0, 'rgba(138, 72, 44, 0.42)');
  rugGrad.addColorStop(1, 'rgba(98, 48, 30, 0.36)');
  c.fillStyle = rugGrad;
  c.strokeStyle = 'rgba(252, 211, 77, 0.24)';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(rugX, rugY, rugW, rugH, 12);
  c.fill(); c.stroke();

  c.strokeStyle = 'rgba(255, 240, 200, 0.1)';
  c.lineWidth = 1;
  c.setLineDash([7, 6]);
  c.beginPath();
  c.roundRect(rugX + 8, rugY + 8, rugW - 16, rugH - 16, 8);
  c.stroke();
  c.setLineDash([]);
  c.restore();

  // Soft ambient shadows tucked along inner perimeter of counters for grounded 2.5D depth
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

  cachedDeckCanvas = off;
  return off;
}

export function drawWoodDeck() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  ctx.drawImage(getStaticDeckCanvas(), 0, 0);

  // Warm ambient pools of light cast onto deck & top ledge by rooftop string lanterns
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const passGlow = ctx.createRadialGradient(2.2 * TILE, FLOOR_TOP_Y + 4, 10, 2.2 * TILE, FLOOR_TOP_Y + 18, 128);
  passGlow.addColorStop(0, 'rgba(252, 211, 77, 0.18)');
  passGlow.addColorStop(0.55, 'rgba(245, 158, 11, 0.06)');
  passGlow.addColorStop(1, 'rgba(252, 211, 77, 0)');
  ctx.fillStyle = passGlow;
  ctx.beginPath(); ctx.arc(2.2 * TILE, FLOOR_TOP_Y + 18, 128, 0, Math.PI * 2); ctx.fill();

  const isWind = weather.mode === 'WIND_GUST';
  const sway = Math.sin(t * (isWind ? 2.6 : 1.15)) * (isWind ? 8 : 3.5);
  // Pools directly under the top-ledge string lanterns
  for (let i = 1; i <= 4; i++) {
    const px = WORLD_W * (i / 5) + sway * 0.4;
    const py = FLOOR_TOP_Y + 10;
    const ledgePool = ctx.createRadialGradient(px, py, 5, px, py, 82);
    ledgePool.addColorStop(0, 'rgba(255, 220, 140, 0.13)');
    ledgePool.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = ledgePool;
    ctx.beginPath(); ctx.arc(px, py, 82, 0, Math.PI * 2); ctx.fill();
  }
  // Softer secondary pools across the main floor
  for (let i = 1; i <= 2; i++) {
    const px = WORLD_W * (i / 3) + sway * 0.25;
    const py = rowToY(3.5);
    const pool = ctx.createRadialGradient(px, py, 8, px, py, 108);
    pool.addColorStop(0, 'rgba(255, 214, 130, 0.07)');
    pool.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.arc(px, py, 108, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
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

function drawSaucerIcon(ctx, ox, oy, sc, warm) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  // Outer porcelain saucer rim
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(0, 2, 11.5, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Inner well / blue stripe
  ctx.fillStyle = warm ? '#fffbeb' : '#dbeafe';
  ctx.strokeStyle = warm ? '#d97706' : '#3b82f6';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (warm) {
    // Cream gloss + cozy steam curls
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-2, 0.5, 3, 1.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    const sway = Math.sin(game.totalTime * 4.5) * 1.4;
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.92)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.5, -4); ctx.quadraticCurveTo(-5 + sway, -8, -2.5, -11.5);
    ctx.moveTo(3, -4.5); ctx.quadraticCurveTo(4.5 - sway, -8.5, 2, -12);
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
    drawSaucerIcon(ctx, 0, 0.5, sc * 0.85, false);
  } else if (itemKey === 'milk_warm') {
    drawSaucerIcon(ctx, 0, 2, sc * 0.88, true);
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
  const x = col * TILE;
  const y = rowToY(row);
  const cx = x + TILE / 2;
  const isTop = row === 1;
  ctx.save();

  // Matching grounded 2.5D drop shadow
  ctx.fillStyle = 'rgba(12, 8, 22, 0.28)';
  ctx.beginPath(); ctx.roundRect(x + 3, y + 7, TILE - 4, TILE - 3, 10); ctx.fill();
  ctx.fillStyle = 'rgba(12, 8, 22, 0.22)';
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 4, TILE - 3, TILE - 3, 9); ctx.fill();

  // Matching dark-oak perimeter cabinet & vertical front skirt
  ctx.fillStyle = '#6f452c';
  ctx.strokeStyle = PROP_OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 8); ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#4f2f1d';
  ctx.beginPath();
  ctx.roundRect(x + 3.2, y + TILE - 15, TILE - 6.4, 12, [0, 0, 6.5, 6.5]);
  ctx.fill();

  // Matching warm countertop sheen gradient
  const topGrad = ctx.createLinearGradient(x, y + 5, x, y + TILE - 16);
  topGrad.addColorStop(0, '#d6b18f');
  topGrad.addColorStop(0.32, '#b68c67');
  topGrad.addColorStop(1, '#b68c67');
  ctx.fillStyle = topGrad;
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, TILE - 10, TILE - 21, 6); ctx.fill();

  // Crisp bevel highlight & front edge seam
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

  // Matching wood grain strokes
  ctx.strokeStyle = 'rgba(66, 38, 22, 0.2)';
  ctx.lineWidth = 1;
  const seed = (col * 7 + row * 13) % 5;
  for (let gy = 13; gy < TILE - 20; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + gy + (seed % 2));
    ctx.quadraticCurveTo(cx, y + gy - 1.5 + ((seed + gy) % 3), x + TILE - 8, y + gy + 0.5);
    ctx.stroke();
  }

  // Subtle decorative corner accent (tiny brass cap nail or herb pot on top corners)
  if (isTop) {
    ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
    ctx.beginPath(); ctx.arc(cx, y + 24, 12, 0, Math.PI * 2); ctx.fill();
    // Cozy miniature potted basil sprig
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
    // Subtle corner brass plate rivet detail for crisp bottom corners
    ctx.fillStyle = '#a16207';
    ctx.strokeStyle = PROP_OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x + 12, y + 13, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + TILE - 12, y + 13, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

export function drawStations() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  const myChef = game.chefs[game.activeChefIdx];
  const targetS = (game.state === 'PLAYING' && myChef) ? findTargetStation(myChef) : null;

  // Render matching 2.5D corner cabinet caps on all 4 outer corners
  drawCornerCap(ctx, 0, 1);
  drawCornerCap(ctx, COLS - 1, 1);
  drawCornerCap(ctx, 0, ROWS - 1);
  drawCornerCap(ctx, COLS - 1, ROWS - 1);

  for (const s of game.stations) {
    const x = s.x, y = s.y;
    const cx = x + TILE / 2, cy = y + TILE / 2;
    const isIsland = s.row > 1 && s.row < ROWS - 1 && s.col > 0 && s.col < COLS - 1;
    ctx.save();

    // Multi-pass grounded 2.5D drop shadow (deeper under center island counters)
    const shOff = isIsland ? 11 : 7;
    ctx.fillStyle = isIsland ? 'rgba(10, 6, 18, 0.38)' : 'rgba(12, 8, 22, 0.28)';
    ctx.beginPath(); ctx.roundRect(x + 3, y + shOff, TILE - 4, TILE - 3, 10); ctx.fill();
    ctx.fillStyle = isIsland ? 'rgba(10, 6, 18, 0.3)' : 'rgba(12, 8, 22, 0.22)';
    ctx.beginPath(); ctx.roundRect(x + 1.5, y + shOff - 3, TILE - 3, TILE - 3, 9); ctx.fill();

    let base = '#6f452c', skirt = '#4f2f1d', top = '#b68c67', topHi = '#d6b18f', stroke = PROP_OUTLINE;
    let isWood = true;
    let accentBorder = null;
    if (s.type === 'window') { base = '#b45309'; skirt = '#78350f'; top = '#fcd34d'; topHi = '#fef3c7'; accentBorder = '#fde047'; isWood = false; }
    else if (s.type === 'grill') { base = '#5c1f1f'; skirt = '#3b1212'; top = '#3f3f46'; topHi = '#52525b'; accentBorder = '#ef4444'; isWood = false; }
    else if (s.type === 'steam') { base = '#92400e'; skirt = '#5c2809'; top = '#e09f3e'; topHi = '#f6cb78'; isWood = false; }
    else if (s.type === 'sink') { base = '#0c4a6e'; skirt = '#082f49'; top = '#38bdf8'; topHi = '#bae6fd'; accentBorder = '#7dd3fc'; isWood = false; }
    else if (s.type === 'chop') { base = '#6f452c'; skirt = '#4f2f1d'; top = '#e8d1b5'; topHi = '#f7e9d6'; }
    else if (s.type === 'trash') { base = '#1e293b'; skirt = '#0f172a'; top = '#475569'; topHi = '#64748b'; isWood = false; }

    // 2.5D base cabinet & visible vertical front skirt
    const skirtExt = isIsland ? 4 : 0;
    ctx.fillStyle = base;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4 + skirtExt, 8); ctx.fill(); ctx.stroke();

    // Distinct vertical front lip / cabinet face on bottom edge
    ctx.fillStyle = skirt;
    ctx.beginPath();
    ctx.roundRect(x + 3.2, y + TILE - 15, TILE - 6.4, 12 + skirtExt, [0, 0, 6.5, 6.5]);
    ctx.fill();
    // Subtle vertical panel groove lines for island cabinets
    if (isIsland) {
      ctx.strokeStyle = 'rgba(255, 224, 178, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 18, y + TILE - 13); ctx.lineTo(x + 18, y + TILE - 2 + skirtExt);
      ctx.moveTo(x + TILE - 18, y + TILE - 13); ctx.lineTo(x + TILE - 18, y + TILE - 2 + skirtExt);
      ctx.stroke();
    }

    // Preserve active red/blue/gold functional trims clearly on grill/sink/window
    if (accentBorder) {
      ctx.strokeStyle = accentBorder;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7, 7); ctx.stroke();
    }

    // Countertop surface with warm vertical sheen
    const topGrad = ctx.createLinearGradient(x, y + 5, x, y + TILE - 16);
    topGrad.addColorStop(0, topHi);
    topGrad.addColorStop(0.32, top);
    topGrad.addColorStop(1, top);
    ctx.fillStyle = topGrad;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, TILE - 10, TILE - 21, 6); ctx.fill();

    // Crisp top bevel highlight & lower front edge seam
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

    // Rich wood counter grain details
    if (isWood) {
      ctx.save();
      ctx.strokeStyle = s.type === 'chop' ? 'rgba(120, 74, 42, 0.17)' : 'rgba(66, 38, 22, 0.2)';
      ctx.lineWidth = 1;
      const seed = (s.col * 7 + s.row * 13) % 5;
      for (let gy = 13; gy < TILE - 20; gy += 10) {
        ctx.beginPath();
        ctx.moveTo(x + 8, y + gy + (seed % 2));
        ctx.quadraticCurveTo(cx, y + gy - 1.5 + ((seed + gy) % 3), x + TILE - 8, y + gy + 0.5);
        ctx.stroke();
      }
      if (s.type === 'chop') {
        // Butcher-block edge border + knife score marks
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(x + 9, y + 9, TILE - 18, TILE - 29, 4); ctx.stroke();
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy - 11); ctx.lineTo(cx + 8, cy - 4);
        ctx.moveTo(cx - 7, cy - 14); ctx.lineTo(cx + 11, cy - 7);
        ctx.stroke();
        if (!s.item) {
          // Small resting prep knife silhouette in the corner
          ctx.save();
          ctx.translate(cx + 12, cy - 13);
          ctx.rotate(0.55);
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = PROP_OUTLINE;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(-2, -9); ctx.lineTo(2.5, -2); ctx.lineTo(-2, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#78350f';
          ctx.beginPath(); ctx.roundRect(-1.8, 1, 3.6, 6, 1); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // Recessed wooden crate inset for ingredient bins
    if (s.type === 'salmon_bin' || s.type === 'tuna_bin' || s.type === 'herb_bin' || s.type === 'milk_bin') {
      ctx.fillStyle = s.type === 'milk_bin' ? '#4a3525' : '#432818';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x + 10, y + 9, TILE - 20, TILE - 29, 5);
      ctx.fill();
      ctx.stroke();
      // Subtle crate slat highlights
      ctx.strokeStyle = 'rgba(255, 224, 178, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 17); ctx.lineTo(x + TILE - 12, y + 17);
      ctx.moveTo(x + 12, y + 29); ctx.lineTo(x + TILE - 12, y + 29);
      ctx.stroke();
    }

    // Station-specific illustrated props & animated cooking glow rings
    if (s.type === 'grill') {
      const isCooking = s.item === 'salmon_sliced' || s.item === 'salmon_grilled';
      const isBurning = s.item === 'salmon_grilled' && s.burnProgress > 0.35;
      // Recessed dark hearth box
      ctx.fillStyle = '#1f1d22';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(x + 9, y + 9, TILE - 18, TILE - 29, 4); ctx.fill(); ctx.stroke();

      // Warm ember glow bed under cast-iron grates
      const emberAlpha = isCooking
        ? (isBurning ? 0.65 + 0.25 * Math.sin(t * 18) : 0.44 + 0.2 * Math.sin(t * 10))
        : 0.22;
      const emberGrad = ctx.createRadialGradient(cx, cy - 5, 3, cx, cy - 5, 23);
      emberGrad.addColorStop(0, isBurning ? 'rgba(239, 68, 68, ' + emberAlpha + ')' : 'rgba(251, 146, 60, ' + emberAlpha + ')');
      emberGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = emberGrad;
      ctx.fillRect(x + 10, y + 10, TILE - 20, TILE - 31);

      // Bold cast-iron grates with subtle metallic bevel
      for (let gx = x + 15; gx <= x + TILE - 15; gx += 9.5) {
        ctx.strokeStyle = PROP_OUTLINE;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(gx, y + 10); ctx.lineTo(gx, y + TILE - 21); ctx.stroke();
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(gx - 0.6, y + 11); ctx.lineTo(gx - 0.6, y + TILE - 22); ctx.stroke();
      }
      // Crossbar
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 10, cy - 5.5); ctx.lineTo(x + TILE - 10, cy - 5.5); ctx.stroke();

      if (isCooking) {
        const pulse = (t * (isBurning ? 2.4 : 1.3)) % 1;
        ctx.save();
        ctx.strokeStyle = isBurning
          ? 'rgba(239, 68, 68, ' + ((1 - pulse) * 0.78).toFixed(2) + ')'
          : 'rgba(251, 191, 36, ' + ((1 - pulse) * 0.65).toFixed(2) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 6, 11 + pulse * 14, 8.5 + pulse * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Gentle rising heat shimmer waves
        ctx.strokeStyle = isBurning ? 'rgba(254, 202, 202, 0.55)' : 'rgba(254, 243, 199, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        for (let wi = -1; wi <= 1; wi++) {
          const wx = cx + wi * 10;
          const phase = t * 5 + wi * 1.4;
          ctx.beginPath();
          ctx.moveTo(wx + Math.sin(phase) * 2, cy - 12);
          ctx.quadraticCurveTo(wx - Math.sin(phase) * 2.5, cy - 18, wx + Math.cos(phase) * 2, cy - 23);
          ctx.stroke();
        }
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
      // Small arched lid handle when empty
      if (!s.item) {
        ctx.strokeStyle = PROP_OUTLINE;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 5, cy - 7); ctx.lineTo(cx + 5, cy - 7); ctx.stroke();
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx - 4.5, cy - 7); ctx.lineTo(cx + 4.5, cy - 7); ctx.stroke();
      }
      // Soft rising steam wisps (gentle idle, stronger when active)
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
      // Brushed stainless basin + gooseneck chrome faucet
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 9, y + 10, TILE - 18, TILE - 30, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.roundRect(x + 12, y + 13, TILE - 24, TILE - 36, 4); ctx.fill();
      // Water sheen & ripple
      const waterGrad = ctx.createLinearGradient(x + 12, y + 13, x + TILE - 12, y + TILE - 23);
      waterGrad.addColorStop(0, 'rgba(224, 242, 254, 0.5)');
      waterGrad.addColorStop(1, 'rgba(3, 105, 161, 0.3)');
      ctx.fillStyle = waterGrad;
      ctx.beginPath(); ctx.roundRect(x + 12, y + 13, TILE - 24, TILE - 36, 4); ctx.fill();
      const rWave = (t * 0.7) % 1;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(cx, cy - 5, 4 + rWave * 11, 3 + rWave * 8, 0, 0, Math.PI * 2); ctx.stroke();
      // Soap bubbles
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.arc(cx - 9, cy - 5 + Math.sin(t * 5) * 1.4, 3.2, 0, Math.PI * 2);
      ctx.arc(cx + 9, cy - 9 + Math.cos(t * 6) * 1.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Small gooseneck faucet anchored at top rim
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, y + 7); ctx.quadraticCurveTo(cx, y + 16, cx + 6, y + 16); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(cx, y + 7); ctx.quadraticCurveTo(cx, y + 16, cx + 6, y + 16); ctx.stroke();
    } else if (s.type === 'trash') {
      // Dark lidded pedal bin with brushed-steel rim & lid handle
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 12, y + 9, TILE - 24, TILE - 29, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(x + 15, y + 12, TILE - 30, TILE - 35, 5); ctx.fill(); ctx.stroke();
      // Lid center seam + top handle bar
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(cx - 7, cy - 8, 14, 4.5, 2); ctx.fill(); ctx.stroke();
      // Little front foot pedal lip
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 6, y + TILE - 20, 12, 3);
    } else if (s.type === 'window') {
      const bIdx = s.id === 'win_1' ? 0 : 1;
      const bounceY = Math.sin(game.bellBounce[bIdx] * Math.PI) * 6;
      const winGlow = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, 26);
      winGlow.addColorStop(0, 'rgba(255, 251, 220, 0.5)');
      winGlow.addColorStop(1, 'rgba(252, 211, 77, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 26, 0, Math.PI * 2); ctx.fill();

      // Service bell base + dome
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = PROP_OUTLINE;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy - 4, 11, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(cx, cy - 5 - bounceY, 9.2, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Top plunger knob
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.roundRect(cx - 2.4, cy - 16.5 - bounceY, 4.8, 3.2, 1.2); ctx.fill(); ctx.stroke();
      // Crisp shine highlight
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath(); ctx.ellipse(cx - 3.2, cy - 9.5 - bounceY, 2.2, 1.3, -0.5, 0, Math.PI * 2); ctx.fill();
    }

    // Station props & neat pill badges anchored cleanly on the bottom skirt
    ctx.globalAlpha = 1.0;
    const pillY = y + TILE - 8.5;
    if (s.type === 'window') {
      drawPillLabel(ctx, 'SERVE', cx, pillY, '#451a03', '#fef3c7', 'rgba(254, 240, 138, 0.45)');
    } else if (s.type === 'salmon_bin') {
      drawItemIcon('salmon_raw', cx, cy - 6, 21);
      drawPillLabel(ctx, 'SALMON', cx, pillY);
    } else if (s.type === 'tuna_bin') {
      drawItemIcon('tuna_raw', cx, cy - 6, 21);
      drawPillLabel(ctx, 'TUNA', cx, pillY);
    } else if (s.type === 'herb_bin') {
      drawItemIcon('herb', cx, cy - 6, 21);
      drawPillLabel(ctx, 'HERBS', cx, pillY);
    } else if (s.type === 'milk_bin') {
      // Stacked little saucer/cup warming mat
      drawItemIcon('milk_cup', cx, cy - 4, 19);
      drawItemIcon('milk_cup', cx, cy - 8.5, 19);
      drawPillLabel(ctx, 'SAUCER', cx, pillY);
    } else if (s.type === 'grill') {
      drawPillLabel(ctx, 'GRILL', cx, pillY, 'rgba(38, 12, 12, 0.9)', '#fecaca', 'rgba(239, 68, 68, 0.4)');
    } else if (s.type === 'steam') {
      drawPillLabel(ctx, 'STEAMER', cx, pillY, 'rgba(42, 22, 8, 0.9)', '#fef3c7', 'rgba(251, 191, 36, 0.35)');
    } else if (s.type === 'chop') {
      drawPillLabel(ctx, 'CHOP', cx, pillY);
    } else if (s.type === 'trash') {
      drawPillLabel(ctx, 'TRASH', cx, pillY, 'rgba(15, 23, 42, 0.92)', '#e2e8f0', 'rgba(148, 163, 184, 0.3)');
    } else if (s.type === 'sink') {
      if (s.stackCount > 0) {
        drawItemIcon('plate_dirty', cx, cy - 5, 18);
        if (s.stackCount > 1) drawItemIcon('plate_dirty', cx + 1, cy - 9, 18);
      }
      drawPillLabel(ctx, 'SINK (' + s.stackCount + ')', cx, pillY, 'rgba(8, 47, 73, 0.92)', '#bae6fd', 'rgba(56, 189, 248, 0.45)');
    } else if (s.type === 'plate_stack') {
      if (s.stackCount > 0) {
        const layers = Math.min(3, s.stackCount);
        for (let li = 0; li < layers; li++) {
          drawItemIcon('plate_clean', cx, cy - 3 - li * 3.8, 19);
        }
      }
      drawPillLabel(ctx, 'PLATES (' + s.stackCount + ')', cx, pillY);
    } else if (s.type === 'plate_return') {
      if (s.stackCount > 0) {
        // Messy askew stack + small grime drop indicator
        drawItemIcon('plate_dirty', cx - 1, cy - 4, 18.5, -0.1);
        if (s.stackCount > 1) drawItemIcon('plate_dirty', cx + 2, cy - 8.5, 18.5, 0.14);
        ctx.fillStyle = '#a16207';
        ctx.strokeStyle = PROP_OUTLINE;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + TILE - 14, y + 10);
        ctx.quadraticCurveTo(x + TILE - 9, y + 17, x + TILE - 14, y + 19);
        ctx.quadraticCurveTo(x + TILE - 19, y + 17, x + TILE - 14, y + 10);
        ctx.fill(); ctx.stroke();
      }
      drawPillLabel(ctx, 'DIRTY (' + s.stackCount + ')', cx, pillY, 'rgba(42, 26, 12, 0.92)', s.stackCount > 0 ? '#fde68a' : '#fff9f0');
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

    if (s.type === 'grill' && s.burnProgress > 0.35 && Math.floor(t * 10) % 2 === 0) {
      ctx.fillStyle = weather.mode === 'LIGHT_RAIN' ? '#7dd3fc' : '#ef4444';
      ctx.font = '800 10.5px "Nunito", sans-serif';
      ctx.fillText(weather.mode === 'LIGHT_RAIN' ? 'RAIN SLOW' : 'BURN!', cx, y - 6);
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
    const bob = Math.sin(t * 6.5) * 1.4;
    const ty = s.y + 8 + bob;
    ctx.save();
    ctx.globalAlpha = isTargetedChop ? 1.0 : tp * 0.92;
    ctx.fillStyle = isTargetedChop ? 'rgba(250, 204, 21, 0.98)' : 'rgba(20, 14, 26, 0.92)';
    ctx.strokeStyle = isTargetedChop ? '#1E1B18' : '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - 18, ty - 7, 36, 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isTargetedChop ? '#1E1B18' : '#fef08a';
    ctx.font = '900 8.8px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAP!', cx, ty + 0.3);
    ctx.restore();
  }
}

export function drawStringLights(visLeft = 0, visRight = WORLD_W) {
  const ctx = dom.ctx;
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

  // Helper returning cable height along repeating gentle swags outside/inside kitchen
  const firstAnchor = Math.floor(spanStart / WORLD_W) * WORLD_W;
  for (let ax = firstAnchor; ax < spanEnd; ax += WORLD_W) {
    const x0 = ax;
    const x1 = ax + WORLD_W;
    const midX = (x0 + x1) / 2 + windBias;
    const yL = 5.5;
    const yR = 7;

    // Soft shadow cord slightly below wire
    ctx.strokeStyle = 'rgba(16, 12, 28, 0.25)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, yL + 2.5);
    ctx.quadraticCurveTo(midX, sagY + 2.5, x1, yR + 2.5);
    ctx.stroke();

    // Main dark festoon cable
    ctx.strokeStyle = 'rgba(28, 19, 38, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, yL);
    ctx.quadraticCurveTo(midX, sagY, x1, yR);
    ctx.stroke();

    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      const bx = x0 + WORLD_W * u + 2 * (1 - u) * u * windBias;
      if (bx < spanStart - 40 || bx > spanEnd + 40) continue;
      const by = (1 - u) * (1 - u) * yL + 2 * (1 - u) * u * sagY + u * u * yR;
      const pulse = 0.88 + 0.12 * Math.sin(t * 2.3 + (ax / segW + i) * 1.1);

      // Subtle socket cap
      ctx.fillStyle = '#251d36';
      ctx.fillRect(bx - 2, by - 1, 4, 4);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Wide soft warm ambient glow pool
      const outer = ctx.createRadialGradient(bx, by + 4, 2, bx, by + 4, 42 * pulse);
      outer.addColorStop(0, 'rgba(255, 214, 128, 0.28)');
      outer.addColorStop(0.55, 'rgba(245, 158, 11, 0.1)');
      outer.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = outer;
      ctx.beginPath(); ctx.arc(bx, by + 4, 42 * pulse, 0, Math.PI * 2); ctx.fill();

      // Crisp warm bulb halo
      const g = ctx.createRadialGradient(bx, by + 3, 1, bx, by + 3, 15 * pulse);
      g.addColorStop(0, 'rgba(255, 249, 220, 0.96)');
      g.addColorStop(0.45, 'rgba(252, 211, 77, 0.65)');
      g.addColorStop(1, 'rgba(252, 211, 77, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by + 3, 15 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Warm filament dot
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath(); ctx.arc(bx, by + 3.2, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// =========================================================================
// TOSS AIM PREVIEW RETICLE
// =========================================================================
export function drawAimReticle(preview) {
  if (!preview || !preview.points || preview.points.length < 2) return;
  const ctx = dom.ctx;
  const isGood = preview.kind === 'good';
  const strokeCol = isGood ? '#4ade80' : 'rgba(255, 249, 240, 0.72)';
  const fillCol = isGood ? 'rgba(74, 222, 128, 0.18)' : 'rgba(255, 249, 240, 0.1)';
  const pulse = 0.85 + 0.15 * Math.sin(game.totalTime * 10);

  ctx.save();
  // Subtle dotted flight trajectory
  ctx.fillStyle = strokeCol;
  for (let i = 1; i < preview.points.length; i++) {
    const pt = preview.points[i];
    ctx.globalAlpha = 0.35 + 0.45 * (i / preview.points.length);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - pt.z * 0.65, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = pulse;

  if (preview.mode === 'catch' || preview.mode === 'raccoon' || preview.mode === 'roomba') {
    const r = (preview.mode === 'catch' ? 24 : 22) * (0.94 + 0.08 * Math.sin(game.totalTime * 8));
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(preview.x, preview.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '800 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4ade80';
    const label = preview.mode === 'catch' ? 'CATCH!' : (preview.mode === 'roomba' ? 'ROOMBA!' : 'BONK!');
    ctx.fillText(label, preview.x, preview.y - r - 6);
  } else if (preview.station) {
    const s = preview.station;
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(s.x + 4, s.y + 4, TILE - 8, TILE - 8, 8);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    if (isGood && preview.label) {
      ctx.font = '800 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(preview.label, s.x + TILE / 2, s.y - 3);
    }
  } else {
    // Open floor landing reticle
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(preview.x, preview.y + 4, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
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
  const label = isWind ? ('💨 ' + arrow + ' WIND ' + secs + 's') : ('🌧️ RAIN ' + secs + 's');

  ctx.save();
  ctx.font = '800 11px sans-serif';
  const tw = ctx.measureText(label).width + 18;
  const bx = WORLD_W - tw - 12;
  const by = 8;
  ctx.fillStyle = 'rgba(19, 17, 38, 0.88)';
  ctx.strokeStyle = isWind ? '#fcd34d' : '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 22, 999);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = isWind ? '#fef08a' : '#bae6fd';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + tw / 2, by + 11.5);
  ctx.restore();
}

// =========================================================================
// 2.5D MASKED BANDIT RACCOON THIEF
// =========================================================================
export function drawRaccoon() {
  if (!raccoon.active) return;
  const ctx = dom.ctx;
  const t = game.totalTime;
  const isStealing = raccoon.phase === 'STEALING';
  const isScared = raccoon.scared;
  const tiptoe = Math.sin(raccoon.animT * (isScared ? 22 : 12));
  const bobY = (isStealing ? Math.sin(t * 9) * 1.4 : Math.abs(tiptoe) * -2.8) - raccoon.hopZ;
  const outline = '#231a18';
  const faceDir = raccoon.facingX >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(raccoon.x, raccoon.y);

  // Soft ambient ground shadow
  ctx.fillStyle = 'rgba(12, 8, 22, 0.28)';
  ctx.beginPath(); ctx.ellipse(1, 16, 17, 7, 0, 0, Math.PI * 2); ctx.fill();

  ctx.translate(0, bobY);
  if (isScared) ctx.scale(1.08, 0.94);

  // Fluffy striped bushy tail swaying behind
  const tailSide = -faceDir;
  const tailWag = Math.sin(t * (isScared ? 18 : 7)) * 4;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tailSide * 7, 8);
  ctx.quadraticCurveTo(tailSide * 22, 4 + tailWag, tailSide * 23, -8 + tailWag * 0.6);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 10.5;
  ctx.stroke();
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 7;
  ctx.stroke();
  // Alternating dark tail rings
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 4.2;
  ctx.setLineDash([4.2, 4.5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Sneaky alternating tiptoe paws
  ctx.fillStyle = '#374151';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  const lfY = 12 + (isStealing ? 0 : Math.max(0, tiptoe) * -3.5);
  const rfY = 12 + (isStealing ? 0 : Math.max(0, -tiptoe) * -3.5);
  ctx.beginPath(); ctx.ellipse(-5.5, lfY, 4.2, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(5.5, rfY, 4.2, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Plump grey-taupe bandit body + creamy tummy
  ctx.fillStyle = '#6b7280';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 5, 11.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d1d5db';
  ctx.beginPath();
  ctx.ellipse(0, 6.5, 6.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rounded raccoon ears
  ctx.save();
  ctx.translate(0, -8);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#6b7280';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.ellipse(s * 9.5, -8.5, 4.6, 5.2, s * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f3f4f6';
    ctx.beginPath(); ctx.ellipse(s * 9.5, -8.2, 2.3, 2.8, s * 0.25, 0, Math.PI * 2); ctx.fill();
  }

  // Head
  ctx.fillStyle = '#9ca3af';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Iconic charcoal bandit mask across eyes
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(-5.5, -0.5, 5.8, 3.8, -0.15, 0, Math.PI * 2);
  ctx.ellipse(5.5, -0.5, 5.8, 3.8, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Bright glowing sneaky amber eyes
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

  // Creamy muzzle & tiny dark nose
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath(); ctx.ellipse(0, 4.2, 4.8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath(); ctx.ellipse(0, 2.8, 2.0, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Warning '!' badge & stealing progress ring
  if (!isScared && raccoon.phase !== 'ESCAPE') {
    const wy = -29 + Math.sin(t * 9) * 2;
    if (isStealing) {
      const pct = Math.min(1, raccoon.stealTimer / raccoon.stealDuration);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, wy, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, wy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
    }
    ctx.fillStyle = isStealing ? '#ef4444' : '#f59e0b';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, wy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, wy + 0.5);
  } else if (isScared) {
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!!', 0, -28);
  }

  ctx.restore();

  if (raccoon.stolenItem) {
    drawItemIcon(raccoon.stolenItem, raccoon.x, raccoon.y - 24 + bobY * 0.5, 20);
  }
}
