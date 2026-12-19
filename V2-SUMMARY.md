# Kagebot’s Secret Mission · v2

Serve this folder over HTTP with `python3 -m http.server 8000 --bind 127.0.0.1`.
Open [index.html](http://127.0.0.1:8000/index.html) and press Enter or gamepad A.
Run with A/D, jump with Space, slash with J and ground dash with K. A standard
pad uses the stick or D-pad and A, X and B. See [all controls](README.md).

- **Movement** has quicker stops, 100 ms of ground and wall grace, a 140 ms
  jump buffer and variable jumps. Grip a wall, slide down or [kick away](docs/v2-screens/wall-kick.png).
  [Dash](docs/v2-screens/dash.png) through enemies and turn quickly. Slashes
  freeze briefly on contact, throw sparks and push ground enemies back.
- **Art** ties Kagebot’s 72 poses, enemies, rooftops, layered skies and HUD
  together with a midnight palette, crisp pixel outlines and warm rim light.
- **Three stages** build on each other. [Ember Ward](docs/v2-screens/stage1.png)
  teaches roof crossings, [Jade Belfry](docs/v2-screens/stage2.png) tests wall
  transfers and [Ashen Gate](docs/v2-screens/stage3.png) combines low dash gaps
  with combat and the [masked shadow](docs/v2-screens/boss.png).
- **New enemies** change how you approach a fight. Jump a fox lancer’s low
  thrust or cut down a bell before it strikes the marked column. Flashing
  lanes show where attacks will land.

All 102 tests and the headless campaign passed. Chromium startup was blocked
here. Browser layout, sound, touch and a physical gamepad remain unverified.
World 2 is still a teaser.
