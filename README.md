# Kagebot’s Secret Mission · v2

![Kagebot in Ember Ward](preview.png)

Run the roofs, climb the bell towers and break the masked shadow’s guard. This
original, non-gory action platformer includes the home opening, a replayable
World 1 map and three playable stages. World 2 is a teaser.

## Play this checkout

Serve the repository with any static HTTP server and open `index.html`.
For example, run `python3 -m http.server 8000 --bind 127.0.0.1` in the repo and open
[the local game](http://127.0.0.1:8000/index.html). The browser loads JavaScript
modules, JSON, PNGs, fonts and audio directly. No build or package install is
needed. Opening the file via `file://` can block module and asset requests.

[Play the published build](https://geekkingcloud.github.io/kagebots-secret-mission/)
opens the hosted version. This local v2 branch has not been published.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Confirm or skip opening | Enter | A / Cross |
| Run or select a stage | A / D or left / right | Stick or D-pad |
| Climb or slide down a wall | W / S or up / down | Up / down |
| Jump, flip, kick away from wall | Space | A / Cross |
| Slash, press again to chain | J | X / Square |
| Ground dash | K | B / Circle |
| Laser | L | Y / Triangle |
| Rear finisher | F | RB / R1 |
| Pause or resume | Esc / P | Menu / Options |

Touch uses the on-screen buttons. Release jump for a short hop. Let go of
directions to grip a wall, then kick away and use your second jump to reach
the other side. The cyan strip under the four laser cells shows dash readiness.
Launch from the cyan marks by a gap. A dash carries through an enemy, but spikes
still hurt. A jump ends dash protection.

Watch for the flashing red attack area. Move clear, dash through, or interrupt
with a slash. A weak enemy turns red. Get behind it, face it and use the finisher
when prompted to restore one laser cell. The boss falls to ordinary attacks.

Four hearts, unlimited retries. A nonlethal fall returns you to the last
checkpoint. Losing all hearts resets the current stage. Completed stages remain
unlocked for the session.

## World 1

- [Ember Ward](docs/v2-screens/stage1.png) teaches the combo, dash crossings and the first climb.
- [Jade Belfry](docs/v2-screens/stage2.png) alternates wall kicks and combat on exposed bridges.
- [Ashen Gate](docs/v2-screens/stage3.png) combines low clearances, wall fights and the [masked shadow](docs/v2-screens/boss.png).

## Development

```sh
node --test tests/*.test.mjs
node tools/measure-movement.mjs
node tools/validate-levels.mjs levels/stage*.json
node tests/routes/campaign.mjs
node tests/routes/ai-probes.mjs --assert
```

With Chromium on the path, run `node tools/shipping-smoke.mjs /tmp/kagebot-proof`
for the actual browser campaign and focused animation checks. The separate
`browser-smoke`, `hero-smoke`, `levels-smoke` and `media-smoke` scripts in `tools/`
take an output directory and exercise the corresponding diagnostic pages.

See [design](GAME-DESIGN.md), [movement measurements](MOVEMENT-NOTES.md),
[asset contracts](ASSET-CONTRACT.md), [level schema](LEVEL-SCHEMA.md),
[enemy timings](ENEMIES-HANDOFF.md) and [verification status](HANDOFF.md).
The original cover, source art, prototypes and license files remain in `assets/`.
