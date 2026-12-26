# Fracture Line

A snowboard descent with an avalanche behind you. One HTML file, three.js inside it, everything else made in code: no photos, models, textures or sound files.

Open `index.html`. It runs from disk, on a phone or a desktop.

## Riding

Nothing steers for you. The board has an edge, grip, momentum and speed, and the whole face is open.

| | Keyboard | Mouse | Touch | Gamepad |
|---|---|---|---|---|
| Carve | hold left / right, or A / D | distance from the middle | drag anywhere | left stick |
| Jump | hold up, W or space to load, let go to pop | left button | hold Jump, or flick up | A |
| Tuck | hold down, S or shift | right button | hold Tuck, or pull down | B or right trigger |
| Look back | C | middle button | | |

- A harder edge turns tighter and costs speed. Tucking is faster and lower, but the edge bites less.
- Kickers throw you as far as your speed says. Steer in the air to spin, tuck to grab.
- Trees, rocks, logs and trunks are solid everywhere, the banks included. A glancing hit costs speed, a square one ends the run.
- When a flare lights, the clock runs until you start your move toward it. Faster is worth more. You can always take another line.

## Rules the slope keeps

- Nothing moves except a tree that cracks, leans and sheds snow before it falls.
- Every band is checked before you see it: from every place and sideways speed on a fine grid, at cruising speed and in a full tuck, there must still be a way through after the whole reaction window has passed, using two thirds of the board's grip. If not, it is thrown away and drawn again.
- The window shrinks from 980 to 460 ms as speed rises. Flares light further away the faster you go.

`node prove.mjs layouts | walls | lastms | flares | riders | free` runs those checks on the code the game runs.

## Building

`npm i --no-save three@0.185.0 esbuild && node build.mjs`

`src/core.js` holds the physics, the course and the proof, `src/stage.js` the things on the slope, `src/main.js` the controls, camera and screens. `bot.mjs` is the test rider.
