// Sundulan — 5v5 street soccer. One file, one job: the ball's physics —
// rolling, friction, bouncing off the boards, rising on a shot, and the
// moment it crosses a goal line.

import { BALL, PITCH, PLAYER } from './config.js';
import { clamp } from './world.js';

export function stepBall(world, dt) {
  const ball = world.ball;
  if (ball.carrier) {
    // Dribbling: the ball rides a step ahead of its carrier.
    const c = ball.carrier;
    const bx = c.x + Math.cos(c.face) * PLAYER.dribbleKick;
    const by = c.y + Math.sin(c.face) * PLAYER.dribbleKick;
    ball.vx = (bx - ball.x) / Math.max(dt, 0.001);
    ball.vy = (by - ball.y) / Math.max(dt, 0.001);
    ball.x = bx;
    ball.y = by;
    ball.z = 0;
    ball.vz = 0;
    pushTrail(ball);
    return;
  }
  ball.vx *= Math.exp(-BALL.friction * dt);
  ball.vy *= Math.exp(-BALL.friction * dt);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.kickT += dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt; // gravity pulls a rising shot back down
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      // A bouncing ball loses a little of its roll on landing.
      ball.vx *= 0.82;
      ball.vy *= 0.82;
    }
  }
  if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed && ball.z === 0) {
    ball.vx = 0;
    ball.vy = 0;
  }
  deflectOffPlayers(world);
  bounceOffBoards(world);
  pushTrail(ball);
}

// A fast loose ball that runs into a player is blocked by his body: it
// deflects away, slower — that is how a keeper saves a shot and how a
// defender blocks a pass. The kicker gets a short grace so his own kick
// never bounces straight back off him.
function deflectOffPlayers(world) {
  const ball = world.ball;
  if (ball.z > BALL.crossbarZ) return; // over everyone's head
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 240) return;
  for (const p of world.players) {
    if (p === ball.lastTouch && ball.kickT < 0.3) continue;
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d >= PLAYER.radius + BALL.radius) continue;
    const nx = dx / (d || 1);
    const ny = dy / (d || 1);
    // Reflect the velocity about the body's normal and kill most of it.
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot >= 0) continue; // already moving away from this body
    ball.vx = (ball.vx - 2 * dot * nx) * 0.35;
    ball.vy = (ball.vy - 2 * dot * ny) * 0.35;
    ball.x = p.x + nx * (PLAYER.radius + BALL.radius + 1);
    ball.y = p.y + ny * (PLAYER.radius + BALL.radius + 1);
    return; // one body per frame is enough
  }
}

function pushTrail(ball) {
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.pop();
}

// The pitch is walled except for the two goal mouths. A ball that crosses
// a goal line inside the mouth, under the bar, is a goal; anything else
// bounces back into play.
export function bounceOffBoards(world) {
  const ball = world.ball;
  const { x, y, w, h, goalHalf } = PITCH;
  const cy = y + h / 2;
  const inMouth = Math.abs(ball.y - cy) < goalHalf;
  if (ball.x < x + BALL.radius) {
    if (inMouth && ball.z < BALL.crossbarZ) return; // on its way in
    ball.x = x + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.86;
  }
  if (ball.x > x + w - BALL.radius) {
    if (inMouth && ball.z < BALL.crossbarZ) return;
    ball.x = x + w - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.86;
  }
  if (ball.y < y + BALL.radius) {
    ball.y = y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.86;
  }
  if (ball.y > y + h - BALL.radius) {
    ball.y = y + h - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.86;
  }
}

// Returns the scoring team id (0 or 1) when the ball is fully over a line
// inside a mouth and under the bar, else null. Team 0 attacks right in
// half 1 and left in half 2; team 1 is the mirror of that.
export function checkGoal(world) {
  const ball = world.ball;
  const { x, w, goalHalf } = PITCH;
  const cy = PITCH.y + PITCH.h / 2;
  if (Math.abs(ball.y - cy) >= goalHalf) return null;
  if (ball.z >= BALL.crossbarZ) return null;
  if (ball.x < x - 2) return world.half === 1 ? 1 : 0; // left goal
  if (ball.x > x + w + 2) return world.half === 1 ? 0 : 1; // right goal
  return null;
}

export function movePlayer(world, p, dt, mx, my) {
  // mx, my is a unit wish-direction; the player accelerates toward it.
  const speed = playerSpeed(p);
  const len = Math.hypot(mx, my) || 1;
  const wantX = (mx / len) * speed;
  const wantY = (my / len) * speed;
  p.vx += clamp(wantX - p.vx, -PLAYER.accel * dt, PLAYER.accel * dt);
  p.vy += clamp(wantY - p.vy, -PLAYER.accel * dt, PLAYER.accel * dt);
  p.x = clamp(p.x + p.vx * dt, PITCH.x + PLAYER.radius, PITCH.x + PITCH.w - PLAYER.radius);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + PLAYER.radius, PITCH.y + PITCH.h - PLAYER.radius);
  if (Math.hypot(p.vx, p.vy) > 24) p.face = Math.atan2(p.vy, p.vx);
}

export function playerSpeed(p) {
  const staminaFactor = 0.72 + 0.28 * (p.stamina / 100);
  const dribble = p.hasBall ? PLAYER.dribbleFactor : 1;
  if (p.sprinting && p.stamina > 1) return PLAYER.sprintSpeed * staminaFactor * dribble;
  if (p.stamina < 25) return PLAYER.tiredSpeed * dribble;
  return PLAYER.walkSpeed * staminaFactor * dribble;
}

export function updateStamina(p, dt) {
  if (p.sprinting && Math.hypot(p.vx, p.vy) > 60) {
    p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  } else if (Math.hypot(p.vx, p.vy) < 60) {
    p.stamina = Math.min(100, p.stamina + PLAYER.walkRegen * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + PLAYER.regen * dt);
  }
}
