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
- `accounts/<name>/templates` - slide designs (Current Byte only so far)
- `engine/src/render.ts` - turns a post's `slides.json` into 1080x1350 JPEGs
- `engine/src/check.ts` - checks a finished post for mechanical mistakes
- `.claude/skills/run-posts` - the orchestrator: runs a post from topic to review
- `.claude/agents` - researcher, writer, designer and verifier
- `engine` - breaking news, publish, analytics (to be built)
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
Slide types are `cover`, `point`, `stat`, `list` and `outro`. Put `*asterisks*` around words to highlight them.
See `engine/examples/current-byte` for a sample, and render it with `npm run render:sample`.

Post status: idea > draft > review > approved > scheduled > published

This repo is public. Never commit passwords, API tokens or personal details.
