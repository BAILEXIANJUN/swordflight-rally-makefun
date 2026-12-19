[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/BAILEXIANJUN/swordflight-rally-makefun/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/BAILEXIANJUN/swordflight-rally-makefun/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
# Swordflight Rally · Tidewatch

**御剑飞行 · 归潮志**　·　Nine missions across the islands　·　Three blades　·　One continuous three-stage rally

Race the tide on a folding, winged sword. At a fork, the jade gate mends the blade and restores Qi. The gold gate trades Qi for a surge and a sideways gust. You still have to make the next turn.

![A pilot banks toward two wind gates above Cloudspire](screenshots/1-choice.jpg)

## Play on desktop

Use Node.js 22.18 or later. In this directory, run

```sh
node serve.ts
```

Open [the local game](http://127.0.0.1:8080/) in Chrome or Edge with WebGL 2. For a different port, run `node serve.ts --port 3754`. The server listens on loopback. Any static HTTP server rooted at `game/` also works. No installation, build, account or internet connection is needed. The browser loads the engine and every module locally.

**中文试玩**　解压完整工程，在本目录运行 `node serve.ts`，再打开 [中文版](http://127.0.0.1:8080/?lang=zh)。浏览器会拦截 `file://` 下的模块导入。源码入口要通过本地服务器打开。右上角可以切换中英文。第一次飞行建议先到「飞行学堂」练习降落和救援。

- **Enter** starts the three-stage rally. Try a jade gate on your first run.
- **Flight board** opens any of the nine missions. **Explore here** lets you roam that region without a timer target or fuel limit.
- **Sword forge** trades speed for manoeuvrability, protection and efficiency. Kingfisher is balanced. Firecrest turns quickly at a higher fuel cost. Moon heron carries the heaviest armour.
- **Flight school** puts you on final approach or just before a rescue. **Watch flights** lets you take over a live demonstration. Training and demonstrations leave your records alone.
- **Pilot log** stores scores, split times, eight achievements and the best rally total in this browser when local storage is available. Beat your best scoring race to replace its gold ghost. The ghost has no collision.

## Controls

| Input | Flight action |
| --- | --- |
| W / S or ↑ / ↓ | Climb / dive |
| A / D or ← / → | Bank left / right. Release early to roll out |
| Drag the mouse | Steer relative to the point you grabbed. Drag up to climb |
| Z / X or mouse wheel | Reduce / increase throttle |
| Hold Shift | Air brake. The approach display estimates when to brake |
| Space | Dash for 10 Qi, with a five-second cooldown |
| Hold Q | Spend Qi and build heat to resist crosswind, lightning and damage |
| Hold E | Winch a survivor, charge a beacon or release a load inside its drop window |
| V | Divert to the refuge or cancel the diversion |
| Tab | Pause over a flight chart and check projected reserve |
| C / M | Cycle chase, wide and first-person cameras / toggle audio |
| Esc or P | Pause, resume or return from a subpage |
| R | Restart the whole rally or current mission |
| Enter | Launch, resume, recover, take over, continue a stage or retry a finish |

The default course assist trims heading and altitude when the controls are released. It leaves big altitude changes, braking, throttle and abilities to the pilot. Turn it off for manual flight. Auto action in Options can hold E for you. On touch devices, drag the open sky and use the four action buttons. Desktop keyboard and mouse provide the full controls.

## Flight board

| Region | Assignment | Technique |
| --- | --- | --- |
| Cloudspire · 云阙 | The Vermilion Run | Learn six gates and brake for the runway |
| Bellwater · 鸣汐 | The Lost Ferryman | Slow below 23 m/s near 23 m altitude and hold E until the winch fills |
| Peach Bay · 桃源 | Medicine by Moonrise | Deliver two cases. Track the predicted impact and avoid high-speed hard banks |
| Jade Gorge · 翠峡 | Crosswind Relay | Steer into the gust, or spend Qi on a shield |
| Cinder Hills · 赤岭 | Rain on Red Pines | Skim twice at 3–14 m and below 43 m/s. Climb and cast water over each blaze |
| Tempest Sound · 惊雷湾 | Mayday at Sea | Brace at lightning gates and lift the stranded sailor |
| Penglai · 蓬莱 | Last Light Sprint | Clear the high temple and descend to the sunset runway |
| Snow Lantern · 雪灯 | The Lantern Vigil | Feed three beacons 12 Qi each. Plan a refill |
| Whitewater · 白浪 | The Broken Causeway | Combine medical delivery, a signal fire, storm flight and a rescue |

| Winch at sea | Water drop | Final touchdown |
| --- | --- | --- |
| ![A winch pulls the sailor off a storm-tossed junk](screenshots/2-crosswind.jpg) | ![Casting water over a burning island](screenshots/3-recovery.jpg) | ![Landing at the end of the rally](screenshots/4-finish.jpg) |

## Fly the rally

Cloudspire, Jade Gorge and Penglai have six scoring gates and a runway each. Two gates per stage have a choice of openings. Jade restores up to 32 Qi, repairs up to 9 points of hull and cools the blade. Gold spends 10 Qi for a 3.4-second dash and a 4.1-second gust. Braking cancels the dash. Repeated dashes and shielding can overheat the blade. At zero Qi, the sword glides for at most 12 seconds.

The green cross on the route chart marks a refuge. Begin a diversion with room to turn and descend. The floating runway swings to meet your approach. A successful stop costs 12 seconds and returns you to the last checkpoint with full Qi and hull. Normal stage changes restore 35 Qi and 15 hull. A full refit costs nine seconds on the next stage.

Line up with the centreline, release the turn, follow the glide path and keep Shift down through touchdown. Cross the threshold at 17 m/s or less, within 16 m laterally, with heading error below 21°, bank below 22° and vertical speed at most 6.3 m/s. Aim for 13 m/s and 2.8 m above the deck. The landing score measures speed, sink rate, alignment, bank and offset.

Higher scores win. Objectives, precision, time against par, landing quality, hull and remaining Qi all matter. A missed objective adds seven seconds. A crash adds twelve. Returning to a safe checkpoint costs points and keeps elapsed time. The flight log records the route, fuel, damage and objective rewards. The total is the sum of the three stage scores.

## Reproduce the four browser captures

Each query in `shots.json` starts a real flight from its launch point. The input pilot uses the same controls, terrain collision, weather and 90 Hz physics as a player. The fourth replay flies the preceding two stages before entering Penglai. The normal game renders the stopped frame with its working instruments. The URLs contain no supplied scores, image assets or camera poses.

| Query | Moment |
| --- | --- |
| `?shot=1` | Banking into the first choice above Cloudspire |
| `?shot=2` | The lifeline is retracting during Mayday at Sea |
| `?shot=3` | The water jet is descending onto the first wildfire |
| `?shot=4` | The score appears during the last runway rollout |

Use a fresh browser context at 1280 × 800 and device scale 1. Wait for `body[data-ready="true"]`. Capture each viewport directly to the corresponding JPEG filename, keeping it at or below 256 KiB. Open the base URL without a query to play. Escape leaves a capture. Enter continues it.

## Project map

| Files under `game/src/` | Role |
| --- | --- |
| `courses.js`, `rally.js` | Dispatch routes, flight states, diversions, recovery and multi-stage events |
| `flight.js`, `wind-qi.js` | Bank, thrust, lift, load, thermal limits, wind and fuel budget |
| `checkpoints.js`, `landing.js` | Swept crossings, rescue windows, ballistic drops and runway alignment |
| `run-log.js`, `replay.js` | Score, persistent records, ghost interpolation and input-driven demonstration flights |
| `geometry.js`, `terrain.js`, `sky.js` | Batched meshes, collision footprints, sky, fog and water reflections |
| `sword.js`, `airway.js`, `chase-camera.js` | Animated rider, wings, beacons, rescue rig, weather and view |
| `instruments.js`, `menus.js` | Flight instruments, navigation, charts and bilingual screens |
| `audio.js`, `game.js` | Web Audio score, input, fixed simulation steps and display timing |

## Package for make.fun

Run `node main.ts` with `MAKEFUN_OUTPUT_DIR` set to a dedicated output directory. In PowerShell, for example, run

```powershell
$env:MAKEFUN_OUTPUT_DIR = Join-Path (Get-Location) 'out'
node main.ts
```

The entry point validates the camera roll, copies `game/` and `screenshots/`, and writes `dossier.json` with the competition's unmodified `buildDossier` helper. In the runner it uses `/output` by default. Keep local output and private submission records outside the commit.

## Credits and AI disclosure

Bai proposed adapting a VR sword-flight idea for desktop play. Muse and Codex worked on the original entry. Codex developed this edition, including the flight model, missions, procedural art, music and browser tests. The demonstration pilot is part of the game.

Original game code is released under the [MIT license](LICENSE). The make.fun helper comes from the competition kit. The original repository's bundled [Three.js 0.187.0](game/vendor/LICENSE) supplies the WebGL renderer. No external art, sound or music files are required.
