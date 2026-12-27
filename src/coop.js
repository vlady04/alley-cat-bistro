import { sfx } from './audio.js';
import { dom, game } from './state.js';

// =========================================================================
// 2-PHONE CO-OP NETWORKING (LAZY-LOADED PEERJS • HOST = P1, GUEST = P2)
// =========================================================================
const ROOM_PREFIX = 'acb-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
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
const CONNECT_TIMEOUT_MS = 12000;

let initialized = false;
let peerJsPromise = null;
let peer = null;
let conn = null;
let connectTimer = null;
let createRetryCount = 0;

let handlers = {
  onStartService: null,
  onRemoteAction: null,
  onRemoteTossTarget: null,
  onStateSync: null,
  onGameOver: null,
  onRestartShift: null,
  onRequestRestart: null,
  onDisconnect: null,
  onRoleChange: null
};

export const coopSession = {
  active: false,         // true when in an active co-op shift (PLAYING / SUMMARY)
  role: null,            // 'host' (P1 Ofelia) | 'guest' (P2 Stella) | null
  roomCode: '',
  status: 'IDLE',        // IDLE | CONNECTING | WAITING | CONNECTED | PLAYING | ERROR
  remoteConnected: false,
  remoteInput: { mx: 0, my: 0 }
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
    roleBadge.textContent = 'YOU ARE PLAYER 2 • STELLA (BLACK CAT)';
    roleBadge.className = 'coop-role-badge role-guest';
  } else {
    roleBadge.textContent = '';
    roleBadge.className = 'coop-role-badge hidden';
  }
  if (handlers.onRoleChange) handlers.onRoleChange(role);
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

function destroyPeerAndConn() {
  clearConnectTimer();
  if (conn) {
    try { conn.close(); } catch (_) {}
    conn = null;
  }
  if (peer) {
    try { peer.destroy(); } catch (_) {}
    peer = null;
  }
  coopSession.remoteConnected = false;
  coopSession.remoteInput = { mx: 0, my: 0 };
}

export function disconnectCoop() {
  destroyPeerAndConn();
  coopSession.active = false;
  coopSession.role = null;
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

function sendMsg(payload) {
  if (!conn || !conn.open) return false;
  try {
    conn.send(payload);
    return true;
  } catch (_) {
    return false;
  }
}

// Public network APIs called by src/main.js
export function sendP2Input(mx, my) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return;
  const cmx = Math.max(-1, Math.min(1, Number(mx) || 0));
  const cmy = Math.max(-1, Math.min(1, Number(my) || 0));
  sendMsg({ type: 'INPUT_P2', mx: Math.round(cmx * 100) / 100, my: Math.round(cmy * 100) / 100 });
}

export function sendP2Action(action) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return;
  if (action !== 'act' && action !== 'toss' && action !== 'dash') return;
  sendMsg({ type: 'ACTION_P2', action });
}

export function sendP2TossTarget(tx, ty) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return;
  sendMsg({ type: 'TOSS_TARGET_P2', tx: Math.round(tx), ty: Math.round(ty) });
}

let syncSeq = 0;
let lastSyncSeq = 0;

export function sendStateSync(state) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return;
  syncSeq++;
  sendMsg({ type: 'STATE_SYNC', seq: syncSeq, state });
}

export function sendStartGame(levelIdx) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return false;
  syncSeq = 0;
  lastSyncSeq = 0;
  return sendMsg({ type: 'START_GAME', levelIdx });
}

export function sendRestartShift(levelIdx) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return false;
  syncSeq = 0;
  lastSyncSeq = 0;
  coopSession.active = true;
  coopSession.status = 'PLAYING';
  coopSession.remoteInput = { mx: 0, my: 0 };
  return sendMsg({ type: 'RESTART_SHIFT', levelIdx });
}

export function sendRequestRestart(levelIdx) {
  if (coopSession.role !== 'guest' || !coopSession.remoteConnected) return false;
  return sendMsg({ type: 'REQUEST_RESTART', levelIdx });
}

export function sendGameOver(payload) {
  if (coopSession.role !== 'host' || !coopSession.remoteConnected) return;
  sendMsg({ type: 'GAME_OVER', ...payload });
}

export function getRemoteInput() {
  return coopSession.remoteInput;
}

