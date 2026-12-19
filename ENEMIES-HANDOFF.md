# World 1 enemies · v2

`enemies.mjs` owns AI, aim and attack geometry. `simulation.mjs` applies player
strikes and moves projectiles. `enemy-animation.mjs` reads the matching
`combatPhases` frame ranges. The renderer pulses the lane, adds a warning mark
and flashes the actor in the last 120 ms. Interruption removes the warning.

| Enemy | HP | Wind-up / active / recovery (ms) | What to watch |
| --- | ---: | --- | --- |
| Zombie | 3 | 480 / 180 / 700 | Short 33 px claw |
| Bear | 6 | 650 / 250 / 900 | Wide 82 px swipe |
| Fox lancer | 4 | 560 / 180 / 780 | Low 148 × 22 thrust. Jump, interrupt or dash through |
| Bell | 2 | 720 / 240 / 900 | Hovers, then holds over a 46 px column. Leave it or jump slash |
| Ghost | 3 | 700 / 480 / 1100 | Moving 30 × 35 body on a committed dive |
| Spider | 3 | 600 / 150 / 1200 | Venom from the mouth along a fixed line |
| Masked shadow | 24 | 800 / 300 or 420 / 850 | Alternates 110 px slash and 330 px/s rush |

Boss wind-up drops to 580 ms when starting a pattern at or below 12 HP.
Its rush is moving melee. Only one stagger can interrupt a committed boss
pattern. The portal stays locked until defeat. Other enemies can be interrupted
repeatedly. A hit leaves 170 ms of stun inside 550 ms of recovery. Facing stays
committed through recovery, allowing a rear finisher.

The bell senses a runner 156 px away and stops its column at solid terrain or
280 px. Spider attachment uses root [32,48], wall [10,32] and mouth [48,25].
Aim locks at the start of wind-up. Preview and live venom share the 6 px swept
square and solid collision check. The ghost and boss preview the same motion
steps as their active bodies. Collision uses only the current active shape.

The five legacy actors originate from `e431a6eb875f55c70f64895de59820d3a1676a27`.
Their original source sheets remain available. V2 uses the new palette atlases
and two original 20-frame enemies. The seven enemy actors have 43 actions,
241 frames and ten attack tracks including the enraged variants. Reassemble
with the command in [ASSET-CONTRACT.md](ASSET-CONTRACT.md).
