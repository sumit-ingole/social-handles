# Workflow plan

Agreed with Sumit on 31 December 2026. How to make a post is in `.claude/skills/run-posts/SKILL.md`; this file is when and what is next.

## Weekly rhythm

Every account posts every Monday, Wednesday and Friday, at its own time. That is 3 posts on each posting day and 9 a week.
Times are fixed to New York. India times below are for winter; they are one hour earlier from mid-March to early November.

| Account | New York | India | Monday | Wednesday | Friday |
|---|---|---|---|---|---|
| Current Byte | 8:30 am | 7:00 pm | AI news | AI tool or tutorial | Tech industry news |
| Progress Notes | 10:00 am | 8:30 pm | Psychology lesson | Productivity framework | Career or life lesson |
| FlickBriefs | 11:00 am | 9:30 pm | Celebrity buzz | Movie or OTT update | Trending entertainment |

Posts are made the evening before: Sunday, Tuesday and Thursday at 6:10 pm India time. Sumit reviews them that evening.
Make them in the table's order, so if the Pro limit is reached, the earliest post is already done.
Automatic: the scheduled task "Make social-handles posts" does this. It starts on Sunday 3 January 2027.
Breaking news: up to 2 extra posts a week each for Current Byte and FlickBriefs.
The scheduled task "Check social-handles breaking news" searches the trusted feeds without AI at 8:43 am and 1:43 pm India time, then drafts the good stories. A free GitHub workflow also searches, but its hourly timer isn't reliable.
Sumit publishes from their phone until automatic publishing is built.

## Status

- Friday 1 January 2027, all three accounts: approved, in `ready-to-post`.
- Friday 1 January 2027, FlickBriefs breaking post on the "Spirit" pre-teaser: approved for 5:30 pm India, in `ready-to-post/2027-01-01-flickbriefs-spirit`.
- Friday 1 January 2027, the new simpler, more visual style: three more posts (`robotaxis-around-the-world`, `marshmallow-test`, `big-films-2027`), approved and moved from Monday to tonight, in `ready-to-post/2027-01-01-<account>-new-style` on this branch until Sumit says to merge. Monday 4 January is open again.

## Runs without the Mac

Making, checking and storing posts all happens in cloud sessions, with everything saved on GitHub. Sumit only needs a phone: review the images in the Claude app, approve, publish, and send screenshots of Instagram Insights after 7 days. There is no Instagram browsing: the style is our own, and our own results shape it (see "Post recipes" in `design-system.md`).

## Token use

Measured on the Snap post, 31 December 2026, from the usage percentages Claude Code records. Estimates until a full scheduled run is measured.

| | Share of a 5-hour Pro window | Share of the Pro week |
|---|---|---|
| One post | about 5% | about 0.5% |
| Evening run, 3 posts | about 15% | about 1.5% |
| Breaking-news check with no alerts | under 1% | under 0.1% |
| Full week: 9 posts, up to 4 breaking posts, 14 checks | spread over the week | about 8%, allow 15% |

The first-time reader check (1 January 2027) usually adds one more writer turn and one more look at the slides. Allow about 20% of a 5-hour window for 3 posts until the run on 5 January is measured. Charts, icons and clips are drawn by scripts, so they use no AI. If a run gets close to the limit, skip the clip and the second designer pass first, never the fact check.

## Still to build, in order

1. Measure the first full run on 5 January and correct the table above.
2. Reels: one a week per account. Same rule as posts: our own motion and photos we may use, never film clips. Until then, a star photo slide can move (`--motion`), and Sumit reposts official trailers in the app.
3. Publishing through Instagram's official API. Built for a test on Progress Notes; Meta needs no app review for our own accounts.
   - First a practice run, then one real post that Sumit approves for the test. Then add the other two accounts and scheduled tasks at posting times.
   - Tokens live only in the repo's Actions secrets, entered by Sumit. They last 60 days, so build renewal or a reminder before adding accounts.
   - Images only for now: clips need re-exporting without an edit list before Instagram accepts them.
   - The workflow never writes to the repo. The next Claude session records the link in `publishedUrl`.
4. After 4 weeks: compare posting times and results.
