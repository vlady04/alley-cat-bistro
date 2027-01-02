// =========================================================================
// UNIVERSAL RACCOON HEIST STATE DEFINITIONS & HELPERS (v2)
// =========================================================================
export const RACCOON_STATES = {
  IDLE_WAIT: 'IDLE_WAIT',
  DECOY_PEEK: 'DECOY_PEEK',
  TELEGRAPH: 'TELEGRAPH',
  APPROACH: 'CLIMB_IN',
  GRAB: 'STEALING',
  DISTRACTED: 'BRIBED',
  ESCAPE: 'ESCAPE',
  SHOOED: 'SHOOED',
  STOLEN: 'STOLEN'
};

export function getRaccoonStateLabel(rc) {
  if (!rc || !rc.active) return RACCOON_STATES.IDLE_WAIT;
  if (rc.phase === 'TELEGRAPH') return RACCOON_STATES.TELEGRAPH;
  if (rc.phase === 'DECOY_PEEK') return RACCOON_STATES.DECOY_PEEK;
  if (rc.phase === 'CLIMB_IN') return RACCOON_STATES.APPROACH;
  if (rc.phase === 'STEALING') return RACCOON_STATES.GRAB;
  if (rc.phase === 'BRIBED') return RACCOON_STATES.DISTRACTED;
  if (rc.phase === 'ESCAPE') return rc.scared ? RACCOON_STATES.SHOOED : RACCOON_STATES.ESCAPE;
  return RACCOON_STATES.IDLE_WAIT;
}
