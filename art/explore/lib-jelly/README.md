# lib-jelly: slimes as translucent jelly, on the Toon Lab

One frame (1600 x 900): four faceless slime kinds on the shop counter.

Render it (needs the art library checked out beside this repo, at `../exploring-2d-graphics`):

    node art/explore/lib-jelly/render.mjs            # -> docs/explore/lib-jelly.png
    node art/explore/lib-jelly/render.mjs out.png    # anywhere else

- `slimes.js`  data only: each kind's blob body plan, what is caught inside it, its core, its jelly colours; the cup, plates, jars.
- `scene.js`   the frame: the set and props as Toon Lab parts drawn with its Ink (thin coloured line, soft paint), the slimes back to front.
- `jelly.js`   the custom pass the library lacks: a see-through body (lens, tint, form shadow, exit light, wet streak, coloured line), its shadow with a caustic, soap bubbles, pressing one body against another.
- `index.html` / `render.mjs`  the page and the headless screenshot.

Sketch tier: no thumbnails, manifest or critique rounds.
