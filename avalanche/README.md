# Fracture Line

A snowboard reaction game in one HTML file. Open `index.html` in any browser with WebGL 2. Nothing is downloaded: the slope, trees, rocks, rider, avalanche, sky and every sound are made in code when the page loads.

## Play

A green flare lights the only way through. Answer it before the window shuts. The window starts at 980 ms and closes to 460 ms as you speed up. One late or wrong answer ends the run.

| | Left | Right | Jump | Tuck |
|---|---|---|---|---|
| Keys | Left, A | Right, D | Up, W, Space | Down, S, Shift |
| Mouse | left button | right button | wheel up | wheel down |
| Touch | swipe or button | swipe or button | swipe up or button | swipe down or button |

Tucking between gates pulls you away from the slab. M mutes, P pauses. Each restart is steeper, up to 36 degrees, and starts faster.

## Fairness

`src/core.js` holds all the rules and knows nothing about graphics. Every line of obstacles is ridden by a checker before you see it: the fastest and the latest legal answer must both get through with room to spare, the wrong answers must not, and nothing may stand inside the reaction distance. A line that fails is thrown away and drawn again. Obstacles never move. The one exception is a tree that creaks, leans and sheds snow about a second before it falls, always away from the open side.

`node prove.mjs` checks this over thousands of layouts and full runs with bots.

## Build

```
npm i --no-save three@0.185.0 esbuild
node build.mjs
```

three.js is MIT licensed. Everything else here is original code.
