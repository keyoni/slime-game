# lib-jelly: slimes as translucent jelly, on the Toon Lab

One frame (1600 x 900): four faceless slime kinds on the shop counter.

Render it (needs the art library checked out beside this repo, at `../exploring-2d-graphics`):

    node art/explore/lib-jelly/render.mjs            # -> docs/explore/lib-jelly.png
    node art/explore/lib-jelly/render.mjs out.png    # anywhere else

The still is one moment (`STILL` in `scene.js`) of an 8 second loop. The loop as a video
(1280x720, 24 fps, H.264; the PNG frames go in a scratch folder, not the repo):

    node art/explore/lib-jelly/film.mjs --frames /tmp/lib-jelly-frames          # -> docs/explore/lib-jelly.mp4
    node art/explore/lib-jelly/film.mjs --frames /tmp/x --times 1.5,1.68,3.4    # only these moments, as PNGs
    # add --twos to draw 96 pictures and hold each for two frames

Live in a browser: serve the folder that holds both repos and open `index.html?play` (or `?t=3.4`).

- `slimes.js`  data only: each kind's blob body plan, what is caught inside it, its core, its jelly colours; the cup, plates, jars.
- `scene.js`   the frame: the set and props as Toon Lab parts drawn with its Ink (thin coloured line, soft paint), baked once; then the slimes back to front, each from a rig that is a pure function of t (the hop, the press, the drips, the breathing).
- `jelly.js`   the custom pass the library lacks: a see-through body (lens, tint, form shadow, exit light, wet streak, coloured line), its shadow with a caustic, soap bubbles, pressing one body against another.
- `index.html` / `render.mjs` / `film.mjs`  the page, the headless still, the frames and the mp4.

Sketch tier: no thumbnails, manifest or critique rounds.
