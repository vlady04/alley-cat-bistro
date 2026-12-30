import { TILE, SKY_H, FLOOR_TOP_Y, FLOOR_BOT_Y, WORLD_W, WORLD_H, rowToY } from './levels.js';

const OUTLINE = '#1E1B18';

// =========================================================================
// EXTRA FLOOR PATTERNS (DRAWN ONCE INTO OFFSCREEN STATIC DECK CACHE)
// =========================================================================
export function drawExtraFloorPattern(c, pattern) {
  if (pattern === 'terracotta') {
    const tw = 40, th = 30;
    for (let y = SKY_H, r = 0; y < WORLD_H; y += th, r++) {
      const ox = (r % 2) * (tw * 0.5);
      for (let x = -ox, col = 0; x < WORLD_W; x += tw, col++) {
        const h = (r * 7 + col * 19) % 5;
        c.fillStyle = h === 0 ? 'rgba(224, 122, 95, 0.14)' : (h === 2 ? 'rgba(30, 18, 12, 0.14)' : 'rgba(255, 224, 196, 0.04)');
        c.fillRect(x + 1, y + 1, tw - 2, th - 2);
        c.strokeStyle = 'rgba(28, 16, 12, 0.36)';
        c.lineWidth = 1.4;
        c.strokeRect(x, y, tw, th);
        c.strokeStyle = 'rgba(255, 232, 204, 0.06)';
        c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(x + 2, y + 1.5); c.lineTo(x + tw - 2, y + 1.5); c.stroke();
      }
    }
    return true;
  }
  if (pattern === 'cedar') {
    const ph = 20, pw = 96;
    for (let y = SKY_H, r = 0; y < WORLD_H; y += ph, r++) {
      const ox = (r * 37) % pw;
      for (let x = -ox, col = 0; x < WORLD_W; x += pw, col++) {
        const h = ((r * 11 + col * 23) % 5) - 2;
        c.fillStyle = h >= 0 ? 'rgba(249, 212, 184, ' + (0.02 + h * 0.01).toFixed(3) + ')' : 'rgba(18, 10, 14, 0.1)';
        c.fillRect(x, y, pw, ph);
        c.strokeStyle = 'rgba(24, 14, 12, 0.32)';
        c.lineWidth = 1.1;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + ph); c.stroke();
      }
      c.strokeStyle = 'rgba(18, 10, 10, 0.38)';
      c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD_W, y); c.stroke();
    }
    return true;
  }
  if (pattern === 'pastel_checker') {
    const sq = 34;
    for (let y = SKY_H, r = 0; y < WORLD_H; y += sq, r++) {
      for (let x = 0, col = 0; x < WORLD_W; x += sq, col++) {
        c.fillStyle = (r + col) % 2 === 0 ? 'rgba(153, 246, 228, 0.065)' : 'rgba(244, 114, 182, 0.05)';
        c.fillRect(x, y, sq, sq);
        c.strokeStyle = 'rgba(18, 16, 30, 0.3)';
        c.lineWidth = 1;
        c.strokeRect(x, y, sq, sq);
      }
    }
    return true;
  }
  if (pattern === 'grate') {
    const sq = 36;
    for (let y = SKY_H; y < WORLD_H; y += sq) {
      for (let x = 0; x < WORLD_W; x += sq) {
        c.fillStyle = ((x + y) / sq) % 2 === 0 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(10, 10, 14, 0.14)';
        c.fillRect(x, y, sq, sq);
        c.strokeStyle = 'rgba(15, 20, 28, 0.32)';
        c.lineWidth = 1.1;
        c.strokeRect(x, y, sq, sq);
        // Subtle diamond tread dots
        c.fillStyle = 'rgba(226, 232, 240, 0.06)';
        c.beginPath(); c.arc(x + 9, y + 9, 1.3, 0, Math.PI * 2); c.arc(x + 27, y + 27, 1.3, 0, Math.PI * 2); c.fill();
      }
    }
    return true;
  }
  return false;
}

