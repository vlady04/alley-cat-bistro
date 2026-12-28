import * as THREE from 'three';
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
// CEL-SHADED 3D THREE.JS CHARACTER RIG (SHARED OFFSCREEN 192×192 WEBGL)
//   - Single shared renderer stamped onto the 2D canvas via ctx.drawImage()
//   - OrthographicCamera pitched down ~33° matching 2.5D rooftop perspective
//   - Exact Canvas coords: +X = Right, +Y = Down (+Z front), 0 = Right, π/2 = Front
//   - Inverted-hull outlines (#1E1B18) + 3-step toon gradient ramp
// =========================================================================
const OFFSCREEN_SIZE = 192;
const STAMP_SIZE = 90;        // chunky ~59px visual height matching game scale
const STAMP_ANCHOR_Y = 72;    // plants 3D feet squarely on 2D ground shadow pivot (0, 0)
const CAM_PITCH_RAD = (32 * Math.PI) / 180;
const CAM_DIST = 10;
const CAM_TARGET_Y = 1.20;
const CAM_FRUSTUM_HALF = 1.56;
const OUTLINE_HEX = 0x1e1b18;

const FACE_TEX_W = 512;
const FACE_TEX_H = 256;
const BODY_TEX_W = 256;
const BODY_TEX_H = 128;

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
  return current + normalizeAngleDiff(current, target) * (1 - Math.exp(-rate * dt));
}

