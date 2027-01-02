// =========================================================================
// CONSTANTS, RECIPES, THEMES & 11 DATA-DRIVEN SHIFTS
// =========================================================================
export const TILE = 68;
export const COLS = 12;
export const ROWS = 6; // row 0 = sleek skyline strip (SKY_H), rows 1..5 = widescreen kitchen
export const SKY_H = 42;
export const FLOOR_TOP_Y = SKY_H + TILE;           // 110 (top interior walkable Y)
export const FLOOR_BOT_Y = SKY_H + 4 * TILE;       // 314 (bottom interior walkable Y)
export const WORLD_W = COLS * TILE;                // 816 (~2.14:1 matches landscape phones)
export const WORLD_H = SKY_H + (ROWS - 1) * TILE;  // 382
export const HUD_HEIGHT = 36;                      // ultra-slim top bar
export function rowToY(row) {
  return row <= 0 ? 0 : SKY_H + (row - 1) * TILE;
}
export const SHIFT_DURATION = 150;
export const FEVER_DURATION = 12;
export const FEVER_SPEED_MULT = 1.45;
export const FEVER_TIP_MULT = 1.5;
export const VIP_TIME_MULT = 0.72;
export const VIP_TIP_MULT = 2.0;
export const MAX_STREAK_MULT = 4;

export const ITEM_META = {
  salmon_raw:     { name: 'Raw Salmon',     icon: '🍣', raw: true },
  salmon_sliced:  { name: 'Chopped Salmon', icon: '🥩', raw: true },
  salmon_grilled: { name: 'Grilled Salmon', icon: '🍤', raw: false },
  tuna_raw:       { name: 'Raw Tuna',       icon: '🐟', raw: true },
  tuna_diced:     { name: 'Chopped Tuna',   icon: '🥫', raw: true },
  herb:           { name: 'Fresh Herb',     icon: '🌿', raw: true },
  tartare_ready:  { name: 'Tuna Tartare',   icon: '🥗', raw: false },
  burnt:          { name: 'Burnt Food',     icon: '💨', raw: false },
  milk_cup:       { name: 'Milk',           icon: '🥛', raw: true },
  milk_warm:      { name: 'Warm Milk',      icon: '🥛', raw: false },
  plate_clean:    { name: 'Clean Plate',    icon: '🍽️', raw: false },
  plate_dirty:    { name: 'Dirty Plate',    icon: '🥘', raw: false },
  plate_tuna:     { name: 'Tuna Plate',     icon: '🥫', raw: false, plated: true },
  plate_herb:     { name: 'Herb Plate',     icon: '🌿', raw: false, plated: true },
  plate_salmon:   { name: 'Grilled Salmon', icon: '🍣', plated: true },
  plate_tartare:  { name: 'Tuna Tartare',   icon: '🥗', plated: true }
};

export const RECIPES = {
  salmon:  { name: 'Salmon',  icon: '🍣', dish: 'plate_salmon',  sub: 'Chop→Grill→Plate', price: 35, patience: 50 },
  tartare: { name: 'Tartare', icon: '🥗', dish: 'plate_tartare', sub: 'Chop+Herb→Plate',  price: 40, patience: 54 },
  milk:    { name: 'Milk',    icon: '🥛', dish: 'milk_warm',     sub: 'Milk→Steamer',     price: 25, patience: 40 }
};

// =========================================================================
// PER-SHIFT DATA-DRIVEN STATION LAYOUTS (12x6 SQUARE LOGICAL TILES)
// =========================================================================

// Shift 1: Twilight Rooftop Bistro — Balanced perimeter + 2-tile center island
const SHIFT_1_STATIONS = [
  { id: 'c_t1', type: 'counter', col: 1, row: 1 },
  { id: 'win_1', type: 'window', col: 2, row: 1 },
  { id: 'win_2', type: 'window', col: 3, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 4, row: 1, stackCount: 0 },
  { id: 'plt_1', type: 'plate_stack', col: 5, row: 1, stackCount: 4 },
  { id: 'sink_1', type: 'sink', col: 6, row: 1, stackCount: 0 },
  { id: 'trash_1', type: 'trash', col: 7, row: 1 },
  { id: 'c_t8', type: 'counter', col: 8, row: 1 },
  { id: 'bin_milk', type: 'milk_bin', col: 9, row: 1 },
  { id: 'c_t10', type: 'counter', col: 10, row: 1 },

  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'grill_2', type: 'grill', col: 11, row: 3 },
  { id: 'steam_1', type: 'steam', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'c_b2', type: 'counter', col: 2, row: 5 },
  { id: 'chop_1', type: 'chop', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'chop_2', type: 'chop', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  { id: 'isl_1', type: 'counter', col: 5, row: 3 },
  { id: 'isl_2', type: 'counter', col: 6, row: 3 }
];

