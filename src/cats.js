import { dom, game, pushParticle } from './state.js';
import { drawItemIcon } from './kitchen.js';

// =========================================================================
// OFELIA ANIMATION COMPARISON TOGGLES
// =========================================================================
const OFELIA_RUN_MODE = 'strip'; // 'strip' = ofelia_run_atlas.png | 'waddle' = ofelia_atlas.png col 0 waddle
const RUN_SEQ = [0, 3, 2, 3];    // [0, 1, 2, 3] for full 4-frame A/B testing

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
//     Row 4 (y=4): Col 0: Idle | Col 1: (unused) | Col 2: Dash | Col 3: (unused)
// =========================================================================
const SHEET_COLS = 4;
const SHEET_ROWS = 5;
const ALPHA_THRESHOLD = 20;
const TARGET_VISUAL_HEIGHT = 58;  // consistent silhouette height across all 16 directions
const FULL_WALK_SPEED = 235;
const CROSSFADE_DURATION = 0.08;  // ~80ms smoothstep crossfade on turn & dash enter/exit
const MAX_SHEAR_X = 0.06;         // subtle ±0.06 rad horizontal weight-shift shear into velocity
const MAX_WADDLE_RAD = 0.035;     // tiny alternating foot-anchored waddle tilt (zero lift)
const FOOTSTEP_DISTANCE = 24;     // px traveled between soft footstep dust puffs

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function median(arr) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const mid = s.length >> 1;
  return (s.length & 1) ? s[mid] : (s[mid - 1] + s[mid]) * 0.5;
}

