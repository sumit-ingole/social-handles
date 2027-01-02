import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";

const folder = "accounts/notes-progress/posts/2027/01/2027-01-01-example";
const CAPTION = "A caption.\n\nWith two parts. #One";

function run({ post = {}, fake = {}, args = ["--publish"], env = {}, clip = "" }: { post?: object; fake?: object; args?: string[]; env?: object; clip?: string } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "publish-"));
  mkdirSync(join(cwd, folder, "slides"), { recursive: true });
  mkdirSync(join(cwd, "accounts/notes-progress/brand"), { recursive: true });
  const save = (name: string, data: unknown) => writeFileSync(join(cwd, name), typeof data === "string" ? data : JSON.stringify(data));
  save("accounts/notes-progress/brand/brand.json", { handle: "@notes.progress" });
  save(`${folder}/post.json`, {
    account: "notes-progress", status: "approved", scheduledFor: new Date(Date.now() - 60_000).toISOString(),
    publishedUrl: "", checks: { factsSourced: true, approvedBySumit: true }, ...post,
  });
  save(`${folder}/caption.txt`, CAPTION + "\n");
  save(`${folder}/slides.json`, [{ type: "cover", title: "Start *now*" }, { type: "chart", title: "Visits", bars: ["Week | 33%"] }]);
  for (const name of ["01.jpg", "02.jpg"]) save(`${folder}/slides/${name}`, "x");
  if (clip) {
    mkdirSync(join(cwd, folder, "motion"));
    save(`${folder}/motion/${clip}`, "x");
  }
  const log = join(cwd, "calls");
  writeFileSync(log, "");
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ["--import", pathToFileURL(resolve("engine/test/fake-instagram.ts")).href, resolve("engine/src/publish.ts"), folder, ...args],
    { cwd, encoding: "utf8", env: { ...process.env, INSTAGRAM_TOKEN: "secret-token", GITHUB_REPOSITORY: "o/r", GITHUB_SHA: "abc", GITHUB_REF: "refs/heads/main", FAKE: JSON.stringify({ log, ...fake }), ...env } },
  );
  const calls = readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const output = stdout + stderr;
  assert.ok(!output.includes("secret-token"), "the token must never be printed");
  return { status, output, calls, published: calls.some((call) => call.path === "1/media_publish") };
}

test("publishes a due, approved post with its slides in order", () => {
  const { status, output, calls, published } = run();
  assert.equal(status, 0, output);
  assert.ok(published);
  assert.match(output, /Published: https:\/\/instagram.com\/p\/new/);
  const made = calls.filter((call) => call.path === "1/media").map((call) => call.body);
  assert.deepEqual(made[0], { image_url: `https://raw.githubusercontent.com/o/r/abc/${folder}/slides/01.jpg`, is_carousel_item: true, alt_text: "Start now." });
  assert.equal(made[1].alt_text, "Visits. Week: 33%.");
  assert.deepEqual(made[2], { media_type: "CAROUSEL", children: "c1,c2", caption: CAPTION });
});

test("a practice run checks everything and posts nothing", () => {
  const { status, output, published } = run({ args: [], env: { GITHUB_REF: "refs/heads/other" }, post: { scheduledFor: "2030-01-01T10:00:00Z" } });
  assert.equal(status, 0, output);
  assert.ok(!published);
  assert.match(output, /Nothing was posted/);
});

test("a clip takes the place of its slide", () => {
  const { status, output, calls, published } = run({ clip: "02.mp4" });
  assert.equal(status, 0, output);
  assert.ok(published);
  const made = calls.filter((call) => call.path === "1/media").map((call) => call.body);
  assert.deepEqual(made[1], { media_type: "VIDEO", video_url: `https://raw.githubusercontent.com/o/r/abc/${folder}/motion/02.mp4`, is_carousel_item: true });
  assert.equal(made[2].children, "c1,c2");
});

test("the still slide goes out if Instagram refuses the clip", () => {
  const { status, output, calls, published } = run({ clip: "02.mp4", fake: { refuseClip: true } });
  assert.equal(status, 0, output);
  assert.ok(published);
  assert.match(output, /goes out as a still/);
  const made = calls.filter((call) => call.path === "1/media").map((call) => call.body);
  assert.match(made[2].image_url, /slides\/02\.jpg$/);
  assert.equal(made[3].children, "c1,c2");
});

test("adds the AI label only when the post needs it", () => {
  assert.equal(run({ post: { needsAiLabel: true } }).calls.find((call) => call.body?.children).body.is_ai_generated, true);
});

const refusals: [string, Parameters<typeof run>[0]][] = [
  ["not approved by Sumit", { post: { checks: { factsSourced: true, approvedBySumit: false } } }],
  ["no approval recorded", { post: { checks: {} } }],
  ["another check unfinished", { post: { checks: { factsSourced: false, approvedBySumit: true } } }],
  ["still in review", { post: { status: "review" } }],
  ["recorded as published", { post: { publishedUrl: "https://instagram.com/p/x" } }],
  ["not due yet", { post: { scheduledFor: new Date(Date.now() + 600_000).toISOString() } }],
  ["too late", { post: { scheduledFor: new Date(Date.now() - 7 * 3600_000).toISOString() } }],
  ["no posting time", { post: { scheduledFor: "" } }],
  ["not on main", { env: { GITHUB_REF: "refs/heads/other" } }],
  ["already on Instagram", { fake: { posted: "A caption. With two parts.  #One" } }],
  ["the account's posts can't be listed", { fake: { badList: true } }],
  ["token for another account", { fake: { username: "flickbriefs" } }],
  ["no token", { env: { INSTAGRAM_TOKEN: "" } }],
  ["an image is refused", { fake: { refuse: true } }],
  ["the post fails to prepare", { fake: { status: "ERROR" } }],
];
for (const [name, options] of refusals) {
  test(`does not publish: ${name}`, () => {
    const { status, output, published } = run(options);
    assert.equal(status, 1);
    assert.ok(!published);
    assert.match(output, /Stopped: /);
  });
}

test("a lost answer is reported and never retried", () => {
  const { status, output, calls } = run({ fake: { lost: true } });
  assert.equal(status, 1);
  assert.equal(calls.filter((call) => call.path === "1/media_publish").length, 1);
  assert.match(output, /Look at the account before trying again/);
});
