import { sfx } from './audio.js';
import { dom, game } from './state.js';

// =========================================================================
// LOW-LATENCY 4-PLAYER-READY CO-OP NETWORKING (LAZY-LOADED PEERJS)
// Active gameplay stays 2P (Host = P1 Ofelia, Guest = P2 Stella) until more cats are added.
// Dual channels per guest:
//   - "fast"   ({ reliable: false }): 30Hz INPUT_P2 & 25Hz STATE_SYNC with monotonic seq
//   - "events" ({ reliable: true  }): lobby, START_SHIFT, RESTART_SHIFT, ACTION_P2, PING/PONG
// =========================================================================
const ROOM_PREFIX = 'acb-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_GUESTS = 3; // Up to 3 guests + 1 host = 4 total player slots
const PING_INTERVAL_MS = 2000;
const CONNECT_TIMEOUT_MS = 12000;
const PEERJS_CDNS = [
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'
];
const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

let initialized = false;
let peerJsPromise = null;
let peer = null;
let connectTimer = null;
let pingTimer = null;
let createRetryCount = 0;

// Host tracks up to MAX_GUESTS (3) peers in a Map:
// peerId -> { peerId, slot, eventsConn, fastConn, helloReceived, input, lastInputSeq, pingMs }
const guests = new Map();

// Guest dual connections to Host
let hostEventsConn = null;
let hostFastConn = null;

// Monotonic sequence counters for unreliable "fast" packets
let syncSeq = 0;
let lastSyncSeq = 0;
let inputSeq = 0;

let handlers = {
  onStartService: null,
  onRemoteAction: null,
  onRemoteToss: null,
  onStateSync: null,
  onGameOver: null,
  onRestartShift: null,
  onRequestRestart: null,
  onDisconnect: null,
  onRoleChange: null,
  onPingUpdate: null
};

export const coopSession = {
  active: false,         // true during an active co-op shift (PLAYING / SUMMARY)
  role: null,            // 'host' (P1 Ofelia) | 'guest' (P2 Stella) | null
  slot: 0,               // 0 = Host (P1), 1..3 = Guest slots (P2..P4)
  maxPlayers: 1 + MAX_GUESTS,
  guestCount: 0,
  roomCode: '',
  status: 'IDLE',        // IDLE | CONNECTING | WAITING | CONNECTED | PLAYING | ERROR
  remoteConnected: false,
  remoteInput: { mx: 0, my: 0 }, // slot 1 convenience mirror for 2P gameplay
  pingMs: null
};

// Cached modal DOM refs (resolved on first open)
let els = null;
function getEls() {
  if (!els) {
    els = {
      roleBadge: document.getElementById('coop-role-badge'),
      codeDisplay: document.getElementById('coop-code-display'),
      status: document.getElementById('coop-status'),
      btnCreate: document.getElementById('btn-create-room'),
      inputCode: document.getElementById('input-room-code'),
      btnJoin: document.getElementById('btn-join-room'),
      btnStart: document.getElementById('btn-start-coop'),
      btnClose: document.getElementById('btn-close-coop')
    };
  }
  return els;
}

function setStatus(text, tone = '') {
  const { status } = getEls();
  if (!status) return;
  status.textContent = text;
  status.className = 'coop-status-box' + (tone ? ' is-' + tone : '');
}

function setRoleBadge(role) {
  const { roleBadge } = getEls();
  if (!roleBadge) return;
  if (role === 'host') {
    roleBadge.textContent = 'YOU ARE PLAYER 1 • OFELIA (CALICO)';
    roleBadge.className = 'coop-role-badge role-host';
  } else if (role === 'guest') {
    const slotNum = (coopSession.slot || 1) + 1;
    roleBadge.textContent = 'YOU ARE PLAYER ' + slotNum + ' • STELLA (BLACK CAT)';
    roleBadge.className = 'coop-role-badge role-guest';
  } else {
    roleBadge.textContent = '';
    roleBadge.className = 'coop-role-badge hidden';
  }
  if (handlers.onRoleChange) handlers.onRoleChange(role);
}

function notifyPing(ms) {
  coopSession.pingMs = ms;
  if (handlers.onPingUpdate) handlers.onPingUpdate(ms);
}

function countReadyGuests() {
  let n = 0;
  for (const g of guests.values()) {
    if (g.helloReceived && g.eventsConn && g.eventsConn.open) n++;
  }
  return n;
}