// Scan every cell once on load (alpha > 20) to anchor feet at maxY, center upper-75% torso X
// (ignoring protruding tails), and normalize heights across the 16 directional frames.
function analyzeSpriteSheet(img) {
  const cellW = Math.floor(img.naturalWidth / SHEET_COLS);
  const cellH = Math.floor(img.naturalHeight / SHEET_ROWS);
  const frames = [];
  const dirHeights = [];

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
            info.anchorY = maxY; // feet flush on ground shadow ring
            info.boxH = boxH;

            // Median X midpoint over upper ~75% (head + torso) so tails never wobble spin center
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
            if (r < 4) dirHeights.push(boxH);
          }
        } catch {
          canScan = false;
        }
      }
      rowArr.push(info);
    }
    frames.push(rowArr);
  }

  const medianH = dirHeights.length ? median(dirHeights) : cellH * 0.92;
  const basePxScale = TARGET_VISUAL_HEIGHT / medianH;

  for (let r = 0; r < SHEET_ROWS; r++) {
    for (let c = 0; c < SHEET_COLS; c++) {
      const f = frames[r][c];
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
  loadSpriteSheet('/assets/ofelia.png'), // 0 = Ofelia fallback (Calico)
  loadSpriteSheet('/assets/stella.png')  // 1 = Stella (Black Cat)
];

// =========================================================================
// OFELIA 9×4 ANIMATED SPRITE ATLAS (1024×2304, uniform 256×256 cells)
//   Anchor for rows 0..7 + chop: (128, 244) aligned onto ground shadow.
//   Rows 0..7 (facingDeg: 0=Down, 90=Right, 180=Up, 270=Left):
//     0: Down, 1: Down-Right, 2: Right, 3: Up-Right,
//     4: Up,   5: Up-Left,    6: Left,  7: Down-Left
//   Cols for rows 0..7: 0=Idle, 1=Walk L, 2=Walk R, 3=Carry Idle
//   Row 8 Actions: 0=Dash 1 (R), 1=Dash 2 (R), 2=Chop Up, 3=Chop Down
// =========================================================================
const OFELIA_CELL = 256;
const OFELIA_ANCHOR_X = 128;
const OFELIA_ANCHOR_Y = 244;
const OFELIA_DASH_ANCHOR_Y = 228;
const OFELIA_SCALE = 72 / OFELIA_CELL; // ~63px opaque cat height matching counters & Stella
const OFELIA_WALK_CYCLE = [1, 0, 2, 0];
const OFELIA_HYSTERESIS_DEG = 10;

// 8×4 head-locked running cycle atlas (1280×2560, 320×320 cells, anchor (160, 304))
// Drawn at 320/256 (1.25×) cell size using OFELIA_SCALE so opaque height matches Idle (~224px).
const OFELIA_RUN_CELL = 320;
const OFELIA_RUN_ANCHOR_X = 160;
const OFELIA_RUN_ANCHOR_Y = 304;
const OFELIA_RUN_FPS = 9.8;

// Actual-position run gate (prevents counter-push freeze) & 12-band strip-mesh config
const OFELIA_MIN_RUN_SPEED = 8;      // px/s actual smoothed displacement speed
const OFELIA_MOVE_GRACE_SEC = 0.08;  // ~80ms grace before settling back to Idle/Carry
const OFELIA_STRIP_BANDS = 12;
const OFELIA_STRIP_OVERLAP_PX = 0.75;
const OFELIA_RIG_HEIGHT_CELL = 228;  // opaque feet→hat span in both 256 and 320 atlases

const OFELIA_ATLAS = (() => {
  const entry = { img: new Image(), loaded: false, failed: false };
  entry.img.decoding = 'async';
  entry.img.onload = () => {
    if (entry.img.naturalWidth >= OFELIA_CELL * 4 && entry.img.naturalHeight >= OFELIA_CELL * 9) {
      entry.loaded = true;
    }
  };
  entry.img.onerror = () => {
    entry.failed = true;
  };
  entry.img.src = `${import.meta.env.BASE_URL}assets/ofelia_atlas.png`;
  return entry;
})();

const OFELIA_RUN_ATLAS = (() => {
  const entry = { img: new Image(), loaded: false, failed: false };
  entry.img.decoding = 'async';
  entry.img.onload = () => {
    if (entry.img.naturalWidth >= OFELIA_RUN_CELL * 4 && entry.img.naturalHeight >= OFELIA_RUN_CELL * 8) {
      entry.loaded = true;
    }
  };
  entry.img.onerror = () => {
    entry.failed = true;
  };
  entry.img.src = `${import.meta.env.BASE_URL}assets/ofelia_run_atlas.png`;
  return entry;
})();

function shortestAngleDiffDeg(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function getOfeliaRowWithHysteresis(c, normDeg) {
  let row = Number.isInteger(c._ofeliaRow) ? c._ofeliaRow : (Math.round(normDeg / 45) % 8);
  const centerDeg = row * 45;
  if (Math.abs(shortestAngleDiffDeg(normDeg, centerDeg)) > 22.5 + OFELIA_HYSTERESIS_DEG) {
    row = Math.round(normDeg / 45) % 8;
  }
  c._ofeliaRow = row;
  return row;
}

function stepSpring(pos, vel, target, stiffness, damping, dt) {
  if (dt <= 0) return [pos, vel];
  const steps = dt > 0.02 ? 2 : 1;
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const force = (target - pos) * stiffness - vel * damping;
    vel += force * h;
    pos += vel * h;
  }
  return [pos, vel];
}

// 12-band horizontal soft-body strip render (no seams).
// Feet (t = 0) stay pinned at 0px; hat (t = 1) receives full quadratic lagX + stride sway.
function drawOfeliaAtlasCell(
  ctx, row, col, anchorY, flipX, hopY, tiltRad, scaleX, scaleY,
  img = OFELIA_ATLAS.img, cell = OFELIA_CELL, anchorX = OFELIA_ANCHOR_X,
  lagX = 0, swayX = 0
) {
  const cellSx = col * cell;
  const cellSy = row * cell;
  const dw = cell * OFELIA_SCALE;
  const dx0 = -anchorX * OFELIA_SCALE;
  const dy0 = -anchorY * OFELIA_SCALE;
  // Local X is mirrored when flipX is true, so invert world-space lag/sway to trail accurately
  const totalBend = flipX ? -(lagX + swayX) : (lagX + swayX);

  ctx.save();
  if (hopY) ctx.translate(0, -hopY);
  if (tiltRad) ctx.rotate(tiltRad);
  if (flipX) ctx.scale(-scaleX, scaleY);
  else if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);

  const bands = OFELIA_STRIP_BANDS;
  for (let k = 0; k < bands; k++) {
    const sy0 = (k * cell) / bands;
    const sy1 = ((k + 1) * cell) / bands;
    const sh = sy1 - sy0;
    const midY = (sy0 + sy1) * 0.5;
    const t = clamp((anchorY - midY) / OFELIA_RIG_HEIGHT_CELL, 0, 1);
    const bandOffX = totalBend * (t * t);
    const overlap = k < bands - 1 ? OFELIA_STRIP_OVERLAP_PX : 0;

    ctx.drawImage(
      img,
      cellSx, cellSy + sy0, cell, sh,
      dx0 + bandOffX, dy0 + sy0 * OFELIA_SCALE, dw, sh * OFELIA_SCALE + overlap
    );
  }
  ctx.restore();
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

// Per-chef crossfade, damped shear lean, waddle factor & distance-synced footsteps
function getSpriteState(c, dirIndex, vx, vy, speed, ca, isDashing, isChopping) {
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
  // Negative skewX leans upper body (y < 0) rightward into +vx while feet stay planted at (0, 0)
  const targetShear = (isDashing || isChopping) ? 0 : -clamp(vx / FULL_WALK_SPEED, -1, 1) * MAX_SHEAR_X;
  const targetSpeedFactor = (isDashing || isChopping) ? 0 : clamp(speed / FULL_WALK_SPEED, 0, 1);

  let st = c._sprite16;
  if (!st) {
    st = {
      lastTime: now,
      lastX: c.x,
      lastY: c.y,
      stepDist: 0,
      prevDirIdx: dirIndex,
      prevWasDash: isDashing,
      lastDrawnFrame: null,
      fadeFromFrame: null,
      fadeStart: -99,
      shearX: targetShear,
      speedFactor: targetSpeedFactor
    };
    c._sprite16 = st;
    return st;
  }

  const dt = now < st.lastTime ? 0 : clamp(now - st.lastTime, 0, 0.05);
  st.lastTime = now;

  // Smooth exponential damping on horizontal shear lean & speed-scaled waddle amplitude
  if (dt > 0) {
    const k = 1 - Math.exp(-13 * dt);
    st.shearX += (targetShear - st.shearX) * k;
    st.speedFactor += (targetSpeedFactor - st.speedFactor) * k;
  }

  // Distance-synced soft footstep dust puffs (ignores teleports > 60px)
  const moved = Math.hypot(c.x - st.lastX, c.y - st.lastY);
  st.lastX = c.x;
  st.lastY = c.y;
  if (moved < 60 && speed > 45 && !isDashing && !isChopping && game.state === 'PLAYING') {
    st.stepDist += moved;
    if (st.stepDist >= FOOTSTEP_DISTANCE) {
      st.stepDist %= FOOTSTEP_DISTANCE;
      spawnFootstepPuff(c, vx, ca);
    }
  } else if (speed <= 14) {
    st.stepDist = 0;
  }

  // Trigger ~80ms smoothstep crossfade on angle change or entering/exiting Dash
  const stateChanged = dirIndex !== st.prevDirIdx || isDashing !== st.prevWasDash;
  if (stateChanged && st.lastDrawnFrame) {
    st.fadeFromFrame = st.lastDrawnFrame;
    st.fadeStart = now;
  }
  st.prevDirIdx = dirIndex;
  st.prevWasDash = isDashing;

  return st;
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
  const vx = c.vx || 0;
  const vy = c.vy || 0;
  const speed = Math.hypot(vx, vy);
  const rawDegPre = Number.isFinite(c.facingDeg) ? c.facingDeg : ((Math.atan2(ca, sa) * 180) / Math.PI);
  const normDegPre = ((rawDegPre % 360) + 360) % 360;
  const radPre = (normDegPre * Math.PI) / 180;
  const useOfeliaPre = isCalico && OFELIA_ATLAS.loaded;
  const oRowPre = useOfeliaPre ? getOfeliaRowWithHysteresis(c, normDegPre) : -1;
  const itemBehind = useOfeliaPre
    ? (oRowPre === 3 || oRowPre === 4 || oRowPre === 5)
    : (sa < -0.15);

  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;

  // Exact 16-direction angle mapping (Canvas +X Right, +Y Down; 22.5° steps):
  //   0→3 (R0): 0°, 22.5°, 45°, 67.5°   |  4→7 (R1): 90°, 112.5°, 135°, 157.5°
  //   8→11 (R2): 180°, 202.5°, 225°, 247.5° | 12→15 (R3): 270°, 292.5°, 315°, 337.5°
  const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dirIndex = Math.round(normAng / (Math.PI / 8)) % 16;

  const st = getSpriteState(c, dirIndex, vx, vy, speed, ca, isDashing, isChopping);
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;

  // Held item at chest/paw height (nudged slightly forward along facing vector)
  const holdWorldX = useOfeliaPre ? (c.x + Math.sin(radPre) * 14.5) : (c.x + ca * 14.5);
  const holdWorldY = useOfeliaPre ? (c.y - 2.0 + Math.cos(radPre) * 6.5) : (c.y + 3.2 + sa * 6.5);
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
  if (isCalico && OFELIA_ATLAS.loaded) {
    // Pawframe V2 facingDeg: 0°=Down(+Y), 90°=Right(+X), 180°=Up(-Y), 270°=Left(-X)
    const rawDeg = Number.isFinite(c.facingDeg)
      ? c.facingDeg
      : ((Math.atan2(ca, sa) * 180) / Math.PI);
    const normDeg = ((rawDeg % 360) + 360) % 360;
    const rad = (normDeg * Math.PI) / 180;
    const oRow = oRowPre >= 0 ? oRowPre : getOfeliaRowWithHysteresis(c, normDeg);
    const heldItem = c.holding !== undefined ? c.holding : c.held;
    const dashActive = Boolean(c.isDashing || isDashing);
    const chopActive = Boolean((c.isChopping || isChopping || (c.chopPulse || 0) > 0) && !dashActive && !heldItem);
    const turboBoost = (c.turboTimer || 0) > 0 ? 1.35 : 1.0;

    // Per-chef actual-displacement velocity, grace gate & damped secondary-motion springs
    const oState = c._ofeliaAnim || (c._ofeliaAnim = {
      lastT: now,
      prevX: c.x, prevY: c.y,
      smoothVx: 0, smoothVy: 0,
      prevSmoothVx: 0, prevSmoothVy: 0,
      moveGrace: 0, isMoving: false, wasMoving: false,
      walkT: 0, runPhase: 0, dashT: 0,
      wasDashing: false, wasChopDown: false,
      lagX: 0, lagVx: 0,
      tilt: 0, tiltV: 0,
      squash: 0, squashV: 0
    });
    const dtO = now < oState.lastT ? 0 : Math.min(now - oState.lastT, 0.05);
    oState.lastT = now;

    // Measure actual position displacement so pushing against counters settles cleanly to Idle/Carry
    const moveDx = c.x - oState.prevX;
    const moveDy = c.y - oState.prevY;
    oState.prevX = c.x;
    oState.prevY = c.y;

    let accX = 0;
    let accY = 0;
    if (dtO > 0.0005) {
      if (Math.hypot(moveDx, moveDy) < 80) {
        const actVx = moveDx / dtO;
        const actVy = moveDy / dtO;
        const kVel = 1 - Math.exp(-22 * dtO);
        oState.smoothVx += (actVx - oState.smoothVx) * kVel;
        oState.smoothVy += (actVy - oState.smoothVy) * kVel;
        accX = clamp((oState.smoothVx - oState.prevSmoothVx) / dtO, -2600, 2600);
        accY = clamp((oState.smoothVy - oState.prevSmoothVy) / dtO, -2600, 2600);
      } else {
        // Ignore teleports / shift resets
        oState.smoothVx = 0;
        oState.smoothVy = 0;
      }
    }
    oState.prevSmoothVx = oState.smoothVx;
    oState.prevSmoothVy = oState.smoothVy;
    const actualSpeed = Math.hypot(oState.smoothVx, oState.smoothVy);

    // Gate Run strictly on actual smoothed speed > 8 px/s with ~80ms grace timer
    if (dashActive || chopActive) {
      oState.moveGrace = 0;
      oState.isMoving = false;
    } else if (actualSpeed > OFELIA_MIN_RUN_SPEED) {
      oState.moveGrace = OFELIA_MOVE_GRACE_SEC;
      oState.isMoving = true;
    } else if (oState.moveGrace > 0) {
      oState.moveGrace = Math.max(0, oState.moveGrace - dtO);
      oState.isMoving = oState.moveGrace > 0;
    } else {
      oState.isMoving = false;
    }
    const isMoving = oState.isMoving;
    const speedRatio = clamp(actualSpeed / 165, 0, 1.35);

    // Continuous runPhase across direction changes; reset only on stopped -> moving
    if (isMoving) {
      const spdScale = clamp(actualSpeed / 165, 0.55, 1.45) * turboBoost;
      if (!oState.wasMoving) {
        oState.runPhase = 0;
        oState.walkT = 0;
      }
      oState.walkT += dtO * 9.0 * spdScale;
      oState.runPhase += dtO * OFELIA_RUN_FPS * spdScale;
    } else {
      oState.walkT = 0;
      oState.runPhase = 0;
    }
    oState.wasMoving = isMoving;
    if (dashActive) oState.dashT += dtO * 14.0;
    else oState.dashT = 0;

    // Action transition impulses (dash launch/stop, manual chop strike)
    const pulse = chopActive
      ? (Number.isFinite(c.chopPulse) ? c.chopPulse : (c.workTimer > 0 ? clamp(c.workTimer / 0.16, 0, 1) : 0))
      : 0;
    const isChopDown = chopActive && pulse > 0.35;
    const flipLeft = Math.sin(rad) < -0.15;
    const dashDiagTilt = Math.cos(rad) * (flipLeft ? -0.1 : 0.1) * Math.min(1, Math.abs(Math.sin(rad)) * 2);

    if (dashActive && !oState.wasDashing) {
      oState.lagVx += (flipLeft ? 1 : -1) * 170;
      oState.squashV += 1.25;
    } else if (!dashActive && oState.wasDashing) {
      oState.squashV -= 1.4;
    }
    if (isChopDown && !oState.wasChopDown) {
      oState.squashV -= 1.1;
    }
    oState.wasDashing = dashActive;
    oState.wasChopDown = isChopDown;

    // Spring targets driven by velocity, acceleration & active mode
    const isWaddleMode = OFELIA_RUN_MODE === 'waddle';
    let targetLagX = clamp(-oState.smoothVx * 0.016 - accX * 0.0028, -9.5, 9.5);
    let targetTilt = 0;
    let targetSquash = 0;
    let strideSway = 0;
    let hopY = 0;

    if (dashActive) {
      targetTilt = dashDiagTilt;
      targetSquash = 0.04;
      hopY = 3.0;
    } else if (chopActive) {
      targetLagX = 0;
      targetTilt = 0;
      targetSquash = isChopDown ? -0.055 : 0.01;
    } else if (heldItem) {
      const cAmp = Math.min(1, speedRatio);
      hopY = isMoving ? Math.abs(Math.sin(oState.walkT * 1.15)) * 2.5 * cAmp : 0;
      targetSquash = isMoving
        ? Math.sin(oState.walkT * 2.3) * 0.022 * cAmp
        : Math.sin(now * 2.6) * 0.014;
      targetTilt = isMoving
        ? clamp(oState.smoothVx / FULL_WALK_SPEED, -1, 1) * ((2.6 * Math.PI) / 180)
        : 0;
    } else if (isMoving) {
      if (isWaddleMode) {
        const wAmp = Math.min(1.15, speedRatio);
        targetTilt = Math.sin(oState.runPhase * Math.PI) * ((7.0 * Math.PI) / 180) * wAmp;
        hopY = Math.abs(Math.sin(oState.runPhase * Math.PI)) * 5.2 * wAmp;
        targetSquash = Math.sin(oState.runPhase * Math.PI * 2) * 0.055 * wAmp;
        strideSway = Math.sin(oState.runPhase * Math.PI) * 2.6 * wAmp;
      } else {
        const rAmp = Math.min(1.2, speedRatio);
        targetTilt = clamp(oState.smoothVx / FULL_WALK_SPEED, -1, 1) * ((3.2 * Math.PI) / 180);
        hopY = Math.abs(Math.sin(oState.runPhase * Math.PI)) * 3.5 * rAmp;
        targetSquash = Math.sin(oState.runPhase * Math.PI * 2) * 0.028 * rAmp;
        strideSway = Math.sin(oState.runPhase * Math.PI) * 1.4 * rAmp;
      }
    } else {
      targetSquash = Math.sin(now * 2.6) * 0.015;
    }

    // Subtle vertical compression on sudden stops / counter bumps
    const accMag = Math.hypot(accX, accY);
    if (accMag > 1100 && !chopActive) {
      targetSquash -= Math.min(0.055, (accMag - 1100) * 0.00003);
    }

    [oState.lagX, oState.lagVx] = stepSpring(oState.lagX, oState.lagVx, targetLagX, 190, 17, dtO);
    [oState.tilt, oState.tiltV] = stepSpring(oState.tilt, oState.tiltV, targetTilt, 220, 20, dtO);
    [oState.squash, oState.squashV] = stepSpring(oState.squash, oState.squashV, targetSquash, 260, 21, dtO);
    oState.lagX = clamp(oState.lagX, -11, 11);
    oState.squash = clamp(oState.squash, -0.14, 0.14);

    // Rigid knife during chopping: zero out horizontal strip deformation
    const finalLagX = chopActive ? 0 : oState.lagX;
    const finalSwayX = chopActive ? 0 : strideSway;
    const sy = 1 + oState.squash;
    const sx = 1 / sy;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    if (dashActive) {
      const dCol = Math.floor(oState.dashT) % 2;
      drawOfeliaAtlasCell(
        ctx, 8, dCol, OFELIA_DASH_ANCHOR_Y, flipLeft, hopY, oState.tilt, sx, sy,
        OFELIA_ATLAS.img, OFELIA_CELL, OFELIA_ANCHOR_X, finalLagX, 0
      );
      ctx.restore();
    } else if (chopActive) {
      // Snap to Chop Down (col 3) immediately after manual tap, back to Chop Up (col 2) between taps
      const cCol = isChopDown ? 3 : 2;
      drawOfeliaAtlasCell(
        ctx, 8, cCol, OFELIA_ANCHOR_Y, false, 0, 0, sx, sy,
        OFELIA_ATLAS.img, OFELIA_CELL, OFELIA_ANCHOR_X, 0, 0
      );
      ctx.restore();
      ctx.save();
      drawChopMotionTicks(ctx, ca, sa, pulse, ringCol);
      ctx.restore();
    } else if (heldItem) {
      drawOfeliaAtlasCell(
        ctx, oRow, 3, OFELIA_ANCHOR_Y, false, hopY, oState.tilt, sx, sy,
        OFELIA_ATLAS.img, OFELIA_CELL, OFELIA_ANCHOR_X, finalLagX, 0
      );
      ctx.restore();
    } else if (isMoving) {
      if (isWaddleMode) {
        drawOfeliaAtlasCell(
          ctx, oRow, 0, OFELIA_ANCHOR_Y, false, hopY, oState.tilt, sx, sy,
          OFELIA_ATLAS.img, OFELIA_CELL, OFELIA_ANCHOR_X, finalLagX, finalSwayX
        );
      } else if (OFELIA_RUN_ATLAS.loaded) {
        const rCol = RUN_SEQ[Math.floor(oState.runPhase) % RUN_SEQ.length];
        drawOfeliaAtlasCell(
          ctx, oRow, rCol, OFELIA_RUN_ANCHOR_Y, false, hopY, oState.tilt, sx, sy,
          OFELIA_RUN_ATLAS.img, OFELIA_RUN_CELL, OFELIA_RUN_ANCHOR_X, finalLagX, finalSwayX
        );
      } else {
        const stepIdx = Math.floor(oState.walkT) % OFELIA_WALK_CYCLE.length;
        const wCol = OFELIA_WALK_CYCLE[stepIdx];
        const fallbackHop = (wCol === 1 || wCol === 2) ? 2.6 : 0;
        drawOfeliaAtlasCell(
          ctx, oRow, wCol, OFELIA_ANCHOR_Y, false, fallbackHop, oState.tilt, sx, sy,
          OFELIA_ATLAS.img, OFELIA_CELL, OFELIA_ANCHOR_X, finalLagX, finalSwayX
        );
      }
      ctx.restore();
    } else {
      drawOfeliaAtlasCell(
        ctx, oRow, 0, OFELIA_ANCHOR_Y, false, 0, oState.tilt, sx, sy,
        OFELIA_ATLAS.img, OFELIA_CELL, OFELIA_ANCHOR_X, finalLagX, 0
      );
      ctx.restore();
    }
  } else if (sheet && sheet.loaded && sheet.frames) {
    const dirRow = Math.floor(dirIndex / SHEET_COLS);
    const dirCol = dirIndex % SHEET_COLS;

    let currFrame;
    if (isDashing) {
      // Row 4, Col 2: Dashing (Right) — flip horizontally only when moving left (cos(facingAngle) < 0)
      currFrame = { r: 4, c: 2, flip: ca < 0 };
    } else {
      // Rows 0–3: exact 16-direction frame (used for Walking, Idle, Holding, and Chopping — never Row 4, Col 3)
      currFrame = { r: dirRow, c: dirCol, flip: false };
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    if (isChopping) {
      // Crisp counter-facing micro-squash (scaleY: 0.92, scaleX: 1.06) + subtle side sparks (never Row 4, Col 3)
      const pulse = Math.pow(Math.max(0, Math.sin(now * 20)), 2);
      ctx.scale(1 + pulse * 0.06, 1 - pulse * 0.08);
      drawAlignedFrame(ctx, sheet, currFrame, 1);
      ctx.restore();
      ctx.save();
      drawChopMotionTicks(ctx, ca, sa, pulse, ringCol);
      ctx.restore();
    } else {
      // Grounded locomotion (zero vertical pogo bounce):
      //   - Walk/Run: lateral weight-shift shear + tiny foot-anchored waddle tilt (±0.035 rad max)
      //   - Idle: subtle foot-anchored breathing (±1.5% scaleY, inverse scaleX)
      if (!isDashing) {
        if (Math.abs(st.shearX) > 0.0005) {
          ctx.transform(1, 0, st.shearX, 1, 0, 0);
        }
        if (st.speedFactor > 0.01) {
          const waddle = Math.sin(c.walkPhase) * MAX_WADDLE_RAD * st.speedFactor;
          ctx.rotate(waddle);
        } else {
          const breath = Math.sin(now * 2.6 + c.idx * 1.4) * 0.015;
          const sy = 1 + breath;
          ctx.scale(1 / sy, sy);
        }
      }

      // ~80ms smoothstep crossfade on angle changes & entering/exiting Dash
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
