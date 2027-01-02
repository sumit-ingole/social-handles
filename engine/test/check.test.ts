import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

// Only the messages under test matter here: the rest of the post is left empty.
function slideProblems(slides: object[]) {
  const dir = mkdtempSync(join(tmpdir(), "check-"));
  try {
    writeFileSync(join(dir, "slides.json"), JSON.stringify(slides));
    return spawnSync(process.execPath, [resolve("engine/src/check.ts"), dir], { encoding: "utf8" }).stderr;
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test("a mixed post has a photo on half its slides, or says why not", () => {
  const style = (post: object, photos: number) => {
    const dir = mkdtempSync(join(tmpdir(), "check-"));
    try {
      writeFileSync(join(dir, "post.json"), JSON.stringify(post));
      writeFileSync(join(dir, "slides.json"), JSON.stringify([...Array(photos).fill({ type: "photo" }), ...Array(7 - photos).fill({ type: "chart" })]));
      return spawnSync(process.execPath, [resolve("engine/src/check.ts"), dir], { encoding: "utf8" }).stderr;
    } finally {
      rmSync(dir, { recursive: true });
    }
  };
  assert.match(style({ style: "mixed" }, 2), /2 of 7 slides have a photo, the mixed style needs 3/);
  assert.doesNotMatch(style({ style: "mixed" }, 3), /mixed style needs/);
  assert.doesNotMatch(style({ style: "mixed", fewPhotosReason: "No free photo of the device" }, 0), /mixed style needs/);
  assert.doesNotMatch(style({ style: "simple" }, 0), /mixed style needs/);
  assert.match(style({}, 3), /style must be one of/);
});

test("a house post has photos or drawings on half its slides, and some of each", () => {
  const run = (types: string[], post = {}, video: object[] = []) => {
    const dir = mkdtempSync(join(tmpdir(), "check-"));
    try {
      writeFileSync(join(dir, "post.json"), JSON.stringify({ style: "house", ...post }));
      writeFileSync(join(dir, "slides.json"), JSON.stringify(types.map((type) => ({ type }))));
      if (video.length) writeFileSync(join(dir, "video.json"), JSON.stringify(video));
      return spawnSync(process.execPath, [resolve("engine/src/check.ts"), dir], { encoding: "utf8" }).stderr;
    } finally {
      rmSync(dir, { recursive: true });
    }
  };
  assert.doesNotMatch(run(["photo", "scene", "scene", "chart", "cards", "outro"]), /house style needs|No slide has/);
  assert.match(run(["photo", "scene", "chart", "chart", "cards", "outro"]), /2 of 6 slides .* needs 3/);
  assert.match(run(["scene", "scene", "scene", "chart", "cards", "outro"]), /No slide has a photo/);
  assert.match(run(["photo", "photo", "photo", "chart", "cards", "outro"]), /No slide has a drawing/);
  assert.doesNotMatch(run(["photo", "photo", "photo", "chart", "cards", "outro"], { noSceneReason: "Breaking news" }), /No slide has a drawing/);
  const video = run(["photo", "outro"], {}, [{ type: "scene", seconds: 5 }]);
  for (const message of [/lasts 5 seconds/, /last scene must be an outro/, /isn't rendered/, /add "show"/]) assert.match(video, message);
});

function photoProblems(credit: string, { licence = "CC BY 4.0", taken = "2024-09-10", breaking = false, source = "", caption = "", creditDateReason = "" } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "check-"));
  try {
    mkdirSync(join(dir, "media"));
    writeFileSync(join(dir, "post.json"), JSON.stringify({ breaking, creditDateReason, scheduledFor: "2027-01-04T11:00:00-05:00" }));
    writeFileSync(join(dir, "slides.json"), JSON.stringify([{ type: "photo", image: "media/a.jpg", credit, source }]));
    if (caption) writeFileSync(join(dir, "caption.txt"), caption);
    writeFileSync(join(dir, "media/a.jpg"), "");
    writeFileSync(join(dir, "media/a.jpg.licence.json"), JSON.stringify({ licence, taken, page: "p" }));
    const { stderr } = spawnSync(process.execPath, [resolve("engine/src/check.ts"), dir], { encoding: "utf8" });
    assert.match(stderr, /last slide must be an outro/); // it ran to the end
    return stderr.split("\n").filter((line) => /credit|has a year|licence "/.test(line)).join("\n");
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test("credits have no year, unless the post gives a reason", () => {
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Toronto"), "");
  assert.match(photoProblems("Photo: A / CC BY 4.0. Toronto, 2024"), /"credit" has a year/);
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Toronto, 2024", { creditDateReason: "Could pass for this year's festival" }), "");
  assert.match(photoProblems("Photo: A / CC BY 4.0", { source: "TechCrunch, June 2024" }), /"source" has a year/);
  assert.match(photoProblems("Photo: A / CC BY 4.0", { caption: "In 2018, a study.\nSources: Watts et al. (2018)" }), /^caption.txt: "Sources: Watts et al. \(2018\)" has a year[^\n]*$/);
});

test("breaking news marks an older photo as a file photo, but not one of the event", () => {
  assert.match(photoProblems("Photo: A / CC BY 4.0", { breaking: true }), /File photo:/);
  assert.match(photoProblems("Photo: A / CC BY 4.0", { breaking: true, taken: "2024" }), /File photo:/);
  assert.equal(photoProblems("File photo: A / CC BY 4.0", { breaking: true }), "");
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Mumbai", { breaking: true, taken: "2027-01-03 20:10" }), "");
});

test("5 hashtags, all from the table of about 30 compared", () => {
  const run = (tags: string, rows: number, post = {}) => {
    const dir = mkdtempSync(join(tmpdir(), "check-"));
    try {
      writeFileSync(join(dir, "post.json"), JSON.stringify(post));
      writeFileSync(join(dir, "caption.txt"), `Words.\n${tags}`);
      writeFileSync(join(dir, "sources.md"), `# Hashtags\n\n| Tag | Kind |\n|---|---|\n${Array.from({ length: rows }, (_, i) => `| #Tag${i} | topic |`).join("\n")}\n`);
      const { stderr } = spawnSync(process.execPath, [resolve("engine/src/check.ts"), dir], { encoding: "utf8" });
      assert.match(stderr, /sources.md has no sources/); // it ran
      return stderr.split("\n").filter((line) => /hashtag/i.test(line)).join("\n");
    } finally {
      rmSync(dir, { recursive: true });
    }
  };
  assert.equal(run("#tag1 #Tag2 #Tag3 #Tag4 #Tag5", 30), "");
  assert.match(run("#Tag1 #Tag2 #Tag3", 30), /has 3 hashtags, use 5/);
  assert.match(run("#Tag1 #Tag2 #Tag3 #Tag4 #Other", 30), /#Other is not in the Hashtags table/);
  assert.match(run("#Tag1 #Tag2 #Tag3 #Tag4 #Tag5", 9), /compares 9 tags/);
  assert.equal(run("#Tag1 #Tag2 #Tag3 #Tag4 #Other", 0, { publishedUrl: "https://example.com" }), "");
});

test("a share-alike photo puts its licence on the slide, and other licences stay blocked", () => {
  assert.match(photoProblems("Photo: A / CC BY-SA 4.0", { licence: "CC BY-SA 4.0" }), /Slide: CC BY-SA 4.0/);
  assert.equal(photoProblems("Photo: A / CC BY-SA 4.0. Slide: CC BY-SA 4.0", { licence: "CC BY-SA 4.0" }), "");
  assert.match(photoProblems("Photo: A", { licence: "CC BY-NC-SA 4.0" }), /not allowed/);
});

test("a post shows more than it tells, and each slide leads to the next", () => {
  const point = { type: "point", body: "Short." };
  const good = slideProblems([{ type: "cover" }, { ...point, icon: "bell", next: "A" }, { ...point, next: "B" }, { type: "cards" }, { type: "outro" }]);
  assert.doesNotMatch(good, /^Slide|outro|slides\.json has/m);
  const bad = slideProblems([{ type: "cover" }, { ...point, next: "A" }, { type: "list", next: "A" }, { ...point, body: "word ".repeat(26) }, { type: "cards" }, { type: "cards" }]);
  for (const message of [/Slides 2, 3, 4 are words only/, /Slides 2 and 3 are both/, /Slide 3: "next" repeats/, /Slide 4: add "next"/, /26 words, the limit is 25/, /must be an outro/]) assert.match(bad, message);
});
