# raw-svg: slimes from SVG filters, no art library

One inline SVG built by plain JS in `slimes.html`: each slime is a few circles and ellipses; filters (goo blur + alpha threshold, turbulence displacement, specular / diffuse lighting on the blurred alpha, a bent copy of the room masked to the body) make them slime.

Render: `node art/explore/raw-svg/render.cjs` (writes `docs/explore/raw-svg.png`; optional args: an output path, then a crop `x,y,w,h`).