// Asymmetric chopping curve: snappy downward strike (+1), slightly slower lift (-1)
function chopCurve(phase) {
  const u = (((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
  if (u < 0.28) {
    const t = u / 0.28;
    return -1 + 2 * t * t;
  }
  const t = (u - 0.28) / 0.72;
  const ease = 1 - (1 - t) * (1 - t);
  return 1 - 2 * ease;
}

// =========================================================================
// SHARED OFFSCREEN WEBGL CONTEXT (LAZY INIT, 100% SYNC & MOBILE-SAFE)
// =========================================================================
let shared = null;

function createToonGradient() {
  // Crisp 3-step studio cel ramp (vivid cartoon shadow band, never muddy/grey)
  const data = new Uint8Array([
    176, 176, 176, 255,
    224, 224, 224, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makeToonMat(color, gradientMap, extra) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap,
    ...extra
  });
}

function addOutlinedMesh(parent, geometry, material, outlineScale = 1.055, outlineMat) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);

  const outline = new THREE.Mesh(geometry, outlineMat);
  if (typeof outlineScale === 'number') {
    outline.scale.setScalar(outlineScale);
  } else {
    outline.scale.set(outlineScale[0], outlineScale[1], outlineScale[2]);
  }
  group.add(outline);

  parent.add(group);
  return { group, mesh, outline };
}

// =========================================================================
// DYNAMIC 2D CANVAS FACE / HEAD TEXTURE
//   Head SphereGeometry is rotated y = -π/2 so u = 0.5 (x = 256) sits dead-front (+Z)
//   and x < 256 is viewer's LEFT, x > 256 is viewer's RIGHT.
// =========================================================================
function drawFaceCanvas(faceCtx, isCalico, expr, blinking) {
  const W = FACE_TEX_W;
  const H = FACE_TEX_H;
  const cx = W * 0.5;   // 256 = front center (+Z)
  const cy = H * 0.5;   // 128 = equator

  faceCtx.clearRect(0, 0, W, H);

  if (isCalico) {
    // Base jet-black coat (back, crown, ears, symmetric eye masks)
    faceCtx.fillStyle = '#1D1B22';
    faceCtx.fillRect(0, 0, W, H);

    // Subtle asymmetric calico ginger-orange mottling on back of head (never eye-like circles)
    faceCtx.fillStyle = '#D97A2E';
    faceCtx.beginPath();
    faceCtx.ellipse(26, 98, 16, 11, -0.45, 0, Math.PI * 2);
    faceCtx.fill();
    faceCtx.beginPath();
    faceCtx.ellipse(478, 126, 18, 10, 0.55, 0, Math.PI * 2);
    faceCtx.fill();
    faceCtx.beginPath();
    faceCtx.ellipse(54, 134, 10, 7, 0.25, 0, Math.PI * 2);
    faceCtx.fill();

    // Subtle charcoal ear/cheek depth
    faceCtx.fillStyle = '#2B2931';
    faceCtx.beginPath();
    faceCtx.ellipse(cx - 88, cy - 22, 26, 16, -0.25, 0, Math.PI * 2);
    faceCtx.ellipse(cx + 88, cy - 22, 26, 16, 0.25, 0, Math.PI * 2);
    faceCtx.fill();

    // Vertical ginger-orange streak beside the white forehead blaze
    faceCtx.fillStyle = '#D97A2E';
    faceCtx.beginPath();
    faceCtx.moveTo(cx + 6, 42);
    faceCtx.quadraticCurveTo(cx + 32, 58, cx + 28, 100);
    faceCtx.quadraticCurveTo(cx + 12, 106, cx + 2, 98);
    faceCtx.closePath();
    faceCtx.fill();

    // Snow-white inverted-V forehead blaze -> nose bridge -> full muzzle & lower cheeks
    faceCtx.fillStyle = '#FDFBF7';
    faceCtx.beginPath();
    faceCtx.moveTo(cx - 3, 46);
    faceCtx.quadraticCurveTo(cx - 18, 78, cx - 22, 104);
    faceCtx.quadraticCurveTo(cx - 56, 120, cx - 80, 146);
    faceCtx.quadraticCurveTo(cx - 88, 194, cx - 32, 212);
    faceCtx.quadraticCurveTo(cx, 222, cx + 32, 212);
    faceCtx.quadraticCurveTo(cx + 88, 194, cx + 80, 146);
    faceCtx.quadraticCurveTo(cx + 56, 120, cx + 22, 104);
    faceCtx.quadraticCurveTo(cx + 16, 78, cx - 3, 46);
    faceCtx.closePath();
    faceCtx.fill();

    // Soft warm pink chin & cheek blush
    faceCtx.fillStyle = 'rgba(244, 167, 185, 0.56)';
    faceCtx.beginPath();
    faceCtx.ellipse(cx - 46, 158, 13, 7.5, -0.08, 0, Math.PI * 2);
    faceCtx.ellipse(cx + 46, 158, 13, 7.5, 0.08, 0, Math.PI * 2);
    faceCtx.fill();
  } else {
    // Stella: sleek jet-black head with subtle charcoal brow sheen for crisp cel/rim separation
    faceCtx.fillStyle = '#222129';
    faceCtx.fillRect(0, 0, W, H);

    faceCtx.fillStyle = '#312F3B';
    faceCtx.beginPath();
    faceCtx.ellipse(cx, 72, 66, 20, 0, 0, Math.PI * 2);
    faceCtx.fill();

    // Subtle charcoal brow wisps above eyes
    faceCtx.strokeStyle = '#4A4858';
    faceCtx.lineWidth = 3;
    faceCtx.lineCap = 'round';
    faceCtx.beginPath();
    faceCtx.moveTo(cx - 52, 88);
    faceCtx.quadraticCurveTo(cx - 36, 79, cx - 24, 86);
    faceCtx.moveTo(cx + 52, 88);
    faceCtx.quadraticCurveTo(cx + 36, 79, cx + 24, 86);
    faceCtx.stroke();
  }

  // Eye geometry parameters (raised slightly so 32° pitch camera reads full expressive face)
  const eyeOffX = 35;
  const eyeY = 117;
  const irisCol = isCalico ? '#C4CC6E' : '#A2E04A';
  const irisHi = isCalico ? '#DDE094' : '#C8F47D';

  function drawSingleEye(ex, ey, side) {
    if (blinking) {
      faceCtx.strokeStyle = isCalico ? '#FDFBF7' : '#A2E04A';
      faceCtx.lineWidth = 5.5;
      faceCtx.lineCap = 'round';
      faceCtx.beginPath();
      faceCtx.moveTo(ex - 15, ey + 2);
      faceCtx.quadraticCurveTo(ex, ey + 11, ex + 15, ey + 2);
      faceCtx.stroke();
      return;
    }

    if (expr === 'dash') {
      // Aerodynamic squinted determined eyes (> <)
      faceCtx.strokeStyle = isCalico ? '#FDFBF7' : irisHi;
      faceCtx.lineWidth = 6.5;
      faceCtx.lineCap = 'round';
      faceCtx.lineJoin = 'round';
      faceCtx.beginPath();
      if (side < 0) {
        faceCtx.moveTo(ex - 14, ey - 10);
        faceCtx.lineTo(ex + 10, ey + 1);
        faceCtx.lineTo(ex - 14, ey + 10);
      } else {
        faceCtx.moveTo(ex + 14, ey - 10);
        faceCtx.lineTo(ex - 10, ey + 1);
        faceCtx.lineTo(ex + 14, ey + 10);
      }
      faceCtx.stroke();
      return;
    }

    if (expr === 'happy') {
      faceCtx.fillStyle = irisCol;
      faceCtx.beginPath();
      faceCtx.ellipse(ex, ey, 16.5, 17, 0, 0, Math.PI * 2);
      faceCtx.fill();

      faceCtx.fillStyle = irisHi;
      faceCtx.beginPath();
      faceCtx.ellipse(ex, ey + 5, 11.5, 9, 0, 0, Math.PI * 2);
      faceCtx.fill();

      faceCtx.fillStyle = '#141418';
      faceCtx.beginPath();
      faceCtx.ellipse(ex, ey - 1, 8.8, 10.5, 0, 0, Math.PI * 2);
      faceCtx.fill();

      faceCtx.fillStyle = '#FFFFFF';
      faceCtx.beginPath();
      faceCtx.arc(ex - 5, ey - 6.5, 5.2, 0, Math.PI * 2);
      faceCtx.arc(ex + 5.5, ey + 4.5, 2.8, 0, Math.PI * 2);
      faceCtx.fill();

      faceCtx.fillStyle = isCalico ? '#1D1B22' : '#222129';
      faceCtx.beginPath();
      faceCtx.ellipse(ex, ey + 17, 16, 7.5, 0, 0, Math.PI * 2);
      faceCtx.fill();
      return;
    }

    // Normal or Chop (focused) eyes
    const ry = expr === 'chop' ? 14.5 : 17.8;
    const rx = 16.5;

    faceCtx.fillStyle = irisCol;
    faceCtx.beginPath();
    faceCtx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    faceCtx.fill();

    faceCtx.fillStyle = irisHi;
    faceCtx.beginPath();
    faceCtx.ellipse(ex, ey + 5.5, rx * 0.68, ry * 0.48, 0, 0, Math.PI * 2);
    faceCtx.fill();

    faceCtx.fillStyle = '#141418';
    faceCtx.beginPath();
    faceCtx.ellipse(ex, ey - 0.5, 8.4, expr === 'chop' ? 9.5 : 11.4, 0, 0, Math.PI * 2);
    faceCtx.fill();

    faceCtx.fillStyle = '#FFFFFF';
    faceCtx.beginPath();
    faceCtx.arc(ex - 4.8, ey - 6.2, 4.9, 0, Math.PI * 2);
    faceCtx.arc(ex + 4.8, ey + 5.0, 2.1, 0, Math.PI * 2);
    faceCtx.fill();

    if (expr === 'chop') {
      faceCtx.fillStyle = isCalico ? '#1D1B22' : '#222129';
      faceCtx.beginPath();
      faceCtx.moveTo(ex - 19, side < 0 ? ey - 18 : ey - 8);
      faceCtx.lineTo(ex + 19, side < 0 ? ey - 8 : ey - 18);
      faceCtx.lineTo(ex + 19, ey - 26);
      faceCtx.lineTo(ex - 19, ey - 26);
      faceCtx.closePath();
      faceCtx.fill();

      faceCtx.strokeStyle = isCalico ? '#D97A2E' : '#85C93B';
      faceCtx.lineWidth = 3.2;
      faceCtx.lineCap = 'round';
      faceCtx.beginPath();
      faceCtx.moveTo(ex - 15 * side, ey - 15);
      faceCtx.lineTo(ex + 12 * side, ey - 6);
      faceCtx.stroke();
    }
  }

  drawSingleEye(cx - eyeOffX, eyeY, -1);
  drawSingleEye(cx + eyeOffX, eyeY, 1);

  // Cute triangular nose
  faceCtx.fillStyle = isCalico ? '#F4A7B9' : '#4A4656';
  faceCtx.beginPath();
  faceCtx.moveTo(cx - 8.5, 138);
  faceCtx.lineTo(cx + 8.5, 138);
  faceCtx.quadraticCurveTo(cx, 150, cx - 8.5, 138);
  faceCtx.closePath();
  faceCtx.fill();

  // Mouth (:3 smile, tighter when chopping, energetic when dashing)
  faceCtx.strokeStyle = isCalico ? '#231715' : '#B4BCC9';
  faceCtx.lineWidth = 3.4;
  faceCtx.lineCap = 'round';
  faceCtx.lineJoin = 'round';
  faceCtx.beginPath();
  if (expr === 'chop') {
    faceCtx.moveTo(cx - 10, 154);
    faceCtx.lineTo(cx + 10, 154);
  } else if (expr === 'dash') {
    faceCtx.moveTo(cx - 12, 152);
    faceCtx.quadraticCurveTo(cx, 163, cx + 12, 152);
  } else {
    const lift = expr === 'happy' ? -2 : 0;
    faceCtx.moveTo(cx - 14, 151 + lift);
    faceCtx.quadraticCurveTo(cx - 7, 162 + lift, cx, 152 + lift);
    faceCtx.quadraticCurveTo(cx + 7, 162 + lift, cx + 14, 151 + lift);
  }
  faceCtx.stroke();

  // Whiskers framing both cheeks
  faceCtx.strokeStyle = isCalico ? 'rgba(253, 251, 247, 0.85)' : 'rgba(154, 163, 178, 0.82)';
  faceCtx.lineWidth = 2.2;
  faceCtx.lineCap = 'round';
  for (const s of [-1, 1]) {
    faceCtx.beginPath();
    faceCtx.moveTo(cx + s * 60, 140);
    faceCtx.lineTo(cx + s * 96, 133);
    faceCtx.moveTo(cx + s * 60, 150);
    faceCtx.lineTo(cx + s * 98, 154);
    faceCtx.stroke();
  }
}

// =========================================================================
// BODY / APRON / BACK-PATCH TEXTURE (256 × 128, LatheGeometry rotated y = π)
//   So u = 0.5 (x = 128) faces local +Z (FRONT) and x = 0 / 256 faces -Z (BACK)
// =========================================================================
function createBodyTexture(isCalico) {
  const canvas = document.createElement('canvas');
  canvas.width = BODY_TEX_W;
  canvas.height = BODY_TEX_H;
  const ctx = canvas.getContext('2d');
  const W = BODY_TEX_W;
  const H = BODY_TEX_H;
  const cx = W * 0.5; // 128 = front center (+Z)

  if (isCalico) {
    // Back & flanks: dark coat with organic mottled ginger-orange calico patches
    ctx.fillStyle = '#1D1B22';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#D97A2E';
    ctx.beginPath();
    ctx.ellipse(18, 84, 24, 20, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(240, 80, 26, 20, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(48, 62, 18, 16, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(208, 64, 18, 14, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(10, 48, 14, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Snow-white front chest & lower belly bib
    ctx.fillStyle = '#FDFBF7';
    ctx.beginPath();
    ctx.ellipse(cx, 62, 60, 68, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stella: sleek jet-black fur (slightly lifted charcoal so rim & cel steps read cleanly)
    ctx.fillStyle = '#222129';
    ctx.fillRect(0, 0, W, H);
  }

  // Apron waistband wrapping around back & sides
  const apronCol = isCalico ? '#C84B24' : '#1F9D8B';
  const apronDark = isCalico ? '#8F2F14' : '#12695D';
  ctx.fillStyle = apronCol;
  ctx.fillRect(0, 46, W, 14);
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 46); ctx.lineTo(W, 46);
  ctx.moveTo(0, 60); ctx.lineTo(W, 60);
  ctx.stroke();

  // Front apron panel (bib + skirt)
  ctx.fillStyle = apronCol;
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 46, 20, 92, 92, 16);
  ctx.fill();
  ctx.stroke();

  // Subtle front pocket detail printed under 3D pocket relief
  ctx.strokeStyle = apronDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 22, 60, 44, 28, 8);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Subtle vertical pleats texture for chef hat band
function createHatBandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#F3F6FA';
  ctx.fillRect(0, 0, 128, 32);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.6;
  for (let x = 8; x < 128; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 32);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Cute 3D ribbon bow (used for Ofelia's pink neck bow & Stella's teal back apron bow)
function createRibbonBow(colorHex, gradientMap, outlineMat, scale = 1.0) {
  const bow = new THREE.Group();
  const mat = makeToonMat(colorHex, gradientMap);
  const loopGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const knotGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const tailGeo = new THREE.ConeGeometry(0.055, 0.22, 8);

  const leftLoop = addOutlinedMesh(bow, loopGeo, mat, 1.12, outlineMat);
  leftLoop.group.position.set(-0.11, 0, 0);
  leftLoop.group.scale.set(1.22, 0.78, 0.56);
  leftLoop.group.rotation.z = 0.22;

  const rightLoop = addOutlinedMesh(bow, loopGeo, mat, 1.12, outlineMat);
  rightLoop.group.position.set(0.11, 0, 0);
  rightLoop.group.scale.set(1.22, 0.78, 0.56);
  rightLoop.group.rotation.z = -0.22;

  const knot = addOutlinedMesh(bow, knotGeo, mat, 1.14, outlineMat);
  knot.group.position.set(0, 0, -0.02);

  const leftTail = addOutlinedMesh(bow, tailGeo, mat, 1.12, outlineMat);
  leftTail.group.position.set(-0.075, -0.14, -0.01);
  leftTail.group.rotation.z = -0.34;
  leftTail.group.scale.set(1.0, 1.0, 0.45);

  const rightTail = addOutlinedMesh(bow, tailGeo, mat, 1.12, outlineMat);
  rightTail.group.position.set(0.075, -0.14, -0.01);
  rightTail.group.rotation.z = 0.34;
  rightTail.group.scale.set(1.0, 1.0, 0.45);

  bow.scale.setScalar(scale);
  return bow;
}

// Cute 3D daisy flower charm (Stella's white collar charm with #F4C430 center)
function createDaisyCharm(gradientMap, outlineMat) {
  const flower = new THREE.Group();
  const petalMat = makeToonMat(0xf8fafc, gradientMap);
  const centerMat = makeToonMat(0xf4c430, gradientMap);
  const petalGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const centerGeo = new THREE.SphereGeometry(0.052, 8, 6);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = addOutlinedMesh(flower, petalGeo, petalMat, 1.18, outlineMat);
    p.group.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0);
    p.group.scale.set(1.0, 1.0, 0.52);
  }
  const c = new THREE.Mesh(centerGeo, centerMat);
  c.position.z = 0.025;
  c.scale.set(1.0, 1.0, 0.55);
  flower.add(c);
  return flower;
}

// Build complete hierarchical 3D chibi cat puppet rig:
//   root -> bodyGroup -> torso, collar, accessories, pocket,
//                        headGroup (head, leftEarPivot, rightEarPivot, chefHat),
//                        leftArmPivot, rightArmPivot,
//                        leftFootPivot, rightFootPivot,
//                        tailSegments[0..3]
function buildCatRig(isCalico, env) {
  const { gradientMap, outlineMat, hatBandTex } = env;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // --- Torso (grounded pear/bean shape) ---
  const bodyTex = createBodyTexture(isCalico);
  const torsoMat = makeToonMat(0xffffff, gradientMap, { map: bodyTex });
  const torsoPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.50, 0.36),
    new THREE.Vector2(0.46, 0.62),
    new THREE.Vector2(0.37, 0.80),
    new THREE.Vector2(0.28, 0.88),
    new THREE.Vector2(0.001, 0.90)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 24);
  const torsoObj = addOutlinedMesh(bodyGroup, torsoGeo, torsoMat, [1.055, 1.03, 1.055], outlineMat);
  torsoObj.group.position.set(0, 0.14, 0);
  // LatheGeometry puts u=0.5 at (0, -r) -> rotate π so front apron panel faces local +Z
  torsoObj.mesh.rotation.y = Math.PI;
  torsoObj.outline.rotation.y = Math.PI;

  // Front 3D apron pocket relief for crisp depth
  const pocketMat = makeToonMat(isCalico ? 0xb43e19 : 0x178273, gradientMap);
  const pocketGeo = new THREE.BoxGeometry(0.30, 0.18, 0.06);
  const pocketObj = addOutlinedMesh(bodyGroup, pocketGeo, pocketMat, 1.09, outlineMat);
  pocketObj.group.position.set(0, 0.45, 0.47);
  pocketObj.group.rotation.x = 0.06;

  // --- Collar & Back Bow / Daisy Charm ---
  const collarMat = makeToonMat(isCalico ? 0xf7b8c8 : 0xf4f6f8, gradientMap);
  const collarGeo = new THREE.TorusGeometry(0.36, 0.062, 10, 22);
  const collarObj = addOutlinedMesh(bodyGroup, collarGeo, collarMat, [1.05, 1.05, 1.12], outlineMat);
  collarObj.group.position.set(0, 0.93, 0);
  collarObj.group.rotation.x = Math.PI / 2;

  if (isCalico) {
    // Ofelia: pastel pink ribbon bow tied at the back of her neck (-Z)
    const pinkBow = createRibbonBow(0xf7a4ba, gradientMap, outlineMat, 1.02);
    pinkBow.position.set(0, 0.92, -0.37);
    bodyGroup.add(pinkBow);
  } else {
    // Stella: white daisy flower charm in front (+Z) + teal apron bow at back (-Z)
    const daisy = createDaisyCharm(gradientMap, outlineMat);
    daisy.position.set(0, 0.85, 0.40);
    bodyGroup.add(daisy);

    const tealBow = createRibbonBow(0x1f9d8b, gradientMap, outlineMat, 0.94);
    tealBow.position.set(0, 0.54, -0.47);
    bodyGroup.add(tealBow);
  }

  // --- Head Group + Dynamic Face CanvasTexture ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.40, 0.02);
  bodyGroup.add(headGroup);

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = FACE_TEX_W;
  faceCanvas.height = FACE_TEX_H;
  const faceCtx = faceCanvas.getContext('2d');
  drawFaceCanvas(faceCtx, isCalico, 'normal', false);

  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.needsUpdate = true;

  const headMat = makeToonMat(0xffffff, gradientMap, { map: faceTex });
  const headGeo = new THREE.SphereGeometry(0.65, 28, 22);
  const headObj = addOutlinedMesh(headGroup, headGeo, headMat, 1.045, outlineMat);
  headObj.group.scale.set(1.11, 0.94, 0.98);
  // Rotate so u = 0.5 (x = 256 on faceCanvas) lands squarely on local +Z (front)
  headObj.mesh.rotation.y = -Math.PI / 2;
  headObj.outline.rotation.y = -Math.PI / 2;

  // Ears (pivoted at skull crown so idle twitches stay anchored)
  const earOuterMat = makeToonMat(isCalico ? 0x1d1b22 : 0x222129, gradientMap);
  const earInnerMat = makeToonMat(isCalico ? 0xf2a5b4 : 0x454152, gradientMap);
  const earGeo = new THREE.ConeGeometry(0.215, 0.45, 10);
  const innerEarGeo = new THREE.ConeGeometry(0.115, 0.28, 8);

  function makeEar(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.42, 0.42, 0.03);
    pivot.rotation.z = -side * 0.34;
    pivot.rotation.x = 0.08;

    const outer = addOutlinedMesh(pivot, earGeo, earOuterMat, 1.08, outlineMat);
    outer.group.position.y = 0.16;
    outer.group.scale.set(1.0, 1.0, 0.55);

    const inner = new THREE.Mesh(innerEarGeo, earInnerMat);
    inner.position.set(0, 0.13, 0.075);
    inner.scale.set(1.0, 1.0, 0.38);
    pivot.add(inner);

    headGroup.add(pivot);
    return pivot;
  }

  const leftEarPivot = makeEar(1);   // cat's left (+X)
  const rightEarPivot = makeEar(-1); // cat's right (-X)

  // Puffy Pleated Chef Hat (parented directly to headGroup)
  const chefHat = new THREE.Group();
  chefHat.position.set(0, 0.53, -0.02);
  headGroup.add(chefHat);

  const hatBandMat = makeToonMat(0xf4f7fb, gradientMap, { map: hatBandTex });
  const hatPuffMat = makeToonMat(0xf3f6fa, gradientMap);
  const bandGeo = new THREE.CylinderGeometry(0.27, 0.23, 0.28, 16);
  const bandObj = addOutlinedMesh(chefHat, bandGeo, hatBandMat, 1.07, outlineMat);
  bandObj.group.position.y = 0.12;

  const lobeSpecs = [
    [0, 0.38, 0, 0.245],
    [-0.23, 0.31, 0.02, 0.185],
    [0.23, 0.31, 0.02, 0.185],
    [0, 0.33, -0.18, 0.17],
    [0, 0.33, 0.16, 0.17]
  ];
  for (const [lx, ly, lz, lr] of lobeSpecs) {
    const lobeGeo = new THREE.SphereGeometry(lr, 14, 10);
    const lobe = addOutlinedMesh(chefHat, lobeGeo, hatPuffMat, 1.08, outlineMat);
    lobe.group.position.set(lx, ly, lz);
    lobe.group.scale.set(1.08, 0.94, 1.02);
  }

  // --- Arms (pivoted inside shoulders so they NEVER float or detach) ---
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.42, 0.72, 0.05);

    const upperColor = isCalico ? (side > 0 ? 0xd97a2e : 0x1d1b22) : 0x222129;
    const pawColor = isCalico ? 0xfdfbf7 : 0x222129;

    const sleeveGeo = new THREE.SphereGeometry(0.145, 12, 10);
    const sleeve = addOutlinedMesh(pivot, sleeveGeo, makeToonMat(upperColor, gradientMap), 1.11, outlineMat);
    sleeve.group.position.set(side * 0.04, -0.07, 0.01);
    sleeve.group.scale.set(0.95, 1.15, 0.95);

    const pawGeo = new THREE.SphereGeometry(0.142, 12, 10);
    const paw = addOutlinedMesh(pivot, pawGeo, makeToonMat(pawColor, gradientMap), 1.11, outlineMat);
    paw.group.position.set(side * 0.06, -0.27, 0.06);
    paw.group.scale.set(0.96, 0.92, 1.08);

    bodyGroup.add(pivot);
    return pivot;
  }

  const leftArmPivot = makeArm(1);
  const rightArmPivot = makeArm(-1);

  // --- Feet (pivoted inside lower torso, resting cleanly at y = 0.0) ---
  const footColor = isCalico ? 0xfdfbf7 : 0x222129;
  const footMat = makeToonMat(footColor, gradientMap);
  const footGeo = new THREE.SphereGeometry(0.165, 14, 10);

  function makeFoot(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 0.20, 0.03);

    const footObj = addOutlinedMesh(pivot, footGeo, footMat, 1.09, outlineMat);
    footObj.group.position.set(0, -0.10, 0.08);
    footObj.group.scale.set(0.94, 0.64, 1.28);

    bodyGroup.add(pivot);
    return pivot;
  }

  const leftFootPivot = makeFoot(1);
  const rightFootPivot = makeFoot(-1);

  // --- Articulated 4-Segment Tail (nested chain anchored inside lower back torso) ---
  const tailColors = isCalico
    ? [0x1d1b22, 0xd97a2e, 0x1d1b22, 0xd97a2e]
    : [0x222129, 0x222129, 0x222129, 0x222129];
  const tailSegments = [];
  let tailParent = bodyGroup;
  for (let i = 0; i < 4; i++) {
    const segPivot = new THREE.Group();
    if (i === 0) {
      // Base anchored firmly inside lower back torso (-Z)
      segPivot.position.set(0, 0.24, -0.36);
    } else {
      segPivot.position.set(0, 0.23, 0);
    }
    const r = lerp(0.115, 0.095, i / 3);
    const segGeo = new THREE.CapsuleGeometry(r, 0.16, 6, 10);
    const segObj = addOutlinedMesh(segPivot, segGeo, makeToonMat(tailColors[i], gradientMap), 1.14, outlineMat);
    segObj.group.position.set(0, 0.11, 0);

    tailParent.add(segPivot);
    tailSegments.push(segPivot);
    tailParent = segPivot;
  }

  return {
    root,
    bodyGroup,
    headGroup,
    leftEarPivot,
    rightEarPivot,
    chefHat,
    leftArmPivot,
    rightArmPivot,
    leftFootPivot,
    rightFootPivot,
    tailSegments,
    faceCanvas,
    faceCtx,
    faceTex,
    lastExpr: 'normal',
    lastBlink: false
  };
}

