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
// UPRIGHT CHIBI STANDING CAT MODELS (OFELIA CALICO & STELLA BLACK CAT)
// =========================================================================
export function drawChef(c) {
  const ctx = dom.ctx;
  const isCalico = c.idx === 0;
  const isMine = c.idx === game.activeChefIdx;
  const outline = '#2b1d19';
  const furBase = isCalico ? '#fff8ee' : '#23222b';
  const apronCol = isCalico ? '#d97742' : '#0d9488';
  const ringCol = isCalico ? '#f59e0b' : '#14b8a6';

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

  ctx.save();
  ctx.translate(c.x, c.y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 10, 25, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 16 * shadowShrink, 6.5 * shadowShrink, 0, 0, Math.PI * 2);
  ctx.fill();

  // Active chef glowing ring + directional floor arrow
  if (isMine && game.state === 'PLAYING') {
    ctx.save();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = ringCol;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.ellipse(0, 17, 22, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    const ang = Math.atan2(c.facingY, c.facingX);
    ctx.translate(Math.cos(ang) * 25, 17 + Math.sin(ang) * 11);
    ctx.rotate(ang);
    ctx.fillStyle = ringCol;
    ctx.beginPath();
    ctx.moveTo(5.5, 0); ctx.lineTo(-3, -3.8); ctx.lineTo(-3, 3.8); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(0, bobY);
  if (c.tilt) ctx.rotate(c.tilt);
  ctx.scale(animScaleX, animScaleY);

  // Smooth curved swaying tail behind
  const tailWag = Math.sin(game.totalTime * (isMoving ? 10 : 5) + c.idx * 2) * 4.5;
  const tailSide = c.facingX >= 0 ? -1 : 1;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tailSide * 7, 9);
  ctx.bezierCurveTo(
    tailSide * 20, 7 + tailWag * 0.35,
    tailSide * 24 + tailWag * 0.5, -7,
    tailSide * 15 + tailWag, -12
  );
  ctx.strokeStyle = outline;
  ctx.lineWidth = 7.2;
  ctx.stroke();
  ctx.strokeStyle = isCalico ? '#e8833a' : '#23222b';
  ctx.lineWidth = 4.0;
  ctx.stroke();
  ctx.fillStyle = isCalico ? '#382e2c' : '#3c3b4c';
  ctx.beginPath();
  ctx.arc(tailSide * 15 + tailWag, -12, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Two cute alternating bouncing feet at bottom
  const leftFootY = 14 + (isMoving ? Math.max(0, walkSin) * -4.0 : 0);
  const rightFootY = 14 + (isMoving ? Math.max(0, -walkSin) * -4.0 : 0);
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-5.8, leftFootY, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(5.8, rightFootY, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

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

  // Calico side patch on body (subtle)
  if (isCalico) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e8833a';
    ctx.beginPath(); ctx.ellipse(-8.5, 6, 5.5, 6, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Subtle apron tie/bib that preserves the cute chibi silhouette
  ctx.fillStyle = apronCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-6.8, 3.5, 13.6, 9.5, [3, 3, 6, 6]);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-6.5, 5.5); ctx.lineTo(6.5, 5.5); ctx.stroke();

  // Little stubby side paws/arms
  const workOff = c.workTimer > 0 ? Math.sin(game.totalTime * 28) * 3.2 : 0;
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  if (c.held) {
    ctx.beginPath(); ctx.ellipse(-8.5, 3, 3.8, 2.9, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(8.5, 3, 3.8, 2.9, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(-11, 5.5 + workOff, 3.4, 4.1, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(11, 5.5 - workOff, 3.4, 4.1, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Large cute round-oval head (~1:1 head-to-body ratio)
  ctx.save();
  ctx.translate(0, -12.5 + headBob);
  const twitch = Math.sin(game.totalTime * 3.1 + c.idx * 4) > 0.96 ? 0.14 : 0;

  // Left triangular pointed ear
  ctx.save();
  ctx.translate(-9.5, -8.5);
  ctx.rotate(-0.18 - twitch);
  ctx.fillStyle = isCalico ? '#e8833a' : furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.5, 3); ctx.lineTo(-1, -9.8); ctx.lineTo(5.5, 1.5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f497a9';
  ctx.beginPath(); ctx.moveTo(-2.8, 1.5); ctx.lineTo(-0.8, -5.8); ctx.lineTo(2.6, 0.8); ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Right triangular pointed ear
  ctx.save();
  ctx.translate(9.5, -8.5);
  ctx.rotate(0.18 + twitch * 0.5);
  ctx.fillStyle = isCalico ? '#382e2c' : furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath(); ctx.moveTo(-5.5, 1.5); ctx.lineTo(1, -9.8); ctx.lineTo(5.5, 3); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f497a9';
  ctx.beginPath(); ctx.moveTo(-2.6, 0.8); ctx.lineTo(0.8, -5.8); ctx.lineTo(2.8, 1.5); ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head base
  ctx.fillStyle = furBase;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(0, 0, 15.2, 12.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Calico patches or Black Cat soft slate-indigo highlight/rim
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 14.1, 11.7, 0, 0, Math.PI * 2); ctx.clip();
  if (isCalico) {
    ctx.fillStyle = '#e8833a';
    ctx.beginPath(); ctx.ellipse(-9, -7, 9.5, 7.5, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#382e2c';
    ctx.beginPath(); ctx.ellipse(11, -4, 7.5, 6.5, 0.3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#3c3b4c';
    ctx.beginPath(); ctx.ellipse(0, -8.8, 11.2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(165, 180, 205, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 13.4, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }
  ctx.restore();

  // Expressive kawaii face
  const fx = c.facingX * 2.2;
  const fy = c.facingY * 1.3;

  // Rosy peach cheek blush circles
  ctx.fillStyle = isCalico ? 'rgba(244, 151, 169, 0.58)' : 'rgba(244, 151, 169, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-8.6 + fx, 3.3 + fy, 3.0, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(8.6 + fx, 3.3 + fy, 3.0, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (c.blinking) {
    ctx.strokeStyle = isCalico ? outline : '#f7c948';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.8 + fx, 0.2 + fy); ctx.lineTo(-3.6 + fx, 0.2 + fy);
    ctx.moveTo(3.6 + fx, 0.2 + fy); ctx.lineTo(7.8 + fx, 0.2 + fy);
    ctx.stroke();
  } else {
    for (const ex of [-5.8, 5.8]) {
      if (isCalico) {
        ctx.fillStyle = '#1b1716';
        ctx.beginPath(); ctx.ellipse(ex + fx, 0 + fy, 2.8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#f7c948';
        ctx.beginPath(); ctx.ellipse(ex + fx, 0 + fy, 2.9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.ellipse(ex + fx + c.facingX * 0.45, 0.2 + fy, 1.3, 2.0, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Bright white upper-left sparkle catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 0.9 + fx, -1.2 + fy, 1.15, 0, Math.PI * 2); ctx.fill();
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

  // 2 fine whiskers per cheek
  ctx.strokeStyle = isCalico ? 'rgba(43, 29, 25, 0.55)' : 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-11.5, 1.5); ctx.lineTo(-17.5, 0.5);
  ctx.moveTo(-11.5, 4.0); ctx.lineTo(-17.2, 4.8);
  ctx.moveTo(11.5, 1.5); ctx.lineTo(17.5, 0.5);
  ctx.moveTo(11.5, 4.0); ctx.lineTo(17.2, 4.8);
  ctx.stroke();

  // Tall puffy pleated white chef toque nestled between the two ears
  ctx.save();
  ctx.translate(0, -10.5 + hatBob);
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
  ctx.moveTo(-2.7, -8.8); ctx.lineTo(-2.1, -2);
  ctx.moveTo(2.7, -8.8); ctx.lineTo(2.1, -2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.roundRect(-7.8, -2.5, 15.6, 4.5, 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.restore(); // head
  ctx.restore(); // chef

  if (c.held) {
    drawItemIcon(c.held, c.x + c.facingX * 19, c.y + c.facingY * 12 - 2, 22);
  }
}
