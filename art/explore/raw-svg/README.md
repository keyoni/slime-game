# raw-svg: slimes from SVG filters, no art library

One inline SVG built by plain JS in `slimes.html`: each slime is a few circles and ellipses; filters (goo blur + alpha threshold, turbulence displacement, specular / diffuse lighting on the blurred alpha, a bent copy of the room masked to the body) make them slime. `draw(t)` rebuilds the circles from t alone (an 8 s loop), so any frame can be drawn on its own; open `slimes.html?play` to watch it, `?t=2.1` for one moment.

Still: `node art/explore/raw-svg/render.cjs` (writes `docs/explore/raw-svg.png`, the frame at t = 0; optional args: an output path, then a crop `x,y,w,h`).

Film: `node art/explore/raw-svg/film.cjs` (captures 192 frames at 1280x720 into the scratch folder, then ffmpeg writes `docs/explore/raw-svg.mp4`: 24 fps, 8 s, H.264 yuv420p; optional: an output path, `--frames <dir>`, `--twos`, `--only 0,43,96` for single frames without encoding). It also prints the time per frame.
