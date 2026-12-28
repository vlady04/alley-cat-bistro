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
// HYBRID PUPPET RIG — LIMBLESS 4x3 PNG SPRITES + 60FPS ANIMATED LIMBS
//   Row 0 (y=0): 0: 0° Right | 1: 45° Front-Right | 2: 90° Front | 3: 135° Front-Left
//   Row 1 (y=1): 0: 180° Left | 1: 225° Back-Left | 2: 270° Back | 3: 315° Back-Right
//   Row 2 (y=2): 0: Idle (90°) | 1: Holding | 2: Dashing (Right) | 3: Chopping
// =========================================================================
const SHEET_COLS = 4;
const SHEET_ROWS = 3;
const DRAW_SIZE = 62;         // ~58px total height including stepping feet
const STAND_ANCHOR_Y = 1.01;  // torso bottom (550/576) sits at local y ≈ -3.4 so feet rest on (0,0)
const DASH_ANCHOR_Y = 0.99;   // slightly lifted airborne sprint lean above ground ring
const CHOP_ANCHOR_Y = 1.005;  // grounded stance while chopping

const LIMB_INK = '#1E1B18';
const LIMB_STROKE = 2.2;
const TURN_POP_DURATION = 0.1; // 100ms horizontal pop (0.88 -> 1.0) on 8-angle snap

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

function getLimbPalette(isCalico) {
  if (isCalico) {
    return {
      paw: '#FDFBF7',
      upper: '#1A191D',
      accent: '#D97A2E',
      tailBase: '#1A191D',
      tailAccent: '#D97A2E',
      highlight: null
    };
  }
  return {
    paw: '#1A191D',
    upper: '#1A191D',
    accent: null,
    tailBase: '#1A191D',
    tailAccent: null,
    highlight: '#2E2C33'
  };
}

