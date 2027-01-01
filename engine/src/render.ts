// Renders a post's slides.json to 1080x1350 JPEGs, using its account's template.
// Usage: npm run render -- accounts/<account>/posts/YYYY/MM/<post>
// Add --motion <slide number> to save that slide as a silent 6-second MP4 instead (needs ffmpeg).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.ts";

type Slide = { type: string } & Record<string, string | string[]>;

const WIDTH = 1080;
const HEIGHT = 1350;
const FPS = 25;
const SECONDS = 6;
const MAX_SLIDES = 20; // Instagram's carousel limit
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function readJson(path: string) {
  if (!existsSync(path)) throw new Error(`Missing file: ${path}`);
  return JSON.parse(readFileSync(path, "utf8"));
}

// Runs in the page: builds one slide from its <template>, then reports any problems.
async function buildSlide({ slide, index, total, look, art, brand, postUrl, icon, moving }: {
  slide: Slide; index: number; total: number; look: string; art: string; postUrl: string; icon: string; moving: boolean;
  brand: { handle: string; colors: Record<string, string> };
}): Promise<string[]> {
  const template = document.querySelector<HTMLTemplateElement>(`template#${CSS.escape(slide.type)}`);
  if (!template) return [`unknown slide type "${slide.type}"`];

  for (const [name, value] of Object.entries(brand.colors)) {
    document.documentElement.style.setProperty(`--${name}`, value);
  }
  const stage = document.querySelector<HTMLElement>("#stage")!;
  stage.className = `${slide.type} ${template.dataset.family ?? ""} look-${look}${slide.size === "tall" ? " tall" : ""}${moving ? " moving" : ""}`;
  stage.replaceChildren(template.content.cloneNode(true));
  for (const img of stage.querySelectorAll<HTMLImageElement>(".art")) img.src = art;

  // *word* marks a highlighted phrase. Text is never parsed as HTML.
  // A number stays on the same line as the word after it.
  const setText = (el: Element, text: string) => {
    el.replaceChildren(...text.replace(/(\d) (?=\p{L})/gu, "$1\u00a0").split(/\*([^*]+)\*/).map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const mark = document.createElement("mark");
      mark.textContent = part;
      return mark;
    }));
  };

  const problems: string[] = [];
  const unused = new Set(Object.keys(slide).filter((key) => key !== "type"));
  for (const el of stage.querySelectorAll<HTMLElement>("[data-slot]")) {
    const name = el.dataset.slot!;
    const value = slide[name];
    unused.delete(name);
    if (!value?.length) {
      if (!("optional" in el.dataset)) problems.push(`"${name}" is empty`);
      el.remove();
    } else if (Array.isArray(value)) {
      el.replaceChildren(...value.map((item) => {
        const li = document.createElement("li");
        setText(li, item);
        return li;
      }));
    } else {
      setText(el, value);
    }
  }
  for (const img of stage.querySelectorAll<HTMLImageElement>("[data-image]")) {
    const file = slide[img.dataset.image!];
    unused.delete(img.dataset.image!);
    if (typeof file !== "string" || !/^media\/[\w-]+\.(jpg|png)$/.test(file)) {
      problems.push('"image" must be a file in the post\'s media folder, such as media/name.jpg');
      img.remove();
      continue;
    }
    img.src = postUrl + file;
    if (typeof slide.focus === "string") img.style.objectPosition = slide.focus;
    // "top right bottom left": how much of each side to cut off, such as "10% 50% 60% 0%".
    if (typeof slide.crop === "string") img.style.setProperty("object-view-box", `inset(${slide.crop})`);
    unused.delete("focus");
    unused.delete("crop");
    if (slide.size && slide.size !== "tall") problems.push('"size" can only be "tall", or left out');
    unused.delete("size");
  }
  // Icons are our own files from engine/icons, so their markup is safe to use.
  for (const el of stage.querySelectorAll<HTMLElement>("[data-icon]")) {
    unused.delete("icon");
    if (!slide.icon) el.remove();
    else if (icon) el.innerHTML = icon;
    else problems.push(`no icon called "${slide.icon}", choose one from engine/icons`);
  }
  // "7 in 10" draws 10 figures with 7 filled in.
  for (const el of stage.querySelectorAll<HTMLElement>("[data-people]")) {
    const [, some, all] = String(slide.count ?? "").match(/^(\d+) in (\d+)$/) ?? [];
    if (!all || +some > +all || ![5, 10, 20, 100].includes(+all)) {
      problems.push('"count" must be written like "7 in 10", out of 5, 10, 20 or 100');
      continue;
    }
    el.dataset.of = all;
    el.replaceChildren(...Array.from({ length: +all }, (_, n) => {
      const figure = document.createElement("i");
      if (n < +some) figure.className = "on";
      figure.style.setProperty("--n", String(n * 10 / +all));
      return figure;
    }));
  }
  // Rows are "label | value". Bars are drawn to scale from zero; the values are what readers see.
  for (const el of stage.querySelectorAll<HTMLElement>("[data-bars], [data-steps]")) {
    const name = (el.dataset.bars ?? el.dataset.steps)!;
    const value = slide[name];
    unused.delete(name);
    const rows = (Array.isArray(value) ? value : []).map((row) => row.split("|").map((part) => part.trim()));
    if (rows.length < 2 || rows.length > 6 || rows.some((row) => row.length !== 2 || !row[0] || !row[1])) {
      problems.push(`"${name}" needs 2 to 6 rows written as "label | value"`);
      continue;
    }
    if (slide.type === "compare" && rows.length !== 2) problems.push('"sides" needs exactly 2 rows');
    if (slide.type === "flow" && rows.length > 4) problems.push('"steps" needs 2 to 4 rows');
    const numbers = rows.map((row) => parseFloat(row[1].replace(/[^\d.]/g, "")));
    if (el.dataset.bars && (numbers.some((n) => !(n >= 0)) || new Set(rows.map((row) => row[1].replace(/[\d.,\s]/g, ""))).size > 1)) {
      problems.push(`"${name}" values must be positive numbers in the same unit`);
    }
    el.replaceChildren(...rows.map(([label, text], n) => {
      const li = document.createElement("li");
      const strong = document.createElement("b");
      const span = document.createElement("span");
      li.style.setProperty("--n", String(n));
      setText(strong, el.dataset.bars ? text : label);
      setText(span, el.dataset.bars ? label : text);
      li.append(...(el.dataset.bars ? [span, strong] : [strong, span]));
      if (el.dataset.bars) {
        const bar = document.createElement("i");
        bar.style.setProperty("--share", String(numbers[n] / Math.max(...numbers)));
        li.append(bar);
      }
      return li;
    }));
  }
  for (const name of unused) problems.push(`"${name}" is not used by the ${slide.type} slide`);

  for (const footer of stage.querySelectorAll("footer")) if (!footer.textContent) footer.remove();
  for (const el of stage.querySelectorAll("[data-handle]")) el.textContent = brand.handle;
  for (const el of stage.querySelectorAll("[data-progress]")) {
    el.replaceChildren(...Array.from({ length: total }, (_, i) => {
      const cell = document.createElement("i");
      if (i <= index) cell.className = i === index ? "on now" : "on";
      cell.style.setProperty("--at", String(total > 1 ? i / (total - 1) : 1)); // 0 at the first slide, 1 at the last
      return cell;
    }));
  }

  await document.fonts.ready;
  for (const font of document.fonts) {
    if (font.status === "error") problems.push(`font failed to load: ${font.family}`);
  }
  await Promise.all([...stage.querySelectorAll("img")].map((img) =>
    img.decode().catch(() => problems.push(`image failed to load: ${img.getAttribute("src")}`))));

  // A longer footer would run into the slide's design, such as the line on Progress Notes.
  const footer = stage.querySelector<HTMLElement>("footer");
  const line = footer && parseFloat(getComputedStyle(footer).lineHeight);
  if (footer && !slide.image && [...footer.children].some((el) => el.getBoundingClientRect().height > line! * 2.5)) {
    problems.push('"source" and "next" may take 2 lines at most, shorten one');
  }

  // Text must stay inside [data-fit]. Headings may shrink to 65%; beyond that the copy needs shortening.
  for (const box of stage.querySelectorAll<HTMLElement>("[data-fit]")) {
    const headings = [...box.querySelectorAll<HTMLElement>("h1, h2, .value")]
      .map((el) => ({ el, size: parseFloat(getComputedStyle(el).fontSize) }));
    const overflows = () => box.scrollHeight - box.clientHeight > 1 || box.scrollWidth - box.clientWidth > 1;
    for (let scale = 95; scale >= 65 && overflows(); scale -= 5) {
      for (const { el, size } of headings) el.style.fontSize = `${size * scale / 100}px`;
    }
    const overY = box.scrollHeight - box.clientHeight;
    const overX = box.scrollWidth - box.clientWidth;
    if (overY > 1) problems.push(`text is ${overY}px too tall, shorten it`);
    if (overX > 1) problems.push(`text is ${overX}px too wide, shorten the longest word`);
  }
  return problems;
}

