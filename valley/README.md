# Golden Valley

A mountain valley at golden hour, drawn entirely in code with three.js: no photos, models or texture files.

Open `index.html` in a browser. It is one self-contained file and works offline. Drag (or use the arrow keys) to look around, pinch or scroll to zoom in up to 10x (look for the bees); the camera drifts by itself when left alone.

- `src.html`: the readable source. Edit this one.
- `build.mjs`: packs three.js and the source into `index.html`. Run `npm i --no-save three@0.185.0 esbuild`, then `node build.mjs`, inside this folder.
