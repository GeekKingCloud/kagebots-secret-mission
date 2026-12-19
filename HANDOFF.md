# World 1 · v2 handoff

Serve [index.html](index.html) over HTTP. See [README](README.md) for keys
and commands. The home opening, map, three stages and masked shadow encounter
lead to the existing World 2 teaser.

## Where to make changes

- Adjust motion in `player-controller.mjs` against [measured trajectories](MOVEMENT-NOTES.md).
  `geometry.mjs` owns swept collision and wall contact.
- Keep the sword and hit-stop in `simulation.mjs`. A committed wind-up in
  `enemies.mjs` predicts the attack path. The renderer draws that warning
  until the attack starts or a hit interrupts it.
- Follow [the asset contract](ASSET-CONTRACT.md) for anchors and reassembly.
  If a silhouette changes, check the overhead prompts in `renderer.mjs`
  against the highest pixel across the new poses.
- Edit the three JSON files in `levels/` and exercise them with the input
  sequences in `tests/routes/`. The level schema still uses version 1.

## Verification

All 102 Node tests passed. The campaign replay visits the opening, map,
all three exits, both boss patterns and the teaser. It finishes each winning
route with four hearts. A separate sequence on the first Jade Belfry terrace
checks three checkpoint returns and a lethal retry with Stage 1 still complete.

The [gameplay captures](docs/v2-screens/) use real route inputs, the production
renderer and a temporary software canvas. The campaign and focused enemy
probes together exercised all 65 character actions. The browser smoke runs
could not start in the restricted environment. Browser layout, live audio,
touch and a physical gamepad still need a device pass. On a host with
Chromium, run `node tools/shipping-smoke.mjs /tmp/kagebot-proof` for the
browser campaign, combat clips and simulated standard pad.
