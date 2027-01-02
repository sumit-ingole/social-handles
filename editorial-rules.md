# Editorial rules

This is a practical checklist, not legal advice.

## Celebrity news and gossip

1. Post what is on record: public statements, interviews, the person's own public posts, court filings, or a named reputable outlet. Say who reported it.
2. Never state a rumour as fact. A question mark or "allegedly" does not make a false claim safe.
3. Skip: health, pregnancy, sexuality, children, private addresses, leaked chats or images, and unproven crime or affair claims.
4. Correct mistakes quickly and visibly.

## Images and video

Use the picture that serves the post. Not every post needs one.

These rules cover all three accounts. Look for a photo when the story is about a person, film, company, place or thing people know by sight, because a familiar sight stops people scrolling. Skip it when a number or comparison is the story, or when the only photos are poor. Try in this order, then use our own illustration:

- FlickBriefs: the film or series' stars, its director, a real place in the story.
- Current Byte: the person in the news, the product or device, the company's building.
- Progress Notes: the researcher or author named in the post. Never a stranger's photo to stand for a feeling or a condition. Charts, icons and cards usually serve this account better.

| What | Rule |
|---|---|
| Our own type, charts, illustration and motion | Always fine. Never draw a recognisable real person, or a film's characters, costumes or logo |
| Photos under CC BY, CC0 or public domain | Fine, saved with `npm run photo` so the proof is kept. Credit on the slide and in the caption |
| CC BY-SA photos | Only if no photo above suits. We share that one slide under the same licence and say so in its credit. Tell Sumit when asking for approval |
| NC and ND photos | Never. We are a business, and we crop |
| Official press photos | Only if their terms clearly allow a page like ours. Save the terms' link and ask Sumit |
| Posters, film stills, trailers, clips | Never downloaded and re-uploaded, however short, unless the owner has agreed in writing. There is no safe number of seconds. A free-licence photo that mainly shows a poster or screen counts as one |
| Official posters and trailers on Instagram | Sumit reposts them from the studio's own account with Instagram's repost or Story share, next to our post. In our post, name where to watch |
| Movement | Our own: a slow move across a photo we may use, or an animated slide |
| Another page's posts, paparazzi or agency photos | Never. "Credit to owner" is not permission |

- A licence covers the photographer's rights only, not those of the person pictured. Use a photo only for news about that person, and never so it looks like they endorse us.
- Credits name the source only, on slides and in captions: the photographer and licence for a photo, the outlet or authors for a fact. No years or old dates, because they make current news look old. Dates that are part of the story stay.
- Say where a photo was taken if it could pass for the film or event in the post. Add the date only if it would still mislead without one, or the licence or owner asks for it, and give the reason in `creditDateReason` in `post.json`.
- The photo's date stays in its `.licence.json`, and source dates stay in `sources.md`.
- Breaking news about a person: use their newest suitable photo. Unless it shows the event itself, its credit starts with "File photo:".
- Disputes and controversies: choose a neutral photo of that person alone. No crying, angry or police-looking pictures, nobody else in the frame, and no words that tie the photo to the event. If none fits, use a big-type cover. The gossip rules above still decide whether we post at all.
- Bollywood Hungama photos: the caption's photo line also gives the link to the photo's page on bollywoodhungama.com, saved as `source` in its `.licence.json`.
- Never alter a real person's face, body or clothes. Cropping is fine. No children.
- Don't make realistic AI images of real people. Label any realistic AI media.
- Instagram stops recommending accounts that mostly post other people's content, so photos must sit inside our own design.

### Why posters and stills are out

Checked on 1 January 2027, from summaries of the rulings, not the full judgments. News reporting is a possible defence, not permission.

