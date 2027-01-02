// =========================================================================
// DEFENSIVE LOCALSTORAGE PERSISTENCE (v2 SCHEMA + LEGACY STAR MIGRATION)
// =========================================================================
const STORAGE_KEY = 'alley_cat_bistro_v2';
const LEGACY_STARS_KEY = 'alley_cat_bistro_stars_v1';

const DEFAULT_PREFS = {
  musicEnabled: true,
  sfxEnabled: true,
  reduceMotion: false,
  joystickSize: 'M',     // 'S' | 'M' | 'L'
  joystickOpacity: 0.78  // 0.35..1.0
};

function createDefaultData() {
  return {
    version: 2,
    shifts: {},       // { [levelId]: { bestScore, bestStars, perfect, seenIntro } }
    seenRecipes: [],  // string[]
    prefs: { ...DEFAULT_PREFS }
  };
}

let cache = null;

function sanitizeShiftEntry(raw) {
  const e = raw && typeof raw === 'object' ? raw : {};
  return {
    bestScore: Math.max(0, Number.isFinite(Number(e.bestScore)) ? Math.floor(Number(e.bestScore)) : 0),
    bestStars: Math.max(0, Math.min(3, Number.isFinite(Number(e.bestStars)) ? Math.floor(Number(e.bestStars)) : 0)),
    perfect: Boolean(e.perfect),
    seenIntro: Boolean(e.seenIntro)
  };
}

function sanitizeData(raw) {
  const d = createDefaultData();
  if (!raw || typeof raw !== 'object') return d;
  if (raw.shifts && typeof raw.shifts === 'object') {
    for (const [k, v] of Object.entries(raw.shifts)) {
      d.shifts[k] = sanitizeShiftEntry(v);
    }
  }
  if (Array.isArray(raw.seenRecipes)) {
    d.seenRecipes = raw.seenRecipes.filter(x => typeof x === 'string');
  }
  if (raw.prefs && typeof raw.prefs === 'object') {
    const p = raw.prefs;
    d.prefs.musicEnabled = p.musicEnabled !== undefined ? Boolean(p.musicEnabled) : true;
    d.prefs.sfxEnabled = p.sfxEnabled !== undefined ? Boolean(p.sfxEnabled) : true;
    d.prefs.reduceMotion = Boolean(p.reduceMotion);
    d.prefs.joystickSize = (p.joystickSize === 'S' || p.joystickSize === 'M' || p.joystickSize === 'L') ? p.joystickSize : 'M';
    const op = Number(p.joystickOpacity);
    d.prefs.joystickOpacity = Number.isFinite(op) ? Math.max(0.35, Math.min(1.0, op)) : 0.78;
  }
  return d;
}

export function loadStorage() {
  if (cache) return cache;
  let data = createDefaultData();
  try {
    const raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      data = sanitizeData(JSON.parse(raw));
    }
    // Migrate legacy stars array if v2 has none yet
    const leg = window.localStorage && window.localStorage.getItem(LEGACY_STARS_KEY);
    if (leg) {
      const arr = JSON.parse(leg);
      if (Array.isArray(arr)) {
        arr.forEach((st, idx) => {
          const id = 'shift_' + (idx + 1);
          const n = Math.max(0, Math.min(3, Math.floor(Number(st) || 0)));
          if (n > 0) {
            const cur = data.shifts[id] || sanitizeShiftEntry(null);
            if (n > cur.bestStars) { cur.bestStars = n; data.shifts[id] = cur; }
          }
        });
      }
    }
  } catch (_) {}
  cache = data;
  return cache;
}

export function saveStorage() {
  try {
    if (cache && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    }
  } catch (_) {}
}

export function getShiftProgress(levelId) {
  const d = loadStorage();
  return d.shifts[levelId] ? { ...d.shifts[levelId] } : { bestScore: 0, bestStars: 0, perfect: false, seenIntro: false };
}

export function recordShiftResult(levelId, score, stars, perfect) {
  const d = loadStorage();
  const prev = d.shifts[levelId] ? { ...d.shifts[levelId] } : { bestScore: 0, bestStars: 0, perfect: false, seenIntro: false };
  const isNewBest = score > prev.bestScore;
  d.shifts[levelId] = {
    bestScore: Math.max(prev.bestScore, Math.max(0, Math.floor(score || 0))),
    bestStars: Math.max(prev.bestStars, Math.max(0, Math.min(3, Math.floor(stars || 0)))),
    perfect: prev.perfect || Boolean(perfect),
    seenIntro: true
  };
  saveStorage();
  return { isNewBest, entry: d.shifts[levelId], prevStars: prev.bestStars };
}

export function markIntroSeen(levelId) {
  const d = loadStorage();
  const cur = d.shifts[levelId] || { bestScore: 0, bestStars: 0, perfect: false, seenIntro: false };
  if (!cur.seenIntro) {
    cur.seenIntro = true;
    d.shifts[levelId] = cur;
    saveStorage();
  }
}

export function hasSeenRecipe(recipeId) {
  return loadStorage().seenRecipes.includes(recipeId);
}

export function markRecipeSeen(recipeId) {
  const d = loadStorage();
  if (!d.seenRecipes.includes(recipeId)) {
    d.seenRecipes.push(recipeId);
    saveStorage();
  }
}

export function getPrefs() {
  return { ...loadStorage().prefs };
}

export function updatePrefs(patch) {
  const d = loadStorage();
  Object.assign(d.prefs, patch || {});
  d.prefs.joystickOpacity = Math.max(0.35, Math.min(1.0, Number(d.prefs.joystickOpacity) || 0.78));
  if (d.prefs.joystickSize !== 'S' && d.prefs.joystickSize !== 'M' && d.prefs.joystickSize !== 'L') {
    d.prefs.joystickSize = 'M';
  }
  saveStorage();
  return { ...d.prefs };
}

export function getTotalStars(levelIds) {
  const d = loadStorage();
  const ids = Array.isArray(levelIds) ? levelIds : Object.keys(d.shifts);
  let sum = 0;
  for (const id of ids) {
    const e = d.shifts[id];
    if (e) sum += e.bestStars || 0;
  }
  return sum;
}