// =========================================================================
// HOST FLOW (ALWAYS PLAYER 1: OFELIA)
// =========================================================================
function bindHostConnection(incoming) {
  // Strictly allow only one Player 2
  if (conn && conn.open && incoming !== conn) {
    incoming.on('open', () => {
      try { incoming.send({ type: 'ROOM_FULL' }); } catch (_) {}
      setTimeout(() => { try { incoming.close(); } catch (_) {} }, 100);
    });
    return;
  }

  conn = incoming;
  setStatus('Player 2 joining...', 'waiting');

  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'HELLO_P2') {
      coopSession.remoteConnected = true;
      coopSession.status = 'CONNECTED';
      setStatus('Player 2 Connected! Tap START CO-OP when ready.', 'connected');
      updateStartButton();
      sendMsg({ type: 'HELLO_P1', levelIdx: game.selectedLevelIdx });
      sfx.playCatch();
    } else if (msg.type === 'INPUT_P2') {
      coopSession.remoteInput.mx = Math.max(-1, Math.min(1, Number(msg.mx) || 0));
      coopSession.remoteInput.my = Math.max(-1, Math.min(1, Number(msg.my) || 0));
    } else if (msg.type === 'ACTION_P2') {
      if (handlers.onRemoteAction && (msg.action === 'act' || msg.action === 'toss' || msg.action === 'dash')) {
        handlers.onRemoteAction(msg.action);
      }
    } else if (msg.type === 'TOSS_TARGET_P2') {
      if (handlers.onRemoteTossTarget && Number.isFinite(msg.tx) && Number.isFinite(msg.ty)) {
        handlers.onRemoteTossTarget(msg.tx, msg.ty);
      }
    } else if (msg.type === 'REQUEST_RESTART') {
      if (handlers.onRequestRestart) {
        handlers.onRequestRestart(Number(msg.levelIdx));
      }
    }
  });

  const handleClose = () => {
    if (conn !== incoming) return;
    conn = null;
    coopSession.remoteConnected = false;
    coopSession.remoteInput = { mx: 0, my: 0 };
    if (coopSession.status === 'PLAYING') {
      if (handlers.onDisconnect) handlers.onDisconnect('Player 2 disconnected.');
    }
    coopSession.status = 'WAITING';
    setStatus('Player 2 disconnected. Waiting for Player 2...', 'waiting');
    updateStartButton();
  };
  conn.on('close', handleClose);
  conn.on('error', handleClose);
}

async function createRoom(forcedCode) {
  destroyPeerAndConn();
  coopSession.role = 'host';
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
// GUEST FLOW (ALWAYS PLAYER 2: STELLA — NEVER FALLS BACK TO P1)
// =========================================================================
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
    const outgoing = peer.connect(ROOM_PREFIX + code, { reliable: true, serialization: 'json' });
    conn = outgoing;

    outgoing.on('open', () => {
      if (conn !== outgoing) return;
      clearConnectTimer();
      coopSession.remoteConnected = true;
      coopSession.status = 'CONNECTED';
      setStatus('Connected as Player 2 (Stella) — Waiting for Host to start...', 'connected');
      outgoing.send({ type: 'HELLO_P2' });
      sfx.playCatch();
    });

    outgoing.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'HELLO_P1') {
        coopSession.remoteConnected = true;
        setStatus('Connected as Player 2 (Stella) — Waiting for Host to start...', 'connected');
      } else if (msg.type === 'ROOM_FULL') {
        clearConnectTimer();
        coopSession.status = 'ERROR';
        setStatus('Room ' + code + ' is full (Player 2 already connected).', 'error');
        destroyPeerAndConn();
      } else if (msg.type === 'START_GAME') {
        lastSyncSeq = 0;
        coopSession.active = true;
        coopSession.status = 'PLAYING';
        dom.coopOverlay.classList.add('hidden');
        if (handlers.onStartService) {
          handlers.onStartService(Number(msg.levelIdx) || 0, { role: 'guest' });
        }
      } else if (msg.type === 'RESTART_SHIFT') {
        lastSyncSeq = 0;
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
        if (typeof msg.seq === 'number') {
          if (msg.seq <= lastSyncSeq) return;
          lastSyncSeq = msg.seq;
        }
        if (handlers.onStateSync) handlers.onStateSync(msg.state);
      } else if (msg.type === 'GAME_OVER') {
        if (handlers.onGameOver) handlers.onGameOver(msg);
      }
    });

    const handleClose = () => {
      if (conn !== outgoing) return;
      clearConnectTimer();
      conn = null;
      const wasPlaying = coopSession.status === 'PLAYING';
      coopSession.remoteConnected = false;
      coopSession.active = false;
      coopSession.status = 'ERROR';
      setStatus('Disconnected from Host.', 'error');
      if (wasPlaying && handlers.onDisconnect) {
        handlers.onDisconnect('Disconnected from Host.');
      }
    };
    outgoing.on('close', handleClose);
    outgoing.on('error', (err) => {
      clearConnectTimer();
      coopSession.status = 'ERROR';
      setStatus('Connection error: ' + (err && err.message ? err.message : 'Unable to reach Host.'), 'error');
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
