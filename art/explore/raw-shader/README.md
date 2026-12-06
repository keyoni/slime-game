# raw-shader: slimes as signed distance fields

One WebGL fragment shader in `slimes.html`, no art library. Each slime is a 2D signed
distance field (ellipse domes joined with a smooth minimum); the distance to the edge
gives a fake thickness and normal, and the procedural room is sampled again through it.

It moves: one time uniform (`uT`, seconds) drives everything, every frame is a pure
function of it, and the clip loops every 8 s. Opening `slimes.html` in a browser plays
it live (`?t=1.25` shows one moment, `?w=1280&h=720&ss=2` sets size and supersampling).

Render (headless Chromium on SwiftShader):

    node art/explore/raw-shader/render.cjs --video docs/explore/raw-shader.mp4 /tmp/raw-shader-frames
    node art/explore/raw-shader/render.cjs out.png 2 1.25     # one 1600x900 frame at t = 1.25 s
    node art/explore/raw-shader/render.cjs --time             # milliseconds per 1280x720 frame

`--video` draws 192 frames at 1280x720 (24 fps, 8 s) into the folder given, then runs
ffmpeg (H.264, yuv420p). `docs/explore/raw-shader.png` is the earlier still, from before
the scene moved (the pup was blue and caught mid-air); the still command with no
arguments would replace it with a frame of the animated scene.
