# Design system

## Post style

Record it as `style` in `post.json`, so results can be compared.

| Style | What it is | Used |
|---|---|---|
| `journey` | Polished wording, each slide answers the next question, charts and icons, few photos | Posts for 2 January 2027 |
| `simple` | Everyday words, one fact per slide, a large photo on most slides | New-style posts for 1 January 2027 |
| `mixed` | The wording of the first, made plainer, with the large photos of the second | Planned for 3 January 2027, replaced before use |
| `house` | Our own: polished, assured wording, the reader's journey, large photos, and our own animated drawings that show the point happening | Every post from the run of 2 January 2027 |

Use `house` unless Sumit asks otherwise. Sumit chose it on 1 January 2027: sophisticated but easy to follow, and our own format instead of one borrowed from other channels. Samples of all three accounts are in `engine/examples/<account>-house`. Fonts, colours and signatures are the same in every style. The writing rules are in `.claude/agents/writer.md`.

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

**One background per post.** The look sets it, and every slide has it, from cover to outro, and so does the video. Never change it between slides: readers take a new colour for a code. Emphasis comes from the key colour, photos and drawings.

| Look | Background | Key colour |
|---|---|---|
| Current Byte `blue` | Cream | Blue |
| Current Byte `night` | Navy | Light blue |
| Current Byte `alert` | Yellow | Blue |
| FlickBriefs `red` | Cream | Red |
| FlickBriefs `gold` | Cream | Red for words and bars, yellow for icon tiles and filled boxes |
| FlickBriefs `dark` | Dark maroon | Yellow |
| Progress Notes `olive` | Paper | Olive, with a dark line and orange dot |
| Progress Notes `paper` | Paper | Olive, with an orange line and olive dot |
| Progress Notes `clay` | Paper | Olive, with an olive line and orange dot |

- Pick the look that suits the topic, but never the same one twice in a row on an account. `npm run check` enforces this.
- Current Byte's yellow `alert` means breaking news. Every breaking post there uses it, even two in a row, and no other post does.
- Covers in a big-type look need a title of 6 words or fewer. Other covers take up to 9.
- Vary the slide types too. See "The reader's journey".

### Photo, chart and timeline slides

Show it when a picture, a comparison or a run of dates explains the point better than words.

| | Current Byte | FlickBriefs | Progress Notes |
|---|---|---|---|
| Photo edge | Breaks into byte cells | Angled cut with a clapper bar | The line runs under the picture |
| Handle on photos | Blue chip | Yellow slanted chip | Paper strip |
| Bars | Rows of byte cells | Slanted ends | Rounded ends |
| Timeline dots | Squares | Slanted blocks | Round, on a thick line |

- Bars share one colour. Mark at most one row's label with `*asterisks*` to make its bar stand out.
- Bars and dots need 3 to 1 contrast with the slide. No red on yellow for FlickBriefs, and no orange bars on paper for Progress Notes.
- Values on bars stay in the text colour. The big number on a `stat` slide takes the key colour. Photo slides always show the credit.
- Add `"size": "tall"` to a `photo` slide whenever the photo is good enough to carry it. The picture then fills about two thirds of the slide.
- On a tall photo, keep the title to 7 words and the body to 14. A two-line title leaves room for one short line of body.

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
| Progress Notes | `new-angle` | The default: a known problem seen in a new way | The reframe, 2 or 3 moves with reasons, "Go deeper" |
| Progress Notes | `book-to-life` | One idea from a famous book | The idea most readers missed, what it changes, how to use it, "Go deeper" |
| Progress Notes | `small-habit` | A habit, money or career step | Why the usual advice fails, the better first step, "Go deeper" |

- `cards` is each account's calling card: tickets, patch notes or a planning card. Use it at most once per post, near the end, as the slide worth saving.
- Once a month, compare results by recipe, using `results` in `post.json` (see "Style trial" in `workflow-plan.md`). Do more of what works after at least 4 posts of a recipe, and replace the weakest.

## The reader's journey

Plan every post as someone who has never heard of us, is half busy, and can leave at any swipe. Each slide must pay back the last swipe and give an honest reason for the next one.

| Slide | What the reader is thinking | What the slide does |
|---|---|---|
| 1, cover | Is this for me? | One true, surprising or useful point, with a picture where it helps. Names the subject |
| 2 | Why should I care? | The strongest fact or the effect on the reader, shown, not explained. Also works as an opening |
| 3 to 4 | How? Since when? Compared with what? | One question per slide, answered with the picture that fits it |
| Next to last but one | What's the catch? | The honest limit, or what is still unknown |
| Next to last | What do I keep? | The slide worth saving: a card, checklist, dates or steps |
| Last | What now? | One specific person to send it to, or one thing to do |

