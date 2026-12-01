// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day (dawn to dawn), in seconds of play. */
export const DAY_LENGTH = 100;

/** Survive this many full days to win. */
export const DAYS_TO_WIN = 3;

export const PLAYER = {
  radius: 16,
  speed: 230,
  wadeSpeed: 130,
  gatherRange: 64,
  gatherCooldown: 0.45,
  invulnerable: 1.2,
};

/** Drain per second. Thirst falls faster; the midday heat multiplies both. */
export const NEEDS = {
  hungerDrain: 0.55,
  thirstDrain: 0.9,
  heatMultiplier: 2.2,
  stormThirstMultiplier: 1.8,
  starveDamage: 2.5,
  heatDamage: 4,
  regenRate: 1.5,
};

/** Day fraction [start, end) of the scorching midday window. */
export const HEAT_WINDOW = { start: 0.40, end: 0.58 };
/** Day fraction at which night falls and scorpions come out. */
export const NIGHT_START = 0.62;
export const NIGHT_END = 0.97;

export const SCORPION = {
  radius: 14,
  speed: 150,
  damage: 12,
  spawnInterval: 14,
  maxAlive: 3,
};

export const STORM = {
  minGap: 38,
  maxGap: 65,
  duration: 9,
  push: 90,
};

/** What each resource gives when gathered, and how long it takes to grow back. */
export const RESOURCES = {
  cactus: { yield: { cactus: 1, fiber: 1 }, regrow: 14, label: 'Kaktus' },
  palm: { yield: { dates: 3 }, regrow: 20, label: 'Kurma' },
  bush: { yield: { wood: 2 }, regrow: 12, label: 'Semak kering' },
  rock: { yield: { stone: 2 }, regrow: 18, label: 'Batu' },
  pond: { yield: { water: 2 }, regrow: 6, label: 'Air oasis' },
};

/** What each building costs, and what it does. */
export const BUILDINGS = {
  tent: { cost: { wood: 3 }, label: 'Tenda', hint: 'naungan dari panas & badai' },
  well: { cost: { stone: 3, wood: 1 }, label: 'Sumur', hint: 'air tanpa batas di dekat oasis' },
  torch: { cost: { wood: 1, fiber: 1 }, label: 'Obor', hint: 'cahaya & usir kalajengking' },
};

/** What eating and drinking restore. */
export const CONSUME = {
  dates: { hunger: 26, thirst: 4, label: 'Makan kurma' },
  cactus: { hunger: 10, thirst: 16, label: 'Makan kaktus' },
  water: { hunger: 0, thirst: 30, label: 'Minum air' },
};

export const PALETTE = {
  sandLight: '#e8c37a',
  sand: '#dcb265',
  sandDark: '#c99a4e',
  dune: '#b98a44',
  water: '#3fa7c4',
  waterDeep: '#2b7f9e',
  palmTrunk: '#8a5a33',
  palmLeaf: '#4d8a3f',
  cactus: '#3f8f4f',
  rock: '#8d8578',
  bush: '#a08048',
  playerCloak: '#e8e0c8',
  playerHat: '#c98f3d',
  scorpion: '#5a3a28',
  tent: '#d96f3c',
  torchGlow: '#ffb347',
  night: '#0d1b3a',
  dusk: '#ff7e3d',
  panel: 'rgba(43, 29, 18, 0.88)',
  text: '#fdf3d8',
  muted: '#d8c49a',
  danger: '#ff5a4e',
  good: '#7ed957',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'oasis-gurun.best';
