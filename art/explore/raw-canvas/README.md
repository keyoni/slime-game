# raw-canvas: slimes in plain Canvas 2D (no library)

`slimes.html` draws the whole frame (1600x900) by hand: each slime is a mask, and its softness comes from blur and compositing over that mask. The picture is a pure function of `SCENE`, a seed and a time `t`; the motion (`motion()`, `pose()`) is an 8 second loop with no stepped state.

Still: `node art/explore/raw-canvas/render.cjs` (writes `docs/explore/raw-canvas.png`; optional args: `out.png` and `t`, e.g. `node art/explore/raw-canvas/render.cjs /tmp/x.png 2.3`). The PNG in `docs/explore` was made before the motion was added, so a fresh render at `t = 0` differs slightly (Tack's drip is mid-growth).

Film: `node art/explore/raw-canvas/film.cjs <framesDir>` draws 192 frames (24 fps, 8 s) into `<framesDir>` (keep it outside the repo) and writes `docs/explore/raw-canvas.mp4` (1280x720, H.264 yuv420p) with `/usr/bin/ffmpeg`. Optional: a second argument for the mp4 path, `--twos` to draw every other frame, `--from a --to b` to draw only some frames (no mp4).
