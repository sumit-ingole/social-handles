import assert from "node:assert/strict";
import test from "node:test";
import { report, type Post } from "../src/results.ts";

const post = (slug: string, more: Partial<Post>): Post =>
  ({ account: "a", slug, style: "mixed", status: "approved", breaking: false, scheduledFor: "2027-01-03T08:30:00-05:00", results: { reach: null }, ...more });
const now = Date.parse("2027-01-10T14:00:00Z");

test("posts are due for a screenshot 7 days after posting, until their results are in", () => {
  const text = report([
    post("old", {}),
    post("new", { scheduledFor: "2027-01-04T08:30:00-05:00" }),
    post("done", { results: { reach: 100 } }),
    post("rejected", { status: "review" }),
  ], now);
  assert.match(text, /- a: old, posted 2027-01-03/);
  assert.doesNotMatch(text, /- a: (new|done|rejected)/);
});

test("styles are compared on planned posts only, and small groups are marked", () => {
  const text = report([
    post("one", { results: { reach: 100, saves: 3, shares: 1, follows: 2 } }),
    post("two", { results: { reach: 300, saves: 6, shares: 0, follows: 0 } }),
    post("news", { breaking: true, results: { reach: 9000, saves: 900 } }),
    post("plain", { style: "simple", results: { reach: 50, saves: 1, shares: 0, follows: 0 } }),
  ], now);
  assert.match(text, /\| a \| mixed \| 2 \(too few to judge\) \| 200 \| 3\.0 \| 1\.0 \|/);
  assert.match(text, /\| a \| simple \| 1 \(too few to judge\) \| 50 \| 2\.0 \| 0\.0 \|/);
});