// Shift 2: Morning Greenhouse — Asymmetric garden island + Napping Cat spots
const SHIFT_2_STATIONS = [
  { id: 'win_1', type: 'window', col: 1, row: 1 },
  { id: 'win_2', type: 'window', col: 2, row: 1 },
  { id: 'c_t3', type: 'counter', col: 3, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 4, row: 1, stackCount: 4 },
  { id: 'ret_1', type: 'plate_return', col: 5, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 6, row: 1, stackCount: 0 },
  { id: 'c_t7', type: 'counter', col: 7, row: 1 },
  { id: 'bin_milk', type: 'milk_bin', col: 8, row: 1 },
  { id: 'steam_1', type: 'steam', col: 9, row: 1 },
  { id: 'trash_1', type: 'trash', col: 10, row: 1 },

  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 2 },
  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 3 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 4 },

  { id: 'c_r2', type: 'counter', col: 11, row: 2 },
  { id: 'grill_1', type: 'grill', col: 11, row: 3 },
  { id: 'grill_2', type: 'grill', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'chop_2', type: 'chop', col: 7, row: 5 },
  { id: 'c_b8', type: 'counter', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  // Asymmetric garden island (tabby naps across island/counter tiles)
  { id: 'g_isl_1', type: 'counter', col: 4, row: 3 },
  { id: 'g_isl_2', type: 'counter', col: 5, row: 3 },
  { id: 'g_isl_3', type: 'counter', col: 8, row: 3 }
];

// Shift 3: Rainy Back-Alley Izakaya — Split dual-zone pass-counter divider + puddles
const SHIFT_3_STATIONS = [
  { id: 'trash_1', type: 'trash', col: 1, row: 1 },
  { id: 'c_t2', type: 'counter', col: 2, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 3, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 4, row: 1, stackCount: 0 },
  { id: 'c_t5', type: 'counter', col: 5, row: 1 },
  { id: 'c_t6', type: 'counter', col: 6, row: 1 },
  { id: 'bin_milk', type: 'milk_bin', col: 7, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 8, row: 1, stackCount: 4 },
  { id: 'win_1', type: 'window', col: 9, row: 1 },
  { id: 'win_2', type: 'window', col: 10, row: 1 },

  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'grill_2', type: 'grill', col: 11, row: 3 },
  { id: 'steam_1', type: 'steam', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'chop_2', type: 'chop', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  { id: 'pass_1', type: 'counter', col: 5, row: 2 },
  { id: 'pass_2', type: 'counter', col: 5, row: 3 }
];

// Shift 4: Sakura Pondside Tea Deck — Left edge hosts floating ingredient boats (no fixed bins!)
const SHIFT_4_STATIONS = [
  { id: 'c_t1', type: 'counter', col: 1, row: 1 },
  { id: 'win_1', type: 'window', col: 2, row: 1 },
  { id: 'win_2', type: 'window', col: 3, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 4, row: 1, stackCount: 5 },
  { id: 'ret_1', type: 'plate_return', col: 5, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 6, row: 1, stackCount: 0 },
  { id: 'bin_milk', type: 'milk_bin', col: 7, row: 1 },
  { id: 'steam_1', type: 'steam', col: 8, row: 1 },
  { id: 'trash_1', type: 'trash', col: 9, row: 1 },
  { id: 'c_t10', type: 'counter', col: 10, row: 1 },

  // Right hot line
  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'grill_2', type: 'grill', col: 11, row: 3 },
  { id: 'c_r4', type: 'counter', col: 11, row: 4 },

  // Bottom cedar tea deck prep row
  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'chop_2', type: 'chop', col: 7, row: 5 },
  { id: 'c_b8', type: 'counter', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  // Pondside tea table centerpiece
  { id: 'tea_1', type: 'counter', col: 6, row: 3 }
];

// Shift 5: Bakery & Cat-Alley Laundromat — ONLY shift with active Roomba + bubble puddles
const SHIFT_5_STATIONS = [
  { id: 'c_t1', type: 'counter', col: 1, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 2, row: 1, stackCount: 5 },
  { id: 'win_1', type: 'window', col: 3, row: 1 },
  { id: 'win_2', type: 'window', col: 4, row: 1 },
  { id: 'c_t5', type: 'counter', col: 5, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 6, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 7, row: 1, stackCount: 0 },
  { id: 'bin_milk', type: 'milk_bin', col: 8, row: 1 },
  { id: 'trash_1', type: 'trash', col: 9, row: 1 },
  { id: 'c_t10', type: 'counter', col: 10, row: 1 },

  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'grill_2', type: 'grill', col: 11, row: 3 },
  { id: 'steam_1', type: 'steam', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'c_b2', type: 'counter', col: 2, row: 5 },
  { id: 'chop_1', type: 'chop', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'chop_2', type: 'chop', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  // Open laundromat island loop for clean Roomba mopping
  { id: 'lau_1', type: 'counter', col: 5, row: 3 },
  { id: 'lau_2', type: 'counter', col: 6, row: 3 }
];