- United States: a blog that used a TV show's promotional photo to report on the show [lost on fair use](https://www.copyright.gov/fair-use/fair-index.html) (Golden v. Michael Grecco Productions, 2021). So did a news site with photos from a Spider-Man film set (Ferdman v. CBS Interactive, 2018).
- India: the law allows fair dealing for [reporting current events](https://future.indiankanoon.org/doc/257434), and courts have gone both ways on news clips. We found no ruling on posters.
- Yash Raj Films says [any use of its work needs a licence](https://www.yashrajfilms.com/contactyrf/licensingqueries).
- Photo agencies [sue over Instagram posts](https://www.thefashionlaw.com/from-bella-and-gigi-hadid-and-goop-to-virgil-abloh-and-marc-jacobs-a-running-list-of-paparazzi-copyright-lawuits/), even by the stars pictured.
- Instagram itself [recommends reposting](https://help.instagram.com/1800814370401535/) for other people's content, because the owner keeps the credit.
- Bollywood Hungama's own event photos on Wikimedia Commons are free to use with credit and a link to the photo's page on its site, but [not posters or screenshots](https://commons.wikimedia.org/wiki/Template:BollywoodHungama) from its site.

### Keeping the account safe

Sumit's priority is that no account gets blocked. Other pages posting clips doesn't make it safe: we can't see who has permission or who has been reported.

- After a copyright report Instagram can remove a post without asking first, and [may disable an account](https://help.instagram.com/1445818549016877) that infringes repeatedly. It can also [stop an account posting for a while](https://transparency.meta.com/reports/intellectual-property/protecting-intellectual-property-rights/).
- Safe ways to show official content, best first: [repost](https://help.instagram.com/1743992069496286/) the studio's or star's own post, share it to our Story, or get the owner's permission [in writing](https://help.instagram.com/354736791367645) before uploading it. Keep permission messages out of this public repo.
- Repost only from the official account, never from a fan or news page. Keep reposts fewer than our own posts.
- If a post is ever reported or removed, stop using that kind of material and tell Sumit the same day.

## Keeping evidence

This repo is public, so storing something here is publishing it.

- Keep each photo and its `.licence.json` in the post's `media` folder. Licences on websites can change, and this shows what it said on the day.
- For articles, papers and press pages, keep the link, date and exact claim in `sources.md`. Never commit full copies, screenshots of other people's posts, or rejected photos.

## Global audience

- Choose stories that matter in more than one country. Explain local names and terms.
- Write polished English that a reader anywhere follows on the first read. Give US dollars, plus local currency where useful. Give dates with a country or time zone where it matters.
- Say where an AI tool, film or streaming release is available. Never imply worldwide availability without a source.
- Name the country for release dates and age ratings.
- Keep money and career advice general. No country-specific tax, legal or investment advice.
- Take extra care with court cases, elections, claims about real people and AI-made media, because rules differ by country.
- If any restriction is in doubt, pause the post and ask Sumit.

## Breaking news

- Needs one official source, or two reputable outlets that reported it independently.
- Drop it if it isn't approved within 24 hours of the alert.
- Post it as soon as Sumit approves, whatever the time. Recheck the facts just before. If a planned post on the same account falls within 4 hours after it, suggest moving that one.
- Check a developing story at each breaking check, twice a day, while it is widely covered and still matters. Post an update only for a confirmed new fact that changes the picture, never to repeat or to keep up a rhythm. Lead with what is new, and give the time it was last checked.
- If a live post turns out wrong, correct it before posting anything new on that story.

## Every post

- Each factual claim has a link in sources.md.
- Exactly 5 hashtags on the last line of the caption, the most Instagram [allows](https://help.instagram.com/351460621611097), checked 1 January 2027. They are the best of about 30 compared for that post in its `sources.md`, by fit first and then by how many posts use them worldwide.
- 3 to 10 emojis in the caption, as signposts. Never to joke about harm, or to hint at something we can't source.
- No music on carousels. Instagram's song library is for [personal, non-commercial use](https://help.instagram.com/402084904469945), and our accounts are media brands. On our own videos: silence, Sumit's own voice, the computer-made voice and beat in `engine/reel` with the AI label on, or Meta's Sound Collection.
- Sumit approves before publishing.
