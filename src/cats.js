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
// 4x3 PRE-RENDERED SPRITE SHEETS (PUBLIC / ASSETS)
//   Row 0 (y=0): 0: 0° Right | 1: 45° Front-Right | 2: 90° Front | 3: 135° Front-Left
//   Row 1 (y=1): 0: 180° Left | 1: 225° Back-Left | 2: 270° Back | 3: 315° Back-Right
//   Row 2 (y=2): 0: Idle (90°) | 1: Holding | 2: Dashing (Right) | 3: Chopping
// =========================================================================
const SHEET_COLS = 4;
const SHEET_ROWS = 3;
const DRAW_SIZE = 68; // ~58px visible cat height inside each 576x576 cell
const STAND_ANCHOR_Y = 0.92;  // paws sit ~530/576 from top of cell
const DASH_ANCHOR_Y = 0.84;   // slight airborne lift above ground shadow
const CHOP_ANCHOR_Y = 0.885;  // cutting board rests ~510/576 from top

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

function drawFallbackCat(ctx, isCalico, outline, bodyColor, accentColor) {
  ctx.save();
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -18, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Simple ear triangles so silhouette reads clearly while loading
  ctx.beginPath();
  ctx.moveTo(-12, -26); ctx.lineTo(-10, -37); ctx.lineTo(-3, -30); ctx.closePath();
  ctx.moveTo(12, -26); ctx.lineTo(10, -37); ctx.lineTo(3, -30); ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Accent badge dot
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, -14, isCalico ? 5 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// =========================================================================
// SPRITE-SHEET CHIBI CHEF RENDERER (OFELIA & STELLA)
// Ground shadow ring pivot anchored at (0, 0) via translate(c.x, c.y + 17)
// =========================================================================
export function drawChef(c) {
  const ctx = dom.ctx;
  const isCalico = c.idx === 0;
  const isMine = c.idx === game.activeChefIdx;
  const outline = '#2b1d19';
  const fallbackFill = isCalico ? '#f59e0b' : '#14b8a6';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';

  const ang = Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX);
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const itemBehind = sa < -0.15;

  const speed = Math.hypot(c.vx, c.vy);
  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;
  const isMoving = speed > 12 || isDashing;
  const walkSin = isMoving ? Math.sin(c.walkPhase) : 0;

  // Subtle procedural bounce & squash/stretch for lively movement feel
  const breath = isMoving ? 0 : Math.sin(game.totalTime * 2.8 + c.idx) * 0.015;
  const chopBob = isChopping ? Math.abs(Math.sin(game.totalTime * 22)) * -2.2 : 0;
  const bobY = (isMoving && !isDashing ? Math.abs(walkSin) * -3.0 : Math.sin(game.totalTime * 3 + c.idx) * 0.6)
    + chopBob + (c.hopY || 0);
  const animScaleX = (c.scaleX || 1) * (1 + breath);
  const animScaleY = (c.scaleY || 1) * (1 - breath);
  const shadowShrink = Math.max(0.75, 1 + (c.hopY || 0) * 0.025);

  // Held item position aligned naturally with chef body center
  const holdWorldX = c.x + ca * 19;
  const holdWorldY = c.y + 5 + sa * 9.5;
  if (c.held && itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }

  ctx.save();
  // Translate to ground shadow pivot (0, 0) while preserving exact kitchen floor height (c.y + 17)
  ctx.translate(c.x, c.y + 17);

  // Soft ground shadow at (0, 0)
  ctx.fillStyle = 'rgba(15, 10, 25, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * shadowShrink, 6.5 * shadowShrink, 0, 0, Math.PI * 2);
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

  // Apply lively bob, subtle lean, and squash/stretch
  ctx.translate(0, bobY);
  if (c.tilt) ctx.rotate(isDashing ? c.tilt * 0.35 : c.tilt);
  ctx.scale(animScaleX, animScaleY);

  const sheet = SPRITE_SHEETS[c.idx] || SPRITE_SHEETS[0];
  if (sheet && sheet.loaded && sheet.img.naturalWidth > 0) {
    const cellW = sheet.img.naturalWidth / SHEET_COLS;
    const cellH = sheet.img.naturalHeight / SHEET_ROWS;

    // Nearest of 8 directional frames (Rows 0 & 1) for normal movement and holding
    const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const dirIdx = Math.round(normAng / (Math.PI / 4)) % 8;
    let row = Math.floor(dirIdx / SHEET_COLS);
    let col = dirIdx % SHEET_COLS;
    let flipX = false;
    let anchorY = STAND_ANCHOR_Y;

    if (isDashing) {
      // Row 2, Col 2: Dashing (Right); flip horizontally when dashing left
      row = 2;
      col = 2;
      flipX = ca < -0.1;
      anchorY = DASH_ANCHOR_Y;
    } else if (isChopping && sa >= -0.25) {
      // Row 2, Col 3: Chopping (front/side); directional frame bob when facing away
      row = 2;
      col = 3;
      anchorY = CHOP_ANCHOR_Y;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    if (flipX) ctx.scale(-1, 1);

    ctx.drawImage(
      sheet.img,
      col * cellW, row * cellH, cellW, cellH,
      -DRAW_SIZE / 2, -DRAW_SIZE * anchorY, DRAW_SIZE, DRAW_SIZE
    );
    ctx.restore();
  } else {
    drawFallbackCat(ctx, isCalico, outline, fallbackFill, '#fff9f0');
  }

  ctx.restore(); // end chef

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