function drawFallbackCat(ctx, isCalico, bodyColor, accentColor) {
  ctx.save();
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = LIMB_STROKE;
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

// Smooth quadratic Bezier wagging tail anchored to the rump
function drawPuppetTail(ctx, pal, isCalico, ca, sa, time, isMoving, isDashing, forceRightDash) {
  const rate = isDashing ? 16 : (isMoving ? 9.5 : 4.5);
  const amp = isDashing ? 4.8 : (isMoving ? 5.2 : 3.6);
  const sway = Math.sin(time * rate) * amp;

  let baseX, baseY, ctrlX, ctrlY, tipX, tipY;
  if (forceRightDash) {
    // Trailing straight behind the leaning right-facing dash pose (flipped horizontally when dashing left)
    baseX = -8.5;
    baseY = -10.5;
    ctrlX = -19.5;
    ctrlY = -14.5 + sway * 0.55;
    tipX = -25.0;
    tipY = -22.5 + sway;
  } else if (sa < -0.2) {
    // Back & back-diagonal views (225°–315°): rises over the lower back mantle
    baseX = -ca * 2.5;
    baseY = -6.8;
    ctrlX = -ca * 6.5 + sway * 0.65;
    ctrlY = -15.5;
    tipX = -ca * 3.0 + sway * 1.15;
    tipY = -23.5;
  } else if (Math.abs(ca) < 0.35 && sa >= 0.35) {
    // Front view (90°): peeks playfully around the lower-right side of the torso
    baseX = 6.2;
    baseY = -7.0;
    ctrlX = 16.5;
    ctrlY = -9.5 + sway * 0.45;
    tipX = 15.8 + sway * 0.85;
    tipY = -19.8;
  } else {
    // Side & front-diagonal views (0°, 45°, 135°, 180°): extends opposite facing direction
    const side = ca >= 0 ? -1 : 1;
    baseX = side * 7.8;
    baseY = -7.2;
    ctrlX = side * 18.8;
    ctrlY = -10.5 + sway * 0.5;
    tipX = side * 16.8 + sway * 0.8;
    tipY = -21.8;
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Crisp outer ink stroke matching PNG sprite linework
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = 8.4;
  ctx.stroke();

  // Inner tail fill
  ctx.strokeStyle = pal.tailBase;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  if (isCalico) {
    // Calico ginger-orange band & tip accent along Ofelia's dark tail
    const mx = 0.25 * baseX + 0.5 * ctrlX + 0.25 * tipX;
    const my = 0.25 * baseY + 0.5 * ctrlY + 0.25 * tipY;
    ctx.fillStyle = pal.tailAccent;
    ctx.beginPath();
    ctx.arc(mx, my, 2.0, 0, Math.PI * 2);
    ctx.arc(tipX, tipY, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.highlight) {
    // Subtle dark charcoal sheen highlight along Stella's sleek black tail
    const mx = 0.35 * baseX + 0.45 * ctrlX + 0.2 * tipX;
    const my = 0.35 * baseY + 0.45 * ctrlY + 0.2 * tipY;
    ctx.strokeStyle = pal.highlight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mx, my - 0.6);
    ctx.lineTo(tipX - 0.4, tipY + 1.0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoundedFoot(ctx, x, y, rx, ry, rot, pal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = pal.paw;
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = LIMB_STROKE;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.highlight) {
    ctx.fillStyle = pal.highlight;
    ctx.beginPath();
    ctx.ellipse(-rx * 0.22, -ry * 0.26, rx * 0.4, ry * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPuppetFeet(ctx, pal, walkPhase, ca, sa, isMoving, isDashing) {
  if (isDashing) {
    // Sprint pose stretched back behind the leaning right-facing dash torso
    drawRoundedFoot(ctx, -10.8, -4.6, 4.6, 2.7, -0.45, pal);
    drawRoundedFoot(ctx, -5.2, -1.8, 4.4, 2.6, -0.32, pal);
    return;
  }

  const sideMode = Math.abs(ca) > 0.68 && Math.abs(sa) < 0.55;
  const baseSpread = sideMode ? 3.8 : 5.4;

  let lx = -baseSpread;
  let rx = baseSpread;
  let ly = -1.6;
  let ry = -1.6;
  let lRot = -0.06;
  let rRot = 0.06;

  if (isMoving) {
    // Alternating elliptical walk stride driven by sin/cos of walkPhase
    const lSin = Math.sin(walkPhase);
    const lCos = Math.cos(walkPhase);
    const rSin = Math.sin(walkPhase + Math.PI);
    const rCos = Math.cos(walkPhase + Math.PI);

    if (sideMode) {
      const dir = ca >= 0 ? 1 : -1;
      lx = lCos * 4.8 * dir;
      rx = rCos * 4.8 * dir;
      ly = -1.8 - Math.max(0, lSin) * 3.8;
      ry = -1.8 - Math.max(0, rSin) * 3.8;
      lRot = lCos * 0.25 * dir;
      rRot = rCos * 0.25 * dir;
    } else {
      lx = -baseSpread + lCos * 1.4;
      rx = baseSpread + rCos * 1.4;
      ly = -1.6 - Math.max(0, lSin) * 4.0;
      ry = -1.6 - Math.max(0, rSin) * 4.0;
      lRot = -0.1 + lSin * 0.14;
      rRot = 0.1 - rSin * 0.14;
    }
  }

  drawRoundedFoot(ctx, lx, ly, 4.2, 2.9, lRot, pal);
  drawRoundedFoot(ctx, rx, ry, 4.2, 2.9, rRot, pal);
}

function drawRoundedArm(ctx, sx, sy, px, py, rot, pal, isCalico, useCalicoCap, isRightArm) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rot);

  // Subtle dark/ginger upper arm cap matching Ofelia's calico coat
  if (isCalico && useCalicoCap) {
    const capCol = isRightArm ? pal.accent : pal.upper;
    ctx.fillStyle = capCol;
    ctx.strokeStyle = LIMB_INK;
    ctx.lineWidth = LIMB_STROKE;
    ctx.beginPath();
    ctx.ellipse((sx - px) * 0.35, -1.6, 3.0, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = pal.paw;
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = LIMB_STROKE;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.3, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.highlight) {
    ctx.fillStyle = pal.highlight;
    ctx.beginPath();
    ctx.ellipse(-0.7, -0.9, 1.3, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPuppetArms(ctx, pal, isCalico, opts) {
  const { walkPhase, ca, sa, isMoving, isDashing, isChopping, isHolding, time, layer } = opts;
  const sideProfile = Math.abs(ca) > 0.68 && Math.abs(sa) < 0.55;
  const isBackView = sa < -0.2;

  if (isDashing) {
    // Reach tucked/forward with the leaning right-facing dash pose (flipped horizontally when dashing left)
    if (layer === 'back') {
      drawRoundedArm(ctx, 4.0, -14.5, 9.2, -13.5, 0.55, pal, isCalico, true, true);
    } else {
      drawRoundedArm(ctx, 1.5, -13.2, 7.6, -10.8, 0.65, pal, isCalico, true, false);
    }
    return;
  }

  if (isHolding) {
    // Reach both paws forward around the held ingredient
    if (isBackView) {
      if (layer === 'back') {
        drawRoundedArm(ctx, -8.8, -14.0, -7.2, -16.8, -0.3, pal, isCalico, true, false);
        drawRoundedArm(ctx, 8.8, -14.0, 7.2, -16.8, 0.3, pal, isCalico, true, true);
      }
      return;
    }
    if (layer === 'front') {
      const fx = ca * 6.5;
      const fy = sa * 2.2;
      const spread = sideProfile ? 3.5 : 7.0;
      drawRoundedArm(ctx, -8.5, -14.0, fx - spread, -12.6 + fy, -0.32, pal, isCalico, true, false);
      drawRoundedArm(ctx, 8.5, -14.0, fx + spread, -12.6 + fy, 0.32, pal, isCalico, true, true);
    }
    return;
  }

  if (isChopping) {
    // Rapidly pump paws up and down in sync with the chop cycle
    const pumpL = Math.sin(time * 26) * 3.8;
    const pumpR = Math.sin(time * 26 + Math.PI) * 3.8;
    if (isBackView) {
      if (layer === 'back') {
        drawRoundedArm(ctx, -9.8, -13.5, -10.6, -12.8 + pumpL, -0.22, pal, isCalico, true, false);
        drawRoundedArm(ctx, 9.8, -13.5, 10.6, -12.8 + pumpR, 0.22, pal, isCalico, true, true);
      }
      return;
    }
    if (layer === 'front') {
      drawRoundedArm(ctx, -9.2, -13.8, -6.2, -11.6 + pumpL, -0.35 + pumpL * 0.08, pal, isCalico, true, false);
      drawRoundedArm(ctx, 9.2, -13.8, 6.2, -11.6 + pumpR, 0.35 - pumpR * 0.08, pal, isCalico, true, true);
    }
    return;
  }

  // Normal idle / walking arms anchored at sides of the apron, swinging opposite the feet
  const swing = isMoving ? -Math.sin(walkPhase) : 0;
  if (sideProfile) {
    const dir = ca >= 0 ? 1 : -1;
    // Far arm tucked behind sprite, near arm swinging in front
    if (layer === 'back') {
      drawRoundedArm(ctx, 1.8 * dir, -14.0, (2.2 - swing * 4.2) * dir, -11.5 - Math.abs(swing) * 1.1, -swing * 0.45 * dir, pal, isCalico, true, dir < 0);
    } else {
      drawRoundedArm(ctx, -1.2 * dir, -13.5, (-0.8 + swing * 4.8) * dir, -10.6 - Math.abs(swing) * 1.1, swing * 0.45 * dir, pal, isCalico, true, dir >= 0);
    }
    return;
  }

  if (layer !== 'front') return;
  const sideShift = ca * 1.4;
  const lOff = swing * 2.8;
  const rOff = -swing * 2.8;
  const idleSway = isMoving ? 0 : Math.sin(time * 2.8) * 0.45;
  drawRoundedArm(ctx, -9.8 + sideShift, -13.8, -10.2 + sideShift, -10.6 + lOff + idleSway, 0.22 - swing * 0.16, pal, isCalico, true, false);
  drawRoundedArm(ctx, 9.8 + sideShift, -13.8, 10.2 + sideShift, -10.6 + rOff + idleSway, -0.22 + swing * 0.16, pal, isCalico, true, true);
}

// =========================================================================
// HYBRID PUPPET CHEF RENDERER (OFELIA & STELLA)
// Ground shadow ring pivot anchored at (0, 0) via translate(c.x, c.y + 17)
// =========================================================================
export function drawChef(c) {
  const ctx = dom.ctx;
  const isCalico = c.idx === 0;
  const isMine = c.idx === game.activeChefIdx;
  const fallbackFill = isCalico ? '#f59e0b' : '#14b8a6';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';
  const pal = getLimbPalette(isCalico);

  const ang = Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX);
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const itemBehind = sa < -0.15;
  const tailInFront = sa < -0.2;

  const speed = Math.hypot(c.vx, c.vy);
  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;
  const isHolding = Boolean(c.held) && !isDashing;
  const isMoving = speed > 12 || isDashing;
  const walkSin = isMoving ? Math.sin(c.walkPhase) : 0;

  // Nearest of 8 directional frames (Rows 0 & 1)
  const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dirIdx = Math.round(normAng / (Math.PI / 4)) % 8;

  // Cushioned 8-angle turn pop (100ms horizontal pop: scaleX 0.88 -> 1.0)
  if (c._lastDirIdx === undefined) {
    c._lastDirIdx = dirIdx;
    c._turnPopStart = -99;
  } else if (c._lastDirIdx !== dirIdx) {
    c._lastDirIdx = dirIdx;
    c._turnPopStart = game.totalTime;
  }
  let turnPopScaleX = 1.0;
  if (!isDashing) {
    const popElapsed = game.totalTime - (c._turnPopStart ?? -99);
    if (popElapsed >= 0 && popElapsed < TURN_POP_DURATION) {
      const t = popElapsed / TURN_POP_DURATION;
      const easeOut = 1 - (1 - t) * (1 - t);
      turnPopScaleX = 0.88 + 0.12 * easeOut;
    }
  }

  // Lively torso motion ("juice"): idle breathing (±2%), walk hop & waddle tilt
  const breath = isMoving ? 0 : Math.sin(game.totalTime * 2.8 + c.idx) * 0.02;
  const walkHop = isMoving && !isDashing ? -Math.abs(walkSin) * 3.5 : 0;
  const chopBob = isChopping ? -Math.abs(Math.sin(game.totalTime * 26)) * 1.8 : 0;
  const dashLift = isDashing ? -3.0 : 0;
  const torsoBobY = walkHop + chopBob + dashLift + (c.hopY || 0);
  const waddleTilt = isMoving && !isDashing ? walkSin * 0.08 : 0;
  const animScaleX = (c.scaleX || 1) * turnPopScaleX * (1 - breath * 0.55);
  const animScaleY = (c.scaleY || 1) * (1 + breath);
  const shadowShrink = Math.max(0.74, 1 + (c.hopY || 0) * 0.025 + (isDashing ? -0.1 : 0));

  // Held item position aligned naturally with chef body/paws
  const holdWorldX = c.x + ca * 17;
  const holdWorldY = c.y + 5 + sa * 8.5 + torsoBobY * 0.65;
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

  const sheet = SPRITE_SHEETS[c.idx] || SPRITE_SHEETS[0];
  if (sheet && sheet.loaded && sheet.img.naturalWidth > 0) {
    const cellW = sheet.img.naturalWidth / SHEET_COLS;
    const cellH = sheet.img.naturalHeight / SHEET_ROWS;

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

    const armOpts = {
      walkPhase: c.walkPhase,
      ca: isDashing ? 1 : ca,
      sa: isDashing ? 0 : sa,
      isMoving,
      isDashing,
      isChopping,
      isHolding,
      time: game.totalTime
    };

    // Apply dash horizontal flip across the entire puppet rig so limbs match the sprite seamlessly
    ctx.save();
    if (flipX) ctx.scale(-1, 1);

    // 1. Stepping feet anchored directly on the ground ring (independent of torso hop/waddle)
    ctx.save();
    if (isDashing) ctx.translate(0, torsoBobY * 0.75);
    else if (c.hopY) ctx.translate(0, c.hopY);
    drawPuppetFeet(ctx, pal, c.walkPhase, isDashing ? 1 : ca, isDashing ? 0 : sa, isMoving, isDashing);
    ctx.restore();

    // 2. Torso transform (walk hop, waddle tilt, idle breathing, cushioned turn pop, dash squash/stretch)
    ctx.save();
    ctx.translate(0, torsoBobY);
    const totalTilt = waddleTilt + (c.tilt ? (isDashing ? c.tilt * 0.25 : c.tilt * 0.65) : 0);
    if (totalTilt) ctx.rotate(flipX ? -totalTilt : totalTilt);
    ctx.scale(animScaleX, animScaleY);

    // 2a. Wagging tail behind sprite on front/side views (0°–180°) & dashing
    if (!tailInFront || isDashing) {
      drawPuppetTail(ctx, pal, isCalico, ca, sa, game.totalTime, isMoving, isDashing, isDashing);
    }

    // 2b. Far arm / back-view action arm rendered behind the torso sprite
    drawPuppetArms(ctx, pal, isCalico, { ...armOpts, layer: 'back' });

    // 2c. Limbless 4x3 PNG torso/head sprite
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      sheet.img,
      col * cellW, row * cellH, cellW, cellH,
      -DRAW_SIZE / 2, -DRAW_SIZE * anchorY, DRAW_SIZE, DRAW_SIZE
    );

    // 2d. Near / front swinging or action arms
    drawPuppetArms(ctx, pal, isCalico, { ...armOpts, layer: 'front' });

    // 2e. Wagging tail in front of lower torso on back views (225°–315°)
    if (tailInFront && !isDashing) {
      drawPuppetTail(ctx, pal, isCalico, ca, sa, game.totalTime, isMoving, false, false);
    }

    ctx.restore(); // end torso transform
    ctx.restore(); // end flipX
  } else {
    ctx.save();
    ctx.translate(0, torsoBobY);
    ctx.scale(animScaleX, animScaleY);
    drawFallbackCat(ctx, isCalico, fallbackFill, '#fff9f0');
    ctx.restore();
  }

  ctx.restore(); // end chef

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