// Shift 6: Floating Harbor Barges — Split left/right wooden barges over a water channel
const SHIFT_6_STATIONS = [
  // Left barge (top)
  { id: 'bin_salmon', type: 'salmon_bin', col: 1, row: 1, bargeSide: 'left' },
  { id: 'bin_tuna', type: 'tuna_bin', col: 2, row: 1, bargeSide: 'left' },
  { id: 'bin_herb', type: 'herb_bin', col: 3, row: 1, bargeSide: 'left' },
  { id: 'ret_1', type: 'plate_return', col: 4, row: 1, stackCount: 0, bargeSide: 'left' },
  // Right barge (top)
  { id: 'win_1', type: 'window', col: 7, row: 1, bargeSide: 'right' },
  { id: 'win_2', type: 'window', col: 8, row: 1, bargeSide: 'right' },
  { id: 'plt_1', type: 'plate_stack', col: 9, row: 1, stackCount: 5, bargeSide: 'right' },
  { id: 'sink_1', type: 'sink', col: 10, row: 1, stackCount: 0, bargeSide: 'right' },

  // Left barge outer wall
  { id: 'chop_1', type: 'chop', col: 0, row: 2, bargeSide: 'left' },
  { id: 'c_l3', type: 'counter', col: 0, row: 3, bargeSide: 'left' },
  { id: 'trash_1', type: 'trash', col: 0, row: 4, bargeSide: 'left' },

  // Right barge outer wall
  { id: 'grill_1', type: 'grill', col: 11, row: 2, bargeSide: 'right' },
  { id: 'steam_1', type: 'steam', col: 11, row: 3, bargeSide: 'right' },
  { id: 'bin_milk', type: 'milk_bin', col: 11, row: 4, bargeSide: 'right' },

  // Left barge bottom rail
  { id: 'c_lb1', type: 'counter', col: 1, row: 5, bargeSide: 'left' },
  { id: 'c_lb2', type: 'counter', col: 2, row: 5, bargeSide: 'left' },
  { id: 'chop_2', type: 'chop', col: 3, row: 5, bargeSide: 'left' },
  { id: 'c_lb4', type: 'counter', col: 4, row: 5, bargeSide: 'left' },

  // Right barge bottom rail
  { id: 'c_rb7', type: 'counter', col: 7, row: 5, bargeSide: 'right' },
  { id: 'grill_2', type: 'grill', col: 8, row: 5, bargeSide: 'right' },
  { id: 'c_rb9', type: 'counter', col: 9, row: 5, bargeSide: 'right' },
  { id: 'c_rb10', type: 'counter', col: 10, row: 5, bargeSide: 'right' }
];