function getSharedRenderer() {
  if (shared) return shared;
  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(OFFSCREEN_SIZE, OFFSCREEN_SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -CAM_FRUSTUM_HALF, CAM_FRUSTUM_HALF,
      CAM_FRUSTUM_HALF, -CAM_FRUSTUM_HALF,
      0.1, 40
    );
    camera.position.set(
      0,
      CAM_TARGET_Y + Math.sin(CAM_PITCH_RAD) * CAM_DIST,
      Math.cos(CAM_PITCH_RAD) * CAM_DIST
    );
    camera.lookAt(0, CAM_TARGET_Y, 0);

    // Bright soft studio lighting so cartoon colors stay vivid with clear cel steps
    scene.add(new THREE.AmbientLight(0xfffaf2, 1.08));
    scene.add(new THREE.HemisphereLight(0xfff9ee, 0xcbd5e1, 0.62));

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.32);
    keyLight.position.set(3.2, 5.2, 4.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4ecff, 0.92);
    rimLight.position.set(-3.8, 3.0, -3.5);
    scene.add(rimLight);

    const env = {
      gradientMap: createToonGradient(),
      outlineMat: new THREE.MeshBasicMaterial({ color: OUTLINE_HEX, side: THREE.BackSide }),
      hatBandTex: createHatBandTexture()
    };

    const rigs = [buildCatRig(true, env), buildCatRig(false, env)];
    for (const r of rigs) {
      r.root.visible = false;
      scene.add(r.root);
    }

    shared = { renderer, scene, camera, rigs, failed: false };
    return shared;
  } catch {
    shared = { failed: true };
    return shared;
  }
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

