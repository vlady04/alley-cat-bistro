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
// PRE-ALIGNED 4×5 MULTI-FRAME SPRITE SHEET RENDERER
//   - Scans every cell once on load via getImageData (alpha > 20)
//   - Anchors foot baseline at maxY & upper-75% median X (ignores wagging tail)
//   - Normalizes silhouette height across Rows 0–3 & blink frame (no popping)
//   - Per-chef curated sequences skip twisted/bowless frames
//   - Velocity-first cardinal facing + ~80ms smoothstep turn/dash crossfade
// =========================================================================
const SHEET_COLS = 4;
const SHEET_ROWS = 5;
const ALPHA_THRESHOLD = 20;
const TARGET_VISUAL_HEIGHT = 58; // consistent silhouette height on game canvas
const FULL_WALK_SPEED = 235;
const CYCLES_PER_SEC = 2.1;      // ~4.2 footfalls/sec across 2-frame & 4-frame sequences
const CROSSFADE_DURATION = 0.08; // ~80ms smoothstep turn/dash crossfade
const MAX_SHEAR_X = 0.045;       // subtle foot-anchored horizontal weight-shift lean
const VEL_DEADZONE = 12;         // use (vx, vy) directly when moving above deadzone
const RATIO_HYSTERESIS = 1.14;   // ~14% |vx| vs |vy| buffer prevents diagonal flicker
const ANG_HYSTERESIS = 0.14;     // ~8° shortest circular angular hysteresis when stationary

// Row indices in Canvas coords (+X Right, +Y Down)
//   Row 0: Down/Front (90°) | Row 1: Right (0°) | Row 2: Left (180°) | Row 3: Up/Back (270°)
const CARDINAL_ANGLES = [
  Math.PI / 2,       // Row 0: Down / Front
  0,                 // Row 1: Right
  Math.PI,           // Row 2: Left
  (3 * Math.PI) / 2  // Row 3: Up / Back
];
const CARDINAL_PRIORITY = [0, 3, 1, 2]; // favor Front on 45°/135°, Back on 225°/315°

// Curated per-chef sequences skipping twisted / bowless / baked-in frames
const CHEF_SEQUENCES = [
  // 0 = Ofelia (Calico) — never mirror front (orange forehead streak stays on same side);
  //                       skip Back Cols 1 & 3 (pink collar bow vanishes there)
  {
    0: {
      idle: { r: 0, c: 1, flip: false },
      walk: [{ r: 0, c: 0, flip: false }, { r: 0, c: 1, flip: false }, { r: 0, c: 2, flip: false }, { r: 0, c: 3, flip: false }]
    },
    1: {
      idle: { r: 1, c: 1, flip: false },
      walk: [{ r: 1, c: 0, flip: false }, { r: 1, c: 1, flip: false }, { r: 1, c: 2, flip: false }, { r: 1, c: 3, flip: false }]
    },
    2: {
      idle: { r: 2, c: 1, flip: false },
      walk: [{ r: 2, c: 0, flip: false }, { r: 2, c: 1, flip: false }, { r: 2, c: 2, flip: false }, { r: 2, c: 3, flip: false }]
    },
    3: {
      idle: { r: 3, c: 0, flip: false },
      walk: [{ r: 3, c: 0, flip: false }, { r: 3, c: 2, flip: false }]
    }
  },
  // 1 = Stella (Black Cat) — skip Front Cols 1–3 (twist 3/4 right) & Back Cols 1, 3 (twist 3/4 back-right)
  {
    0: {
      idle: { r: 0, c: 0, flip: false },
      walk: [{ r: 0, c: 0, flip: false }, { r: 0, c: 0, flip: true }]
    },
    1: {
      idle: { r: 1, c: 1, flip: false },
      walk: [{ r: 1, c: 0, flip: false }, { r: 1, c: 1, flip: false }, { r: 1, c: 2, flip: false }, { r: 1, c: 3, flip: false }]
    },
    2: {
      idle: { r: 2, c: 1, flip: false },
      walk: [{ r: 2, c: 0, flip: false }, { r: 2, c: 1, flip: false }, { r: 2, c: 2, flip: false }, { r: 2, c: 3, flip: false }]
    },
    3: {
      idle: { r: 3, c: 0, flip: false },
      walk: [
        { r: 3, c: 0, flip: false },
        { r: 3, c: 2, flip: false },
        { r: 3, c: 0, flip: true },
        { r: 3, c: 2, flip: true }
      ]
    }
  }
];

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function median(arr) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const mid = s.length >> 1;
  return (s.length & 1) ? s[mid] : (s[mid - 1] + s[mid]) * 0.5;
}

