// =========================================================================
// CONSTANTS, RECIPES & LEVELS
// =========================================================================
export const TILE = 68;
export const COLS = 10;
export const ROWS = 6; // row 0 = sleek skyline strip (SKY_H), rows 1..5 = compact kitchen
export const SKY_H = 44;
export const FLOOR_TOP_Y = SKY_H + TILE;           // 112 (top interior walkable Y)
export const FLOOR_BOT_Y = SKY_H + 4 * TILE;       // 316 (bottom interior walkable Y)
export const WORLD_W = COLS * TILE;                // 680 (down from 952)
export const WORLD_H = SKY_H + (ROWS - 1) * TILE;  // 384 (down from 476)
export const HUD_HEIGHT = 38;                      // sleeker top bar (down from 42)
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
  milk_cup:       { name: 'Empty Saucer',   icon: '🥣', raw: true },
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
  milk:    { name: 'Milk',    icon: '🥛', dish: 'milk_warm',     sub: 'Saucer→Steamer',   price: 25, patience: 40 }
};

// Compact 10x6 Level 4 layout: twin split prep islands, 3 grills, 2 steamers, 2 pass windows
const LEVEL_4_STATIONS = [
  // Top row (row 1, cols 1..8)
  { id: 'bin_milk', type: 'milk_bin', col: 1, row: 1 },
  { id: 'win_1', type: 'window', col: 2, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 3, row: 1, stackCount: 0 },
  { id: 'plt_1', type: 'plate_stack', col: 4, row: 1, stackCount: 5 },
  { id: 'sink_1', type: 'sink', col: 5, row: 1, stackCount: 0 },
  { id: 'win_2', type: 'window', col: 6, row: 1 },
  { id: 'trash_1', type: 'trash', col: 7, row: 1 },
  { id: 'c_t8', type: 'counter', col: 8, row: 1 },

  // Left wall (col 0, rows 2..4)
  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  // Right wall (col 9, rows 2..4): grill + double steamer
  { id: 'grill_1', type: 'grill', col: 9, row: 2 },
  { id: 'steam_1', type: 'steam', col: 9, row: 3 },
  { id: 'steam_2', type: 'steam', col: 9, row: 4 },

  // Bottom row (row 5, cols 1..8): 2 bonus grills centered cleanly
  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'c_b2', type: 'counter', col: 2, row: 5 },
  { id: 'grill_2', type: 'grill', col: 3, row: 5 },
  { id: 'c_b4', type: 'counter', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'grill_3', type: 'grill', col: 6, row: 5 },
  { id: 'c_b7', type: 'counter', col: 7, row: 5 },
  { id: 'c_b8', type: 'counter', col: 8, row: 5 },

  // Twin split chop islands (row 3) with a 2-tile center expressway
  { id: 'chop_1', type: 'chop', col: 3, row: 3 },
  { id: 'chop_2', type: 'chop', col: 6, row: 3 }
];

export const LEVELS = [
  {
    name: 'Sunset Rooftop',
    desc: 'Helper Roomba • Salmon & Warm Milk',
    recipes: ['salmon', 'milk'],
    hasLaser: false,
    hasKitten: false,
    vipChance: 0.12,
    orderInterval: 11.2,
    tipMult: 1.0,
    stars: [120, 240, 380]
  },
  {
    name: 'String-Light Rush',
    desc: 'Roomba + Stray Laser • All 3 recipes',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: false,
    vipChance: 0.2,
    orderInterval: 9.6,
    tipMult: 1.15,
    stars: [180, 340, 520]
  },
  {
    name: 'Midnight VIP Gala',
    desc: 'Roomba + Laser + Curious Kitten + VIPs!',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: true,
    vipChance: 0.35,
    orderInterval: 8.5,
    tipMult: 1.35,
    stars: [260, 460, 680]
  },
  {
    name: 'Midnight Rooftop Rush',
    desc: 'Twin Islands • 3 Grills • 2 Steamers • VIP Rush!',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: true,
    vipChance: 0.42,
    orderInterval: 7.4,
    tipMult: 1.5,
    stars: [420, 680, 960],
    customStations: LEVEL_4_STATIONS,
    chefSpawns: [
      { x: 2.2, y: 4.5 },
      { x: 7.8, y: 4.5 }
    ]
  }
];
