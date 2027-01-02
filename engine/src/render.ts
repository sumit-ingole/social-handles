// Renders a post's slides.json to 1080x1350 JPEGs, using its account's template.
// Usage: npm run render -- accounts/<account>/posts/YYYY/MM/<post>
// Instead of the slides, one of these can be saved (they need ffmpeg):
//   --motion <slide number>  that slide as a silent 6-second clip, in motion/
//   --video                  the scenes in video.json as one silent 1080x1920 explainer, in video/
//   --peek <slide number>    six moments of a moving slide on one sheet, to check it. Saved in .cache/, never committed
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.ts";
import { drawingProblems } from "./drawing.ts";

type Slide = { type: string; seconds?: number } & Record<string, any>;

const WIDTH = 1080;
const HEIGHT = 1350;
const FPS = 25;
const VIDEO_HEIGHT = 1920;
const SECONDS = 6;
const STILL = 5900; // a drawing must be complete by now: its still image is this moment, in milliseconds
const VIDEO_TYPES = ["scene", "photo", "splash", "chart", "outro"]; // the types laid out for the tall format
const MAX_SLIDES = 20; // Instagram's carousel limit
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function readJson(path: string) {
  if (!existsSync(path)) throw new Error(`Missing file: ${path}`);
  return JSON.parse(readFileSync(path, "utf8"));
}

