// Writes upload-guide.md for a finished post: every step to publish it by hand from a phone. No AI.
// Usage: npm run guide -- accounts/<account>/posts/YYYY/MM/<post>
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir || !existsSync(join(dir, "post.json"))) {
  console.error("Usage: npm run guide -- <post folder>");
  process.exit(1);
}
const read = (path: string) => readFileSync(path, "utf8");
const post = JSON.parse(read(join(dir, "post.json")));
const slides = JSON.parse(read(join(dir, "slides.json")));
const caption = read(join(dir, "caption.txt")).trim();
const { handle } = JSON.parse(read(join(import.meta.dirname, "../../accounts", post.account, "brand/brand.json")));
const clips = existsSync(join(dir, "motion")) ? readdirSync(join(dir, "motion")).filter((file) => file.endsWith(".mp4")).sort() : [];
const file = (i: number) => clips.find((clip) => Number.parseInt(clip) === i + 1) ?? `${String(i + 1).padStart(2, "0")}.jpg`;
const images = slides.length - clips.length;
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const explainer = existsSync(join(dir, "video/explainer.mp4"));
const voiced = existsSync(join(dir, "video/voice.json")); // explainer.mp4 then has our AI voice and beat

const plain = (text: string) => text.replaceAll("*", "").replace(/\s+/g, " ").trim();
const time = (timeZone: string) => new Date(post.scheduledFor).toLocaleString("en-US", { timeZone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
const sentence = (text: string) => /[.!?]$/.test(text) ? text : `${text}.`;
// The words on the slide, so people using a screen reader get the same content.
const alt = (slide: any) => [slide.image && "Photo slide", slide.tag, slide.show && `Illustration: ${slide.show}`, slide.kicker, slide.value, slide.count, slide.title, slide.body, slide.measure,
  ...(slide.items ?? slide.bars ?? slide.steps ?? slide.sides ?? slide.cards ?? []).map((row: string) => row.replace(" | ", ": "))]
  .filter(Boolean).map((text) => sentence(plain(text))).join(" ");

const guide = `# Upload guide: ${handle}

**Post at:** ${time("Asia/Kolkata")} India (${time("America/New_York")} New York)

## Steps, on your phone

Button names can differ a little between phones.

1. Save the ${[images && count(images, "image"), clips.length && count(clips.length, "clip")].filter(Boolean).join(" and ")} to your phone, then open Instagram and check you are on ${handle}.
2. Tap **Create (+)**, **Post**, then **Select multiple**. Tap them in this order:
${slides.map((slide: any, i: number) => `   ${i + 1}. ${file(i)}: "${plain(slide.title)}"`).join("\n")}
3. Keep the full portrait shape (4:5), so no text is cut off. Tap **Next**.
4. Add no filter, text or stickers. If the order is wrong, hold an image and drag it. Tap **Next**.
5. Music: **none**. Instagram says its song library is for [personal, non-commercial use](https://help.instagram.com/402084904469945), so skipping it is safest for the account. Never add a song to the files yourself.
6. Choose **Single caption** if asked, and paste the caption below exactly as it is.
7. Leave people tags, collaborators and location empty. AI label: **${post.needsAiLabel ? "on" : "off"}**.
8. Alt text, if you see it under accessibility or advanced settings: paste the lines below. It is optional.
9. Check the account name and the first image once more, then tap **Share**.
${clips.length ? `
The clips are silent and 6 seconds long, and each takes the place of the image with the same number. If one won't upload, use that image instead. Instagram doesn't allow music on a carousel with a video.
` : ""}${explainer ? `
## The explainer video

explainer.mp4 tells the same story as a short vertical video${voiced ? ", with a voice and our own soft beat" : ", without sound"}. Post it as a Reel at least 4 hours after the carousel.

1. Tap **Create (+)**, **Reel**, and choose explainer.mp4. Tap **Next**.
2. Sound: ${voiced ? "add nothing, the voice and beat are already in it. Turn the **AI label on**, because Instagram requires it for an AI voice" : "leave it silent, record your own voice over it, or use a track from Meta's Sound Collection. Never use the song library"}.
3. Cover: pick a frame from the first scene, once its drawing is complete.
4. Caption: the first two paragraphs of the caption below, then its hashtag line.${/Photos?:/.test(caption) ? " Keep the photo credit line if the video shows a photo." : ""}
5. Check the account name, then tap **Share**.
` : ""}
## Caption to copy

\`\`\`
${caption}
\`\`\`

Hashtags: these are the best of about 30 compared for this post, but Claude can't see Instagram's live trends. To check one, search for it in the app. Swap it only for one that fits just as well, and keep to 5 at most.

## After posting

1. Share the post to your Story.
2. Reply to early comments.
3. Send Claude the post's link.
4. After 7 days, send a screenshot of its Insights.

## Alt text (optional)

${slides.map((slide: any, i: number) => `${i + 1}. ${alt(slide)}`).join("\n")}
`;
writeFileSync(join(dir, "upload-guide.md"), guide);
console.log(`Saved ${join(dir, "upload-guide.md")}`);
