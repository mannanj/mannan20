# Chicken game: continue here

Code: worktree `/Users/manblack/Documents/mannan20/.worktrees/chicken-sound` (detached; push with
`git push origin HEAD:main`; deploy `SKIP_E2E=1 bun run cf:deploy:production`). Dev server
`bunx next dev -p 3873`. e2e: `PLAYWRIGHT_BASE_URL=http://localhost:3873 bunx playwright test <spec> --workers=1`.
Leave the uncommitted `AGENTS.md` edit alone (not ours).

Goal (Mannan, 2026-12-09): "my chicken game isnt fun enough yet. make it a LOT more fun."
2026-12-13: "work on making the game more fun and auditing and addressing my asks from the last
session files."

## Asks audit (sessions 2026-12-09 to 2026-12-13)

Done = reported done and deployed in that session. Verified = re-checked live on 2026-12-13.

| Ask | State |
| --- | --- |
| v3 with its own leaderboard | done |
| Remove the silly toy sounds, real ones back; "the sound changes I wasn't a fan of, nor the cheap arcade sounds" | verified 2026-12-13 (90d3f76, deploy 2bc56e0e): toy squeak/honk/wail, crit/combo chime, miss bonk, combo pitch and the per-squeeze synth squeak all removed; 80 live squeezes play only recorded chicken screams |
| Countdown by the cursor bonus and next to the score multiplier | done |
| One growing cursor instead of many; pet cursors 50% see-through, labels solid | done |
| Pet name labels above their heads, unique colors matching cursor and map | done (map view not built yet; use `PET_COLORS`) |
| Magnet pins the chicken at the center | done |
| Travel through nature between scenes, no slideshow fades or black/white flashes | done for endless eras + antlion dust devil; OPEN: stage-level changes (moon, rocket, Mars/Jupiter, escape flash, ground-scenery crossfade) and the octopus intro wormhole |
| Tree becomes a pet after it is defeated twice | verified live 2026-12-13 (bf84391, deploy 85e01ab4). Shared `ShooterPetLayer` now runs Monkey and Tree; defeats counted in localStorage `chicken-tree-defeats`; e2e 'the tree joins as a pet...' passes |
| ??? after the chicken's speech leads somewhere real | OPEN, proposal (doorway into antlion desert then octopus planet) awaits his yes |
| Octopus planet, chicken stares at camera, antlion desert | done |
| Map view top right with revisiting | OPEN |
| Bird boss redesign | OPEN |
| Tower-defense mode | OPEN |
| Scan-yourself / play-as-chicken mode | OPEN |
| Pet-shot wormholes in space | OPEN |
| New bosses: living horned statue; Herculean strongman with soft eyed orbs on his elbows (SVG, no art spend) | built 2026-12-13: Strongman in Jungle (15 s), Statue in Temple ruins (70 s, v2+v3); e2e both pass. Follow-up: seated strongman's legs read as plain tubes |
| Eras not fun enough to hold their own | OPEN, plan below |

## Plan: every world builds to a boss

Keep the deployed forward-flight travel between worlds. Beating a world's boss starts the travel
(time cap stays as fallback).

| World | Arrival | Threat | Boss |
| --- | --- | --- | --- |
| Night yard | kitty | tiger | lion |
| Jungle (empty today) | monkeys steal orbs | - | Strongman (new) |
| Temple ruins | cyclops looms | hydra | Horned Statue (new) |
| Gate | - | - | cerberus (key opens Forest) |
| Forest | tree | - | sword tree (twice beaten -> tree pet) |

Horned Statue: grey marble on a plinth, curled horns, glowing cracks. Moves only while the chicken
is not being hit; each click freezes it with a stone clack. Stop clicking and it steps down and
grabs the chicken. Break both horns and it turns back to stone and crumbles.

Strongman: Herculean build, a soft round orb on each elbow with one eye that blinks and follows
the chicken. Catches the chicken and curls it like a dumbbell. Only an open eye can be poked; a
poke makes him flinch and drop it. Close both eyes for good and he sits down beaten.

Sound rule: no new synth or arcade sounds; reuse recorded files only.

## Test state (2026-12-13 12:30)

Quiet machine: '1,000 chickens p95' passes (the earlier failure was League load); v3 spec 14/14; gear, cannon, cast-v3 9/9; tree tests pass. Full chicken suite not yet run.

Known glitch: a single pet sits bottom-center over the Leaderboard tab (petBox centers one pet).

## Order

1. ~~Tree pet~~ (built).
2. ~~Strongman and Horned Statue~~ (built).
3. Boss defeat starts travel.
4. Remaining stage-level transitions and the octopus wormhole.
5. Then the backlog above, top to bottom.
