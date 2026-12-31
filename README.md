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
- `engine` - research, draft, render, publish, analytics (to be built)
- `ready-to-post` - approved posts
- `editorial-rules.md` - read before drafting any post
- `CLAUDE.md` - project rules for Claude Code

Post status: idea > draft > review > approved > scheduled > published

This repo is public. Never commit passwords, API tokens or personal details.