- Before writing, list the questions a reader would ask, in order. Each becomes a slide. Cut any slide that answers a question nobody asks.
- `next` at the foot of a slide names what the following slide answers, in up to 6 words. It must be answered straight away. Never "wait for it", "you won't believe" or "swipe".
- Put the strongest material on slides 1 to 3. Never save the main fact for the end.
- Photos and our own drawings together carry at least half the slides (3 of 7, 4 of 8), with at least one of each. FlickBriefs leans on photos of stars, Progress Notes on drawings, Current Byte on both. Use different photos, not one photo cropped twice.
- If free photos are poor, pick another topic or angle first. If the topic is worth it anyway, give the reason in `fewPhotosReason` in `post.json`. If nothing in the story can be shown happening, or breaking news can't wait, give it in `noSceneReason`. `npm run check` enforces both.
- Choose topics people in many countries know by name.
- One idea per slide, readable in about 3 seconds. If it takes longer, draw it or split it.

### One strip

The signature runs off the right edge of every slide and comes in at the same height on the next, so the carousel reads as one strip. It is automatic on every slide, but not in videos.

| | Current Byte | FlickBriefs | Progress Notes |
|---|---|---|---|
| Strip | Byte cells along the foot | Clapper tape along the foot | The line, meeting at 1130px |
| `next` | Block with a stepped corner | Slanted panel | Round-ended tab |

- Patterns repeat a whole number of times in 1080px, or they break at the edge.
- `next` is a filled tab that runs off the right edge. Keep it to one line where you can.

### Hook and flow

A good fact shown flatly is scrolled past. Sumit asked for covers that stop people and slides that pull them on, on 2 January 2027. Plan these five beats before writing anything.

| Beat | Slide | What it does |
|---|---|---|
| Stop | 1 | A poster: a face, a drawn moment or a question at full size, and a headline of 3 to 8 words. One surprising true fact, understood in 2 seconds at thumbnail size |
| Stake | 2 | A second cover. Raises the stakes or asks the reader to choose, because Instagram may show this slide first |
| Pay | 3 | The strongest fact, large. Never held back for the end |
| Turn | 4 to next to last | Each slide answers the last `next` and opens one new question. Change the kind of slide each time. Include the honest limit |
| Close | Last | Settles the question the cover opened, then one thing to do |

- Use one thread for the whole post: a guess and its answer, a countdown, a mystery solved in steps, or a before and after. Name it in one line before writing.
- Headlines carry the story alone. Read only the headlines in order: if they don't tell it, rewrite them.
- 25 words or fewer on a slide, counting everything but sources. Cut before you shrink.
- Sizes that stop people: `photo` with `"size": "full"`, two people in one frame with `image2`, `scene` with `"size": "full"`, `stat` with `"size": "full"`, and `guess`.
- `guess` asks for a pick from 2 or 3 answers. The next slide must give the answer. One per post at most, with no trick and no false answer that could be taken as news or hurt someone.
- Curiosity comes from a true gap, never from hiding what the post is about. Everything in "Our own format" in `.claude/agents/writer.md` still applies.

### Progress Notes: a new idea for a smart reader

Two earlier attempts failed, and both are off the table. A study explained step by step was hard to follow. A made-up person with a simple tip was too basic. Sumit, 2 January 2027: readers are smart adults who want a nudge onto a better path, with new information, famous books and articles, and links to go deeper.

1. Start from a problem they know, such as overthinking, then say something about it they haven't heard. Test: would a well-read friend say "I didn't know that"? If not, dig further or change the topic.
2. Build on one or two well-known books and the research behind them. Name the author and the finding in one plain line. A number only if it makes the point land.
3. One reframe carries the post: a sentence that changes how the reader sees the problem. Say it on slide 1 or 2.
4. Then 2 or 3 moves, each with its exact words, place or time, and the reason it works. Never "think positive", "write it down" or "sleep on it" alone.
5. The next to last slide is "Go deeper": 3 or 4 books, articles or papers with one line on what each gives you (`cards`). The caption repeats them with authors, and says which are free to read.
6. Last: one challenge for this week.
7. Talk to an equal. No cartoon characters, no lesson voice. Explain a term in half a sentence and move on.
8. Pictures: `splash` slides with striking real places (mountains, forests, the night sky, Earth) chosen so each one carries the idea. Never a stranger's photo for a feeling.
9. Books: one idea in our own words with our own example. Never copy passages, chapter lists or covers. Popular books aren't proof, so say "argues" unless a study backs it.
10. The limits go in the caption in one or two lines. No promise to cure or make rich. On worry or low mood, say to see a doctor or therapist if it is often there or hard to live with.

### FlickBriefs: who, what, when

Sumit liked the content but couldn't tell who said what or what had happened. So every slide answers that before it tries to be clever.

0. **A photo or video on every slide.** Use `splash`: the star fills the slide, the headline sits over the dark foot, and the key words are marked in tape. No slide of plain type, and no drawing where a photo exists. Use a different photo on each slide, 6 or more. If Wikimedia has fewer than 5 good free photos of the people in a story, pick another story.
   Every slide also moves: save a clip of each one with `--motion`, so the post plays like a set of short videos. Real footage only if its licence allows it, which is rare. Trailers and clips stay out, and Sumit can repost the official one.
