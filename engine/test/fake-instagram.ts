// Stands in for Instagram in publish.test.ts. Prints each call, so the test can see what would have been sent.
import { appendFileSync } from "node:fs";

const fake = JSON.parse(process.env.FAKE!);
let made = 0;
globalThis.setTimeout = ((run: () => void) => setImmediate(run)) as never;
globalThis.fetch = (async (url: string, { method, body, headers }: RequestInit) => {
  const path = url.replace("https://graph.instagram.com/v27.0/", "");
  appendFileSync(fake.log, JSON.stringify({ method, path, body: body && JSON.parse(String(body)), auth: (headers as any).authorization }) + "\n");
  const answer = (value: object, status = 200) => new Response(JSON.stringify(value), { status });
  if (path.startsWith("me?")) return answer({ data: [{ user_id: "1", username: fake.username ?? "notes.progress" }] });
  if (path.startsWith("1/media?")) return answer(fake.badList ? {} : { data: [{ caption: fake.posted, permalink: "https://instagram.com/p/old" }] });
  if (path === "1/media" && fake.refuseClip && String(body).includes("video_url")) return answer({ error: { message: "bad clip" } }, 400);
  if (path === "1/media") return fake.refuse ? answer({ error: { message: "bad image" } }, 400) : answer({ id: `c${++made}` });
  if (path.endsWith("fields=status_code")) return answer({ status_code: fake.status ?? "FINISHED" });
  if (path === "1/media_publish") return fake.lost ? answer({}, 500) : answer({ id: "m1" });
  return answer({ permalink: "https://instagram.com/p/new" });
}) as never;
