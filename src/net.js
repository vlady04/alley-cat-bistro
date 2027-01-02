// =========================================================================
// CO-OP TRANSPORT BRIDGE (SOLO FAST-PATH + OPTIMISTIC SEQUENCE TAGS)
// Keeps src/coop.js lazy-loaded strictly when the user opens the 2P modal.
// =========================================================================
export const net = {
  mod: null,
  role: null,        // null (solo) | 'host' | 'guest'
  status: 'solo',    // 'solo' | 'synced' | 'reconnecting'
  seq: 0,
  pendingOps: new Map(), // seq -> { op, stationId, expiresAt }
  lastAckSeq: 0,
  pingMs: null
};

const PENDING_GRACE_MS = 300;

export function isRemoteConnected() {
  return Boolean(net.mod && typeof net.mod.getConnectedGuestCount === 'function'
    ? (net.role === 'host' ? net.mod.getConnectedGuestCount() > 0 : (net.role === 'guest'))
    : false);
}

export function isSoloFastPath() {
  return !net.role || !isRemoteConnected();
}

export function getCoopStatusLabel() {
  if (!net.role) return 'Solo';
  if (isRemoteConnected()) return net.pingMs != null ? 'Synced · ' + net.pingMs + 'ms' : 'Synced';
  return 'Reconnecting';
}

export function tagLocalOp(op, stationId = null, payload = null, shiftElapsed = 0) {
  if (isSoloFastPath()) return null;
  net.seq++;
  const entry = { seq: net.seq, op, stationId, payload, shiftElapsed, expiresAt: performance.now() + PENDING_GRACE_MS };
  net.pendingOps.set(net.seq, entry);
  return entry;
}

export function prunePendingOps(ackSeq = 0) {
  if (typeof ackSeq === 'number' && ackSeq > net.lastAckSeq) net.lastAckSeq = ackSeq;
  const now = performance.now();
  for (const [k, v] of net.pendingOps.entries()) {
    if (k <= net.lastAckSeq || now > v.expiresAt) net.pendingOps.delete(k);
  }
}

export function isStationPending(stationId) {
  if (!stationId || net.pendingOps.size === 0) return false;
  for (const v of net.pendingOps.values()) {
    if (v.stationId === stationId) return true;
  }
  return false;
}

export function hasPendingInventoryOp() {
  for (const v of net.pendingOps.values()) {
    if (v.op === 'grab' || v.op === 'drop' || v.op === 'toss' || v.op === 'serve') return true;
  }
  return false;
}

export function resetNetOps() {
  net.seq = 0;
  net.lastAckSeq = 0;
  net.pendingOps.clear();
}

export async function lazyLoadCoop() {
  if (net.mod) return net.mod;
  net.mod = await import('./coop.js');
  return net.mod;
}

export function emitRaccoonEvent(evt) {
  if (net.role === 'host' && net.mod && isRemoteConnected() && net.mod.sendRaccoonEvent) {
    net.mod.sendRaccoonEvent(evt);
  }
}
