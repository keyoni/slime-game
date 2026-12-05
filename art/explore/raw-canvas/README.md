# raw-canvas: slimes in plain Canvas 2D (no library)

`slimes.html` draws the whole frame (1600x900) by hand: each slime is a mask, and its softness comes from blur and compositing over that mask. The picture is a pure function of `SCENE`, a seed and a time `t`.

Render: `node art/explore/raw-canvas/render.cjs` (writes `docs/explore/raw-canvas.png`; optional args: `out.png` and `t`, e.g. `node art/explore/raw-canvas/render.cjs /tmp/x.png 1.5`).