async function main() {
  const arg = process.argv[2];
  if (!arg) throw new Error("Usage: npm run render -- <post folder>");
  const postDir = resolve(arg);
  const { account, look: wanted } = readJson(join(postDir, "post.json"));
  if (!account) throw new Error('post.json needs an "account"');
  const slides: Slide[] = readJson(join(postDir, "slides.json"));
  if (!Array.isArray(slides) || !slides.length || slides.length > MAX_SLIDES) {
    throw new Error(`slides.json needs 1 to ${MAX_SLIDES} slides`);
  }
  const accountDir = join(root, "accounts", account);
  const brand = readJson(join(accountDir, "brand/brand.json"));
  const looks = Object.keys(brand.looks);
  const look = wanted || looks[0];
  if (!looks.includes(look)) throw new Error(`post.json: look "${look}" is not one of ${looks.join(", ")}`);
  const styles = join(accountDir, "templates/carousel.css");
  if (!existsSync(styles)) throw new Error(`No template yet: ${relative(root, styles)}`);
  const postUrl = pathToFileURL(postDir).href + "/";
  const motion = process.argv[3] === "--motion" ? Number(process.argv[4]) : 0;
  if (process.argv[3] && !slides[motion - 1]) throw new Error(`--motion needs a slide number from 1 to ${slides.length}`);
  const icon = (slide: Slide) => {
    const path = join(root, "engine/icons", `${slide.icon}.svg`);
    return typeof slide.icon === "string" && /^[a-z0-9-]+$/.test(slide.icon) && existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  const art = pathToFileURL(join(accountDir, "templates/art.svg")).href;

  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    await page.goto(pathToFileURL(join(root, "engine/templates/carousel.html")).href);
    await page.addStyleTag({ url: pathToFileURL(styles).href });
    if (motion) {
      const found = await page.evaluate(buildSlide, { slide: slides[motion - 1], index: motion - 1, total: slides.length, look, art, brand, postUrl, icon: icon(slides[motion - 1]), moving: true });
      if (found.length) throw new Error(`Nothing saved.\n${found.join("\n")}`);
      const frames = mkdtempSync(join(tmpdir(), "motion-"));
      try {
        for (let frame = 0; frame < FPS * SECONDS; frame++) {
          await page.evaluate((time) => {
            for (const animation of document.getAnimations()) { animation.pause(); animation.currentTime = time; }
          }, frame * 1000 / FPS);
          await page.screenshot({ type: "jpeg", quality: 90, path: join(frames, `${String(frame).padStart(4, "0")}.jpg`) });
        }
        mkdirSync(join(postDir, "motion"), { recursive: true });
        const out = join(postDir, "motion", `${String(motion).padStart(2, "0")}.mp4`);
        const made = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frames, "%04d.jpg"),
          "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "20", "-movflags", "+faststart", out], { encoding: "utf8" });
        if (made.status !== 0) throw new Error(`ffmpeg failed: ${made.error?.message ?? made.stderr}`);
        console.log(`Saved a ${SECONDS}-second clip to ${relative(process.cwd(), out)}`);
      } finally {
        rmSync(frames, { recursive: true });
      }
      return;
    }
    const images: Buffer[] = [];
    const problems: string[] = [];
    for (const [index, slide] of slides.entries()) {
      const found = await page.evaluate(buildSlide, { slide, index, total: slides.length, look, art, brand, postUrl, icon: icon(slide), moving: false });
      problems.push(...found.map((problem) => `Slide ${index + 1}: ${problem}`));
      images.push(await page.screenshot({ type: "jpeg", quality: 92 }));
    }
    if (problems.length) throw new Error(`Nothing saved.\n${problems.join("\n")}`);

    // Write only once every slide is good, and clear slides from a longer earlier render.
    const outDir = join(postDir, "slides");
    mkdirSync(outDir, { recursive: true });
    for (const file of readdirSync(outDir)) {
      if (/^\d{2}\.jpg$/.test(file)) rmSync(join(outDir, file));
    }
    images.forEach((image, i) => writeFileSync(join(outDir, `${String(i + 1).padStart(2, "0")}.jpg`), image));
    console.log(`Rendered ${images.length} slides to ${relative(process.cwd(), outDir)}`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
