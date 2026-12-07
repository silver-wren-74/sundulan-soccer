// Sundulan — 5v5 street soccer. One file, one job: everything the eye sees —
// the striped pitch, the crowd, the players, the ball with its shadow, the
// scoreboard, and the goal, half-time and full-time boards.

import { CANVAS_H, CANVAS_W, COLORS, MATCH, PITCH, TEAMS } from './config.js';
import { clockText, goalX, halfLabel } from './world.js';

export function drawWorld(ctx, world, crowd, input, time) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawNight(ctx);
  drawCrowd(ctx, crowd, world.crowdExcite, time);
  drawPitch(ctx, time);
  drawGoals(ctx);
  drawPlayers(ctx, world, time);
  drawBall(ctx, world);
  drawConfetti(ctx, world, time);
  drawScoreboard(ctx, world);
  drawPhaseBoards(ctx, world, input, time);
}

function drawNight(ctx) {
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawCrowd(ctx, crowd, excite, time) {
  for (const d of crowd) {
    const bounce = excite * 5 * Math.abs(Math.sin(time * 6 + d.p));
    ctx.fillStyle = d.c;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, d.s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx, time) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes, 12 bands across the pitch.
  const bands = 12;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(x + (w / bands) * i, y, w / bands + 1, h);
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + w - 150, y + h / 2 - 150, 150 * dir, 300);
    ctx.strokeRect(side === 0 ? x : x + w - 62, y + h / 2 - 92, 62 * dir, 184);
    ctx.beginPath();
    ctx.arc(gx + dir * 104, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? x : x + w, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  void time;
}

function drawGoals(ctx) {
  const { x, y, w, h, goalDepth, goalHalf } = PITCH;
  const cy = y + h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? -1 : 1;
    // Net: faint mesh behind the mouth.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(side === 0 ? gx - goalDepth : gx, cy - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (goalDepth / 4) * i, cy - goalHalf);
      ctx.lineTo(gx + dir * (goalDepth / 4) * i, cy + goalHalf);
      ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(side === 0 ? gx - goalDepth : gx, cy - goalHalf + (goalHalf * 2 / 5) * i);
      ctx.lineTo(side === 0 ? gx : gx + goalDepth, cy - goalHalf + (goalHalf * 2 / 5) * i);
      ctx.stroke();
    }
    // Posts and crossbar, white and thick.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - goalHalf);
    ctx.lineTo(gx + dir * goalDepth, cy - goalHalf);
    ctx.lineTo(gx + dir * goalDepth, cy + goalHalf);
    ctx.lineTo(gx, cy + goalHalf);
    ctx.stroke();
  }
}

function drawPlayers(ctx, world, time) {
  // Shadows first, then bodies, so nobody's shadow covers a teammate.
  const sorted = world.players.slice().sort((a, b) => a.y - b.y);
  for (const p of sorted) drawShadow(ctx, p.x, p.y, 14);
  for (const p of sorted) drawPlayer(ctx, world, p, time);
}

function drawShadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, r, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, world, p, time) {
  const team = TEAMS[p.team];
  const controlled = world.controlled === p && p.team === 0 && (world.phase === 'play' || world.phase === 'kickoff');
  // A sprinting player leans and bobs; a tired one drags.
  const bob = Math.hypot(p.vx, p.vy) > 40 ? Math.sin(time * 14 + p.wobble) * 1.6 : 0;
  const x = p.x;
  const y = p.y + bob * 0.3;
  if (controlled) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
    // A small arrow above the controlled player, pointing his way.
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(x, y - 30);
    ctx.lineTo(x - 6, y - 40);
    ctx.lineTo(x + 6, y - 40);
    ctx.closePath();
    ctx.fill();
  }
  // Legs: two short strokes in the running direction.
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const runPhase = time * 12 + p.wobble;
  const stride = Math.hypot(p.vx, p.vy) > 40 ? Math.sin(runPhase) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 6);
  ctx.lineTo(x - 4 + stride, y + 14);
  ctx.moveTo(x + 4, y + 6);
  ctx.lineTo(x + 4 - stride, y + 14);
  ctx.stroke();
  // Body: shirt circle with a darker ring, shorts, head.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(x, y + 5, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(x, y - 1, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.shirtDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 1, 11.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(x, y - 13, 7.5, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number, big enough to read at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), x, y - 1);
  // Name tag under the controlled player.
  if (controlled) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(10,20,14,0.75)';
    const label = `${p.name}  ·  ${p.role}`;
    const w = ctx.measureText(label).width + 12;
    ctx.fillRect(x - w / 2, y + 18, w, 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x, y + 27);
  }
  // Stamina ring on the controlled player: gold when fresh, red when spent.
  if (controlled) {
    ctx.strokeStyle = p.stamina < 25 ? '#ff5347' : 'rgba(255,201,60,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
    ctx.stroke();
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  // Motion trail when the ball flies.
  if (speed > 260) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - i / ball.trail.length)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z, 5.5 - i * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow stays on the grass; the ball rises above it on a shot.
  const scale = 1 + ball.z / 90;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - ball.z;
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.arc(bx, by, 7 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(bx, by, 7 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(bx, by, 2.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx - 4 * scale, by - 3 * scale, 1.4, 0, Math.PI * 2);
  ctx.arc(bx + 4 * scale, by - 3 * scale, 1.4, 0, Math.PI * 2);
  ctx.arc(bx, by + 4.5 * scale, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

let confetti = [];
export function burstConfetti(world) {
  confetti = [];
  // Confetti rains over the goal the scorer just attacked.
  const gx = goalX(world.goalScorerTeam ?? 0, world.half);
  const cx = gx;
  const cy = PITCH.y + PITCH.h / 2;
  const cols = ['#ffc93c', '#ff7a1a', '#0e9aa7', '#ffffff', '#e5484d'];
  for (let i = 0; i < 160; i++) {
    confetti.push({
      x: cx + (world.rng() - 0.5) * 120,
      y: cy + (world.rng() - 0.5) * 160,
      vx: (world.rng() - 0.5) * 260,
      vy: -60 - world.rng() * 220,
      c: cols[i % cols.length],
      s: 3 + world.rng() * 4,
      life: 1,
    });
  }
}

function drawConfetti(ctx, world, time) {
  if (world.phase !== 'goal' || confetti.length === 0) return;
  for (const c of confetti) {
    ctx.globalAlpha = Math.max(0, c.life);
    ctx.fillStyle = c.c;
    ctx.fillRect(c.x, c.y, c.s, c.s * 0.7);
  }
  ctx.globalAlpha = 1;
  void time;
}

export function stepConfetti(dt) {
  for (const c of confetti) {
    c.vy += 300 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt * 0.55;
  }
  confetti = confetti.filter((c) => c.life > 0 && c.y < CANVAS_H + 20);
}

function drawScoreboard(ctx, world) {
  const w = 420;
  const h = 52;
  const x = (CANVAS_W - w) / 2;
  const y = 8;
  ctx.fillStyle = COLORS.board;
  ctx.strokeStyle = COLORS.boardEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Home side: orange chip with the short name and the score.
  ctx.fillStyle = TEAMS[0].shirt;
  roundRect(ctx, x + 10, y + 9, 62, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('SUN', x + 41, y + 27);
  ctx.fillStyle = TEAMS[1].shirt;
  roundRect(ctx, x + w - 72, y + 9, 62, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('GEL', x + w - 41, y + 27);
  // The score itself, big in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${world.score[0]}  –  ${world.score[1]}`, x + w / 2, y + 22);
  // Clock and half underneath the score.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`${clockText(world)}   ·   ${halfLabel(world)}`, x + w / 2, y + 42);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPhaseBoards(ctx, world, input, time) {
  if (world.phase === 'title') return drawTitle(ctx, world, time);
  if (world.phase === 'goal') return drawGoalBanner(ctx, world, time);
  if (world.phase === 'halftime') return drawCenterBoard(ctx, 'HALF TIME', `${TEAMS[0].short} ${world.score[0]} – ${world.score[1]} ${TEAMS[1].short}`, 'Second half kicks off shortly…');
  if (world.phase === 'fulltime') return drawFullTime(ctx, world);
  if (world.phase === 'paused') return drawCenterBoard(ctx, 'PAUSED', 'Take a breath.', 'Press P to resume · R to restart');
  if (world.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(10,20,14,0.55)';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.phaseT < MATCH.kickoffPause / 2 ? 'KICK OFF' : '', CANVAS_W / 2, 120);
  }
  // The controls hint, small at the bottom, only while playing.
  if (world.phase === 'play' || world.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD / arrows move · Space pass · X shoot · Shift sprint · Click: pass to pointer · Q switch player · P pause · M mute', CANVAS_W / 2, CANVAS_H - 12);
  }
  void input;
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(8, 16, 11, 0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const pulse = 1 + Math.sin(time * 3) * 0.02;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 250);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('SUNDULAN', 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('5-a-side street soccer', 0, 64);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Sundulan FC  vs  Gelora United  ·  two 45-minute halves  ·  first to the final whistle wins', CANVAS_W / 2, 360);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#ffffff' : COLORS.gold;
  ctx.fillText('Press ENTER or click to kick off', CANVAS_W / 2, 420);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('WASD / arrows move · Space pass · X shoot · Shift sprint · Mouse click passes toward the pointer', CANVAS_W / 2, 460);
  ctx.fillText('Stamina prices every sprint and every shot — shape the move, then finish it.', CANVAS_W / 2, 486);
  void world;
}

function drawGoalBanner(ctx, world, time) {
  const t = Math.min(1, world.phaseT * 3);
  ctx.save();
  ctx.globalAlpha = t;
  ctx.translate(CANVAS_W / 2, 300);
  ctx.scale(0.9 + 0.1 * t, 0.9 + 0.1 * t);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10,20,14,0.9)';
  ctx.strokeText(world.goalBanner, 0, 0);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(world.goalBanner, 0, 0);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short} ${world.score[0]} – ${world.score[1]} ${TEAMS[1].short}`, CANVAS_W / 2, 380);
  void time;
}

function drawCenterBoard(ctx, title, line1, line2) {
  ctx.fillStyle = 'rgba(8, 16, 11, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(line1, CANVAS_W / 2, 370);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(line2, CANVAS_W / 2, 410);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(8, 16, 11, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].name}  ${world.score[0]} – ${world.score[1]}  ${TEAMS[1].name}`, CANVAS_W / 2, 260);
  const winner = world.score[0] === world.score[1]
    ? 'Honours even — a derby to remember.'
    : `${TEAMS[world.score[0] > world.score[1] ? 0 : 1].name} take the derby.`;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(winner, CANVAS_W / 2, 310);
  // Match stats, the numbers a manager reads after the whistle.
  const stats = [
    `Shots   ${world.shots[0]} – ${world.shots[1]}`,
    `Passes   ${world.passes[0]} – ${world.passes[1]}`,
    `Possession   ${possessionPct(world, 0)}% – ${possessionPct(world, 1)}%`,
  ];
  ctx.font = '18px system-ui, sans-serif';
  stats.forEach((line, i) => {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(line, CANVAS_W / 2, 360 + i * 30);
  });
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('Press R or click to play again', CANVAS_W / 2, 480);
}

function possessionPct(world, team) {
  const total = world.possession[0] + world.possession[1];
  if (total < 1) return 50;
  return Math.round((world.possession[team] / total) * 100);
}
