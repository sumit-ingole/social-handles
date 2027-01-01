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

function photoProblems(credit: string, { licence = "CC BY 4.0", taken = "2024-09-10", title = "", breaking = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "check-"));
  try {
    mkdirSync(join(dir, "media"));
    writeFileSync(join(dir, "post.json"), JSON.stringify({ breaking, scheduledFor: "2027-01-04T11:00:00-05:00" }));
    writeFileSync(join(dir, "slides.json"), JSON.stringify([{ type: "photo", image: "media/a.jpg", credit }]));
    writeFileSync(join(dir, "media/a.jpg"), "");
    writeFileSync(join(dir, "media/a.jpg.licence.json"), JSON.stringify({ licence, taken, title, page: "p" }));
    const { stderr } = spawnSync(process.execPath, [resolve("engine/src/check.ts"), dir], { encoding: "utf8" });
    assert.match(stderr, /caption.txt is missing/); // it ran to the end
    return stderr.split("\n").filter((line) => /credit|licence "/.test(line)).join("\n");
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test("a photo's credit must give its year", () => {
  assert.match(photoProblems("Photo: A / CC BY 4.0"), /photo's year, 2024/);
  assert.match(photoProblems("Photo: A / CC BY 4.0. Toronto, 2025"), /2024 or earlier/);
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Toronto, 2024"), "");
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Toronto, 2019"), "");
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Toronto, 2025", { title: "File:Someone TIFF 2025.jpg" }), "");
});

test("breaking news marks an older photo as a file photo, but not one of the event", () => {
  assert.match(photoProblems("Photo: A / CC BY 4.0. 2024", { breaking: true }), /File photo:/);
  assert.match(photoProblems("Photo: A / CC BY 4.0. 2024", { breaking: true, taken: "2024" }), /File photo:/);
  assert.equal(photoProblems("File photo: A / CC BY 4.0. 2024", { breaking: true }), "");
  assert.equal(photoProblems("Photo: A / CC BY 4.0. Mumbai, 2027", { breaking: true, taken: "2027-01-03 20:10" }), "");
});

test("a share-alike photo puts its licence on the slide, and other licences stay blocked", () => {
  assert.match(photoProblems("Photo: A / CC BY-SA 4.0. 2024", { licence: "CC BY-SA 4.0" }), /Slide: CC BY-SA 4.0/);
  assert.equal(photoProblems("Photo: A / CC BY-SA 4.0. 2024. Slide: CC BY-SA 4.0", { licence: "CC BY-SA 4.0" }), "");
  assert.match(photoProblems("Photo: A. 2024", { licence: "CC BY-NC-SA 4.0" }), /not allowed/);
});

test("a post shows more than it tells, and each slide leads to the next", () => {
  const point = { type: "point", body: "Short." };
  const good = slideProblems([{ type: "cover" }, { ...point, icon: "bell", next: "A" }, { ...point, next: "B" }, { type: "cards" }, { type: "outro" }]);
  assert.doesNotMatch(good, /^Slide|outro|slides\.json has/m);
  const bad = slideProblems([{ type: "cover" }, { ...point, next: "A" }, { type: "list", next: "A" }, { ...point, body: "word ".repeat(26) }, { type: "cards" }, { type: "cards" }]);
  for (const message of [/Slides 2, 3, 4 are words only/, /Slides 2 and 3 are both/, /Slide 3: "next" repeats/, /Slide 4: add "next"/, /26 words, the limit is 25/, /must be an outro/]) assert.match(bad, message);
});