// Per-chef exponentially damped 3D rig state (lazy-initialized for zero cross-file coupling)
function getRigState(c, ang, speed, isHolding, isChopping, isDashing) {
  const now = Number.isFinite(game.totalTime) ? game.totalTime : 0;
  const rawSpeedFactor = isDashing ? 1 : clamp(speed / 195, 0, 1);

  let st = c._rig3d;
  if (!st) {
    st = {
      lastTime: now,
      speedFactor: rawSpeedFactor,
      headLagAngle: ang,
      tailPhase: now * 2.8 + c.idx * 1.15,
      holdW: isHolding ? 1 : 0,
      chopW: isChopping ? 1 : 0,
      dashW: isDashing ? 1 : 0,
      chopPhase: isChopping ? 1.15 : 0,
      wasHolding: isHolding,
      happyTimer: 0,
      // Independent natural blink timer (2.2–4.5s interval, ~130ms duration)
      blinkCountdown: 2.2 + Math.random() * 2.3,
      blinkLeft: 0,
      // Independent idle ear twitch timer
      earCountdown: 1.8 + Math.random() * 2.8,
      earSide: 1,
      earTwitchLeft: 0
    };
    c._rig3d = st;
    return { st, dt: 0 };
  }

  const dt = now < st.lastTime ? 0 : clamp(now - st.lastTime, 0, 0.05);
  st.lastTime = now;

  // Trigger brief happy gleam when releasing/serving a held item
  if (st.wasHolding && !isHolding && !isDashing && !isChopping) {
    st.happyTimer = 0.55;
  }
  st.wasHolding = isHolding;
  if (st.happyTimer > 0) st.happyTimer = Math.max(0, st.happyTimer - dt);

  // Smooth damped speed factor
  const spdRate = rawSpeedFactor > st.speedFactor ? 11.5 : 9.0;
  st.speedFactor = damp(st.speedFactor, rawSpeedFactor, spdRate, dt);

  // Head-turn lead angle when steering
  st.headLagAngle = dampAngle(st.headLagAngle, ang, 8.5, dt);

  // Continuous tail phase scaling smoothly from idle to walk/dash
  st.tailPhase += dt * (2.8 + st.speedFactor * 5.2 + st.dashW * 4.5);

  // Smooth state blend weights
  st.holdW = damp(st.holdW, isHolding ? 1 : 0, isHolding ? 14 : 11, dt);
  st.chopW = damp(st.chopW, isChopping ? 1 : 0, isChopping ? 16 : 12, dt);
  st.dashW = damp(st.dashW, isDashing ? 1 : 0, isDashing ? 18 : 11, dt);
  if (st.chopW > 0.01) st.chopPhase += dt * 15.5;

  // Natural blinking (independent per cat: 2.2–4.5s, ~130ms blink)
  if (dt > 0) {
    if (st.blinkLeft > 0) {
      st.blinkLeft = Math.max(0, st.blinkLeft - dt);
    } else {
      st.blinkCountdown -= dt;
      if (st.blinkCountdown <= 0) {
        st.blinkLeft = 0.13;
        st.blinkCountdown = 2.2 + Math.random() * 2.3;
      }
    }

    // Idle ear flicks when standing still
    if (st.earTwitchLeft > 0) {
      st.earTwitchLeft = Math.max(0, st.earTwitchLeft - dt);
    } else if (st.speedFactor < 0.15 && !isDashing && !isChopping) {
      st.earCountdown -= dt;
      if (st.earCountdown <= 0) {
        st.earSide = Math.random() < 0.5 ? 1 : -1;
        st.earTwitchLeft = 0.22;
        st.earCountdown = 2.4 + Math.random() * 3.4;
      }
    }
  }

  return { st, dt };
}

