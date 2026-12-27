import { dom, game } from './state.js';
import { drawItemIcon } from './kitchen.js';

// =========================================================================
// MINI SVG CHIBI CAT FACES (TITLE SCREEN & SWAP BUTTON)
// =========================================================================
export function getMiniChibiSVG(isCalico) {
  if (isCalico) {
    return '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' +
      '<path d="M9 17 L7 7 L16 12 Z" fill="#e87d35" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M31 17 L33 7 L24 12 Z" fill="#3a2e2b" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M10 15 L9.5 10 L14 12.5 Z" fill="#f497a9"/>' +
      '<path d="M30 15 L30.5 10 L26 12.5 Z" fill="#f497a9"/>' +
      '<ellipse cx="20" cy="23" rx="13" ry="11" fill="#fff8ee" stroke="#231715" stroke-width="2"/>' +
      '<path d="M9 19 C10 13 17 12 19 15 C16 19 13 21 9 20 Z" fill="#e87d35"/>' +
      '<path d="M31 20 C31 15 26 13 23 15 C25 18 28 21 31 20 Z" fill="#3a2e2b"/>' +
      '<path d="M14 11 C13 6 17 4 20 6 C23 4 27 6 26 11 Z" fill="#ffffff" stroke="#231715" stroke-width="1.8"/>' +
      '<ellipse cx="15" cy="23" rx="2.1" ry="2.5" fill="#1b2e26"/><circle cx="14.3" cy="22" r="0.9" fill="#fff"/>' +
      '<ellipse cx="25" cy="23" rx="2.1" ry="2.5" fill="#1b2e26"/><circle cx="24.3" cy="22" r="0.9" fill="#fff"/>' +
      '<polygon points="18.6,25.5 21.4,25.5 20,27.3" fill="#f497a9"/>' +
      '<path d="M17.2 28.2 Q18.6 29.8 20 28.2 Q21.4 29.8 22.8 28.2" fill="none" stroke="#231715" stroke-width="1.4" stroke-linecap="round"/>' +
      '</svg>';
  }
  return '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' +
    '<path d="M9 17 L7 7 L16 12 Z" fill="#24242c" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M31 17 L33 7 L24 12 Z" fill="#24242c" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M10 15 L9.5 10 L14 12.5 Z" fill="#f497a9"/>' +
    '<path d="M30 15 L30.5 10 L26 12.5 Z" fill="#f497a9"/>' +
    '<ellipse cx="20" cy="23" rx="13" ry="11" fill="#24242c" stroke="#231715" stroke-width="2"/>' +
    '<path d="M12 16 Q20 12 28 16" fill="none" stroke="#3a3d4d" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M14 11 C13 6 17 4 20 6 C23 4 27 6 26 11 Z" fill="#ffffff" stroke="#231715" stroke-width="1.8"/>' +
    '<ellipse cx="15" cy="23" rx="2.3" ry="2.6" fill="#fbbf24"/><ellipse cx="15.2" cy="23.2" rx="1.1" ry="1.6" fill="#18181b"/><circle cx="14.3" cy="22" r="0.9" fill="#fff"/>' +
    '<ellipse cx="25" cy="23" rx="2.3" ry="2.6" fill="#fbbf24"/><ellipse cx="25.2" cy="23.2" rx="1.1" ry="1.6" fill="#18181b"/><circle cx="24.3" cy="22" r="0.9" fill="#fff"/>' +
    '<polygon points="18.6,25.5 21.4,25.5 20,27.3" fill="#f497a9"/>' +
    '<path d="M17.2 28.2 Q18.6 29.8 20 28.2 Q21.4 29.8 22.8 28.2" fill="none" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>' +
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

function drawChefTail(ctx, isCalico, outline, ca, sa, wag) {
  // Attach tail smoothly opposite the facing angle (ang + PI)
  const dirX = -ca;
  const dirY = -sa;
  const perpX = -dirY;
  const perpY = dirX;
  const baseX = dirX * 8.5;
  const baseY = 8.5 + dirY * 2.5;
  const c1x = dirX * 19 + perpX * wag * 0.35;
  const c1y = 6.5 + dirY * 5 + perpY * wag * 0.3;
  const c2x = dirX * 22 + perpX * wag * 0.65;
  const c2y = -6.5 + dirY * 3;
  const tipX = dirX * 14.5 + perpX * wag;
  const tipY = -12 + dirY * 2;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 7.2;
  ctx.stroke();
  ctx.strokeStyle = isCalico ? '#e8833a' : '#23222b';
  ctx.lineWidth = 4.0;
  ctx.stroke();
  ctx.fillStyle = isCalico ? '#382e2c' : '#3c3b4c';
  ctx.beginPath();
  ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// =========================================================================
// UPRIGHT CHIBI STANDING CAT MODELS (OFELIA CALICO & STELLA BLACK CAT)
// Smooth 360° rotation preserving upright 2.5D silhouette, colors & outfits
// =========================================================================
export function drawChef(c) {
  const ctx = dom.ctx;
  const isCalico = c.idx === 0;
  const isMine = c.idx === game.activeChefIdx;
  const outline = '#2b1d19';
  const furBase = isCalico ? '#fff8ee' : '#23222b';
  const apronCol = isCalico ? '#d97742' : '#0d9488';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';

  const ang = Number.isFinite(c.facingAngle) ? c.facingAngle : Math.atan2(c.facingY, c.facingX);
  const ca = Math.cos(ang); // +1 right, -1 left
  const sa = Math.sin(ang); // +1 down/front, -1 up/back
  const faceAlpha = sa >= -0.18
    ? 1.0
    : Math.max(0, Math.min(1, (sa + 0.55) / 0.37));
  const backAlpha = Math.max(0, Math.min(1, (-sa - 0.14) / 0.44));
  const itemBehind = sa < -0.15;
  const tailInFront = sa < -0.18;

  const speed = Math.hypot(c.vx, c.vy);
  const isMoving = speed > 12 || c.dashTimer > 0;
  const walkSin = isMoving ? Math.sin(c.walkPhase) : 0;
  const breath = isMoving ? 0 : Math.sin(game.totalTime * 2.8 + c.idx) * 0.018;
  const bobY = (isMoving ? Math.abs(walkSin) * -3.0 : Math.sin(game.totalTime * 3 + c.idx) * 0.8) + (c.hopY || 0);
  const headBob = isMoving ? Math.sin(c.walkPhase * 2) * 1.0 : 0;
  const hatBob = isMoving ? Math.sin(c.walkPhase * 2 - 0.5) * 1.4 : 0;
  const animScaleX = c.scaleX * (1 + breath);
  const animScaleY = c.scaleY * (1 - breath);
  const shadowShrink = Math.max(0.75, 1 + (c.hopY || 0) * 0.025);
  const tailWag = Math.sin(game.totalTime * (isMoving ? 10 : 5) + c.idx * 2) * 4.5;

  // Held item drawn behind the cat when facing up (2.5D depth)
  const holdWorldX = c.x + ca * 19;
  const holdWorldY = c.y + sa * 11 - 2;
  if (c.held && itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 10, 25, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 16 * shadowShrink, 6.5 * shadowShrink, 0, 0, Math.PI * 2);
  ctx.fill();

  // 360° ground shadow ring + directional arc/chevron so exact aim angle is always readable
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
    ctx.ellipse(0, 17, 22, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle highlighted directional arc centered on facingAngle
    if (isMine) {
      ctx.strokeStyle = '#fff9f0';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, 17, 22, 9.5, 0, ang - 0.42, ang + 0.42);
      ctx.stroke();
    }

    // Orbiting directional chevron pointing along exact 360° facingAngle
    ctx.shadowBlur = isMine ? 6 : 0;
    ctx.translate(ca * 25.5, 17 + sa * 11.2);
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

  // Smooth tail behind body when facing down/side
  if (!tailInFront) {
    drawChefTail(ctx, isCalico, outline, ca, sa, tailWag);
  }

  // Two cute alternating bouncing feet at bottom (subtle 360° stride orientation)
  const strideSideX = -sa * 5.8;
  const strideSideY = ca * 1.4;
  const leftFootX = -Math.abs(sa) * 5.8 + (1 - Math.abs(sa)) * (walkSin * 3.8);
  const rightFootX = Math.abs(sa) * 5.8 - (1 - Math.abs(sa)) * (walkSin * 3.8);
  const footLX = Math.abs(sa) > 0.35 ? -strideSideX : leftFootX;
  const footRX = Math.abs(sa) > 0.35 ? strideSideX : rightFootX;
  const leftFootY = 14 - strideSideY * 0.3 + (isMoving ? Math.max(0, walkSin) * -4.0 : 0);
  const rightFootY = 14 + strideSideY * 0.3 + (isMoving ? Math.max(0, -walkSin) * -4.0 : 0);
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(footLX, leftFootY, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(footRX, rightFootY, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Orbiting paws behind torso when holding upward
  const workOff = c.workTimer > 0 ? Math.sin(game.totalTime * 28) * 3.2 : 0;
  const drawPaws = () => {
    ctx.fillStyle = furBase;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    if (c.held) {
      const px = ca * 10.5;
      const py = 2.8 + sa * 3.2;
      const perpX = -sa * 6.5;
      const perpY = ca * 2.2;
      ctx.beginPath(); ctx.ellipse(px - perpX, py - perpY, 3.8, 2.9, ang * 0.2 - 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(px + perpX, py + perpY, 3.8, 2.9, ang * 0.2 + 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      const armSpread = 10.8 - Math.abs(ca) * 3.8;
      const leftArmX = -armSpread + ca * 1.4;
      const rightArmX = armSpread + ca * 1.4;
      const leftArmY = 5.5 + workOff + walkSin * ca * 1.6;
      const rightArmY = 5.5 - workOff - walkSin * ca * 1.6;
      ctx.beginPath(); ctx.ellipse(leftArmX, leftArmY, 3.4, 4.1, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(rightArmX, rightArmY, 3.4, 4.1, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  };
  if (c.held && itemBehind) drawPaws();

  // Upright standing bean/pear-shaped chibi body
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-9.5, 0);
  ctx.quadraticCurveTo(-12.5, 14, 0, 14.5);
  ctx.quadraticCurveTo(12.5, 14, 9.5, 0);
  ctx.quadraticCurveTo(0, -3, -9.5, 0);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Clipped torso markings & rotating apron front/back bow
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-9.2, 0.2);
  ctx.quadraticCurveTo(-12.1, 13.7, 0, 14.2);
  ctx.quadraticCurveTo(12.1, 13.7, 9.2, 0.2);
  ctx.quadraticCurveTo(0, -2.6, -9.2, 0.2);
  ctx.closePath();
  ctx.clip();

  if (isCalico) {
    // Rotating calico body patch
    const patchShift = -ca * 5.2;
    ctx.fillStyle = '#e8833a';
    ctx.beginPath(); ctx.ellipse(-7.5 + patchShift * 0.55, 6, 5.8, 6.2, 0.2, 0, Math.PI * 2); ctx.fill();
    if (backAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      ctx.fillStyle = '#382e2c';
      ctx.beginPath(); ctx.ellipse(6.2 - patchShift * 0.45, 7.5, 5.5, 5.4, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else {
    // Cool slate rim highlight on Stella's torso
    ctx.strokeStyle = 'rgba(165, 180, 205, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-ca * 4.5, 6, 9.5, 8.2, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }

  // Apron waist strap wraps around body at all angles
  ctx.strokeStyle = apronCol;
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(-12, 6.2); ctx.lineTo(12, 6.2); ctx.stroke();

  // Front apron bib shifting smoothly with cos(facingAngle)
  if (faceAlpha > 0.02) {
    const bibX = ca * 4.2;
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = apronCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bibX - 6.8, 3.5, 13.6, 9.5, [3, 3, 6, 6]);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bibX - 6.4, 5.5); ctx.lineTo(bibX + 6.4, 5.5); ctx.stroke();
    ctx.restore();
  }

  // Back apron bow when facing up/back
  if (backAlpha > 0.02) {
    const bowX = -ca * 3.8;
    ctx.save();
    ctx.globalAlpha = backAlpha;
    ctx.fillStyle = apronCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(bowX - 3.2, 6.2, 3.2, 2.1, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bowX + 3.2, 6.2, 3.2, 2.1, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(bowX, 6.2, 1.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Front/side paws
  if (!(c.held && itemBehind)) drawPaws();

  // Tail drawn in front of back torso when facing up
  if (tailInFront) {
    drawChefTail(ctx, isCalico, outline, ca, sa, tailWag);
  }

  // Large cute round-oval head (~1:1 head-to-body ratio)
  ctx.save();
  ctx.translate(0, -12.5 + headBob);
  const twitch = Math.sin(game.totalTime * 3.1 + c.idx * 4) > 0.96 ? 0.14 : 0;
  const earSpread = 9.5 - Math.abs(ca) * 2.1;
  const earShift = -ca * 1.1;

  // Left triangular pointed ear
  ctx.save();
  ctx.translate(-earSpread + earShift, -8.5);
  ctx.rotate(-0.18 - twitch);
  ctx.fillStyle = isCalico ? '#e8833a' : furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.5, 3); ctx.lineTo(-1, -9.8); ctx.lineTo(5.5, 1.5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (faceAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = '#f497a9';
    ctx.beginPath(); ctx.moveTo(-2.8, 1.5); ctx.lineTo(-0.8, -5.8); ctx.lineTo(2.6, 0.8); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Right triangular pointed ear
  ctx.save();
  ctx.translate(earSpread + earShift, -8.5);
  ctx.rotate(0.18 + twitch * 0.5);
  ctx.fillStyle = isCalico ? '#382e2c' : furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.5, 1.5); ctx.lineTo(1, -9.8); ctx.lineTo(5.5, 3); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (faceAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = '#f497a9';
    ctx.beginPath(); ctx.moveTo(-2.6, 0.8); ctx.lineTo(0.8, -5.8); ctx.lineTo(2.8, 1.5); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Head base
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 0, 15.2, 12.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Clipped head markings & rotating 360° face
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 14.1, 11.7, 0, 0, Math.PI * 2); ctx.clip();
  const markShift = -ca * 5.6;
  if (isCalico) {
    ctx.fillStyle = '#e8833a';
    ctx.beginPath(); ctx.ellipse(-9 + markShift * 0.65, -7, 9.5, 7.5, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#382e2c';
    ctx.beginPath(); ctx.ellipse(11 + markShift * 0.65, -4, 7.5, 6.5, 0.3, 0, Math.PI * 2); ctx.fill();
    if (backAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      ctx.fillStyle = '#e8833a';
      ctx.beginPath(); ctx.ellipse(-5.5 + markShift * 0.3, 2.5, 6.5, 5.2, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#382e2c';
      ctx.beginPath(); ctx.ellipse(6.5 + markShift * 0.3, -1.5, 7.0, 6.0, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#3c3b4c';
    ctx.beginPath(); ctx.ellipse(markShift * 0.35, -8.8, 11.2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(165, 180, 205, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 13.4, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }

  // Expressive kawaii face shifting dynamically with cos/sin(facingAngle)
  if (faceAlpha > 0.02) {
    const sideAmt = Math.abs(ca);
    const fx = ca * 6.0;
    const fy = sa * 1.6;
    const nearEyeDist = 5.8 - sideAmt * 0.6;
    const farEyeDist = 5.8 - sideAmt * 1.45;
    const farScaleX = 1 - sideAmt * 0.25; // smoothly foreshortens to 0.75x at pure side (0°/180°)
    const nearBlushDist = 8.6 - sideAmt * 1.2;
    const farBlushDist = 8.6 - sideAmt * 3.6;

    const leftIsFar = ca < 0;
    const rightIsFar = ca >= 0;
    const leftEyeX = fx - (leftIsFar ? farEyeDist : nearEyeDist);
    const rightEyeX = fx + (rightIsFar ? farEyeDist : nearEyeDist);
    const leftEyeScale = leftIsFar ? farScaleX : 1;
    const rightEyeScale = rightIsFar ? farScaleX : 1;
    const leftBlushX = fx - (leftIsFar ? farBlushDist : nearBlushDist);
    const rightBlushX = fx + (rightIsFar ? farBlushDist : nearBlushDist);

    ctx.save();
    ctx.globalAlpha = faceAlpha;

    // Rosy peach cheek blush circles
    ctx.fillStyle = isCalico ? 'rgba(244, 151, 169, 0.58)' : 'rgba(244, 151, 169, 0.36)';
    ctx.beginPath();
    ctx.ellipse(leftBlushX, 3.3 + fy, 3.0 * leftEyeScale, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(rightBlushX, 3.3 + fy, 3.0 * rightEyeScale, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.blinking) {
      ctx.strokeStyle = isCalico ? outline : '#f7c948';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 1.9 * leftEyeScale, 0.2 + fy);
      ctx.lineTo(leftEyeX + 1.9 * leftEyeScale, 0.2 + fy);
      ctx.moveTo(rightEyeX - 1.9 * rightEyeScale, 0.2 + fy);
      ctx.lineTo(rightEyeX + 1.9 * rightEyeScale, 0.2 + fy);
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
          ctx.fillStyle = '#1b1716';
          ctx.beginPath(); ctx.ellipse(0, 0, 2.8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = '#f7c948';
          ctx.beginPath(); ctx.ellipse(0, 0, 2.9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.beginPath(); ctx.ellipse(ca * 0.45, 0.2, 1.3, 2.0, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Bright white upper-left sparkle catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-0.85, -1.2, 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Tiny pink triangle nose & cute ':3' cat smile
    ctx.fillStyle = '#f497a9';
    ctx.beginPath();
    ctx.moveTo(-1.8 + fx, 2.3 + fy); ctx.lineTo(1.8 + fx, 2.3 + fy); ctx.lineTo(0 + fx, 4.1 + fy); ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isCalico ? outline : '#cbd5e1';
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.4 + fx, 5.1 + fy);
    ctx.quadraticCurveTo(-1.7 + fx, 7.0 + fy, 0 + fx, 5.0 + fy);
    ctx.quadraticCurveTo(1.7 + fx, 7.0 + fy, 3.4 + fx, 5.1 + fy);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();

  // 2 fine whiskers per cheek (shift lightly on rotation)
  if (faceAlpha > 0.15) {
    const wxShift = ca * 2.2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, faceAlpha);
    ctx.strokeStyle = isCalico ? 'rgba(43, 29, 25, 0.55)' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-11.5 + wxShift, 1.5); ctx.lineTo(-17.5 + wxShift, 0.5);
    ctx.moveTo(-11.5 + wxShift, 4.0); ctx.lineTo(-17.2 + wxShift, 4.8);
    ctx.moveTo(11.5 + wxShift, 1.5); ctx.lineTo(17.5 + wxShift, 0.5);
    ctx.moveTo(11.5 + wxShift, 4.0); ctx.lineTo(17.2 + wxShift, 4.8);
    ctx.stroke();
    ctx.restore();
  }

  // Tall puffy pleated white chef toque nestled between the two ears (subtle parallax)
  ctx.save();
  ctx.translate(-ca * 1.3, -10.5 + hatBob - sa * 0.65);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-5.0, -6.8, 5.2, Math.PI * 0.65, Math.PI * 1.9);
  ctx.arc(0, -9.6, 6.2, Math.PI * 1.05, Math.PI * 1.95);
  ctx.arc(5.0, -6.8, 5.2, Math.PI * 1.1, Math.PI * 0.35);
  ctx.lineTo(7.4, 0.5); ctx.lineTo(-7.4, 0.5); ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2.7 + ca * 0.8, -8.8); ctx.lineTo(-2.1 + ca * 0.8, -2);
  ctx.moveTo(2.7 + ca * 0.8, -8.8); ctx.lineTo(2.1 + ca * 0.8, -2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.roundRect(-7.8, -2.5, 15.6, 4.5, 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.restore(); // head
  ctx.restore(); // chef

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
