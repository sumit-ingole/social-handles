// Finds and saves reusable photos from Wikimedia Commons, with proof of the licence. No AI, no login.
// Find: npm run photo -- find "Denzel Washington"   (the name of a Commons category)
// Save: npm run photo -- save <post folder> "File:Name on Commons.jpg" <short-name>
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { photoLicences } from "./licences.ts";

const API = "https://commons.wikimedia.org/w/api.php";
const headers = { "User-Agent": "photo-licence-check/1.0 (low volume, sequential)" };
const text = (html = "") => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// Photos come in a standard 1920-pixel size, as Wikimedia asks of automated tools.
// It limits requests from shared addresses, so wait as long as it asks.
async function get(url: string) {
  for (let tries = 0; tries < 8; tries++) {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(60_000) });
    if (response.ok) return response;
    if (response.status !== 429) throw new Error(`Wikimedia answered ${response.status}`);
    await new Promise((done) => setTimeout(done, (Number(response.headers.get("retry-after")) || 1) * 1000 + 3000 + tries * 1000));
  }
  throw new Error("Wikimedia is still limiting requests. Try again later.");
}

async function files(query: Record<string, string>) {
  const params = new URLSearchParams({
    action: "query", format: "json", prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "1920", ...query,
  });
  const { query: found } = await (await get(`${API}?${params}`)).json();
  return Object.values<any>(found?.pages ?? {}).filter((page) => page.imageinfo).map((page) => {
    const [info] = page.imageinfo;
    const field = (name: string) => text(info.extmetadata[name]?.value);
    return {
      title: page.title as string, artist: field("Artist"), taken: field("DateTimeOriginal"), description: field("ImageDescription"),
      licence: field("LicenseShortName"), licenceUrl: field("LicenseUrl"), restrictions: field("Restrictions"),
      width: info.width as number, height: info.height as number, page: info.descriptionurl as string, download: (info.thumburl ?? info.url) as string,
    };
  });
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "find" && args[0]) {
    // A person's or place's Commons category. It needs no search, which Commons often limits.
    const found = [];
    const subs = new URLSearchParams({ action: "query", format: "json", list: "categorymembers", cmtype: "subcat", cmlimit: "50", cmtitle: `Category:${args[0]}` });
    const { query } = await (await get(`${API}?${subs}`)).json();
    // Newest years first, and only a few, to stay light on their servers.
    const categories = (query?.categorymembers ?? []).map((sub: { title: string }) => sub.title).filter((title: string) => !/film|signature|wax|cosplay/i.test(title)).sort().reverse().slice(0, 5);
    for (const gcmtitle of [`Category:${args[0]}`, ...categories]) {
      found.push(...await files({ generator: "categorymembers", gcmtype: "file", gcmlimit: "50", gcmtitle }));
    }
    const usable = found.filter((file) => photoLicences.test(file.licence) && file.width >= 1000);
    console.log(`${args[0]}: ${usable.length} usable of ${found.length}`);
    for (const file of usable.sort((a, b) => b.taken.localeCompare(a.taken))) {
      console.log(`${file.title}\n  ${file.taken || "no date"} | ${file.licence} | ${file.width}x${file.height} | ${file.artist}`);
    }
  } else if (command === "save" && args.length === 3) {
    const [folder, title, name] = args;
    if (!existsSync(join(folder, "post.json"))) throw new Error(`Not a post folder: ${folder}`);
    if (!/^[\w-]+$/.test(name)) throw new Error("The short name may only use letters, numbers, - and _");
    const [file] = await files({ titles: title });
    if (!file) throw new Error(`Not found on Commons: ${title}`);
    if (!photoLicences.test(file.licence)) throw new Error(`Licence not allowed: ${file.licence}`);
    if (!file.artist) throw new Error("No author given, so it can't be credited");
    const response = await get(file.download);
    const type = response.headers.get("content-type");
    if (type !== "image/jpeg" && type !== "image/png") throw new Error(`Not a photo: ${type}`);
    const image = Buffer.from(await response.arrayBuffer());
    const saved = `${name}.${type === "image/png" ? "png" : "jpg"}`;
    mkdirSync(join(folder, "media"), { recursive: true });
    writeFileSync(join(folder, "media", saved), image);
    writeFileSync(join(folder, "media", `${saved}.licence.json`), JSON.stringify({
      ...file, changes: "Resized. Cropped on the slide.", checked: new Date().toISOString(), sha256: createHash("sha256").update(image).digest("hex"),
    }, null, 2) + "\n");
    console.log(`Saved ${resolve(folder, "media", saved)}\nCredit: ${file.artist} / ${file.licence} | ${file.page}`);
  } else {
    throw new Error('Usage: npm run photo -- find "<Commons category>" | save <post folder> "File:<title>" <short-name>');
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