function updateAndRenderRig3D(ctx, c, rig, st, ang, isDashing, isChopping, isHolding) {
  const s = shared;

  // Exact Canvas coordinate mapping (+X Right, +Y Down / +Z Front):
  //   0° (0) -> +π/2 (+X Right) | 90° (π/2) -> 0 (+Z Front) | 180° (π) -> -π/2 (-X Left) | 270° (3π/2) -> -π (-Z Back)
  rig.root.rotation.y = Math.PI / 2 - ang;

  const spd = st.speedFactor;
  const dashW = st.dashW;
  const holdW = st.holdW;
  const chopW = st.chopW;

  // Grounded torso: ZERO vertical bounce, ZERO waddle! Subtle forward lean into movement.
  rig.bodyGroup.position.set(0, 0, 0);
  rig.bodyGroup.rotation.x = 0.055 * spd + 0.25 * dashW;
  rig.bodyGroup.rotation.z = 0;

  // Gentle head-turn lead when steering + lift face forward during dash
  const steerDelta = normalizeAngleDiff(st.headLagAngle, ang);
  rig.headGroup.rotation.y = clamp(steerDelta * 0.65, -0.24, 0.24);
  rig.headGroup.rotation.x = -0.18 * dashW;

  // Chef hat slight tilt-back during dash
  rig.chefHat.rotation.x = -0.26 * dashW;

  // Idle single-ear flick
  let leftTwitch = 0;
  let rightTwitch = 0;
  if (st.earTwitchLeft > 0) {
    const t = st.earTwitchLeft / 0.22;
    const flick = Math.sin(t * Math.PI * 2) * 0.28;
    if (st.earSide > 0) leftTwitch = flick;
    else rightTwitch = -flick;
  }
  rig.leftEarPivot.rotation.z = -0.34 + leftTwitch;
  rig.rightEarPivot.rotation.z = 0.34 + rightTwitch;

  // Alternating 3D foot strides (negative rotation.x swings hanging limb forward toward +Z)
  const stride = Math.cos(c.walkPhase) * spd;
  const dashKick = Math.sin((game.totalTime || 0) * 28) * dashW;
  rig.leftFootPivot.rotation.x = lerp(-stride * 0.58, 0.55 + dashKick * 0.45, dashW);
  rig.rightFootPivot.rotation.x = lerp(stride * 0.58, 0.55 - dashKick * 0.45, dashW);

  // Counter-swinging arms (opposing same-side foot) smoothly blended with Hold, Chop, Dash
  let lArmX = stride * 0.56;
  let rArmX = -stride * 0.56;
  let lArmZ = 0.14;
  let rArmZ = -0.14;

  // Hold: reach both arms forward (+Z) to cradle held item
  if (holdW > 0.01) {
    const sway = Math.sin(c.walkPhase) * 0.08 * spd;
    lArmX = lerp(lArmX, -1.02 + sway, holdW);
    rArmX = lerp(rArmX, -1.02 - sway, holdW);
    lArmZ = lerp(lArmZ, -0.26, holdW);
    rArmZ = lerp(rArmZ, 0.26, holdW);
  }

  // Chop: focused rhythmic alternating downward strikes
  if (chopW > 0.01) {
    const strikeL = chopCurve(st.chopPhase);
    const strikeR = chopCurve(st.chopPhase + Math.PI);
    lArmX = lerp(lArmX, -0.96 + strikeL * 0.42, chopW);
    rArmX = lerp(rArmX, -0.96 + strikeR * 0.42, chopW);
    lArmZ = lerp(lArmZ, -0.18, chopW);
    rArmZ = lerp(rArmZ, 0.18, chopW);
  }

  // Dash: tucked forward arms reaching into the sprint
  if (dashW > 0.01) {
    lArmX = lerp(lArmX, -1.16, dashW);
    rArmX = lerp(rArmX, -1.05, dashW);
    lArmZ = lerp(lArmZ, -0.16, dashW);
    rArmZ = lerp(rArmZ, 0.16, dashW);
  }

  rig.leftArmPivot.rotation.set(lArmX, 0, lArmZ);
  rig.rightArmPivot.rotation.set(rArmX, 0, rArmZ);

  // Articulated 4-segment tail: sinusoidal S-wave with phase lag from base to tip
  const tailAmp = lerp(lerp(0.20, 0.34, spd), 0.11, dashW);
  const basePitch = [-0.46, 0.22, 0.24, -0.12];
  const dashPitch = [-1.18, -0.14, -0.06, -0.04];
  for (let i = 0; i < 4; i++) {
    const seg = rig.tailSegments[i];
    const wave = Math.sin(st.tailPhase - i * 0.58) * tailAmp * (0.75 + i * 0.16);
    seg.rotation.x = lerp(basePitch[i], dashPitch[i], dashW);
    seg.rotation.z = wave;
  }

  // Dynamic facial texture update ONLY when expression or blink state changes
  const expr = isDashing ? 'dash'
    : isChopping ? 'chop'
    : (isHolding || st.happyTimer > 0) ? 'happy'
    : 'normal';
  const isBlink = st.blinkLeft > 0 && expr !== 'dash' && c.blinkTimer < 90;
  if (rig.lastExpr !== expr || rig.lastBlink !== isBlink) {
    rig.lastExpr = expr;
    rig.lastBlink = isBlink;
    drawFaceCanvas(rig.faceCtx, c.idx === 0, expr, isBlink);
    rig.faceTex.needsUpdate = true;
  }

  // Show only this cat, render offscreen 192×192 WebGL, and stamp onto 2D canvas
  for (const r of s.rigs) r.root.visible = (r === rig);
  s.renderer.render(s.scene, s.camera);
  rig.root.visible = false;

  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    s.renderer.domElement,
    0, 0, OFFSCREEN_SIZE, OFFSCREEN_SIZE,
    -STAMP_SIZE / 2, -STAMP_ANCHOR_Y, STAMP_SIZE, STAMP_SIZE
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
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const itemBehind = sa < -0.15;

  const speed = Math.hypot(c.vx, c.vy);
  const isDashing = c.dashTimer > 0;
  const isChopping = c.workTimer > 0 && !isDashing && !c.held;
  const isHolding = Boolean(c.held) && !isDashing;

  const { st } = getRigState(c, ang, speed, isHolding, isChopping, isDashing);

  // Held item position grounded at paw height with subtle horizontal carry-sway
  const carrySwayX = Math.sin(c.walkPhase) * 1.1 * st.speedFactor * st.holdW;
  const holdWorldX = c.x + ca * 14.0 + carrySwayX;
  const holdWorldY = c.y + 3.2 + sa * 6.5;
  if (c.held && itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }

  ctx.save();
  // Translate to ground shadow pivot (0, 0) matching kitchen floor height
  ctx.translate(c.x, c.y + 17);

  // Soft ground shadow firmly anchored at (0, 0)
  const shadowScaleX = 1 + st.dashW * 0.1;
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

  const s = getSharedRenderer();
  if (s && !s.failed && s.rigs[c.idx]) {
    updateAndRenderRig3D(ctx, c, s.rigs[c.idx], st, ang, isDashing, isChopping, isHolding);
  } else {
    drawFallbackCat(ctx, isCalico, fallbackFill, '#fff9f0');
  }

  ctx.restore();

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
