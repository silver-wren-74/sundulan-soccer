// Sundulan — 5v5 street soccer. One file, one job: the two attacking verbs —
// passing to a teammate and shooting at goal — and the stamina that prices
// sprinting and shooting.

import { BALL, PITCH, PLAYER, TEAMS } from './config.js';
import { dist, goalX } from './world.js';
import { clamp } from './world.js';

export function teamMates(world, teamId) {
  return world.players.filter((p) => p.team === teamId);
}

export function opponentsOf(world, teamId) {
  return world.players.filter((p) => p.team !== teamId);
}

// Pick the pass target: the teammate best placed to receive — open, ahead
// of the ball, and (when the passer aims with the mouse) near the click.
export function choosePassTarget(world, passer, aimX, aimY) {
  const mates = teamMates(world, passer.team).filter((m) => m !== passer && m.role !== 'GK');
  if (mates.length === 0) return null;
  const gx = goalX(passer.team, world.half);
  const attackDir = gx > passer.x ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const d = dist(passer.x, passer.y, m.x, m.y);
    if (d < 30) continue;
    // Openness: how far the nearest opponent is from the passing lane.
    let lanePressure = 0;
    for (const o of opponentsOf(world, passer.team)) {
      const t = clamp(((o.x - passer.x) * (m.x - passer.x) + (o.y - passer.y) * (m.y - passer.y)) / (d * d || 1), 0, 1);
      const px = passer.x + (m.x - passer.x) * t;
      const py = passer.y + (m.y - passer.y) * t;
      lanePressure = Math.max(lanePressure, 1 - dist(o.x, o.y, px, py) / 90);
    }
    const forward = ((m.x - passer.x) * attackDir) / Math.max(d, 1);
    const aimBonus = aimX === null ? 0 : -dist(m.x, m.y, aimX, aimY) / 400;
    const score = forward * 1.6 - lanePressure * 2.2 - d / 900 + aimBonus;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function passBall(world, passer, target, aimX, aimY) {
  if (passer.passCd > 0 || !world.ball.carrier) return false;
  const t = target ?? choosePassTarget(world, passer, aimX, aimY);
  if (!t) return false;
  // Lead the receiver: aim where he will be, not where he stands.
  const lead = 0.22;
  const tx = t.x + t.vx * lead;
  const ty = t.y + t.vy * lead;
  kickBall(world, passer, tx, ty, BALL.passSpeed, 0);
  world.passes[passer.team] += 1;
  passer.passCd = PLAYER.passCooldown;
  return true;
}

// A shot: aim at the far post the keeper is not covering, rise a little,
// and pay for it with stamina.
export function shootBall(world, shooter, power /* 0..1 */) {
  if (shooter.shootCd > 0 || !world.ball.carrier) return false;
  const gx = goalX(shooter.team, world.half);
  const cy = PITCH.y + PITCH.h / 2;
  const keeper = world.players.find((p) => p.team !== shooter.team && p.role === 'GK');
  const keeperY = keeper ? keeper.y : cy;
  // Aim for the corner further from the keeper, with a little error.
  const farPost = keeperY > cy ? cy - PITCH.goalHalf + 26 : cy + PITCH.goalHalf - 26;
  const err = (world.rng() - 0.5) * 30;
  const tired = 0.82 + 0.18 * (shooter.stamina / 100);
  const speed = BALL.shotSpeed * (0.72 + 0.28 * power) * tired;
  const rise = BALL.maxShotZ * (0.35 + 0.65 * power);
  kickBall(world, shooter, gx, farPost + err, speed, rise);
  world.shots[shooter.team] += 1;
  shooter.shootCd = PLAYER.shootCooldown;
  shooter.stamina = Math.max(0, shooter.stamina - 9);
  return true;
}

export function kickBall(world, kicker, tx, ty, speed, rise) {
  const ball = world.ball;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = rise;
  ball.z = 0;
  ball.carrier = null;
  kicker.hasBall = false;
  ball.lastTouch = kicker;
  ball.kickT = 0; // grace: the kicker's own body cannot block his kick
  kicker.face = Math.atan2(dy, dx);
}

// A loose ball is trapped by the first player close enough to a ball slow
// enough to control — passes arrive under the trap speed, shots do not.
// The player who just kicked it gets a short grace, or he would trap his
// own pass before it leaves his feet.
export function tryTrap(world) {
  const ball = world.ball;
  if (ball.carrier) return;
  if (Math.hypot(ball.vx, ball.vy) > BALL.trapSpeed) return;
  let best = null;
  let bestD = BALL.trapRadius;
  for (const p of world.players) {
    if (p === ball.lastTouch && ball.kickT < 0.3) continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    ball.carrier = best;
    best.hasBall = true;
    ball.vx = 0;
    ball.vy = 0;
  }
}

// A defender glued to the carrier for tackleHold seconds pokes it loose.
export function tryTackle(world, dt) {
  const ball = world.ball;
  if (!ball.carrier) return;
  const carrier = ball.carrier;
  for (const o of opponentsOf(world, carrier.team)) {
    if (dist(o.x, o.y, carrier.x, carrier.y) < PLAYER.tackleRadius) {
      o.tackleT += dt;
      if (o.tackleT >= PLAYER.tackleHold) {
        // The ball spills loose, slowly, toward the tackler's own half —
        // a poke, not a clearance: the tackler is first to it.
        const gx = goalX(o.team, world.half);
        const dir = gx > carrier.x ? 1 : -1;
        kickBall(world, o, carrier.x + dir * 60, carrier.y + (world.rng() - 0.5) * 120, 130, 0);
        ball.lastTouch = o;
        o.tackleT = 0;
        return;
      }
    } else {
      o.tackleT = Math.max(0, o.tackleT - dt * 2);
    }
  }
}

export { TEAMS };
