// Publishes one approved post to Instagram through its official API, without AI.
// Runs in GitHub Actions, where the token is kept: .github/workflows/publish.yml
//   npm run publish -- <post folder>             practice run: Instagram fetches and checks everything, nothing is posted
//   npm run publish -- <post folder> --publish   posts it
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const API = "https://graph.instagram.com/v27.0";
const LATE_HOURS = 6; // older posts may be out of date, so Sumit decides

const folder = (process.argv[2] ?? "").replace(/\/$/, "");
const publish = process.argv.includes("--publish");
const { INSTAGRAM_TOKEN: token, GITHUB_REPOSITORY: repo, GITHUB_SHA: commit, GITHUB_REF: ref } = process.env;

function stop(message: string): never {
  console.error(`Stopped: ${message}`);
  process.exit(1);
}
const wait = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

const account = folder.match(/^accounts\/([a-z-]+)\/posts\/\d{4}\/\d{2}\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/)?.[1];
if (!account || !existsSync(join(folder, "post.json"))) stop("give a post folder, such as accounts/<account>/posts/YYYY/MM/<post>");
if (!repo || !commit) stop("this only runs in GitHub Actions");
if (!token) stop(`the token for ${account} is missing from the repo's Actions secrets`);
if (publish && ref !== "refs/heads/main") stop("posts are only published from main");

const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const post = json(join(folder, "post.json"));
const waiting = Object.entries(post.checks ?? {}).filter(([, done]) => done !== true).map(([name]) => name);
if (post.account !== account) stop(`post.json is for ${post.account}`);
if (post.status !== "approved" || post.checks?.approvedBySumit !== true || waiting.length) {
  stop(`the post isn't approved (status ${post.status}, unfinished checks: ${waiting.join(", ") || "none"})`);
}
if (post.publishedUrl) stop(`already published: ${post.publishedUrl}`);

const hoursLate = (Date.now() - Date.parse(post.scheduledFor)) / 3600_000;
const due = hoursLate >= 0 && hoursLate <= LATE_HOURS;
if (!due) {
  const message = `the post is due at ${post.scheduledFor}, and may be published up to ${LATE_HOURS} hours after that`;
  if (publish) stop(message);
  console.log(`Note: ${message}.`);
}

const caption = readFileSync(join(folder, "caption.txt"), "utf8").trim();
const slides = json(join(folder, "slides.json"));
const images = readdirSync(join(folder, "slides")).filter((file) => file.endsWith(".jpg")).sort();
if (images.length !== slides.length || images.length < 2 || images.length > 20) stop(`${images.length} images for ${slides.length} slides`);

// A silent clip in motion/ takes the place of the slide with the same number, as in the upload guide.
const clips = existsSync(join(folder, "motion")) ? readdirSync(join(folder, "motion")) : [];
const clipFor = (image: string) => clips.find((clip) => clip === image.replace(/\.jpg$/, ".mp4"));

// What a slide says, for people who use a screen reader.
const altText = (slide: Record<string, unknown>) =>
  ["kicker", "value", "title", "measure", "body", "items", "bars", "steps", "cards", "source", "credit"]
    .flatMap((key) => slide[key] ?? [])
    .map((text) => String(text).replace(/\*/g, "").replace(/\s*\|\s*/g, ": ").replace(/\s+/g, " ").trim())
    .map((text) => (/[.!?]$/.test(text) ? text : `${text}.`))
    .join(" ")
    .slice(0, 1000);

async function instagram(path: string, body?: object) {
  const response = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${token}`, ...(body && { "content-type": "application/json" }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.error) {
    throw new Error(`Instagram answered ${response.status}: ${result.error?.error_user_msg ?? result.error?.message ?? "no reason given"}`);
  }
  return result;
}

// Instagram asks for at most one check a minute, for up to 5 minutes.
async function ready(container: string) {
  for (let check = 0; check < 6; check++) {
    await wait(check ? 60 : 5);
    const { status_code: status } = await instagram(`${container}?fields=status_code`);
    if (status === "FINISHED") return;
    if (status !== "IN_PROGRESS") throw new Error(`Instagram could not prepare the post: ${status}`);
  }
  throw new Error("Instagram took too long to prepare the post");
}

// The account itself is the record of what has been posted, so a failed or repeated run can't post twice.
const plain = (text = "") => text.normalize("NFC").replace(/\s+/g, " ").trim();
async function alreadyPosted(id: string) {
  const { data } = await instagram(`${id}/media?fields=caption,permalink&limit=50`);
  if (!Array.isArray(data)) throw new Error("Instagram did not list the account's posts");
  return data.find((item) => plain(item.caption) === plain(caption))?.permalink as string | undefined;
}

try {
  const me = await instagram("me?fields=user_id,username");
  const { user_id: id, username } = me.data?.[0] ?? me;
  const { handle } = json(`accounts/${account}/brand/brand.json`);
  if (!id || `@${username}` !== handle) stop(`the token belongs to @${username}, not ${handle}`);
  console.log(`Token works for ${handle}.`);

  const existing = await alreadyPosted(id);
  if (existing && publish) stop(`this post is already on Instagram: ${existing}`);
  if (existing) console.log(`Note: this post is already on Instagram: ${existing}`);

  const files = `https://raw.githubusercontent.com/${repo}/${commit}/${folder}`;
  const still = (i: number) =>
    instagram(`${id}/media`, { image_url: `${files}/slides/${images[i]}`, is_carousel_item: true, alt_text: altText(slides[i]) });
  const children: string[] = [];
  for (const [i, image] of images.entries()) {
    const clip = clipFor(image);
    if (!clip) {
      children.push((await still(i)).id);
      continue;
    }
    // Instagram is strict about clips, so the still slide goes out if it refuses one.
    try {
      const { id: child } = await instagram(`${id}/media`, { media_type: "VIDEO", video_url: `${files}/motion/${clip}`, is_carousel_item: true });
      await ready(child);
      children.push(child);
    } catch (error) {
      console.log(`Note: slide ${i + 1} goes out as a still, because the clip failed. ${(error as Error).message}`);
      children.push((await still(i)).id);
    }
  }
  for (const child of children) await ready(child);
  const carousel = await instagram(`${id}/media`, {
    media_type: "CAROUSEL",
    children: children.join(","),
    caption,
    ...(post.needsAiLabel && { is_ai_generated: true }),
  });
  await ready(carousel.id);
  console.log(`Instagram accepted all ${images.length} slides and the caption.`);

  if (!publish) {
    console.log("Practice run finished. Nothing was posted.");
  } else {
    // Never retried here: if the answer is lost, the post may still have gone out.
    const { id: mediaId } = await instagram(`${id}/media_publish`, { creation_id: carousel.id });
    const { permalink } = await instagram(`${mediaId}?fields=permalink`).catch(() => ({ permalink: `media ${mediaId}` }));
    console.log(`Published: ${permalink}`);
  }
} catch (error) {
  stop(`${(error as Error).message}${publish ? ". Look at the account before trying again" : ""}`);
}
