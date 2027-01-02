# Workflow plan

Agreed with Sumit on 31 December 2026. How to make a post is in `.claude/skills/run-posts/SKILL.md`; this file is when and what is next.

## Daily rhythm

From Sunday 3 January 2027 every account posts once a day, at its own time: 3 posts a day, 21 a week.
Times are fixed to New York. India times below are for winter; they are one hour earlier from mid-March to early November.

| | Current Byte | Progress Notes | FlickBriefs |
|---|---|---|---|
| New York | 8:30 am | 10:00 am | 11:00 am |
| India | 7:00 pm | 8:30 pm | 9:30 pm |
| Monday | AI news | Psychology lesson | Celebrity buzz |
| Tuesday | Software engineering or future trends | Money habit | Bollywood or Hollywood update |
| Wednesday | AI tool or tutorial | Productivity framework | Movie or OTT update |
| Thursday | AI news | Book or life lesson | Celebrity buzz |
| Friday | Tech industry news | Career or life lesson | Trending entertainment |
| Saturday | AI tool or tutorial | Productivity or habit | Bollywood or Hollywood update |
| Sunday | AI news | Psychology lesson | Review or box office |

Reels with a voice, from Tuesday 5 January 2027: one a week per account, on the story of that day's carousel. Current Byte on Tuesday, Progress Notes on Thursday, FlickBriefs on Saturday, all at 3:00 pm India. How: `engine/reel/README.md`.
Posts are made the evening before, every day at 6:10 pm India time. Sumit reviews them that evening.
Make them in the table's order, left to right, so if the Pro limit is reached, the earliest post is already done.
Automatic: the scheduled task "Make social-handles posts" does this, starting on Saturday 2 January 2027.
Breaking news for Current Byte and FlickBriefs comes on top of the daily posts, with no weekly limit: check on schedule, and for a story worth it, make the post, open a pull request, get Sumit's approval, then send a reminder with everything needed to publish.
The scheduled task "Check social-handles breaking news" searches the account feeds and general news without AI, and the open web, twice a day, at 8:43 am and 8:43 pm India time, then drafts the good stories. The same check looks once at each story that is still developing, and prepares an update post only when a confirmed new fact changes the picture. A free GitHub workflow also searches the account feeds, but not general news, and its hourly timer isn't reliable.
Sumit publishes from their phone until automatic publishing is built.

## Style trial

Two weeks, from Sunday 3 to Saturday 16 January 2027: 42 planned posts in the `house` style, which Sumit chose on 1 January in place of the planned `mixed` one. Before it, each account has one `simple` post (1 January) and Current Byte one `journey` post (2 January). What each style is: "Post style" in `design-system.md`.

1. Each post's `style` is recorded in its `post.json` when it is made.
2. 7 days after posting, Sumit sends a screenshot of the post's Insights. Claude fills in `results`: views, reach, likes, comments, saves, shares, follows, and `measuredOn`, the date of the screenshot. Record only what the screenshot shows, and leave the rest `null`.
3. `npm run results` (no AI) lists which posts are due and compares the styles, account by account.
4. The last results arrive on Saturday 23 January. Then Sumit decides what to change, and whether to stay daily.

Look first at saves and shares per 100 people reached, then follows, then reach. Likes matter least.

- It can show: a large, steady gap, such as one account doing two or three times better with one kind of post; which slide designs, topics and recipes get saved; and whether daily posting holds up.
- It can't show: that the style caused the result. `simple` has one post per account and `journey` only one in all, on different days and topics, and a small account's reach jumps about by chance. Treat them as a first impression.
- For a fair test later, alternate two styles day by day on similar topics for at least 2 weeks.

## Status

