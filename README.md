# Tidal Clash — two-player fighting game

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xexdartono-prog/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xexdartono-prog/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game built for the make.fun bounty
[Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**SOLEN, the Sun Brawler** faces **MIRA, the Moon Dancer** on a dusk rooftop.
First to win 2 rounds takes the match. Play against the CPU, or bring a
friend to the same keyboard.

## How to play

Serve the `game/` folder with any static HTTP server and open `index.html`
in a desktop browser. No build step, no network requests.

- **P1:** A/D move · W jump · S crouch · F jab · G roundhouse · H block · T tide wave
- **P2:** ←/→ move · ↑ jump · ↓ crouch · , jab · . roundhouse · / block · M tide wave
- Click a mode on the title screen, or press 1 (CPU) / 2 (two players).
- P pauses, M mutes.

## The match-up

- **Jab** — fast startup, short reach: your pressure tool.
- **Roundhouse** — slow, long reach, big damage: punish whiffs from afar.
- **Sweep** (crouch + heavy) — a low attack; it must be blocked crouching.
- **Block** — chip damage only, but lows beat a standing block.
- **Tide Wave** — spend half your meter on a projectile; blocking builds meter.

Hits freeze the action for a few frames, sparks fly, heavy hits shake the
arena, and every round ends with a K.O. (or a time-up decision on health).

## Layout

- `game/` — the static game (canvas, ES modules, synthesized WebAudio sounds)
- `game/src/config.js` — arena, bodies, and the move table
- `game/src/fighter.js` — fighter physics and action states
- `game/src/combat.js` — hit resolution, blocking, projectiles, effects
- `game/src/ai.js` — the CPU opponent
- `game/src/render.js` — stage, fighters, HUD, and screens
- `game/src/audio.js` — synthesized sound effects
- `game/src/input.js` — keyboard and mouse input
- `game/src/main.js` — match state machine and game loop
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` — renders of the game

## License

MIT — see [LICENSE](LICENSE).