function findAvailableSlot() {
  const used = new Set();
  for (const g of guests.values()) used.add(g.slot);
  for (let slot = 1; slot <= MAX_GUESTS; slot++) {
    if (!used.has(slot)) return slot;
  }
  return -1;
}

function updateStartButton() {
  const { btnStart } = getEls();
  if (!btnStart) return;
  if (coopSession.role === 'host') {
    btnStart.classList.remove('hidden');
    if (coopSession.remoteConnected) {
      btnStart.disabled = false;
      btnStart.classList.add('ready');
      btnStart.textContent = 'START CO-OP';
    } else {
      btnStart.disabled = true;
      btnStart.classList.remove('ready');
      btnStart.textContent = 'WAITING FOR P2...';
    }
  } else {
    btnStart.classList.add('hidden');
    btnStart.classList.remove('ready');
    btnStart.disabled = true;
  }
}

function normalizeCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').trim().slice(0, 4);
}

function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function clearConnectTimer() {
  if (connectTimer) {
    clearTimeout(connectTimer);
    connectTimer = null;
  }
}

function stopPingLoop() {
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
}

function startPingLoop() {
  stopPingLoop();
  const sendPingTick = () => {
    const now = Math.round(performance.now());
    if (coopSession.role === 'host') {
      for (const g of guests.values()) {
        if (g.eventsConn && g.eventsConn.open) {
          sendOn(g.eventsConn, { type: 'PING', ts: now });
        }
      }
    } else if (coopSession.role === 'guest' && hostEventsConn && hostEventsConn.open) {
      sendOn(hostEventsConn, { type: 'PING', ts: now });
    }
  };
  sendPingTick();
  pingTimer = setInterval(sendPingTick, PING_INTERVAL_MS);
}

function sendOn(targetConn, payload) {
  if (!targetConn || !targetConn.open) return false;
  try {
    targetConn.send(payload);
    return true;
  } catch (_) {
    return false;
  }
}

function destroyPeerAndConn() {
  clearConnectTimer();
  stopPingLoop();

  for (const g of guests.values()) {
    if (g.eventsConn) { try { g.eventsConn.close(); } catch (_) {} }
    if (g.fastConn) { try { g.fastConn.close(); } catch (_) {} }
  }
  guests.clear();

  if (hostEventsConn) { try { hostEventsConn.close(); } catch (_) {} hostEventsConn = null; }
  if (hostFastConn) { try { hostFastConn.close(); } catch (_) {} hostFastConn = null; }

  if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }

  syncSeq = 0;
  lastSyncSeq = 0;
  inputSeq = 0;
  coopSession.guestCount = 0;
  coopSession.remoteConnected = false;
  coopSession.remoteInput = { mx: 0, my: 0 };
  notifyPing(null);
}

export function disconnectCoop() {
  destroyPeerAndConn();
  coopSession.active = false;
  coopSession.role = null;
  coopSession.slot = 0;
  coopSession.roomCode = '';
  coopSession.status = 'IDLE';
  if (els) {
    els.codeDisplay.style.display = 'none';
    setRoleBadge(null);
    updateStartButton();
  }
  if (handlers.onRoleChange) handlers.onRoleChange(null);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Failed to load ' + src));
    };
    document.head.appendChild(script);
  });
}

function loadPeerJS() {
  if (typeof window !== 'undefined' && typeof window.Peer === 'function') {
    return Promise.resolve(window.Peer);
  }
  if (peerJsPromise) return peerJsPromise;

  peerJsPromise = (async () => {
    let lastErr = null;
    for (const url of PEERJS_CDNS) {
      try {
        await loadScript(url);
        if (typeof window.Peer === 'function') return window.Peer;
      } catch (err) {
        lastErr = err;
      }
    }
    peerJsPromise = null;
    throw lastErr || new Error('Could not load PeerJS library.');
  })();
  return peerJsPromise;
}

function getChannelKind(c) {
  const lbl = c && (c.label || (c.metadata && c.metadata.channel));
  return lbl === 'fast' ? 'fast' : 'events';
}

function broadcastEvents(payload) {
  let sent = false;
  for (const g of guests.values()) {
    if (g.eventsConn && g.eventsConn.open) {
      if (sendOn(g.eventsConn, payload)) sent = true;
    }
  }
  return sent;
}

