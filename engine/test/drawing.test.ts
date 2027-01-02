import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { drawingProblems } from "../src/drawing.ts";

function problems(inner: string, open = '<svg viewBox="0 0 920 720" xmlns="http://www.w3.org/2000/svg">') {
  const dir = mkdtempSync(join(tmpdir(), "drawing-"));
  try {
    mkdirSync(join(dir, "art"));
    writeFileSync(join(dir, "art/a.svg"), `${open}${inner}</svg>`);
    return drawingProblems(dir, "art/a.svg").join("\n");
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test("a drawing uses account colours, readable text and CSS movement", () => {
  assert.equal(problems('<style>.a { animation: b 1s both; }</style><rect class="a" fill="var(--accent)" clip-path="url(#abc)"/><use href="#fade"/>'), "");
  assert.match(problems('<rect fill="#ff0000"/>'), /colour codes/);
  assert.match(problems('<text style="font-size:20px">Hi</text>'), /under 26/);
  assert.match(problems("", '<svg viewBox="0 0 100 100">'), /must start with/);
});

test("a full-size drawing runs to the slide's edges", () => {
  const dir = mkdtempSync(join(tmpdir(), "drawing-"));
  mkdirSync(join(dir, "art"));
  writeFileSync(join(dir, "art/a.svg"), '<svg viewBox="0 0 1080 770"></svg>');
  assert.deepEqual(drawingProblems(dir, "art/a.svg", true), []);
  assert.match(drawingProblems(dir, "art/a.svg").join(), /must start with/);
  rmSync(dir, { recursive: true });
});

test("a drawing can't run or load anything", () => {
  for (const bad of ["<script>1</script>", '<rect onload="x()"/>', '<image href="a.jpg"/>', '<use href="https://x.test/a.svg#b"/>', "<style>@import 'x';</style>", '<rect fill="url(https://x.test)"/>', "<foreignObject/>"]) {
    assert.match(problems(bad), /no scripts/, bad);
  }
  assert.match(drawingProblems("/tmp", "../secret.svg").join(), /art folder/);
});

test("every sample drawing follows the rules", () => {
  for (const account of ["current-byte", "flickbriefs", "notes-progress"]) {
    const dir = join("engine/examples", `${account}-house`);
    for (const file of readdirSync(join(dir, "art"))) assert.deepEqual(drawingProblems(dir, `art/${file}`), []);
  }
});
