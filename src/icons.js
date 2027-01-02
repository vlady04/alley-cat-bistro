// =========================================================================
// CUSTOM 24x24 INLINE SVG ICONS (IDENTICAL ON ANDROID CHROME & IPHONE SAFARI)
// Warm 2.5D rooftop palette with clean dark outlines matching src/cats.js
// =========================================================================
const INK = '#231715';

const ICON_BODY = {
  // Ingredients & Finished Recipes
  salmon_raw:
    '<ellipse cx="12" cy="12.5" rx="9" ry="6.2" fill="#fb7185" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<path d="M6.5 9.2 L9 15.8 M11 7.6 L13.5 17.2 M15.5 8.8 L17.8 15.4" stroke="#fff1f2" stroke-width="1.7" stroke-linecap="round"/>',

  salmon_sliced:
    '<rect x="3.5" y="9" width="8.5" height="6" rx="2.5" transform="rotate(-12 7.5 12)" fill="#fb7185" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<rect x="11" y="9.5" width="9" height="6" rx="2.5" transform="rotate(10 15.5 12.5)" fill="#f43f5e" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M6 10.5 L7.5 14 M13.8 10.5 L15.5 14.5 M16.8 11 L18 14.2" stroke="#ffe4e6" stroke-width="1.3" stroke-linecap="round"/>',

  salmon_grilled:
    '<ellipse cx="12" cy="12.5" rx="9.2" ry="6.2" fill="#ea580c" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<ellipse cx="12" cy="11.5" rx="7.6" ry="4.4" fill="#fb923c"/>' +
    '<path d="M7.5 9 L9.8 15.2 M11.5 8.2 L13.8 15.6 M15.5 9.2 L17.4 14.6" stroke="#431407" stroke-width="1.6" stroke-linecap="round"/>',

  tuna_raw:
    '<path d="M19.5 12 L22 8.5 L21.8 15.5 Z" fill="#3b82f6" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<ellipse cx="11.2" cy="12" rx="8.2" ry="5.2" fill="#38bdf8" stroke="' + INK + '" stroke-width="1.7"/>' +
    '<path d="M5 10.5 Q11 7.5 17 10.5" fill="none" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round"/>' +
    '<circle cx="7.2" cy="11.4" r="1.2" fill="' + INK + '"/>',

  tuna_diced:
    '<rect x="4" y="10.5" width="7" height="7" rx="1.8" fill="#f43f5e" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<rect x="12" y="11" width="7.2" height="6.8" rx="1.8" fill="#fb7185" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<rect x="8.2" y="5.5" width="7.2" height="6.8" rx="1.8" fill="#e11d48" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<circle cx="10.4" cy="7.6" r="1" fill="#ffe4e6"/>',

  herb:
    '<path d="M12 20 C12 15 12 12 12 7" stroke="#15803d" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M12 14 C7 14 4.5 10 5.5 6.5 C9 6.5 12 9 12 14 Z" fill="#4ade80" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M12 12 C16.8 11.8 19.5 8.5 18.5 5 C15 5 12.2 7.6 12 12 Z" fill="#22c55e" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M12 18 C8.5 17.8 6.5 15.8 7 13.5 C9.5 13.5 11.5 15.2 12 18 Z" fill="#86efac" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/>',

  tartare_ready:
    '<ellipse cx="12" cy="14.5" rx="9" ry="5" fill="#fffaf0" stroke="' + INK + '" stroke-width="1.7"/>' +
    '<path d="M6.5 14 C6.5 9.2 9 7.8 12 7.8 C15 7.8 17.5 9.2 17.5 14 Z" fill="#fb7185" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M12 8.2 C9.5 5.2 7.5 5.5 8 7.8 C10 8.5 11.5 8.5 12 8.2 Z" fill="#4ade80" stroke="' + INK + '" stroke-width="1.2"/>' +
    '<path d="M12 8.2 C14.5 5.2 16.5 5.5 16 7.8 C14 8.5 12.5 8.5 12 8.2 Z" fill="#22c55e" stroke="' + INK + '" stroke-width="1.2"/>',

  burnt:
    '<circle cx="9.5" cy="13.5" r="5" fill="#3f3f46" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<circle cx="14.8" cy="12" r="5.2" fill="#52525b" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<circle cx="12" cy="8.5" r="4" fill="#27272a" stroke="' + INK + '" stroke-width="1.4"/>',

  milk_cup:
    '<rect x="9.5" y="3" width="5" height="2.8" rx="1.1" fill="#38bdf8" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<path d="M9.7 5.8 L14.3 5.8 L16.2 9.6 L16.2 18.8 Q16.2 20.6 14.3 20.6 L9.7 20.6 Q7.8 20.6 7.8 18.8 L7.8 9.6 Z" fill="#fffdf7" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<rect x="8.2" y="12" width="7.6" height="4.8" fill="#bae6fd"/>' +
    '<path d="M8.1 12 L15.9 12 M8.1 16.8 L15.9 16.8" stroke="#0ea5e9" stroke-width="1.1"/>' +
    '<path d="M10.1 10.1 L10.1 18.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>',

  milk_warm:
    '<path d="M7 5.4 Q5.9 3.6 7.1 2 M17 5.4 Q18.1 3.6 16.9 2" fill="none" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/>' +
    '<rect x="9.5" y="3.8" width="5" height="2.8" rx="1.1" fill="#0ea5e9" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<path d="M9.7 6.6 L14.3 6.6 L16.2 10.2 L16.2 19 Q16.2 20.8 14.3 20.8 L9.7 20.8 Q7.8 20.8 7.8 19 L7.8 10.2 Z" fill="#fffbeb" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<rect x="8.2" y="12.4" width="7.6" height="4.6" fill="#fde68a"/>' +
    '<path d="M8.1 12.4 L15.9 12.4 M8.1 17 L15.9 17" stroke="#f59e0b" stroke-width="1.1"/>' +
    '<path d="M10.1 10.7 L10.1 18.7" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.9"/>',

  plate_clean:
    '<circle cx="12" cy="12" r="9" fill="#ffffff" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<circle cx="12" cy="12" r="6" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>' +
    '<path d="M8.5 8.5 A5.2 5.2 0 0 1 13 6.8" fill="none" stroke="#e2e8f0" stroke-width="1.3" stroke-linecap="round"/>',

  plate_dirty:
    '<circle cx="12" cy="12" r="9" fill="#e7e5e4" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<circle cx="10.2" cy="11" r="2.8" fill="#a16207" opacity="0.65"/>' +
    '<circle cx="14.5" cy="13.8" r="2.2" fill="#b45309" opacity="0.6"/>',

  plate_tuna:
    '<circle cx="12" cy="12" r="9" fill="#ffffff" stroke="' + INK + '" stroke-width="1.7"/>' +
    '<rect x="7.5" y="9" width="4.8" height="4.8" rx="1.2" fill="#f43f5e" stroke="' + INK + '" stroke-width="1.2"/>' +
    '<rect x="11.8" y="10.5" width="4.8" height="4.6" rx="1.2" fill="#fb7185" stroke="' + INK + '" stroke-width="1.2"/>',

  plate_herb:
    '<circle cx="12" cy="12" r="9" fill="#ffffff" stroke="' + INK + '" stroke-width="1.7"/>' +
    '<path d="M12 15.5 C8.5 14.5 7 11.5 8.5 8.5 C11 8.5 12 11 12 15.5 Z" fill="#4ade80" stroke="' + INK + '" stroke-width="1.2"/>' +
    '<path d="M12 15.5 C15.5 14.5 17 11.5 15.5 8.5 C13 8.5 12 11 12 15.5 Z" fill="#22c55e" stroke="' + INK + '" stroke-width="1.2"/>',

  plate_salmon:
    '<circle cx="12" cy="12.5" r="9.2" fill="#fffaf0" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<ellipse cx="12" cy="12.5" rx="6.4" ry="4.1" fill="#fb923c" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<path d="M9.5 10.2 L10.8 14.8 M12.8 9.9 L14 15" stroke="#7c2d12" stroke-width="1.4" stroke-linecap="round"/>',

  plate_tartare:
    '<circle cx="12" cy="12.5" r="9.2" fill="#fffaf0" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<path d="M6.8 14.2 C6.8 9.5 9.2 8.2 12 8.2 C14.8 8.2 17.2 9.5 17.2 14.2 Z" fill="#fb7185" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<path d="M12 8.5 C10 6 8.2 6.2 8.6 8.2 C10.4 8.8 11.4 8.8 12 8.5 Z" fill="#4ade80" stroke="' + INK + '" stroke-width="1.1"/>' +
    '<path d="M12 8.5 C14 6 15.8 6.2 15.4 8.2 C13.6 8.8 12.6 8.8 12 8.5 Z" fill="#22c55e" stroke="' + INK + '" stroke-width="1.1"/>',

  // Actions & Stations
  chop:
    '<path d="M4 17.5 L15.5 6 L19.5 10 L8 20 Z" fill="#e2e8f0" stroke="' + INK + '" stroke-width="1.7" stroke-linejoin="round"/>' +
    '<path d="M15.5 6 L18.5 3 C19.5 2.5 21 4 20.5 5 L17.5 8 Z" fill="#b45309" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M4 17.5 L12.5 9" stroke="#f8fafc" stroke-width="1.2" stroke-linecap="round"/>',

  cook:
    '<path d="M12 3 C15 7.2 18.5 9.5 18.5 14 C18.5 17.8 15.6 20.8 12 20.8 C8.4 20.8 5.5 17.8 5.5 14 C5.5 10.6 7.8 8.4 9.2 6.8 C9.4 9 10.6 9.8 11.4 8.2 C12.2 6.4 11.8 4.4 12 3 Z" fill="#f97316" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M12 11.2 C13.8 13.2 15 14.4 15 16.2 C15 17.9 13.7 19.2 12 19.2 C10.3 19.2 9 17.9 9 16.2 C9 14.6 10.6 13 12 11.2 Z" fill="#fde047"/>',

  grill:
    '<path d="M12 3 C15 7.2 18.5 9.5 18.5 14 C18.5 17.8 15.6 20.8 12 20.8 C8.4 20.8 5.5 17.8 5.5 14 C5.5 10.6 7.8 8.4 9.2 6.8 C9.4 9 10.6 9.8 11.4 8.2 C12.2 6.4 11.8 4.4 12 3 Z" fill="#f97316" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M12 11.2 C13.8 13.2 15 14.4 15 16.2 C15 17.9 13.7 19.2 12 19.2 C10.3 19.2 9 17.9 9 16.2 C9 14.6 10.6 13 12 11.2 Z" fill="#fde047"/>',

  steam:
    '<circle cx="12" cy="12" r="10.2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8"/>' +
    '<path d="M8.2 16.8 C6.8 14.5 9.6 12 8.2 9.4 C7.5 8.1 7.9 7.2 8.5 6.6" fill="none" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M12 17.2 C10.6 14.8 13.4 12 12 9.2 C11.3 7.9 11.7 6.9 12.3 6.2" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>' +
    '<path d="M15.8 16.8 C14.4 14.5 17.2 12 15.8 9.4 C15.1 8.1 15.5 7.2 16.1 6.6" fill="none" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>',

  plate:
    '<circle cx="12" cy="12" r="9" fill="#ffffff" stroke="' + INK + '" stroke-width="1.8"/>' +
    '<circle cx="12" cy="12" r="5.8" fill="none" stroke="#94a3b8" stroke-width="1.4"/>',

  serve:
    '<path d="M4.5 16.5 A7.5 7.5 0 0 1 19.5 16.5 Z" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.7" stroke-linejoin="round"/>' +
    '<rect x="3" y="16.5" width="18" height="3" rx="1.5" fill="#d97706" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<circle cx="12" cy="7.5" r="1.7" fill="#fef08a" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<path d="M8.5 12 A4.2 4.2 0 0 1 12 10.6" fill="none" stroke="#fffbeb" stroke-width="1.4" stroke-linecap="round"/>',

  dash:
    '<path d="M4 9 H14.5 A2.5 2.5 0 1 0 12.2 6.5" fill="none" stroke="#2dd4bf" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M3 13 H17.5 A2.5 2.5 0 1 1 15.2 15.5" fill="none" stroke="#99f6e4" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M7 17 H12" fill="none" stroke="#5eead4" stroke-width="2.1" stroke-linecap="round"/>',

  toss:
    '<path d="M4.5 17 C6.5 7.5 13.5 5 18.5 11" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="2.5 2.5"/>' +
    '<polyline points="15.2,11.6 19,11.6 18.4,7.8" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="4.8" cy="17.2" r="2.6" fill="#fb7185" stroke="' + INK + '" stroke-width="1.3"/>',

  act:
    '<ellipse cx="12" cy="14.5" rx="4.6" ry="3.8" fill="#fcd34d" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<circle cx="7.2" cy="9.6" r="2" fill="#fcd34d" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<circle cx="10.4" cy="7.1" r="2" fill="#fcd34d" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<circle cx="13.9" cy="7.1" r="2" fill="#fcd34d" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<circle cx="17" cy="9.6" r="2" fill="#fcd34d" stroke="' + INK + '" stroke-width="1.4"/>',

  // HUD & Menu Icons
  star:
    '<path d="M12 2.8 L14.8 8.6 L21.2 9.5 L16.6 14 L17.7 20.4 L12 17.4 L6.3 20.4 L7.4 14 L2.8 9.5 L9.2 8.6 Z" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>',

  starEmpty:
    '<path d="M12 2.8 L14.8 8.6 L21.2 9.5 L16.6 14 L17.7 20.4 L12 17.4 L6.3 20.4 L7.4 14 L2.8 9.5 L9.2 8.6 Z" fill="rgba(255,249,240,0.12)" stroke="rgba(252,211,77,0.48)" stroke-width="1.6" stroke-linejoin="round"/>',

  coin:
    '<circle cx="12" cy="12" r="8.6" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.7"/>' +
    '<circle cx="12" cy="12" r="5.6" fill="#fde047" stroke="#b45309" stroke-width="1.2"/>' +
    '<path d="M12 8.6 V15.4 M13.8 10 C13.2 9.2 10.6 9.2 10.5 10.6 C10.4 12 13.7 11.7 13.6 13.4 C13.5 14.8 10.8 14.8 10.2 14" fill="none" stroke="#92400e" stroke-width="1.35" stroke-linecap="round"/>',

  timer:
    '<circle cx="12" cy="13" r="7.8" fill="#1e293b" stroke="#fde68a" stroke-width="1.8"/>' +
    '<path d="M9.5 3.5 H14.5 M12 3.5 V5.2" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M12 9 V13 L14.8 14.8" fill="none" stroke="#fcd34d" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',

  streak:
    '<path d="M12 2.8 C15.2 6.8 18.8 9.5 18.8 14 C18.8 18 15.8 21 12 21 C8.2 21 5.2 18 5.2 14 C5.2 10.8 7.5 8.5 9.2 6.6 C9.4 9 10.8 9.6 11.4 8 C12 6.4 11.8 4.4 12 2.8 Z" fill="#f97316" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M12 11 C14 13.2 15 14.6 15 16.4 C15 18.2 13.7 19.5 12 19.5 C10.3 19.5 9 18.2 9 16.4 C9 14.6 10.4 12.8 12 11 Z" fill="#fef08a"/>',

  fever:
    '<path d="M12 2.5 C15.5 6.8 19 9.5 19 14 C19 18 15.9 21 12 21 C8.1 21 5 18 5 14 C5 10.8 7.4 8.5 9 6.6 C9.4 9 10.8 9.6 11.4 8 C12 6.4 11.8 4.2 12 2.5 Z" fill="#ef4444" stroke="#fef08a" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M12 10.5 C14.2 13 15.2 14.5 15.2 16.5 C15.2 18.3 13.8 19.6 12 19.6 C10.2 19.6 8.8 18.3 8.8 16.5 C8.8 14.5 10.2 12.6 12 10.5 Z" fill="#fde047"/>',

  wind:
    '<path d="M3.5 9 H14.5 A2.6 2.6 0 1 0 12.2 6.2" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M3.5 13 H18 A2.5 2.5 0 1 1 15.8 15.5" fill="none" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M6.5 17 H12" fill="none" stroke="#fcd34d" stroke-width="2" stroke-linecap="round"/>',

  rain:
    '<path d="M7.5 13.5 H17 A3.5 3.5 0 0 0 16.5 6.5 A4.6 4.6 0 0 0 7.8 5.2 A3.8 3.8 0 0 0 7.5 13.5 Z" fill="#94a3b8" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M8.5 16.5 L7.2 20 M12.5 16.5 L11.2 20 M16.5 16.5 L15.2 20" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>',

  fullscreen:
    '<polyline points="15 4 20 4 20 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="9 20 4 20 4 15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="20 15 20 20 15 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="4 9 4 4 9 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',

  fullscreenExit:
    '<polyline points="4 14 10 14 10 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="20 10 14 10 14 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="14 20 14 14 20 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="10 4 10 10 4 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',

  swap:
    '<path d="M5 9 H18 M14.5 5.5 L18 9 L14.5 12.5" fill="none" stroke="#c4b5fd" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M19 15 H6 M9.5 11.5 L6 15 L9.5 18.5" fill="none" stroke="#fde68a" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',

  coop:
    '<rect x="3.5" y="4.5" width="8.5" height="15" rx="2.2" fill="#f59e0b" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<rect x="12" y="4.5" width="8.5" height="15" rx="2.2" fill="#14b8a6" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<circle cx="7.7" cy="16.8" r="0.9" fill="#fffbeb"/>' +
    '<circle cx="16.2" cy="16.8" r="0.9" fill="#ccfbf1"/>',

  soundOn:
    '<path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="#fef3c7" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M16 9 A4.2 4.2 0 0 1 16 15 M18.4 6.5 A7.8 7.8 0 0 1 18.4 17.5" fill="none" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>',

  soundOff:
    '<path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="#94a3b8" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M16 9.5 L20.5 14.5 M20.5 9.5 L16 14.5" stroke="#f87171" stroke-width="2.1" stroke-linecap="round"/>',

  menu:
    '<path d="M4.5 7 H19.5 M4.5 12 H19.5 M4.5 17 H19.5" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',

  controls:
    '<rect x="3" y="7" width="18" height="11" rx="4.5" fill="#312e81" stroke="#fcd34d" stroke-width="1.6"/>' +
    '<path d="M8 10.5 V14.5 M6 12.5 H10" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="15.2" cy="11.4" r="1.2" fill="#2dd4bf"/>' +
    '<circle cx="17.6" cy="13.6" r="1.2" fill="#fb7185"/>',

  roomba:
    '<circle cx="12" cy="12" r="8.8" fill="#334155" stroke="' + INK + '" stroke-width="1.7"/>' +
    '<circle cx="12" cy="12" r="5.6" fill="#0f172a" stroke="#f59e0b" stroke-width="1.4"/>' +
    '<circle cx="16.2" cy="12" r="1.4" fill="#38bdf8"/>',

  crown:
    '<path d="M3.5 18 L5.2 7.5 L10 12 L12 6 L14 12 L18.8 7.5 L20.5 18 Z" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<circle cx="5.2" cy="6.8" r="1.2" fill="#fef08a"/>' +
    '<circle cx="12" cy="5.2" r="1.3" fill="#fef08a"/>' +
    '<circle cx="18.8" cy="6.8" r="1.2" fill="#fef08a"/>',

  laser:
    '<circle cx="12" cy="12" r="7.5" fill="rgba(239,68,68,0.35)"/>' +
    '<circle cx="12" cy="12" r="4.6" fill="#ef4444" stroke="#ffffff" stroke-width="1.4"/>' +
    '<circle cx="10.8" cy="10.8" r="1.4" fill="#ffffff"/>',

  raccoon:
    '<path d="M4.5 10 L4 4.5 L9 7.5 Z M19.5 10 L20 4.5 L15 7.5 Z" fill="#6b7280" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<ellipse cx="12" cy="13.5" rx="8.5" ry="6.8" fill="#9ca3af" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<ellipse cx="8.5" cy="12.5" rx="3.3" ry="2.2" fill="#1f2937"/>' +
    '<ellipse cx="15.5" cy="12.5" rx="3.3" ry="2.2" fill="#1f2937"/>' +
    '<circle cx="8.6" cy="12.5" r="1.1" fill="#fbbf24"/>' +
    '<circle cx="15.4" cy="12.5" r="1.1" fill="#fbbf24"/>' +
    '<circle cx="12" cy="16" r="1.3" fill="#1f2937"/>',

  cat:
    '<path d="M5 11 L4.5 4.5 L10 8 Z M19 11 L19.5 4.5 L14 8 Z" fill="#f59e0b" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<ellipse cx="12" cy="13.5" rx="8" ry="6.5" fill="#fff8ee" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<circle cx="9" cy="13" r="1.4" fill="' + INK + '"/>' +
    '<circle cx="15" cy="13" r="1.4" fill="' + INK + '"/>' +
    '<polygon points="10.8,15 13.2,15 12,16.4" fill="#f497a9"/>',

  signal:
    '<circle cx="12" cy="17.5" r="2" fill="#38bdf8"/>' +
    '<path d="M7.8 14 A6 6 0 0 1 16.2 14 M4.6 10.5 A10.5 10.5 0 0 1 19.4 10.5" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>',

  warning:
    '<path d="M12 3.8 L21 19.5 H3 Z" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M12 9.2 V14" stroke="' + INK + '" stroke-width="2.1" stroke-linecap="round"/>' +
    '<circle cx="12" cy="16.8" r="1.1" fill="' + INK + '"/>',

  sparkle:
    '<path d="M12 2.5 L14.4 9.6 L21.5 12 L14.4 14.4 L12 21.5 L9.6 14.4 L2.5 12 L9.6 9.6 Z" fill="#fde047" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/>',

  paw:
    '<ellipse cx="12" cy="15" rx="4.6" ry="3.8" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<circle cx="7.2" cy="10" r="1.9" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<circle cx="10.4" cy="7.5" r="1.9" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<circle cx="13.8" cy="7.5" r="1.9" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<circle cx="16.9" cy="10" r="1.9" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.3"/>',

  rooftop:
    '<path d="M3 20 V11 H7 V20 M7 20 V8 H13 V20 M13 20 V13 H17 V20 M17 20 V9 H21 V20" fill="#312e81" stroke="#fde68a" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<circle cx="17.5" cy="5" r="2.3" fill="#fef3c7"/>',

  // v2 Action, Fire, Equation & QoL Icons
  extinguish:
    '<rect x="8.5" y="7.5" width="7" height="12.5" rx="3" fill="#ef4444" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M12 7.5 V4.5 H16.5" fill="none" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M9 12.5 H15" stroke="#fef2f2" stroke-width="1.5"/>' +
    '<path d="M17 5.2 L20.5 3.6 M17.4 6.8 L21.2 6.8" stroke="#e0f2fe" stroke-width="1.6" stroke-linecap="round"/>',

  water:
    '<path d="M12 3.2 C12 3.2 6 10.2 6 14.5 A6 6 0 0 0 18 14.5 C18 10.2 12 3.2 12 3.2 Z" fill="#38bdf8" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M9.4 14.4 A2.8 2.8 0 0 0 11.4 17" fill="none" stroke="#e0f2fe" stroke-width="1.5" stroke-linecap="round"/>',

  plus:
    '<path d="M12 5.5 V18.5 M5.5 12 H18.5" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round"/>',

  check:
    '<polyline points="4.8,12.5 9.8,17.5 19.2,7" fill="none" stroke="#4ade80" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',

  warn_flame:
    '<path d="M12 2.8 C15 6.8 18.8 9.2 18.8 14 C18.8 18 15.8 21 12 21 C8.2 21 5.2 18 5.2 14 C5.2 10.4 7.6 8 9 6.2 C9.2 8.6 10.6 9.4 11.4 7.6 Z" fill="#ef4444" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M12 10.2 V14.6" stroke="#fef08a" stroke-width="2.1" stroke-linecap="round"/>' +
    '<circle cx="12" cy="17.6" r="1.2" fill="#fef08a"/>',

  knife:
    '<path d="M4 17.5 L15.5 6 L19.5 10 L8 20 Z" fill="#e2e8f0" stroke="' + INK + '" stroke-width="1.7" stroke-linejoin="round"/>' +
    '<path d="M15.5 6 L18.5 3 C19.5 2.5 21 4 20.5 5 L17.5 8 Z" fill="#b45309" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>',

  flame:
    '<path d="M12 3 C15 7.2 18.5 9.5 18.5 14 C18.5 17.8 15.6 20.8 12 20.8 C8.4 20.8 5.5 17.8 5.5 14 C5.5 10.6 7.8 8.4 9.2 6.8 C9.4 9 10.6 9.8 11.4 8.2 C12.2 6.4 11.8 4.4 12 3 Z" fill="#f97316" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M12 11.2 C13.8 13.2 15 14.4 15 16.2 C15 17.9 13.7 19.2 12 19.2 C10.3 19.2 9 17.9 9 16.2 C9 14.6 10.6 13 12 11.2 Z" fill="#fde047"/>',

  wash:
    '<path d="M4.5 11.5 H19.5 L18 19 H6 Z" fill="#60a5fa" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<circle cx="9.2" cy="8.2" r="2.2" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/>' +
    '<circle cx="14.6" cy="6.6" r="1.7" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/>',

  trash:
    '<rect x="6" y="7.5" width="12" height="12.5" rx="2" fill="#64748b" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M4.5 7.5 H19.5 M9 5 H15" stroke="' + INK + '" stroke-width="1.9" stroke-linecap="round"/>' +
    '<path d="M9.8 11 V16.8 M14.2 11 V16.8" stroke="#cbd5e1" stroke-width="1.4" stroke-linecap="round"/>',

  musicOn:
    '<path d="M9 17.2 V6.2 L18.5 4.2 V15.2" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="7" cy="17.5" r="2.5" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<circle cx="16.5" cy="15.5" r="2.5" fill="#fbbf24" stroke="' + INK + '" stroke-width="1.3"/>',

  musicOff:
    '<path d="M9 17.2 V6.2 L18.5 4.2 V15.2" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="7" cy="17.5" r="2.5" fill="#64748b" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<circle cx="16.5" cy="15.5" r="2.5" fill="#64748b" stroke="' + INK + '" stroke-width="1.3"/>' +
    '<path d="M4 4 L20 20" stroke="#f87171" stroke-width="2.2" stroke-linecap="round"/>',

  pause:
    '<rect x="6.2" y="5" width="4.4" height="14" rx="1.4" fill="#fef3c7" stroke="' + INK + '" stroke-width="1.5"/>' +
    '<rect x="13.4" y="5" width="4.4" height="14" rx="1.4" fill="#fef3c7" stroke="' + INK + '" stroke-width="1.5"/>',

  lock:
    '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2" fill="#94a3b8" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M8.5 10.5 V7.8 A3.5 3.5 0 0 1 15.5 7.8 V10.5" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>',

  play:
    '<polygon points="7,4.8 19,12 7,19.2" fill="#4ade80" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>',

  retry:
    '<path d="M19 12 A7 7 0 1 1 16.5 6.6" fill="none" stroke="#fde68a" stroke-width="2.3" stroke-linecap="round"/>' +
    '<polyline points="14.5,3.5 17.5,7.2 13.2,8" fill="none" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',

  book:
    '<path d="M4.5 5.5 Q12 7 12 8.2 Q12 7 19.5 5.5 V18.5 Q12 19.8 12 20.5 Q12 19.8 4.5 18.5 Z" fill="#fef3c7" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M12 8.2 V20.4" stroke="#b45309" stroke-width="1.4"/>',

  shake:
    '<rect x="7" y="5" width="10" height="14" rx="2" fill="#fde68a" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M3.5 9.5 L2 12 L3.5 14.5 M20.5 9.5 L22 12 L20.5 14.5" fill="none" stroke="#fb923c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
};