// =========================================================================
// PUBLIC NETWORK APIs (CALLED BY src/main.js)
// =========================================================================
export function sendP2Input(mx, my) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return;
  const cmx = Math.max(-1, Math.min(1, Number(mx) || 0));
  const cmy = Math.max(-1, Math.min(1, Number(my) || 0));
  inputSeq++;
  const payload = {
    type: 'INPUT_P2',
    seq: inputSeq,
    mx: Math.round(cmx * 100) / 100,
    my: Math.round(cmy * 100) / 100
  };
  // Prefer unreliable low-latency "fast" channel; fall back to "events" while fast channel opens
  if (!sendOn(hostFastConn, payload)) {
    sendOn(hostEventsConn, payload);
  }
}

export function sendP2Action(action, actionSeq) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return;
  if (action !== 'act' && action !== 'toss' && action !== 'dash') return;
  const payload = { type: 'ACTION_P2', action };
  if (typeof actionSeq === 'number') payload.aq = actionSeq;
  sendOn(hostEventsConn, payload);
}

export function sendP2Toss(origin, vel, actionSeq) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return;
  const payload = {
    type: 'TOSS_RAW_P2',
    x: Math.round(origin.x * 10) / 10,
    y: Math.round(origin.y * 10) / 10,
    vx: Math.round(vel.vx * 10) / 10,
    vy: Math.round(vel.vy * 10) / 10,
    vz: Math.round(vel.vz * 10) / 10,
    fa: roundAngle(origin.fa)
  };
  if (typeof actionSeq === 'number') payload.aq = actionSeq;
  sendOn(hostEventsConn, payload);
}

export function roundAngle(a) {
  return Math.round((Number(a) || 0) * 100) / 100;
}

export function sendStateSync(state) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return;
  if (state && Array.isArray(state.c)) {
    for (const sc of state.c) {
      if (sc && Number.isFinite(sc.fa)) sc.fa = roundAngle(sc.fa);
    }
  }
  syncSeq++;
  const payload = { type: 'STATE_SYNC', seq: syncSeq, state };
  for (const g of guests.values()) {
    if (!g.helloReceived) continue;
    // Prefer unreliable low-latency "fast" channel; fall back to "events" while fast channel opens
    if (!sendOn(g.fastConn, payload)) {
      sendOn(g.eventsConn, payload);
    }
  }
}

export function sendStartGame(levelIdx) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return false;
  syncSeq = 0;
  lastSyncSeq = 0;
  for (const g of guests.values()) g.lastInputSeq = 0;
  return broadcastEvents({ type: 'START_SHIFT', levelIdx });
}

export function sendRestartShift(levelIdx) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return false;
  syncSeq = 0;
  lastSyncSeq = 0;
  coopSession.active = true;
  coopSession.status = 'PLAYING';
  coopSession.remoteInput = { mx: 0, my: 0 };
  for (const g of guests.values()) {
    g.lastInputSeq = 0;
    g.input = { mx: 0, my: 0 };
  }
  return broadcastEvents({ type: 'RESTART_SHIFT', levelIdx });
}

export function sendRequestRestart(levelIdx) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return false;
  return sendOn(hostEventsConn, { type: 'REQUEST_RESTART', levelIdx });
}

export function sendGameOver(payload) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return;
  broadcastEvents({ type: 'GAME_OVER', ...payload });
}

let raccoonEvtSeq = 0;
export function sendRaccoonEvent(evt) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return;
  raccoonEvtSeq++;
  broadcastEvents({ type: 'RACCOON_EVT', seq: raccoonEvtSeq, ...evt });
}

export function getRemoteInput(slot = 1) {
  for (const g of guests.values()) {
    if (g.slot === slot) return g.input;
  }
  return coopSession.remoteInput;
}

export function getConnectedGuestCount() {
  return countReadyGuests();
}

// =========================================================================
// HOST FLOW (ALWAYS PLAYER 1: OFELIA, UP TO 3 GUESTS IN guests Map)
// =========================================================================
function syncHostSessionMeta() {
  const ready = countReadyGuests();
  coopSession.guestCount = ready;
  coopSession.remoteConnected = ready > 0;
  if (ready === 0) {
    coopSession.remoteInput = { mx: 0, my: 0 };
    notifyPing(null);
  }
  updateStartButton();
}