1. Slide 1 states the news as a full sentence with the full names: "Gracie Abrams and Paul Mescal are engaged".
2. Slide 2 says who they are, in a few words each, with what most people know them for.
3. Then what happened, in order: when, where, what was posted or said. The `tag` carries the date or the name.
4. For words, the `tag` is the speaker's full name, the title is the exact words, and the body says where and about what.
5. Names, not "she", "he", "they" or "his mother", in the first mention on every slide. Explain a film, a show or a word such as "singular" on the same slide.
6. Say what isn't known yet. Say whose report it is when only one outlet has it.
7. Dates work as a run of `splash` slides with the date in the `tag`, each on its own photo.

### The stranger test

Every post of every account passes it before it is shown to Sumit. Someone who has seen only the slides, never the caption or the notes, answers: what is this about, who is it about, what happened or what should I do, and which slide lost me? Any wrong or unsure answer goes back to the writer. Each slide must also make sense alone.

Adapted in our own words from four open-source skills (MIT licence): [instagram-agent-skill](https://github.com/Jakeschincariol/instagram-agent-skill), [marketingskills](https://github.com/coreyhaines31/marketingskills), [instagram-skills](https://github.com/sergebulaev/instagram-skills) and [wondelai/skills](https://github.com/wondelai/skills). Stars on GitHub don't prove results on Instagram, so judge these rules by our own saves, shares and reach.

### Show it, don't tell it

| The content is | Use |
|---|---|
| Amounts on one measure | `chart` |
| "7 in 10 people" | `share`, only when the source gives a count out of 5, 10, 20 or 100 |
| Before and after, two sides, two choices | `compare` |
| How one thing leads to another, or how to do it | `flow` |
| Something that happens, moves, changes or is easier seen than explained | `scene`, our own drawing |
| Dates | `timeline` |
| One number that matters | `stat` |
| A person, film, product or place | `photo`, by the image rules in `editorial-rules.md` |
| A star, a place or a moment that can carry the whole slide | `splash`, the main slide on FlickBriefs and Progress Notes |
| Things to keep | `cards` |
| A question the reader can try first | `guess`, with the answer on the next slide |
| A single point with no data | `point` with an `icon` from `engine/icons` that shows its meaning |

- Full-size drawings have `viewBox="0 0 1080 770"`. They bleed off both sides and the foot, under a headline of up to 7 words, with no `body`. On Progress Notes the drawing carries the line itself, 46 thick, and it leaves the right edge at y 550.
- At most two slides per post may be words only (`list`, or `point` without an icon), and never two in a row. `npm run check` enforces this.
- A picture must carry meaning. No icon that only decorates, and no chart for numbers the source doesn't compare.

### Drawings and explainers

Our drawings demonstrate the point, as a good teacher would at a whiteboard. They are what makes a post ours. The illustrator agent draws them as animated SVG files in the post's `art` folder, so one file gives the still slide, the moving slide and the video.

| | Made with | Use |
|---|---|---|
| Illustration | A `scene` slide | 1 to 3 per post, where seeing it happen explains more than words |
| Moving slide, 6 seconds, 4:5 | `--motion <slide>` | One per post, for the drawing (or chart) that gains most from movement |
| Explainer video, 20 to 30 seconds, 9:16 | `video.json` and `--video` | Stories with a process, a cause or a change over time. Only when Sumit asks: the weekly Reels with a voice replaced it (`engine/reel/README.md`) |

- Show an action with a result: before, what happens, after. A drawing that only decorates is cut.
- The same hand on every post: flat shapes, thick outlines, the account's colours only. Current Byte is blocky, FlickBriefs slanted, Progress Notes round.
- Everything works without sound. In the video, the words come first and the drawing proves them. Scenes change with a wipe in the account's own shape.
- The video keeps the top 200 and bottom 300 pixels clear, where Instagram puts its buttons.
- The still image must work alone, because automatic publishing handles images only for now.
- No film clips, no characters or costumes from films, no recognisable drawing of a real person.

## Standing out

- One bold idea per cover. If the cover would still make sense with another account's logo on it, it isn't ours yet.
- Avoid what others in the niche do: glowing AI brains and circuit boards, blurred or altered celebrity photos with red arrows, sunsets and beige quote cards.
- Headings shrink a little to fit long titles, so shorter titles look bolder.
- It must read as a thumbnail, about 250 pixels wide.
- Keep a design for at least 8 weeks. Recognition comes from repetition, so improve it from results, not boredom.

## Where things live

- `engine/templates` - slide types, margins and positions shared by all accounts
- `accounts/<name>/templates/carousel.css` - the account's signature and looks
- `accounts/<name>/templates/art.svg` - its logo character without a background, outlined where it would fade into cream
- `engine/examples/<name>` - a sample to test changes on

Changing a signature, font or brand colour needs Sumit's approval.
