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
const DRAW_SIZE = 62;         // ~58px total height grounded at pivot (0, 0)
const STAND_ANCHOR_Y = 1.01;  // torso bottom (550/576) sits at local y ≈ -3.4 so feet overlap cleanly
const DASH_ANCHOR_Y = 1.0;    // grounded leaning sprint stance (bottom edge 537/576 ≈ -4.2)
const CHOP_ANCHOR_Y = 1.005;  // grounded stance while chopping

const LIMB_INK = '#1E1B18';
const LIMB_STROKE = 2.2;
const TURN_POP_DURATION = 0.1; // 100ms horizontal pop (0.88 -> 1.0) on 8-angle transition
const TAIL_TIP_LAG = 0.6;      // radians tip lags behind mid-point for organic S-curve whip
const WRIST_PHASE_LAG = 0.52;  // radians paw/wrist lags behind shoulder swing for follow-through

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function damp(current, target, rate, dt) {
  if (dt <= 0) return current;
  return lerp(current, target, 1 - Math.exp(-rate * dt));
}

function normalizeAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function dampAngle(current, target, rate, dt) {
  if (dt <= 0) return current;
  const d = normalizeAngleDiff(current, target);
  return current + d * (1 - Math.exp(-rate * dt));
}

// Asymmetric chopping waveform: snappy downstroke (+1), slightly slower lift-back (-1)
function chopCurve(phase) {
  const u = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
  if (u < 0.28) {
    // Fast downward strike (ease-in-quad to impact)
    const t = u / 0.28;
    return -1 + 2 * (t * t);
  }
  // Slightly slower controlled lift-back (ease-out-quad)
  const t = (u - 0.28) / 0.72;
  const ease = 1 - (1 - t) * (1 - t);
  return 1 - 2 * ease;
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

function getLimbPalette(isCalico) {
  if (isCalico) {
    return {
      paw: '#FDFBF7',
      upper: '#1A191D',
      accent: '#D97A2E',
      tailBase: '#1A191D',
      tailAccent: '#D97A2E',
      highlight: null,
      backHighlight: null
    };
  }
  return {
    paw: '#1A191D',
    upper: '#1A191D',
    accent: null,
    tailBase: '#1A191D',
    tailAccent: null,
    highlight: '#2E2C33',
    backHighlight: '#474452'
  };
}

// Per-chef exponentially damped animation state (lazy-initialized for zero cross-file coupling)
function getRigState(c, ang, speed, isHolding, isChopping, isDashing, dirIdx) {
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
  const rawSpeedFactor = isDashing ? 1 : clamp(speed / 195, 0, 1);
  const ca = Math.cos(ang);
  let targetLean = 0;
  if (speed > 8 || isDashing) {
    // Canvas +X = Right, +Y = Down: positive rotate(+θ) tilts upright torso clockwise (into +vx)
    const vxNorm = Math.abs(c.vx) > 2 ? clamp(c.vx / 235, -1, 1) : (isDashing ? (ca < 0 ? -1 : 1) : 0);
    targetLean = vxNorm * 0.052;
  }

  let rig = c._rig;
  if (!rig) {
    // Seed immediately from current pose so single-frame renders (e.g. sheet.html) are crisp
    rig = {
      lastTime: now,
      speedFactor: rawSpeedFactor,
      lean: targetLean,
      tailLagAngle: ang,
      tailPhase: now * 2.8 + c.idx * 1.15,
      holdW: isHolding ? 1 : 0,
      chopW: isChopping ? 1 : 0,
      dashW: isDashing ? 1 : 0,
      chopPhase: isChopping ? 1.15 : 0,
      lastDirIdx: dirIdx,
      turnPopStart: -99
    };
    c._rig = rig;
    return { rig, dt: 0 };
  }

  const dt = now < rig.lastTime ? 0 : clamp(now - rig.lastTime, 0, 0.05);
  rig.lastTime = now;

  // Exponentially damped speed & lean (ease smoothly into/out of motion)
  const speedRate = rawSpeedFactor > rig.speedFactor ? 11.5 : 9.0;
  rig.speedFactor = damp(rig.speedFactor, rawSpeedFactor, speedRate, dt);
  rig.lean = damp(rig.lean, targetLean, 10.5, dt);

  // Tail lags behind sudden turns and speeds up seamlessly with locomotion
  rig.tailLagAngle = dampAngle(rig.tailLagAngle, ang, 7.2, dt);
  const tailFreq = 2.6 + rig.speedFactor * 4.9 + rig.dashW * 3.8;
  rig.tailPhase += dt * tailFreq;

  // Smooth state blend weights (no hard snapping between idle, hold, chop, dash)
  rig.holdW = damp(rig.holdW, isHolding ? 1 : 0, isHolding ? 14 : 11, dt);
  rig.chopW = damp(rig.chopW, isChopping ? 1 : 0, isChopping ? 16 : 12, dt);
  rig.dashW = damp(rig.dashW, isDashing ? 1 : 0, isDashing ? 18 : 11, dt);

  if (rig.chopW > 0.01) {
    rig.chopPhase += dt * 15.5;
  }

  if (rig.lastDirIdx !== dirIdx) {
    rig.lastDirIdx = dirIdx;
    rig.turnPopStart = now;
  }

  return { rig, dt };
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

// Evaluate point on a cubic Bezier curve at t in [0, 1]
function cubicPt(t, p0, p1, p2, p3) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return mt2 * mt * p0 + 3 * mt2 * t * p1 + 3 * mt * t2 * p2 + t2 * t * p3;
}

// Dynamic cubic-Bezier S-curve tail: base anchored inside lower torso, mid leading, tip lagging ~0.6 rad
function drawPuppetTail(ctx, pal, isCalico, ca, sa, rig, isBackView, forceRightDash) {
  const ph = rig.tailPhase;
  const spd = rig.speedFactor;
  const dashW = rig.dashW;

  // Phase-lagged wave terms for authentic S-curve whip
  const wMid = Math.sin(ph);
  const wUpper = Math.sin(ph - TAIL_TIP_LAG * 0.55);
  const wTip = Math.sin(ph - TAIL_TIP_LAG);

  // Relaxed S-wave idle -> brisker walk sway -> streamlined trailing dash
  const baseAmp = lerp(3.0, 5.0, spd);
  const amp = lerp(baseAmp, 1.8, dashW);
  const turnLag = clamp(normalizeAngleDiff(rig.tailLagAngle, Math.atan2(sa, ca)), -0.95, 0.95);
  const lagPush = turnLag * (2.6 + spd * 2.2) * (1 - dashW * 0.65);

  let bX, bY, c1X, c1Y, c2X, c2Y, tX, tY;

  if (forceRightDash) {
    // Root anchored solidly inside lower dash torso (y=490 spans [-9.3, +6.1]), streamlined straight back
    bX = -6.6;
    bY = -9.6;
    c1X = -13.5;
    c1Y = -10.8 + wMid * amp * 0.45;
    c2X = -20.2;
    c2Y = -12.6 + wUpper * amp * 0.72;
    tX = -26.2;
    tY = -15.4 + wTip * amp;
  } else if (isBackView) {
    // Back & back-diagonal views (225°–315°): base tucked inside lower back mantle
    const xBias = -ca * 2.2;
    bX = xBias;
    bY = -6.2;
    c1X = xBias - ca * 2.8 + wMid * amp * 0.62 + lagPush * 0.45;
    c1Y = -11.4;
    c2X = xBias - ca * 1.4 - wUpper * amp * 0.48 + lagPush * 0.85;
    c2Y = -16.8;
    tX = xBias - ca * 0.8 + wTip * amp * 1.05 + lagPush * 1.15;
    tY = -22.2 + Math.cos(ph - TAIL_TIP_LAG) * 0.9;
  } else if (Math.abs(ca) < 0.35 && sa >= 0.35) {
    // Front view (90°): peeks out around the lower-right side of torso
    bX = 5.4;
    bY = -6.8;
    c1X = 12.6;
    c1Y = -8.0 + wMid * amp * 0.42;
    c2X = 17.6 + wUpper * amp * 0.38;
    c2Y = -13.4 + wUpper * amp * 0.3;
    tX = 15.6 + wTip * amp * 0.88 + lagPush * 0.45;
    tY = -20.8 + wTip * amp * 0.25;
  } else {
    // Side & front-diagonal views (0°, 45°, 135°, 180°): extends opposite facing direction
    const side = ca >= 0 ? -1 : 1;
    bX = side * 6.4;
    bY = -7.0;
    c1X = side * 13.8;
    c1Y = -8.4 + wMid * amp * 0.48;
    c2X = side * 19.6 + wUpper * amp * 0.35;
    c2Y = -14.2 + wUpper * amp * 0.25;
    tX = side * 16.8 + wTip * amp * 0.85 + lagPush * 0.35;
    tY = -22.0 + wTip * amp * 0.25;
  }

  // Softly blend toward dash streamline if settling out of dash on a non-dash sprite frame
  if (!forceRightDash && dashW > 0.01) {
    const dir = ca < 0 ? 1 : -1;
    c1X = lerp(c1X, dir * 13.5, dashW);
    c1Y = lerp(c1Y, -10.8 + wMid * 1.1, dashW);
    c2X = lerp(c2X, dir * 20.0, dashW);
    c2Y = lerp(c2Y, -12.8 + wUpper * 1.4, dashW);
    tX = lerp(tX, dir * 25.4, dashW);
    tY = lerp(tY, -15.6 + wTip * 1.8, dashW);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Crisp outer ink outline matching PNG sprite linework
  ctx.beginPath();
  ctx.moveTo(bX, bY);
  ctx.bezierCurveTo(c1X, c1Y, c2X, c2Y, tX, tY);
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = 8.2;
  ctx.stroke();

  // Inner fur fill
  ctx.strokeStyle = pal.tailBase;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  if (isCalico) {
    // Calico ginger-orange band & tip accent along Ofelia's dark tail
    const bx1 = cubicPt(0.46, bX, c1X, c2X, tX);
    const by1 = cubicPt(0.46, bY, c1Y, c2Y, tY);
    const bx2 = cubicPt(0.62, bX, c1X, c2X, tX);
    const by2 = cubicPt(0.62, bY, c1Y, c2Y, tY);
    ctx.strokeStyle = pal.tailAccent;
    ctx.lineWidth = 4.1;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.lineTo(bx2, by2);
    ctx.stroke();

    ctx.fillStyle = pal.tailAccent;
    ctx.beginPath();
    ctx.arc(tX, tY, 2.05, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.highlight) {
    // Subtle dark charcoal rim highlight along Stella's black tail (crisper on dark back views)
    const sx = cubicPt(0.28, bX, c1X, c2X, tX);
    const sy = cubicPt(0.28, bY, c1Y, c2Y, tY);
    const mx = cubicPt(0.62, bX, c1X, c2X, tX);
    const my = cubicPt(0.62, bY, c1Y, c2Y, tY);
    const ex = cubicPt(0.92, bX, c1X, c2X, tX);
    const ey = cubicPt(0.92, bY, c1Y, c2Y, tY);
    ctx.strokeStyle = isBackView ? pal.backHighlight : pal.highlight;
    ctx.lineWidth = isBackView ? 1.85 : 1.55;
    ctx.beginPath();
    ctx.moveTo(sx - 0.5, sy - 0.6);
    ctx.quadraticCurveTo(mx - 0.5, my - 0.6, ex - 0.4, ey + 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoundedFoot(ctx, x, y, rx, ry, rot, scale, pal, isBackView) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  ctx.fillStyle = pal.paw;
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = LIMB_STROKE;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.highlight) {
    ctx.fillStyle = isBackView ? pal.backHighlight : pal.highlight;
    ctx.beginPath();
    ctx.ellipse(-rx * 0.2, -ry * 0.24, rx * 0.44, ry * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Compute perspective-projected pose for one foot (left side=-1, right side=+1)
function computeFootPose(side, walkPhase, ca, sa, rig, time, forceRightDash) {
  const spd = rig.speedFactor;
  const dashW = rig.dashW;
  const phase = walkPhase + (side < 0 ? 0 : Math.PI);
  const fSin = Math.sin(phase); // +1 forward half of stride
  const fCos = Math.cos(phase); // +1 forward extreme, -1 back extreme

  const isBackView = sa < -0.2;
  const absCa = Math.abs(ca);

  // Neutral stance firmly overlapped beneath torso bottom (-3.4px) so feet never detach
  // Slightly narrower spread & lower tuck on back views so heels don't ride up as back bumps
  const spread = isBackView ? 4.4 : lerp(5.0, 2.8, absCa * (1 - Math.abs(sa) * 0.6));
  const baseX = side * spread;
  const baseY = isBackView ? -1.4 : -2.1;

  // Perspective-aware stride projected continuously along facing (ca, sa)
  //   Side (0°/180°): horizontal forward/back swing + tiny ground-skimming lift on forward pass
  //   Front/Back (90°/270°): alternating depth scale + slight vertical offset
  const strideX = fCos * 4.5 * ca * spd;
  const liftY = -Math.max(0, -fSin) * (1.85 + 0.55 * absCa) * spd;
  const depthOffsetY = fCos * 1.45 * sa * spd;
  const depthScale = 1 + fCos * 0.095 * sa * spd;

  // Subtle natural hip angle
  const walkRot = side * 0.06 + (fCos * 0.22 * ca + fSin * 0.08 * sa) * spd;

  let x = baseX + strideX;
  let y = baseY + liftY + depthOffsetY;
  let rot = walkRot;
  let scale = depthScale;
  let rx = 4.15;
  let ry = 2.75;

  // Compute depth order for far/near Z-layering
  // Positive depth = closer to camera (drawn on near/front layer)
  let depth = (fCos * sa * spd) * 1.2;
  if (absCa > 0.35) {
    // On side and 3/4 views, far hip foot sits slightly behind torso
    depth += side * (ca >= 0 ? -0.35 : 0.35) * absCa;
  }

  // Smoothly blend into rapid trailing sprint kick during dash (anchored inside dash torso bottom)
  if (dashW > 0.01) {
    const kick = Math.sin(time * 28 + (side < 0 ? 0 : Math.PI));
    const dashDir = forceRightDash ? 1 : (ca < 0 ? -1 : 1);
    const kickX = forceRightDash
      ? (side < 0 ? -5.8 : -1.2) + kick * 2.8
      : (side * 2.5 - dashDir * 3.8) + kick * 2.6 * dashDir;
    const kickY = (side < 0 ? -3.4 : -2.2) - Math.max(0, kick) * 1.5;
    const kickRot = (forceRightDash ? -0.38 : -0.34 * dashDir) + kick * 0.16;

    x = lerp(x, kickX, dashW);
    y = lerp(y, kickY, dashW);
    rot = lerp(rot, kickRot, dashW);
    scale = lerp(scale, side < 0 ? 0.96 : 1.02, dashW);
    rx = lerp(rx, 4.35, dashW);
    ry = lerp(ry, 2.55, dashW);
    depth = lerp(depth, side < 0 ? -1 : 1, dashW);
  }

  return { x, y, rot, scale, rx, ry, depth, isBackView };
}

function drawPuppetFeet(ctx, pal, walkPhase, ca, sa, rig, time, forceRightDash, layer) {
  const left = computeFootPose(-1, walkPhase, ca, sa, rig, time, forceRightDash);
  const right = computeFootPose(1, walkPhase, ca, sa, rig, time, forceRightDash);

  const feet = [left, right];
  // Draw far foot first if both share the same layer
  feet.sort((a, b) => a.depth - b.depth);

  for (const f of feet) {
    const isFar = f.depth < -0.12;
    if (layer === 'far' && !isFar) continue;
    if (layer === 'near' && isFar) continue;
    drawRoundedFoot(ctx, f.x, f.y, f.rx, f.ry, f.rot, f.scale, pal, f.isBackView);
  }
}

// Connected shoulder-to-paw capsule arm so limbs NEVER detach or float at any angle
function drawConnectedArm(ctx, sx, sy, px, py, wristRot, pal, isCalico, isRightArm, isBackView) {
  const dx = px - sx;
  const dy = py - sy;
  const dist = Math.hypot(dx, dy);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Upper arm / sleeve bridge overlapping deep inside torso outline
  if (dist > 0.8) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = LIMB_INK;
    ctx.lineWidth = 7.4;
    ctx.stroke();

    ctx.strokeStyle = isCalico ? (isRightArm ? pal.accent : pal.upper) : pal.upper;
    ctx.lineWidth = 3.6;
    ctx.stroke();
  }

  // Rounded paw with subtle wrist follow-through rotation
  ctx.translate(px, py);
  ctx.rotate(wristRot);
  ctx.fillStyle = pal.paw;
  ctx.strokeStyle = LIMB_INK;
  ctx.lineWidth = LIMB_STROKE;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.25, 3.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.highlight) {
    ctx.fillStyle = isBackView ? pal.backHighlight : pal.highlight;
    ctx.beginPath();
    ctx.ellipse(-0.6, -0.85, 1.35, 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Compute blended arm kinematics across Idle/Walk, Hold, Chop, and Dash (zero hard snaps)
function computeArmPose(side, opts) {
  const { walkPhase, ca, sa, rig, forceRightDash } = opts;
  const spd = rig.speedFactor;
  const holdW = rig.holdW;
  const chopW = rig.chopW;
  const dashW = rig.dashW;
  const isBackView = sa < -0.2;
  const absCa = Math.abs(ca);
  const sideMode = absCa * (1 - Math.abs(sa) * 0.55);

  // Shoulder roots solidly inside torso outline (y=450 spans [-10.1, +10.1] at local y=-14.2)
  const sxBase = lerp(side * 7.6, side * 1.6, sideMode) + ca * 1.1;
  const syBase = -14.1;

  // --- 1. Idle / Counter-Swing Walk (exact 180° opposite the same-side foot's cos(phase)) ---
  // Left arm swings forward (+1) when right foot steps forward (+1), projected along (ca, sa).
  const footPhase = walkPhase + (side < 0 ? 0 : Math.PI);
  const swing = -Math.cos(footPhase) * spd;
  const wristLag = -Math.cos(footPhase - WRIST_PHASE_LAG) * spd;

  const restDx = side * lerp(2.2, 0.4, sideMode);
  const restDy = 3.4;
  const walkDx = restDx + swing * 4.4 * ca;
  const walkDy = restDy + swing * 2.2 * sa - Math.abs(swing) * 0.9 * absCa;

  let sx = sxBase;
  let sy = syBase;
  let px = sxBase + walkDx;
  let py = syBase + walkDy;
  // Canvas +Y down: rotating a downward-hanging arm counter-clockwise (-θ) swings paw toward +X (right)
  let rot = side * 0.22 - wristLag * 0.46 * ca - swing * 0.14 * side * sa;

  // --- 2. Hold pose (both paws projected forward along (ca, sa) to cradle held item) ---
  if (holdW > 0.01) {
    const carrySwayX = Math.sin(walkPhase) * 1.1 * spd;
    const holdSpread = lerp(6.8, 3.4, sideMode);
    const holdPx = ca * lerp(7.2, 8.0, absCa) + side * holdSpread + carrySwayX;
    const holdPy = -12.2 + sa * 3.4;
    const holdRot = side * 0.28 + carrySwayX * 0.06;

    px = lerp(px, holdPx, holdW);
    py = lerp(py, holdPy, holdW);
    rot = lerp(rot, holdRot, holdW);
  }

  // --- 3. Chop pose (both paws projected forward along (ca, sa) toward cutting board) ---
  if (chopW > 0.01) {
    const chopOff = side < 0 ? 0 : Math.PI;
    const strike = chopCurve(rig.chopPhase + chopOff); // -1 raised, +1 struck down
    const chopSpread = lerp(6.0, 3.0, sideMode);
    const chopPx = ca * 6.8 + side * chopSpread;
    const chopPy = -12.2 + sa * 2.8 + strike * 3.6;
    const chopRot = side * (0.34 - strike * 0.22);

    px = lerp(px, chopPx, chopW);
    py = lerp(py, chopPy, chopW);
    rot = lerp(rot, chopRot, chopW);
  }

  // --- 4. Dash pose (tucked cleanly forward matching leaning Row 2, Col 2 sprite) ---
  if (dashW > 0.01) {
    const dashSx = forceRightDash ? (side < 0 ? 3.2 : 1.0) : sxBase;
    const dashSy = forceRightDash ? (side < 0 ? -14.8 : -13.0) : syBase;
    const dashPx = forceRightDash
      ? (side < 0 ? 8.8 : 7.2)
      : ca * 6.6 + side * lerp(4.2, 2.2, absCa);
    const dashPy = forceRightDash
      ? (side < 0 ? -13.8 : -10.8)
      : -12.0 + sa * 2.4;
    const dashRot = forceRightDash ? (side < 0 ? -0.48 : -0.58) : side * 0.35 - 0.35 * ca;

    sx = lerp(sx, dashSx, dashW);
    sy = lerp(sy, dashSy, dashW);
    px = lerp(px, dashPx, dashW);
    py = lerp(py, dashPy, dashW);
    rot = lerp(rot, dashRot, dashW);
  }

  // Far/near Z-ordering:
  //   - Back view (270°): both arms sit behind upper back unless holding/chopping on diagonals
  //   - Side & 3/4 views: far arm goes behind torso, near arm draws in front of apron edge
  //   - Front view (90°): both arms sit neatly in front
  let isBackLayer;
  if (forceRightDash) {
    isBackLayer = side < 0; // left/far arm tucked behind dash sprite, right/near arm in front
  } else if (isBackView && absCa < 0.38) {
    isBackLayer = true;
  } else if (absCa > 0.25) {
    const farSide = ca >= 0 ? -1 : 1;
    // On back-diagonals both tuck further back; on front/side diagonals far arm behind, near arm front
    isBackLayer = isBackView ? true : (side === farSide);
  } else {
    isBackLayer = false;
  }

  return {
    sx,
    sy,
    px,
    py,
    rot,
    isBackLayer,
    isRightArm: side > 0,
    isBackView
  };
}

function drawPuppetArms(ctx, pal, isCalico, opts) {
  const { layer } = opts;
  const left = computeArmPose(-1, opts);
  const right = computeArmPose(1, opts);

  for (const arm of [left, right]) {
    const targetLayer = arm.isBackLayer ? 'back' : 'front';
    if (layer !== targetLayer) continue;
    drawConnectedArm(ctx, arm.sx, arm.sy, arm.px, arm.py, arm.rot, pal, isCalico, arm.isRightArm, arm.isBackView);
  }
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

  // Nearest of 8 directional frames in Canvas coordinates (+X = Right, +Y = Down/Front):
  //   0: 0° Right (R0,C0)      | 1: 45° Front-Right (R0,C1) | 2: 90° Front (R0,C2) | 3: 135° Front-Left (R0,C3)
  //   4: 180° Left (R1,C0)     | 5: 225° Back-Left (R1,C1)  | 6: 270° Back (R1,C2) | 7: 315° Back-Right (R1,C3)
  const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dirIdx = Math.round(normAng / (Math.PI / 4)) % 8;

  // Smooth, grounded velocity-driven animation state
  const { rig } = getRigState(c, ang, speed, isHolding, isChopping, isDashing, dirIdx);

  // Cushioned 8-angle turn pop (100ms horizontal pop: scaleX 0.88 -> 1.0)
  let turnPopScaleX = 1.0;
  if (!isDashing && rig.dashW < 0.25) {
    const popElapsed = (game.totalTime || 0) - rig.turnPopStart;
    if (popElapsed >= 0 && popElapsed < TURN_POP_DURATION) {
      const t = popElapsed / TURN_POP_DURATION;
      const easeOut = 1 - (1 - t) * (1 - t);
      turnPopScaleX = 0.88 + 0.12 * easeOut;
    }
  }

  // Grounded torso: ZERO vertical hop, ZERO side-to-side waddle, ZERO idle breathing pulse!
  // Only subtle velocity lean and minimal damped dash streamline stretch.
  const animScaleX = turnPopScaleX * (1 + rig.dashW * 0.045);
  const animScaleY = 1 - rig.dashW * 0.025;
  const shadowScaleX = 1 + rig.dashW * 0.08;

  // Held item grounded at paw height with subtle horizontal carry-sway tied to walk cycle
  const carrySwayX = Math.sin(c.walkPhase) * 1.1 * rig.speedFactor * rig.holdW;
  const holdWorldX = c.x + ca * 13.5 + carrySwayX;
  const holdWorldY = c.y + 3.2 + sa * 6.2;
  if (c.held && itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }

  ctx.save();
  // Translate to ground shadow pivot (0, 0) while preserving exact kitchen floor height (c.y + 17)
  ctx.translate(c.x, c.y + 17);

  // Soft ground shadow firmly anchored at (0, 0)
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

    let row = Math.floor(dirIdx / SHEET_COLS);
    let col = dirIdx % SHEET_COLS;
    let flipX = false;
    let anchorY = STAND_ANCHOR_Y;
    const useDashSprite = isDashing || rig.dashW > 0.55;

    if (useDashSprite) {
      // Row 2, Col 2: Dashing (Right); flip horizontally only when moving left (cos(facingAngle) < 0)
      row = 2;
      col = 2;
      flipX = ca < 0;
      anchorY = DASH_ANCHOR_Y;
    } else if ((isChopping || rig.chopW > 0.5) && sa >= -0.25) {
      // Row 2, Col 3: Chopping (front/side); directional frame when facing away
      row = 2;
      col = 3;
      anchorY = CHOP_ANCHOR_Y;
    }

    const effCa = useDashSprite ? 1 : ca;
    const effSa = useDashSprite ? 0 : sa;
    const armOpts = {
      walkPhase: c.walkPhase,
      ca: effCa,
      sa: effSa,
      rig,
      forceRightDash: useDashSprite
    };

    // Apply dash horizontal flip across the entire puppet rig so limbs match the sprite seamlessly
    ctx.save();
    if (flipX) ctx.scale(-1, 1);

    // 1. Far foot behind torso (perspective depth Z-ordering)
    drawPuppetFeet(ctx, pal, c.walkPhase, effCa, effSa, rig, game.totalTime || 0, useDashSprite, 'far');

    // 2. Grounded torso transform (subtle velocity lean + turn pop, ZERO hop/waddle/breathing)
    ctx.save();
    if (rig.lean) ctx.rotate(flipX ? -rig.lean : rig.lean);
    ctx.scale(animScaleX, animScaleY);

    // 2a. Dynamic S-curve tail behind sprite on front/side views (0°–180°) & dashing
    if (!tailInFront || useDashSprite) {
      drawPuppetTail(ctx, pal, isCalico, effCa, effSa, rig, false, useDashSprite);
    }

    // 2b. Far arm / back-view arms rendered behind the torso sprite
    drawPuppetArms(ctx, pal, isCalico, { ...armOpts, layer: 'back' });

    // 2c. Limbless 4x3 PNG torso/head sprite
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      sheet.img,
      col * cellW, row * cellH, cellW, cellH,
      -DRAW_SIZE / 2, -DRAW_SIZE * anchorY, DRAW_SIZE, DRAW_SIZE
    );

    // 2d. Near foot anchored directly along bottom hem of torso (no gap/float)
    drawPuppetFeet(ctx, pal, c.walkPhase, effCa, effSa, rig, game.totalTime || 0, useDashSprite, 'near');

    // 2e. Near / front swinging or action arm overlapping the apron edge
    drawPuppetArms(ctx, pal, isCalico, { ...armOpts, layer: 'front' });

    // 2f. Dynamic S-curve tail in front of lower torso on back views (225°–315°)
    if (tailInFront && !useDashSprite) {
      drawPuppetTail(ctx, pal, isCalico, effCa, effSa, rig, true, false);
    }

    ctx.restore(); // end torso transform
    ctx.restore(); // end flipX
  } else {
    ctx.save();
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