function handleGuestDisconnect(guest) {
  if (!guests.has(guest.peerId)) return;
  if (guest.eventsConn) { try { guest.eventsConn.close(); } catch (_) {} guest.eventsConn = null; }
  if (guest.fastConn) { try { guest.fastConn.close(); } catch (_) {} guest.fastConn = null; }
  guests.delete(guest.peerId);

  const wasPlaying = coopSession.status === 'PLAYING';
  const prevSlot = guest.slot;
  syncHostSessionMeta();

  if (coopSession.guestCount === 0) {
    stopPingLoop();
    if (wasPlaying && handlers.onDisconnect) {
      handlers.onDisconnect('Player ' + (prevSlot + 1) + ' disconnected.');
    }
    coopSession.status = 'WAITING';
    setStatus('Player ' + (prevSlot + 1) + ' disconnected. Waiting for Player 2...', 'waiting');
  } else if (wasPlaying && handlers.onDisconnect) {
    handlers.onDisconnect('Player ' + (prevSlot + 1) + ' disconnected.');
  }
}

function handleHostIncomingMessage(guest, channelKind, msg) {
  if (!msg || typeof msg !== 'object') return;

  if (channelKind === 'fast') {
    if (msg.type === 'INPUT_P2') {
      if (typeof msg.seq === 'number') {
        if (msg.seq <= guest.lastInputSeq) return; // Drop out-of-order fast packet immediately
        guest.lastInputSeq = msg.seq;
      }
      const mx = Math.max(-1, Math.min(1, Number(msg.mx) || 0));
      const my = Math.max(-1, Math.min(1, Number(msg.my) || 0));
      guest.input.mx = mx;
      guest.input.my = my;
      if (guest.slot === 1) {
        coopSession.remoteInput.mx = mx;
        coopSession.remoteInput.my = my;
      }
    }
    return;
  }

  // Reliable "events" channel
  if (msg.type === 'HELLO_P2') {
    guest.helloReceived = true;
    coopSession.status = 'CONNECTED';
    syncHostSessionMeta();
    sendOn(guest.eventsConn, {
      type: 'HELLO_P1',
      slot: guest.slot,
      levelIdx: game.selectedLevelIdx,
      playerCount: 1 + coopSession.guestCount
    });
    setStatus('Player ' + (guest.slot + 1) + ' Connected! Tap START CO-OP when ready.', 'connected');
    startPingLoop();
    sfx.playCatch();
  } else if (msg.type === 'INPUT_P2') {
    // Fallback if fast channel isn't open yet
    if (typeof msg.seq === 'number') {
      if (msg.seq <= guest.lastInputSeq) return;
      guest.lastInputSeq = msg.seq;
    }
    const mx = Math.max(-1, Math.min(1, Number(msg.mx) || 0));
    const my = Math.max(-1, Math.min(1, Number(msg.my) || 0));
    guest.input.mx = mx;
    guest.input.my = my;
    if (guest.slot === 1) {
      coopSession.remoteInput.mx = mx;
      coopSession.remoteInput.my = my;
    }
  } else if (msg.type === 'ACTION_P2') {
    if (handlers.onRemoteAction && (msg.action === 'act' || msg.action === 'toss' || msg.action === 'dash')) {
      handlers.onRemoteAction(msg.action, guest.slot, typeof msg.aq === 'number' ? msg.aq : 0);
    }
  } else if (msg.type === 'TOSS_RAW_P2') {
    if (
      handlers.onRemoteToss &&
      Number.isFinite(msg.x) && Number.isFinite(msg.y) &&
      Number.isFinite(msg.vx) && Number.isFinite(msg.vy) && Number.isFinite(msg.vz)
    ) {
      handlers.onRemoteToss(
        { x: msg.x, y: msg.y, vx: msg.vx, vy: msg.vy, vz: msg.vz, fa: Number.isFinite(msg.fa) ? msg.fa : null },
        guest.slot,
        typeof msg.aq === 'number' ? msg.aq : 0
      );
    }
  } else if (msg.type === 'REQUEST_RESTART') {
    if (handlers.onRequestRestart) {
      handlers.onRequestRestart(Number(msg.levelIdx), guest.slot);
    }
  } else if (msg.type === 'PING') {
    sendOn(guest.eventsConn, { type: 'PONG', ts: msg.ts });
  } else if (msg.type === 'PONG' && typeof msg.ts === 'number') {
    const rtt = Math.max(0, Math.round(performance.now() - msg.ts));
    guest.pingMs = rtt;
    if (guest.slot === 1 || coopSession.pingMs === null) notifyPing(rtt);
  }
}

