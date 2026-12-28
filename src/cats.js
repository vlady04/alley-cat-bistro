import { dom, game } from './state.js';
import { drawItemIcon } from './kitchen.js';

// =========================================================================
// MINI SVG CHIBI CAT FACES (TITLE SCREEN & SWAP BUTTON)
// =========================================================================
export function getMiniChibiSVG(isCalico) {
  if (isCalico) {
    return '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' +
      '<path d="M9 17 L7 7 L16 12 Z" fill="#1A191D" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M31 17 L33 7 L24 12 Z" fill="#1A191D" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M10 15 L9.5 9.5 L14 12.2 Z" fill="#D97A2E"/>' +
      '<path d="M30 15 L30.5 9.5 L26 12.2 Z" fill="#D97A2E"/>' +
      '<ellipse cx="20" cy="23" rx="13.5" ry="11" fill="#FDFBF7" stroke="#231715" stroke-width="2"/>' +
      '<path d="M7.2 22.8 C7.2 15 14 12.4 18.8 14.5 C18.2 19.2 16.8 27 12 26.8 C9.2 26.7 7.4 24.9 7.2 22.8 Z" fill="#1A191D"/>' +
      '<path d="M32.8 22.8 C32.8 15 26 12.4 21.2 14.5 C21.8 19.2 23.2 27 28 26.8 C30.8 26.7 32.6 24.9 32.8 22.8 Z" fill="#1A191D"/>' +
      '<ellipse cx="20" cy="14.2" rx="4.2" ry="3.0" fill="#D97A2E"/>' +
      '<path d="M14 11 C13 6 17 4 20 6 C23 4 27 6 26 11 Z" fill="#ffffff" stroke="#231715" stroke-width="1.8"/>' +
      '<ellipse cx="14.7" cy="22.4" rx="2.5" ry="2.8" fill="#8BAA6F"/><ellipse cx="14.7" cy="23.1" rx="1.65" ry="1.55" fill="#A3BE88"/><ellipse cx="14.7" cy="22.6" rx="1.05" ry="1.45" fill="#18181b"/><circle cx="14" cy="21.4" r="0.9" fill="#fff"/>' +
      '<ellipse cx="25.3" cy="22.4" rx="2.5" ry="2.8" fill="#8BAA6F"/><ellipse cx="25.3" cy="23.1" rx="1.65" ry="1.55" fill="#A3BE88"/><ellipse cx="25.3" cy="22.6" rx="1.05" ry="1.45" fill="#18181b"/><circle cx="24.6" cy="21.4" r="0.9" fill="#fff"/>' +
      '<polygon points="18.6,25.5 21.4,25.5 20,27.3" fill="#F4A7B9"/>' +
      '<path d="M17.2 28.2 Q18.6 29.8 20 28.2 Q21.4 29.8 22.8 28.2" fill="none" stroke="#231715" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M11.5 32.8 Q20 35.8 28.5 32.8" fill="none" stroke="#F7B8C8" stroke-width="2.6" stroke-linecap="round"/>' +
      '</svg>';
  }
  return '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' +
    '<path d="M9 17 L7 7 L16 12 Z" fill="#1A191D" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M31 17 L33 7 L24 12 Z" fill="#1A191D" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M10 15 L9.5 10 L14 12.5 Z" fill="#2D2B33"/>' +
    '<path d="M30 15 L30.5 10 L26 12.5 Z" fill="#2D2B33"/>' +
    '<ellipse cx="20" cy="23" rx="13.5" ry="11" fill="#1A191D" stroke="#231715" stroke-width="2"/>' +
    '<path d="M12 16 Q20 12 28 16" fill="none" stroke="#2D2B33" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M14 11 C13 6 17 4 20 6 C23 4 27 6 26 11 Z" fill="#ffffff" stroke="#231715" stroke-width="1.8"/>' +
    '<ellipse cx="14.8" cy="22.8" rx="2.6" ry="2.9" fill="#A2D157"/><ellipse cx="14.8" cy="23.5" rx="1.75" ry="1.6" fill="#BCE67E"/><ellipse cx="14.9" cy="23.1" rx="1.1" ry="1.6" fill="#18181b"/><circle cx="14.0" cy="21.7" r="0.95" fill="#fff"/>' +
    '<ellipse cx="25.2" cy="22.8" rx="2.6" ry="2.9" fill="#A2D157"/><ellipse cx="25.2" cy="23.5" rx="1.75" ry="1.6" fill="#BCE67E"/><ellipse cx="25.1" cy="23.1" rx="1.1" ry="1.6" fill="#18181b"/><circle cx="24.4" cy="21.7" r="0.95" fill="#fff"/>' +
    '<polygon points="18.7,25.6 21.3,25.6 20,27.2" fill="#2E2C33"/>' +
    '<path d="M17.2 28.2 Q18.6 29.8 20 28.2 Q21.4 29.8 22.8 28.2" fill="none" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M11.5 32.8 Q20 35.8 28.5 32.8" fill="none" stroke="#F4F6F8" stroke-width="2.6" stroke-linecap="round"/>' +
    '<circle cx="20" cy="35.6" r="2.4" fill="#F4F6F8"/><circle cx="20" cy="35.6" r="1.05" fill="#F4C430"/>' +
    '</svg>';
}

