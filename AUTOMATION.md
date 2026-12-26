# What is automated? — Roadkill 0.3.1-beta

Roadkill has three kinds of mechanics:

- **Automatic:** the script performs the calculation or card update once the required information is present.
- **Model-assisted:** the AI must recognise and communicate an actual story event. This is best-effort and can fail; use the manual command as a fallback.
- **Manual:** the player uses a command or supported card edit. Merely narrating the action is not sufficient in this beta.

## Model-assisted: try normal roleplay first

| Feature | What should happen | Manual fallback |
|---|---|---|
| Concrete gig offer | A promoter's narrated offer may register a tentative gig, booking message and calendar entry | `/band offer` or `/band pitch` |
| Gig progression | Actual events may advance the active booked gig through load-in, setup, line check, soundcheck, doors, support, changeover, performance and load-out | `/band phase G ID \| phase` |
| Gig performance review | When an active show actually ends, a valid model review may finalize the gig and apply scores | `/band review G ID \| music \| presence \| crowd \| technical \| professional \| recap` |

Model-assisted automation is on by default. `/band auto off` disables it; `/band auto on` enables it. The Automation card is intended for the AI, not for players to copy protocol markers. A limited prose fallback can flag a review pending when an actual set ending is clearly narrated, without inventing numerical ratings. Check the gig card for the review. Acceptance, cancellation and negotiation are always player decisions.

## Automatic consequences: no additional command required

| Feature | When it happens |
|---|---|
| Roadkill story-card creation and updates | After band setup and changes to registered records |
| Calendar and gig status | A proposed gig is recorded; accepted bookings become confirmed; completed, cancelled and declined gigs leave the upcoming calendar |
| In-story booking messages | A newly recorded gig offer or tour proposal |
| Gig fame, live reputation, audience loyalty and industry standing | A valid performance review is finalized |
| Individual fame following a gig | Review explicitly credits an active member |
| Better booking tiers | Band fame and live reputation reach the tier's thresholds |
| Publicity fame effects | A manually logged publicity event with reception score; band or named member as appropriate |
| Pitch offer generation | After /band pitch with date/reference date and eligible registered venue or explicit fictional option |
| Tour itinerary generation | After /band tour offer with venues and a first date; proposed stops remain unbooked until accepted |
| Compound tour booking | /band tour accept creates linked individual booked gigs and updates the calendar; conflicts are rejected |
| Estimated run sheet | /band schedule with a set start time; billing and duration determine template |
| Rehearsal/release state changes | Explicit rehearsal, release, ready or song-stage commands update Songbook/cards |
| Manual card reconciliation | Supported, valid edits to song, member, band and open-gig fields are reconciled at the next applicable hook |
| Musical realism and contextual prompts | When relevant recent context mentions technical terms, known genre or an active setlist and space permits |
| Lyric retrieval | Active setlist contains the named song and relevant context has enough room; uses a bounded excerpt of supplied lyrics, not invented lyrics |
| History and notes | State changes refresh managed history and card notes; personal notes below the separator persist |

## Manual: manage these yourself for now

| Feature | Command(s) |
|---|---|
| Establish band, edit name/genre/era or starting scores | `/band start`, supported band card edits |
| Register musicians and assess skill/specialty | `/band member` |
| Open vacancies, audition, hire, decline candidates, close vacancies, dismiss or record departures | `/band vacancy`, `audition`, `hire`, `reject`, `closevacancy`, `depart` |
| Adjust bandmate bonds, familiarity and morale | `/band bond`, `familiarity`, `morale` |
| Register other bands and record shared history | `/band otherband`, `bandlink` |
| Write/register songs, supply lyrics, practice, recording stage, releases | `/band song`, `lyrics`, `rehearse`, `songstage`, `release`, `ready` |
| Export/import, archive, restore or delete songs | `/band export`, `import`, `archive`, `restore`, `delete` |
| Register venues and in-world date/currency | `/band venue`, `today`, `currency` |
| Request gig or tour proposals | `/band pitch`, `/band tour offer` |
| Negotiate, accept, decline, cancel, reschedule a gig; choose setlist and timing | `/band terms`, `accept`, `decline`, `cancel`, `date`, `setlist`, `schedule` |
| Negotiate/accept/decline tours, create/link existing bookings | `/band tour terms`, `tour accept`, `tour decline`, `tour create`, `tour link` |
| Log interviews, livestreams, reviews, social media and release publicity | `/band publicity` |
| Log a fictional one-off email/text | `/band msg` |
| Correct missing gig phases or reviews | `/band phase`, `review` |

## Not available in this beta

Automatic practice-set recognition, natural-language song creation, audition or publicity detection, conversational texting/group-chat logging, custom trigger lexicons, automatic tour proposal recognition, route/expense simulation, full contracts/royalties, and external clock or memory synchronization.

There is no need to test these as if they already work. The long-term aim is to automate administration while preserving control over player decisions. [Full commands](COMMANDS.md) · [Getting started](GETTING_STARTED.md) · [Known issues](KNOWN_ISSUES.md).
