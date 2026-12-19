# V2 architecture modules

The 13 original module IDs now select the production tiles under
[world/v2](../../v2/). [modules.json](modules.json) records the PNGs and
hashes. The older pilot crops here remain as source references.
All tiles use a top-left anchor and draw at native scale.

| Key | Cell | Usage |
| --- | --- | --- |
| pilot-roof-left | 16×16 | left terminal lip, horizontal roof only |
| pilot-roof-center | 16×16 | repeat horizontal barrel-tile courses |
| pilot-roof-right | 16×16 | right terminal lip, horizontal roof only |
| pilot-beam-left | 16×8 | exposed left timber end |
| pilot-beam-center | 16×8 | thin horizontal timber ledge |
| pilot-beam-right | 16×8 | exposed right timber end |
| pilot-facade-fill | 16×16 | continuous quiet plaster infill |
| pilot-facade-left | 16×16 | left vertical timber post |
| pilot-facade-right | 16×16 | right vertical timber post |
| pilot-facade-band | 16×16 | horizontal tie beam in continuous facade |
| pilot-stone-fill | 16×16 | staggered masonry courses |
| pilot-stone-top | 16×16 | exposed stone cap |
| pilot-stone-corner | 16×16 | exposed top/left masonry edge |

Repeat the roof course only along the walking surface. Place caps at the
ends of a continuous run. Below that, use plaster, edge posts and sparse
horizontal ties. Thin beams indicate one-way ledges. The renderer clips
partial tiles and preserves the roof line at the collision boundary.
See [the v2 asset contract](../../../../ASSET-CONTRACT.md).
