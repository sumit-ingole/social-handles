# social-handles

Content workflow for three Instagram brands: Current Byte, FlickBriefs and Progress Notes. See README.md for the structure.

## Each session

1. Start with `git pull --ff-only`.
2. Do the work in small steps.
3. End by committing and pushing to `main`, so GitHub always has the latest version.

Run `git status` and read the diff before each commit. Never force push.

## This repo is public

- Never commit passwords, API tokens, phone numbers, email addresses or private account data.
- Keep secrets in `.env`, which Git ignores. List only the variable names in `.env.example`.
- Everything here can be read by anyone, including unpublished drafts.

## Content rules

- Read `editorial-rules.md` before drafting. It covers sourcing, gossip and image rights.
- Follow the account's `brand/brand.json` for colours, fonts and voice, and `content-plan.json` for topics.
- Start each post from `engine/post-template` in a new `posts/YYYY/MM/YYYY-MM-DD-slug` folder.
- Every factual claim needs a link in the post's `sources.md`.
- Use up to 5 hashtags.
- Watchlists are for topic ideas only. Never copy or repost media.
- Never publish to Instagram without Sumit's explicit approval of that post.

## Tech

- The engine will use TypeScript, with HTML and CSS templates exported as 1080px wide JPEGs.
- The Mac is an M1 with 8 GB of memory, so keep tools light.

## Cost

- Use only the Claude Pro subscription for AI work. Do not use pay-as-you-go APIs, and do not add an `ANTHROPIC_API_KEY`.
- Do not add a paid service or API without asking Sumit first.
- Pro usage is limited, so do research, drafting and rendering in batches. Use plain scripts, not AI, for rendering, file moves and scheduling.
