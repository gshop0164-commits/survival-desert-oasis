# 🏜️ Oasis Gurun — Desert Survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/gshop0164-commits/survival-desert-oasis/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/gshop0164-commits/survival-desert-oasis/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Survive three days in the desert. Gather cactus, dates and oasis water, build a tent, a well
and torches, and outlast scorpions at night, sandstorms and the scorching midday heat.

## How to play

- **Move:** WASD / arrow keys, or click the sand (click a resource to walk to it)
- **Gather:** `E` near a cactus, date palm, dry bush, rock or the oasis pond
- **Build:** `1` tent (3 wood, shade from heat & storm) · `2` well (3 stone + 1 wood, free water)
  · `3` torch (1 wood + 1 fiber, light at night, scorpions keep away)
- **Eat & drink:** `4` eat dates · `5` eat cactus · `6` drink water
- **Pause:** `P` / `Esc`

Watch your **health, hunger and thirst**. Hunger and thirst drain faster in the midday heat;
standing under a tent, a palm or in the oasis water keeps you cool. Scorpions hunt at night.
A sandstorm can strike at any time — shelter in your tent. Survive 3 days to win.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic screenshots: `?shot=start|play|night|end&seed=1`.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/config.js` — tuning numbers and palette
- `game/src/random.js` — seeded desert generator
- `game/src/world.js` — state and rules: needs, gathering, building, threats
- `game/src/input.js` — keyboard + mouse
- `game/src/render.js` — canvas drawing: desert, HUD, screens
- `game/src/audio.js` — synthesised Web Audio sounds
- `game/src/shots.js` — deterministic screenshot scenes with an autopilot
- `game/src/main.js` — boot and the fixed-step loop
