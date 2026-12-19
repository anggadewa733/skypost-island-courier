# ✉ SKYPOST — Island Courier Flight (4 routes · rings · cargo · RWY 27)

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/anggadewa733/skypost-island-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/anggadewa733/skypost-island-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entered in the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200).

A complete, original flight game that runs in the browser from its own files —
no build step, no network, no assets. You are the island mail pilot: thread
gold rings over the harbour, slalom the canyon towers, drop crates on lit pads
through a storm, then ride the approach lights down to a soft landing on
**RWY 27**. The panel never lies: **ALTITUDE ft · AIRSPEED kt · HEADING°** in
big numbers, plus compass tape, artificial horizon, throttle, **FUEL %** and
**HULL %** — because throttle discipline is the game.

![Dawn Coast: banking through the gold ring at 1,792 ft, 128 kt, heading 042°](screenshots/1-cover.jpg)

## The four routes

| Route | Job | Numbers |
| --- | --- | --- |
| **1 · DAWN COAST** | Thread 8 gold rings over the harbour | 5,200 m · 62 s · fuel 100% |
| **2 · CANYON SLALOM** | Slalom 10 rings between red towers | 6,400 m · 72 s · 16 towers |
| **3 · STORM MAIL** | Drop 3 crates on lit pads in the gusts | 7,200 m · 82 s · wind + rain |
| **4 · NIGHT LANDING** | Approach lights → land soft on RWY 27 | 5,600 m · 76 s · <96 kt to land |

Score carries across routes. Perfect ring **+400**, ring **+250** (combo
bonus on top), star **+100**, cargo delivered **+600**, soft landing
**+1,500**, plus fuel/hull/time bonuses and an **S/A/B/C grade** per sortie.

## How to fly

- **A/D or ←/→** bank and turn · **↑/↓** climb and descend · mouse steers too
- **W/S** throttle — climbing and boosting spend the fuel gauge
- **SPACE** boost (burns fuel fast) · **B** brake + flaps for the landing
- **X** drop a cargo crate (lead the pad ~200 m — it keeps your momentum)
- **C** chase / cockpit camera · **P** pause · **M** mute · **R** restart
- Slow + nose-up = **stall**: the alarm sounds, the nose drops, add throttle
- Towers and birds bite the hull; red **FUEL** cans give +34%

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. `main.ts` is the make.fun
entrypoint: it copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` (locally: `MAKEFUN_OUTPUT_DIR=out node main.ts`).

## Source layout

One clear job per file under `game/src/`: `config.js` (every shared number),
`missions.js` (the four routes + seeded layout), `flight-model.js` (throttle,
stall, wind, fuel, hull, scoring), `input.js`, `audio.js` (WebAudio engine +
chimes, no files), `render-terrain.js` (sky, island strip, rings, runway),
`render-plane.js` (the mail plane + cockpit nose), `render-hud.js` (lit
instruments, big numbers), `screens.js` (menu/pause/debrief), `shots.js`
(deterministic screenshot scenes), `main.js` (loop + route flow).

MIT licensed. Original art, names and sounds — drawn and synthesised in code.
