// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so nothing below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** How far the turkey must run, in metres, to reach the forest and escape. */
export const ESCAPE_DISTANCE = 1000;

/** Pixels the turkey covers per metre of distance. */
export const PX_PER_METRE = 40;

export const TURKEY = {
  /** Fixed screen x: the world scrolls past the turkey, not the other way. */
  x: 250,
  width: 76,
  height: 64,
  slideHeight: 34,
  /** How long a slide lasts, in seconds. */
  slideTime: 0.5,
  jumpVelocity: 1100,
  gravity: 2400,
  /** Brief protection right after a hit, in seconds. */
  invulnerable: 1.6,
};

export const LIVES = 3;

/** The farmer starts this far behind the turkey, in pixels. */
export const FARMER_START_GAP = 200;
/** How much closer the farmer gets on every hit. */
export const FARMER_HIT_GAIN = 150;
/** How far back the farmer is pushed by each corn cob. */
export const FARMER_CORN_PUSH = 12;
/** The gap at which the farmer grabs the turkey. */
export const FARMER_CATCH_GAP = 46;
/** The widest the gap ever grows. */
export const FARMER_MAX_GAP = 220;

export const SPEED = {
  start: 380,
  perMetre: 0.16,
  max: 720,
  /** Speed multiplier while the turkey wades through mud. */
  mud: 0.55,
};

export const SPAWN = {
  /** Seconds between obstacle spawns at the start, shrinking with distance. */
  intervalStart: 1.35,
  intervalEnd: 0.72,
  /** Seconds between corn spawns. */
  cornInterval: 1.9,
  /** Chance a corn spawn is a golden feather instead. */
  featherChance: 0.12,
};

/** Obstacle kinds, with their size, points for clearing them and spawn weight. */
export const OBSTACLES = {
  oven: { width: 92, height: 118, clearPoints: 5, weight: 3, jump: true },
  fence: { width: 26, height: 78, clearPoints: 3, weight: 3, jump: true },
  hay: { width: 84, height: 62, clearPoints: 3, weight: 3, jump: true },
  pumpkin: { width: 58, height: 52, clearPoints: 3, weight: 2, jump: true },
  knife: { width: 34, height: 150, clearPoints: 8, weight: 3, slide: true },
  mud: { width: 130, height: 14, clearPoints: 0, weight: 2, mud: true },
};

export const PICKUP = {
  corn: { size: 30, points: 10 },
  feather: { size: 30, points: 50 },
};

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fcb69f',
  skyBottom: '#ffe9c9',
  sun: '#fff3b0',
  cloud: '#fff8ec',
  hillFar: '#c9a86a',
  hillNear: '#a9803e',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  ground: '#8a5a2b',
  grass: '#5d8a3c',
  grassLight: '#7ba94e',
  fence: '#6b4423',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a1e'],
  turkeyHead: '#e8e0d0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  turkeyLeg: '#e8a33c',
  farmerShirt: '#3b6ea5',
  farmerOveralls: '#2f4d6d',
  farmerHat: '#d9c27a',
  farmerSkin: '#e8b98a',
  oven: '#3d3d46',
  ovenDoor: '#23232b',
  ovenFire: '#ff7a1a',
  ovenGlow: '#ffb347',
  knifeBlade: '#d7dce3',
  knifeHandle: '#5b3a1e',
  knifeRope: '#8a6d3b',
  hay: '#e0b64f',
  pumpkin: '#e8722a',
  mud: '#5b3a1e',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  feather: '#ffd94d',
  heart: '#e5534b',
  heartEmpty: '#5a4632',
  hudPanel: 'rgba(43, 26, 10, 0.72)',
  hudText: '#fff6e6',
  hudMuted: '#ffd9a0',
  titlePanel: 'rgba(43, 26, 10, 0.78)',
  danger: '#e5534b',
  safe: '#7ba94e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
