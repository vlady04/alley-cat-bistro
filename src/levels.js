// =========================================================================
// CONSTANTS, RECIPES & LEVELS
// =========================================================================
export const TILE = 68;
export const COLS = 14;
export const ROWS = 7;
export const WORLD_W = COLS * TILE; // 952
export const WORLD_H = ROWS * TILE; // 476
export const SHIFT_DURATION = 150;
export const HUD_HEIGHT = 42;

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
  plate_salmon:   { name: 'Grilled Salmon', icon: '🍣', plated: true },
  plate_tartare:  { name: 'Tuna Tartare',   icon: '🥗', plated: true }
};

export const RECIPES = {
  salmon:  { name: 'Salmon',  icon: '🍣', dish: 'plate_salmon',  sub: 'Chop→Grill→Plate', price: 35, patience: 50 },
  tartare: { name: 'Tartare', icon: '🥗', dish: 'plate_tartare', sub: 'Chop+Herb→Plate',  price: 40, patience: 54 },
  milk:    { name: 'Milk',    icon: '🥛', dish: 'milk_warm',     sub: 'Saucer→Steamer',   price: 25, patience: 40 }
};

export const LEVELS = [
  {
    name: 'Sunset Rooftop',
    desc: 'Helper Roomba • Salmon & Warm Milk',
    recipes: ['salmon', 'milk'],
    hasLaser: false,
    hasKitten: false,
    vipChance: 0,
    orderInterval: 11.2,
    tipMult: 1.0,
    stars: [100, 190, 280]
  },
  {
    name: 'String-Light Rush',
    desc: 'Roomba + Stray Laser • All 3 recipes',
    recipes: ['salmon', 'tartare', 'milk'],
    hasLaser: true,
    hasKitten: false,
    vipChance: 0.15,
    orderInterval: 9.6,
    tipMult: 1.15,
    stars: [150, 260, 370]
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
    stars: [200, 330, 460]
  }
];
