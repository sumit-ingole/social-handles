import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

// Only the photo messages matter here: the rest of the post is left empty.
function photoProblems(credit: string, { licence = "CC BY 4.0", taken = "2024-09-10", breaking = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "check-"));
  try {
    mkdirSync(join(dir, "media"));
    writeFileSync(join(dir, "post.json"), JSON.stringify({ breaking, scheduledFor: "2027-01-04T11:00:00-05:00" }));
    writeFileSync(join(dir, "slides.json"), JSON.stringify([{ type: "photo", image: "media/a.jpg", credit }]));
    writeFileSync(join(dir, "media/a.jpg"), "");
    writeFileSync(join(dir, "media/a.jpg.licence.json"), JSON.stringify({ licence, taken, page: "p" }));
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
