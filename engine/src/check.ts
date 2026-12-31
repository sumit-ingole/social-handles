// Checks a finished post for mechanical mistakes, without AI.
// Usage: npm run check -- accounts/<account>/posts/YYYY/MM/<post>
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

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

// The look must exist, and differ from the account's previous post so the grid stays varied.
const accountDir = resolve(import.meta.dirname, "../../accounts", post.account || "missing");
if (existsSync(accountDir)) {
  const { looks } = JSON.parse(readFileSync(join(accountDir, "brand/brand.json"), "utf8"));
  if (!Object.hasOwn(looks, post.look)) problems.push(`post.json: look must be one of ${Object.keys(looks).join(", ")}`);
  const folders = readdirSync(join(accountDir, "posts"), { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith("post.json"))
    .map((path) => join(accountDir, "posts", path))
    .sort();
  const previous = folders[folders.indexOf(join(dir, "post.json")) - 1];
  if (previous && JSON.parse(readFileSync(previous, "utf8")).look === post.look) {
    problems.push(`post.json: the previous post also used the "${post.look}" look, choose another`);
  }
}

const caption = read("caption.txt").trim();
if (!caption) problems.push("caption.txt is empty");
if (caption.length > 2200) problems.push(`caption.txt is ${caption.length} characters, the limit is 2200`);
const hashtags = caption.match(/(?<![\w&/])#[\p{L}\p{N}_]+/gu) ?? [];
if (hashtags.length > 5) problems.push(`caption.txt has ${hashtags.length} hashtags, the limit is 5`);

// Every row in the Sources table needs a link.
const sources = read("sources.md").split(/^# /m).find((part) => part.startsWith("Sources")) ?? "";
const rows = sources.split("\n").filter((line) => line.startsWith("|")).slice(2);
if (!rows.length) problems.push("sources.md has no sources");
for (const row of rows) {
  if (!/https?:\/\/\S+/.test(row)) problems.push(`sources.md: no link in "${row.slice(0, 60)}"`);
}

const slides = JSON.parse(read("slides.json") || "[]");
const slidesDir = join(dir, "slides");
const images = existsSync(slidesDir) ? readdirSync(slidesDir).filter((file) => file.endsWith(".jpg")) : [];
if (images.length !== slides.length) problems.push(`${slides.length} slides written but ${images.length} rendered`);
if (images.some((file) => statSync(join(slidesDir, file)).mtimeMs < statSync(join(dir, "slides.json")).mtimeMs)) {
  problems.push("slides.json changed after rendering, render again");
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`OK: ${slides.length} slides, ${caption.length} character caption, ${hashtags.length} hashtags, ${rows.length} sources`);
}
