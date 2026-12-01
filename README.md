# Emberfall Hollow — a tiny survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/k1ubbh0ppers/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/k1ubbh0ppers/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

You wake in a hollow at the edge of an old forest with an axe, an empty
stomach and one day of light ahead of you. Gather by day, build by dusk,
and survive the wolves by night.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in a desktop browser. No network, no build
step, no install.

- **Move** — WASD or arrow keys. **Gather** — E, or click a tree, rock,
  berry bush or tuft of fiber grass near you. **Attack** — Space (or click
  when a wolf is the nearest thing).
- **Eat** — F eats berries or wolf meat when hunger bites.
- **Craft** — `1` campfire (3 wood + 2 stone): light and warmth, wolves
  keep their distance, and standing near it mends you. `2` torch
  (1 wood + 1 fiber): carry light into the dark. `3` shelter
  (5 wood + 3 fiber): rest beside it to heal.
- **Pause** — P or Esc.

## The rhythm

Each day lasts 75 seconds. Hunger drains all the time — faster in the
rain — and when it hits zero your health drains instead. At night wolves
come out of the treeline: fight them with the axe (each one drops meat)
or keep a campfire between you and them. Survive the night to score, and
resources regrow after a while, so the valley never runs dry.

## Screenshots

The four shots in `screenshots/` are real renders of this game's own code
in a browser, staged by `game/src/shots.js` (`?shot=day|night|craft|dawn`
plays the rules forward with an autopilot from a fixed seed): a bright
morning mid-gather, deep night with wolves closing in on the firelight, a
mid-morning with campfire and shelter built and a full pack, and first
light after surviving a night.

## Layout

- `game/src/config.js` — tuning numbers and palette
- `game/src/random.js` — seeded random source
- `game/src/world.js` — resources, crafting, wolves, day-night clock
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound effects (Web Audio, no files)
- `game/src/render.js` — canvas drawing: valley, creatures, HUD
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop

MIT licensed. Original art, names and sounds — nothing copied from any
commercial game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r9rev335&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
