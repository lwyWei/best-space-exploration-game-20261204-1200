// config.js — the constants and named places of Starlight Cartographer.
// One job: every number and name the rest of the game shares, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SHIP = {
  radius: 14,
  thrustAccel: 170,
  maxSpeed: 430,
  drag: 0.10,
  brake: 260,
  turnSpeed: 4.6,
  fuelBurn: 1.05, // per second at full thrust
  fuelMax: 100,
  oxygenMax: 100,
  oxygenDrain: 0.16, // per second, about 10 minutes of air
  hullMax: 100,
};

export const SCAN = {
  range: 260,
  seconds: 2.0,
};

export const LAND = {
  range: 46, // extra distance beyond a planet's radius
  maxSpeed: 70,
  surveySeconds: 3.0,
};

export const DOCK = {
  range: 130,
  maxSpeed: 70,
};

export const GATE = {
  range: 110,
};

// The three star systems of the Veridian Reach, in jump order.
export const SYSTEM_NAMES = ['Veridian', 'Ember', 'Frostfall'];
export const SYSTEM_COLORS = ['#ffd76a', '#ff9a4d', '#8fd8ff'];
export const SYSTEM_SUBTITLES = [
  'Home system of the survey fleet',
  'A young red giant, rich in ore',
  'A cold blue giant, hiding old relics',
];

// Planet names, one pool per system, each with a type and a signature resource.
export const PLANET_POOLS = [
  [
    { name: 'Thalassa', type: 'Ocean world', color: '#3fa7d6', resource: 'water', amount: 24 },
    { name: 'Kestrel', type: 'Rocky world', color: '#c98a5a', resource: 'ore', amount: 30 },
    { name: 'Vireo', type: 'Jungle world', color: '#5fbf6a', resource: 'water', amount: 18 },
    { name: 'Halcyon', type: 'Desert world', color: '#e0b25e', resource: 'ore', amount: 22 },
    { name: 'Nadir', type: 'Relic world', color: '#b48ce8', resource: 'artifact', amount: 2 },
  ],
  [
    { name: 'Cinder', type: 'Volcanic world', color: '#e05a3a', resource: 'ore', amount: 36 },
    { name: 'Pyre', type: 'Lava world', color: '#ff7a2a', resource: 'ore', amount: 28 },
    { name: 'Ashen', type: 'Rocky world', color: '#8a7f78', resource: 'ore', amount: 20 },
    { name: 'Emberlyn', type: 'Relic world', color: '#d98ce8', resource: 'artifact', amount: 2 },
    { name: 'Soot', type: 'Carbon world', color: '#5a5560', resource: 'ore', amount: 26 },
  ],
  [
    { name: 'Glaciem', type: 'Ice world', color: '#bfe8ff', resource: 'water', amount: 30 },
    { name: 'Boreas', type: 'Frozen world', color: '#9fd0e8', resource: 'water', amount: 22 },
    { name: 'Vostok', type: 'Relic world', color: '#a58ce8', resource: 'artifact', amount: 2 },
    { name: 'Pale', type: 'Tundra world', color: '#d8e4e8', resource: 'water', amount: 16 },
    { name: 'Hollow', type: 'Hollow world', color: '#7f8fa8', resource: 'ore', amount: 24 },
  ],
];

export const RESOURCE_LABELS = {
  ore: 'Ore',
  water: 'Water',
  artifact: 'Artifacts',
};

export const RESOURCE_PRICES = { ore: 4, water: 5, artifact: 60 };

export const MISSION_DEFS = [
  { id: 'first-scan', title: 'First Light', desc: 'Scan your first planet (fly close, hold E)', target: 1 },
  { id: 'cartographer', title: 'Cartographer', desc: 'Survey 4 planets (land with L, hold still)', target: 4 },
  { id: 'prospector', title: 'Prospector', desc: 'Collect 30 ore', target: 30 },
  { id: 'relic-hunter', title: 'Relic Hunter', desc: 'Recover 2 artifacts', target: 2 },
  { id: 'master-chart', title: 'Master Chart', desc: 'Visit all 3 star systems', target: 3 },
];

export const FLARE = {
  period: 48, // seconds between flares
  warnSeconds: 5,
  flareSeconds: 9,
  dps: 9, // hull damage per second while exposed
};

export const PIRATE = {
  count: 2,
  aggroRange: 620,
  fireRange: 480,
  fireCooldown: 2.4,
  bulletSpeed: 260,
  bulletDamage: 6,
  hull: 30,
  bounty: 40,
};

export const ASTEROID = {
  beltCount: 26,
  radiusMin: 10,
  radiusMax: 26,
  damage: 12,
};