// Shift 7: Midnight Subway Diner Car — Narrow steel car with central booth counter strip
const SHIFT_7_STATIONS = [
  { id: 'bin_milk', type: 'milk_bin', col: 1, row: 1 },
  { id: 'steam_1', type: 'steam', col: 2, row: 1 },
  { id: 'win_1', type: 'window', col: 3, row: 1 },
  { id: 'win_2', type: 'window', col: 4, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 5, row: 1, stackCount: 5 },
  { id: 'ret_1', type: 'plate_return', col: 6, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 7, row: 1, stackCount: 0 },
  { id: 'c_t8', type: 'counter', col: 8, row: 1 },
  { id: 'grill_1', type: 'grill', col: 9, row: 1 },
  { id: 'trash_1', type: 'trash', col: 10, row: 1 },

  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  { id: 'grill_2', type: 'grill', col: 11, row: 2 },
  { id: 'steam_2', type: 'steam', col: 11, row: 3 },
  { id: 'c_r4', type: 'counter', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'chop_2', type: 'chop', col: 7, row: 5 },
  { id: 'c_b8', type: 'counter', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  // Long central diner booth strip
  { id: 'booth_1', type: 'counter', col: 4, row: 3 },
  { id: 'booth_2', type: 'counter', col: 5, row: 3 },
  { id: 'booth_3', type: 'counter', col: 6, row: 3 },
  { id: 'booth_4', type: 'counter', col: 7, row: 3 }
];

// Shift 8: High-Rise Construction Scaffolding — Gliding 2-tile central freight-lift counter
const SHIFT_8_STATIONS = [
  { id: 'bin_salmon', type: 'salmon_bin', col: 1, row: 1 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 2, row: 1 },
  { id: 'bin_herb', type: 'herb_bin', col: 3, row: 1 },
  { id: 'c_t4', type: 'counter', col: 4, row: 1 },
  { id: 'win_1', type: 'window', col: 5, row: 1 },
  { id: 'win_2', type: 'window', col: 6, row: 1 },
  { id: 'c_t7', type: 'counter', col: 7, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 8, row: 1, stackCount: 5 },
  { id: 'ret_1', type: 'plate_return', col: 9, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 10, row: 1, stackCount: 0 },

  { id: 'grill_1', type: 'grill', col: 0, row: 2 },
  { id: 'grill_2', type: 'grill', col: 0, row: 3 },
  { id: 'trash_1', type: 'trash', col: 0, row: 4 },

  { id: 'steam_1', type: 'steam', col: 11, row: 2 },
  { id: 'steam_2', type: 'steam', col: 11, row: 3 },
  { id: 'bin_milk', type: 'milk_bin', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'c_b2', type: 'counter', col: 2, row: 5 },
  { id: 'chop_1', type: 'chop', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'chop_2', type: 'chop', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 }
];

// Shift 9: Snowy Hot-Spring Onsen Deck — Wrap-around cedar deck + frost/ice slides
const SHIFT_9_STATIONS = [
  { id: 'c_t1', type: 'counter', col: 1, row: 1 },
  { id: 'bin_milk', type: 'milk_bin', col: 2, row: 1 },
  { id: 'steam_1', type: 'steam', col: 3, row: 1 },
  { id: 'win_1', type: 'window', col: 4, row: 1 },
  { id: 'win_2', type: 'window', col: 5, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 6, row: 1, stackCount: 5 },
  { id: 'ret_1', type: 'plate_return', col: 7, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 8, row: 1, stackCount: 0 },
  { id: 'trash_1', type: 'trash', col: 9, row: 1 },
  { id: 'c_t10', type: 'counter', col: 10, row: 1 },

  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'grill_2', type: 'grill', col: 11, row: 3 },
  { id: 'steam_2', type: 'steam', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'chop_2', type: 'chop', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  { id: 'on_1', type: 'counter', col: 5, row: 3 },
  { id: 'on_2', type: 'counter', col: 6, row: 3 }
];

// Shift 10: Twin Food Trucks on a Sunset Bridge — Left & right trucks split by moving asphalt gap
const SHIFT_10_STATIONS = [
  // Left truck top
  { id: 'bin_salmon', type: 'salmon_bin', col: 1, row: 1, truckSide: 'left' },
  { id: 'bin_tuna', type: 'tuna_bin', col: 2, row: 1, truckSide: 'left' },
  { id: 'bin_herb', type: 'herb_bin', col: 3, row: 1, truckSide: 'left' },
  { id: 'c_lt4', type: 'counter', col: 4, row: 1, truckSide: 'left' },
  // Right truck top
  { id: 'win_1', type: 'window', col: 7, row: 1, truckSide: 'right' },
  { id: 'win_2', type: 'window', col: 8, row: 1, truckSide: 'right' },
  { id: 'plt_1', type: 'plate_stack', col: 9, row: 1, stackCount: 5, truckSide: 'right' },
  { id: 'ret_1', type: 'plate_return', col: 10, row: 1, stackCount: 0, truckSide: 'right' },

  // Left truck side
  { id: 'chop_1', type: 'chop', col: 0, row: 2, truckSide: 'left' },
  { id: 'chop_2', type: 'chop', col: 0, row: 3, truckSide: 'left' },
  { id: 'trash_1', type: 'trash', col: 0, row: 4, truckSide: 'left' },

  // Right truck side
  { id: 'grill_1', type: 'grill', col: 11, row: 2, truckSide: 'right' },
  { id: 'steam_1', type: 'steam', col: 11, row: 3, truckSide: 'right' },
  { id: 'bin_milk', type: 'milk_bin', col: 11, row: 4, truckSide: 'right' },

  // Left truck bottom
  { id: 'c_lb1', type: 'counter', col: 1, row: 5, truckSide: 'left' },
  { id: 'c_lb2', type: 'counter', col: 2, row: 5, truckSide: 'left' },
  { id: 'c_lb3', type: 'counter', col: 3, row: 5, truckSide: 'left' },
  { id: 'sink_1', type: 'sink', col: 4, row: 5, stackCount: 0, truckSide: 'left' },

  // Right truck bottom
  { id: 'c_rb7', type: 'counter', col: 7, row: 5, truckSide: 'right' },
  { id: 'grill_2', type: 'grill', col: 8, row: 5, truckSide: 'right' },
  { id: 'steam_2', type: 'steam', col: 9, row: 5, truckSide: 'right' },
  { id: 'c_rb10', type: 'counter', col: 10, row: 5, truckSide: 'right' }
];

// Shift 11: Night-Market Carnival Pier — Circular rotating Lazy-Susan centerpiece finale
const SHIFT_11_STATIONS = [
  { id: 'c_t1', type: 'counter', col: 1, row: 1 },
  { id: 'bin_milk', type: 'milk_bin', col: 2, row: 1 },
  { id: 'win_1', type: 'window', col: 3, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 4, row: 1, stackCount: 0 },
  { id: 'plt_1', type: 'plate_stack', col: 5, row: 1, stackCount: 6 },
  { id: 'sink_1', type: 'sink', col: 6, row: 1, stackCount: 0 },
  { id: 'win_2', type: 'window', col: 7, row: 1 },
  { id: 'trash_1', type: 'trash', col: 8, row: 1 },
  { id: 'grill_3', type: 'grill', col: 9, row: 1 },
  { id: 'c_t10', type: 'counter', col: 10, row: 1 },

  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'steam_1', type: 'steam', col: 11, row: 3 },
  { id: 'steam_2', type: 'steam', col: 11, row: 4 },

  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'grill_2', type: 'grill', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'chop_2', type: 'chop', col: 8, row: 5 },
  { id: 'c_b9', type: 'counter', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 }
];

