/**
 * Whole catalog import: every eBooking hotel, country by country, into hotel_directory.
 *
 * The supplier's hotel list filters by countryId and pages by 100. A run reads pages in parallel batches within a
 * time budget, saves progress per country, and the next run resumes where it stopped. Runs chain themselves
 * (app/api/admin/catalog) until every country is finished; a daily cron restarts the chain if it ever breaks.
 *
 * Guard: the run stops before the database passes CATALOG_MAX_MB, so the catalog can never fill the plan.
 */
import { ebc } from "@/lib/ebc/client";
import { db } from "@/lib/db";
import type { DirectoryCountry, DirectoryHotel } from "@/lib/db/types";
import { normName } from "./match";

const PARALLEL = 8;
const maxMb = () => Number(process.env.CATALOG_MAX_MB ?? 450);

export interface CatalogStatus { countries: number; finished: number; hotels: number; databaseMb: number; maxMb: number; done: boolean; stoppedFor: "budget" | "size" | "done" | null; current: string | null }

type ApiHotel = Awaited<ReturnType<ReturnType<typeof ebc>["hotelsPage"]>>["hotels"][number];
export const catalogRow = (h: ApiHotel, countryId: number): DirectoryHotel | null => {
  const cityId = Number(h.city?.id);
  if (!h.id || !h.name || !Number.isFinite(cityId) || cityId <= 0) return null; // a hotel with no city cannot be searched
  return { ebcId: Number(h.id), name: h.name, norm: normName(h.name), cityId, countryId, address: h.address ?? null, zip: h.zipCode ?? null, stars: h.stars ?? null, lat: h.geolocation?.latitude ?? null, lng: h.geolocation?.longitude ?? null };
};

/** The supplier's country list, loaded once into directory_countries. */
async function ensureCountries(): Promise<DirectoryCountry[]> {
  const have = await db().directoryCountries();
  if (have.length) return have;
  const c = ebc();
  const first = await c.countriesPage(1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.pages - 1) }, (_, i) => c.countriesPage(i + 2)));
  const rows: DirectoryCountry[] = [first, ...rest].flatMap((p) => p.countries).map((x) => ({ countryId: x.id, name: x.name, iso: x.iso ?? null, pages: 0, pagesDone: 0, total: 0, startedAt: null, finishedAt: null, error: null }));
  await db().saveDirectoryCountries(rows);
  return rows;
}

export async function catalogStatus(): Promise<CatalogStatus> {
  const cs = await db().directoryCountries();
  const mb = await db().databaseMb();
  const finished = cs.filter((c) => c.finishedAt).length;
  return { countries: cs.length, finished, hotels: cs.reduce((a, c) => a + Math.min(c.total, c.pagesDone * 100), 0), databaseMb: mb, maxMb: maxMb(), done: cs.length > 0 && finished === cs.length, stoppedFor: null, current: cs.find((c) => !c.finishedAt && c.pagesDone > 0)?.name ?? null };
}

/** One run: reads as many pages as fit in the budget. Safe to call again at any time; it resumes. */
export async function importCatalogStep(budgetMs = 240_000): Promise<CatalogStatus> {
  const started = Date.now();
  const c = ebc();
  const countries = await ensureCountries();
  let stoppedFor: CatalogStatus["stoppedFor"] = "done";
  for (const country of countries) {
    if (country.finishedAt) continue;
    if (Date.now() - started > budgetMs) { stoppedFor = "budget"; break; }
    if ((await db().databaseMb()) > maxMb()) { stoppedFor = "size"; break; }
    try {
      if (!country.pages) {
        const first = await c.hotelsPage({ countryId: country.countryId, page: 1, perPage: 100 });
        await db().saveDirectoryHotels(first.hotels.map((h) => catalogRow(h, country.countryId)).filter((r): r is DirectoryHotel => !!r));
        Object.assign(country, { pages: first.pages, total: first.total, pagesDone: 1, startedAt: new Date().toISOString(), error: null });
        if (first.total === 0 || first.pages <= 1) country.finishedAt = new Date().toISOString();
        await db().saveDirectoryCountries([country]);
      }
      while (!country.finishedAt && country.pagesDone < country.pages) {
        if (Date.now() - started > budgetMs) { stoppedFor = "budget"; break; }
        const batch = Array.from({ length: Math.min(PARALLEL, country.pages - country.pagesDone) }, (_, i) => country.pagesDone + 1 + i);
        const res = await Promise.all(batch.map((p) => c.hotelsPage({ countryId: country.countryId, page: p, perPage: 100 })));
        await db().saveDirectoryHotels(res.flatMap((r) => r.hotels.map((h) => catalogRow(h, country.countryId)).filter((r): r is DirectoryHotel => !!r)));
        country.pagesDone += batch.length;
        if (country.pagesDone >= country.pages) country.finishedAt = new Date().toISOString();
        await db().saveDirectoryCountries([country]);
      }
      if (stoppedFor === "budget") break;
    } catch (e) {
      // one country failing (rate limit after retries, a bad page) must not stop the world: note it, move on, retried next run
      country.error = String(e instanceof Error ? e.message : e).slice(0, 300);
      await db().saveDirectoryCountries([country]);
    }
  }
  const s = await catalogStatus();
  return { ...s, stoppedFor: s.done ? "done" : stoppedFor === "done" ? "budget" : stoppedFor };
}