// Recipe & station aliases matching RECIPES keys in src/levels.js
ICON_BODY.salmon = ICON_BODY.plate_salmon;
ICON_BODY.tartare = ICON_BODY.plate_tartare;
ICON_BODY.milk = ICON_BODY.milk_warm;
ICON_BODY.plate_icon = ICON_BODY.plate;
ICON_BODY.extinguisher = ICON_BODY.extinguish;

export function getIconSVG(name, size = 18, extraClass = '') {
  const body = ICON_BODY[name] || ICON_BODY.sparkle;
  const cls = 'svg-ico' + (extraClass ? ' ' + extraClass : '');
  const sz = Math.round(size);
  return (
    '<span class="' + cls + '" style="width:' + sz + 'px;height:' + sz + 'px;" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" xmlns="http://www.w3.org/2000/svg">' +
    body +
    '</svg></span>'
  );
}

export function getRecipeIconSVG(recipeId, size = 18) {
  return getIconSVG(recipeId, size);
}

export function renderStarsHTML(filled, total = 3, size = 14) {
  let html = '';
  for (let i = 0; i < total; i++) {
    html += getIconSVG(i < filled ? 'star' : 'starEmpty', size, 'svg-star');
  }
  return html;
}

// =========================================================================
// CANVAS 2D OFFSCREEN ICON STAMP CACHE (ZERO PER-FRAME VECTOR OVERHEAD)
// =========================================================================
const stampCache = new Map();

