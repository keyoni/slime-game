# lib-behave: slimes designed from what slime does

Toon Lab library (shapes, the smooth union `blend`, Toon + Ink for the set and props)
plus one custom painter beside it, `jelly.js` (a see-through body from a silhouette).
The scene is one function of time, `drawFrame(t)`: an 8 second loop, nothing stepped.

Needs /home/user/exploring-2d-graphics next to this repo.

Still (t = 0 of the loop; writes docs/explore/lib-behave.png):

    node art/explore/lib-behave/render.cjs [out.png]

Video (192 frames at 24 fps, 1280x720 H.264; writes docs/explore/lib-behave.mp4; frames go to a scratch folder):

    node art/explore/lib-behave/render-video.cjs --frames /tmp/lib-behave-frames [--out out.mp4] [--twos] [--only 0,46,120]

- `scene.js`  the frame: the shop counter (drawn once), then each kind (Scrub, Tack, Tin, Kiln) as moving numbers fed to `blend` and `jelly`
- `jelly.js`  the custom part: refraction, dye, rim, cel light, the quicksilver mirror, dyed shadows
- `index.html` the page the render scripts open (`?t=1.9` draws that moment)
- about 840 ms to draw one 1600x900 frame in headless Chromium (not live as written)
