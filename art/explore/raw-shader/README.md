# raw-shader: slimes as signed distance fields

One WebGL fragment shader in `slimes.html`, no art library. Each slime is a 2D signed
distance field (ellipse domes joined with a smooth minimum); the distance to the edge
gives a fake thickness and normal, and the procedural room is sampled again through it.

Render it (headless Chromium, SwiftShader; writes `docs/explore/raw-shader.png`):

    node art/explore/raw-shader/render.cjs

`node render.cjs out.png 3` picks another file and supersampling factor. Opening
`slimes.html` in a browser shows the same frame.
