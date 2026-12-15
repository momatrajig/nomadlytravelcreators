import { createHash, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import { importCatalogStep, type CatalogStatus } from "./catalog";

/** Server to server proof for the self chaining runs: derived from a server only secret, never sent to a browser. */
export function chainKey(): string | null {
  const s = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_KEY;
  return s ? createHash("sha256").update(`${s}:catalog-chain`).digest("hex") : null;
}
export function isChainCall(header: string | null): boolean {
  const want = chainKey();
  if (!want || !header || header.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(header), Buffer.from(want));
}

const LOCK = "catalog:lock";

/** Runs one import step unless one is already running, then schedules the next step on the same deployment. */
export async function runAndChain(origin: string): Promise<CatalogStatus & { running?: boolean }> {
  if (await db().cacheGet<string>(LOCK).catch(() => null)) return { ...(await import("./catalog").then((m) => m.catalogStatus())), running: true };
  await db().cacheSet(LOCK, new Date().toISOString(), 290);
  let s: CatalogStatus;
  try { s = await importCatalogStep(240_000); }
  finally { await db().cacheSet(LOCK, "", 1).catch(() => undefined); }
  if (s.stoppedFor === "budget") {
    const key = chainKey();
    if (key) after(async () => {
      await new Promise((r) => setTimeout(r, 2_000)); // let the lock expire
      await fetch(`${origin}/api/admin/catalog?run=1`, { headers: { "x-catalog-chain": key }, cache: "no-store" }).catch((e) => console.error("catalog chain", e));
    });
  }
  return s;
}