// Runs in the page: builds one slide from its <template>, then reports any problems.
async function buildSlide({ slide, index, total, look, art, brand, postUrl, icon, drawing, moving, video }: {
  slide: Slide; index: number; total: number; look: string; art: string; postUrl: string; icon: string; drawing: string; moving: boolean; video: boolean;
  brand: { handle: string; colors: Record<string, string> };
}): Promise<string[]> {
  const template = document.querySelector<HTMLTemplateElement>(`template#${CSS.escape(slide.type)}`);
  if (!template) return [`unknown slide type "${slide.type}"`];

  for (const [name, value] of Object.entries(brand.colors)) {
    document.documentElement.style.setProperty(`--${name}`, value);
  }
  const stage = document.querySelector<HTMLElement>("#stage")!;
  stage.className = `${slide.type} ${template.dataset.family ?? ""} look-${look}${slide.size ? ` ${slide.size}` : ""}${slide.image3 ? " trio" : slide.image2 ? " duo" : ""}${slide.type === "outro" && slide.image ? " splash" : ""}${slide.type === "outro" && slide.drawing ? " drawn" : ""}${moving ? " moving" : ""}${moving && !video && index === 0 ? " cover" : ""}${video ? " video" : ""}`;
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
  const unused = new Set(Object.keys(slide).filter((key) => !["type", "show", "seconds"].includes(key)));
  const sizes: Record<string, string[]> = { photo: ["tall", "full"], scene: ["full"], stat: ["full"], cards: ["night"] };
  if (sizes[slide.type]) {
    unused.delete("size");
    if (slide.size && !sizes[slide.type].includes(slide.size)) problems.push(`"size" can only be ${sizes[slide.type].map((size) => `"${size}"`).join(" or ")}, or left out`);
  }
  if (slide.type === "photo" && slide.image2 && slide.size !== "full") problems.push('"image2" needs "size": "full"');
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
    const name = img.dataset.image!;
    const file = slide[name];
    unused.delete(name);
    if (!file && "optional" in img.dataset) {
      img.remove();
      continue;
    }
    if (typeof file !== "string" || !/^media\/[\w-]+\.(jpg|png)$/.test(file)) {
      problems.push(`"${name}" must be a file in the post's media folder, such as media/name.jpg`);
      img.remove();
      continue;
    }
    img.src = postUrl + file;
    const side = name.replace("image", ""); // "focus2" and "crop2" belong to "image2"
    if (typeof slide[`focus${side}`] === "string") img.style.objectPosition = slide[`focus${side}`];
    // "top right bottom left": how much of each side to cut off, such as "10% 50% 60% 0%".
    if (typeof slide[`crop${side}`] === "string") img.style.setProperty("object-view-box", `inset(${slide[`crop${side}`]})`);
    unused.delete(`focus${side}`);
    unused.delete(`crop${side}`);
  }
  // Icons are our own files from engine/icons, so their markup is safe to use.
  for (const el of stage.querySelectorAll<HTMLElement>("[data-icon]")) {
    unused.delete("icon");
    if (!slide.icon) el.remove();
    else if (icon) el.innerHTML = icon;
    else problems.push(`no icon called "${slide.icon}", choose one from engine/icons`);
  }
  // Drawings are our own SVG files, already checked by drawingProblems.
  for (const el of stage.querySelectorAll<HTMLElement>("[data-drawing]")) {
    unused.delete("drawing");
    if (drawing) el.innerHTML = drawing;
    else el.remove();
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

  for (const shot of stage.querySelectorAll(".shot")) if (!shot.children.length) shot.remove();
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

  // In a video, a panel in the account's colour wipes each scene in and out.
  if (video) {
    const length = slide.seconds ?? 5;
    stage.style.setProperty("--length", `${length}s`);
    if (index > 0) stage.append(Object.assign(document.createElement("div"), { className: "wipe open" }));
    if (index < total - 1) stage.append(Object.assign(document.createElement("div"), { className: "wipe close" }));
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

  // Measure where text comes to rest, not where its animation starts.
  for (const animation of document.getAnimations()) { animation.pause(); animation.currentTime = 2900; }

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
  for (const el of stage.querySelectorAll<HTMLElement>("ol.cards b")) {
    if (el.scrollWidth - el.clientWidth > 1) problems.push(`"${el.textContent}" is too wide for its card label, shorten it`);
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
  const [mode, value] = process.argv.slice(3);
  if (mode && !["--motion", "--peek", "--video"].includes(mode)) throw new Error(`Unknown option ${mode}`);
  const chosen = mode && mode !== "--video" ? Number(value) : 0;
  if (chosen !== 0 && !slides[chosen - 1] || mode && mode !== "--video" && !chosen) throw new Error(`${mode} needs a slide number from 1 to ${slides.length}`);
  const icon = (slide: Slide) => {
    const path = join(root, "engine/icons", `${slide.icon}.svg`);
    return typeof slide.icon === "string" && /^[a-z0-9-]+$/.test(slide.icon) && existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  const drawing = (slide: Slide) => {
    if (slide.type !== "scene" && !(slide.type === "outro" && slide.drawing)) return "";
    const found = drawingProblems(postDir, slide.drawing, slide.size === "full" || slide.type === "outro");
    if (found.length) throw new Error(`Nothing saved.\n${found.join("\n")}`);
    return readFileSync(join(postDir, slide.drawing), "utf8");
  };
  const art = pathToFileURL(join(accountDir, "templates/art.svg")).href;

  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    await page.goto(pathToFileURL(join(root, "engine/templates/carousel.html")).href);
    await page.addStyleTag({ url: pathToFileURL(styles).href });
    const build = (list: Slide[], index: number, moving: boolean, video = false) => page.evaluate(buildSlide, {
      slide: list[index], index, total: list.length, look, art, brand, postUrl, icon: icon(list[index]), drawing: drawing(list[index]), moving, video,
    });
    const showMoment = (time: number) => page.evaluate(async (time) => {
      const animations = document.getAnimations();
      for (const animation of animations) animation.pause();
      await Promise.all(animations.map((animation) => animation.ready)); // a time set before this can be lost
      for (const animation of animations) animation.currentTime = time;
      // Two frames, or a screenshot can catch a drawing before it has moved.
      await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    }, time);
    const ffmpeg = (args: string[]) => {
      const made = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { encoding: "utf8" });
      if (made.status !== 0) throw new Error(`ffmpeg failed: ${made.error?.message ?? made.stderr}`);
    };
    if (mode) {
      const video = mode === "--video";
      const scenes: Slide[] = video ? readJson(join(postDir, "video.json")) : slides;
      const picked = video ? scenes.map((_, i) => i) : [chosen - 1];
      if (video) {
        for (const [i, { type, seconds }] of scenes.entries()) {
          if (!VIDEO_TYPES.includes(type)) throw new Error(`Scene ${i + 1}: a video can use ${VIDEO_TYPES.join(", ")}`);
          if (!(seconds! >= 3 && seconds! <= 8)) throw new Error(`Scene ${i + 1}: "seconds" must be from 3 to 8`);
        }
        await page.setViewportSize({ width: WIDTH, height: VIDEO_HEIGHT });
      }
      const frames = mkdtempSync(join(tmpdir(), "motion-"));
      const sheet = join(root, ".cache", `${basename(postDir)}.jpg`);
      mkdirSync(dirname(sheet), { recursive: true });
      const tile = (count: number) => ffmpeg(["-i", join(frames, "peek-%02d.jpg"), "-vf", `scale=400:-2,tile=${Math.min(count, 6)}x${Math.ceil(count / 6)}`, "-frames:v", "1", "-update", "1", sheet]);
      try {
        let frame = 0;
        let peeks = 0;
        const snap = (path: string) => page.screenshot({ type: "jpeg", quality: 92, path: join(frames, path) });
        const peek = () => snap(`peek-${String(++peeks).padStart(2, "0")}.jpg`);
        for (const index of picked) {
          const found = await build(scenes, index, true, video);
          if (found.length) throw new Error(`Nothing saved.\n${found.map((problem) => `${video ? "Scene" : "Slide"} ${index + 1}: ${problem}`).join("\n")}`);
          const length = video ? scenes[index].seconds! : SECONDS;
          if (mode === "--peek") {
            for (const time of [400, 1200, 2200, 3200, 4400, STILL]) { await showMoment(time); await peek(); }
            continue;
          }
          for (let n = 0; n < FPS * length; n++) {
            await showMoment(n * 1000 / FPS);
            await snap(`${String(frame++).padStart(4, "0")}.jpg`);
          }
          if (video) for (const share of [0.45, 0.9]) { await showMoment(length * 1000 * share); await peek(); }
        }
        if (peeks) tile(peeks);
        if (mode === "--peek") {
          console.log(`Saved a sheet to ${relative(process.cwd(), sheet)}`);
          return;
        }
        const out = video ? join(postDir, "video/explainer.mp4") : join(postDir, "motion", `${String(chosen).padStart(2, "0")}.mp4`);
        mkdirSync(dirname(out), { recursive: true });
        ffmpeg(["-framerate", String(FPS), "-i", join(frames, "%04d.jpg"),
          "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "20",
          "-bf", "0", "-use_editlist", "0", "-movflags", "+faststart", out]); // Instagram's API refuses clips with an edit list
        console.log(`Saved a ${frame / FPS}-second clip to ${relative(process.cwd(), out)}${video ? `, and a sheet of its scenes to ${relative(process.cwd(), sheet)}` : ""}`);
      } finally {
        rmSync(frames, { recursive: true });
      }
      return;
    }
    const images: Buffer[] = [];
    const problems: string[] = [];
    for (const index of slides.keys()) {
      const found = await build(slides, index, false);
      await showMoment(STILL);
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
