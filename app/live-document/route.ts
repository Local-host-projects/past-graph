import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

/**
 * Live Document v2 — the supplied reference living page runtime, served as one
 * self-contained HTML file. V1 prototypes and the V2 runtime are unchanged;
 * localStorage keeps per-document pins, absorbed sources and portal anchors.
 */
export async function GET() {
  const file = path.join(process.cwd(), "public", "live-document", "livedoc-v2.html");
  const html = await readFile(file, "utf8");
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}
