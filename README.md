[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/BAILEXIANJUN/swordflight-rally-makefun/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/BAILEXIANJUN/swordflight-rally-makefun/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
# Swordflight Rally — 3 Courses · 18 Checkpoints · 6 Wind Forks

Race a flying sword above three mountain realms, choosing between a jade ring that refills Qi and a gold sprint that can blow you past the next checkpoint.

![A pilot approaching the two rings above Cloudspire](screenshots/1-choice.jpg)

## Play offline

Use Node.js 22.18 or later. From the directory containing this README, run

```sh
node serve.ts
```

Open [the local game](http://127.0.0.1:8080/) in a desktop browser with WebGL 2. Use `node serve.ts --port 3754` to select another port. The server only listens on loopback. Any static HTTP server rooted at `game/` also works. Chrome applies origin restrictions to ES modules under `file://`, so use the local server.

The game needs no installation, build step or internet connection. It loads local modules and CSS, generates the scenery and sounds in the browser, and stores personal bests in the browser's local storage when available.

## Controls

| Input | Action |
| --- | --- |
| Enter | Start, resume, continue to the next course or retry after a finish |
| W / S or ↑ / ↓ | Climb / dive |
| A / D or ← / → | Bank and steer left / right |
| Hold and drag the mouse | Steer from the point where the drag began. Release to level out |
| Space | Spend one Qi to cancel the current gust while keeping its speed boost |
| Hold Shift | Slow toward 9 m/s for landing |
| Esc or P | Pause or resume. The pause menu includes the flight log |
| R | Restart the full rally or the active drill |
| M | Toggle sound |

## Fly the rally

Start at 24 m/s with one of two Qi charges. Fly through six checkpoints on each course. The second and fourth checkpoints each offer two rings. Crossing either one clears that checkpoint. Across the league there are 24 physical rings and 18 scoring checkpoints.

* **Cloudspire** opens above a sea of clouds. Fly straight through the first ring, then pick a side before the lantern bridge.
* **Jade Gorge** bends through bamboo and cliffside temples. The first gold gust pushes right as the course turns left.
* **Penglai** climbs over island towers and ends with a steep descent to the sunset runway.

At a fork, **Calm** adds one Qi up to the two-charge limit. **Gale** gives 36 m/s for three seconds and a 6 m/s crosswind in the indicated direction. With no brake or correction, that is 36 extra metres forward and 18 metres sideways. Countersteer or press Space. An empty reserve leaves manual steering available. Refill at the next jade gate. Qi carries over between stages.

The sight turns jade when your current position lines up with the opening. Watch the direction prompts as the course bends. The instruments show forward speed, altitude and heading. At the last ring, line up with the runway and hold Shift before the threshold. Automatic touchdown requires 12 m/s or less, within 13 metres of the centreline and 8 metres of the deck's approach height.

Missing a ring, leaving the racing corridor or overshooting the landing adds five seconds and returns you to the last safe point. The flight clock keeps running and cleared gates cannot pay out twice. The total is flight time across all stages plus all penalties. Lower is better. Open **Flight log** from pause or results to check each event, Qi balance and penalty.

## Training grounds

* **Crosswind** starts on the approach to a gold ring in Jade Gorge. Take gold and countersteer through the following ring without using Space. A reset after the gold ring restores the gust.
* **Touchdown** starts after the last Penglai ring. Descend to the runway and meet the landing limits.

Each drill has a separate best time, includes penalties and can be retried immediately.

## Systems

| Modules under game/src | Responsibility |
| --- | --- |
| courses.js, flight.js | Three route profiles, steering, bank, pitch and braking |
| checkpoints.js, wind-qi.js | Swept ring crossings, exclusive forks, gusts and Qi |
| landing.js, rally.js | Touchdown tests, safe resets, league progression and drills |
| run-log.js, replay.js | Event ledger, split timing, personal bests and a deterministic input pilot |
| geometry.js, terrain.js, sky.js | Batched faceted scenery, temples, vegetation, sky and fog |
| sword.js, airway.js, chase-camera.js | Pilot, winged sword, working compass, gates and chase view |
| instruments.js, menus.js, audio.js, game.js | HUD, controls, menus, procedural Web Audio and 120 Hz simulation loop |

## Reproduce the screenshots

The four URLs in `shots.json` show checkpoints along one deterministic flight. Each page starts a fresh league and feeds steering, braking, Space and stage advances to the same simulation used in play. It stops at the requested event without saving a personal best. No scores or HUD numbers are supplied by the URLs. Open the base URL for normal play.

| Query | Checkpoints | Qi | Moment |
| --- | --- | --- | --- |
| `?shot=1` | 1 | 1 | First wind fork |
| `?shot=2` | 8 | 0 | Failed attempt to still a rightward gust |
| `?shot=3` | 10 | 1 | Calm recharge |
| `?shot=4` | 18 | 1 | Penglai touchdown and rally results |

The pilot takes gold at 2, 4, 8 and 14, and jade at 10 and 16. It attempts to still the wind at 2, 8 and 14. Only 2 and 14 spend Qi. Capture each page directly at 1280 × 720 once `body[data-ready="true"]` appears. Keep each image at or below 256 KiB.

## Package

Run `MAKEFUN_OUTPUT_DIR=out node main.ts` with a fresh output directory. The entry point copies the static game and screenshots and calls the unmodified make.fun `buildDossier` helper. Only the hand-in step uses that helper.

## Credits and AI disclosure

Bai proposed adapting a VR sword-flight idea for desktop play. Codex, an AI coding agent, developed the game, wrote the code, designed the procedural models and sounds, and used browser automation to test and capture the game. The screenshot pilot is part of the source.

Original game code is released under the [MIT license](LICENSE). The unchanged make.fun helper is supplied by the competition kit. [Three.js](game/vendor/LICENSE) 0.187.0 comes from npm. Its WebGL module and core were minified together with esbuild into `game/vendor/three.module.min.js` for distribution. No minifier or package manager is required to play.
