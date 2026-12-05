# lib-paint: slimes as wet watercolour (Toon Lab, painted side)

Render: `node /home/user/slime-game/art/explore/lib-paint/render.mjs` (writes `docs/explore/lib-paint.png`; `render.mjs out.png --crop x,y,w,h` for a detail). It serves `/home/user` so `index.html` can import the Toon Lab from `../exploring-2d-graphics/src/toon/`.

- `slimes.js`: the art. A slime is data (`ring`, colours, `milk`, `lens`, a `WASH_PART`, `lights`, `inside` / `over` / `after`); `paintSlime` lays it in eight steps over the floor already painted.
- From the library: `wash.js` `washShape` (every wash: wall, boards, gingham, cup, each slime's body), `ink/pen.js` `penMark` (the loose coloured line), `geom.js` `chaikin` / `resample`, `paper.js` `makePaper` / `makeGrain` / `overlay`, `random.js`, `color.js`.
- Custom beside it (worth harvesting): `dome` (a sessile-drop outline with slow lumps and bumps), `tackRing` (drips over an edge as one ring), `pressAgainst` (a soft body takes a hard one's shape), the lens (the floor redrawn bigger inside the body), the milk veil, pooled rim and belly glazes, the far-side light crescent, the tinted shadow with a caustic, `backrun`, `bubble`.
