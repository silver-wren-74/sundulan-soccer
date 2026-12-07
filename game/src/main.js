// Sundulan — 5v5 street soccer. One file, one job: the game loop — reading
// input, advancing the match, and handing every frame to the renderer.

import { CANVAS_H, CANVAS_W, MATCH, PITCH } from './config.js';
import { createWorld, endHalf, makeCrowd, nearestToBall, placeForKickoff, startMatch, celebrateGoal } from './world.js';
import { createInput, consumeEdges } from './input.js';
import { checkGoal, movePlayer, stepBall, updateStamina } from './physics.js';
import { passBall, shootBall, tryTackle, tryTrap } from './tactics.js';
import { stepAI } from './ai.js';
import { createAudio } from './audio.js';
import { burstConfetti, drawWorld, stepConfetti } from './render.js';
import { poseShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || String((Date.now() % 2147483647) + 1));
const world = createWorld(seed);
const crowd = makeCrowd(world);
const input = createInput(canvas);
const audio = createAudio();
const shot = shotFromUrl();
if (shot) {
  // A screenshot scene: pose it once and freeze the clock on that moment.
  // The game loop still draws every frame, so the shot is a live render.
  poseShot(world, shot, audio);
  world.frozen = true;
}

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  const edges = consumeEdges(input);
  step(world, dt, edges);
  drawWorld(ctx, world, crowd, input, time);
  requestAnimationFrame(frame);
}

function step(world, dt, edges) {
  // The human's keys work in every phase that listens.
  if (edges.confirm || edges.mouseClicked) audio.unlock();
  if (edges.confirm && world.phase === 'title') {
    audio.click();
    startMatch(world);
    return;
  }
  if (edges.mouseClicked && world.phase === 'title') {
    audio.click();
    startMatch(world);
    return;
  }
  if (edges.pause && (world.phase === 'play' || world.phase === 'paused')) {
    world.phase = world.phase === 'paused' ? world.pausedFrom || 'play' : 'paused';
    if (world.phase === 'paused') world.pausedFrom = 'play';
    return;
  }
  if (edges.restart && (world.phase === 'fulltime' || world.phase === 'paused')) {
    restartMatch();
    return;
  }
  if (edges.mouseClicked && world.phase === 'fulltime') {
    restartMatch();
    return;
  }
  if (world.phase === 'title' || world.phase === 'paused' || world.phase === 'fulltime') return;
  if (world.frozen) {
    // A posed screenshot: the world holds still, the crowd still breathes.
    world.crowdExcite = Math.max(0.1, world.crowdExcite - dt * 0.02);
    return;
  }

  world.phaseT += dt;
  if (world.phase === 'kickoff') {
    if (world.phaseT >= MATCH.kickoffPause) {
      world.phase = 'play';
      world.phaseT = 0;
    }
    stepBall(world, dt);
    return;
  }
  if (world.phase === 'goal') {
    stepConfetti(dt);
    world.crowdExcite = Math.max(0.15, world.crowdExcite - dt * 0.25);
    if (world.phaseT >= MATCH.goalCelebration) {
      // The team that conceded kicks off again.
      placeForKickoff(world, 1 - world.goalScorerTeam);
      world.phase = 'kickoff';
      world.phaseT = 0;
    }
    stepBall(world, dt);
    return;
  }
  if (world.phase === 'halftime') {
    if (world.phaseT >= MATCH.halftimePause) {
      world.phase = 'kickoff';
      world.phaseT = 0;
    }
    return;
  }
  if (world.phase !== 'play') return;

  // --- the match itself ---
  world.elapsed += dt;
  const carrier = world.ball.carrier;
  if (carrier) world.possession[carrier.team] += dt;

  // Half-time and full-time arrive on the stadium clock.
  if (world.half === 1 && world.elapsed >= MATCH.halfSeconds) {
    audio.whistle(2);
    endHalf(world);
    return;
  }
  if (world.half === 2 && world.elapsed >= MATCH.halfSeconds * MATCH.halves) {
    audio.whistle(3);
    endHalf(world);
    return;
  }

  stepHuman(world, dt, edges);
  stepAI(world, dt);
  for (const p of world.players) {
    p.passCd = Math.max(0, p.passCd - dt);
    p.shootCd = Math.max(0, p.shootCd - dt);
    updateStamina(p, dt);
  }
  stepBall(world, dt);
  tryTrap(world);
  tryTackle(world, dt);

  const scorer = checkGoal(world);
  if (scorer !== null) {
    const scorerPlayer = world.ball.lastTouch;
    audio.cheer();
    audio.whistle(1);
    celebrateGoal(world, scorer, scorerPlayer);
    burstConfetti(world);
    return;
  }
  world.crowdExcite = Math.max(0.12, world.crowdExcite - dt * 0.05);
  // The crowd stirs when the ball nears a goal.
  const gx = world.ball.x < PITCH.x + PITCH.w / 2 ? PITCH.x : PITCH.x + PITCH.w;
  if (Math.abs(world.ball.x - gx) < 220 && Math.hypot(world.ball.vx, world.ball.vy) > 300) {
    world.crowdExcite = Math.min(1, world.crowdExcite + dt * 0.8);
  }
}

function stepHuman(world, dt, edges) {
  // Switch control first: Q cycles to the nearest teammate to the ball,
  // and the game switches for the human when possession changes hands.
  if (edges.switchPlayer) {
    world.controlled = nearestToBall(world, 0);
    return;
  }
  const ball = world.ball;
  if (ball.carrier && ball.carrier.team === 1) {
    world.controlled = nearestToBall(world, 0);
  }
  const c = world.controlled;
  if (!c) return;
  // Movement: WASD or arrows, Shift to sprint.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (mx !== 0 && my !== 0) {
    mx *= Math.SQRT1_2;
    my *= Math.SQRT1_2;
  }
  c.sprinting = input.sprint && (mx !== 0 || my !== 0);
  movePlayer(world, c, dt, mx, my);
  if (mx !== 0 || my !== 0) c.face = Math.atan2(my, mx);
  if (ball.carrier !== c) return;
  // X shoots at the far corner; Space passes to the best-placed mate.
  if (edges.shoot) {
    audio.kick();
    shootBall(world, c, 0.85);
  }
  if (edges.pass) {
    audio.pass();
    passBall(world, c, null, null, null);
  }
  if (edges.mouseClicked) {
    // Click near the opponent's goal to shoot, anywhere else to pass
    // toward the pointer.
    const gx = c.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
    const nearGoal = Math.abs(input.mouseX - gx) < 170
      && Math.abs(input.mouseY - (PITCH.y + PITCH.h / 2)) < PITCH.goalHalf + 40;
    if (nearGoal) {
      audio.kick();
      shootBall(world, c, 0.8);
    } else {
      audio.pass();
      passBall(world, c, null, input.mouseX, input.mouseY);
    }
  }
}

function restartMatch() {
  const fresh = createWorld((Date.now() % 2147483647) + 1);
  world.players = fresh.players;
  world.ball = fresh.ball;
  world.score = [0, 0];
  world.shots = [0, 0];
  world.passes = [0, 0];
  world.possession = [0, 0];
  world.half = 1;
  world.elapsed = 0;
  world.crowdExcite = 0.15;
  world.goalBanner = '';
  world.controlled = fresh.controlled;
  startMatch(world);
}

// M mutes; it is read here, not in the input module, to keep input dumb.
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'm') audio.toggleMute();
});

requestAnimationFrame(frame);
