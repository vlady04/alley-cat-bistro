// =========================================================================
// CORE v2 SIMULATION HELPERS & PAWFRAME V2 CHEF CONTRACT
// Pure manual toss (no assist/lock/line), manual tap-to-chop (0% passive),
// fixed-timestep dt clamping, and Pawframe V2 facingDeg contract.
// =========================================================================
export const MAX_DT = 0.05;
export const CHOP_TAPS_REQUIRED = 4;

export function clampDt(rawDt) {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return rawDt > MAX_DT ? MAX_DT : rawDt;
}

/**
 * Pawframe V2 facing convention:
 *   0° = Front (+Y / down)
 *  90° = Right (+X)
 * 180° = Back (-Y / up)
 * 270° = Left (-X)
 * Never resets to 0° when velocity hits 0 or when a dash ends.
 */
export function velocityToFacingDeg(vx, vy, fallbackDeg = 0) {
  const spdSq = vx * vx + vy * vy;
  if (spdSq < 1e-4) return ((fallbackDeg % 360) + 360) % 360;
  return ((Math.atan2(vx, vy) * 180 / Math.PI) + 360) % 360;
}

/**
 * Convert Pawframe V2 facingDeg (0=+Y, 90=+X, 180=-Y, 270=-X)
 * to legacy src/cats.js facingAngle (0=+X, PI/2=+Y, PI=-X, 3PI/2=-Y).
 */
export function facingDegToCatsAngle(facingDeg) {
  return Math.PI / 2 - (facingDeg * Math.PI) / 180;
}

export function catsAngleToFacingDeg(facingAngle) {
  return ((90 - (facingAngle * 180) / Math.PI) % 360 + 360) % 360;
}

/**
 * True when chef is facing away/up toward the kitchen back wall.
 * Held items draw behind the chef body in this hemisphere.
 */
export function isHeldItemBehind(chef) {
  const deg = Number.isFinite(chef && chef.facingDeg) ? chef.facingDeg : 0;
  return Math.cos((deg * Math.PI) / 180) < 0;
}

/**
 * Keep Pawframe V2 fields synchronized on each chef every tick without
 * modifying src/cats.js.
 */
export function syncChefPawframeFields(chef, isNearActiveCook = false, roombaTurbo = 0, lastOutcome = 'ok') {
  if (!chef) return;
  if (!Number.isFinite(chef.facingDeg)) {
    chef.facingDeg = Number.isFinite(chef.facingAngle)
      ? catsAngleToFacingDeg(chef.facingAngle)
      : 0;
  }
  const spd = Math.hypot(chef.vx || 0, chef.vy || 0);
  if (spd > 6) {
    chef.facingDeg = velocityToFacingDeg(chef.vx, chef.vy, chef.facingDeg);
  }
  chef.isDashing = (chef.dashTimer || 0) > 0;
  chef.isChopping = (chef.workTimer || 0) > 0;
  chef.chopPulse = chef.isChopping ? Math.min(1, chef.workTimer / 0.16) : 0;
  chef.holding = chef.held || null;
  chef.plateContents = extractPlateContents(chef.held);
  chef.turboTimer = roombaTurbo > 0 ? roombaTurbo : 0;
  chef.lastShiftOutcome = lastOutcome || 'ok';

  if (chef.isDashing) chef.state = 'dash';
  else if (chef.isChopping) chef.state = 'chop';
  else if (isNearActiveCook) chef.state = 'cook';
  else if (chef.holding) chef.state = 'hold';
  else if (spd > 145) chef.state = 'run';
  else if (spd > 8) chef.state = 'walk';
  else chef.state = 'idle';
}

export function extractPlateContents(held) {
  if (!held) return [];
  if (held === 'plate_salmon') return ['salmon_grilled'];
  if (held === 'plate_tartare') return ['tuna_diced', 'herb'];
  if (held === 'plate_tuna') return ['tuna_diced'];
  if (held === 'plate_herb') return ['herb'];
  return [];
}

/**
 * Pure manual free-aim toss vector from chef heading (ZERO aim assist,
 * ZERO magnetism, ZERO target lock).
 */
export function computeManualTossVector(chef, speed = 340) {
  const rad = ((Number.isFinite(chef && chef.facingDeg) ? chef.facingDeg : 0) * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = Math.cos(rad);
  return { dx, dy, vx: dx * speed, vy: dy * speed };
}
