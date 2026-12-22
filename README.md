# Turbo Tumble — Ember Coast Grand Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/vickyair1/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/vickyair1/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

A complete original kart racer in the browser: **3 laps, 8 karts**, one
sunset circuit around a volcano — harbour straight, palm esses, lighthouse
climb, market hairpin, a **golden shortcut** where the dirt is fast, and a
beach run back to the chequered finish.

- **Race 7 AI rivals** (Vex, Momo, Bram, Suki, Otto, Lila, Gus) who follow
  racing lines, dodge slicks, use items and rubber-band gently so races
  stay close to the line.
- **Items that create comebacks**, from glowing ? boxes: 🔥 Ember Boost,
  🫧 Bubble Shield, 🧼 Soap Slick, ☄️ homing Comet, 🌋 Triple Ember for
  karts at the back. Leaders draw defence; trailers draw rockets.
- **Drift with intent**: hold Shift through a bend, charge the bar, release
  for a boost burst. Boost pads, off-road drag, kart bumps and hits that
  spin you exactly once.
- **Full race HUD**: position, lap counter, timer, item slot, speedometer,
  live standings and a minimap with every kart as a coloured dot.
- Title grid with countdown, finish podium with trophy and full standings,
  pause/mute/restart, and synthesised WebAudio engine, music and effects —
  no audio files, no network, no libraries.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game
```

Controls: ↑/W drive · ←→/AD steer · Shift drift → boost · Space use item ·
P pause · M mute · R restart. Clicking also starts the race and uses items.

## Structure

- `game/src/track.js` — Ember Coast circuit: curves, hills, item rows, shortcut
- `game/src/physics.js` — driving model, drift boost, laps, places, AI rivals
- `game/src/items.js` — comeback item rolls, comets, slicks, shields
- `game/src/render.js` — sunset scene, projected road, scenery, item boxes
- `game/src/karts.js` — racers and the vector kart sprite
- `game/src/hud.js` — lap/position/item HUD, minimap, title, podium
- `game/src/audio.js`, `input.js`, `config.js`, `shots.js`, `main.js`
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in program
- `screenshots/` — cover (final-lap chase), starting grid, drift, podium

MIT licensed. Original idea, art, sounds and names.