// =========================================================================
// 11 DISTINCT MUTED / HIGH-CONTRAST THEMES
// =========================================================================
export const THEMES = {
  rooftop: {
    id: 'rooftop', label: 'Twilight Rooftop', backdropId: 'rooftop',
    swatch: ['#1e1b4b', '#f59e0b', '#7c4e32'],
    floorTop: '#5e3b25', floorMid: '#50311f', floorBot: '#412618',
    rugFill0: 'rgba(138, 72, 44, 0.42)', rugFill1: 'rgba(98, 48, 30, 0.36)', rugBorder: 'rgba(252, 211, 77, 0.24)',
    cabinetBase: '#6f452c', cabinetSkirt: '#4f2f1d', counterTop: '#b68c67', counterHi: '#d6b18f',
    floorPattern: 'wood'
  },
  greenhouse: {
    id: 'greenhouse', label: 'Morning Greenhouse', backdropId: 'greenhouse',
    swatch: ['#3f6a52', '#e07a5f', '#d9cbb3'],
    floorTop: '#584237', floorMid: '#4c382f', floorBot: '#3f2e26',
    rugFill0: 'rgba(94, 134, 98, 0.28)', rugFill1: 'rgba(64, 98, 70, 0.28)', rugBorder: 'rgba(217, 203, 179, 0.3)',
    cabinetBase: '#4c6d53', cabinetSkirt: '#344c39', counterTop: '#c9a684', counterHi: '#e3c8ab',
    floorPattern: 'terracotta'
  },
  rainy_alley: {
    id: 'rainy_alley', label: 'Rainy Izakaya', backdropId: 'rainy_alley',
    swatch: ['#1e293b', '#f97316', '#475569'],
    floorTop: '#334155', floorMid: '#283548', floorBot: '#1f2937',
    rugFill0: 'rgba(51, 65, 85, 0.4)', rugFill1: 'rgba(30, 41, 59, 0.4)', rugBorder: 'rgba(125, 211, 252, 0.24)',
    cabinetBase: '#453532', cabinetSkirt: '#2e2220', counterTop: '#8f7e72', counterHi: '#b4a396',
    floorPattern: 'stone'
  },
  sakura_pond: {
    id: 'sakura_pond', label: 'Sakura Tea Deck', backdropId: 'sakura_pond',
    swatch: ['#3c4b6e', '#f9a8d4', '#7e5a42'],
    floorTop: '#4e3b2e', floorMid: '#423126', floorBot: '#36271e',
    rugFill0: 'rgba(244, 114, 182, 0.14)', rugFill1: 'rgba(30, 64, 72, 0.28)', rugBorder: 'rgba(249, 168, 212, 0.3)',
    cabinetBase: '#5d3f32', cabinetSkirt: '#3d281f', counterTop: '#c29c82', counterHi: '#dfc0aa',
    floorPattern: 'cedar'
  },
  laundromat: {
    id: 'laundromat', label: 'Cat-Alley Laundromat', backdropId: 'laundromat',
    swatch: ['#312e59', '#5eead4', '#f472b6'],
    floorTop: '#36364f', floorMid: '#2d2d44', floorBot: '#252538',
    rugFill0: 'rgba(94, 234, 212, 0.14)', rugFill1: 'rgba(244, 114, 182, 0.12)', rugBorder: 'rgba(153, 246, 228, 0.32)',
    cabinetBase: '#44506b', cabinetSkirt: '#2d364a', counterTop: '#a9b5c4', counterHi: '#cfd9e6',
    floorPattern: 'pastel_checker'
  },
  harbor_barges: {
    id: 'harbor_barges', label: 'Harbor Barges', backdropId: 'harbor_barges',
    swatch: ['#0f4c5c', '#fb923c', '#9c6644'],
    floorTop: '#5f4531', floorMid: '#513b29', floorBot: '#433021',
    rugFill0: 'rgba(14, 116, 144, 0.25)', rugFill1: 'rgba(15, 76, 92, 0.25)', rugBorder: 'rgba(253, 224, 71, 0.28)',
    cabinetBase: '#5d4031', cabinetSkirt: '#3e291f', counterTop: '#c49d78', counterHi: '#e0c09e',
    floorPattern: 'dock'
  },
  subway_diner: {
    id: 'subway_diner', label: 'Subway Diner Car', backdropId: 'subway_diner',
    swatch: ['#134e4a', '#fbbf24', '#94a3b8'],
    floorTop: '#2c363f', floorMid: '#242d35', floorBot: '#1c242b',
    rugFill0: 'rgba(20, 184, 166, 0.16)', rugFill1: 'rgba(15, 23, 42, 0.28)', rugBorder: 'rgba(251, 191, 36, 0.3)',
    cabinetBase: '#1e4d52', cabinetSkirt: '#133236', counterTop: '#96a5b2', counterHi: '#bac7d2',
    floorPattern: 'checker'
  },
  scaffolding: {
    id: 'scaffolding', label: 'High-Rise Lift', backdropId: 'scaffolding',
    swatch: ['#2d4b6e', '#facc15', '#64748b'],
    floorTop: '#4a4338', floorMid: '#3f3930', floorBot: '#342e26',
    rugFill0: 'rgba(250, 204, 21, 0.12)', rugFill1: 'rgba(51, 65, 85, 0.26)', rugBorder: 'rgba(250, 204, 21, 0.34)',
    cabinetBase: '#475569', cabinetSkirt: '#334155', counterTop: '#a89f8d', counterHi: '#cbc3b2',
    floorPattern: 'grate'
  },
  onsen: {
    id: 'onsen', label: 'Snowy Onsen Deck', backdropId: 'onsen',
    swatch: ['#1e1b4b', '#7dd3fc', '#9a6b4c'],
    floorTop: '#3e3536', floorMid: '#342b2d', floorBot: '#292123',
    rugFill0: 'rgba(125, 211, 252, 0.16)', rugFill1: 'rgba(30, 41, 59, 0.28)', rugBorder: 'rgba(186, 230, 253, 0.3)',
    cabinetBase: '#4d3a34', cabinetSkirt: '#332520', counterTop: '#9e8f8a', counterHi: '#c4b8b4',
    floorPattern: 'cedar'
  },
  food_trucks: {
    id: 'food_trucks', label: 'Twin Food Trucks', backdropId: 'food_trucks',
    swatch: ['#7c2d12', '#f97316', '#334155'],
    floorTop: '#3d393e', floorMid: '#332f34', floorBot: '#29262a',
    rugFill0: 'rgba(251, 146, 60, 0.16)', rugFill1: 'rgba(15, 23, 42, 0.26)', rugBorder: 'rgba(253, 186, 116, 0.3)',
    cabinetBase: '#7c3f28', cabinetSkirt: '#522818', counterTop: '#a6a0a8', counterHi: '#c8c3ca',
    floorPattern: 'grate'
  },
  carnival_pier: {
    id: 'carnival_pier', label: 'Carnival Pier', backdropId: 'carnival_pier',
    swatch: ['#3b1d4a', '#fb7185', '#fbbf24'],
    floorTop: '#56392a', floorMid: '#482f23', floorBot: '#3a261c',
    rugFill0: 'rgba(251, 113, 133, 0.2)', rugFill1: 'rgba(88, 28, 135, 0.26)', rugBorder: 'rgba(251, 191, 36, 0.38)',
    cabinetBase: '#6b3248', cabinetSkirt: '#481f2f', counterTop: '#c49d7d', counterHi: '#e2c1a4',
    floorPattern: 'dock'
  }
};

