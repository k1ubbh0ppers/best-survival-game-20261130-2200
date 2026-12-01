// Every tuning number and colour for Emberfall Hollow in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day lasts this long, in seconds of play. */
export const DAY_LENGTH = 75;

export const PLAYER = {
  radius: 16,
  speed: 230,
  gatherRange: 78,
  attackRange: 64,
  attackArc: 1.1,
  attackCooldown: 0.45,
  gatherTime: 0.55,
};

export const VITALS = {
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.42,
  hungerPerSecondRain: 0.55,
  starveDamagePerSecond: 3.5,
  fireHealPerSecond: 2.2,
  shelterHealPerSecond: 1.6,
  wolfBite: 9,
  berryHunger: 18,
  meatHunger: 32,
  berryHealth: 2,
  meatHealth: 6,
};

export const RECIPES = {
  campfire: { wood: 3, stone: 2, label: 'Campfire', key: '1', blurb: 'light + warmth, wolves keep away' },
  torch: { wood: 1, fiber: 1, label: 'Torch', key: '2', blurb: 'carry light into the dark' },
  shelter: { wood: 5, fiber: 3, label: 'Shelter', key: '3', blurb: 'rest here to mend wounds' },
};

export const WOLF = {
  radius: 15,
  speed: 165,
  nightSpeed: 195,
  health: 3,
  biteCooldown: 1.1,
  fearRadius: 150,
  spawnAtNight: 2,
};

export const WORLD = {
  trees: 14,
  rocks: 9,
  bushes: 8,
  grass: 10,
  treeWood: 3,
  rockStone: 3,
  bushBerries: 3,
  grassFiber: 2,
  regrowSeconds: 45,
};

export const PALETTE = {
  grassLight: '#5d8a4a',
  grassDark: '#4a7038',
  grassDry: '#7d9150',
  dirt: '#6b5233',
  treeTrunk: '#5a3d24',
  treeLeaf: '#2f6b2f',
  treeLeafDark: '#245224',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c0392b',
  fiber: '#c9b458',
  playerCloak: '#c96a2e',
  playerHood: '#8e3b1e',
  playerSkin: '#e8b98a',
  wolf: '#7a7f8c',
  wolfDark: '#565b66',
  fireCore: '#ffd23e',
  fireMid: '#ff7b2e',
  fireEdge: '#e53d1a',
  panel: 'rgba(16, 20, 14, 0.82)',
  panelEdge: '#3d4a2e',
  text: '#f2ead8',
  muted: '#b8ac8e',
  danger: '#ff5a4e',
  good: '#8fd14f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survival (days) is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-hollow.best-days';
