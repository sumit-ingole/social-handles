# social-handles

Content workflow for three Instagram media brands, with one shared engine.

| Brand | Instagram | Topic |
|---|---|---|
| Current Byte | [@current.byte](https://www.instagram.com/current.byte/) | AI and tech news |
| FlickBriefs | [@flickbriefs](https://www.instagram.com/flickbriefs/) | Bollywood, Hollywood and OTT |
| Progress Notes | [@notes.progress](https://www.instagram.com/notes.progress/) | Personal growth |

## Structure

- `accounts/<name>/brand` - logo, colours, fonts, bio, voice
- `accounts/<name>/content-plan.json` - topic mix and weekly slots
- `accounts/<name>/watchlist.json` - accounts to watch for topics
- `accounts/<name>/posts/YYYY/MM/YYYY-MM-DD-slug` - one folder per post
- `accounts/<name>/reels/YYYY-MM-DD-slug` - one folder per weekly Reel, made by `engine/reel/README.md`
- `accounts/<name>/templates` - the account's slide design
- `workflow-plan.md` - posting days and times, current status and what to build next
- `design-system.md` - what stays fixed and what varies in each account's design
- `engine/templates` - slide layout shared by all accounts
- `engine/src/render.ts` - turns a post's `slides.json` into 1080x1350 JPEGs
- `engine/src/check.ts` - checks a finished post for mechanical mistakes
- `engine/src/results.ts` - compares results by post style and lists posts due for an Insights screenshot
- `engine/src/guide.ts` - writes a post's `upload-guide.md`, the steps to publish it by hand from a phone
- `engine/src/breaking.ts` - finds breaking stories in each account's news feeds and in `general-news.json`, without AI
- `.github/workflows/breaking-news.yml` - also runs it hourly when GitHub's timer works, and opens an issue for each story
- `.claude/skills/run-posts` - the orchestrator: runs a post from topic to review
- `.claude/agents` - researcher, writer, illustrator, designer, verifier and art director
- `engine/src/publish.ts` - publishes one approved post through Instagram's official API, tested with `npm test`
- `.github/workflows/publish.yml` - runs it, as a practice run unless told to publish
- `engine` - analytics (to be built)
- `ready-to-post` - approved posts
- `editorial-rules.md` - read before drafting any post
- `trusted-sources.md` - outlets the researcher starts with
- `CLAUDE.md` - project rules for Claude Code

## Render a post

Needs Node 22.18 or later. On a Mac it uses the installed Google Chrome.

```bash
npm install
```

```bash
npm run render -- accounts/current-byte/posts/YYYY/MM/YYYY-MM-DD-slug
```

The JPEGs go in the post's `slides` folder. Nothing is saved if text doesn't fit or a required field is empty.
Slide types are `cover`, `point`, `stat`, `list`, `chart`, `timeline`, `photo`, `scene`, `cards` and `outro`. A `scene` shows one of our own animated drawings from the post's `art` folder. Put `*asterisks*` around words to highlight them. Add `--motion <slide number>` to save one slide as a silent 6-second clip, `--video` to turn `video.json` into a silent vertical explainer, or `--peek <slide number>` to check a moving slide on one sheet.

Find and save photos we are allowed to use, with proof of the licence, using `npm run photo -- find "<person or place>"`.
Set `look` in `post.json` to one of the looks in the account's `brand.json`.
See `engine/examples` for a sample of each account, and render them with `npm run render:samples`. The `-house` folders are full sample posts in the current style; their videos aren't stored, so render them with `--video`.

Post status: idea > draft > review > approved > scheduled > published

This repo is public. Never commit passwords, API tokens or personal details.
