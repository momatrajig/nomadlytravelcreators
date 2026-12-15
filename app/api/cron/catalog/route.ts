import { NextResponse } from "next/server";
import { runAndChain } from "@/lib/links/catalog-run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Daily safety net: restarts the catalog import chain if it ever stopped. Once everything is in, a run only reads progress. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("unauthorized", { status: 401 });
  return NextResponse.json({ ok: true, data: await runAndChain(new URL(req.url).origin) });
}
