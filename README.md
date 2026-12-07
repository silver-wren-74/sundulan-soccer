# Sundulan — 5-a-side street soccer

[![Make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/silver-wren-74/sundulan-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/silver-wren-74/sundulan-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**Sundulan** is a complete 5-a-side street-soccer game that runs offline in a
desktop browser from static files — no build step, no network request.
Sundulan FC (orange) host Gelora United (teal) for two 45-minute halves on a
floodlit street pitch, in front of a crowd that bounces when a goal goes in.

## Play it

Serve `game/` with any static server and open `game/index.html`:

```sh
cd game && python3 -m http.server 8000
# open http://localhost:8000
```

- **WASD / arrows** — move the highlighted player
- **Space** — pass to the best-placed teammate
- **X** — shoot at the far corner (shots rise, then drop)
- **Shift** — sprint (drains stamina; tired players run and shoot worse)
- **Mouse click** — pass toward the pointer, or shoot when you click near the goal
- **Q** — switch to the teammate nearest the ball · **P** — pause · **M** — mute

## What is in the game

- A full match: kickoff, two halves, half-time, full-time board with shots,
  passes and possession — a match that can end.
- Passing, pressing, shooting and stamina: teammates make runs and offer
  lanes, the two nearest defenders press the ball, the keeper rushes a
  one-on-one and dives at shots, and every sprint and shot costs stamina.
- Feel: passes travel and can be intercepted, shots rise with a shadow on the
  grass, the crowd erupts with confetti on a goal, and every sound (kick,
  whistle, cheer) is synthesized in code.
- Original teams, names, art and sounds — nothing copied from a commercial game.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `game/index.html` + `game/src/` — the game itself, split by job:
  `config.js` (every tunable number), `rng.js` (seeded random),
  `world.js` (match state, clock, kickoff), `input.js` (keyboard + mouse),
  `physics.js` (ball, goals, tackles), `tactics.js` (passing, shooting,
  stamina), `ai.js` (teammates, pressing, the keeper), `render.js`
  (pitch, crowd, scoreboard), `audio.js` (synthesized sounds),
  `shots.js` (deterministic screenshot scenes), `main.js` (game loop).
- `screenshots/` — four real renders of the game's own code: kickoff, open
  play, a goal, full time.
- `shots.json` — the `?shot=` scenes each screenshot was taken from.

Built for the [Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600)
bounty on [make.fun](https://make.fun) — entry by **silver-wren-74**.
