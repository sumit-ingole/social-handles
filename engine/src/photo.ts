// Finds and saves reusable photos from Wikimedia Commons, with proof of the licence. No AI, no login.
// Find: npm run photo -- find "Denzel Washington"   (a person or place, as usually spelled)
// Exit code 2 means Wikimedia was too busy to finish looking, which is not the same as no photos.
// Save: npm run photo -- save <post folder> "File:Name on Commons.jpg" <short-name>
// Share-alike photos are listed apart. Saving one needs --share-alike at the end, because its slide must carry the same licence.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { photoLicences, shareAlike } from "./licences.ts";

const API = "https://commons.wikimedia.org/w/api.php";
const headers = { "User-Agent": "photo-licence-check/1.0 (low volume, sequential)" };
const text = (html = "") => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// Wikimedia limits requests from shared addresses, and cloud sessions share theirs. So ask for little,
// wait as long as it says, and give up in time for a command that may run for 2 minutes.
const deadline = Date.now() + 100_000;
class Busy extends Error {}
async function get(url: string) {
  for (;;) {
    const left = deadline - Date.now();
    if (left <= 0) throw new Busy("Wikimedia is too busy right now.");
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(Math.min(left, 30_000)) }).catch((error) => {
      throw error.name === "TimeoutError" ? new Busy("Wikimedia is too slow right now.") : error;
    });
    if (response.ok) return response;
    if (response.status !== 429 && response.status !== 503) throw new Error(`Wikimedia answered ${response.status}`);
    const wait = (Number(response.headers.get("retry-after")) || 5) * 1000 + 1000;
    if (Date.now() + wait >= deadline) throw new Busy("Wikimedia is too busy right now.");
    console.error(`Wikimedia asked us to wait ${Math.round(wait / 1000)} seconds`);
    await new Promise((done) => setTimeout(done, wait));
  }
}

// Photos come in a standard 1920-pixel size, as Wikimedia asks of automated tools.
async function pages(query: Record<string, string>) {
  const params = new URLSearchParams({
    action: "query", format: "json", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1920", ...query,
  });
  const answer = await (await get(`${API}?${params}`)).json();
  if (answer.error) throw new Error(`Wikimedia answered: ${answer.error.info}`);
  return Object.values<any>(answer.query?.pages ?? {});
}

function details(page: any) {
  const [info] = page.imageinfo;
  const field = (name: string) => text(info.extmetadata?.[name]?.value);
  return {
    title: page.title as string, artist: field("Artist"), taken: field("DateTimeOriginal"), description: field("ImageDescription"),
    licence: field("LicenseShortName"), licenceUrl: field("LicenseUrl"), restrictions: field("Restrictions"),
    // Where the photo first appeared. Bollywood Hungama asks for a link to it.
    source: (info.extmetadata?.Credit?.value?.match(/href="(https?:[^"]+)"/)?.[1] ?? "") as string,
    width: info.width as number, height: info.height as number, page: info.descriptionurl as string, download: (info.thumburl ?? info.url) as string,
  };
}

type Photo = ReturnType<typeof details>;
const notThePerson = /signature|autograph|\bwax\b|tussaud|\bstatue|cosplay|\bposter|\blogo\b/i;
const year = (photo: Photo) => Number(photo.taken.match(/\b(19|20)\d\d\b/)?.[0] ?? 0);
// Commons may spell a name its own way: its category for Shah Rukh Khan is "Shahrukh Khan".
const plain = (name: string) => name.replace(/^Category:/, "").normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

