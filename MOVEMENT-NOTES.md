# Controller rationale and provenance

Original JavaScript implementation; no third-party game code or franchise art copied.

Primary research read:
- Maddy Thorson, Celeste & Forgiveness:
  https://mattmakesgames.com/articles/celeste_and_forgiveness
  Describes coyote grace, pre-landing buffering, lower peak gravity and forgiving
  wall-jump windows. This controller uses explicit short timing windows and a
  smaller gravity band near the apex, without reproducing Celeste's code.
- Maddy Thorson, Celeste & TowerFall Physics:
  https://www.maddymakesgames.com/articles/celeste_and_towerfall_physics/index.html
  Explains fixed AABBs and axis-separated collision. This implementation uses
  continuous coordinates and swept axis clamps, not the article's pixel loop.
- Justin Stander interview, reported by Steven T. Wright:
  https://www.redbull.com/us-en/katana-zero-developer-justin-stander-interview
  Supports the contrast between quiet narrative and frenetic action, not exact
  attack/dash timing constants. No timing values are attributed to that source.

Ninja Gaiden / Mega Man / Symphony of the Night are qualitative references only;
no source-verified numeric reproduction is claimed.

## V2 measurements

The simulation runs at 120 Hz in logical pixels. `FEEL` in
`player-controller.mjs` owns tuning. Use `node tools/measure-movement.mjs`
to reproduce the measurements on diagnostic geometry.

| Motion | Distance or height | Time |
| --- | --- | --- |
| Full held jump | 66.9375 px | 325 ms to apex, 625 ms airborne |
| Release after three steps | 20.8125 px | 150 ms to apex, 300 ms airborne |
| Ground dash | 152 px | 200 ms |
| Neutral dash to rest | 157 px total | 250 ms total |
| Wall kick after 16 steps | 37.33 px away, 41.92 px up | 133.33 ms |
| Opposite grip in the 80 px test shaft | 62 px away, 57.60 px up | 233.33 ms |

Run speed stays at 240 px/s. Acceleration is 4,200 px/s² on ground and
2,600 in air. Braking at 4,800 px/s² stops a full run in six ticks. At the
end of a dash velocity returns to run speed. This removes the old 84 px skid
and lets the player turn for a rear execution. Cooldown is 500 ms from launch.
Dash speed is 760 px/s. A wall interrupts it. Starting in air is disabled.
A grounded dash cancels sword recovery and may cross an edge. Jumping stops
the dash and its protection. Spikes ignore dash protection.

Ground and wall grace last 100 ms each. A jump press stays buffered for
140 ms. Jump, flip and wall kick start at 430, 390 and 410 px/s upward.
Release caps rise at 175 px/s. Gravity is 1,350 up and 1,900 down, reduced
to 900 within 45 px/s of the apex while holding jump.

A grip stops vertical motion until up climbs at 140 px/s, down slides at
75 px/s or steering away releases. A flush roof cap extends the grip to the
lip. A wall kick sets 280 px/s away and enforces 140 ms separation. Grace
remembers the last usable side without suspending the player or granting
extra flips. Landing, hurt, pit return or a kick clears that memory.

## Sword

| Strike | Startup / active / recovery (ms) | Reach | Damage |
| --- | --- | ---: | ---: |
| 1 | 35 / 100 / 105 | 74 px | 1 |
| 2 | 40 / 110 / 110 | 82 px | 1 |
| 3 | 65 / 130 / 180 | 94 px | 2 |

Hit-stop is set to 35 ms and resolves on fixed ticks. Queued edges survive
the freeze. Sword buffering lasts 180 ms and combo continuity lasts 550 ms.
Slash recoil on zombies, bears and lancers decays during stun and respects
solid geometry and patrol limits. The actor flashes and sparks originate at
the struck side. Laser and finisher cues have their own short visual clocks.