export function clearIconStampCache() {
  stampCache.clear();
}

export function getIconStamp(id, size, drawFn) {
  const bucket = Math.max(16, Math.ceil(size / 8) * 8);
  const key = id + ':' + bucket;
  let entry = stampCache.get(key);
  if (entry) return entry;

  const pad = Math.ceil(bucket * 0.25);
  const dim = bucket + pad * 2;
  const c = document.createElement('canvas');
  c.width = dim;
  c.height = dim;
  const cx = c.getContext('2d');
  if (typeof drawFn === 'function') {
    drawFn(cx, dim / 2, dim / 2, bucket);
  }
  entry = { canvas: c, dim, bucket };
  stampCache.set(key, entry);
  return entry;
}

export function drawIconStamp(ctx, id, x, y, size, rot = 0, scaleVal = 1, drawFn = null) {
  if (!ctx || !id) return false;
  const entry = getIconStamp(id, size, drawFn);
  if (!entry) return false;
  const ratio = (size / entry.bucket) * (scaleVal || 1);
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (Math.abs(ratio - 1) > 0.001) ctx.scale(ratio, ratio);
  ctx.drawImage(entry.canvas, -entry.dim / 2, -entry.dim / 2);
  ctx.restore();
  return true;
}

// Shared crisp vector icon drawer for Canvas badges/extinguisher/action cues
export function drawBadgeIcon(ctx, name, cx, cy, sz) {
  const s = sz * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.2, sz * 0.08);
  if (name === 'extinguish' || name === 'extinguisher') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.roundRect(-s * 0.42, -s * 0.4, s * 0.84, s * 1.18, s * 0.26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(-s * 0.34, 0, s * 0.68, s * 0.26);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(0, -s * 0.72); ctx.lineTo(s * 0.52, -s * 0.72); ctx.stroke();
  } else if (name === 'water') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.78);
    ctx.bezierCurveTo(s * 0.62, -s * 0.06, s * 0.65, s * 0.75, 0, s * 0.75);
    ctx.bezierCurveTo(-s * 0.65, s * 0.75, -s * 0.62, -s * 0.06, 0, -s * 0.78);
    ctx.fill(); ctx.stroke();
  } else if (name === 'flame' || name === 'warn_flame') {
    ctx.fillStyle = name === 'warn_flame' ? '#ef4444' : '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.8);
    ctx.bezierCurveTo(s * 0.72, -s * 0.2, s * 0.75, s * 0.72, 0, s * 0.78);
    ctx.bezierCurveTo(-s * 0.75, s * 0.72, -s * 0.72, -s * 0.2, 0, -s * 0.8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(0, s * 0.22, s * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'knife' || name === 'chop') {
    ctx.rotate(-0.65);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.roundRect(-s * 0.72, -s * 0.22, s * 0.96, s * 0.44, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.roundRect(s * 0.24, -s * 0.16, s * 0.48, s * 0.32, 2); ctx.fill(); ctx.stroke();
  } else if (name === 'check') {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = Math.max(2, sz * 0.16);
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, 0);
    ctx.lineTo(-s * 0.12, s * 0.45);
    ctx.lineTo(s * 0.6, -s * 0.42);
    ctx.stroke();
  } else if (name === 'trash') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.roundRect(-s * 0.5, -s * 0.4, s, s * 1.1, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.62, -s * 0.4); ctx.lineTo(s * 0.62, -s * 0.4); ctx.stroke();
  } else if (name === 'steam') {
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = Math.max(1.8, sz * 0.12);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.38, s * 0.55);
      ctx.quadraticCurveTo(i * s * 0.38 - s * 0.2, 0, i * s * 0.38, -s * 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Crisp cached-ready icon drawer for floating world popups (matching src/icons.js SVGs)
export function drawPopupIcon(ctx, name, cx, cy, sz) {
  if (!name) return;
  if (name === 'extinguish' || name === 'extinguisher' || name === 'water' || name === 'flame' ||
      name === 'warn_flame' || name === 'knife' || name === 'chop' || name === 'check' ||
      name === 'trash' || name === 'steam') {
    drawBadgeIcon(ctx, name, cx, cy, sz);
    return;
  }
  const s = sz * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.3, sz * 0.09);

  if (name === 'coin') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = Math.max(1.1, sz * 0.07);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(0, s * 0.35); ctx.stroke();
  } else if (name === 'sparkle') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? s * 0.92 : s * 0.32;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (name === 'crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-s * 0.82, s * 0.55);
    ctx.lineTo(-s * 0.72, -s * 0.45);
    ctx.lineTo(-s * 0.25, s * 0.05);
    ctx.lineTo(0, -s * 0.65);
    ctx.lineTo(s * 0.25, s * 0.05);
    ctx.lineTo(s * 0.72, -s * 0.45);
    ctx.lineTo(s * 0.82, s * 0.55);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (name === 'fever') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.88);
    ctx.bezierCurveTo(s * 0.78, -s * 0.2, s * 0.82, s * 0.78, 0, s * 0.86);
    ctx.bezierCurveTo(-s * 0.82, s * 0.78, -s * 0.78, -s * 0.2, 0, -s * 0.88);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(0, s * 0.22, s * 0.34, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'plate') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.86, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1.0, sz * 0.07);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.54, 0, Math.PI * 2); ctx.stroke();
  } else if (name === 'wash') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.roundRect(-s * 0.75, -s * 0.12, s * 1.5, s * 0.82, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.42, s * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.26, -s * 0.52, s * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'roomba') {
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.84, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(s * 0.42, 0, s * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'raccoon') {
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.84, s * 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.ellipse(-s * 0.34, s * 0.05, s * 0.28, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.34, s * 0.05, s * 0.28, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(-s * 0.34, s * 0.05, s * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.34, s * 0.05, s * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'heart') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.72);
    ctx.bezierCurveTo(-s * 0.96, s * 0.05, -s * 0.78, -s * 0.78, 0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.78, -s * 0.78, s * 0.96, s * 0.05, 0, s * 0.72);
    ctx.fill(); ctx.stroke();
  } else if (name === 'laser') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-s * 0.18, -s * 0.18, s * 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'cat') {
    ctx.fillStyle = '#fff8ee';
    ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.76, s * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(-s * 0.68, -s * 0.15); ctx.lineTo(-s * 0.72, -s * 0.78); ctx.lineTo(-s * 0.18, -s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.68, -s * 0.15); ctx.lineTo(s * 0.72, -s * 0.78); ctx.lineTo(s * 0.18, -s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-s * 0.28, s * 0.12, s * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.28, s * 0.12, s * 0.11, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'warn' || name === 'warning') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.8); ctx.lineTo(s * 0.85, s * 0.7); ctx.lineTo(-s * 0.85, s * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.lineTo(0, s * 0.22); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(0, s * 0.44, s * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'paw') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.ellipse(0, s * 0.3, s * 0.48, s * 0.38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const [tx, ty] of [[-0.5, -0.18], [-0.18, -0.46], [0.18, -0.46], [0.5, -0.18]]) {
      ctx.beginPath(); ctx.arc(tx * s, ty * s, s * 0.19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (name === 'timer') {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.74, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(0, s * 0.1); ctx.lineTo(s * 0.3, s * 0.25); ctx.stroke();
  } else if (name === 'serve') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.7, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-s * 0.85, s * 0.25, s * 1.7, s * 0.28);
  }
  ctx.restore();
}


