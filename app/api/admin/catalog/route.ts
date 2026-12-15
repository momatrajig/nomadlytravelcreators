import { NextResponse, type NextRequest } from "next/server";
import { isAdminToken } from "@/lib/admin";
import { catalogStatus } from "@/lib/links/catalog";
import { isChainCall, runAndChain } from "@/lib/links/catalog-run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Whole eBooking catalog import.
 *   GET ?token=...          progress: countries finished, hotels stored, database size against the cap
 *   GET ?token=...&run=1    start (or resume) the import; it keeps running by itself until every country is done
 */
export async function GET(req: NextRequest) {
  const chain = isChainCall(req.headers.get("x-catalog-chain"));
  if (!chain && !isAdminToken(req.headers.get("x-admin-token") ?? req.nextUrl.searchParams.get("token"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  try {
    const data = req.nextUrl.searchParams.get("run") ? await runAndChain(req.nextUrl.origin) : await catalogStatus();
    return NextResponse.json({ ok: true, data }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e instanceof Error ? e.message : e).slice(0, 300) }, { status: 502 });
  }
}
