// Finds stories that several trusted outlets are reporting at the same time. Uses no AI.
// npm run breaking             prints what it finds
// npm run breaking -- --issue  also opens one GitHub issue per new story (used by the hourly workflow)
import { existsSync, readFileSync, readdirSync } from "node:fs";

type Item = { outlet: string; owner: string; title: string; link: string; time: number; words: Set<string> };

const HOURS = 20; // checks run every 3 hours, and this covers several missed ones
const MIN_OWNERS = 2; // Variety, Deadline and The Hollywood Reporter are one company
const SHARED_WORDS = 3;
const MIN_FEEDS = 3;

// Topics that editorial-rules.md rules out, and routine pages that every outlet publishes daily.
const SKIP =
  /pregnan|baby|hospitali[sz]|health scare|leaked|affair|rumou?r|horoscope|wordle|connections hints|deals?\b|discount|best (phones|laptops)|how to watch|box office day|\breview\b|price and spec/i;
// In general news, words like "deal" or "hospitalised" can be the story, so skip only the routine pages.
const ROUTINE = /horoscope|wordle|connections hints|how to watch|best (phones|laptops)|price and spec/i;
const COMMON = new Set(
  "about after again against ahead also amid announces back been before being best between beyond biggest calls could does during every explained first from gets have here highlights india indian into just know latest launch launches live look make makes more most movie much need news next over people review says season series show some star than that their them then there these they this those time today trailer under update updates video watch week were what when where which while will with world would year years your".split(" "),
);

const decode = (text: string) =>
  text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

const wordsOf = (title: string) =>
  new Set(
    title
      .toLowerCase()
      .replace(/['’]s\b/g, "")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length > 3 && !COMMON.has(word) && !/^\d+$/.test(word)),
  );

async function readFeed({ outlet, owner, url }: { outlet: string; owner: string; url: string }, skip: RegExp): Promise<Item[]> {
  const response = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; rss-reader)" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const xml = await response.text();
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? [];
  if (!items.length) throw new Error("no items");
  return items.flatMap((item) => {
    const field = (name: string) => decode(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "");
    const title = field("title");
    const link = field("link");
    const time = Date.parse(field("pubDate"));
    if (!title || !link.startsWith("https://") || Number.isNaN(time) || skip.test(title)) return [];
    return [{ outlet, owner, title, link, time, words: wordsOf(title) }];
  });
}

const shared = (a: Set<string>, b: Set<string>) => [...a].filter((word) => b.has(word)).length;

// For each headline, take the closest headline from every other outlet. The best-covered story wins.
function findStories(items: Item[], minOutlets: number) {
  const groups = items.map((seed) => {
    const best = new Map<string, Item>([[seed.outlet, seed]]);
    for (const item of items) {
      if (item.outlet === seed.outlet) continue;
      const score = shared(seed.words, item.words);
      const current = best.get(item.outlet);
      if (score >= SHARED_WORDS && (!current || score > shared(seed.words, current.words))) best.set(item.outlet, item);
    }
    return [...best.values()];
  });
  const stories: Item[][] = [];
  for (const group of groups.sort((a, b) => b.length - a.length)) {
    if (group.length < minOutlets) break;
    if (new Set(group.map((item) => item.owner)).size < MIN_OWNERS) continue;
    if (!stories.some((story) => story.some((item) => group.includes(item)))) stories.push(group);
  }
  return stories;
}

const github = async (path: string, body?: object) => {
  const response = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json" },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`GitHub ${path}: HTTP ${response.status} ${await response.text()}`);
  return response.json();
};

const openIssues = process.argv.includes("--issue");
let past: { title: string; body: string | null }[] = [];
if (openIssues) {
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY) throw new Error("--issue only works in GitHub Actions");
  const since = new Date(Date.now() - 3 * 24 * 3600_000).toISOString();
  past = await github(`issues?labels=breaking&state=all&since=${since}&per_page=100`);
}

// Each account's own topics, then general news, so a very big story is seen whatever it is about.
const lists = readdirSync("accounts")
  .filter((account) => {
    const plan = `accounts/${account}/content-plan.json`;
    return existsSync(plan) && JSON.parse(readFileSync(plan, "utf8")).breakingNews;
  })
  .map((account) => ({ account, file: `accounts/${account}/watchlist.json`, skip: SKIP }));
// General news has no account of its own and would open an issue most hours, so it is only printed.
if (!openIssues) {
  lists.push({ account: "general news", file: "general-news.json", skip: ROUTINE });
  lists.push({ account: "india news", file: "india-news.json", skip: ROUTINE });
}

let unhealthy = false;
for (const { account, file, skip } of lists) {
  const { feeds, minOutlets, maxStories } = JSON.parse(readFileSync(file, "utf8"));

  const results = await Promise.allSettled(feeds.map((feed) => readFeed(feed, skip)));
  results.forEach((result, i) => {
    if (result.status === "rejected") console.log(`${account}: ${feeds[i].outlet} failed: ${result.reason.message}`);
  });
  const working = results.filter((result) => result.status === "fulfilled");
  if (working.length < MIN_FEEDS) {
    console.error(`${account}: only ${working.length} feeds worked, so nothing can be found.`);
    unhealthy = true;
    continue;
  }

  const recent = working.flatMap((result) => result.value).filter((item) => item.time > Date.now() - HOURS * 3600_000);
  const stories = findStories(recent, minOutlets).slice(0, maxStories);
  console.log(`${account}: ${working.length}/${feeds.length} feeds, ${recent.length} recent headlines, ${stories.length} stories`);

  for (const story of stories) {
    const lines = story.map((item) => `- ${item.outlet}: [${item.title.replace(/[[\]]/g, "")}](${item.link})`);
    console.log(`\n${story[0].title}\n${lines.join("\n")}\n`);
    if (!openIssues) continue;
    // The same story keeps producing new headlines, so compare words as well as links.
    const known = past.some(
      (issue) =>
        story.some((item) => issue.body?.includes(item.link)) || shared(wordsOf(issue.title), story[0].words) >= SHARED_WORDS,
    );
    if (known) continue;
    const issue = {
      title: `[${account}] ${story[0].title}`,
      body: `Reported by ${story.length} outlets in the last ${HOURS} hours. Not checked yet.\n\n${lines.join("\n")}`,
      labels: ["breaking"],
    };
    await github("issues", issue);
    past.push(issue);
  }
}
if (unhealthy) process.exit(1);