// =========================================================================
// FULL-BLEED BACKDROPS (SKY STRIP) FOR SHIFTS 2, 4, 5, 6, 7, 8, 9, 10, 11
// =========================================================================
export function drawExtraSky(ctx, tid, x0, x1, yTop, t) {
  const w = x1 - x0;
  if (tid === 'greenhouse') {
    // Bright calm sage-daylight conservatory arched glass panes
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#9bd0b8');
    sg.addColorStop(0.55, '#c6e2c2');
    sg.addColorStop(1, '#e7e2c7');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Arched conservatory mullions
    ctx.strokeStyle = '#3f624c';
    ctx.lineWidth = 2.2;
    for (let ax = Math.floor(x0 / 64) * 64; ax < x1 + 64; ax += 64) {
      ctx.beginPath();
      ctx.moveTo(ax, SKY_H);
      ctx.lineTo(ax, yTop + 14);
      ctx.arc(ax + 32, yTop + 14, 32, Math.PI, 0);
      ctx.lineTo(ax + 64, SKY_H);
      ctx.stroke();
    }
    // Soft sunbeams
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#fef9c3';
    for (let bx = x0 + 40; bx < x1; bx += 220) {
      ctx.beginPath();
      ctx.moveTo(bx, yTop); ctx.lineTo(bx + 46, yTop);
      ctx.lineTo(bx - 12, SKY_H); ctx.lineTo(bx - 48, SKY_H);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    return true;
  }

  if (tid === 'sakura_pond') {
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#647aa3');
    sg.addColorStop(0.55, '#c29bb8');
    sg.addColorStop(1, '#f4cfd8');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Soft cherry tree canopy silhouettes along far ridge
    ctx.fillStyle = 'rgba(249, 168, 212, 0.72)';
    for (let bx = Math.floor(x0 / 90) * 90; bx < x1 + 90; bx += 90) {
      ctx.beginPath();
      ctx.arc(bx + 18, SKY_H - 12, 22, 0, Math.PI * 2);
      ctx.arc(bx + 44, SKY_H - 16, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wooden shrine bridge rail silhouette
    ctx.fillStyle = '#5d3a2e';
    ctx.fillRect(x0, SKY_H - 7, w, 4);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x0, SKY_H - 10, w, 2.5);
    // Drifting sakura petals
    ctx.fillStyle = '#fbcfe8';
    for (let i = 0; i < 16; i++) {
      const px = x0 + ((i * 83 + t * (16 + (i % 4) * 5)) % w);
      const py = yTop + ((i * 19 + t * 9 + Math.sin(t * 2 + i) * 4) % (SKY_H - yTop));
      ctx.beginPath(); ctx.ellipse(px, py, 2.8, 1.5, t + i, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }

  if (tid === 'laundromat') {
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#2a274d');
    sg.addColorStop(0.6, '#43386b');
    sg.addColorStop(1, '#58487a');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Back wall glowing wash signage & spinning mini washer drums
    for (let wx = Math.floor(x0 / 110) * 110; wx < x1 + 110; wx += 110) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(wx + 12, SKY_H - 30, 32, 30, 4); ctx.fill(); ctx.stroke();
      // Spinning porthole drum
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(wx + 28, SKY_H - 14, 10, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(wx + 28, SKY_H - 14);
      ctx.rotate(t * (2.6 + ((wx / 110) % 2) * 0.8));
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 1.15); ctx.stroke();
      ctx.strokeStyle = '#f9a8d4';
      ctx.beginPath(); ctx.arc(0, 0, 4.5, Math.PI, Math.PI * 1.9); ctx.stroke();
      ctx.restore();
      // Soft glowing neon bubble sign accent
      ctx.fillStyle = 'rgba(153, 246, 228, 0.72)';
      ctx.beginPath(); ctx.roundRect(wx + 60, SKY_H - 24, 30, 8, 4); ctx.fill();
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath(); ctx.arc(wx + 98, SKY_H - 20, 4, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }

  if (tid === 'harbor_barges') {
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#163b54');
    sg.addColorStop(0.55, '#d97736');
    sg.addColorStop(1, '#fbbf68');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Warm setting sun
    ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.beginPath(); ctx.arc(WORLD_W * 0.42, SKY_H - 14, 14, 0, Math.PI * 2); ctx.fill();
    // Distant lighthouse
    const lhx = WORLD_W * 0.82;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(lhx - 4, SKY_H - 30, 8, 18);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(lhx - 4, SKY_H - 24, 8, 4.5);
    // Sweeping light beam
    const bAlpha = 0.14 + 0.1 * Math.sin(t * 2.2);
    ctx.fillStyle = 'rgba(254, 249, 195, ' + bAlpha.toFixed(2) + ')';
    ctx.beginPath(); ctx.moveTo(lhx, SKY_H - 28); ctx.lineTo(lhx - 110, SKY_H - 38); ctx.lineTo(lhx - 110, SKY_H - 18); ctx.closePath(); ctx.fill();
    // Shimmering teal harbor horizon water
    ctx.fillStyle = '#0f6a7d';
    ctx.fillRect(x0, SKY_H - 12, w, 12);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 1.1;
    for (let rx = Math.floor(x0 / 56) * 56; rx < x1 + 56; rx += 56) {
      const sh = Math.sin(t * 2 + rx * 0.05) * 6;
      ctx.beginPath(); ctx.moveTo(rx + sh, SKY_H - 6); ctx.lineTo(rx + 26 + sh, SKY_H - 6); ctx.stroke();
    }
    return true;
  }

  if (tid === 'subway_diner') {
    // Dark subway tunnel rushing past retro diner windows
    ctx.fillStyle = '#0c1017';
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    const speed = 280;
    const scroll = (t * speed) % 160;
    // Passing warm tunnel lights
    for (let lx = Math.floor(x0 / 160) * 160 - scroll; lx < x1 + 160; lx += 160) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.beginPath(); ctx.ellipse(lx + 40, SKY_H - 18, 42, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.roundRect(lx + 24, SKY_H - 22, 32, 6, 3); ctx.fill();
      // Tunnel concrete pillar streak
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(lx + 110, yTop, 16, SKY_H - yTop);
    }
    // Retro brushed-steel diner window frame mullions
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, SKY_H - 2); ctx.lineTo(x1, SKY_H - 2); ctx.stroke();
    ctx.fillStyle = '#0f3d42';
    ctx.fillRect(x0, yTop, w, 7);
    return true;
  }

  if (tid === 'scaffolding') {
    // Crisp open daytime sky with drifting clouds & distant construction crane
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#3b82f6');
    sg.addColorStop(0.65, '#93c5fd');
    sg.addColorStop(1, '#dbeafe');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 6; i++) {
      const cx = x0 + ((i * 190 + t * 14) % (w + 120)) - 60;
      const cy = yTop + 14 + (i % 3) * 6;
      ctx.beginPath(); ctx.ellipse(cx, cy, 34, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Yellow crane jib silhouette
    const crx = WORLD_W * 0.76;
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(crx, SKY_H); ctx.lineTo(crx, yTop + 8);
    ctx.moveTo(crx - 68, yTop + 12); ctx.lineTo(crx + 42, yTop + 12);
    ctx.stroke();
    // Distant city tops
    ctx.fillStyle = 'rgba(71, 85, 105, 0.45)';
    for (let bx = x0; bx < x1; bx += 54) {
      const bh = 8 + ((Math.round(bx) * 7) % 14);
      ctx.fillRect(bx, SKY_H - bh, 42, bh);
    }
    return true;
  }

  if (tid === 'onsen') {
    // Deep indigo snowy winter dusk with steaming hot-spring silhouette
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#0f172a');
    sg.addColorStop(0.6, '#1e2952');
    sg.addColorStop(1, '#364b75');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Snow-capped hills
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(x0, SKY_H);
    for (let hx = x0; hx <= x1 + 80; hx += 80) {
      ctx.quadraticCurveTo(hx + 40, SKY_H - 28, hx + 80, SKY_H - 12);
    }
    ctx.lineTo(x1, SKY_H); ctx.closePath(); ctx.fill();
    // Steaming turquoise hot-spring edge shimmer
    ctx.fillStyle = 'rgba(125, 211, 252, 0.3)';
    ctx.fillRect(x0, SKY_H - 10, w, 10);
    // Gentle falling snow
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    for (let i = 0; i < 22; i++) {
      const sx = x0 + ((i * 61 + t * (10 + (i % 3) * 4)) % w);
      const sy = yTop + ((i * 13 + t * 18) % (SKY_H - yTop));
      ctx.beginPath(); ctx.arc(sx, sy, 1.2 + (i % 2) * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }

  if (tid === 'food_trucks') {
    // Fiery orange/magenta sunset sky with suspension bridge cables
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#4a1942');
    sg.addColorStop(0.45, '#be3455');
    sg.addColorStop(0.82, '#f97316');
    sg.addColorStop(1, '#fcd34d');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Suspension bridge towers & swooping cables
    ctx.strokeStyle = 'rgba(28, 16, 24, 0.7)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x0, SKY_H - 16);
    ctx.quadraticCurveTo(WORLD_W * 0.5, SKY_H - 36, x1, SKY_H - 16);
    ctx.stroke();
    ctx.fillStyle = 'rgba(30, 18, 28, 0.82)';
    ctx.fillRect(x0, SKY_H - 8, w, 8);
    return true;
  }

  if (tid === 'carnival_pier') {
    // Festive violet-coral night pier with glowing slowly rotating Ferris wheel
    const sg = ctx.createLinearGradient(0, yTop, 0, SKY_H);
    sg.addColorStop(0, '#1e1035');
    sg.addColorStop(0.65, '#3b1d52');
    sg.addColorStop(1, '#6b2757');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, yTop, w, SKY_H - yTop);
    // Distant rotating Ferris wheel
    const fx = WORLD_W * 0.72, fy = SKY_H - 8, fr = 24;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, fr, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = t * 0.25 + (i * Math.PI) / 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * fr, Math.sin(a) * fr); ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#fde047';
      ctx.beginPath(); ctx.arc(Math.cos(a) * fr, Math.sin(a) * fr, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Pier warm lights along horizon
    for (let bx = x0 + 20; bx < x1; bx += 42) {
      ctx.fillStyle = (Math.round(bx) % 84 === 0) ? '#fb7185' : '#fde047';
      ctx.beginPath(); ctx.arc(bx, SKY_H - 5, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }

  return false;
}

// =========================================================================
// FULL-BLEED OUTER WINGS (SIDE AREAS BEYOND THE 12x6 KITCHEN FRAME)
// =========================================================================
export function drawExtraWings(ctx, tid, x0, x1, yBot, t) {
  const w = x1 - x0;
  if (tid === 'greenhouse') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#365541'); g.addColorStop(1, '#23382b');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Potted ferns on both wings
    ctx.fillStyle = '#4f7d58';
    for (const sideX of [x0 + 26, x1 - 26]) {
      for (const py of [120, 210, 300]) {
        ctx.beginPath(); ctx.arc(sideX, py, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a16244'; ctx.fillRect(sideX - 8, py + 8, 16, 12);
        ctx.fillStyle = '#4f7d58';
      }
    }
    return true;
  }
  if (tid === 'sakura_pond') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#134452'); g.addColorStop(1, '#0b2b36');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Slow-rippling lily pads & koi silhouettes outside the deck
    ctx.strokeStyle = 'rgba(249, 168, 212, 0.22)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const lx = i % 2 === 0 ? Math.min(-34, x0 + 38) : Math.max(WORLD_W + 34, x1 - 38);
      const ly = 90 + (i % 3) * 95;
      ctx.fillStyle = '#2d6a4f';
      ctx.beginPath(); ctx.arc(lx, ly, 12, 0.2, Math.PI * 1.9); ctx.fill();
      ctx.beginPath(); ctx.arc(lx, ly, 18 + Math.sin(t * 2 + i) * 3, 0, Math.PI * 2); ctx.stroke();
    }
    return true;
  }
  if (tid === 'laundromat') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#2a2b46'); g.addColorStop(1, '#1c1d32');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Soft glowing pastel bubble dots on wings
    for (const sideX of [Math.min(-28, x0 + 32), Math.max(WORLD_W + 28, x1 - 32)]) {
      for (const py of [110, 200, 290]) {
        const floatY = Math.sin(t * 1.8 + py) * 4;
        ctx.fillStyle = py === 200 ? 'rgba(244, 114, 182, 0.22)' : 'rgba(94, 234, 212, 0.22)';
        ctx.beginPath(); ctx.arc(sideX, py + floatY, 12, 0, Math.PI * 2); ctx.fill();
      }
    }
    return true;
  }
  if (tid === 'harbor_barges') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#0f5c6e'); g.addColorStop(1, '#083a47');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Bobbing harbor buoys
    for (const [bx, by, col] of [[Math.min(-32, x0 + 34), 140, '#ef4444'], [Math.max(WORLD_W + 32, x1 - 34), 240, '#f59e0b']]) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(bx, by + Math.sin(t * 2.5 + by) * 3, 7, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }
  if (tid === 'subway_diner') {
    ctx.fillStyle = '#0c1218'; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Passing blurred tunnel wall streaks
    const scroll = (t * 280) % 120;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    for (let lx = x0 - scroll; lx < x1 + 120; lx += 120) {
      ctx.fillRect(lx, SKY_H + 30, 32, 6);
      ctx.fillRect(lx + 40, SKY_H + 170, 46, 5);
    }
    return true;
  }
  if (tid === 'scaffolding') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#4d7cb8'); g.addColorStop(1, '#2f5280');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Yellow steel I-beam cross-bracing on wings
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 4;
    for (const sx of [Math.min(-24, x0 + 26), Math.max(WORLD_W + 24, x1 - 26)]) {
      ctx.beginPath(); ctx.moveTo(sx, SKY_H); ctx.lineTo(sx, yBot); ctx.stroke();
    }
    return true;
  }
  if (tid === 'onsen') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#17223b'); g.addColorStop(1, '#0e172a');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Snow mounds & steaming lantern posts
    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    for (const sx of [Math.min(-26, x0 + 30), Math.max(WORLD_W + 26, x1 - 30)]) {
      ctx.beginPath(); ctx.ellipse(sx, 140, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx, 280, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }
  if (tid === 'food_trucks') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#2b242c'); g.addColorStop(1, '#18141a');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    // Fast streaking dashed highway edge lines
    const scroll = (t * 220) % 72;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    for (let ly = SKY_H + scroll; ly < yBot; ly += 72) {
      ctx.fillRect(Math.min(-18, x0 + 20), ly, 5, 28);
      ctx.fillRect(Math.max(WORLD_W + 13, x1 - 25), ly, 5, 28);
    }
    return true;
  }
  if (tid === 'carnival_pier') {
    const g = ctx.createLinearGradient(0, SKY_H, 0, yBot);
    g.addColorStop(0, '#2b153c'); g.addColorStop(1, '#180c24');
    ctx.fillStyle = g; ctx.fillRect(x0, SKY_H, w, yBot - SKY_H);
    for (const sx of [Math.min(-24, x0 + 30), Math.max(WORLD_W + 24, x1 - 30)]) {
      for (const py of [110, 200, 290]) {
        ctx.fillStyle = py === 200 ? 'rgba(251, 191, 36, 0.28)' : 'rgba(251, 113, 133, 0.26)';
        ctx.beginPath(); ctx.arc(sx, py, 10, 0, Math.PI * 2); ctx.fill();
      }
    }
    return true;
  }
  return false;
}

// =========================================================================
// THEME OVERHEAD HANGING PROPS (FERNS, BUNTING, PETALS, HAZARD BEAM, ETC.)
// =========================================================================
export function drawExtraOverhead(ctx, tid, spanStart, spanEnd, firstAnchor, t, sway, windBias) {
  if (tid === 'greenhouse') {
    for (let bx = firstAnchor + 56; bx < spanEnd; bx += 116) {
      const fSway = Math.sin(t * 1.4 + bx * 0.04) * 3;
      ctx.save();
      ctx.translate(bx, 2);
      ctx.rotate(fSway * 0.02);
      ctx.strokeStyle = '#365314'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 8); ctx.stroke();
      ctx.fillStyle = '#4d7c0f';
      for (const a of [-0.6, -0.25, 0.25, 0.6]) {
        ctx.beginPath(); ctx.ellipse(Math.sin(a) * 9, 10, 8, 3.2, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.roundRect(-6, 5, 12, 6, 2); ctx.fill();
      ctx.restore();
    }
    return true;
  }
  if (tid === 'laundromat') {
    const cols = ['#5eead4', '#f9a8d4', '#fde047', '#f8fafc'];
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(spanStart, 6); ctx.lineTo(spanEnd, 6); ctx.stroke();
    for (let bx = firstAnchor + 36, i = 0; bx < spanEnd; bx += 72, i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(bx - 7, 7, 14, 10, 2); ctx.fill(); ctx.stroke();
    }
    return true;
  }
  if (tid === 'scaffolding') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(spanStart, 0, spanEnd - spanStart, 6);
    ctx.fillStyle = '#1f2937';
    for (let sx = firstAnchor; sx < spanEnd; sx += 28) {
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 10, 0); ctx.lineTo(sx + 4, 6); ctx.lineTo(sx - 6, 6); ctx.closePath(); ctx.fill();
    }
    return true;
  }
  if (tid === 'subway_diner') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(spanStart, 4, spanEnd - spanStart, 3);
    for (let sx = firstAnchor + 48; sx < spanEnd; sx += 96) {
      const hSway = Math.sin(t * 2.5 + sx * 0.03) * 2.5;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx, 7); ctx.lineTo(sx + hSway, 14); ctx.stroke();
      ctx.beginPath(); ctx.arc(sx + hSway, 17, 3.4, 0, Math.PI * 2); ctx.stroke();
    }
    return true;
  }
  if (tid === 'carnival_pier') {
    const fCols = ['#fb7185', '#fde047', '#38bdf8', '#f8fafc', '#fb923c'];
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(spanStart, 6); ctx.lineTo(spanEnd, 6); ctx.stroke();
    for (let bx = firstAnchor + 26, i = 0; bx < spanEnd; bx += 52, i++) {
      ctx.fillStyle = fCols[i % fCols.length];
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx - 8, 6); ctx.lineTo(bx + 8, 6); ctx.lineTo(bx + Math.sin(t * 2.5 + i) * 2, 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    return true;
  }
  if (tid === 'sakura_pond' || tid === 'onsen') {
    // Soft glowing warm round lanterns tucked high along eaves
    for (let bx = firstAnchor + 64, i = 0; bx < spanEnd; bx += 128, i++) {
      const lCol = tid === 'sakura_pond' ? '#f9a8d4' : '#fde68a';
      ctx.fillStyle = lCol;
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(bx, 9, 5.2, 5.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    return true;
  }
  if (tid === 'harbor_barges' || tid === 'food_trucks') {
    return true; // Minimal clean upper sightline (lighthouse / bridge cables read cleanly!)
  }
  return false;
}

// =========================================================================
// DYNAMIC GIMMICK PROPS (NAPPING CAT, BOATS, BARGES, TRUCKS, BRAKE, LAZY-SUSAN)
// =========================================================================
export function drawGimmickDeckOverlays(ctx, level, state, t, drawItemIconFn) {
  const g = level && level.gimmick;
  if (!g) return;

  if (g.type === 'boats') {
    // Koi pond water channel along the left edge (col 0) where boats drift by
    ctx.save();
    const wGrad = ctx.createLinearGradient(0, SKY_H, TILE, SKY_H);
    wGrad.addColorStop(0, '#0f3c4c');
    wGrad.addColorStop(1, '#155e75');
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, SKY_H, TILE, WORLD_H - SKY_H);
    // Shimmer ripples
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = 1.2;
    for (let ry = SKY_H + 14; ry < WORLD_H; ry += 38) {
      const ro = ((t * 28 + ry) % 24) - 12;
      ctx.beginPath(); ctx.moveTo(10, ry + ro); ctx.lineTo(TILE - 12, ry + ro + 4); ctx.stroke();
    }
    // Dock safety edge border
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(TILE - 4, SKY_H, 5, WORLD_H - SKY_H);
    // Drifting wooden ingredient boats
    const boats = state.boats || [];
    for (const b of boats) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = 'rgba(6, 22, 30, 0.35)';
      ctx.beginPath(); ctx.ellipse(2, 6, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a47148';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(-22, -16, 44, 32, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d4a373';
      ctx.beginPath(); ctx.roundRect(-17, -12, 34, 24, 8); ctx.fill();
      drawItemIconFn(b.item, 0, -1, 20);
      ctx.restore();
    }
    ctx.restore();
  } else if (g.type === 'barges') {
    // Shimmering teal harbor channel between left barge (cols 0..4) and right barge (cols 7..11)
    const cx0 = g.channelMinCol * TILE;
    const cx1 = g.channelMaxCol * TILE;
    ctx.save();
    ctx.fillStyle = '#0c4f61';
    ctx.fillRect(cx0, SKY_H, cx1 - cx0, WORLD_H - SKY_H);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.3)';
    ctx.lineWidth = 1.4;
    for (let wy = SKY_H + 10; wy < WORLD_H; wy += 28) {
      const sh = Math.sin(t * 2.2 + wy * 0.08) * 8;
      ctx.beginPath(); ctx.moveTo(cx0 + 18 + sh, wy); ctx.lineTo(cx1 - 18 + sh, wy); ctx.stroke();
    }
    // Wooden dock rail bumpers along both barge inner edges
    ctx.fillStyle = '#7c4d2b';
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6;
    ctx.fillRect(cx0 - 4, SKY_H, 6, WORLD_H - SKY_H);
    ctx.fillRect(cx1 - 2, SKY_H, 6, WORLD_H - SKY_H);
    ctx.restore();
  } else if (g.type === 'truck_gap') {
    // Streaking asphalt bridge gap between twin food trucks
    const gap = state.truckGapPx || 0;
    const cx = WORLD_W * 0.5;
    const gx0 = g.baseMinCol * TILE - gap * 0.5;
    const gx1 = g.baseMaxCol * TILE + gap * 0.5;
    ctx.save();
    ctx.fillStyle = '#1f242c';
    ctx.fillRect(gx0, SKY_H, gx1 - gx0, WORLD_H - SKY_H);
    // Dashed center asphalt markings streaking downward
    const scroll = (t * 240) % 44;
    ctx.fillStyle = '#fde047';
    for (let ly = SKY_H + scroll - 20; ly < WORLD_H; ly += 44) {
      ctx.fillRect(cx - 2.5, ly, 5, 22);
    }
    // Warning edge stripe when gap is about to widen
    if (state.truckWarn) {
      const blink = 0.45 + 0.5 * Math.sin(t * 16);
      ctx.fillStyle = 'rgba(251, 146, 60, ' + blink.toFixed(2) + ')';
      ctx.fillRect(gx0 - 5, SKY_H, 5, WORLD_H - SKY_H);
      ctx.fillRect(gx1, SKY_H, 5, WORLD_H - SKY_H);
    }
    ctx.restore();
  } else if (g.type === 'lazy_susan') {
    const cx = g.cx * TILE;
    const cy = rowToY(g.cy);
    const r = g.radius || 52;
    const ang = state.lazyAngle || 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(10, 6, 18, 0.4)';
    ctx.beginPath(); ctx.arc(0, 6, r + 4, 0, Math.PI * 2); ctx.fill();
    // Outer brass carnival turntable ring
    ctx.fillStyle = '#8b2635';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Rotating inner wood wheel with radial spokes
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#c48f5a';
    ctx.beginPath(); ctx.arc(0, 0, r - 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(66, 38, 22, 0.35)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6)); ctx.stroke();
    }
    ctx.restore();
    // Center brass carnival hub
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

export function drawNappingCat(ctx, st, t, twitching) {
  if (!st) return;
  const cx = st.x + TILE * 0.5;
  const cy = st.y + TILE * 0.44;
  const breathe = 1 + Math.sin(t * 2.2) * 0.035;
  ctx.save();
  ctx.translate(cx, cy);
  if (twitching) ctx.translate(Math.sin(t * 28) * 1.4, 0);
  ctx.scale(breathe, 2 - breathe);
  // Shadow
  ctx.fillStyle = 'rgba(20, 12, 8, 0.32)';
  ctx.beginPath(); ctx.ellipse(0, 6, 21, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Plump curled tabby body
  ctx.fillStyle = '#ea8a3c';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 1, 19, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Stripes
  ctx.strokeStyle = '#9a4414'; ctx.lineWidth = 2.2;
  for (const sx of [-7, 0, 7]) {
    ctx.beginPath(); ctx.moveTo(sx, -10); ctx.lineTo(sx + 1.5, -2); ctx.stroke();
  }
  // Tucked sleeping head
  ctx.fillStyle = '#f3a15c';
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(-10, -2, 9.5, 8.2, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Little ears
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(-10 + s * 4, -8); ctx.lineTo(-10 + s * 7.5, -13); ctx.lineTo(-10 + s * 8.5, -6); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  // Closed sleepy eyes
  ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-13, -2, 1.8, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.moveTo(-5.8, -1.6); ctx.arc(-7.5, -2, 1.8, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  // Floating Zzz
  ctx.fillStyle = twitching ? '#fef08a' : '#fffbeb';
  ctx.font = '900 10px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  const zLift = (t * 14) % 14;
  ctx.globalAlpha = 1 - zLift / 15;
  ctx.fillText(twitching ? '!' : 'Z', 10 + zLift * 0.25, -10 - zLift);
  ctx.restore();
}

export function drawSubwayBrakeWarning(ctx, t) {
  ctx.save();
  const flash = 0.22 + 0.18 * Math.sin(t * 22);
  ctx.fillStyle = 'rgba(250, 204, 21, ' + flash.toFixed(2) + ')';
  ctx.fillRect(0, SKY_H, WORLD_W, 8);
  ctx.fillRect(0, WORLD_H - 8, WORLD_W, 8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(WORLD_W * 0.5 - 56, FLOOR_TOP_Y + 6, 112, 22, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 11px "Nunito", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BRAKE JOLT!', WORLD_W * 0.5, FLOOR_TOP_Y + 17.5);
  ctx.restore();
}
