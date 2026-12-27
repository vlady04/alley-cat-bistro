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

// Natural curving tail attached seamlessly to the lower back/rump opposite facingAngle
function drawChefTail(ctx, isCalico, outline, ca, sa, wag) {
  const dirX = -ca;
  const dirY = -sa;
  const perpX = -dirY;
  const perpY = dirX;
  const baseX = dirX * 7.8;
  const baseY = -6.5 + dirY * 2.2;
  const c1x = dirX * 19 + perpX * wag * 0.35;
  const c1y = -8.5 + dirY * 4.5 + perpY * wag * 0.25;
  const c2x = dirX * 22 + perpX * wag * 0.65;
  const c2y = -21.5 + dirY * 3.0;
  const tipX = dirX * 14.5 + perpX * wag;
  const tipY = -27.5 + dirY * 2.0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 7.4;
  ctx.stroke();
  ctx.strokeStyle = '#1A191D';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  if (isCalico) {
    // Rich mottled ginger-orange bands/flecks along Ofelia's dark curving tail
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath();
    ctx.arc(baseX * 0.48 + c1x * 0.52, baseY * 0.48 + c1y * 0.52, 2.0, 0, Math.PI * 2);
    ctx.arc(c1x * 0.35 + c2x * 0.65, c1y * 0.35 + c2y * 0.65, 1.85, 0, Math.PI * 2);
    ctx.arc(c2x * 0.45 + tipX * 0.55, c2y * 0.45 + tipY * 0.55, 1.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle dark charcoal sheen on Stella's sleek black tail
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDaisyCharm(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Crisp white daisy petals
  ctx.fillStyle = '#F4F6F8';
  ctx.strokeStyle = '#2b1d19';
  ctx.lineWidth = 0.75;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 1.85, Math.sin(a) * 1.85, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Yellow center (#F4C430)
  ctx.fillStyle = '#F4C430';
  ctx.beginPath();
  ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCollarBow(ctx, cx, cy, outline, scaleX = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, 1);
  ctx.fillStyle = '#F7B8C8';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.15;
  ctx.lineJoin = 'round';
  // Cute pink fabric ribbon loops
  ctx.beginPath();
  ctx.ellipse(-3.5, -0.3, 3.2, 2.1, -0.3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(3.5, -0.3, 3.2, 2.1, 0.3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Ribbon tails draping gently down the back mantle
  ctx.beginPath();
  ctx.moveTo(-1.0, 0.7); ctx.lineTo(-2.8, 4.4); ctx.lineTo(-0.4, 3.4); ctx.closePath();
  ctx.moveTo(1.0, 0.7); ctx.lineTo(2.8, 4.4); ctx.lineTo(0.4, 3.4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Center fabric knot
  ctx.fillStyle = '#f29eb4';
  ctx.beginPath();
  ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// =========================================================================
// UNIFIED 2.5D CHIBI STANDING CAT MODELS (OFELIA & STELLA)
// Rig anchored at ground shadow pivot (0, 0):
//   Feet: (-5, 1) & (5, 1)
//   Body: pear/egg at (0, -12), width ~22, height ~20 (overlaps neck)
//   Head: wide rounded at (0, -25), radius ~16.5 (overlaps body neck seamlessly)
//   Paws: (-6, -4) & (6, -4) resting on apron/body
//   Chef Hat: puffy 3-lobed toque directly on head at (0, -40), ~18w x 14h
// =========================================================================
export function drawChef(c) {
  const ctx = dom.ctx;
  const isCalico = c.idx === 0;
  const isMine = c.idx === game.activeChefIdx;
  const outline = '#2b1d19';
  const furBase = isCalico ? '#FDFBF7' : '#1A191D';
  const apronCol = isCalico ? '#d97742' : '#0d9488';
  const apronPocketCol = isCalico ? '#c46331' : '#0f766e';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';
  const collarCol = isCalico ? '#F7B8C8' : '#F4F6F8';

  const ang = Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX);
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const sideAmt = Math.abs(ca);

  // Full 100% solid face opacity across all front & side views (0° through 180°);
  // smoothly fades out only as the head turns completely to the back (225°–315°).
  const faceAlpha = sa >= -0.18
    ? 1.0
    : Math.max(0, Math.min(1, (sa + 0.55) / 0.37));
  const backAlpha = Math.max(0, Math.min(1, (-sa - 0.14) / 0.44));
  // Pink bow shows on back views (225°–315°) and peeks gently from side profiles (0°/180°)
  const bowAlpha = sa < 0.18
    ? Math.max(0, Math.min(1, (0.18 - sa) / 0.35))
    : 0;
  const itemBehind = sa < -0.15;
  const tailInFront = sa < -0.18;

  const speed = Math.hypot(c.vx, c.vy);
  const isMoving = speed > 12 || c.dashTimer > 0;
  const walkSin = isMoving ? Math.sin(c.walkPhase) : 0;
  const breath = isMoving ? 0 : Math.sin(game.totalTime * 2.8 + c.idx) * 0.016;
  const bobY = (isMoving ? Math.abs(walkSin) * -2.8 : Math.sin(game.totalTime * 3 + c.idx) * 0.7) + (c.hopY || 0);
  const headBob = isMoving ? Math.sin(c.walkPhase * 2) * 0.9 : 0;
  const hatBob = isMoving ? Math.sin(c.walkPhase * 2 - 0.5) * 1.1 : 0;
  const animScaleX = c.scaleX * (1 + breath);
  const animScaleY = c.scaleY * (1 - breath);
  const shadowShrink = Math.max(0.75, 1 + (c.hopY || 0) * 0.025);
  const tailWag = Math.sin(game.totalTime * (isMoving ? 10 : 5) + c.idx * 2) * 4.2;

  // Held item position aligned naturally with ground-pivoted body center (c.y + 17 - 12)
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

  ctx.translate(0, bobY);
  if (c.tilt) ctx.rotate(c.tilt);
  ctx.scale(animScaleX, animScaleY);

  // Tail behind body when facing front/side
  if (!tailInFront) {
    drawChefTail(ctx, isCalico, outline, ca, sa, tailWag);
  }

  // Tiny stubby feet right on the ground shadow at (-5, 1) and (5, 1)
  const strideX = -sa * 5.0;
  const strideY = ca * 1.1;
  const footLX = Math.abs(sa) > 0.35 ? -strideX : (walkSin * 3.4 - 1.5);
  const footRX = Math.abs(sa) > 0.35 ? strideX : (-walkSin * 3.4 + 1.5);
  const leftFootY = 1 - strideY * 0.3 + (isMoving ? Math.max(0, walkSin) * -3.5 : 0);
  const rightFootY = 1 + strideY * 0.3 + (isMoving ? Math.max(0, -walkSin) * -3.5 : 0);
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.ellipse(footLX, leftFootY, 4.3, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(footRX, rightFootY, 4.3, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Compact pear/egg body drawn first centered at (0, -12), width ~22, height ~20
  const drawBodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-9.0, -20.5);
    ctx.bezierCurveTo(-11.8, -14.5, -13.0, -2.0, 0, -1.6);
    ctx.bezierCurveTo(13.0, -2.0, 11.8, -14.5, 9.0, -20.5);
    ctx.quadraticCurveTo(0, -23.0, -9.0, -20.5);
    ctx.closePath();
  };

  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  drawBodyPath();
  ctx.fill();
  ctx.stroke();

  // Body coat markings, apron & front pouch (clipped inside the pear/egg body)
  ctx.save();
  drawBodyPath();
  ctx.clip();

  if (isCalico) {
    // Front & side view: bright white chest/bib & belly with black & ginger flank/shoulder patches
    const pShift = -ca * 4.5;
    ctx.fillStyle = '#1A191D';
    ctx.beginPath(); ctx.ellipse(-9.2 + pShift * 0.45, -12.0, 5.2, 6.2, -0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath(); ctx.ellipse(9.2 + pShift * 0.42, -9.5, 5.0, 5.6, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1A191D';
    ctx.beginPath(); ctx.ellipse(9.8 + pShift * 0.38, -15.0, 4.2, 3.8, 0.14, 0, Math.PI * 2); ctx.fill();

    // Back view (225°, 270°, 315°): jet-black back mantle heavily mottled with warm ginger-orange flecks
    if (backAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      ctx.fillStyle = '#1A191D';
      ctx.fillRect(-15, -24, 30, 26);
      ctx.fillStyle = '#D97A2E';
      ctx.beginPath(); ctx.ellipse(-4.6 - ca * 2.0, -14.2, 3.6, 2.7, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.2 - ca * 2.0, -11.0, 3.2, 2.4, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-6.2 - ca * 1.8, -6.2, 4.4, 3.2, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4.4 - ca * 2.0, -5.0, 3.9, 2.8, 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0.4 - ca * 1.6, -9.5, 2.4, 1.9, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-1.4 - ca * 1.8, -17.2, 2.2, 1.6, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else {
    // Sleek dark charcoal sheen on Stella's jet-black body
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath(); ctx.ellipse(-ca * 3.8, -11.5, 5.8, 7.2, -0.12, 0, Math.PI * 2); ctx.fill();
  }

  // Apron waist tie wraps smoothly around the body at all 360° angles
  ctx.strokeStyle = apronCol;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-13, -9.6);
  ctx.quadraticCurveTo(0, -8.2, 13, -9.6);
  ctx.stroke();

  // Front apron with cute small front pocket/pouch
  if (faceAlpha > 0.02) {
    const bibX = ca * 4.4;
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = apronCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.roundRect(bibX - 7.4, -12.6, 14.8, 10.6, [3, 3, 6, 6]);
    ctx.fill();
    ctx.stroke();

    // Clean top apron trim
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(bibX - 6.8, -10.8);
    ctx.lineTo(bibX + 6.8, -10.8);
    ctx.stroke();

    // Cute small front pocket/pouch centered on the apron
    ctx.fillStyle = apronPocketCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(bibX - 3.6, -7.8, 7.2, 4.1, [1.2, 1.2, 2.5, 2.5]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Small back apron waist bow tie when turning to back views
  if (backAlpha > 0.02) {
    const tieX = -ca * 3.8;
    ctx.save();
    ctx.globalAlpha = backAlpha;
    ctx.fillStyle = apronCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(tieX - 2.8, -9.0, 2.7, 1.7, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(tieX + 2.8, -9.0, 2.7, 1.7, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(tieX, -9.0, 1.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore(); // end body clip

  // Re-stroke body outline cleanly over internal markings
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  drawBodyPath();
  ctx.stroke();

  // Tiny rounded paws resting cute on the apron/body at (-6, -4) and (6, -4)
  const workOff = c.workTimer > 0 ? Math.sin(game.totalTime * 28) * 3.0 : 0;
  const drawPaws = () => {
    ctx.fillStyle = furBase;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    if (c.held) {
      const px = ca * 9.5;
      const py = -10.5 + sa * 2.8;
      const perpX = -sa * 5.8;
      const perpY = ca * 1.9;
      ctx.beginPath(); ctx.ellipse(px - perpX, py - perpY, 3.6, 2.8, ang * 0.2 - 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(px + perpX, py + perpY, 3.6, 2.8, ang * 0.2 + 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      const pawSpread = 6.0 - sideAmt * 1.6;
      const pawLX = -pawSpread + ca * 2.8;
      const pawRX = pawSpread + ca * 2.8;
      const pawLY = -4.0 + workOff + walkSin * ca * 1.0;
      const pawRY = -4.0 - workOff - walkSin * ca * 1.0;
      ctx.beginPath(); ctx.ellipse(pawLX, pawLY, 3.2, 2.8, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(pawRX, pawRY, 3.2, 2.8, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  };
  if (!tailInFront && !(c.held && itemBehind)) drawPaws();

  // Tail drawn over back mantle when facing upward (225°–315°)
  if (tailInFront) {
    drawChefTail(ctx, isCalico, outline, ca, sa, tailWag);
  }

  // Soft collar wrapping seamlessly around the neck line (between body & head)
  const drawNeckCollar = () => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9.6, -13.4);
    ctx.quadraticCurveTo(0, -10.4, 9.6, -13.4);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.strokeStyle = collarCol;
    ctx.lineWidth = 2.7;
    ctx.stroke();
    ctx.restore();
  };

  // Adorable wide rounded head centered at (0, -25), radius ~16.5 (overlapping neck seamlessly)
  ctx.save();
  ctx.translate(0, -25.0 + headBob);
  const twitch = Math.sin(game.totalTime * 3.1 + c.idx * 4) > 0.96 ? 0.14 : 0;
  const earSpread = 10.6 - sideAmt * 2.2;
  const earShift = -ca * 1.1;

  // Left ear (jet-black outer; warm ginger-orange inner tip for Ofelia, dark charcoal for Stella)
  ctx.save();
  ctx.translate(-earSpread + earShift, -9.2);
  ctx.rotate(-0.2 - twitch);
  ctx.fillStyle = '#1A191D';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.8, 3.2); ctx.lineTo(-1.0, -9.8); ctx.lineTo(5.8, 1.8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (isCalico) {
    // Warm ginger-orange inner tip accent
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath(); ctx.moveTo(-3.2, -0.5); ctx.lineTo(-1.0, -7.2); ctx.lineTo(2.4, -0.8); ctx.closePath();
    ctx.fill();
  }
  if (faceAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = isCalico ? '#F4A7B9' : '#2D2B33';
    ctx.beginPath(); ctx.moveTo(-2.5, 1.8); ctx.lineTo(-1.0, -4.4); ctx.lineTo(2.2, 1.2); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Right ear (jet-black outer; warm ginger-orange inner tip for Ofelia, dark charcoal for Stella)
  ctx.save();
  ctx.translate(earSpread + earShift, -9.2);
  ctx.rotate(0.2 + twitch * 0.5);
  ctx.fillStyle = '#1A191D';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.8, 1.8); ctx.lineTo(1.0, -9.8); ctx.lineTo(5.8, 3.2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (isCalico) {
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath(); ctx.moveTo(-2.4, -0.8); ctx.lineTo(1.0, -7.2); ctx.lineTo(3.2, -0.5); ctx.closePath();
    ctx.fill();
  }
  if (faceAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = isCalico ? '#F4A7B9' : '#2D2B33';
    ctx.beginPath(); ctx.moveTo(-2.2, 1.2); ctx.lineTo(1.0, -4.4); ctx.lineTo(2.5, 1.8); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Head base (wide rounded chibi head, rx = 16.5, ry = 13.0)
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 0, 16.5, 13.0, 0, 0, Math.PI * 2); ctx.fill();
  if (isCalico && backAlpha > 0.02) {
    // Prevent any 1px white rim sliver peeking along back-of-head jaw edges (225°, 270°, 315°)
    ctx.save();
    ctx.globalAlpha = backAlpha;
    ctx.fillStyle = '#1A191D';
    ctx.beginPath(); ctx.ellipse(0, 0, 16.5, 13.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(0, 0, 16.5, 13.0, 0, 0, Math.PI * 2); ctx.stroke();

  // Dynamic 360° face coordinates with smooth 3/4 far-eye foreshortening (down to 0.75x at 0°/180°)
  const fx = ca * 6.4;
  const fy = sa * 1.6;
  const nearEyeDist = 6.2 - sideAmt * 0.6;
  const farEyeDist = 6.2 - sideAmt * 1.55;
  const farScaleX = 1 - sideAmt * 0.25;
  const nearBlushDist = 9.2 - sideAmt * 1.2;
  const farBlushDist = 9.2 - sideAmt * 3.8;

  const leftIsFar = ca < 0;
  const rightIsFar = ca >= 0;
  const leftEyeX = fx - (leftIsFar ? farEyeDist : nearEyeDist);
  const rightEyeX = fx + (rightIsFar ? farEyeDist : nearEyeDist);
  const leftEyeScale = leftIsFar ? farScaleX : 1;
  const rightEyeScale = rightIsFar ? farScaleX : 1;
  const leftBlushX = fx - (leftIsFar ? farBlushDist : nearBlushDist);
  const rightBlushX = fx + (rightIsFar ? farBlushDist : nearBlushDist);

  // Clipped head markings & face details
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 15.4, 11.9, 0, 0, Math.PI * 2); ctx.clip();
  const markShift = -ca * 5.6;

  if (isCalico) {
    // Symmetric jet-black mask patches framing both eye & ear zones, leaving a big
    // bright snow-white (#FDFBF7) inverted-V blaze down the forehead to muzzle & cheeks
    ctx.fillStyle = '#1A191D';
    // Left eye/ear mask patch
    ctx.beginPath();
    ctx.moveTo(fx - 1.0, -14.5);
    ctx.lineTo(-19, -14.5);
    ctx.lineTo(-19, 4.8 + fy);
    ctx.quadraticCurveTo(leftEyeX - 3.2 * leftEyeScale, 5.6 + fy, leftEyeX + 0.7 * leftEyeScale, 4.6 + fy);
    ctx.quadraticCurveTo(fx - 2.6, 1.2 + fy, fx - 1.0, -7.2 + fy * 0.35);
    ctx.closePath();
    ctx.fill();
    // Right eye/ear mask patch
    ctx.beginPath();
    ctx.moveTo(fx + 1.0, -14.5);
    ctx.lineTo(19, -14.5);
    ctx.lineTo(19, 4.8 + fy);
    ctx.quadraticCurveTo(rightEyeX + 3.2 * rightEyeScale, 5.6 + fy, rightEyeX - 0.7 * rightEyeScale, 4.6 + fy);
    ctx.quadraticCurveTo(fx + 2.6, 1.2 + fy, fx + 1.0, -7.2 + fy * 0.35);
    ctx.closePath();
    ctx.fill();

    // Small orange forehead patch (#D97A2E) between the ears
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath();
    ctx.ellipse(fx * 0.55, -9.4 + fy * 0.2, 4.9, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back-of-head view (225°, 270°, 315°): jet-black mantle with warm ginger flecks
    if (backAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      ctx.fillStyle = '#1A191D';
      ctx.fillRect(-18, -14, 36, 28);
      ctx.fillStyle = '#D97A2E';
      ctx.beginPath(); ctx.ellipse(-5.8 + markShift * 0.25, 3.5, 4.4, 3.1, -0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6.0 + markShift * 0.25, -2.5, 3.2, 2.3, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-0.6 + markShift * 0.2, -8.2, 4.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else {
    // Rich sleek jet-black fur with subtle dark charcoal sheen (#2D2B33)
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath(); ctx.ellipse(markShift * 0.35, -8.8, 12.2, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 14.2, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }

  // Expressive face (100% solid through 0°–180°, fades out cleanly from 225° to 315°)
  if (faceAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;

    // Soft cheek blush circles
    ctx.fillStyle = isCalico ? 'rgba(244, 167, 185, 0.56)' : 'rgba(244, 151, 169, 0.2)';
    ctx.beginPath();
    ctx.ellipse(leftBlushX, 3.8 + fy, 3.0 * leftEyeScale, 1.75, 0, 0, Math.PI * 2);
    ctx.ellipse(rightBlushX, 3.8 + fy, 3.0 * rightEyeScale, 1.75, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.blinking) {
      ctx.strokeStyle = isCalico ? '#8BAA6F' : '#A2D157';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 2.0 * leftEyeScale, 0.2 + fy);
      ctx.lineTo(leftEyeX + 2.0 * leftEyeScale, 0.2 + fy);
      ctx.moveTo(rightEyeX - 2.0 * rightEyeScale, 0.2 + fy);
      ctx.lineTo(rightEyeX + 2.0 * rightEyeScale, 0.2 + fy);
      ctx.stroke();
    } else {
      const eyes = [
        { ex: leftEyeX, sx: leftEyeScale },
        { ex: rightEyeX, sx: rightEyeScale }
      ];
      for (const eye of eyes) {
        ctx.save();
        ctx.translate(eye.ex, 0 + fy);
        ctx.scale(eye.sx, 1);
        if (isCalico) {
          // Pale olive-green eyes (#8BAA6F / #A3BE88) with dark pupil & bright white catchlight
          ctx.fillStyle = '#8BAA6F';
          ctx.beginPath(); ctx.ellipse(0, 0, 3.0, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#A3BE88';
          ctx.beginPath(); ctx.ellipse(0, 0.9, 2.1, 1.9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.beginPath(); ctx.ellipse(ca * 0.42, 0.2, 1.3, 2.05, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          // Big, luminous, vibrant lime-green eyes (#A2D157 / #BCE67E)
          ctx.fillStyle = '#A2D157';
          ctx.beginPath(); ctx.ellipse(0, 0, 3.3, 3.9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#BCE67E';
          ctx.beginPath(); ctx.ellipse(0, 1.0, 2.35, 2.15, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.beginPath(); ctx.ellipse(ca * 0.45, 0.2, 1.38, 2.18, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Bright round white catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-0.9, -1.3, 1.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Nose (soft pink #F4A7B9 for Ofelia, tiny dark nose #2E2C33 for Stella) & ':3' cat smile
    ctx.fillStyle = isCalico ? '#F4A7B9' : '#2E2C33';
    ctx.beginPath();
    if (isCalico) {
      ctx.moveTo(-1.85 + fx, 2.4 + fy); ctx.lineTo(1.85 + fx, 2.4 + fy); ctx.lineTo(0 + fx, 4.2 + fy);
    } else {
      ctx.moveTo(-1.55 + fx, 2.5 + fy); ctx.lineTo(1.55 + fx, 2.5 + fy); ctx.lineTo(0 + fx, 3.9 + fy);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isCalico ? outline : '#cbd5e1';
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.4 + fx, 5.2 + fy);
    ctx.quadraticCurveTo(-1.7 + fx, 7.1 + fy, 0 + fx, 5.1 + fy);
    ctx.quadraticCurveTo(1.7 + fx, 7.1 + fy, 3.4 + fx, 5.2 + fy);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore(); // end head clip

  // 2 fine whiskers per cheek (dark ink for Ofelia, crisp black for Stella)
  if (faceAlpha > 0.15) {
    const wxShift = ca * 2.2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, faceAlpha);
    ctx.strokeStyle = isCalico ? 'rgba(43, 29, 25, 0.58)' : '#0f0e12';
    ctx.lineWidth = isCalico ? 1.05 : 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.5 + wxShift, 1.5); ctx.lineTo(-19.0 + wxShift, 0.4);
    ctx.moveTo(-12.5 + wxShift, 4.1); ctx.lineTo(-18.6 + wxShift, 5.0);
    ctx.moveTo(12.5 + wxShift, 1.5); ctx.lineTo(19.0 + wxShift, 0.4);
    ctx.moveTo(12.5 + wxShift, 4.1); ctx.lineTo(18.6 + wxShift, 5.0);
    ctx.stroke();
    ctx.restore();
  }

  // Puffy 3-lobed white chef hat set directly on top of the head at (0, -40) relative to ground
  // (head is at y = -25, so local y = -11.4 seats the band snugly on the crown; ~18w x 14h)
  ctx.save();
  ctx.translate(-ca * 1.2, -11.4 + hatBob - sa * 0.5);

  // Two-pass outline-then-fill guarantees pure white puffy lobes with zero dark self-intersection
  const traceHatLobes = () => {
    ctx.beginPath();
    ctx.arc(-5.0, -5.8, 4.9, 0, Math.PI * 2);
    ctx.moveTo(6.0, -8.3);
    ctx.arc(0, -8.3, 6.0, 0, Math.PI * 2);
    ctx.moveTo(9.9, -5.8);
    ctx.arc(5.0, -5.8, 4.9, 0, Math.PI * 2);
    ctx.rect(-7.9, -6.0, 15.8, 6.8);
  };
  ctx.fillStyle = outline;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4.0;
  ctx.lineJoin = 'round';
  traceHatLobes();
  ctx.stroke();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  traceHatLobes();
  ctx.fill();

  // Puffy 3-lobed fold creases
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.9 + ca * 0.7, -8.0); ctx.lineTo(-2.2 + ca * 0.7, -2.0);
  ctx.moveTo(2.9 + ca * 0.7, -8.0); ctx.lineTo(2.2 + ca * 0.7, -2.0);
  ctx.stroke();

  // Hat band hugging the crown seamlessly
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.roundRect(-8.8, -1.9, 17.6, 4.4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end head

  // Collar sitting cleanly around the neck seam above the apron (100% solid opacity)
  drawNeckCollar();

  if (isCalico) {
    // Soft pink fabric ribbon bow on the back of Ofelia's neck (225°, 270°, 315° and peeking from profile)
    if (bowAlpha > 0.04) {
      ctx.save();
      ctx.globalAlpha = bowAlpha;
      const bowX = sa < -0.1 ? -ca * 3.8 : -ca * 8.2;
      const bowScaleX = sa < -0.1 ? 1.0 : 0.74;
      drawCollarBow(ctx, bowX, -11.4, outline, bowScaleX);
      ctx.restore();
    }
  } else {
    // Dangling white daisy charm (yellow center #F4C430) hanging over Stella's teal apron
    if (faceAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = faceAlpha;
      drawDaisyCharm(ctx, ca * 4.5, -10.3, 1.0);
      ctx.restore();
    }
  }

  ctx.restore(); // end chef

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
