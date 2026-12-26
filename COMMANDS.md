# Command reference — 0.3.1-beta

Use /band or !band; command names, structured values and ID lookups are case-insensitive. Free text preserves case. Use the actual IDs in your cards. Vertical bars separate fields; use comma-separated IDs for lists. Song titles work unless ambiguous or containing a comma in a list. Commands may consume a normal turn; do not re-enter a command merely because generation timed out without first checking the cards.

## Band and management

| Command | What it does |
|---|---|
| `/band start Name \| genre \| era \| fame \| live` | Establish band; name required, defaults fame 0/live 20 |
| `/band status` | Dashboard, refresh cards |
| `/band help` | Command names |
| `/band tiers` | Booking thresholds |
| `/band morale 70` | Set group morale, 0–100 |
| `/band auto on` / `/band auto off` | Enable/disable model-assisted event detection |
| `/band glossary soundcheck` | Music-industry term lookup |
| `/band today 1995-04-22` | In-world reference date for pitches; does not advance time |
| `/band currency AUD` | Currency label for suggested game fees |

## Songs

| Command | What it does |
|---|---|
| `/band song Title \| 4.5 \| credits \| ready` | Create song (decimal minutes); ready optional for previously released, rehearsed song |
| `/band ready S1` | Existing song released and 100% rehearsed |
| `/band lyrics S1 \| original lyrics` | Save supplied lyrics; supports pipes and line breaks |
| `/band rehearse S1 \| 15` | Add 1–20 readiness, cap 100 |
| `/band songstage S1 \| demo` | idea/writing/demo/rehearsal/recording/mixing/mastering/released |
| `/band release Record title \| EP \| 1995-06-01 \| S1,S2` | Log single, EP, album or live release |
| `/band export all` or `/band export S1` | Create portable cards (export them using AI Dungeon) |
| `/band import skip` | Register imported portable cards; skip (default), replace or both |
| `/band archive S1` | Remove from active songbook; preserve all data and existing references |
| `/band restore S1` | Return archived song to active repertoire |
| `/band delete S1` | Ask for confirmation |
| `/band delete S1 \| confirm` | Permanently remove unused song/card. Referenced songs cannot be deleted; portable copies unaffected |

## Members and other bands

| Command | What it does |
|---|---|
| `/band member Jo \| vocals \| 85 \| 30 \| operatic rock` | Register/update name, role, skill, personal fame, optional specialty |
| `/band vacancy drummer \| odd meters` | Open vacancy |
| `/band audition V1 \| Kim \| 88 \| odd meters \| 75 \| 90` | Candidate: vacancy, name, skill, specialty, chemistry, reliability |
| `/band hire Kim \| trial` | permanent/trial/session/touring; familiarity starts 0 |
| `/band reject Kim \| not a fit` | Decline candidate, retain history |
| `/band closevacancy V1` | Close open vacancy and mark remaining applicants rejected |
| `/band depart Kim \| fired \| repeated no-shows` | quit/fired/mutual; keeps history |
| `/band bond Kim \| trust \| 80` | Set chemistry/creative/trust/reliability |
| `/band familiarity Kim \| 75` | Individual repertoire familiarity |
| `/band otherband Riot Club \| punk \| 80 \| 90 \| friendly \| lineup` | Other band name/genre/fame/live/connection/lineup |
| `/band bandlink Riot Club \| shared stage` | Add shared history |

## Venues and gigs

| Command | What it does |
|---|---|
| `/band venue Black Goat \| Ravenhold \| 1 \| details` | Register venue, city, tier 1–7, optional facilities/capacity |
| `/band pitch Ravenhold \| 1995-05-06 \| N1` | Generate tentative eligible offer; explicit date or TBC with reference date, optional registered venue or fictional |
| `/band offer Black Goat \| Ravenhold \| TBC \| support \| 1 \| 30 \| 250 crowns` | Record concrete offer; optional eighth stretch field and ninth terms field |
| `/band terms G1 \| 300 crowns \| PA and meals` | Revise tentative fee/inclusions |
| `/band accept G1` | Confirm booking |
| `/band decline G1` | Decline offer |
| `/band cancel G1` | Cancel booked event |
| `/band date G1 \| 1995-05-07` | Date/reschedule open gig |
| `/band phase G1 \| performance` | Progress active gig |
| `/band schedule G1 \| 20:00` | Estimated run sheet using set start |
| `/band setlist G1 \| S1,S2` | Ordered set, total song time must fit; leave time for transitions |
| `/band review G1 \| 85 \| 90 \| 80 \| 70 \| 90 \| recap \| Jo` | Complete after performance/load-out; music/presence/crowd/technical/professional ratings, recap and optional member |

Phases (forward only): booked, load-in, setup, line-check, soundcheck, doors, support, changeover, performance, load-out. Some can be skipped to match the story. The game uses tiers 1–7 with thresholds based on band fame/live reputation. Stretch offers require an explicit exception. Proposed fees are fictional values.

## Tours

| Command | What it does |
|---|---|
| `/band tour offer Spring Tour \| 1995-06-01 \| N1,N2,N3 \| support` | Propose itinerary with registered venues (optional list defaults to up to six eligible); stops spaced 2 days |
| `/band tour terms T1 \| 1 \| 500 crowns \| PA and accommodation` | Revise fee and inclusions for a proposed stop |
| `/band tour accept T1` | Book every stop; rejects conflicts; links gig IDs |
| `/band tour decline T1` | Decline proposal |
| `/band tour create Existing Tour` | Create manual tour record |
| `/band tour link T1 \| G1` | Link an existing booked gig to a booked tour |
| `/band tour Tour Name` | Set legacy tour label only |

## Publicity and messages

| Command | What it does |
|---|---|
| `/band publicity interview \| 85 \| Interview aired \| Jo` | interview/livestream/review/social/release, reception score 0–100, recap, optional individual instead of band |
| `/band msg text \| Tour manager \| Van is ready` | Log fictional one-off communication; no real message sent |

## Automatic vs manual

See the [full automation breakdown](AUTOMATION.md) for what the player needs to manage in this version.

Model-assisted offers, phases and reviews depend on emitted and validated markers. The Automation card is instructions for the model, not the player. Accepted reviews automatically change band fame/live/approval/industry and optionally individual fame, then update tier eligibility. A clear set ending may flag review pending if no valid marker arrives. Other commands explicitly manage mechanics. Calendar and summary cards update from state; no automatic real-world clock or route planning.
