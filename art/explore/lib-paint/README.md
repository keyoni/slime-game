# lib-paint: slimes as wet watercolour (Toon Lab, painted side)

Render: `node /home/user/slime-game/art/explore/lib-paint/render.mjs` (writes `docs/explore/lib-paint.png`; `render.mjs out.png --crop x,y,w,h` for a detail). It serves `/home/user` so `index.html` can import the Toon Lab from `../exploring-2d-graphics/src/toon/`.

- `slimes.js`: the art. A slime is data (`ring`, colours, `milk`, `lens`, a `WASH_PART`, `lights`, `inside` / `over` / `after`); `paintSlime` lays it in eight steps over the floor already painted.
- From the library: `wash.js` `washShape` (every wash: wall, boards, gingham, cup, each slime's body), `ink/pen.js` `penMark` (the loose coloured line), `geom.js` `chaikin` / `resample`, `paper.js` `makePaper` / `makeGrain` / `overlay`, `random.js`, `color.js`.
- Custom beside it (worth harvesting): `dome` (a sessile-drop outline with slow lumps and bumps), `tackRing` (drips over an edge as one ring), `pressAgainst` (a soft body takes a hard one's shape), the lens (the floor redrawn bigger inside the body), the milk veil, pooled rim and belly glazes, the far-side light crescent, the tinted shadow with a caustic, `backrun`, `bubble`.

## The loop (8 s)

`node /home/user/slime-game/art/explore/lib-paint/render.mjs --film <frames dir>` draws the 192 frames into the given folder (keep it outside the repo) and encodes `docs/explore/lib-paint.mp4` (1280x720, 24 fps, H.264 yuv420p; `--step 2` animates on twos, `--out` names another file). `render.mjs out.png --t 2.2` draws one moment; `index.html?play` runs it live in a browser.

Every frame is a pure function of t (`draw(canvas, t)`, `t` and `t + 8` draw the same picture): Scrub's hop (`scrubHop`: gather, push off, fly, land, ring), each kind's own breathing (`wave`) and its ring after a knock (`knockAt`), Kiln's lean into Tin (`press`), Tack's drip cycle (`tackState`), cores drawn from the body's box a moment earlier (`lag`). The room and the sheet of paper are painted once and reused, so the grain holds still.