async function find(name: string) {
  const seen = new Set<string>();
  const usable: Photo[] = [];
  const alike: Photo[] = [];
  const own = new Set<string>(); // files in the person's own categories
  const add = (found: any[]) => {
    for (const page of found) {
      if (!page.imageinfo || seen.has(page.title)) continue;
      seen.add(page.title);
      const photo = details(page);
      if (/^image\/(jpeg|png)$/.test(page.imageinfo[0].mime) && photo.artist && photo.width >= 550 && !notThePerson.test(`${photo.title} ${photo.description}`)) {
        if (photoLicences.test(photo.licence)) usable.push(photo);
        else if (shareAlike.test(photo.licence)) alike.push(photo);
      }
    }
  };
  let busy = "";
  try {
    // 1. Files whose name starts with the person's. Their categories also show how Commons spells the name.
    const named = await pages({ generator: "allimages", gaiprefix: name, gailimit: "100", prop: "imageinfo|categories", cllimit: "max" });
    add(named);
    const spellings = named.flatMap((page) => page.categories ?? []).map((category: { title: string }) => category.title);
    const main = spellings.find((title) => plain(title) === plain(name)) ?? `Category:${name}`;
    // 2. The person's category, then its newest few subcategories if more choice is needed.
    const members = await pages({ generator: "categorymembers", gcmtype: "subcat|file", gcmlimit: "100", gcmtitle: main });
    add(members);
    for (const page of members) own.add(page.title);
    const subs = members.filter((page) => page.ns === 14 && !notThePerson.test(page.title) && !/films\b|filmography/i.test(page.title)).map((page) => page.title as string);
    const age = (title: string) => Number(title.match(/\b(19|20)\d\d\b/)?.[0] ?? 0);
    for (const gcmtitle of subs.sort((a, b) => age(b) - age(a)).slice(0, 3)) {
      if (usable.length >= 10) break;
      const more = await pages({ generator: "categorymembers", gcmtype: "file", gcmlimit: "50", gcmtitle });
      add(more);
      for (const page of more) own.add(page.title);
    }
    // 3. A full search last, because Commons limits it most.
    if (usable.length < 3) add(await pages({ generator: "search", gsrnamespace: "6", gsrlimit: "50", gsrsearch: `"${name.replaceAll('"', "")}" filetype:bitmap` }));
  } catch (error) {
    if (!(error instanceof Busy)) throw error;
    busy = error.message;
  }
  // Files that name the person and sit in their own category come first: event categories also hold
  // other guests, and a short name such as Prabhas also starts other people's names.
  const oneWord = /^[\p{L}\p{N}]+$/u.test(name) && new RegExp(`(?<![\\p{L}])${name}(?![\\p{L}])`, "iu");
  const named = (words: string) => oneWord ? oneWord.test(words) : plain(words).includes(plain(name));
  const names = (photo: Photo) => Number(own.has(photo.title)) + Number(named(`${photo.title} ${photo.description}`));
  const best = (photos: Photo[]) => photos.sort((a, b) => names(b) - names(a) || year(b) - year(a) || b.width - a.width);
  return { usable: best(usable), alike: best(alike), seen: seen.size, busy };
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "find" && args[0]) {
    const { usable, alike, seen, busy } = await find(args[0]);
    console.log(`${args[0]}: ${usable.length} usable of ${seen}${usable.length > 12 ? ", newest 12 shown" : ""}`);
    const show = (photo: Photo) => console.log(`${photo.title}\n  ${photo.taken || "no date"} | ${photo.licence} | ${photo.width}x${photo.height}${photo.width < 1000 ? " small, may look soft" : ""} | ${photo.artist}\n  ${photo.description.slice(0, 140)}`);
    usable.slice(0, 12).forEach(show);
    if (alike.length) {
      console.log(`\nShare-alike: ${alike.length}${alike.length > 5 ? ", newest 5 shown" : ""}. Only if none above suits; Sumit must be told`);
      alike.slice(0, 5).forEach(show);
    }
    if (busy) {
      console.error(`${busy} ${usable.length || alike.length ? "There may be more photos than these." : "Not every place was checked. Try once more later, then make the post without a photo."}`);
      if (!usable.length && !alike.length) process.exitCode = 2;
    } else if (!usable.length && !alike.length) {
      console.log("No photo we may use. Make the post without one.");
    }
  } else if (command === "save" && (args.length === 3 || (args.length === 4 && args[3] === "--share-alike"))) {
    const [folder, title, name] = args;
    if (!existsSync(join(folder, "post.json"))) throw new Error(`Not a post folder: ${folder}`);
    if (!/^[\w-]+$/.test(name)) throw new Error("The short name may only use letters, numbers, - and _");
    const [page] = await pages({ titles: title });
    if (!page?.imageinfo) throw new Error(`Not found on Commons: ${title}`);
    const file = details(page);
    if (shareAlike.test(file.licence) && !args[3]) throw new Error(`${file.licence} is share-alike. Add --share-alike if no other photo suits`);
    if (!photoLicences.test(file.licence) && !shareAlike.test(file.licence)) throw new Error(`Licence not allowed: ${file.licence}`);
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
    console.log(`Saved ${resolve(folder, "media", saved)}\nCredit: ${file.artist} / ${file.licence} | ${file.page}${file.source ? `\nFirst published: ${file.source}` : ""}`);
  } else {
    throw new Error('Usage: npm run photo -- find "<person or place>" | save <post folder> "File:<title>" <short-name> [--share-alike]');
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = error instanceof Busy ? 2 : 1;
}