// =========================================================================
// 11 SHIFTS — FULL DATA-DRIVEN CONFIG
// (Roomba active strictly on Shift 5 ONLY. Raccoon heist active on ALL 11!)
// =========================================================================
export const CHAPTERS = [
  { id: 1, title: 'Ch 1 · Rooftop & Alley', color: '#f59e0b' },
  { id: 2, title: 'Ch 2 · Water & Suds', color: '#38bdf8' },
  { id: 3, title: 'Ch 3 · Transit & Sky', color: '#a78bfa' },
  { id: 4, title: 'Ch 4 · Frost & Pier', color: '#fb7185' }
];

export const LEVELS = [
  {
    id: 'shift_1', chapter: 1, name: 'Twilight Rooftop Bistro', themeId: 'rooftop', shortTag: 'Classic',
    gimmickTag: 'Classic', gimmick: { type: 'none' }, allowFire: false, platesCap: 4,
    roombaEnabled: false, roombaDock: true, sleepingProp: { col: 0, row: 5 },
    raccoonConfig: { maxActive: 1, baseCooldown: 30, minCooldown: 20, stealTime: 2.8, sprintSpeed: 112, decoyChance: 0, pawCount: 1, entries: ['left_low', 'right_low'], tier: 1 },
    desc: 'Classic twilight rooftop • Salmon & Warm Milk',
    recipes: ['salmon', 'milk'], shiftDuration: 150,
    hasLaser: false, hasKitten: false, hasWeather: false,
    vipChance: 0.14, orderInterval: 11.2, tipMult: 1.0, stars: [120, 240, 380],
    stations: SHIFT_1_STATIONS, chefSpawns: [{ x: 2.5, y: 4.5 }, { x: 9.5, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'island'
  },
  {
    id: 'shift_2', chapter: 1, name: 'Morning Greenhouse', themeId: 'greenhouse', shortTag: 'Napping Cat',
    gimmickTag: 'Napping Cat', gimmick: { type: 'napping_cat', interval: 15.5, spots: ['g_isl_1', 'g_isl_2', 'g_isl_3', 'c_r2', 'c_b5'] },
    allowFire: false, platesCap: 4, roombaEnabled: false,
    raccoonConfig: { maxActive: 1, baseCooldown: 28, minCooldown: 18, stealTime: 2.6, sprintSpeed: 116, decoyChance: 0, pawCount: 1, entries: ['left_low', 'right_low'], tier: 1 },
    desc: 'Sunlit glasshouse • Sleepy tabby blocks 1 counter',
    recipes: ['salmon', 'milk'], shiftDuration: 150,
    hasLaser: false, hasKitten: false, hasWeather: false,
    vipChance: 0.18, orderInterval: 10.4, tipMult: 1.08, stars: [150, 280, 440],
    stations: SHIFT_2_STATIONS, chefSpawns: [{ x: 2.5, y: 4.2 }, { x: 9.5, y: 4.2 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'greenhouse'
  },
  {
    id: 'shift_3', chapter: 1, name: 'Rainy Back-Alley Izakaya', themeId: 'rainy_alley', shortTag: 'Pass + Puddles',
    gimmickTag: 'Pass + Puddles', gimmick: { type: 'puddles' },
    allowFire: true, platesCap: 4, roombaEnabled: false,
    raccoonConfig: { maxActive: 1, baseCooldown: 24, minCooldown: 15, stealTime: 2.3, sprintSpeed: 128, decoyChance: 0, pawCount: 2, entries: ['left_low', 'right_mid', 'right_low'], tier: 2 },
    desc: 'Dual-zone divider • Slippery rain puddles',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: true, hasKitten: false, hasWeather: true,
    vipChance: 0.22, orderInterval: 9.8, tipMult: 1.15, stars: [180, 340, 520],
    stations: SHIFT_3_STATIONS, chefSpawns: [{ x: 2.5, y: 3.5 }, { x: 8.5, y: 3.5 }],
    roomba: { spawn: { x: 5.5, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'split'
  },
  {
    id: 'shift_4', chapter: 2, name: 'Sakura Pondside Tea Deck', themeId: 'sakura_pond', shortTag: 'Boats',
    gimmickTag: 'Boats', gimmick: { type: 'boats', edge: 'left', speed: 62, spacing: 92, items: ['salmon_raw', 'tuna_raw', 'herb'] },
    allowFire: true, platesCap: 4, roombaEnabled: false,
    raccoonConfig: { maxActive: 1, baseCooldown: 23, minCooldown: 14, stealTime: 2.2, sprintSpeed: 132, decoyChance: 0, pawCount: 2, entries: ['right_high', 'right_low', 'bot_mid'], tier: 2 },
    desc: 'Koi pond • Ingredients drift by on wooden boats',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: false, hasKitten: false, hasWeather: false,
    vipChance: 0.24, orderInterval: 9.4, tipMult: 1.2, stars: [200, 380, 560],
    stations: SHIFT_4_STATIONS, chefSpawns: [{ x: 2.5, y: 3.5 }, { x: 9.0, y: 3.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'boats'
  },
  {
    id: 'shift_5', chapter: 2, name: 'Bakery & Cat-Alley Laundromat', themeId: 'laundromat', shortTag: 'Roomba',
    gimmickTag: 'Roomba', gimmick: { type: 'bubbles' },
    allowFire: true, platesCap: 5, roombaEnabled: true,
    raccoonConfig: { maxActive: 1, baseCooldown: 22, minCooldown: 14, stealTime: 2.15, sprintSpeed: 134, decoyChance: 0, pawCount: 2, entries: ['left_low', 'right_low', 'right_high'], tier: 2 },
    desc: 'Soap bubbles • Only shift with Helper Roomba!',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: false, hasKitten: false, hasWeather: false,
    vipChance: 0.26, orderInterval: 9.0, tipMult: 1.25, stars: [220, 420, 620],
    stations: SHIFT_5_STATIONS, chefSpawns: [{ x: 2.5, y: 4.5 }, { x: 9.5, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'roomba'
  },
  {
    id: 'shift_6', chapter: 2, name: 'Floating Harbor Barges', themeId: 'harbor_barges', shortTag: 'Barges',
    gimmickTag: 'Barges', gimmick: { type: 'barges', channelMinCol: 5, channelMaxCol: 7, amplitude: 10, period: 10.5 },
    allowFire: true, platesCap: 5, roombaEnabled: false,
    raccoonConfig: { maxActive: 1, baseCooldown: 21, minCooldown: 13, stealTime: 2.1, sprintSpeed: 138, decoyChance: 0, pawCount: 2, entries: ['left_low', 'right_low', 'right_mid'], tier: 2 },
    desc: 'Twin bobbing barges • Toss across the channel',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: false, hasKitten: false, hasWeather: true,
    vipChance: 0.28, orderInterval: 8.8, tipMult: 1.3, stars: [240, 440, 660],
    stations: SHIFT_6_STATIONS, chefSpawns: [{ x: 3.0, y: 3.5 }, { x: 9.0, y: 3.5 }],
    roomba: { spawn: { x: 3.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 4.0 },
    miniLayout: 'barges'
  },
  {
    id: 'shift_7', chapter: 3, name: 'Midnight Subway Diner Car', themeId: 'subway_diner', shortTag: 'Subway',
    gimmickTag: 'Subway', gimmick: { type: 'subway_brake', interval: 13.0, warnTime: 1.5, joltPush: 110 },
    allowFire: true, platesCap: 5, roombaEnabled: false,
    raccoonConfig: { maxActive: 1, baseCooldown: 19, minCooldown: 11, stealTime: 1.9, sprintSpeed: 152, decoyChance: 0.38, pawCount: 2, entries: ['left_low', 'right_low', 'left_high'], tier: 3 },
    desc: 'Passing tunnel lights • Watch for brake jolts!',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: true, hasKitten: false, hasWeather: false,
    vipChance: 0.32, orderInterval: 8.3, tipMult: 1.35, stars: [280, 500, 740],
    stations: SHIFT_7_STATIONS, chefSpawns: [{ x: 2.2, y: 4.2 }, { x: 9.8, y: 4.2 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'subway'
  },
  {
    id: 'shift_8', chapter: 3, name: 'High-Rise Construction Scaffolding', themeId: 'scaffolding', shortTag: 'Lift',
    gimmickTag: 'Lift', gimmick: { type: 'sliding_cart', row: 3, minCol: 2.2, maxCol: 7.8, widthTiles: 2, period: 11.0 },
    allowFire: true, platesCap: 5, roombaEnabled: false,
    raccoonConfig: { maxActive: 1, baseCooldown: 18, minCooldown: 11, stealTime: 1.85, sprintSpeed: 156, decoyChance: 0.45, pawCount: 2, entries: ['left_low', 'right_low', 'right_high'], tier: 3 },
    desc: 'Steel skybeams • Gliding 2-tile freight lift',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: false, hasKitten: true, hasWeather: true,
    vipChance: 0.34, orderInterval: 8.0, tipMult: 1.4, stars: [300, 540, 780],
    stations: SHIFT_8_STATIONS, chefSpawns: [{ x: 2.5, y: 4.5 }, { x: 9.5, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'cart'
  },
  {
    id: 'shift_9', chapter: 4, name: 'Snowy Hot-Spring Onsen Deck', themeId: 'onsen', shortTag: 'Ice',
    gimmickTag: 'Ice', gimmick: { type: 'ice_patches' },
    allowFire: true, platesCap: 6, roombaEnabled: false,
    raccoonConfig: { maxActive: 2, baseCooldown: 16.5, minCooldown: 10, stealTime: 1.75, sprintSpeed: 162, decoyChance: 0.5, pawCount: 3, entries: ['left_low', 'right_low', 'left_high'], tier: 3 },
    desc: 'Steaming winter deck • Slippery frost patches',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: true, hasKitten: false, hasWeather: false,
    vipChance: 0.36, orderInterval: 7.7, tipMult: 1.45, stars: [340, 580, 840],
    stations: SHIFT_9_STATIONS, chefSpawns: [{ x: 2.4, y: 4.5 }, { x: 9.6, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'ice'
  },
  {
    id: 'shift_10', chapter: 4, name: 'Twin Food Trucks on a Sunset Bridge', themeId: 'food_trucks', shortTag: 'Trucks',
    gimmickTag: 'Trucks', gimmick: { type: 'truck_gap', cycle: 17.5, openDur: 7.5, warnTime: 1.6, baseMinCol: 5, baseMaxCol: 7 },
    allowFire: true, platesCap: 6, roombaEnabled: false,
    raccoonConfig: { maxActive: 2, baseCooldown: 15.5, minCooldown: 9.5, stealTime: 1.65, sprintSpeed: 168, decoyChance: 0.55, pawCount: 3, entries: ['left_low', 'right_low', 'right_high'], tier: 3 },
    desc: 'Bridge asphalt gap • Trucks drift apart & reconnect',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: true, hasKitten: true, hasWeather: false,
    vipChance: 0.4, orderInterval: 7.4, tipMult: 1.5, stars: [380, 640, 920],
    stations: SHIFT_10_STATIONS, chefSpawns: [{ x: 3.0, y: 3.5 }, { x: 9.0, y: 3.5 }],
    roomba: { spawn: { x: 3.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 4.0 },
    miniLayout: 'trucks'
  },
  {
    id: 'shift_11', chapter: 4, name: 'Night-Market Carnival Pier', themeId: 'carnival_pier', shortTag: 'Lazy-Susan',
    gimmickTag: 'Lazy-Susan', gimmick: { type: 'lazy_susan', cx: 6.0, cy: 3.25, radius: 52, slots: 4, period: 14.0 },
    allowFire: true, platesCap: 6, roombaEnabled: false,
    raccoonConfig: { maxActive: 2, baseCooldown: 14.5, minCooldown: 9, stealTime: 1.55, sprintSpeed: 174, decoyChance: 0.6, pawCount: 3, entries: ['left_low', 'right_low', 'left_high', 'right_high'], tier: 3 },
    desc: 'Ferris wheel finale • Spinning 4-slot Lazy-Susan!',
    recipes: ['salmon', 'tartare', 'milk'], shiftDuration: 150,
    hasLaser: true, hasKitten: true, hasWeather: false,
    vipChance: 0.44, orderInterval: 7.0, tipMult: 1.6, stars: [440, 720, 1040],
    stations: SHIFT_11_STATIONS, chefSpawns: [{ x: 2.4, y: 4.5 }, { x: 9.6, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'lazysusan'
  }
];

export function validateLevelConfig(level) {
  if (!level || !Array.isArray(level.stations)) return ['stations'];
  const types = new Set(level.stations.map(s => s.type));
  const boatItems = new Set((level.gimmick && level.gimmick.type === 'boats' && level.gimmick.items) || []);
  const hasItemSource = (binType, rawItem) => types.has(binType) || boatItems.has(rawItem);
  const missing = [];
  for (const req of ['window', 'plate_stack', 'plate_return', 'sink', 'trash']) {
    if (!types.has(req)) missing.push(req);
  }
  const recipes = level.recipes || [];
  if (recipes.includes('salmon')) {
    if (!hasItemSource('salmon_bin', 'salmon_raw')) missing.push('salmon_bin|boat');
    for (const req of ['chop', 'grill']) if (!types.has(req)) missing.push(req);
  }
  if (recipes.includes('tartare')) {
    if (!hasItemSource('tuna_bin', 'tuna_raw')) missing.push('tuna_bin|boat');
    if (!hasItemSource('herb_bin', 'herb')) missing.push('herb_bin|boat');
    if (!types.has('chop')) missing.push('chop');
  }
  if (recipes.includes('milk')) {
    if (!hasItemSource('milk_bin', 'milk_cup')) missing.push('milk_bin|boat');
    if (!types.has('steam')) missing.push('steam');
  }
  return missing;
}
