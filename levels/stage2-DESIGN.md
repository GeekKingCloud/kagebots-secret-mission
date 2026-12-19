# Jade Belfry

Climb 2,940 px from the gate to the crown. Each transfer starts on a real
wall. A thin ledge can catch a fall. Down slides to a better kick position.
Look at the next strip before pressing jump.

| Shaft | Clear width | Exercise |
| --- | ---: | --- |
| Primer | 128 | Alternate between close walls above the first strip |
| Venom | 144 | Shoot from one wall, kick over and slash from the other |
| Belfry | 208 | Save the flip for mid-crossing and use the recessed rest |
| Crown | 160 | Combine side spikes, a spider and two resting beams |

A bell patrols the first bridge. The next crossing has a diving ghost. The last
bridge tests an interrupt against a lancer before the dash to the crown.
The checkpoint on the first terrace also supports the campaign retry test.

`node tests/routes/stage2.mjs` verifies 16 delayed kicks, five wide crossings
with a true second jump, three timings at each exit cap, checkpoint recovery,
a climb-only failure and the stage unlock. See [stage2.json](stage2.json).
