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

### Photo, chart and timeline slides

Use one only when a picture, a comparison or a run of dates explains the point better than words.

| | Current Byte | FlickBriefs | Progress Notes |
|---|---|---|---|
| Photo edge | Breaks into byte cells | Angled cut with a clapper bar | The line runs under the picture |
| Handle on photos | Blue chip | Yellow slanted chip | Paper strip |
| Bars | Rows of byte cells | Slanted ends | Rounded ends |
| Timeline dots | Squares | Slanted blocks | Round, on a thick line |

- Bars share one colour. Mark at most one row's label with `*asterisks*` to make its bar stand out.
- Bars and dots need 3 to 1 contrast with the slide. No red on yellow for FlickBriefs, and no orange bars on paper for Progress Notes.
- Values stay in the text colour. Photo slides always show the credit.

## Post recipes

Our own formats. Pick the one that suits the story, record it as `recipe` in `post.json`, and don't use the same one twice in a row on an account. These are starting points: a story may need something else.

| Account | Recipe | Best for | Slides that carry it |
|---|---|---|---|
| FlickBriefs | `tickets` | Release dates, line-ups, awards nights | Star photo cover, one title per slide, then all of them as cinema tickets (`cards`) to save |
| FlickBriefs | `star-file` | One person in the news | Photo cover, a career `timeline`, one number that matters |
| FlickBriefs | `box-office` | Results and records | Big-type cover, `chart` of films on one measure |
| Current Byte | `patch-notes` | New rules, launches, app changes | The change as tagged patch notes (`cards`), a `timeline`, what to do |
| Current Byte | `follow-the-money` | Deals, fines, funding | One big `stat`, a `chart` to give it scale, who pays and who gains |
| Current Byte | `explain-it` | One idea people keep hearing about | Question cover, three `point` slides, a worked example |
| Progress Notes | `show-the-data` | A study worth knowing | A `chart` early, the honest limit, then a filled-in planning card (`cards`) |
| Progress Notes | `one-small-change` | A habit or method | The problem, the change, the planning card |
| Progress Notes | `book-in-a-line` | A lesson from a book | The idea in our own words, where it fits, where it doesn't |

- `cards` is each account's calling card: tickets, patch notes or a planning card. Use it at most once per post, near the end, as the slide worth saving.
- One slide per post may move, as a silent 6-second clip.
- Once a month, compare saves, shares, reach and follows by recipe, using `results` in `post.json`. Do more of what works after at least 4 posts of a recipe, and replace the weakest.

## Standing out

- One bold idea per cover. If the cover would still make sense with another account's logo on it, it isn't ours yet.
- Avoid what others in the niche do: glowing AI brains and circuit boards, blurred or altered celebrity photos with red arrows, sunsets and beige quote cards.
- Headings shrink a little to fit long titles, so shorter titles look bolder.
- It must read as a thumbnail, about 250 pixels wide.
- Keep a design for at least 8 weeks. Recognition comes from repetition, so improve it from results, not boredom.

## Where things live

- `engine/templates` - slide types, margins and positions shared by all accounts
- `accounts/<name>/templates/carousel.css` - the account's signature and looks
- `accounts/<name>/templates/art.svg` - its logo character without a background
- `engine/examples/<name>` - a sample to test changes on

Changing a signature, font or brand colour needs Sumit's approval.
