# social-handles

Content workflow for three Instagram brands: Current Byte, FlickBriefs and Progress Notes. See README.md for the structure.

## Each session

1. Start a new feature branch from the latest `main`. If the session already has its own branch, use that.
2. Keep all changes on the branch, in a few meaningful commits. Push it so work isn't lost.
3. At the end, test the work, summarise it and ask Sumit to merge.
4. Merge to `main` only after Sumit says yes in that session. Never push to `main` any other way.
5. After checking the merge, delete the feature branch locally and on GitHub.

For scheduled posts, ask once for both "approve these posts" and "merge to `main`". Leave rejected posts out of the merge.
Run `git status` and read the diff before each commit. Never force push.

## Making posts

Read `workflow-plan.md` for the schedule, current status and next steps. Keep its status up to date.

Use the `run-posts` skill. It is the orchestrator and hands work to the agents in `.claude/agents`.
Each file in a post has one owner, enforced by `.claude/hooks/file-owner.mjs`.

## This repo is public

- Never commit passwords, API tokens, phone numbers, email addresses or private account data.
- Keep secrets in `.env`, which Git ignores. List only the variable names in `.env.example`.
- Everything here can be read by anyone, including unpublished drafts.

## Content rules

- Read `editorial-rules.md` before drafting. It covers sourcing, gossip and image rights.
- Follow `design-system.md` for design. Plan each post as a first-time reader, by "The reader's journey". Only the art director agent changes templates.
- Follow the account's `brand/brand.json` for colours, fonts and voice, and `content-plan.json` for topics.
- Start each post from `engine/post-template` in a new `posts/YYYY/MM/YYYY-MM-DD-slug` folder.
- Every factual claim needs a link in the post's `sources.md`.
- The audience is global. Follow the global rules in `editorial-rules.md`, and ask Sumit about any restriction you are unsure of.
- Write full captions with 5 hashtags, the best of about 30 compared, and 3 to 10 emojis. The rules are in `.claude/agents/writer.md`.
- Watchlists are for topic ideas only. Never copy or repost media.
- Never publish to Instagram without Sumit's explicit approval of that post.

## Tech

- The engine will use TypeScript, with HTML and CSS templates exported as 1080px wide JPEGs.
- The Mac is an M1 with 8 GB of memory, so keep tools light.

## Cost

- Use only the Claude Pro subscription for AI work. Do not use pay-as-you-go APIs, and do not add an `ANTHROPIC_API_KEY`.
- Do not add a paid service or API without asking Sumit first.
- Pro usage is limited, so do research, drafting and rendering in batches. Use plain scripts, not AI, for rendering, file moves and scheduling.
