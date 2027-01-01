import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import test from "node:test";

const photo = (title: string, { licence = "CC BY 2.0", width = 2000, taken = "2024-01-01", description = "", categories = [] as string[] } = {}) => ({
  title: `File:${title}`, categories: categories.map((name) => ({ title: `Category:${name}` })),
  imageinfo: [{
    width, height: 1500, mime: "image/jpeg", url: "u", descriptionurl: "p",
    extmetadata: { LicenseShortName: { value: licence }, Artist: { value: "Someone" }, DateTimeOriginal: { value: taken }, ImageDescription: { value: description } },
  }],
});

function find(fake: object) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ["--import", pathToFileURL(resolve("engine/test/fake-commons.ts")).href, resolve("engine/src/photo.ts"), "find", "Shah Rukh Khan"],
    { encoding: "utf8", env: { ...process.env, FAKE: JSON.stringify(fake) } },
  );
  return { status, stdout, stderr };
}

test("follows Commons' own spelling of the name to its category", () => {
  const { status, stdout } = find({
    allimages: [photo("Shah Rukh Khan small.jpg", { width: 500, categories: ["Shahrukh Khan"] })],
    "Category:Shahrukh Khan": [photo("SRK in Berlin.jpg")],
  });
  assert.equal(status, 0);
  assert.match(stdout, /1 usable of 2/);
  assert.match(stdout, /SRK in Berlin/);
});

test("keeps only allowed licences and real photos of the person, newest first", () => {
  const { stdout } = find({
    allimages: [
      photo("Shah Rukh Khan old.jpg", { taken: "Oct 20, 2010" }), photo("Shah Rukh Khan new.jpg", { taken: "2026-01-01" }),
      photo("Shah Rukh Khan sharealike.jpg", { licence: "CC BY-SA 4.0" }), photo("Shah Rukh Khan noncommercial.jpg", { licence: "CC BY-NC 2.0" }),
      photo("Shah Rukh Khan and Kajol.jpg", { description: "The statue in London" }), photo("Shah Rukh Khan at a Film Festival.jpg", { taken: "2008" }),
    ],
  });
  assert.deepEqual(stdout.split("Share-alike")[0].match(/^File:.*$/gm), ["File:Shah Rukh Khan new.jpg", "File:Shah Rukh Khan old.jpg", "File:Shah Rukh Khan at a Film Festival.jpg"]);
});

test("says to go on without a photo when there is none", () => {
  const { status, stdout } = find({});
  assert.equal(status, 0);
  assert.match(stdout, /Make the post without one/);
});

test("gives up with exit code 2 when Wikimedia is busy, but keeps what it found", () => {
  const nothing = find({ allimages: "busy" });
  assert.equal(nothing.status, 2);
  assert.match(nothing.stderr, /too busy/);
  const some = find({ allimages: [photo("Shah Rukh Khan.jpg")], "Category:Shah Rukh Khan": "busy" });
  assert.equal(some.status, 0);
  assert.match(some.stdout, /1 usable/);
});

test("lists share-alike photos apart from the free ones", () => {
  const { status, stdout } = find({ allimages: [photo("Shah Rukh Khan alike.jpg", { licence: "CC BY-SA 4.0" }), photo("Shah Rukh Khan nc.jpg", { licence: "CC BY-NC-SA 4.0" })] });
  assert.equal(status, 0);
  assert.match(stdout, /0 usable of 2\n\nShare-alike: 1\./);
  assert.doesNotMatch(stdout, /nc\.jpg|Make the post without one/);
});

test("puts the person's own category before other people whose names start the same", () => {
  const { stdout } = find({
    allimages: [photo("Shah Rukh Khanna.jpg", { taken: "2026" })],
    "Category:Shah Rukh Khan": [photo("Shah Rukh Khan in Dubai.jpg", { taken: "2020" })],
  });
  assert.ok(stdout.indexOf("in Dubai") < stdout.indexOf("Khanna"));
});
