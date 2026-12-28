import { dom, game, pushParticle } from './state.js';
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
// 4×5 MULTI-FRAME WALK-CYCLE SPRITE SHEET RENDERER
//   Grid layout (0-indexed; cellW = img.width / 4, cellH = img.height / 5):
//     Row 0 (Down/Front, 90°, +Y): Cols 0–3 (Col 1 = neutral standing)
//     Row 1 (Right,       0°, +X): Cols 0–3 (Col 1 = neutral standing)
//     Row 2 (Left,      180°, -X): Cols 0–3 (Col 1 = neutral standing)
//     Row 3 (Up/Back,   270°, -Y): Cols 0–3 (Col 1 = neutral standing)
//     Row 4 (Action Row):
//       Col 0: Front idle happy blink (closed eyes)
//       Col 1: Unused in gameplay (real held item renders over Rows 0–3)
//       Col 2: Dashing Right (flipX when Math.cos(facingAngle) < 0)
//       Col 3: Unused in gameplay (no baked-in cutting board overlap)
// =========================================================================
const SHEET_COLS = 4;
const SHEET_ROWS = 5;
const DRAW_SIZE = 62;
const STAND_ANCHOR_Y = 0.988; // rows 0–3 & blink feet bottom (~442/448) rest squarely on (0, 0)
const DASH_ANCHOR_Y = 0.96;   // row 4, col 2 dash feet bottom (~430/448)
const WALK_FPS_AT_FULL = 9.0; // target 8–10 fps at full walk speed (235 px/s)
const FULL_WALK_SPEED = 235;
const MAX_LEAN_RAD = 0.03;    // subtle ±0.03 rad horizontal velocity lean
const HYSTERESIS_RAD = (10 * Math.PI) / 180; // ~10° margin prevents diagonal row flicker

