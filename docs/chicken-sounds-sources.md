# Chicken Game Sound Sources & Licenses

All audio in `public/sounds/chicken/` (mirrored to R2 at `portfolio-files/sounds/chicken/`). Every file is commercial-safe with no attribution required; attribution given anyway for provenance. One sourced candidate ("Cartoon Chicken Loud Single Screaming Squawk", Freesound #727396) was rejected over CC0 provenance doubts and is not shipped.

## Screams (played on click, pitch-shifted deeper per tier)

| File | Sound | Source | License |
|------|-------|--------|---------|
| classic-scream.mp3 | Rubber-chicken toy wail | [Freesound #521706](https://freesound.org/people/mixmasterdylan/sounds/521706/) by mixmasterdylan | CC0 |
| panic-bawk.mp3 | Panicked alarm-call freak-out | [Freesound #494613](https://freesound.org/people/roboroo/sounds/494613/) by roboroo | CC0 |
| rooster-crow.mp3 | Full cock-a-doodle-doo | [Mixkit #2462](https://mixkit.co/free-sound-effects/rooster/) | Mixkit Free SFX |
| short-squawk.mp3 | Single sharp hen squawk | [Freesound #316920](https://freesound.org/people/Rudmer_Rotteveel/sounds/316920/) by Rudmer Rotteveel | CC0 |
| dramatic-scream.mp3 | Prolonged cockerel scream | [Freesound #411424](https://freesound.org/people/featherstar/sounds/411424/) by featherstar | CC0 |
| loud-bwack.mp3 | One very loud punchy BWACK | [Freesound #673255](https://freesound.org/people/Preacher13/sounds/673255/) by Preacher13 | CC0 |
| startled-cluck.mp3 | Brief startled clucking burst | [Mixkit #1772](https://mixkit.co/free-sound-effects/chicken/) | Mixkit Free SFX |

## Energy (transformations + aura)

| File | Sound | Source | License |
|------|-------|--------|---------|
| power-up.mp3 | Cinematic energy riser, ends at peak | [Mixkit #790](https://mixkit.co/free-sound-effects/cinematic/) | Mixkit Free SFX |
| power-up-final.mp3 | Charge rise into electric blast | [Mixkit #2600](https://mixkit.co/free-sound-effects/electricity/) | Mixkit Free SFX |
| aura-loop.mp3 | Seamless forcefield hum (loops gapless via Web Audio) | [Freesound #812392](https://freesound.org/people/Zeraora/sounds/812392/) by Zeraora | CC0 |

## Processing

ffmpeg 8.1.1: mono, 44.1 kHz, LAME VBR `-q:a 5`. Screams: silence-trimmed, loudnorm I=-16/TP=-1.5/LRA=11, capped 4 s. Risers: envelope-measured trim, linear two-pass loudnorm (TP-limited ≈ -21 LUFS by their quiet-to-loud nature; compensated with volume 1.0 in `src/lib/chicken-audio.ts`). Aura loop: steady-state 4.000 s slice, tail folded onto head with equal-power crossfade for a sample-continuous wrap; loop edges never trimmed or faded. Electricity crackles, the sub-bass rumble, and the riser fallback are synthesized at runtime (`AuraSynth` in `chicken-audio.ts`) — no assets.

Freesound files are the publicly served 128 kbps HQ preview MP3s (originals require login; previews are the sanctioned no-auth method). Mixkit terms: free commercial use, no attribution, no standalone redistribution of the SFX themselves — usage here (game sound effects on a personal site) is squarely permitted.

Re-upload after changing files: `bun scripts/upload-chicken-sounds.mjs` (needs `CLOUDFLARE_ACCOUNT_ID`).

## Hawk screams (Task 305)

Source: Freesound "R30-34-Red Tailed Hawk" by craigsmith — https://freesound.org/people/craigsmith/sounds/479610/ — **CC0**.
Taken from the public HQ preview (14.7s). The narrator's "Red-tailed hawk" intro (0–1.4s) is cut; the three calls are split
into single-click variants, mono 44.1 kHz, loudness-normalized to -16 LUFS, 40 ms fade-in / 120 ms fade-out.

| File | Source range |
|---|---|
| `hawk-scream-1.mp3` | 2.50–4.45s |
| `hawk-scream-2.mp3` | 7.45–9.25s |
| `hawk-scream-3.mp3` | 11.80–13.75s |
| `hawk-scream-full.mp3` | 2.50–14.60s (all three calls, no voice) |

Not yet uploaded to R2 or wired into `src/lib/chicken-audio.ts`; that happens with the hawk build (Task 305).

## Rubber squeeze toy (Task 330)

Real rubber-chicken toy recordings, mixed in with the real-chicken screams: about 80% of squeezes below 400 points, 70% in Frenzy, 65% while a combo multiplier of x2 or more is alive (v3), 60% on the Moon, 30% otherwise (`src/components/game/chicken-sound-mix.ts`). Long wails play on combo tier-ups and frantic squeezes. Toy sounds keep their natural pitch (no per-tier deepening); in v3 they rise with the combo like the screams.

All are Freesound CC0 (license confirmed on each page 2026-12-08), taken from the public HQ preview MP3s and sliced at the silences into single squeezes: mono 44.1 kHz, 10 ms lead-in, 5 ms fade-in, 40 ms fade-out, peak-normalized to -3 dBFS, LAME VBR `-q:a 5`.

| File | Source | Range (s) |
|---|---|---|
| rubber-squeak-1.mp3 | [Freesound #330278](https://freesound.org/people/Adam_N/sounds/330278/) by Adam_N, "all the sounds" studio take | 1.12–1.60 |
| rubber-squeak-2.mp3 | Freesound #330278 | 7.01–7.49 |
| rubber-squeak-3.mp3 | [Freesound #628157](https://freesound.org/people/Steve.Rufus/sounds/628157/) by Steve.Rufus | 0.88–1.39 |
| rubber-squeak-4.mp3 | [Freesound #563396](https://freesound.org/people/aneolus/sounds/563396/) by aneolus | 41.46–41.89 |
| rubber-squeak-6.mp3 | Freesound #563396 | 13.74–14.20 |
| rubber-honk-1.mp3 | Freesound #563396 | 5.72–6.82 |
| rubber-honk-2.mp3 | Freesound #563396 | 17.08–18.30 |
| rubber-honk-3.mp3 | Freesound #330278 | 34.32–35.18 |
| rubber-honk-4.mp3 | Freesound #330278 | 40.86–41.61 |
| rubber-wail-1.mp3 | Freesound #330278 | 58.02–60.71 |
| rubber-wail-2.mp3 | [Freesound #738610](https://freesound.org/people/ideaph/sounds/738610/) by ideaph, Japanese squeaky rubber chicken | 5.51–8.68 |
| rubber-wail-3.mp3 | Freesound #738610 | 0.00–3.10 |

Rejected: Freesound #468443 (a dog squeak toy, too quiet), Freesound #486956 (quiet), the wjoojoo pack (CC-BY, not CC0). Uploaded to R2 `portfolio-files/sounds/chicken/` on 2026-12-08.
