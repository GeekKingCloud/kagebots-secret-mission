# World 1 level contract — version 1

Runtime coordinates are logical pixels in a
640×360 viewport; +x right, +y down. Time seconds; velocities px/s. Player x/y is
feet center; fixed body 18×42. Rectangles use x/y/w/h (top-left), not end/right.
Fractional simulation positions are allowed; render positions snap to integers.

The World 1 campaign loads `levels/stage1.json`, `levels/stage2.json` and
`levels/stage3.json`. Controller fixtures under `tests/fixtures/`
are NOT campaign levels. Do not duplicate the fixture into three shipping files.
The runtime requests those exact three level paths; absent files are explicit
integration errors, never substituted with a fixture.

## Required document

- `version: 1`, `id: "stage1" | "stage2" | "stage3"`, `title: string`.
- `bounds: {x,y,w,h}`: simulation extent. All author geometry in these coordinates.
- `camera: {x,y,w,h}`: camera limits; at least 640×360. Supports vertical ascent
  with negative y and wide traversal. Camera tracks both axes with lookahead.
- `spawn: {x,y,face}`: level start, feet position; face is -1 or 1.
- `surfaces: [{id,x,y,w,h,kind,art}]`: kind `solid` or `oneWay`. Solid blocks have
  collidable top, sides and underside. One-way ledges only catch falling feet.
  `art` is world manifest key, e.g. `roof-center`. The renderer composes the
  production 16px architecture modules from these existing material keys:
  `roof-*` selects a horizontal roof course with exterior end caps, `wall`
  selects continuous plaster with edge posts and sparse floor bands, and
  `stone` selects native masonry. One-way surfaces use an 8px beam course.
  Modules tile/crop at native scale within the authored collision rectangle;
  no collision is inferred from art and no new terrain layer is required.
- `walls: [{id,x,y,w,h,climbable,art}]`: solid blocks; climbable boolean. Use full
  physical height, not a line. A flush solid roof cap matching a climbable wall in
  x and width extends its grip to the lip. Other surfaces have no grip. Align wall and rooftop faces; avoid overlapping solids.
- `hazards: [{id,x,y,w,h,type,damage,art}]`: type `spikes` or `pit`.
  `damage` positive integer (normally 1); `art` required on spikes, optional for
  invisible pit volumes. Spikes respect hurt invulnerability, not dash immunity;
  pits always recover to last checkpoint if nonlethal. Falling below bounds
  behaves as a one-damage pit. Lethal damage resets THIS level from original
  spawn, enemies/boss/checkpoints/ammo reset; campaign unlocks survive.
- `enemies: [{id,type,x,y,face,patrol,wallId?}]`: types `zombie`, `bear`, `ghost`,
  `spider`, `lancer`, `bell`. Use feet center for x/y. `patrol: {min,max}` is x range for ground/flying
  enemies including bells, y range for spider. Ground enemies require supporting geometry all
  along patrol. Spiders require `wallId` referencing a climbable wall. Ghosts
  hover and dive through open space; allow safe telegraph and recovery room.
- `checkpoints: [{id,x,y,w,h,spawn:{x,y,face}}]`: trigger rectangle and safe return
  feet. Only nonlethal pit recovery uses checkpoints; never lethal restarts.
- `boss: null` except stage3: `{id,type:"masked-mutant-boss",x,y,face,
  arena:{x,y,w,h},trigger:{x,y,w,h}}`. Entering trigger activates boss and scene;
  arena limits its horizontal attacks. No boss in stages1/2. Gate requires death,
  not merely leaving arena. Place exit within reachable bounds after defeat.
- `exit: {x,y,w,h,requiresBoss:boolean}`: true for stage3, false for stages1/2.
- `background: [{asset,factorX,factorY,driftX,x,y,repeatX}]`: independent render
  layers, ordered back-to-front, world manifest keys. The campaign uses a sky (`sky`,
  `jade-sky` or `ash-sky`), `moon` or `ash-moon`, `far-mountains`,
  `distant-temples` and a drifting `near-clouds` band. The separate media
  fixture also exercises `far-clouds`. Layer x/y are screen-relative origins.
- `decor: [{asset,x,y,animation?}]`: world PNG sprites anchored by manifest;
  purely visual, no collision. Use terrain art on collision shapes rather than
  covering critical edges with decorative overhangs.
- `music: "stage1-approved" | "stage2" | "stage3"`.

IDs unique within level across surfaces/walls/hazards/enemies/checkpoints/boss.
`validateLevel` in `level-schema.mjs` is the executable shape/reference check;
`node tools/validate-levels.mjs levels/stageN.json` validates authored data.
Art availability is checked separately after asset imports.

## V2 design envelope

The wire format stays at version 1. Use the native modules and IDs in
[ASSET-CONTRACT.md](ASSET-CONTRACT.md). The new decor keys are `torii`,
`blossom`, `bamboo`, `maple`, `kick-mark` and `dash-mark`. The last two
display a short move hint on approach. Anchor a dash sign about 36 px before
a level takeoff so its cyan strip remains on the roof.

Run speed is 240 px/s. A grounded dash lasts 200 ms and covers 152 px, with
500 ms cooldown from launch. Author equal-height 120 px trenches with a safe
approach and landing. Full jump rises about 67 px. A second jump is available
until spent and refreshes on landing or usable wall contact. Check wide kicks
with real input, including delayed presses. See [measurements](MOVEMENT-NOTES.md).

Level files contain public game data only. Keep host paths, credentials and
operational logs outside them. The separate `tests/fixtures/controller.json`
exercises the same shape for diagnostic routes.
