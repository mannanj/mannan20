### Task 330: Chicken — rubber squeeze-toy sounds, no ghosting on creatures and birds
- [x] Source CC0 rubber-chicken toy recordings, slice into squeaks, honks and wails (docs/chicken-sounds-sources.md)
- [x] Mix the toy in: dominant below 400 points, in Frenzy, in x2+ combos and on the Moon; 30% elsewhere; wails on combo tier-ups and frantic squeezes
- [x] Upload to R2, local fallback in public/sounds/chicken
- [x] Creature pose changes and bird flap frames swap cleanly instead of crossfading into a translucent double
- Location: `src/lib/chicken-audio.ts`, `src/components/game/chicken-sound-mix.ts`, `src/components/game/creature-event.tsx`, `src/components/game/bird-event.tsx`
