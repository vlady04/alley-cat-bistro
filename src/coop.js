import { sfx } from './audio.js';
import { dom, game } from './state.js';

let initialized = false;
let onStartService = null;

// =========================================================================
// 2-PHONE CO-OP ROOM CODE MODAL (LAZY-LOADED)
// =========================================================================
export function openCoopModal(startServiceFn) {
  onStartService = startServiceFn;
  if (!initialized) {
    initialized = true;
    document.getElementById('btn-close-coop').addEventListener('click', () => {
      dom.coopOverlay.classList.add('hidden');
    });
    document.getElementById('btn-create-room').addEventListener('click', () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      let code = '';
      for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
      const box = document.getElementById('coop-code-display');
      box.textContent = code;
      box.style.display = 'block';
      document.getElementById('coop-status').textContent = 'Room ' + code + ' ready! Share with Phone 2 (P2: Biscuit).';
    });
    document.getElementById('btn-join-room').addEventListener('click', () => {
      const code = (document.getElementById('input-room-code').value || '').trim().toUpperCase();
      if (code.length !== 4) {
        document.getElementById('coop-status').textContent = 'Enter a 4-letter Room Code to join.';
        return;
      }
      document.getElementById('coop-status').textContent = 'Joined Room ' + code + ' as Biscuit (Black Cat)!';
      setTimeout(() => {
        dom.coopOverlay.classList.add('hidden');
        if (game.state !== 'PLAYING' && onStartService) onStartService(game.selectedLevelIdx);
      }, 600);
    });
  }
  sfx.unlock();
  dom.coopOverlay.classList.remove('hidden');
}