function angleDist(a, b) {
  let d = Math.abs((a - b) % (Math.PI * 2));
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

// Compute tight opaque bounds, tail-resistant horizontal center, foot baseline & height normalization
function analyzeSpriteSheet(img) {
  const cellW = Math.floor(img.naturalWidth / SHEET_COLS);
  const cellH = Math.floor(img.naturalHeight / SHEET_ROWS);
  const frames = [];
  const rawHeights = [];

  let tmpCanvas = null;
  let tmpCtx = null;
  let canScan = true;
  try {
    tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = cellW;
    tmpCanvas.height = cellH;
    tmpCtx = tmpCanvas.getContext('2d', { willReadFrequently: true });
    if (!tmpCtx) canScan = false;
  } catch {
    canScan = false;
  }

  for (let r = 0; r < SHEET_ROWS; r++) {
    const rowArr = [];
    for (let c = 0; c < SHEET_COLS; c++) {
      const sx = c * cellW;
      const sy = r * cellH;
      const info = {
        sx, sy, sw: cellW, sh: cellH,
        anchorX: cellW * 0.5,
        anchorY: cellH * 0.985,
        boxH: cellH * 0.92,
        scale: 1.0
      };

      if (canScan) {
        try {
          tmpCtx.clearRect(0, 0, cellW, cellH);
          tmpCtx.drawImage(img, sx, sy, cellW, cellH, 0, 0, cellW, cellH);
          const data = tmpCtx.getImageData(0, 0, cellW, cellH).data;

          let minX = cellW;
          let maxX = -1;
          let minY = cellH;
          let maxY = -1;

          for (let y = 0; y < cellH; y++) {
            const rowOff = y * cellW * 4;
            for (let x = 0; x < cellW; x++) {
              if (data[rowOff + x * 4 + 3] > ALPHA_THRESHOLD) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          if (maxX >= minX && maxY >= minY) {
            const boxH = maxY - minY + 1;
            // Anchor feet flush on exact ground shadow ring baseline
            info.anchorY = maxY;
            info.boxH = boxH;

            // Compute median horizontal midpoint over the upper ~75% (head & torso), ignoring swinging tails
            const upperEnd = Math.min(cellH - 1, minY + Math.floor(boxH * 0.75));
            const rowMids = [];
            for (let y = minY; y <= upperEnd; y++) {
              const rowOff = y * cellW * 4;
              let rMin = -1;
              let rMax = -1;
              for (let x = minX; x <= maxX; x++) {
                if (data[rowOff + x * 4 + 3] > ALPHA_THRESHOLD) {
                  if (rMin === -1) rMin = x;
                  rMax = x;
                }
              }
              if (rMin !== -1) rowMids.push((rMin + rMax) * 0.5);
            }
            info.anchorX = rowMids.length ? median(rowMids) : (minX + maxX) * 0.5;
            if (r < 4) rawHeights.push(boxH);
          }
        } catch {
          canScan = false;
        }
      }
      rowArr.push(info);
    }
    frames.push(rowArr);
  }

  const medianH = rawHeights.length ? median(rawHeights) : cellH * 0.92;
  const basePxScale = TARGET_VISUAL_HEIGHT / medianH;

  for (let r = 0; r < SHEET_ROWS; r++) {
    for (let c = 0; c < SHEET_COLS; c++) {
      const f = frames[r][c];
      // Normalize walk (Rows 0–3) & blink (4,0) frames to one consistent silhouette height
      if (r < 4 || (r === 4 && c === 0)) {
        const norm = clamp(medianH / Math.max(1, f.boxH), 0.92, 1.08);
        f.scale = basePxScale * norm;
      } else {
        // Keep natural leaning sprint size on Dash (4,2) without over-scaling
        f.scale = basePxScale;
      }
    }
  }

  return frames;
}

function loadSpriteSheet(src) {
  const entry = { img: new Image(), loaded: false, failed: false, frames: null };
  entry.img.decoding = 'async';
  entry.img.onload = () => {
    if (entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0) {
      entry.frames = analyzeSpriteSheet(entry.img);
      entry.loaded = true;
    }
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

// Velocity-first cardinal facing row (Canvas +X Right, +Y Down) with tiny anti-flicker hysteresis
function pickFacingRow(vx, vy, normAng, prevRow) {
  const speed = Math.hypot(vx, vy);
  if (speed > VEL_DEADZONE) {
    const ax = Math.abs(vx);
    const ay = Math.abs(vy);
    const prevIsHoriz = prevRow === 1 || prevRow === 2;
    const prevIsVert = prevRow === 0 || prevRow === 3;

    if (prevIsHoriz) {
      // Switch to vertical only past ratio buffer; sharp left↔right flips switch immediately
      return ay > ax * RATIO_HYSTERESIS ? (vy > 0 ? 0 : 3) : (vx >= 0 ? 1 : 2);
    }
    if (prevIsVert) {
      // Switch to horizontal only past ratio buffer; sharp up↔down flips switch immediately
      return ax > ay * RATIO_HYSTERESIS ? (vx > 0 ? 1 : 2) : (vy >= 0 ? 0 : 3);
    }
    return ax >= ay ? (vx >= 0 ? 1 : 2) : (vy >= 0 ? 0 : 3);
  }

  // Stationary / turning in place: derive from normalized facingAngle in [0, 2π)
  if (prevRow !== null && prevRow !== undefined) {
    if (angleDist(normAng, CARDINAL_ANGLES[prevRow]) <= Math.PI / 4 + ANG_HYSTERESIS) {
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

function spawnFootstepPuff(c, vx, ca) {
  const dir = Math.abs(vx) > 20 ? Math.sign(vx) : (Math.abs(ca) > 0.25 ? Math.sign(ca) : 0);
  for (let i = 0; i < 2; i++) {
    pushParticle({
      x: c.x - dir * 5 + (Math.random() - 0.5) * 9,
      y: c.y + 15 + (Math.random() - 0.5) * 2,
      vx: -dir * (16 + Math.random() * 14) + (Math.random() - 0.5) * 16,
      vy: -7 - Math.random() * 8,
      color: 'rgba(255, 248, 235, 0.46)',
      size: 2.5 + Math.random() * 1.4,
      life: 0.22,
      maxLife: 0.22,
      kind: 'puff',
      gravity: 0,
      drag: 2.8,
      grow: 2.1,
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

function drawAlignedFrame(ctx, sheet, frameSpec, alpha = 1) {
  const info = sheet.frames[frameSpec.r][frameSpec.c];
  const dw = info.sw * info.scale;
  const dh = info.sh * info.scale;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  if (frameSpec.flip) ctx.scale(-1, 1);
  ctx.drawImage(
    sheet.img,
    info.sx, info.sy, info.sw, info.sh,
    -info.anchorX * info.scale,
    -info.anchorY * info.scale,
    dw, dh
  );
  ctx.restore();
}

// Per-chef animation, facing, crossfade, lean, and independent blink state
function getAnimState(c, normAng, vx, vy, speed, ca, isDashing, isChopping) {
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
  // Horizontal shear weight-shift: negative skewX leans upper body (y < 0) rightward into +vx
  const targetShear = (isDashing || isChopping) ? 0 : -clamp(vx / FULL_WALK_SPEED, -1, 1) * MAX_SHEAR_X;
  const isMoving = speed > VEL_DEADZONE && !isDashing && !isChopping;

  let st = c._anim4x5;
  if (!st) {
    const row = pickFacingRow(vx, vy, normAng, null);
    st = {
      lastTime: now,
      row,
      walkPhase: 0,
      prevStepIdx: -1,
      shearX: targetShear,
      prevWasDash: isDashing,
      lastDrawnFrame: null,
      fadeFromFrame: null,
      fadeStart: -99,
      // Independent random happy blink timer: every 2.5–4.5s for ~130ms
      blinkCountdown: 2.5 + Math.random() * 2.0,
      blinkLeft: 0
    };
    c._anim4x5 = st;
    return { st, dt: 0, isMoving };
  }

  const dt = now < st.lastTime ? 0 : clamp(now - st.lastTime, 0, 0.05);
  st.lastTime = now;

  const prevRow = st.row;
  st.row = pickFacingRow(vx, vy, normAng, prevRow);

  // Trigger ~80ms smoothstep crossfade on facing-row change or entering/exiting dash
  const stateChanged = st.row !== prevRow || isDashing !== st.prevWasDash;
  if (stateChanged && st.lastDrawnFrame) {
    st.fadeFromFrame = st.lastDrawnFrame;
    st.fadeStart = now;
  }
  st.prevWasDash = isDashing;

  // Smooth exponential damping on subtle horizontal weight-shift shear
  if (dt > 0) {
    st.shearX += (targetShear - st.shearX) * (1 - Math.exp(-13 * dt));
  }

  // Normalized walk phase (0..1) proportional to movement speed
  if (isMoving) {
    const rate = (speed / FULL_WALK_SPEED) * CYCLES_PER_SEC;
    st.walkPhase = (st.walkPhase + dt * rate) % 1;
  } else {
    st.walkPhase = 0;
    st.prevStepIdx = -1;
  }

  // Independent random happy blink timer (idle & facing front Row 0 only)
  if (dt > 0) {
    if (st.blinkLeft > 0) {
      st.blinkLeft = Math.max(0, st.blinkLeft - dt);
    } else {
      st.blinkCountdown -= dt;
      if (st.blinkCountdown <= 0) {
        st.blinkLeft = 0.13;
        st.blinkCountdown = 2.5 + Math.random() * 2.0;
      }
    }
  }

  return { st, dt, isMoving };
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
  const vx = c.vx || 0;
  const vy = c.vy || 0;
  const speed = Math.hypot(vx, vy);
  const itemBehind = sa < -0.15;

  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;

  const { st, isMoving } = getAnimState(c, normAng, vx, vy, speed, ca, isDashing, isChopping);
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;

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
  if (sheet && sheet.loaded && sheet.frames) {
    const seqMap = CHEF_SEQUENCES[c.idx] || CHEF_SEQUENCES[0];
    const dirSeq = seqMap[st.row] || seqMap[0];

    // Pick exact target frame specification { r, c, flip }
    let currFrame;
    if (isDashing) {
      // Row 4, Col 2: Dashing Right (flip left when vx < 0 or facing left)
      const flipLeft = vx < -1 ? true : (vx > 1 ? false : ca < 0);
      currFrame = { r: 4, c: 2, flip: flipLeft };
    } else if (isChopping) {
      // Clean counter-facing idle frame (never Row 4, Col 3 baked-in board)
      currFrame = dirSeq.idle;
    } else if (isMoving) {
      const seq = dirSeq.walk;
      const stepIdx = Math.floor(st.walkPhase * seq.length) % seq.length;
      if (stepIdx !== st.prevStepIdx && speed > 45 && game.state === 'PLAYING') {
        spawnFootstepPuff(c, vx, ca);
      }
      st.prevStepIdx = stepIdx;
      currFrame = seq[stepIdx];
    } else {
      // Real happy blink frame (Row 4, Col 0) when idle & facing Down/Front (Row 0)
      const showBlink = st.row === 0 && st.blinkLeft > 0 && c.blinkTimer < 90;
      currFrame = showBlink ? { r: 4, c: 0, flip: false } : dirSeq.idle;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    if (isChopping) {
      // Crisp counter-facing micro-squash (scaleY: 0.92, scaleX: 1.06) + side ticks
      const pulse = Math.pow(Math.max(0, Math.sin(now * 20)), 2);
      ctx.scale(1 + pulse * 0.06, 1 - pulse * 0.08);
      drawAlignedFrame(ctx, sheet, currFrame, 1);
      ctx.restore();
      ctx.save();
      drawChopMotionTicks(ctx, ca, sa, pulse, ringCol);
      ctx.restore();
    } else {
      // Subtle grounded horizontal weight-shift lean/shear (feet stay glued to floor)
      if (!isDashing && Math.abs(st.shearX) > 0.0005) {
        ctx.transform(1, 0, st.shearX, 1, 0, 0);
      }

      // Gentle foot-anchored idle breathing (±1.5% scaleY, inverse scaleX)
      if (!isMoving && !isDashing) {
        const breath = Math.sin(now * 2.6 + c.idx * 1.4) * 0.015;
        const sy = 1 + breath;
        ctx.scale(1 / sy, sy);
      }

      // ~80ms smoothstep crossfade ONLY on direction-row change or dash enter/exit
      const fadeElapsed = now - st.fadeStart;
      if (st.fadeFromFrame && fadeElapsed >= 0 && fadeElapsed < CROSSFADE_DURATION) {
        const u = fadeElapsed / CROSSFADE_DURATION;
        const t = u * u * (3 - 2 * u); // smoothstep
        drawAlignedFrame(ctx, sheet, st.fadeFromFrame, 1 - t);
        drawAlignedFrame(ctx, sheet, currFrame, t);
      } else {
        st.fadeFromFrame = null;
        drawAlignedFrame(ctx, sheet, currFrame, 1);
      }

      ctx.restore();
    }

    st.lastDrawnFrame = currFrame;
  } else {
    drawFallbackCat(ctx, isCalico, fallbackFill, '#fff9f0');
  }

  ctx.restore();

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