// Cardinal row center angles in Canvas coords (+X Right, +Y Down)
const CARDINAL_ANGLES = [
  Math.PI / 2,       // Row 0: Down / Front (90°)
  0,                 // Row 1: Right (0°)
  Math.PI,           // Row 2: Left (180°)
  (3 * Math.PI) / 2  // Row 3: Up / Back (270°)
];
// Tie-break order favors Front (Row 0) on 45°/135° and Back (Row 3) on 225°/315°
const CARDINAL_PRIORITY = [0, 3, 1, 2];

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function angleDist(a, b) {
  let d = Math.abs((a - b) % (Math.PI * 2));
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

function pickCardinalRow(normAng, prevRow) {
  if (prevRow !== null && prevRow !== undefined) {
    if (angleDist(normAng, CARDINAL_ANGLES[prevRow]) <= Math.PI / 4 + HYSTERESIS_RAD) {
      return prevRow;
    }
  }
  let bestRow = CARDINAL_PRIORITY[0];
  let bestDist = Infinity;
  for (const r of CARDINAL_PRIORITY) {
    const d = angleDist(normAng, CARDINAL_ANGLES[r]);
    if (d < bestDist) {
      bestDist = d;
      bestRow = r;
    }
  }
  return bestRow;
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

function spawnStridePuff(c, ca) {
  const dir = Math.abs(ca) > 0.25 ? Math.sign(ca) : 0;
  for (let i = 0; i < 2; i++) {
    pushParticle({
      x: c.x - dir * 5 + (Math.random() - 0.5) * 9,
      y: c.y + 15 + (Math.random() - 0.5) * 2,
      vx: -dir * (16 + Math.random() * 14) + (Math.random() - 0.5) * 16,
      vy: -7 - Math.random() * 9,
      color: 'rgba(255, 248, 235, 0.48)',
      size: 2.5 + Math.random() * 1.4,
      life: 0.22,
      maxLife: 0.22,
      kind: 'puff',
      gravity: 0,
      drag: 2.8,
      grow: 2.2,
      spin: 0,
      spinVel: 0,
      ambient: true
    }, true);
  }
}

function drawChopMotionTicks(ctx, ca, sa, pulse, accentCol) {
  const cx = ca * 14;
  const cy = -14 + sa * 8;
  const ext = 2.5 + pulse * 3.0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = accentCol;
  ctx.globalAlpha = 0.6 + pulse * 0.35;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-15, -3); ctx.lineTo(-15 - ext, -3 - ext * 0.5);
  ctx.moveTo(-16, 4); ctx.lineTo(-16 - ext * 0.9, 4 + ext * 0.2);
  ctx.moveTo(15, -3); ctx.lineTo(15 + ext, -3 - ext * 0.5);
  ctx.moveTo(16, 4); ctx.lineTo(16 + ext * 0.9, 4 + ext * 0.2);
  ctx.stroke();
  ctx.restore();
}

// Per-chef walk-cycle, hysteresis, lean, and independent blink state
function getWalkState(c, normAng, speed, ca, isDashing, isChopping) {
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
  const targetLean = (isDashing || isChopping) ? 0 : clamp((c.vx || 0) / FULL_WALK_SPEED, -1, 1) * MAX_LEAN_RAD;
  const isMoving = speed > 14 && !isDashing && !isChopping;

  let st = c._walk4x5;
  if (!st) {
    st = {
      lastTime: now,
      row: pickCardinalRow(normAng, null),
      walkAccum: 1,       // start on neutral standing pose (Col 1)
      prevCol: 1,
      lean: targetLean,
      // Independent random blink timer: every 2.5–4.5s for ~140ms
      blinkCountdown: 2.5 + Math.random() * 2.0,
      blinkLeft: 0
    };
    c._walk4x5 = st;
    return { st, col: isMoving ? Math.floor(st.walkAccum) : 1, isMoving };
  }

  const dt = now < st.lastTime ? 0 : clamp(now - st.lastTime, 0, 0.05);
  st.lastTime = now;

  // Cardinal direction with ~10° hysteresis margin to eliminate diagonal row flicker
  st.row = pickCardinalRow(normAng, st.row);

  // Smooth exponential damping on subtle horizontal velocity lean
  if (dt > 0) {
    st.lean += (targetLean - st.lean) * (1 - Math.exp(-12 * dt));
  }

  // Advance walk-cycle accumulator strictly proportional to ground speed (~9 fps @ 235 px/s)
  let col = 1;
  if (isMoving) {
    const fps = (speed / FULL_WALK_SPEED) * WALK_FPS_AT_FULL;
    st.walkAccum = (st.walkAccum + dt * fps) % 4;
    col = Math.floor(st.walkAccum);

    // Subtle soft footstep dust puffs on stride peaks (Col 0 and Col 2)
    if (col !== st.prevCol && (col === 0 || col === 2) && speed > 45 && game.state === 'PLAYING') {
      spawnStridePuff(c, ca);
    }
  } else {
    st.walkAccum = 1;
    col = 1;
  }
  st.prevCol = col;

  // Independent random happy blink timer (idle & facing front Row 0 only)
  if (dt > 0) {
    if (st.blinkLeft > 0) {
      st.blinkLeft = Math.max(0, st.blinkLeft - dt);
    } else {
      st.blinkCountdown -= dt;
      if (st.blinkCountdown <= 0) {
        st.blinkLeft = 0.14;
        st.blinkCountdown = 2.5 + Math.random() * 2.0;
      }
    }
  }

  return { st, col, isMoving };
}

function drawSheetCell(ctx, img, cellW, cellH, col, row, anchorY) {
  ctx.drawImage(
    img,
    col * cellW, row * cellH, cellW, cellH,
    -DRAW_SIZE / 2, -DRAW_SIZE * anchorY, DRAW_SIZE, DRAW_SIZE
  );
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
  const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const itemBehind = sa < -0.15;

  const speed = Math.hypot(c.vx || 0, c.vy || 0);
  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;

  const { st, col: walkCol, isMoving } = getWalkState(c, normAng, speed, ca, isDashing, isChopping);

  // Held item rendered cleanly in front/behind active directional frame (never Row 4, Col 1)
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
      // Row 4, Col 2: Dashing Right (flip horizontally when moving left: Math.cos(facingAngle) < 0)
      if (ca < 0) ctx.scale(-1, 1);
      drawSheetCell(ctx, sheet.img, cellW, cellH, 2, 4, DASH_ANCHOR_Y);
    } else if (isChopping) {
      // Active directional row (Col 1) with rhythmic downward micro-squash & motion ticks (NEVER Row 4, Col 3)
      const pulse = Math.pow(Math.max(0, Math.sin((game.totalTime || 0) * 20)), 2);
      ctx.save();
      ctx.scale(1 + pulse * 0.05, 1 - pulse * 0.07);
      drawSheetCell(ctx, sheet.img, cellW, cellH, 1, st.row, STAND_ANCHOR_Y);
      ctx.restore();
      drawChopMotionTicks(ctx, ca, sa, pulse, ringCol);
    } else {
      // Subtle ±0.03 rad horizontal velocity lean into travel (zero vertical bounce or waddle)
      if (st.lean) ctx.rotate(st.lean);

      // Real illustrated happy blink (Row 4, Col 0) only when idle & facing Down/Front (Row 0)
      const showBlink = !isMoving && st.row === 0 && st.blinkLeft > 0 && c.blinkTimer < 90;
      if (showBlink) {
        drawSheetCell(ctx, sheet.img, cellW, cellH, 0, 4, STAND_ANCHOR_Y);
      } else {
        drawSheetCell(ctx, sheet.img, cellW, cellH, walkCol, st.row, STAND_ANCHOR_Y);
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