// =========================================================================
// CHEF FACTORY
// =========================================================================
export function createChef(idx, x, y) {
  return {
    idx,
    name: idx === 0 ? 'Ofelia' : 'Stella',
    x, y,
    vx: 0, vy: 0,
    radius: 19,
    facingAngle: Math.PI / 2,
    facingX: 0, facingY: 1,
    held: null,
    walkPhase: 0,
    dashTimer: 0,
    dashCooldown: 0,
    blinkTimer: 2 + Math.random() * 2,
    blinking: false,
    scaleX: 1, scaleY: 1,
    hopY: 0, hopVy: 0,
    tilt: 0,
    workTimer: 0,
    autoStationId: null
  };
}

// =========================================================================
// PURE 2D CANVAS 16-DIRECTION 4×5 SPRITE SHEET RENDERER
//   Grid layout (cellW = img.width / 4, cellH = img.height / 5):
//     Row 0 (y=0):   0° Right  |  22.5°      |  45° Front-Right |  67.5°
//     Row 1 (y=1):  90° Front  | 112.5°      | 135° Front-Left  | 157.5°
//     Row 2 (y=2): 180° Left   | 202.5°      | 225° Back-Left   | 247.5°
//     Row 3 (y=3): 270° Back   | 292.5°      | 315° Back-Right  | 337.5°
//     Row 4 (y=4): Col 0: Idle | Col 1: (unused in gameplay) | Col 2: Dash | Col 3: Chop
// =========================================================================
const SHEET_COLS = 4;
const SHEET_ROWS = 5;
const DRAW_SIZE = 62;
const STAND_ANCHOR_Y = 0.985; // rows 0–3 feet bottom (~441/448) rest squarely on (0, 0)
const DASH_ANCHOR_Y = 0.955;  // row 4, col 2 dash feet bottom (~424/448)
const CHOP_ANCHOR_Y = 0.975;  // row 4, col 3 chopping base (~438/448)
const CROSSFADE_DURATION = 0.065; // ~65ms smooth turn-crossfade
const MAX_LEAN_RAD = 0.035;   // subtle ±0.035 rad velocity lean into horizontal travel

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function loadSpriteSheet(src) {
  const entry = { img: new Image(), loaded: false, failed: false };
  entry.img.decoding = 'async';
  entry.img.onload = () => {
    entry.loaded = entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0;
  };
  entry.img.onerror = () => {
    entry.failed = true;
  };
  entry.img.src = src;
  return entry;
}

const SPRITE_SHEETS = [
  loadSpriteSheet('/assets/ofelia.png'), // 0 = Ofelia (Calico)
  loadSpriteSheet('/assets/stella.png')  // 1 = Stella (Black Cat)
];

function drawFallbackCat(ctx, isCalico, bodyColor, accentColor) {
  ctx.save();
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -18, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-12, -26); ctx.lineTo(-10, -37); ctx.lineTo(-3, -30); ctx.closePath();
  ctx.moveTo(12, -26); ctx.lineTo(10, -37); ctx.lineTo(3, -30); ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, -14, isCalico ? 5 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Per-chef crossfade & lean state (lazy-initialized for zero cross-file coupling)
function getSpriteState(c, dirIndex, isDashing) {
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
  const targetLean = isDashing ? 0 : clamp((c.vx || 0) / 235, -1, 1) * MAX_LEAN_RAD;

  let st = c._sprite16;
  if (!st) {
    st = {
      lastTime: now,
      prevDirIdx: dirIndex,
      currDirIdx: dirIndex,
      fadeStart: -99,
      lean: targetLean
    };
    c._sprite16 = st;
    return st;
  }

  const dt = now < st.lastTime ? 0 : clamp(now - st.lastTime, 0, 0.05);
  st.lastTime = now;

  // Smooth exponential damping on subtle horizontal velocity lean
  if (dt > 0) {
    st.lean += (targetLean - st.lean) * (1 - Math.exp(-12 * dt));
  }

  if (st.currDirIdx !== dirIndex) {
    st.prevDirIdx = st.currDirIdx;
    st.currDirIdx = dirIndex;
    st.fadeStart = now;
  }

  return st;
}

function drawSheetCell(ctx, img, cellW, cellH, col, row, anchorY, alpha = 1) {
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.drawImage(
    img,
    col * cellW, row * cellH, cellW, cellH,
    -DRAW_SIZE / 2, -DRAW_SIZE * anchorY, DRAW_SIZE, DRAW_SIZE
  );
  ctx.restore();
}