function bindHostConnection(incoming) {
  const peerId = incoming.peer;
  const channelKind = getChannelKind(incoming);

  let guest = guests.get(peerId);
  if (!guest) {
    if (guests.size >= MAX_GUESTS) {
      incoming.on('open', () => {
        sendOn(incoming, { type: 'ROOM_FULL' });
        setTimeout(() => { try { incoming.close(); } catch (_) {} }, 100);
      });
      return;
    }
    const slot = findAvailableSlot();
    if (slot === -1) {
      incoming.on('open', () => {
        sendOn(incoming, { type: 'ROOM_FULL' });
        setTimeout(() => { try { incoming.close(); } catch (_) {} }, 100);
      });
      return;
    }
    guest = {
      peerId,
      slot,
      eventsConn: null,
      fastConn: null,
      helloReceived: false,
      input: { mx: 0, my: 0 },
      lastInputSeq: 0,
      pingMs: null
    };
    guests.set(peerId, guest);
    setStatus('Player ' + (slot + 1) + ' joining...', 'waiting');
  }

  if (channelKind === 'fast') {
    if (guest.fastConn && guest.fastConn !== incoming) {
      try { guest.fastConn.close(); } catch (_) {}
    }
    guest.fastConn = incoming;
  } else {
    if (guest.eventsConn && guest.eventsConn !== incoming) {
      try { guest.eventsConn.close(); } catch (_) {}
    }
    guest.eventsConn = incoming;
  }

  incoming.on('data', (msg) => handleHostIncomingMessage(guest, channelKind, msg));

  const onClose = () => {
    if (channelKind === 'fast') {
      if (guest.fastConn === incoming) guest.fastConn = null;
      if (!guest.eventsConn) handleGuestDisconnect(guest);
    } else {
      if (guest.eventsConn === incoming) handleGuestDisconnect(guest);
    }
  };
  incoming.on('close', onClose);
  incoming.on('error', onClose);
}

async function createRoom(forcedCode) {
  destroyPeerAndConn();
  coopSession.role = 'host';
  coopSession.slot = 0;
  coopSession.active = false;
  coopSession.status = 'CONNECTING';
  coopSession.remoteConnected = false;

  const code = forcedCode || generateRoomCode();
  coopSession.roomCode = code;
  const { codeDisplay } = getEls();
  codeDisplay.textContent = code;
  codeDisplay.style.display = 'block';
  setRoleBadge('host');
  updateStartButton();
  setStatus('Connecting...', 'waiting');

  let PeerCtor;
  try {
    PeerCtor = await loadPeerJS();
  } catch (err) {
    coopSession.status = 'ERROR';
    setStatus('Network error loading PeerJS: ' + (err && err.message ? err.message : 'Check internet connection.'), 'error');
    return;
  }

  // Guard if user switched/closed during async CDN load
  if (coopSession.role !== 'host' || coopSession.roomCode !== code) return;

  try {
    peer = new PeerCtor(ROOM_PREFIX + code, { debug: 0, config: ICE_CONFIG });
  } catch (err) {
    coopSession.status = 'ERROR';
    setStatus('Could not start Host peer: ' + (err && err.message ? err.message : String(err)), 'error');
    return;
  }

  peer.on('open', () => {
    createRetryCount = 0;
    coopSession.status = 'WAITING';
    codeDisplay.textContent = code;
    codeDisplay.style.display = 'block';
    setStatus('Waiting for Player 2...', 'waiting');
    updateStartButton();
  });

  peer.on('connection', bindHostConnection);

  peer.on('error', (err) => {
    const errType = err && err.type ? err.type : '';
    if (errType === 'unavailable-id' && createRetryCount < 3) {
      createRetryCount++;
      createRoom();
      return;
    }
    coopSession.status = 'ERROR';
    const msg = err && err.message ? err.message : (errType || 'Connection error');
    setStatus('Host error: ' + msg, 'error');
  });

  peer.on('disconnected', () => {
    if (peer && !peer.destroyed && coopSession.role === 'host') {
      try { peer.reconnect(); } catch (_) {}
    }
  });
}

// =========================================================================
// GUEST FLOW (ALWAYS PLAYER 2+: STELLA — DUAL CHANNELS, NEVER FALLS BACK TO P1)
// =========================================================================
function handleGuestFastMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'STATE_SYNC') {
    if (typeof msg.seq === 'number') {
      if (msg.seq <= lastSyncSeq) return; // Drop out-of-order fast packet immediately
      lastSyncSeq = msg.seq;
    }
    if (handlers.onStateSync) handlers.onStateSync(msg.state);
  }
}

