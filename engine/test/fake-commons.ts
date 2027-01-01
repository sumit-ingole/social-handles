// Stands in for Wikimedia Commons in photo.test.ts. FAKE maps each kind of request to its pages, or to "busy".
const fake = JSON.parse(process.env.FAKE!);
globalThis.setTimeout = ((run: () => void) => setImmediate(run)) as never;
globalThis.fetch = (async (url: string) => {
  const params = new URL(url).searchParams;
  const pages = fake[params.get("gcmtitle") ?? params.get("generator")!] ?? [];
  if (pages === "busy") return new Response("", { status: 429, headers: { "retry-after": "200" } });
  return new Response(JSON.stringify({ query: { pages: Object.fromEntries(pages.map((page: object, i: number) => [i, page])) } }));
}) as never;
