# lib-combo: the two picked slime looks, combined

"Built from behaviour" (C: each kind's shape and motion come from what it is made of) painted with
"see-through jelly" (A: the clean jelly paint, and one outline taking the shape of its neighbour),
through ONE painter. 1600 x 900, an 8 second loop, every frame a pure function of t. Sketch tier:
no thumbnails, manifest or critique rounds.

Needs the art library checked out beside this repo, at `../exploring-2d-graphics` (not edited).

    node art/explore/lib-combo/render.mjs                                   # the still -> docs/explore/lib-combo.png
    node art/explore/lib-combo/render.mjs --t 1.4 --out /tmp/x.png          # any moment, anywhere
    node art/explore/lib-combo/render.mjs --frames /tmp/fr --times 0,1.9,4.9  # these moments as PNGs
    node art/explore/lib-combo/render.mjs --frames /tmp/fr --film           # 192 frames -> docs/explore/lib-combo.mp4
    node art/explore/lib-combo/render.mjs --check                           # t = 8 draws the same as t = 0?

The film is 1280x720, 24 fps, H.264 yuv420p; the PNG frames go in the `--frames` folder (keep it
outside the repo) and are encoded with
`ffmpeg -framerate 24 -i f%04d.png -vf scale=1280:720 -c:v libx264 -pix_fmt yuv420p -crf 18`.
Live: serve the folder that holds both repos and open `index.html?play` (or `?t=3.4`).

## Files

- `jelly.js`   the merged painter, the candidate for the library. Data in, drawing out:
  `jellyGround(ctx, pts, material, o)`, `jellyBody(ctx, pts, material, o)` (= `jellyGel` then
  `jellyShine`, so a core can be drawn between them), `JELLIES` (the four materials, plain data),
  `pressPair(left, right, { gap, give })` and `pressSide(pts, obstacle, { side, gap })` for contact,
  `bubble`, `specs`, `spot`. `pts` is any closed outline; `o.frame = { cx, base, w, h }` says where
  the mass sits when the outline is more than a dome; `o.lights` puts a glow inside the gel;
  `o.alpha` melts a body in or out. No time and no randomness in it.
- `scene.js`   the frame: the shop (drawn once with the library's Ink into a cached layer), then each
  kind as moving numbers fed to the library's shapes and smooth union (`blendFast`), and painted.
  All silhouettes are built first, so bodies that touch can shape each other.
- `index.html`, `render.mjs`   the page and the headless still / frames / film / loop check.

## What moves (all pure in t)

- Scrub: sags wide over the washing-up, quick wobble; a bubble swells under its skin and bursts
  (t = 3, 7), the froth on it spills down its face and re-forms; shoves into Tack at 4.4 to 5.4.
- Tack: slow sway; a thread to the shelf with a bead sliding down it; a drape over the lip; a drip
  that swells, necks down to nothing and falls (lets go at 2.48 and 6.48); its half hops at 0.5 to
  1.9 (crouch, stretch, land wide against Tin, jiggle).
- Tin: tight shiver and hard jolts; a lobe swells out of its side and snaps back at 2.0; beads roll in and merge
  (2.9, 3.7, 5.1) and are let go again; the nut bobs in its dimple.
- Kiln: wells up at the top and folds over; every fold creeps one place down the heap each 4 seconds
  and melts into the foot; the ember pulses and lights each fold from inside.

## Speed

About 40 to 45 ms a frame at 1600x900 in headless Chromium (A and C: 400 to 850 ms). Roughly 29 ms
is the jelly painter over about 16 bodies, 10 ms the smooth unions, 1 ms the library's ink. What
made the difference: no per-pixel loop, no full-size blur filters (soft patches are radial
gradients; the form shadow is made at quarter size), the set drawn once into a layer, and each body
copying only its own box of the canvas into a shared scratch canvas to look through.