function handleGuestEventMessage(msg, code) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'HELLO_P1') {
    coopSession.remoteConnected = true;
    if (typeof msg.slot === 'number' && msg.slot >= 1) {
      coopSession.slot = msg.slot;
      setRoleBadge('guest');
    }
    setStatus('Connected as Player 2 (Stella) — Waiting for Host to start...', 'connected');
  } else if (msg.type === 'ROOM_FULL') {
    clearConnectTimer();
    coopSession.status = 'ERROR';
    setStatus('Room ' + code + ' is full (4/4 players).', 'error');
    destroyPeerAndConn();
  } else if (msg.type === 'START_SHIFT' || msg.type === 'START_GAME') {
    lastSyncSeq = 0;
    inputSeq = 0;
    coopSession.active = true;
    coopSession.status = 'PLAYING';
    dom.coopOverlay.classList.add('hidden');
    if (handlers.onStartService) {
      handlers.onStartService(Number(msg.levelIdx) || 0, { role: 'guest' });
    }
  } else if (msg.type === 'RESTART_SHIFT') {
    lastSyncSeq = 0;
    inputSeq = 0;
    coopSession.active = true;
    coopSession.role = 'guest';
    coopSession.status = 'PLAYING';
    dom.coopOverlay.classList.add('hidden');
    const nextIdx = Number.isFinite(Number(msg.levelIdx)) ? Number(msg.levelIdx) : game.selectedLevelIdx;
    if (handlers.onRestartShift) {
      handlers.onRestartShift(nextIdx);
    } else if (handlers.onStartService) {
      handlers.onStartService(nextIdx, { role: 'guest' });
    }
  } else if (msg.type === 'STATE_SYNC') {
    // Fallback if received on events channel before fast channel finishes opening
    handleGuestFastMessage(msg);
  } else if (msg.type === 'RACCOON_EVT') {
    if (handlers.onRaccoonEvent) handlers.onRaccoonEvent(msg);
  } else if (msg.type === 'GAME_OVER') {
    if (handlers.onGameOver) handlers.onGameOver(msg);
  } else if (msg.type === 'PING') {
    sendOn(hostEventsConn, { type: 'PONG', ts: msg.ts });
  } else if (msg.type === 'PONG' && typeof msg.ts === 'number') {
    const rtt = Math.max(0, Math.round(performance.now() - msg.ts));
    notifyPing(rtt);
  }
}