- Friday 1 January 2027, Current Byte breaking post on the iPhone update: [published](https://www.instagram.com/p/Dhp4pDgHoAI/) at about 6:44 pm India.
- Friday 1 January 2027, the new simpler, more visual style: [`marshmallow-test`](https://www.instagram.com/p/DhqGms7iqbm/) at about 8:46 pm India and [`big-films-2027`](https://www.instagram.com/p/DhqL2Z0gAcU/) at about 9:32 pm, both published, in `ready-to-post/2027-01-01-<account>-new-style`.
- Friday 1 January 2027, Current Byte: `robotaxis-around-the-world`, [published](https://www.instagram.com/p/DhqSLJCnp0l/) at about 10:27 pm India, remade in the `house` style at Sumit's request, in `ready-to-post/2027-01-01-current-byte-robotaxi`.
- Sunday 3 January 2027, Current Byte: the first Reel, on robotaxis, 26 seconds with a voice. Sumit said yes to posting it on 2 January. In `ready-to-post/2027-01-03-current-byte-reel`, for 3:00 pm India.
- Saturday 2 January 2027, Current Byte: `snap-teen-safety-settlement`, [published](https://www.instagram.com/p/DhslqQInum5/) at about 7:55 pm India.
- Saturday 2 January 2027, Progress Notes and FlickBriefs: Sumit rejected the fresh start and Netflix January posts as not catchy enough, and both are deleted. Replaced in the `house` style by `two-weeks-offline-phone` and `king-vs-avengers`, both approved, in `ready-to-post/2027-01-02-<account>`. `two-weeks-offline-phone` was [published](https://www.instagram.com/p/DhssKImiqHn/) at about 8:54 pm India, and `king-vs-avengers` was [published](https://www.instagram.com/p/Dhs2MbyFpAD/) at about 10:20 pm India.
- Saturday 2 January 2027, Current Byte breaking post on the US bomb dropped on an Iranian island: `moab-strike-iran`, [published](https://www.instagram.com/p/Dhrpvo0HsVQ/) at about 11:13 am India.
- Saturday 2 January 2027, Current Byte update on the weapons in the Iran strikes: `us-weapons-iran-strikes`, [published](https://www.instagram.com/p/DhrzxohnsGZ/) at about 12:40 pm India.
- Sunday 3 January 2027, first daily run: `ai-agents-planned-a-wedding`, `stop-overthinking` and `abrams-mescal-engaged`, all approved by Sumit on 3 January, for 7:00, 8:30 and 9:30 pm India, in `ready-to-post/2027-01-03-<account>`. The last two replaced `spotlight-effect-t-shirt` and `youtubers-beat-hollywood`, which Sumit found too flat to hold attention. A third, `wrong-guess-friendships`, was dropped because it was hard to follow. Progress Notes now brings a new idea and a reading list, and both use full photos on every slide. The voiced `abrams-mescal-engaged` Reel, suggested for Monday 4 January at 3:00 pm India, is that week's FlickBriefs Reel, so none is made for Saturday 9 January.
- Monday 4 January onwards, all three accounts: made by the daily run the evening before, in the `house` style with our own drawings.

## Runs without the Mac

Making, checking and storing posts all happens in cloud sessions, with everything saved on GitHub. Sumit only needs a phone: review the images in the Claude app, approve, publish, and send screenshots of Instagram Insights after 7 days. There is no Instagram browsing: the style is our own, and our own results shape it (see "Post recipes" in `design-system.md`).

## Token use

| | Share of a 5-hour Pro window | Share of the Pro week |
|---|---|---|
| One post | about 5% | about 0.5% |
| Evening run, 3 posts | about 15%, allow 20% | about 1.5% |
| Breaking-news check with no alerts | under 1% | under 0.1% |
| Full week: 21 posts, 4 breaking posts, 14 checks | spread over the week | about 14%, allow 25% |

These are estimates from the Snap post on 31 December 2026. A three-post run on 1 January 2027 used about 20 million tokens, about 15 million of them cached, while the weekly meter stayed at 2%, so the meter may not count this work. Drawings add to this, by an amount we haven't measured. Correct the table after the runs on 2 and 3 January. Breaking posts have no limit, so each one beyond 4 adds about 0.5%.

Keep every run lean:

- One short topic search per slot, and one topic. Look up photos before the full research, so a topic without free photos is dropped early.
- Give agents paths. Don't read files an agent will read for you, and don't view slides the designer has already passed, except once before showing them.
- One round of designer points, as in `run-posts`. One moving slide per post, and one Reel a week per account, made the cheap way in `engine/reel/README.md`. Rendering them needs no AI; drawing them does.
- Report the run's token use in the final message if the session shows it.
- If a limit gets close, drop the Reel first, then extra drawings beyond one per post, then the second designer pass, then the last account's post. Never the fact check. Tell Sumit the same day.

## Still to build, in order

1. Measure the first daily runs on 2 and 3 January and correct the table above.
2. Weekly Reels with a voice: compare them with carousels after two weeks, on Sunday 17 January, then do more or stop. Measure what one costs on Tuesday 5 January. Sumit reposts official trailers in the app.
3. Publishing through Instagram's official API. Built for all three accounts, and waiting for Sumit to add a token for each; Meta needs no app review for our own accounts.
   - First a practice run, then one real post that Sumit approves for the test. Then add scheduled tasks at posting times, because GitHub's own timer can run hours late.
   - Tokens live only in the repo's Actions secrets, entered by Sumit. They last 60 days, so build renewal or a reminder before daily use.
   - A clip in `motion` takes the place of its slide. If Instagram refuses it, the still slide goes out instead. Clips made before this was added, on 2 January 2027, have an edit list, so they may be refused.
   - The workflow never writes to the repo. The next Claude session records the link in `publishedUrl`.
4. After 4 weeks: compare posting times and results.
