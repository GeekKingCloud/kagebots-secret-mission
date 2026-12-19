# V2 runtime asset contract

The shipping entry loads `assets/characters/manifest.json`,
`assets/world/manifest.json`, `assets/ui/manifest.json` and
`assets/audio/manifest.json`. Missing assets, mismatched dimensions or missing
required actions fail explicitly. The original source directories remain for
provenance. The manifests select the runtime PNGs.

## Art direction

- The logical grid is 640×360. Draw frames at integer destinations with
  smoothing off. Actor art, 16 px terrain courses, danger effects and bitmap
  type share this grid. Keep hard one-pixel outlines on native actors.
- Use midnight ink `#0b0c21`, navy `#191832`, slate `#303055`, steel
  `#565883` and pale blue `#c1edf1`. Light the upper edges. The hero has a
  cyan visor, gunmetal plates and split vermilion scarf. Cool air cuts and
  dash streaks stand apart from coral warnings and warm lantern light.
- Use small ramps of the same colors for the enemies. Weak tint affects
  opaque actor pixels. The final wind-up flash takes priority. Show attack
  lanes below actors, using the committed sweep, with the cue above the head.
  The hit spark, charge pulse, sky motes and lane marks are effects. Actor
  and terrain silhouettes always come from PNGs.
- The three skies progress from plum dusk to jade to a red eclipse. The
  silhouette layers are drawn at reduced opacity. Use authored parallax
  offsets from level JSON. Keep collidable caps crisp against distant roofs.
- Keep idle and walk sequences restrained, generally 6–12 fps. Kagebot runs
  at 20 fps and climbs at 14. The eight-frame flip lasts 420 ms. Combat
  phase clocks override ordinary playback so strike timing follows gameplay.

## Characters

Reassemble the canonical manifest after editing either source.

```sh
node tools/assemble-characters.mjs assets/characters/hero-manifest.json assets/characters/enemies-manifest.json
```

The assembler accepts explicit files in the character directory and rejects
duplicate keys. `character-contract.mjs` defines all 65 required actions for ten
actors. The runtime reads the assembled file only. Character manifests have
`version: 1` and an `assets` object keyed by actor. Each entry requires a relative
PNG `src`, actual `width` and `height`, uniform `frameWidth` and `frameHeight`,
`columns`, `anchor` and an `animations` map. Frames are zero-based, row-major.
Each animation specifies `frames`, positive `fps`, boolean `loop` and optionally
its own anchor. Mirror around the anchor. Reject absolute URLs and traversal.

Kagebot has 18 actions and 72 frames in 192×128 cells anchored at [64,104].
The hero and both supporting actors use `assets/characters/v2/`. Frame metadata
records half-open ink bounds, alpha counts and SHA-256 over each RGBA cell.
The wall renderer aligns the extreme hand pixel to the contact plane. In
the opening, gauntlet [73,61] and rail [34,54] share a world point.

The 18×42 player body and sword hitboxes are independent of frame transparency.
The strikes run for 240, 260 and 375 ms, each with seven poses in 20 slots.
A 40 px katana and hilt carry a separate cyan cut to 74, 82 or 94 px forward.
The strike band begins 6 px behind the feet and covers y−43 through y−5.
The upper and lower margins of the cut taper. Air cuts only appear during
active sword poses and the finisher.

The five returning enemies use v2 palette atlases. Lancer and bell have their
own native sheets, 208×80 and 80×80 cells respectively, with [40,72] anchors.
`combatPhases` maps tracks to wind-up, active and recovery frame ranges.
Spider venom uses the three-frame `projectileVisual`. See
[enemy timings](ENEMIES-HANDOFF.md) for hit geometry and interruption rules.

## World and UI

Both manifests use `schema_version: 2`, `path_base: "assets/"` and an `assets`
array. The 69 entries across both groups have unique IDs. Each entry gives
`id`, relative `path`, `width`, `height`, `anchor` and optionally
`display_scale`, `opaque_bbox` or `text_safe_rect`. Decode checks actual
dimensions. Animated sheets use `frame_width`, `frame_height`, `frame_count`,
`fps` and `loop`. The portal has eight frames. Sky color bands use 4× sampling
and the original table and candle use half scale. The title poster is a
separate HTML image at `assets/ui/v2/entry.png`.

The 13 terrain IDs keep their `pilot-` prefix for schema compatibility.
`assets/world/terrain/polish-pilot/modules.json` records the new PNG paths
and hashes. Each tile is 16×16 except the 16×8 one-way beams. Exterior roof
caps appear only at the ends of contiguous courses. Facades use edge posts,
sparse bands and recessed windows. Spikes fit their authored hazard bounds.
The renderer crops tiles to the visible area while preserving their phase.

`pixel-type` contains four rows of uppercase 5×7 glyphs in 6×8 ASCII slots
starting at space. The HUD holds four hearts, four laser cells and a dash
strip. Its refill outline is specific to the gained cell. The right flag shows
stage and number. The boss uses a name and enrage cue without a health bar.

## Audio

The original `assets/audio/manifest.json` uses schema 1, paths relative to
`assets/audio` and separate music and effect maps. PCM is stereo 44.1 kHz,
16-bit. Loop markers are frames with an exclusive end. The ten music entries
include help and jetpack stings. The nineteen effects include the checkpoint
confirmation and portal sounds. The approved rooftop WAV is hash-tested.

The Web Audio engine starts on player input. Music and effects use separate
gain buses, a master and compressor. One music source and at most eight voices
play at once. Pause, hiding the page or muting both buses suspends the context.
