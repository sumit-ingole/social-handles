// Checks a finished post for mechanical mistakes, without AI.
// Usage: npm run check -- accounts/<account>/posts/YYYY/MM/<post>
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { drawingProblems } from "./drawing.ts";
import { photoLicences, shareAlike } from "./licences.ts";
import { styles } from "./styles.ts";

const arg = process.argv[2];
if (!arg) {
  console.error("Usage: npm run check -- <post folder>");
  process.exit(1);
}
const dir = resolve(arg);
const problems: string[] = [];
const read = (name: string) => {
  if (existsSync(join(dir, name))) return readFileSync(join(dir, name), "utf8");
  problems.push(`${name} is missing`);
  return "";
};

const post = JSON.parse(read("post.json") || "{}");
for (const key of ["account", "slug", "pillar", "scheduledFor"]) {
  if (!post[key]) problems.push(`post.json: "${key}" is empty`);
}
if (post.scheduledFor && !/T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(post.scheduledFor)) {
  problems.push("post.json: scheduledFor needs a time and UTC offset");
}

// The look must exist, and differ from the account's previous post so the grid stays varied. Breaking posts are exempt: they keep their own look.
const accountDir = resolve(import.meta.dirname, "../../accounts", post.account || "missing");
if (existsSync(accountDir)) {
  const { looks } = JSON.parse(readFileSync(join(accountDir, "brand/brand.json"), "utf8"));
  if (!Object.hasOwn(looks, post.look)) problems.push(`post.json: look must be one of ${Object.keys(looks).join(", ")}`);
  const folders = readdirSync(join(accountDir, "posts"), { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith("post.json"))
    .map((path) => join(accountDir, "posts", path))
    .sort();
  const previous = folders[folders.indexOf(join(dir, "post.json")) - 1];
  if (previous && !post.breaking && JSON.parse(readFileSync(previous, "utf8")).look === post.look) {
    problems.push(`post.json: the previous post also used the "${post.look}" look, choose another`);
  }
}

const caption = read("caption.txt").trim();
if (!caption) problems.push("caption.txt is empty");
if (caption.length > 2200) problems.push(`caption.txt is ${caption.length} characters, the limit is 2200`);
const hashtags = caption.match(/(?<![\w&/])#[\p{L}\p{N}_]+/gu) ?? [];
if (hashtags.length !== 5) problems.push(`caption.txt has ${hashtags.length} hashtags, use 5`);
const lines = caption.split("\n");
if (!/^#[\p{L}\p{N}_]+( #[\p{L}\p{N}_]+)*$/u.test(lines.at(-1)!) || lines.at(-1)!.split(" ").length !== hashtags.length) {
  problems.push("caption.txt: put all the hashtags on the last line, and nothing else there");
}
if (lines[0].length > 125) problems.push(`caption.txt: the first line is ${lines[0].length} characters, the limit is 125`);
const emojis = caption.match(/\p{RGI_Emoji}/gv) ?? [];
if (emojis.length < 3 || emojis.length > 10) problems.push(`caption.txt has ${emojis.length} emojis, use 3 to 10`);

// Every row in the Sources table needs a link.
const sources = read("sources.md").split(/^# /m).find((part) => part.startsWith("Sources")) ?? "";
const rows = sources.split("\n").filter((line) => line.startsWith("|")).slice(2);
if (!rows.length) problems.push("sources.md has no sources");
for (const row of rows) {
  if (!/https?:\/\/\S+/.test(row)) problems.push(`sources.md: no link in "${row.slice(0, 60)}"`);
}

// The 5 hashtags are picked from about 30 compared in the Hashtags table. Posts already published, or planned before the rule began on 3 January 2027, keep the ones they have.
if (!post.publishedUrl && !(post.scheduledFor < "2027-01-03")) {
  const table = read("sources.md").split(/^# /m).find((part) => part.startsWith("Hashtags")) ?? "";
  const compared = new Set(table.split("\n").map((line) => line.match(/^\|\s*(#[\p{L}\p{N}_]+)/u)?.[1].toLowerCase()).filter(Boolean));
  if (compared.size < 25) problems.push(`sources.md: the Hashtags table compares ${compared.size} tags, use about 30`);
  for (const tag of hashtags) if (!compared.has(tag.toLowerCase())) problems.push(`caption.txt: ${tag} is not in the Hashtags table in sources.md`);
}

const slides = JSON.parse(read("slides.json") || "[]");

// Every photo needs saved proof of its licence, the exact file that was checked, and a credit on its slide.
const media = existsSync(join(dir, "media")) ? readdirSync(join(dir, "media")) : [];
for (const file of media.filter((file) => !file.endsWith(".licence.json"))) {
  if (!media.includes(`${file}.licence.json`)) {
    problems.push(`media/${file} has no licence record`);
    continue;
  }
  const proof = JSON.parse(read(`media/${file}.licence.json`));
  if (!photoLicences.test(proof.licence) && !shareAlike.test(proof.licence)) problems.push(`media/${file}: licence "${proof.licence}" is not allowed`);
  if (createHash("sha256").update(readFileSync(join(dir, "media", file))).digest("hex") !== proof.sha256) {
    problems.push(`media/${file} changed after its licence was checked`);
  }
  if (!read("sources.md").includes(proof.page)) problems.push(`sources.md: no row for media/${file} (${proof.page})`);
}
for (const [i, slide] of slides.entries()) {
  if (!slide.image) continue;
  const shown = [slide.image, slide.image2, slide.image3].filter(Boolean);
  for (const image of shown) if (!existsSync(join(dir, image))) problems.push(`Slide ${i + 1}: ${image} is missing`);
  if (!slide.credit) {
    problems.push(`Slide ${i + 1}: the photo has no credit`);
    continue;
  }
  for (const image of shown) {
    if (!media.includes(`${image.slice("media/".length)}.licence.json`)) continue;
    const { taken, licence } = JSON.parse(read(`${image}.licence.json`));
    const day = Date.parse(taken?.match(/\d{4}-\d{2}-\d{2}/)?.[0]);
    const fresh = Math.abs(Date.parse(post.scheduledFor) - day) < 3 * 24 * 60 * 60 * 1000;
    if (post.breaking && !fresh && !slide.credit.startsWith("File photo:")) {
      problems.push(`Slide ${i + 1}: this photo is older than the news, so its credit must start with "File photo:"`);
    }
    if (shareAlike.test(licence) && !slide.credit.includes(`Slide: ${licence}`)) {
      problems.push(`Slide ${i + 1}: a share-alike photo needs "Slide: ${licence}" in the credit`);
    }
  }
}

// Credits name the source only. An old year beside them makes current news look old.
if (!post.creditDateReason) {
  const dated = (text = "") => /\b(19|20)\d\d\b/.test(text);
  const fix = 'take the year out, or give the reason in "creditDateReason" in post.json';
  for (const [i, slide] of slides.entries()) {
    for (const name of ["source", "credit"]) if (dated(slide[name])) problems.push(`Slide ${i + 1}: "${name}" has a year, ${fix}`);
  }
  for (const line of lines) if (/^(sources?|(file )?photos?):/i.test(line) && dated(line)) problems.push(`caption.txt: "${line.slice(0, 40)}" has a year, ${fix}`);
}

// The reader's journey, from design-system.md: show more than we tell, and lead from each slide to the next.
if (slides.length && (slides.length < 5 || slides.length > 8)) problems.push(`slides.json has ${slides.length} slides, use 5 to 8`);
if (slides.length && slides.at(-1).type !== "outro") problems.push("The last slide must be an outro");
const wordsOnly = (slide: any) => slide?.type === "list" || (slide?.type === "point" && !slide.icon);
const wordy = slides.flatMap((slide: any, i: number) => wordsOnly(slide) ? [i + 1] : []);
if (wordy.length > 2) problems.push(`Slides ${wordy.join(", ")} are words only, the limit is 2. Draw one, or give a point an icon`);
for (const n of wordy) if (wordy.includes(n + 1)) problems.push(`Slides ${n} and ${n + 1} are both words only, show one as a picture`);
const words = (text = "") => text.split(/\s+/).filter(Boolean).length;
const seenNext = new Set<string>();
for (const [i, slide] of slides.entries()) {
  if (slide.type === "point" && words(slide.body) > 25) problems.push(`Slide ${i + 1}: the body has ${words(slide.body)} words, the limit is 25`);
  if (slide.next) {
    if (words(slide.next) > 6) problems.push(`Slide ${i + 1}: "next" has more than 6 words`);
    if (seenNext.has(slide.next)) problems.push(`Slide ${i + 1}: "next" repeats an earlier one`);
    seenNext.add(slide.next);
  } else if (slide.type !== "cover" && i < slides.length - 2) {
    problems.push(`Slide ${i + 1}: add "next", what the following slide answers`);
  }
}

// The mixed style carries a photo on at least half the slides. A missing photo never blocks a post, but it needs a reason.
if (!styles.includes(post.style)) problems.push(`post.json: style must be one of ${styles.join(", ")}`);
const photos = slides.filter((slide: any) => slide.type === "photo" || slide.type === "splash").length;
const wanted = Math.floor(slides.length / 2);
if (post.style === "mixed" && photos < wanted && !post.fewPhotosReason) {
  problems.push(`${photos} of ${slides.length} slides have a photo, the mixed style needs ${wanted}. Add photos, or give the reason in "fewPhotosReason" in post.json`);
}

// The house style shows the point: photos and our own drawings carry at least half the slides, with one or more of each.
const scenes = slides.filter((slide: any) => slide.type === "scene");
if (post.style === "house") {
  if (photos + scenes.length < wanted) problems.push(`${photos + scenes.length} of ${slides.length} slides have a photo or drawing, the house style needs ${wanted}`);
  if (!photos && !post.fewPhotosReason) problems.push('No slide has a photo. Add one, or give the reason in "fewPhotosReason" in post.json');
  if (!scenes.length && !post.noSceneReason) problems.push('No slide has a drawing. Add a scene, or give the reason in "noSceneReason" in post.json');
}
const video = existsSync(join(dir, "video.json")) ? JSON.parse(read("video.json")) : [];
for (const slide of [...slides, ...video]) {
  if (slide.type !== "scene" && !(slide.type === "outro" && slide.drawing)) continue;
  problems.push(...drawingProblems(dir, slide.drawing, slide.size === "full" || slide.type === "outro"));
  if (!slide.show) problems.push(`${slide.drawing}: add "show", what the drawing demonstrates`);
}
if (video.length) {
  const seconds = video.reduce((sum: number, scene: any) => sum + scene.seconds, 0);
  if (!(seconds >= 15 && seconds <= 35)) problems.push(`video.json lasts ${seconds} seconds, use 15 to 35`);
  if (video.at(-1).type !== "outro") problems.push("video.json: the last scene must be an outro");
  const file = join(dir, "video/explainer.mp4");
  if (!existsSync(file)) problems.push("video.json is written but the video isn't rendered: run npm run render -- <post folder> --video");
  else if (["video.json", ...(existsSync(join(dir, "art")) ? readdirSync(join(dir, "art")) : []).map((name) => join("art", name))].some((name) => statSync(join(dir, name)).mtimeMs > statSync(file).mtimeMs)) {
    problems.push("video.json or a drawing changed after the video was rendered, render it again");
  }
}

const slidesDir = join(dir, "slides");
const images = existsSync(slidesDir) ? readdirSync(slidesDir).filter((file) => file.endsWith(".jpg")) : [];
if (images.length !== slides.length) problems.push(`${slides.length} slides written but ${images.length} rendered`);
if (images.some((file) => statSync(join(slidesDir, file)).mtimeMs < Math.max(...["slides.json", ...scenes.map((slide: any) => slide.drawing)].filter((name) => existsSync(join(dir, String(name)))).map((name) => statSync(join(dir, name)).mtimeMs)))) {
  problems.push("slides.json or a drawing changed after rendering, render again");
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`OK: ${slides.length} slides, ${caption.length} character caption, ${hashtags.length} hashtags, ${emojis.length} emojis, ${rows.length} sources`);
}
