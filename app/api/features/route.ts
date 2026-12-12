import { NextResponse } from "next/server";
import { readFeatureCatalogue } from "@/lib/features-server";

export const dynamic = "force-dynamic";

/**
 * Public feature state for the client shell (REQ-029/030).
 * Only flags and feature videos are exposed — never the ledger, actors or audit.
 */
export async function GET() {
  const { flags, videos } = await readFeatureCatalogue();
  return NextResponse.json(
    { flags, videos },
    { headers: { "Cache-Control": "public, max-age=20, s-maxage=20, stale-while-revalidate=60" } }
  );
}
