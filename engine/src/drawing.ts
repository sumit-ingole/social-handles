// Checks one of our own drawings: an animated SVG in the post's art folder. The rules are in .claude/agents/illustrator.md.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function drawingProblems(postDir: string, file: unknown, full = false): string[] {
  if (typeof file !== "string" || !/^art\/[\w-]+\.svg$/.test(file)) return ['"drawing" must be a file in the post\'s art folder, such as art/name.svg'];
  if (!existsSync(join(postDir, file))) return [`${file} is missing`];
  const svg = readFileSync(join(postDir, file), "utf8");
  const problems: string[] = [];
  const box = full ? "0 0 1080 770" : "0 0 920 720"; // full size runs to the slide's edges
  if (svg.match(/^\s*<svg[^>]*viewBox="([^"]*)"/)?.[1] !== box) problems.push(`must start with <svg viewBox="${box}">`);
  // It goes straight into the page, so nothing that runs or loads anything.
  if (/<(script|foreignObject|image|iframe|a|animate|animateTransform|animateMotion|set)\b|\son\w+\s*=|@import|url\((?!["']?#)|href\s*=\s*["'](?!#)/i.test(svg)) {
    problems.push("no scripts, links, pictures or SVG animate tags: draw shapes and move them with CSS");
  }
  if (/(?<!url\(|href=["'])#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(svg)) problems.push("use the account's colours, such as var(--accent), not colour codes");
  const small = [...svg.matchAll(/font-size\s*[:=]\s*["']?\s*([\d.]+)/g)].filter(([, size]) => +size < 26);
  if (small.length) problems.push("text under 26 can't be read on a phone");
  return problems.map((problem) => `${file}: ${problem}`);
}
