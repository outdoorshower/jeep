# Jeep Gladiator Rubicon

[Open the interactive viewer](https://duvalagents.co/jeep/)

A browser-based 3D interpretation of a lifted 2021 Gladiator Rubicon, modeled from [the vehicle listing](https://jeep.duvalsoftware.com/). The geometry and driving animations are illustrative.

![Graphite Gladiator on the Jacksonville riverfront](preview.jpg)

Drag to orbit and pinch or scroll to zoom. Auto-orbit resumes three seconds after the last gesture. Pick a wrap, then try Drive, Reverse, Trail, or Ramps. Pause freezes both the vehicle and the camera.

## Run locally

From the repository root, run the following command and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

No build step, API keys, or package installation are needed. Serve the files over HTTP so the browser can load JavaScript modules. The interactive view requires WebGL.

## Source

- `index.html` contains the responsive layout, price, and controls.
- `scene.js` handles lighting, camera framing, gestures, and playback.
- `model.js` builds the truck and wheel assemblies from geometry.
- `motion.js` animates the road, suspension, ramps, and reversing lights.
- `wraps.js` draws the paint patterns and maps them onto the body.

The city and mountain backgrounds are generated illustrations. The bundled Three.js library and geometry utilities are covered by the [Three.js MIT license](three-LICENSE.txt). Racing Sans One is distributed under the [SIL Open Font License](racing-OFL.txt).
