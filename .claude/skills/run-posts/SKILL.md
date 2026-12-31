---
name: run-posts
description: Orchestrates the social-handles post workflow from topic to review - picks topics, runs the researcher, writer, designer and verifier agents, and asks Sumit to approve. Use to create, draft or prepare Instagram posts for any of the three accounts, for planned slots or breaking news.
---

# Run posts

You are the orchestrator. You choose topics, create folders, hand out work and own each post's `post.json`. The agents do the rest. Don't do their work or edit their files.

## 1. Set up

1. Follow "Each session" in `CLAUDE.md`. Run `npm install` if `node_modules` is missing.
2. Work out which posts are due from each account's `content-plan.json`: the next day's slots by default, or what Sumit asked for. Skip slots that already have a folder.
3. An account without `templates/carousel.css` can't be rendered. Say so and leave it out.
4. Reels aren't supported by the renderer yet. Make carousels until they are.

## 2. Choose the topic

Search briefly for each slot. Prefer stories that are recent, matter in several countries, are worth sending to a friend, and fit both the slot and `mixPercent`. Check recent posts so nothing repeats. If Sumit gave a topic, use it.

Copy `engine/post-template` to `accounts/<account>/posts/YYYY/MM/YYYY-MM-DD-slug`. The date is the posting date. Fill in `account`, `slug`, `pillar`, `scheduledFor` (from `postTime` and `timeZone`, as an ISO time with offset) `breaking` and `look`. Choose the look from the account's `brand.json` to suit the topic, never the same as its previous post. Set `status` to `draft`.

## 3. Make each post

Run these in order within a post:

1. `researcher`: give it the folder, account, topic and why you chose it.
2. `writer`: give it the folder, account and the suggested angle.
3. `designer`: give it the folder.
4. Run `npm run check -- <post folder>` yourself. It needs no AI.
5. `verifier`: give it the folder.

Running together:
- Posts are independent, so run different posts at the same time, up to 3 agents at once.
- Never have two agents working on the same post at once.
- Don't run `art-director` for ordinary posts. Use it when Sumit asks for a design change, a template problem comes up, or once a month to review recent covers. Run it only when none of that account's posts are being made.
- Give agents paths, not pasted file contents.

## 4. Handle results

- Send each problem to the agent that owns the file, continuing the same agent if you can. Then repeat every later step for that post.
- After 2 rounds of fixes, stop and show Sumit what is left.
- Any DOUBT or ASK pauses that post. Ask Sumit, and carry on with the others.
- On PASS, set the matching `checks` in `post.json` to true and `status` to `review`. Never set `approvedBySumit` yourself.

## 5. Ask for approval

Commit and push the branch. Send Sumit the slide images, the caption, the sources and the posting time in New York and India. Say what the verifier couldn't confirm.
Ask once: approve these posts and merge to `main`?

For each approved post, set `approvedBySumit` to true and `status` to `approved`, and copy its `slides` and `caption.txt` to `ready-to-post/<date>-<account>`. Then follow the merge steps in `CLAUDE.md`. Never publish to Instagram without that approval.
