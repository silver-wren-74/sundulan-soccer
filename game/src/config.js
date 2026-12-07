// Sundulan — 5v5 street soccer. One file, one job: every tunable number of
// the game lives here so the rest of the code reads like the rules of football.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch, in world units. Goals sit on the left and right touchlines.
export const PITCH = {
  x: 96,
  y: 84,
  w: 1088,
  h: 552,
  goalDepth: 34,
  goalHalf: 82,
  lineWidth: 3,
};

// A match is 180 real seconds: two 45-minute halves on the stadium clock.
export const MATCH = {
  halfSeconds: 90,
  halves: 2,
  kickoffPause: 1.4,
  goalCelebration: 2.6,
  halftimePause: 3.0,
};

export const BALL = {
  radius: 7,
  friction: 0.8, // per-second exponential damping of a free ball
  stopSpeed: 8,
  passSpeed: 460,
  shotSpeed: 720,
  maxShotZ: 30, // how high a shot can rise (its shadow stays on the grass)
  crossbarZ: 42, // a ball above this flies over the bar, not in
  trapRadius: 22, // a player this close to a slow ball traps it
  trapSpeed: 480, // a ball slower than this can be trapped (covers passes)
  controlRadius: 20,
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 168,
  sprintSpeed: 238,
  tiredSpeed: 128,
  accel: 1500,
  dribbleKick: 26, // how far ahead of a carrier the ball sits
  tackleRadius: 20,
  tackleHold: 0.25, // seconds pressed against a carrier to win the ball
  passCooldown: 0.45,
  shootCooldown: 0.8,
  shotRange: 380, // an AI shooter this close to goal pulls the trigger
  dribbleFactor: 0.85, // a carrier runs slower than a free runner
  sprintDrain: 22, // stamina per second while sprinting
  regen: 9, // stamina per second while jogging
  walkRegen: 15,
};

export const TEAMS = [
  {
    id: 0,
    name: 'Sundulan FC',
    short: 'SUN',
    shirt: '#ff7a1a',
    shirtDark: '#d95f00',
    shorts: '#f5f2ea',
    socks: '#ff7a1a',
    skin: ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#6b4423'],
    attackRight: true, // first half: Sundulan attacks the right-hand goal
    numbers: [1, 4, 5, 8, 10],
    names: ['Bagas', 'Raka', 'Dimas', 'Fajar', 'Ilham'],
  },
  {
    id: 1,
    name: 'Gelora United',
    short: 'GEL',
    shirt: '#0e9aa7',
    shirtDark: '#0b7d88',
    shorts: '#12233a',
    socks: '#0e9aa7',
    skin: ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#6b4423'],
    attackRight: false,
    numbers: [1, 2, 6, 7, 9],
    names: ['Andi', 'Budi', 'Cahyo', 'Dedi', 'Eko'],
  },
];

// 5-a-side shape, in fractions of the pitch from a team's own goal.
// [goalkeeper, left back, right back, midfielder, forward]
export const FORMATION = [
  { x: 0.045, y: 0.5, role: 'GK' },
  { x: 0.22, y: 0.24, role: 'DF' },
  { x: 0.22, y: 0.76, role: 'DF' },
  { x: 0.48, y: 0.5, role: 'MF' },
  { x: 0.68, y: 0.5, role: 'FW' },
];

export const CROWD = {
  rows: 2,
  topY: [14, 38],
  bottomY: [682, 706],
  leftX: [16, 44],
  rightX: [1236, 1264],
  count: 230,
};

export const COLORS = {
  grassA: '#3da33d',
  grassB: '#379137',
  line: 'rgba(255,255,255,0.92)',
  night: '#0d1a12',
  board: 'rgba(10, 20, 14, 0.82)',
  boardEdge: 'rgba(255,255,255,0.25)',
  gold: '#ffc93c',
};
