# Gobble Dash — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/arnoldswingtaiger/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/arnoldswingtaiger/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A 2D side-scrolling escape game that plays offline in a desktop browser —
entered in the make.fun bounty
[turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming, and you are the turkey. The farmer is right behind
you with his pitchfork, the oven is already hot, and the carving knife is
swinging from the barn roof. Run 1000 metres down the farm lane to the
forest and you are free. Stumble three times — or let the farmer catch
up — and dinner is served.

## How to play

- **Space / ↑ / W / click** — jump
- **↓ / S** — slide under the swinging carving knife
- **P / Esc** — pause
- **M** — mute
- **Enter / Space / click** — start, and restart after a run ends

The loop: jump the oven, the fences, the hay bales and the pumpkins; slide
under the carving knife; wade through the mud as fast as you can (it slows
you down and the farmer gains on you); grab corn cobs to push the farmer
back and golden feathers for a big bonus. Every cleared obstacle scores,
every metre scores, and the pace keeps rising until the forest.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests.
Sounds are synthesized live with WebAudio — there are no audio files.

## Screenshots

The four screenshots in `screenshots/` are frames the game stages
itself: `?shot=start`, `?shot=play`, `?shot=chase` and `?shot=end`
(see `shots.json`). The chase shot is a real run that stumbled early so
the farmer closed right in; the end shot is a real run played out to
the escape, 15 m short of the forest.
