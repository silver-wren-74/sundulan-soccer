// Sundulan — 5v5 street soccer. One file, one job: the brains of the nine
// players the human does not control — pressing, marking, making runs, the
// goalkeeper, and the away team's attacks.

import { BALL, PITCH, PLAYER } from './config.js';
import { clamp, dist, goalX } from './world.js';
import { movePlayer } from './physics.js';
import { choosePassTarget, kickBall, opponentsOf, passBall, shootBall, teamMates } from './tactics.js';

export function stepAI(world, dt) {
  const ball = world.ball;
  for (const p of world.players) {
    if (p === world.controlled && p.team === 0) continue; // the human
    if (p.role === 'GK') {
      stepKeeper(world, p, dt);
      continue;
    }
    // Anyone with the ball attacks it: dribble, pass under pressure,
    // shoot in range — a defender who wins it does not stand on it.
    if (ball.carrier === p) {
      stepCarrier(world, p, dt);
      continue;
    }
    stepOutfield(world, p, dt);
  }
}

// One brain for every outfielder on either team, so neither side has a
// built-in edge: attack means pushing up and offering a lane; defence means
// the two nearest hunting the carrier's feet while the rest mark goal-side.
function stepOutfield(world, p, dt) {
  const ball = world.ball;
  if (ball.carrier && ball.carrier.team === p.team) {
    const gx = goalX(p.team, world.half);
    const attackDir = gx > PITCH.x + PITCH.w / 2 ? 1 : -1;
    const spread = p.index === 1 ? -0.18 : p.index === 2 ? 0.18 : 0;
    const tx = clamp(p.homeX + attackDir * 150 + ball.x * 0.22, PITCH.x + 40, PITCH.x + PITCH.w - 40);
    const ty = clamp(p.homeY + spread * PITCH.h + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.25, PITCH.y + 40, PITCH.y + PITCH.h - 40);
    return chase(world, p, tx, ty, dt);
  }
  // Defence: the two nearest outfielders press, the rest mark goal-side.
  const mates = teamMates(world, p.team).filter((m) => m.role !== 'GK');
  const target = ball.carrier ?? ball;
  const sorted = mates.slice().sort((a, b) => dist(a.x, a.y, target.x, target.y) - dist(b.x, b.y, target.x, target.y));
  if (sorted[0] === p || sorted[1] === p) {
    p.sprinting = dist(p.x, p.y, target.x, target.y) > 60;
    return chase(world, p, target.x, target.y, dt);
  }
  const ogx = goalX(1 - p.team, world.half);
  const mx = ball.x + (ogx - ball.x) * 0.25;
  const my = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.6;
  return chase(world, p, clamp(mx, PITCH.x + 40, PITCH.x + PITCH.w - 40), clamp(my, PITCH.y + 40, PITCH.y + PITCH.h - 40), dt);
}

// The ball-carrier: dribble at goal, pass when pressed, shoot in range.
function stepCarrier(world, p, dt) {
  const gx = goalX(p.team, world.half);
  const cy = PITCH.y + PITCH.h / 2;
  const goalD = dist(p.x, p.y, gx, cy);
  const presser = opponentsOf(world, p.team)
    .map((o) => dist(o.x, o.y, p.x, p.y))
    .reduce((a, b) => Math.min(a, b), Infinity);
  p.sprinting = goalD > 200 && presser > 60;
  if (goalD < PLAYER.shotRange && p.shootCd <= 0) {
    // Close in, finish: shoot on sight inside the box, usually from range.
    if (goalD < 150 || world.rng() < 0.7) {
      shootBall(world, p, 0.55 + world.rng() * 0.45);
      return;
    }
  }
  if (presser < 46 && p.passCd <= 0) {
    const target = choosePassTarget(world, p, null, null);
    if (target && world.rng() < 0.8) {
      passBall(world, p, target, null, null);
      return;
    }
  }
  // Dribble: at the goal, but steer around the nearest defender.
  let dx = gx - p.x;
  let dy = cy - p.y;
  const near = opponentsOf(world, p.team)
    .slice()
    .sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
  if (near && dist(near.x, near.y, p.x, p.y) < 70) {
    const away = Math.atan2(p.y - near.y, p.x - near.x);
    dx += Math.cos(away) * 120;
    dy += Math.sin(away) * 120;
  }
  const len = Math.hypot(dx, dy) || 1;
  movePlayer(world, p, dt, dx / len, dy / len);
}

function stepKeeper(world, p, dt) {
  const ball = world.ball;
  const ogx = goalX(1 - p.team, world.half); // the goal this keeper guards
  const cy = PITCH.y + PITCH.h / 2;
  // A keeper who has just saved it does not stand on the ball: distribute
  // to the most open teammate, or clear long to the forward.
  if (ball.carrier === p && p.passCd <= 0) {
    const target = choosePassTarget(world, p, null, null);
    if (target) {
      passBall(world, p, target, null, null);
      return;
    }
    const fw = teamMates(world, p.team).find((m) => m.role === 'FW');
    if (fw) kickBall(world, p, fw.x, fw.y, BALL.passSpeed, 0);
    return;
  }
  const lineX = ogx < PITCH.x + PITCH.w / 2 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  const dirToGoal = ogx < PITCH.x + PITCH.w / 2 ? 1 : -1;
  // A carrier running at this goal: rush out and smother the dribble
  // instead of waiting on the line to be walked around.
  const carrier = ball.carrier;
  if (carrier && carrier.team !== p.team && dist(carrier.x, carrier.y, ogx, cy) < 300) {
    p.sprinting = true;
    return chase(world, p, carrier.x, carrier.y, dt);
  }
  // Stand on the line, shading toward the ball; come out when it is close.
  const ballNear = dist(ball.x, ball.y, ogx, cy) < 260;
  const comeOut = ballNear && !ball.carrier ? 46 : 0;
  const tx = lineX + dirToGoal * comeOut;
  const ty = clamp(cy + (ball.y - cy) * 0.42, cy - PITCH.goalHalf + 12, cy + PITCH.goalHalf - 12);
  // A shot flying at the keeper's goal: dive across its line, early enough
  // to reach the far corner the shooter is aiming for.
  if (!ball.carrier && Math.hypot(ball.vx, ball.vy) > 420) {
    const towardsGoal = (ogx < PITCH.x + PITCH.w / 2 && ball.vx < 0) || (ogx > PITCH.x + PITCH.w / 2 && ball.vx > 0);
    if (towardsGoal && Math.abs(ball.x - ogx) < 520) {
      p.sprinting = true;
      return chase(world, p, tx, clamp(ball.y, cy - PITCH.goalHalf, cy + PITCH.goalHalf), dt);
    }
  }
  p.sprinting = false;
  chase(world, p, tx, ty, dt);
}

// Steer toward a point, easing off inside a small radius so players
// settle instead of orbiting their spot.
function chase(world, p, tx, ty, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) {
    movePlayer(world, p, dt, 0, 0);
    p.vx *= 0.86;
    p.vy *= 0.86;
    return;
  }
  movePlayer(world, p, dt, dx / d, dy / d);
}
