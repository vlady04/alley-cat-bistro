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
      '<path d="M10 15 L9.5 10 L14 12.5 Z" fill="#F4A7B9"/>' +
      '<path d="M30 15 L30.5 10 L26 12.5 Z" fill="#F4A7B9"/>' +
      '<ellipse cx="20" cy="23" rx="13" ry="11" fill="#FDFBF7" stroke="#231715" stroke-width="2"/>' +
      '<path d="M7.6 22.5 C7.5 15 14 12.4 18.8 14.5 C18.2 19 16.8 26.8 12.2 26.8 C9.5 26.8 7.8 24.8 7.6 22.5 Z" fill="#1A191D"/>' +
      '<path d="M32.4 22.5 C32.5 15 26 12.4 21.2 14.5 C21.8 19 23.2 26.8 27.8 26.8 C30.5 26.8 32.2 24.8 32.4 22.5 Z" fill="#1A191D"/>' +
      '<ellipse cx="20" cy="14.2" rx="4.2" ry="3.1" fill="#D97A2E"/>' +
      '<path d="M14 11 C13 6 17 4 20 6 C23 4 27 6 26 11 Z" fill="#ffffff" stroke="#231715" stroke-width="1.8"/>' +
      '<ellipse cx="14.8" cy="22.4" rx="2.4" ry="2.7" fill="#8BAA6F"/><ellipse cx="14.8" cy="23" rx="1.6" ry="1.5" fill="#A3BE88"/><ellipse cx="14.8" cy="22.6" rx="1.05" ry="1.45" fill="#18181b"/><circle cx="14.1" cy="21.4" r="0.85" fill="#fff"/>' +
      '<ellipse cx="25.2" cy="22.4" rx="2.4" ry="2.7" fill="#8BAA6F"/><ellipse cx="25.2" cy="23" rx="1.6" ry="1.5" fill="#A3BE88"/><ellipse cx="25.2" cy="22.6" rx="1.05" ry="1.45" fill="#18181b"/><circle cx="24.5" cy="21.4" r="0.85" fill="#fff"/>' +
      '<polygon points="18.6,25.5 21.4,25.5 20,27.3" fill="#F4A7B9"/>' +
      '<path d="M17.2 28.2 Q18.6 29.8 20 28.2 Q21.4 29.8 22.8 28.2" fill="none" stroke="#231715" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M12 32.8 Q20 35.6 28 32.8" fill="none" stroke="#F7B8C8" stroke-width="2.6" stroke-linecap="round"/>' +
      '</svg>';
  }
  return '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' +
    '<path d="M9 17 L7 7 L16 12 Z" fill="#1A191D" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M31 17 L33 7 L24 12 Z" fill="#1A191D" stroke="#231715" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M10 15 L9.5 10 L14 12.5 Z" fill="#6b5d66"/>' +
    '<path d="M30 15 L30.5 10 L26 12.5 Z" fill="#6b5d66"/>' +
    '<ellipse cx="20" cy="23" rx="13" ry="11" fill="#1A191D" stroke="#231715" stroke-width="2"/>' +
    '<path d="M12 16 Q20 12 28 16" fill="none" stroke="#2D2B33" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M14 11 C13 6 17 4 20 6 C23 4 27 6 26 11 Z" fill="#ffffff" stroke="#231715" stroke-width="1.8"/>' +
    '<ellipse cx="15" cy="22.8" rx="2.4" ry="2.7" fill="#A8D66A"/><ellipse cx="15" cy="23.4" rx="1.6" ry="1.5" fill="#BCE67E"/><ellipse cx="15.1" cy="23.1" rx="1.1" ry="1.55" fill="#18181b"/><circle cx="14.3" cy="21.8" r="0.85" fill="#fff"/>' +
    '<ellipse cx="25" cy="22.8" rx="2.4" ry="2.7" fill="#A8D66A"/><ellipse cx="25" cy="23.4" rx="1.6" ry="1.5" fill="#BCE67E"/><ellipse cx="25.1" cy="23.1" rx="1.1" ry="1.55" fill="#18181b"/><circle cx="24.3" cy="21.8" r="0.85" fill="#fff"/>' +
    '<polygon points="18.6,25.5 21.4,25.5 20,27.3" fill="#2E2C33"/>' +
    '<path d="M17.2 28.2 Q18.6 29.8 20 28.2 Q21.4 29.8 22.8 28.2" fill="none" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M12 32.8 Q20 35.6 28 32.8" fill="none" stroke="#F4F6F8" stroke-width="2.6" stroke-linecap="round"/>' +
    '<circle cx="20" cy="35.6" r="2.3" fill="#F4F6F8"/><circle cx="20" cy="35.6" r="1.0" fill="#F4C430"/>' +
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
  ctx.strokeStyle = '#1A191D';
  ctx.lineWidth = 4.0;
  ctx.stroke();

  if (isCalico) {
    // Subtle mottled ginger-orange flecks along Ofelia's dark tail
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath();
    ctx.arc(baseX * 0.45 + c1x * 0.55, baseY * 0.45 + c1y * 0.55, 1.85, 0, Math.PI * 2);
    ctx.arc(c2x * 0.65 + tipX * 0.35, c2y * 0.65 + tipY * 0.35, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle dark charcoal sheen on Stella's sleek black tail
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.1, 0, Math.PI * 2);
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
    ctx.arc(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Golden-yellow daisy center
  ctx.fillStyle = '#F4C430';
  ctx.beginPath();
  ctx.arc(0, 0, 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCollarBow(ctx, cx, cy, outline) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#F7B8C8';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  // Left & right ribbon loops
  ctx.beginPath();
  ctx.ellipse(-3.3, -0.2, 3.0, 2.0, -0.32, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(3.3, -0.2, 3.0, 2.0, 0.32, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Little trailing ribbon tails
  ctx.beginPath();
  ctx.moveTo(-1.0, 0.8); ctx.lineTo(-2.7, 4.2); ctx.lineTo(-0.4, 3.3); ctx.closePath();
  ctx.moveTo(1.0, 0.8); ctx.lineTo(2.7, 4.2); ctx.lineTo(0.4, 3.3); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Center knot
  ctx.fillStyle = '#F7B8C8';
  ctx.beginPath();
  ctx.arc(0, 0, 1.65, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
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
  const furBase = isCalico ? '#FDFBF7' : '#1A191D';
  const apronCol = isCalico ? '#d97742' : '#0d9488';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';
  const collarCol = isCalico ? '#F7B8C8' : '#F4F6F8';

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

  // Two cute alternating bouncing feet at bottom (white for Ofelia, dark for Stella)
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
    const patchShift = -ca * 5.2;
    // Front & side view: white chest/bib/belly with black & ginger patches on shoulders/flanks
    ctx.fillStyle = '#1A191D';
    ctx.beginPath(); ctx.ellipse(-8.6 + patchShift * 0.48, 3.8, 5.2, 5.6, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath(); ctx.ellipse(8.8 + patchShift * 0.45, 5.6, 4.8, 5.0, 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1A191D';
    ctx.beginPath(); ctx.ellipse(9.2 + patchShift * 0.42, 1.8, 4.0, 3.5, 0.15, 0, Math.PI * 2); ctx.fill();

    // Back view (225°, 270°, 315°): mostly dark jet-black mottled back with ginger flecks on lower back/flanks
    if (backAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      ctx.fillStyle = '#1A191D';
      ctx.fillRect(-14, -4, 28, 20);
      // Subtle ginger-orange flecks/patches along lower back and flanks
      ctx.fillStyle = '#D97A2E';
      ctx.beginPath(); ctx.ellipse(-6.2 - ca * 2.2, 9.8, 4.5, 3.4, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.8 - ca * 2.2, 10.6, 3.8, 2.7, 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3.6 - ca * 1.8, 4.2, 2.5, 1.9, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-3.5 - ca * 2.0, 6.8, 1.9, 1.4, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else {
    // Sleek dark charcoal sheen on Stella's solid jet-black torso
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath(); ctx.ellipse(-ca * 3.8, 5.2, 5.8, 6.6, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(-ca * 4.2, 6, 9.5, 8.2, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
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

  // Left triangular pointed ear (jet-black for both real-life Ofelia & Stella)
  ctx.save();
  ctx.translate(-earSpread + earShift, -8.5);
  ctx.rotate(-0.18 - twitch);
  ctx.fillStyle = '#1A191D';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.5, 3); ctx.lineTo(-1, -9.8); ctx.lineTo(5.5, 1.5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (faceAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = isCalico ? '#F4A7B9' : '#6b5d66';
    ctx.beginPath(); ctx.moveTo(-2.8, 1.5); ctx.lineTo(-0.8, -5.8); ctx.lineTo(2.6, 0.8); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Right triangular pointed ear (jet-black for both real-life Ofelia & Stella)
  ctx.save();
  ctx.translate(earSpread + earShift, -8.5);
  ctx.rotate(0.18 + twitch * 0.5);
  ctx.fillStyle = '#1A191D';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.5, 1.5); ctx.lineTo(1, -9.8); ctx.lineTo(5.5, 3); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (faceAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;
    ctx.fillStyle = isCalico ? '#F4A7B9' : '#6b5d66';
    ctx.beginPath(); ctx.moveTo(-2.6, 0.8); ctx.lineTo(0.8, -5.8); ctx.lineTo(2.8, 1.5); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Head base
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 0, 15.2, 12.8, 0, 0, Math.PI * 2); ctx.fill();
  if (isCalico && backAlpha > 0.02) {
    // Eliminate 1px white rim sliver along back-of-head jaw edges (225°, 270°, 315°)
    ctx.save();
    ctx.globalAlpha = backAlpha;
    ctx.fillStyle = '#1A191D';
    ctx.beginPath(); ctx.ellipse(0, 0, 15.2, 12.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(0, 0, 15.2, 12.8, 0, 0, Math.PI * 2); ctx.stroke();

  // Precompute dynamic 360° face coordinates (keeps solid 0°/180° far-eye foreshortening)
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

  // Clipped head markings & rotating 360° face
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 14.1, 11.7, 0, 0, Math.PI * 2); ctx.clip();
  const markShift = -ca * 5.6;

  if (isCalico) {
    // Symmetric jet-black mask patches framing both eyes & ears, leaving a crisp
    // snow-white (#FDFBF7) inverted-V blaze down forehead, nose bridge, muzzle & cheeks
    ctx.fillStyle = '#1A191D';
    // Left mask patch
    ctx.beginPath();
    ctx.moveTo(fx - 0.85, -14);
    ctx.lineTo(-18, -14);
    ctx.lineTo(-18, 4.6 + fy);
    ctx.quadraticCurveTo(leftEyeX - 3.0 * leftEyeScale, 5.4 + fy, leftEyeX + 0.6 * leftEyeScale, 4.5 + fy);
    ctx.quadraticCurveTo(fx - 2.3, 1.4 + fy, fx - 0.85, -6.8 + fy * 0.35);
    ctx.closePath();
    ctx.fill();
    // Right mask patch
    ctx.beginPath();
    ctx.moveTo(fx + 0.85, -14);
    ctx.lineTo(18, -14);
    ctx.lineTo(18, 4.6 + fy);
    ctx.quadraticCurveTo(rightEyeX + 3.0 * rightEyeScale, 5.4 + fy, rightEyeX - 0.6 * rightEyeScale, 4.5 + fy);
    ctx.quadraticCurveTo(fx + 2.3, 1.4 + fy, fx + 0.85, -6.8 + fy * 0.35);
    ctx.closePath();
    ctx.fill();

    // Small ginger-orange (#D97A2E) patch at top center of forehead between the ears
    ctx.fillStyle = '#D97A2E';
    ctx.beginPath();
    ctx.ellipse(fx * 0.58, -9.2 + fy * 0.25, 4.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back-of-head view (225°, 270°, 315°): mostly dark jet-black with subtle ginger flecks
    if (backAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      ctx.fillStyle = '#1A191D';
      ctx.fillRect(-16, -14, 32, 28);
      ctx.fillStyle = '#D97A2E';
      ctx.beginPath(); ctx.ellipse(-5.4 + markShift * 0.25, 3.4, 4.2, 3.0, -0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.8 + markShift * 0.25, -2.6, 3.0, 2.2, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-0.6 + markShift * 0.2, -7.8, 4.4, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else {
    // Sleek dark charcoal sheen on Stella's solid jet-black head
    ctx.fillStyle = '#2D2B33';
    ctx.beginPath(); ctx.ellipse(markShift * 0.35, -8.6, 11.2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 13.4, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }

  // Expressive kawaii face (100% solid through 0°/180° side profiles with 3/4 eye foreshortening)
  if (faceAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = faceAlpha;

    // Rosy peach cheek blush circles (subtle on Stella's dark coat, soft on Ofelia's white cheeks)
    ctx.fillStyle = isCalico ? 'rgba(244, 167, 185, 0.56)' : 'rgba(244, 151, 169, 0.24)';
    ctx.beginPath();
    ctx.ellipse(leftBlushX, 3.6 + fy, 2.9 * leftEyeScale, 1.7, 0, 0, Math.PI * 2);
    ctx.ellipse(rightBlushX, 3.6 + fy, 2.9 * rightEyeScale, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.blinking) {
      ctx.strokeStyle = isCalico ? '#A3BE88' : '#A8D66A';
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
          // Pale olive-green irises (#8BAA6F / #A3BE88) with dark pupil & white catchlight
          ctx.fillStyle = '#8BAA6F';
          ctx.beginPath(); ctx.ellipse(0, 0, 2.85, 3.45, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#A3BE88';
          ctx.beginPath(); ctx.ellipse(0, 0.85, 2.0, 1.85, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.beginPath(); ctx.ellipse(ca * 0.42, 0.2, 1.25, 1.95, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          // Vibrant lime-green irises (#A8D66A / #BCE67E) with dark pupil & white catchlight
          ctx.fillStyle = '#A8D66A';
          ctx.beginPath(); ctx.ellipse(0, 0, 2.9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#BCE67E';
          ctx.beginPath(); ctx.ellipse(0, 0.85, 2.05, 1.9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.beginPath(); ctx.ellipse(ca * 0.45, 0.2, 1.3, 2.0, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Bright white upper-left sparkle catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-0.85, -1.2, 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Nose (soft pink #F4A7B9 for Ofelia, dark charcoal #2E2C33 for Stella) & ':3' cat smile
    ctx.fillStyle = isCalico ? '#F4A7B9' : '#2E2C33';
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

  // Collars wrapped neatly around the neck under the chin & above the apron
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9.3, -0.1);
  ctx.quadraticCurveTo(0, 2.5, 9.3, -0.1);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.strokeStyle = collarCol;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  if (isCalico) {
    // Soft pastel pink ribbon bow on the back of Ofelia's neck in back / 3-4-back views
    if (backAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = backAlpha;
      drawCollarBow(ctx, -ca * 3.8, 1.35, outline);
      ctx.restore();
    }
  } else {
    // Small white daisy flower charm hanging on Stella's front chest just above her teal apron
    if (faceAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = faceAlpha;
      drawDaisyCharm(ctx, ca * 4.4, 2.65, 1.0);
      ctx.restore();
    }
  }
  ctx.restore();

  ctx.restore(); // chef

  // Held item drawn in front of the cat when facing side/down (2.5D depth)
  if (c.held && !itemBehind) {
    drawItemIcon(c.held, holdWorldX, holdWorldY, 22);
  }
}
