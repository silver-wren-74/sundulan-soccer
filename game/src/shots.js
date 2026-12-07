// Sundulan — 5v5 street soccer. One file, one job: the deterministic scenes
// behind `?shot=` — the same code that plays the game poses it for the
// screenshots, so every screenshot is a real render of the game itself.

import { PITCH } from './config.js';
import { dist, placeForKickoff } from './world.js';
import { burstConfetti } from './render.js';

// Returns the shot name from the URL (?shot=start|play|goal|end), or null
// when the page is opened to play.
export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  const seed = Number(q.get('seed') || '7');
  return { name: shot, seed };
}

// Pose the world for one screenshot. Each scene is a moment a real match
// reaches: kickoff, a pass splitting the defence, a goal, the final whistle.
export function poseShot(world, shot, audio) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  if (shot.name === 'start') {
    world.phase = 'kickoff';
    world.phaseT = 0.4;
    world.elapsed = 0;
    placeForKickoff(world, 0);
    return;
  }
  if (shot.name === 'play') {
    world.phase = 'play';
    world.phaseT = 0;
    world.elapsed = 74.5; // 37:15 on the stadium clock
    world.score = [1, 0];
    world.shots = [6, 3];
    world.passes = [41, 29];
    world.possession = [96, 64];
    world.crowdExcite = 0.55;
    placeForKickoff(world, 0);
    // A pass is travelling: the home midfielder has just released it to
    // the forward, who is running onto it past the last defender.
    const mf = world.players.find((p) => p.team === 0 && p.index === 3);
    const fw = world.players.find((p) => p.team === 0 && p.index === 4);
    const df = world.players.find((p) => p.team === 1 && p.index === 1);
    const gk = world.players.find((p) => p.team === 1 && p.role === 'GK');
    mf.x = cx - 190;
    mf.y = cy + 40;
    fw.x = cx + 240;
    fw.y = cy - 60;
    fw.face = 0;
    df.x = cx + 130;
    df.y = cy - 110;
    gk.x = PITCH.x + PITCH.w - 40;
    gk.y = cy - 30;
    const ball = world.ball;
    ball.carrier = null;
    ball.x = cx - 40;
    ball.y = cy - 8;
    ball.vx = 560;
    ball.vy = -90;
    ball.trail = [];
    for (let i = 0; i < 10; i++) {
      ball.trail.push({ x: ball.x - i * 14, y: ball.y + i * 2.2, z: 0 });
    }
    world.controlled = fw;
    return;
  }
  if (shot.name === 'goal') {
    world.phase = 'goal';
    world.phaseT = 0.9;
    world.half = 2;
    world.elapsed = 132; // 66:00, second half
    world.score = [2, 1];
    world.shots = [9, 7];
    world.passes = [88, 74];
    world.possession = [150, 130];
    world.crowdExcite = 1;
    world.lastScorer = world.players.find((p) => p.team === 0 && p.index === 4);
    world.goalScorerTeam = 0;
    world.goalBanner = 'GOOOL! ILHAM (SUN)';
    placeForKickoff(world, 0);
    // The scorer wheels away toward the corner; the keeper is on the floor.
    // (Second half: Sundulan attacks the left-hand goal.)
    const fw = world.players.find((p) => p.team === 0 && p.index === 4);
    const gk = world.players.find((p) => p.team === 1 && p.role === 'GK');
    fw.x = PITCH.x + 190;
    fw.y = cy + 190;
    fw.face = -Math.PI / 2;
    gk.x = PITCH.x + 60;
    gk.y = cy + 60;
    const ball = world.ball;
    ball.carrier = null;
    ball.x = PITCH.x - 16;
    ball.y = cy - 20;
    ball.vx = 0;
    ball.vy = 0;
    burstConfetti(world);
    world.controlled = fw;
    return;
  }
  if (shot.name === 'end') {
    world.phase = 'fulltime';
    world.phaseT = 0;
    world.half = 2;
    world.elapsed = 180;
    world.score = [3, 2];
    world.shots = [12, 9];
    world.passes = [121, 104];
    world.possession = [100, 80];
    world.crowdExcite = 0.7;
    placeForKickoff(world, 0);
    return;
  }
  void dist;
  void audio;
}
