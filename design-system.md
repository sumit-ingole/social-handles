# Design system

Each account has a fixed signature, so people recognise it before reading the handle, and three looks, so the grid doesn't repeat itself.

## Fixed: never changes from post to post

| | Current Byte | FlickBriefs | Progress Notes |
|---|---|---|---|
| Signature | Byte cells that fill up, one per slide | Clapper stripes along the top that light up, one per slide | One thick line: tangled on the cover, steady in the middle, climbing to a dot at the end |
| Character | Robot reading the news | Clapperboard | The line and its dot |
| Heading font | Space Grotesk, bold | Archivo, condensed capitals | Fraunces, soft and heavy |
| Body font | Inter | Inter | Inter |
| Highlighted words | Change colour | Change colour | Get a thick underline |
| Lead colour | Electric blue | Red | Olive and orange |

The handle is always at the top left. Colours come only from the account's `brand.json`.

## Dynamic: changes from post to post

`look` in `post.json` picks one of the account's three looks. What each is for is in `brand.json`.

| Account | Default look | Second look | Big-type look |
|---|---|---|---|
| Current Byte | `blue` | `night` | `alert` |
| FlickBriefs | `red` | `gold` | `dark` |
| Progress Notes | `olive` | `paper`, `clay` | None |

- Pick the look that suits the topic, but never the same one twice in a row on an account. `npm run check` enforces this.
- Covers in a big-type look need a title of 6 words or fewer. Other covers take up to 9.
- Vary the slide types too: point, stat and list. Avoid three of the same type in a row.

## Standing out

- One bold idea per cover. If the cover would still make sense with another account's logo on it, it isn't ours yet.
- Avoid what others in the niche do: glowing AI brains and circuit boards, blurred celebrity photos with red arrows, sunsets and beige quote cards.
- Headings shrink a little to fit long titles, so shorter titles look bolder.
- It must read as a thumbnail, about 250 pixels wide.
- Keep a design for at least 8 weeks. Recognition comes from repetition, so improve it from results, not boredom.

## Where things live

- `engine/templates` - slide types, margins and positions shared by all accounts
- `accounts/<name>/templates/carousel.css` - the account's signature and looks
- `accounts/<name>/templates/art.svg` - its logo character without a background
- `engine/examples/<name>` - a sample to test changes on

Changing a signature, font or brand colour needs Sumit's approval.