// =========================================================================
// PUBLIC CHEF RENDERER (OFELIA & STELLA)
// Ground shadow ring pivot anchored at (0, 0) via translate(c.x, c.y + 17)
// =========================================================================
export function drawChef(c) {
  const ctx = dom.ctx;
  const isCalico = c.idx === 0;
  const isMine = c.idx === game.activeChefIdx;
  const fallbackFill = isCalico ? '#f59e0b' : '#14b8a6';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';

  const ang = Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX);
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const itemBehind = sa < -0.15;

  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;

  // Exact 16-direction angle mapping (Canvas +X Right, +Y Down; 22.5° steps):
  //   0→3 (R0): 0°, 22.5°, 45°, 67.5°   |  4→7 (R1): 90°, 112.5°, 135°, 157.5°
  //   8→11 (R2): 180°, 202.5°, 225°, 247.5° | 12→15 (R3): 270°, 292.5°, 315°, 337.5°
  const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dirIndex = Math.round(normAng / (Math.PI / 8)) % 16;

  const st = getSpriteState(c, dirIndex, isDashing);

  // Held item grounded at paw height (never using Row 4, Col 1 baked-in salmon)
  const holdWorldX = c.x + ca * 14.5;
  const holdWorldY = c.y + 3.2 + sa * 6.5;
  if (c.held && itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }

  ctx.save();
  // Translate to ground shadow pivot (0, 0) matching kitchen floor height
  ctx.translate(c.x, c.y + 17);

  // Soft ground shadow firmly anchored at (0, 0)
  const shadowScaleX = isDashing ? 1.1 : 1.0;
  ctx.fillStyle = 'rgba(15, 10, 25, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * shadowScaleX, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 360° ground shadow ring + directional arc/chevron centered at (0, 0)
  if (game.state === 'PLAYING') {
    ctx.save();
    ctx.globalAlpha = isMine ? 1 : 0.48;
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = isMine ? 2.4 : 1.6;
    if (isMine) {
      ctx.shadowColor = ringCol;
      ctx.shadowBlur = 9;
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (isMine) {
      ctx.strokeStyle = '#fff9f0';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 9.5, 0, ang - 0.42, ang + 0.42);
      ctx.stroke();
    }

    ctx.shadowBlur = isMine ? 6 : 0;
    ctx.translate(ca * 25.5, sa * 11.2);
    ctx.rotate(ang);
    ctx.fillStyle = ringCol;
    ctx.beginPath();
    ctx.moveTo(6.0, 0);
    ctx.lineTo(-2.8, -4.0);
    ctx.lineTo(-1.0, 0);
    ctx.lineTo(-2.8, 4.0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const sheet = SPRITE_SHEETS[c.idx] || SPRITE_SHEETS[0];
  if (sheet && sheet.loaded && sheet.img.naturalWidth > 0) {
    const cellW = sheet.img.naturalWidth / SHEET_COLS;
    const cellH = sheet.img.naturalHeight / SHEET_ROWS;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    if (isDashing) {
      // Row 4, Col 2: Dashing (Right) — flip horizontally only when moving left (cos(facingAngle) < 0)
      if (ca < 0) ctx.scale(-1, 1);
      drawSheetCell(ctx, sheet.img, cellW, cellH, 2, 4, DASH_ANCHOR_Y, 1);
    } else if (isChopping) {
      // Row 4, Col 3: Chopping with a subtle, grounded downward pulse synced to chop progress
      const pulse = Math.max(0, Math.sin((c.workTimer || 0) * Math.PI * 10));
      ctx.scale(1 + pulse * 0.035, 1 - pulse * 0.045);
      drawSheetCell(ctx, sheet.img, cellW, cellH, 3, 4, CHOP_ANCHOR_Y, 1);
    } else {
      // Rows 0–3: 16-direction frame (also used for Holding so real held item never clashes with Row 4, Col 1)
      if (st.lean) ctx.rotate(st.lean);

      const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
      const elapsed = now - st.fadeStart;
      const crossfading = st.prevDirIdx !== st.currDirIdx && elapsed >= 0 && elapsed < CROSSFADE_DURATION;

      if (crossfading) {
        const t = elapsed / CROSSFADE_DURATION;
        const prevRow = Math.floor(st.prevDirIdx / SHEET_COLS);
        const prevCol = st.prevDirIdx % SHEET_COLS;
        const currRow = Math.floor(st.currDirIdx / SHEET_COLS);
        const currCol = st.currDirIdx % SHEET_COLS;
        drawSheetCell(ctx, sheet.img, cellW, cellH, prevCol, prevRow, STAND_ANCHOR_Y, 1 - t);
        drawSheetCell(ctx, sheet.img, cellW, cellH, currCol, currRow, STAND_ANCHOR_Y, t);
      } else {
        const row = Math.floor(dirIndex / SHEET_COLS);
        const col = dirIndex % SHEET_COLS;
        drawSheetCell(ctx, sheet.img, cellW, cellH, col, row, STAND_ANCHOR_Y, 1);
      }
    }

    ctx.restore();
  } else {
    drawFallbackCat(ctx, isCalico, fallbackFill, '#fff9f0');
  }

  ctx.restore();

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
