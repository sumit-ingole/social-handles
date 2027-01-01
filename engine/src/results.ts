// Compares results by post style, and lists posts that are due for an Insights screenshot. No AI.
// Usage: npm run results
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { styles } from "./styles.ts";

const DAY = 24 * 60 * 60 * 1000;
const WAIT_DAYS = 7; // every post is measured at the same age, so older posts don't look better
const ENOUGH = 5; // fewer posts than this say very little about a style

export type Post = {
  account: string; slug: string; style?: string; status: string; breaking: boolean; scheduledFor: string;
  results: Record<string, number | string | null>;
};

const median = (numbers: number[]) => {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const out = (post: Post) => ["approved", "published"].includes(post.status);
const number = (post: Post, name: string) => Number(post.results[name] ?? 0);

export function report(posts: Post[], now: number) {
  const due = posts.filter((post) => out(post) && post.results.reach == null && now - Date.parse(post.scheduledFor) >= WAIT_DAYS * DAY);
  const lines = ["Due for an Insights screenshot:", ...(due.length ? due.map((post) => `- ${post.account}: ${post.slug}, posted ${post.scheduledFor.slice(0, 10)}`) : ["- none"]), ""];

  // Breaking posts go out at odd times on hot stories, so they would blur the comparison.
  const measured = posts.filter((post) => out(post) && !post.breaking && Number(post.results.reach) > 0);
  lines.push("| Account | Style | Posts measured | Median reach | Saves and shares per 100 reached | Follows per post |", "|---|---|---|---|---|---|");
  for (const account of [...new Set(posts.map((post) => post.account))].sort()) {
    for (const style of styles) {
      const group = measured.filter((post) => post.account === account && post.style === style);
      if (!group.length) continue;
      const rate = median(group.map((post) => (number(post, "saves") + number(post, "shares")) / number(post, "reach") * 100));
      const follows = group.reduce((sum, post) => sum + number(post, "follows"), 0) / group.length;
      lines.push(`| ${account} | ${style} | ${group.length}${group.length < ENOUGH ? " (too few to judge)" : ""} | ${median(group.map((post) => number(post, "reach")))} | ${rate.toFixed(1)} | ${follows.toFixed(1)} |`);
    }
  }
  if (!measured.length) lines.push("", "No results recorded yet.");
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const accounts = resolve(import.meta.dirname, "../../accounts");
  const posts = readdirSync(accounts).filter((account) => existsSync(join(accounts, account, "posts"))).flatMap((account) =>
    readdirSync(join(accounts, account, "posts"), { recursive: true, encoding: "utf8" })
      .filter((path) => path.endsWith("post.json"))
      .map((path) => JSON.parse(readFileSync(join(accounts, account, "posts", path), "utf8"))));
  console.log(report(posts, Date.now()));
}
