# Getting started

## Installation

1. Back up an existing scenario/adventure; use a fresh disposable test first.
2. Download the beta ZIP and extract it.
3. Copy Library.js into Library, Input.js into Input, Context.js into Context, Output.js into Output in the AI Dungeon script editor.
4. Enable scripts. Do not replace an existing multi-script setup without a backup. No other script is required.

## Start your band

Example: `/band start Electric Moth | metal | 1995 | 28 | 72`

Only the band name is required. The last two scores are fame and live reputation, each 0–100. Commands use vertical bars to separate fields. IDs in these examples are illustrative: use the IDs on your cards.

- `/band member Jo | vocals | 85 | 30 | operatic alt rock`
- `/band song Old Anthem | 4.5 | Jo | ready` (already released and rehearsed; no invented release or fame)
- `/band lyrics Old Anthem | Your original lyrics`
- `/band status`

Use `/band song` without ready for a new song, then `/band rehearse Old Anthem | 15` to raise readiness. Song titles and IDs both work in song commands.

## First gig

Register a scenario venue and propose a date (the script uses your in-world calendar, not the actual date):

- `/band venue The Black Goat | Ravenhold | 1 | PA and engineer`
- `/band currency crowns`
- `/band pitch Ravenhold | 1995-05-06 | N1`
- `/band terms G1 | 300 crowns | PA and meals`
- `/band accept G1`
- `/band setlist G1 | Old Anthem`
- `/band schedule G1 | 20:00`

The proposal isn't a commitment until accepted. Use an explicit fictional venue option if you don't have one registered. For TBC pitches set an in-world reference date with `/band today 1995-04-22`; the proposed date will be 14 days later.

During the scene, the model may notice an actual phase or completed performance. If it misses one, use `/band phase G1 | performance`, then after the gig `/band review G1 | 85 | 90 | 80 | 70 | 90 | Great crowd | Jo`. Review updates reputation and eligibility. Read the gig card to see its review.

## Cards, portability and cleanup

Cards are grouped by Roadkill type. Read Notes for commands. Supported editable fields on song, band, individual musician and open gig cards are reconciled; keep field labels intact. Do not manually change calculated status, review or setlist fields. Use Notes after the separator for your own notes.

`/band export all` creates portable song cards. Export/import them with AI Dungeon, then in the new band use `/band import skip`. New imports start fresh unless you set them ready. Archive unwanted songs with `/band archive Song title`; restore with `/band restore Song title`. Deletion of unused songs requires `/band delete S1 | confirm`.

## Updating

Replace Library.js with the new Library tab; existing Input/Context/Output hooks are unchanged between these betas. Keep your existing records, run /band status, and check the cards. Back up first. Older manual changes that predate snapshot tracking may need reapplying.

[Complete commands](COMMANDS.md) · [Known issues](KNOWN_ISSUES.md)
