// Sundulan — 5v5 street soccer. One file, one job: the match state — the
// two teams, the ball, the score, the clock — and the transitions between
// kickoff, play, goal, half-time and full-time.

import { BALL, FORMATION, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { mulberry32, range } from './rng.js';

export function goalX(teamId, half) {
  // The goal a team attacks. Teams swap ends at half-time.
  const attacksRight = half === 1 ? TEAMS[teamId].attackRight : !TEAMS[teamId].attackRight;
  return attacksRight ? PITCH.x + PITCH.w : PITCH.x;
}

export function ownGoalX(teamId, half) {
  return goalX(1 - teamId, half);
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    phase: 'title', // title | kickoff | play | goal | halftime | fulltime | paused
    phaseT: 0,
    half: 1,
    elapsed: 0, // real seconds of football played
    score: [0, 0],
    shots: [0, 0],
    passes: [0, 0],
    possession: [0, 0], // seconds each team held the ball
    crowdExcite: 0.15,
    lastScorer: null,
    goalScorerTeam: null,
    goalBanner: '',
    message: '',
    players: [],
    ball: null,
    controlled: null, // the human's player
    kickoffTeam: 0,
    pausedFrom: null,
  };
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < 5; i++) {
      world.players.push(makePlayer(world, t, i));
    }
  }
  world.ball = {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    carrier: null,
    lastTouch: null,
    kickT: 1,
    trail: [],
  };
  placeForKickoff(world, 0);
  world.controlled = world.players[4]; // the home forward starts on the ball
  return world;
}

function makePlayer(world, teamId, index) {
  const team = TEAMS[teamId];
  return {
    team: teamId,
    index,
    role: FORMATION[index].role,
    number: team.numbers[index],
    name: team.names[index],
    skin: team.skin[(teamId * 2 + index) % team.skin.length],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    face: teamId === 0 ? 0 : Math.PI, // radians: 0 = facing right
    stamina: 100,
    sprinting: false,
    tackleT: 0,
    passCd: 0,
    shootCd: 0,
    hasBall: false,
    homeX: 0,
    homeY: 0,
    wobble: world.rng() * Math.PI * 2,
  };
}

// Put both teams on their formation spots for a kickoff by `teamId`.
export function placeForKickoff(world, teamId) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  world.kickoffTeam = teamId;
  for (const p of world.players) {
    const spot = FORMATION[p.index];
    // Formation fractions are measured from the team's own goal: a
    // goalkeeper (0.045) always stands by his own goal, a forward (0.68)
    // two-thirds up the pitch toward the goal he attacks.
    const attacksRight = goalX(p.team, world.half) > cx;
    const fx = attacksRight ? spot.x : 1 - spot.x;
    const baseX = PITCH.x + fx * PITCH.w;
    const baseY = PITCH.y + spot.y * PITCH.h;
    // The kickoff team's two forwards start beside the ball.
    if (p.team === teamId && p.index === 4) {
      p.x = cx - 26;
      p.y = cy;
    } else if (p.team === teamId && p.index === 3) {
      p.x = cx + 26;
      p.y = cy;
    } else {
      p.x = baseX;
      p.y = baseY;
    }
    p.homeX = p.x;
    p.homeY = p.y;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.tackleT = 0;
    p.face = p.team === teamId ? (goalX(p.team, world.half) > cx ? 0 : Math.PI) : p.face;
  }
  const ball = world.ball;
  ball.x = cx;
  ball.y = cy;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.carrier = null;
  ball.trail.length = 0;
  // The kickoff forward starts with the ball at his feet.
  const taker = world.players.find((p) => p.team === teamId && p.index === 4);
  ball.carrier = taker;
  taker.hasBall = true;
  world.controlled = teamId === 0 ? taker : nearestToBall(world, 0);
}

export function nearestToBall(world, teamId) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== teamId) continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// The stadium clock: 90 game-minutes over MATCH.halfSeconds*2 real seconds.
export function clockText(world) {
  const totalGameSeconds = (world.elapsed / (MATCH.halfSeconds * MATCH.halves)) * 90 * 60;
  const m = Math.floor(totalGameSeconds / 60);
  const s = Math.floor(totalGameSeconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function halfLabel(world) {
  if (world.phase === 'fulltime') return 'FULL TIME';
  if (world.phase === 'halftime') return 'HALF TIME';
  return world.half === 1 ? '1ST HALF' : '2ND HALF';
}

export function startMatch(world) {
  world.phase = 'kickoff';
  world.phaseT = 0;
  world.message = '';
}

export function celebrateGoal(world, teamId, scorer) {
  world.score[teamId] += 1;
  world.phase = 'goal';
  world.phaseT = 0;
  world.lastScorer = scorer;
  world.goalScorerTeam = teamId;
  world.crowdExcite = 1;
  const team = TEAMS[teamId];
  world.goalBanner = scorer
    ? `GOOOL! ${scorer.name.toUpperCase()} (${team.short})`
    : `GOOOL! ${team.name.toUpperCase()}`;
  world.ball.carrier = null;
  if (scorer) scorer.hasBall = false;
}

export function endHalf(world) {
  if (world.half === 1) {
    world.half = 2;
    world.phase = 'halftime';
    world.phaseT = 0;
    placeForKickoff(world, 1 - world.kickoffTeam);
  } else {
    world.phase = 'fulltime';
    world.phaseT = 0;
  }
}

// Crowd noise for the stands: dots with a home colour, seeded once.
export function makeCrowd(world) {
  const rng = mulberry32(world.seed ^ 0x9e3779b9);
  const dots = [];
  const cols = ['#ff7a1a', '#0e9aa7', '#f5f2ea', '#ffc93c', '#e5484d', '#7ec8e3'];
  const spots = [];
  for (let i = 0; i < 230; i++) {
    const side = Math.floor(rng() * 4);
    let x;
    let y;
    if (side === 0) {
      x = range(rng, 96, 1184);
      y = range(rng, 10, 62);
    } else if (side === 1) {
      x = range(rng, 96, 1184);
      y = range(rng, 668, 712);
    } else if (side === 2) {
      x = range(rng, 12, 72);
      y = range(rng, 96, 624);
    } else {
      x = range(rng, 1208, 1268);
      y = range(rng, 96, 624);
    }
    spots.push({ x, y, c: cols[Math.floor(rng() * cols.length)], p: rng() * Math.PI * 2, s: range(rng, 2.2, 3.4) });
  }
  return spots;
}

export { BALL, MATCH, PITCH, PLAYER };
