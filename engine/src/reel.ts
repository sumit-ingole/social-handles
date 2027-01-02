// Makes a Reel with a voice from a Reel folder. No AI. How to use it: engine/reel/README.md.
// npm run reel -- <folder> --voice             the sound, its timing (beats.json) and a transcript to check
// npm run reel -- <folder> --sheet 0,1,2.5     those moments of the picture on one sheet
// npm run reel -- <folder> --cover 1.5         cover.jpg, from that moment
// npm run reel -- <folder>                     reel.mp4, 1080x1920, 30 frames a second
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { launch } from "./browser.ts";

declare const draw: (seconds: number) => void;
declare const LONG: number;

const [folder, mode, value] = process.argv.slice(2);
if (!folder || !existsSync(join(folder, "reel.html"))) fail("Give a Reel folder with a reel.html in it.");
const dir = resolve(folder);
const tools = resolve(".cache/reel");
const work = join(tools, basename(dir));
mkdirSync(work, { recursive: true });
const sound = join(work, "reel.wav");

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function run(command: string, args: string[]) {
  if (spawnSync(command, args, { stdio: "inherit" }).status !== 0) fail(`${command} failed.`);
}

if (mode === "--voice") {
  const python = join(tools, "v/bin/python");
  if (!existsSync(join(tools, "voices.npz"))) fail("Run sh engine/reel/setup.sh first.");
  run(python, ["engine/reel/say.py", dir, work]);
  run(python, ["engine/reel/mix.py", dir, work]);
  // As loud as other Reels, with room below the peak.
  run("ffmpeg", ["-y", "-v", "error", "-i", join(work, "raw.wav"), "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=7", "-ar", "48000", sound]);
  run(python, ["engine/reel/hear.py", sound]);
  process.exit();
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (error) => fail(String(error)));
await page.goto(pathToFileURL(join(dir, "reel.html")).href);
await page.waitForFunction("window.ready && document.fonts.check('700 20px SG') && document.fonts.check('500 20px IN')");

if (mode === "--sheet" || mode === "--cover") {
  const times = (value ?? "").split(",").map(Number);
  if (!value || times.some(Number.isNaN)) fail("Give times in seconds, such as 0,1,2.5.");
  const shots = mkdtempSync(join(work, "sheet-"));
  for (const [index, time] of times.entries()) {
    await page.evaluate((t) => draw(t), time);
    await page.screenshot({ path: join(shots, `${String(index).padStart(3, "0")}.png`) });
  }
  const out = mode === "--cover" ? join(dir, "cover.jpg") : join(work, "sheet.jpg");
  const filter = mode === "--cover" ? "null" : `scale=380:-1,tile=${Math.min(6, times.length)}x${Math.ceil(times.length / 6)}`;
  run("ffmpeg", ["-y", "-v", "error", "-i", join(shots, "%03d.png"), "-vf", filter, "-frames:v", "1", "-q:v", "3", out]);
  rmSync(shots, { recursive: true });
  console.log(out);
} else {
  if (mode) fail(`Unknown option ${mode}.`);
  if (!existsSync(sound)) fail("Make the sound first, with --voice.");
  const seconds = await page.evaluate(() => LONG);
  const out = join(dir, "reel.mp4");
  const ffmpeg = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "-", "-i", sound,
    "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
    "-c:a", "aac", "-b:a", "192k", "-t", String(seconds), "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((resolve) => ffmpeg.on("close", resolve));
  for (let frame = 0; frame < Math.round(seconds * 30); frame++) {
    await page.evaluate((t) => draw(t), frame / 30);
    const image = await page.screenshot({ type: "jpeg", quality: 95 });
    if (!ffmpeg.stdin.write(image)) await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
  }
  ffmpeg.stdin.end();
  if ((await done) !== 0) fail("ffmpeg failed.");
  console.log(out);
}
await browser.close();
