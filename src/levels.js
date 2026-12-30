// =========================================================================
// CONSTANTS, RECIPES & LEVELS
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

// Shift 1: Balanced perimeter + 2-tile center island (classic starter flow)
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

// Shift 2: Split dual-zone kitchen with shared low pass-counter divider (col 5, rows 2..3) & open corner walkway (row 4)
const SHIFT_2_STATIONS = [
  // Left prep/wash zone (top)
  { id: 'trash_1', type: 'trash', col: 1, row: 1 },
  { id: 'c_t2', type: 'counter', col: 2, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 3, row: 1, stackCount: 0 },
  { id: 'sink_1', type: 'sink', col: 4, row: 1, stackCount: 0 },
  { id: 'c_t5', type: 'counter', col: 5, row: 1 },
  { id: 'c_t6', type: 'counter', col: 6, row: 1 },
  // Right cook/plate/serve zone (top)
  { id: 'bin_milk', type: 'milk_bin', col: 7, row: 1 },
  { id: 'plt_1', type: 'plate_stack', col: 8, row: 1, stackCount: 4 },
  { id: 'win_1', type: 'window', col: 9, row: 1 },
  { id: 'win_2', type: 'window', col: 10, row: 1 },

  // Left wall: fresh ingredients
  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  // Right wall: hot line
  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'grill_2', type: 'grill', col: 11, row: 3 },
  { id: 'steam_1', type: 'steam', col: 11, row: 4 },

  // Bottom row: chop stations on both sides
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

  // Shared low center pass-counter divider (leaves row 4 wide open as corner walkway)
  { id: 'pass_1', type: 'counter', col: 5, row: 2 },
  { id: 'pass_2', type: 'counter', col: 5, row: 3 }
];

