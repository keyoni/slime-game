# lib-behave: slimes designed from what slime does

Toon Lab library (shapes, the smooth union `blend`, Toon + Ink for the set and props)
plus one custom painter beside it, `jelly.js` (a see-through body from a silhouette).

Render (needs /home/user/exploring-2d-graphics next to this repo; writes docs/explore/lib-behave.png):

    node art/explore/lib-behave/render.cjs [out.png]

- `scene.js`  the frame: the shop counter, then each kind (Scrub, Tack, Tin, Kiln) as data fed to `blend` and `jelly`
- `jelly.js`  the custom part: refraction, dye, rim, cel light, the quicksilver mirror, dyed shadows
- `index.html` the page `render.cjs` screenshots
