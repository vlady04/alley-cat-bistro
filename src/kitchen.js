import { TILE, WORLD_W, WORLD_H, ITEM_META } from './levels.js';
import { dom, game, stars, clouds, patrons, weather, raccoon } from './state.js';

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
// PAINTERLY 2.5D TWILIGHT RENDERING
// =========================================================================
export function drawTwilightSkyAndPatrons() {
  const ctx = dom.ctx;
  const t = game.totalTime;

  // Deep sunset-to-twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, TILE);
  sky.addColorStop(0, '#0f0d22');
  sky.addColorStop(0.45, '#301e4a');
  sky.addColorStop(0.78, '#9a4c4b');
  sky.addColorStop(1, '#e08e5a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, TILE);

  // Subtle warm sunset horizon halo
  const horizonGlow = ctx.createRadialGradient(WORLD_W * 0.52, TILE + 8, 20, WORLD_W * 0.52, TILE + 8, WORLD_W * 0.48);
  horizonGlow.addColorStop(0, 'rgba(255, 198, 128, 0.34)');
  horizonGlow.addColorStop(1, 'rgba(255, 198, 128, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, WORLD_W, TILE);

  // Soft harvest moon
  const moonX = WORLD_W * 0.84;
  const moonY = 18;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 32);
  moonHalo.addColorStop(0, 'rgba(254, 243, 199, 0.36)');
  moonHalo.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath(); ctx.arc(moonX, moonY, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(moonX, moonY, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24183d';
  ctx.beginPath(); ctx.arc(moonX + 3.5, moonY - 1.5, 8.2, 0, Math.PI * 2); ctx.fill();

  // Parallax twinkling stars (subtle slow drift based on depth)
  for (const st of stars) {
    const sx = (st.x + t * (1.2 + st.depth * 2.2)) % WORLD_W;
    const twinkle = 0.45 + 0.55 * Math.sin(t * (1.8 + st.depth * 1.6) + st.ph);
    ctx.fillStyle = 'rgba(255, 250, 224, ' + (twinkle * (0.45 + st.depth * 0.5)) + ')';
    ctx.beginPath(); ctx.arc(sx, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    if (st.bright && twinkle > 0.72) {
      const len = st.r * 2.8;
      ctx.strokeStyle = 'rgba(255, 250, 224, ' + ((twinkle - 0.5) * 0.9) + ')';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - len, st.y); ctx.lineTo(sx + len, st.y);
      ctx.moveTo(sx, st.y - len); ctx.lineTo(sx, st.y + len);
      ctx.stroke();
    }
  }

  // Far parallax cloud layer
  for (const cl of clouds) {
    if (cl.layer !== 0) continue;
    const hw = cl.w / 2;
    ctx.fillStyle = 'rgba(255, 200, 175, 0.14)';
    ctx.beginPath(); ctx.ellipse(cl.x, cl.y, hw, cl.h, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cl.x - hw * 0.38, cl.y + 3, hw * 0.52, cl.h * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cl.x + hw * 0.34, cl.y + 2, hw * 0.56, cl.h * 0.78, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Distant mid-tone skyline silhouette (parallax depth backdrop)
  ctx.fillStyle = '#2d1f49';
  const farBldgs = [
    [52, 34, 42], [116, 26, 48], [186, 36, 40], [320, 38, 52],
    [560, 36, 48], [625, 28, 46], [705, 32, 40], [835, 30, 44]
  ];
  for (const [bx, by, bw] of farBldgs) {
    ctx.fillRect(bx, by, bw, TILE - by);
  }

  // Near parallax cloud wisps
  for (const cl of clouds) {
    if (cl.layer !== 1) continue;
    const hw = cl.w / 2;
    ctx.fillStyle = 'rgba(255, 224, 196, 0.2)';
    ctx.beginPath(); ctx.ellipse(cl.x, cl.y, hw, cl.h, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(252, 176, 134, 0.18)';
    ctx.beginPath(); ctx.ellipse(cl.x + hw * 0.15, cl.y + cl.h * 0.35, hw * 0.7, cl.h * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Foreground dark indigo city buildings & warm softly glowing windows
  ctx.fillStyle = '#1b1633';
  const bldgs = [
    [20, 26, 48], [80, 18, 56], [148, 30, 44], [210, 22, 52],
    [660, 20, 54], [730, 28, 46], [790, 16, 58], [865, 26, 48]
  ];
  for (const [bx, by, bw] of bldgs) {
    ctx.fillRect(bx, by, bw, TILE - by);
    // Subtle rim highlight along right rooftop edge from sunset
    ctx.fillStyle = 'rgba(252, 211, 77, 0.12)';
    ctx.fillRect(bx, by, bw, 1.5);
    for (let wy = by + 6; wy < TILE - 10; wy += 10) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
        if ((wx + wy) % 3 !== 0) {
          const glow = 0.72 + 0.22 * Math.sin(t * 1.1 + wx * 0.4 + wy * 0.7);
          ctx.fillStyle = 'rgba(253, 230, 138, ' + glow.toFixed(2) + ')';
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }
    ctx.fillStyle = '#1b1633';
  }
  // Rooftop water tower silhouette
  ctx.fillRect(102, 10, 16, 10);
  ctx.strokeStyle = '#1b1633';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(818, 16); ctx.lineTo(818, 6); ctx.stroke();

  // Rooftop planter foliage along parapet
  for (const px of [120, 260, 680, 820]) {
    ctx.fillStyle = 'rgba(12, 10, 24, 0.35)';
    ctx.beginPath(); ctx.ellipse(px + 2, TILE - 4, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath(); ctx.arc(px, TILE - 6, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#52b788';
    ctx.beginPath(); ctx.arc(px + 8, TILE - 8, 9, Math.PI, 0); ctx.fill();
  }

  // Cute varied-breed cat patrons waiting at serving pass
  for (let pi = 0; pi < patrons.length; pi++) {
    const p = patrons[pi];
    const v = p.variant || 'tabby';
    const phase = p.bobPhase !== undefined ? p.bobPhase : pi * 1.7;
    const bob = Math.sin(t * 2.9 + phase) * 2.0;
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

export function drawWoodDeck() {
  const ctx = dom.ctx;
  const deckGrad = ctx.createLinearGradient(0, TILE, 0, WORLD_H);
  deckGrad.addColorStop(0, '#74482d');
  deckGrad.addColorStop(0.5, '#663e26');
  deckGrad.addColorStop(1, '#53311e');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, TILE, WORLD_W, WORLD_H - TILE);

  // Subtle plank striping, seams & wood grain lines
  const plankH = 22;
  for (let y = TILE, rowIdx = 0; y < WORLD_H; y += plankH, rowIdx++) {
    if (rowIdx % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 224, 185, 0.035)';
      ctx.fillRect(0, y, WORLD_W, plankH);
    }
    // Fine grain streak inside each plank
    ctx.strokeStyle = 'rgba(36, 20, 12, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 8 + (rowIdx % 3) * 2);
    ctx.lineTo(WORLD_W, y + 7 + ((rowIdx + 1) % 3) * 2);
    ctx.stroke();

    // Horizontal plank bevel seam
    ctx.strokeStyle = 'rgba(32, 16, 10, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 214, 170, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, y + 1.5); ctx.lineTo(WORLD_W, y + 1.5); ctx.stroke();

    // Staggered vertical plank joints
    const off = (rowIdx * 137) % 180;
    ctx.strokeStyle = 'rgba(32, 16, 10, 0.24)';
    for (let x = off; x < WORLD_W; x += 180) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + plankH); ctx.stroke();
    }
  }

  // Cozy woven center bistro runner rug with subtle ambient edge shadow
  ctx.save();
  ctx.fillStyle = 'rgba(18, 10, 8, 0.18)';
  ctx.beginPath();
  ctx.roundRect(1.5 * TILE + 2, 2.1 * TILE + 4, 11 * TILE, 3.8 * TILE, 12);
  ctx.fill();

  const rugGrad = ctx.createRadialGradient(
    WORLD_W / 2, 4.0 * TILE, 40,
    WORLD_W / 2, 4.0 * TILE, 5.8 * TILE
  );
  rugGrad.addColorStop(0, 'rgba(164, 92, 54, 0.5)');
  rugGrad.addColorStop(1, 'rgba(122, 64, 38, 0.42)');
  ctx.fillStyle = rugGrad;
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1.5 * TILE, 2.1 * TILE, 11 * TILE, 3.8 * TILE, 12);
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 240, 200, 0.12)';
  ctx.lineWidth = 1;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.roundRect(1.5 * TILE + 8, 2.1 * TILE + 8, 11 * TILE - 16, 3.8 * TILE - 16, 8);
  ctx.stroke();
  ctx.restore();

  // Warm ambient light pools cast onto the floor by rooftop string lights & serving pass
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const passGlow = ctx.createRadialGradient(5 * TILE, 2.1 * TILE, 10, 5 * TILE, 2.3 * TILE, 145);
  passGlow.addColorStop(0, 'rgba(252, 211, 77, 0.16)');
  passGlow.addColorStop(1, 'rgba(252, 211, 77, 0)');
  ctx.fillStyle = passGlow;
  ctx.beginPath(); ctx.arc(5 * TILE, 2.3 * TILE, 145, 0, Math.PI * 2); ctx.fill();

  const sway = Math.sin(game.totalTime * 1.15) * 4;
  for (let i = 1; i <= 5; i++) {
    const px = WORLD_W * (i / 6) + sway * 0.4;
    const py = 2.65 * TILE + (i % 2 === 0 ? 1.1 * TILE : 0.15 * TILE);
    const pool = ctx.createRadialGradient(px, py, 8, px, py, 105);
    pool.addColorStop(0, 'rgba(255, 214, 130, 0.085)');
    pool.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.arc(px, py, 105, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawItemIcon(itemKey, cx, cy, sz, rot, scaleVal) {
  const ctx = dom.ctx;
  const meta = ITEM_META[itemKey];
  if (!meta) return;
  const iconSz = sz || 24;
  ctx.save();
  ctx.globalAlpha = 1.0;
  ctx.globalCompositeOperation = 'source-over';
  ctx.translate(cx, cy + 2);
  if (rot) ctx.rotate(rot);
  if (scaleVal && scaleVal !== 1) ctx.scale(scaleVal, scaleVal);
  if (meta.plated) {
    ctx.fillStyle = 'rgba(20, 12, 10, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 3, 17.5, 15.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(0, 0, 13.2, 0, Math.PI * 2); ctx.stroke();
  } else {
    // Crisp opaque badge backing + dark outline so raw/chopped ingredients never look faded on wood/grills
    const r = Math.max(11.5, iconSz * 0.62);
    ctx.fillStyle = 'rgba(18, 10, 10, 0.26)';
    ctx.beginPath(); ctx.ellipse(0, 3, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = meta.raw ? '#fffaf0' : '#fef3c7';
    ctx.strokeStyle = '#3b2316';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.font = iconSz + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1f2937';
  ctx.fillText(meta.icon, 0, 0.5);
  ctx.restore();
}

export function drawStations() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  const myChef = game.chefs[game.activeChefIdx];
  const targetS = (game.state === 'PLAYING' && myChef) ? findTargetStation(myChef) : null;

  for (const s of game.stations) {
    const x = s.x, y = s.y;
    const cx = x + TILE / 2, cy = y + TILE / 2;
    ctx.save();

    // Soft ambient 2.5D drop shadow beneath every counter/station
    ctx.fillStyle = 'rgba(12, 8, 22, 0.28)';
    ctx.beginPath(); ctx.roundRect(x + 4, y + 8, TILE - 4, TILE - 2, 10); ctx.fill();
    ctx.fillStyle = 'rgba(12, 8, 22, 0.22)';
    ctx.beginPath(); ctx.roundRect(x + 2, y + 6, TILE - 4, TILE - 3, 9); ctx.fill();

    let base = '#754c32', top = '#b68e6b', topHi = '#d4b08e', stroke = '#472a18';
    let isWood = true;
    if (s.type === 'window') { base = '#b45309'; top = '#fcd34d'; topHi = '#fef3c7'; stroke = '#fef08a'; isWood = false; }
    else if (s.type === 'grill') { base = '#6f1a1a'; top = '#3f3f46'; topHi = '#52525b'; stroke = '#ef4444'; isWood = false; }
    else if (s.type === 'steam') { base = '#9a4408'; top = '#f59e0b'; topHi = '#fde68a'; stroke = '#78350f'; isWood = false; }
    else if (s.type === 'sink') { base = '#0369a1'; top = '#38bdf8'; topHi = '#bae6fd'; stroke = '#bae6fd'; isWood = false; }
    else if (s.type === 'chop') { base = '#754c32'; top = '#e9d2ba'; topHi = '#f6e7d6'; stroke = '#5c3a21'; }
    else if (s.type === 'trash') { base = '#1e293b'; top = '#475569'; topHi = '#64748b'; stroke = '#94a3b8'; isWood = false; }

    // 2.5D base cabinet / front skirt
    ctx.fillStyle = base;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 8); ctx.fill(); ctx.stroke();

    // Subtle shaded lip along bottom front edge of counter skirt
    ctx.fillStyle = 'rgba(18, 10, 8, 0.24)';
    ctx.beginPath(); ctx.roundRect(x + 4, y + TILE - 11, TILE - 8, 7, [0, 0, 5, 5]); ctx.fill();

    // Countertop surface with gentle vertical sheen
    const topGrad = ctx.createLinearGradient(x, y + 5, x, y + TILE - 13);
    topGrad.addColorStop(0, topHi);
    topGrad.addColorStop(0.28, top);
    topGrad.addColorStop(1, top);
    ctx.fillStyle = topGrad;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, TILE - 10, TILE - 18, 6); ctx.fill();

    // Subtle top bevel highlight & lower front edge rim
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 6);
    ctx.lineTo(x + TILE - 10, y + 6);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(30, 16, 10, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 7, y + TILE - 13);
    ctx.lineTo(x + TILE - 7, y + TILE - 13);
    ctx.stroke();

    // Rich wood counter grain details
    if (isWood) {
      ctx.save();
      ctx.strokeStyle = s.type === 'chop' ? 'rgba(120, 74, 42, 0.16)' : 'rgba(66, 38, 22, 0.18)';
      ctx.lineWidth = 1;
      const seed = (s.col * 7 + s.row * 13) % 5;
      for (let gy = 14; gy < TILE - 18; gy += 11) {
        ctx.beginPath();
        ctx.moveTo(x + 8, y + gy + (seed % 2));
        ctx.quadraticCurveTo(cx, y + gy - 1.5 + ((seed + gy) % 3), x + TILE - 8, y + gy + 0.5);
        ctx.stroke();
      }
      if (s.type === 'chop') {
        // Subtle butcher-block knife score lines
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.22)';
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 12); ctx.lineTo(cx + 8, cy - 2);
        ctx.moveTo(cx - 8, cy - 14); ctx.lineTo(cx + 12, cy - 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Station-specific surface details & animated cooking glow rings
    if (s.type === 'grill') {
      const isCooking = s.item === 'salmon_sliced' || s.item === 'salmon_grilled';
      const isBurning = s.item === 'salmon_grilled' && s.burnProgress > 0.35;
      // Glowing ember bed under grates
      const emberAlpha = isCooking
        ? (isBurning ? 0.5 + 0.35 * Math.sin(t * 18) : 0.32 + 0.2 * Math.sin(t * 10))
        : 0.14;
      const emberGrad = ctx.createRadialGradient(cx, cy - 4, 3, cx, cy - 4, 24);
      emberGrad.addColorStop(0, isBurning ? 'rgba(239, 68, 68, ' + emberAlpha + ')' : 'rgba(251, 146, 60, ' + emberAlpha + ')');
      emberGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = emberGrad;
      ctx.fillRect(x + 7, y + 7, TILE - 14, TILE - 20);

      // Cast-iron grate bars
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.5;
      for (let gx = x + 14; gx < x + TILE - 10; gx += 10) {
        ctx.beginPath(); ctx.moveTo(gx, y + 10); ctx.lineTo(gx, y + TILE - 18); ctx.stroke();
      }

      // Animated sizzling glow ring when grill is active
      if (isCooking) {
        const pulse = (t * (isBurning ? 2.4 : 1.3)) % 1;
        ctx.save();
        ctx.strokeStyle = isBurning
          ? 'rgba(239, 68, 68, ' + ((1 - pulse) * 0.72).toFixed(2) + ')'
          : 'rgba(251, 191, 36, ' + ((1 - pulse) * 0.6).toFixed(2) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 5, 11 + pulse * 14, 9 + pulse * 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (s.type === 'steam') {
      const isSteaming = s.item === 'milk_cup';
      const isWarm = s.item === 'milk_warm';
      // Brushed brass steamer ring base
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy - 5, 16, 0, Math.PI * 2); ctx.stroke();

      if (isSteaming || isWarm) {
        const pulse = (t * (isSteaming ? 1.8 : 0.9)) % 1;
        const glow = ctx.createRadialGradient(cx, cy - 5, 4, cx, cy - 5, 24);
        glow.addColorStop(0, isSteaming ? 'rgba(255, 250, 235, 0.45)' : 'rgba(254, 243, 199, 0.28)');
        glow.addColorStop(1, 'rgba(255, 250, 235, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(cx, cy - 5, 24, 0, Math.PI * 2); ctx.fill();

        // Animated bubbling/frothing glow ring
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 251, 235, ' + ((1 - pulse) * (isSteaming ? 0.78 : 0.42)).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy - 5, 9 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        if (isSteaming) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.beginPath(); ctx.arc(cx - 8 + Math.sin(t * 7) * 2, cy - 8 + Math.cos(t * 6) * 2, 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 8 + Math.cos(t * 8) * 2, cy - 4 + Math.sin(t * 5) * 2, 2.0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    } else if (s.type === 'sink') {
      // Animated soap bubble shimmer & ring ripples
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.4)';
      ctx.lineWidth = 1.4;
      const rWave = (t * 0.7) % 1;
      ctx.beginPath(); ctx.arc(cx, cy - 5, 6 + rWave * 14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.arc(cx - 8, cy - 6 + Math.sin(t * 5) * 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 9, cy - 10 + Math.cos(t * 6) * 2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 2, cy - 13 + Math.sin(t * 4 + 1) * 1.6, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (s.type === 'window') {
      const bIdx = s.id === 'win_1' ? 0 : 1;
      const bounceY = Math.sin(game.bellBounce[bIdx] * Math.PI) * 6;
      const winGlow = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, 26);
      winGlow.addColorStop(0, 'rgba(255, 251, 220, 0.45)');
      winGlow.addColorStop(1, 'rgba(252, 211, 77, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 26, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'rgba(120, 53, 15, 0.25)';
      ctx.beginPath(); ctx.ellipse(cx, cy - 6, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(cx, cy - 8 - bounceY, 8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.arc(cx - 2.5, cy - 12 - bounceY, 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.globalAlpha = 1.0;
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

    if (s.item) {
      // Soft contact shadow under resting counter item
      ctx.fillStyle = 'rgba(18, 10, 8, 0.25)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      drawItemIcon(s.item, cx, cy - 5, 22);
    }

    if (s.progress > 0 && s.progress < 1) {
      const isRainShield = weather.mode === 'LIGHT_RAIN' && (s.type === 'grill' || s.type === 'steam');
      ctx.strokeStyle = isRainShield ? 'rgba(14, 116, 144, 0.55)' : 'rgba(0,0,0,0.45)';
      ctx.lineWidth = isRainShield ? 5.2 : 4;
      ctx.beginPath(); ctx.arc(cx, cy - 5, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = isRainShield ? '#38bdf8' : '#10b981';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy - 5, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.progress); ctx.stroke();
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
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(weather.mode === 'LIGHT_RAIN' ? '🌧️ SLOW' : '🔥 BURN!', cx, y - 6);
    }

    if (s === targetS) {
      const pulse = 0.72 + 0.28 * Math.sin(t * 7);
      ctx.save();
      ctx.globalAlpha = 1.0;
      ctx.shadowColor = 'rgba(253, 224, 71, ' + (0.55 * pulse).toFixed(2) + ')';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(254, 240, 138, ' + (0.85 + 0.15 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3, 9);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7, 7);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}

export function drawStringLights() {
  const ctx = dom.ctx;
  const t = game.totalTime;
  const isWind = weather.mode === 'WIND_GUST';
  ctx.save();
  const swayAmp = isWind ? 13.5 : 5.5;
  const swayFreq = isWind ? 2.6 : 1.15;
  const windBias = isWind ? weather.windDir * 6.5 : 0;
  const sway = Math.sin(t * swayFreq) * swayAmp + Math.sin(t * (swayFreq * 1.8)) * (isWind ? 3.5 : 1.4) + windBias * 0.4;
  const sagY = 34 + sway;

  // Soft shadow cord slightly below wire
  ctx.strokeStyle = 'rgba(16, 12, 28, 0.25)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 11);
  ctx.quadraticCurveTo(WORLD_W / 2 + windBias, sagY + 3, WORLD_W, 13);
  ctx.stroke();

  // Main dark festoon cable
  ctx.strokeStyle = 'rgba(28, 19, 38, 0.7)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(WORLD_W / 2 + windBias, sagY, WORLD_W, 10);
  ctx.stroke();

  for (let i = 1; i <= 9; i++) {
    const u = i / 10;
    const bx = WORLD_W * u + 2 * (1 - u) * u * windBias;
    const by = (1 - u) * (1 - u) * 8 + 2 * (1 - u) * u * sagY + u * u * 10;
    const pulse = 0.88 + 0.12 * Math.sin(t * 2.3 + i * 1.1);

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
export function drawWeatherEffects() {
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
    // Soft cool twilight drizzle tint
    ctx.fillStyle = 'rgba(56, 100, 150, ' + (0.1 * fade).toFixed(2) + ')';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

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