// Shift 3: Harbor pier layout — fresh catch dock edge on top, grills left, steamers/milk right, sliding cart rail row 3
const SHIFT_3_STATIONS = [
  // Top fresh-catch dock edge + centered serve pass + dish pit right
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

  // Left wall: grills & trash
  { id: 'grill_1', type: 'grill', col: 0, row: 2 },
  { id: 'grill_2', type: 'grill', col: 0, row: 3 },
  { id: 'trash_1', type: 'trash', col: 0, row: 4 },

  // Right wall: double steamer & milk
  { id: 'steam_1', type: 'steam', col: 11, row: 2 },
  { id: 'steam_2', type: 'steam', col: 11, row: 3 },
  { id: 'bin_milk', type: 'milk_bin', col: 11, row: 4 },

  // Bottom row: dual chop stations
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

// Shift 4: Conveyor-split bento train layout — row 3 has feed counter (3,3), moving belt (4..7,3), catch counter (8,3)
const SHIFT_4_STATIONS = [
  // Top row
  { id: 'c_t1', type: 'counter', col: 1, row: 1 },
  { id: 'bin_milk', type: 'milk_bin', col: 2, row: 1 },
  { id: 'win_1', type: 'window', col: 3, row: 1 },
  { id: 'ret_1', type: 'plate_return', col: 4, row: 1, stackCount: 0 },
  { id: 'plt_1', type: 'plate_stack', col: 5, row: 1, stackCount: 5 },
  { id: 'sink_1', type: 'sink', col: 6, row: 1, stackCount: 0 },
  { id: 'win_2', type: 'window', col: 7, row: 1 },
  { id: 'trash_1', type: 'trash', col: 8, row: 1 },
  { id: 'c_t9', type: 'counter', col: 9, row: 1 },
  { id: 'c_t10', type: 'counter', col: 10, row: 1 },

  // Left wall: ingredients
  { id: 'bin_salmon', type: 'salmon_bin', col: 0, row: 2 },
  { id: 'bin_tuna', type: 'tuna_bin', col: 0, row: 3 },
  { id: 'bin_herb', type: 'herb_bin', col: 0, row: 4 },

  // Right wall: hot line
  { id: 'grill_1', type: 'grill', col: 11, row: 2 },
  { id: 'steam_1', type: 'steam', col: 11, row: 3 },
  { id: 'steam_2', type: 'steam', col: 11, row: 4 },

  // Bottom row: chop + bonus grills
  { id: 'c_b1', type: 'counter', col: 1, row: 5 },
  { id: 'chop_1', type: 'chop', col: 2, row: 5 },
  { id: 'c_b3', type: 'counter', col: 3, row: 5 },
  { id: 'grill_2', type: 'grill', col: 4, row: 5 },
  { id: 'c_b5', type: 'counter', col: 5, row: 5 },
  { id: 'c_b6', type: 'counter', col: 6, row: 5 },
  { id: 'grill_3', type: 'grill', col: 7, row: 5 },
  { id: 'c_b8', type: 'counter', col: 8, row: 5 },
  { id: 'chop_2', type: 'chop', col: 9, row: 5 },
  { id: 'c_b10', type: 'counter', col: 10, row: 5 },

  // Conveyor belt feed & catch end-caps (row 3 cols 3 and 8); belt lane runs cols 4..7
  { id: 'conv_in', type: 'counter', col: 3, row: 3 },
  { id: 'conv_out', type: 'counter', col: 8, row: 3 }
];

export const THEMES = {
  rooftop: {
    id: 'rooftop',
    label: 'Twilight Rooftop',
    swatch: ['#1e1b4b', '#f59e0b', '#7c4e32'],
    floorTop: '#5e3b25', floorMid: '#50311f', floorBot: '#412618',
    rugFill0: 'rgba(138, 72, 44, 0.42)', rugFill1: 'rgba(98, 48, 30, 0.36)', rugBorder: 'rgba(252, 211, 77, 0.24)',
    cabinetBase: '#6f452c', cabinetSkirt: '#4f2f1d', counterTop: '#b68c67', counterHi: '#d6b18f',
    floorPattern: 'wood'
  },
  rainy_alley: {
    id: 'rainy_alley',
    label: 'Rainy Alley',
    swatch: ['#1e293b', '#f97316', '#475569'],
    floorTop: '#334155', floorMid: '#283548', floorBot: '#1f2937',
    rugFill0: 'rgba(51, 65, 85, 0.4)', rugFill1: 'rgba(30, 41, 59, 0.4)', rugBorder: 'rgba(125, 211, 252, 0.24)',
    cabinetBase: '#453532', cabinetSkirt: '#2e2220', counterTop: '#8f7e72', counterHi: '#b4a396',
    floorPattern: 'stone'
  },
  harbor: {
    id: 'harbor',
    label: 'Harbor Pier',
    swatch: ['#0f4c5c', '#fb923c', '#9c6644'],
    floorTop: '#6b4e38', floorMid: '#5c422f', floorBot: '#493324',
    rugFill0: 'rgba(14, 116, 144, 0.28)', rugFill1: 'rgba(15, 76, 92, 0.28)', rugBorder: 'rgba(253, 224, 71, 0.28)',
    cabinetBase: '#5d4031', cabinetSkirt: '#3e291f', counterTop: '#c49d78', counterHi: '#e0c09e',
    floorPattern: 'dock'
  },
  neon_express: {
    id: 'neon_express',
    label: 'Neon Express',
    swatch: ['#1f1035', '#ec4899', '#22d3ee'],
    floorTop: '#262336', floorMid: '#1f1c2d', floorBot: '#181524',
    rugFill0: 'rgba(88, 28, 135, 0.26)', rugFill1: 'rgba(30, 41, 59, 0.34)', rugBorder: 'rgba(34, 211, 238, 0.3)',
    cabinetBase: '#333548', cabinetSkirt: '#202230', counterTop: '#83879b', counterHi: '#a6abc0',
    floorPattern: 'checker'
  }
};

export const LEVELS = [
  {
    id: 'shift_1',
    name: 'Twilight Rooftop Bistro',
    themeId: 'rooftop',
    gimmickTag: 'Classic',
    gimmick: { type: 'none' },
    desc: 'Balanced center island • Salmon & Warm Milk',
    recipes: ['salmon', 'milk'],
    hasLaser: false,
    hasKitten: false,
    hasWeather: false,
    vipChance: 0.14,
    orderInterval: 11.2,
    tipMult: 1.0,
    stars: [120, 240, 380],
    stations: SHIFT_1_STATIONS,
    chefSpawns: [{ x: 2.5, y: 4.5 }, { x: 9.5, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'island'
  },
  {
    id: 'shift_2',
    name: 'Rainy Alley Courtyard',
    themeId: 'rainy_alley',
    gimmickTag: 'Pass + Puddles',
    gimmick: { type: 'puddles' },
    desc: 'Split dual-zone divider • Slippery puddles + Roomba mop',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: false,
    hasWeather: true,
    vipChance: 0.22,
    orderInterval: 9.6,
    tipMult: 1.15,
    stars: [180, 340, 520],
    stations: SHIFT_2_STATIONS,
    chefSpawns: [{ x: 2.5, y: 3.5 }, { x: 8.5, y: 3.5 }],
    roomba: { spawn: { x: 5.5, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'split'
  },
  {
    id: 'shift_3',
    name: 'Harbor Fish-Market Pier',
    themeId: 'harbor',
    gimmickTag: 'Sliding Cart',
    gimmick: { type: 'sliding_cart', row: 3, minCol: 2.2, maxCol: 7.8, widthTiles: 2, period: 11.5 },
    desc: 'Dockside catch layout • Moving 2-tile prep cart',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: true,
    hasWeather: true,
    vipChance: 0.34,
    orderInterval: 8.5,
    tipMult: 1.35,
    stars: [260, 460, 680],
    stations: SHIFT_3_STATIONS,
    chefSpawns: [{ x: 2.5, y: 4.5 }, { x: 9.5, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'cart'
  },
  {
    id: 'shift_4',
    name: 'Midnight Neon Express',
    themeId: 'neon_express',
    gimmickTag: 'Conveyor',
    gimmick: { type: 'conveyor', row: 3, startCol: 4, endCol: 7, dir: 1, speed: 68 },
    desc: 'Moving bento conveyor belt • 3 Grills • VIP Rush!',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: true,
    hasWeather: false,
    vipChance: 0.42,
    orderInterval: 7.4,
    tipMult: 1.5,
    stars: [420, 680, 960],
    stations: SHIFT_4_STATIONS,
    chefSpawns: [{ x: 2.3, y: 4.5 }, { x: 9.7, y: 4.5 }],
    roomba: { spawn: { x: 6.0, y: 4.5 }, patrolRow: 4.5, minCol: 2.0, maxCol: 10.0 },
    miniLayout: 'conveyor'
  }
];

export function validateLevelConfig(level) {
  if (!level || !Array.isArray(level.stations)) return [];
  const types = new Set(level.stations.map(s => s.type));
  const missing = [];
  for (const req of ['window', 'plate_stack', 'plate_return', 'sink', 'trash']) {
    if (!types.has(req)) missing.push(req);
  }
  const recipes = level.recipes || [];
  if (recipes.includes('salmon')) {
    for (const req of ['salmon_bin', 'chop', 'grill']) if (!types.has(req)) missing.push(req);
  }
  if (recipes.includes('tartare')) {
    for (const req of ['tuna_bin', 'herb_bin', 'chop']) if (!types.has(req)) missing.push(req);
  }
  if (recipes.includes('milk')) {
    for (const req of ['milk_bin', 'steam']) if (!types.has(req)) missing.push(req);
  }
  return missing;
}