async function joinRoom() {
  const { inputCode, codeDisplay } = getEls();
  const code = normalizeCode(inputCode.value);
  inputCode.value = code;

  if (code.length !== 4) {
    setStatus('Enter a 4-character Room Code to join.', 'error');
    inputCode.focus();
    return;
  }

  destroyPeerAndConn();
  coopSession.role = 'guest';
  coopSession.slot = 1;
  coopSession.active = false;
  coopSession.roomCode = code;
  coopSession.status = 'CONNECTING';
  coopSession.remoteConnected = false;

  codeDisplay.textContent = code;
  codeDisplay.style.display = 'block';
  setRoleBadge('guest');
  updateStartButton();
  setStatus('Connecting...', 'waiting');

  let PeerCtor;
  try {
    PeerCtor = await loadPeerJS();
  } catch (err) {
    coopSession.status = 'ERROR';
    setStatus('Network error loading PeerJS: ' + (err && err.message ? err.message : 'Check internet connection.'), 'error');
    return;
  }

  if (coopSession.role !== 'guest' || coopSession.roomCode !== code) return;

  try {
    peer = new PeerCtor(undefined, { debug: 0, config: ICE_CONFIG });
  } catch (err) {
    coopSession.status = 'ERROR';
    setStatus('Could not start Guest peer: ' + (err && err.message ? err.message : String(err)), 'error');
    return;
  }

  clearConnectTimer();
  connectTimer = setTimeout(() => {
    if (coopSession.role === 'guest' && !coopSession.remoteConnected) {
      coopSession.status = 'ERROR';
      setStatus('Connection timed out for room ' + code + '. Make sure Host is waiting on Phone 1.', 'error');
      destroyPeerAndConn();
    }
  }, CONNECT_TIMEOUT_MS);

  peer.on('open', () => {
    if (coopSession.role !== 'guest') return;
    const hostId = ROOM_PREFIX + code;

    // Channel 1: Reliable ordered control/events channel
    const evConn = peer.connect(hostId, {
      label: 'events',
      reliable: true,
      serialization: 'json',
      metadata: { channel: 'events' }
    });
    hostEventsConn = evConn;

    // Channel 2: Unreliable low-latency fast state/input channel
    const faConn = peer.connect(hostId, {
      label: 'fast',
      reliable: false,
      serialization: 'json',
      metadata: { channel: 'fast' }
    });
    hostFastConn = faConn;

    evConn.on('open', () => {
      if (hostEventsConn !== evConn) return;
      clearConnectTimer();
      coopSession.remoteConnected = true;
      coopSession.status = 'CONNECTED';
      setStatus('Connected as Player 2 (Stella) — Waiting for Host to start...', 'connected');
      sendOn(evConn, { type: 'HELLO_P2' });
      startPingLoop();
      sfx.playCatch();
    });

    evConn.on('data', (msg) => handleGuestEventMessage(msg, code));
    faConn.on('data', (msg) => handleGuestFastMessage(msg));

    const handleClose = () => {
      if (hostEventsConn !== evConn) return;
      clearConnectTimer();
      stopPingLoop();
      hostEventsConn = null;
      if (hostFastConn) { try { hostFastConn.close(); } catch (_) {} hostFastConn = null; }
      const wasPlaying = coopSession.status === 'PLAYING';
      coopSession.remoteConnected = false;
      coopSession.active = false;
      coopSession.status = 'ERROR';
      notifyPing(null);
      setStatus('Disconnected from Host.', 'error');
      if (wasPlaying && handlers.onDisconnect) {
        handlers.onDisconnect('Disconnected from Host.');
      }
    };
    evConn.on('close', handleClose);
    evConn.on('error', (err) => {
      clearConnectTimer();
      coopSession.status = 'ERROR';
      setStatus('Connection error: ' + (err && err.message ? err.message : 'Unable to reach Host.'), 'error');
    });
    faConn.on('close', () => {
      if (hostFastConn === faConn) hostFastConn = null;
    });
    faConn.on('error', () => {
      if (hostFastConn === faConn) hostFastConn = null;
    });
  });

  peer.on('error', (err) => {
    clearConnectTimer();
    coopSession.status = 'ERROR';
    const errType = err && err.type ? err.type : '';
    if (errType === 'peer-unavailable') {
      setStatus('Room ' + code + ' not found. Check the code on Phone 1.', 'error');
    } else {
      setStatus('Join error: ' + (err && err.message ? err.message : (errType || 'Connection failed.')), 'error');
    }
  });
}

function hostStartGame() {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return;
  sfx.unlock();
  coopSession.active = true;
  coopSession.status = 'PLAYING';
  sendStartGame(game.selectedLevelIdx);
  dom.coopOverlay.classList.add('hidden');
  if (handlers.onStartService) {
    handlers.onStartService(game.selectedLevelIdx, { role: 'host' });
  }
}

// =========================================================================
// OPEN MODAL & INIT
// =========================================================================
export function openCoopModal(startServiceFn, extraHandlers) {
  handlers.onStartService = startServiceFn;
  if (extraHandlers && typeof extraHandlers === 'object') {
    handlers = { ...handlers, ...extraHandlers };
  }

  if (!initialized) {
    initialized = true;
    const { btnClose, btnCreate, btnJoin, btnStart, inputCode } = getEls();

    btnClose.addEventListener('click', () => {
      dom.coopOverlay.classList.add('hidden');
      // If user closed modal before starting/connecting, clear stale role so solo mode stays clean
      if (!coopSession.active && !coopSession.remoteConnected && game.state !== 'PLAYING') {
        disconnectCoop();
      }
    });

    btnCreate.addEventListener('click', () => {
      sfx.unlock();
      createRetryCount = 0;
      createRoom();
    });

    inputCode.addEventListener('input', () => {
      const norm = normalizeCode(inputCode.value);
      if (inputCode.value !== norm) inputCode.value = norm;
    });

    inputCode.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sfx.unlock();
        joinRoom();
      }
    });

    btnJoin.addEventListener('click', () => {
      sfx.unlock();
      joinRoom();
    });

    btnStart.addEventListener('click', hostStartGame);
  }

  sfx.unlock();
  setRoleBadge(coopSession.role);
  updateStartButton();
  dom.coopOverlay.classList.remove('hidden');
}
