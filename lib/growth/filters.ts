/**
 * 3. Filters. Facts per hotel come from eBooking facilities, Nuitée amenities and the description text.
 * A fact is true, false, or unknown (null). A filter keeps only hotels where the fact is true, and it only shows
 * in a city when 80% of the city's hotels have a known value. Every option shows its count.
 */
import { G } from "./constants";

export const FILTERS = ["pool", "spa", "gym", "parking", "airportShuttle", "reception24h", "petsAllowed", "adultsOnly", "accessible", "kidsClub", "familyRooms", "workDesk", "beachfront", "noAlcohol", "halalFood"] as const;
export type FilterKey = (typeof FILTERS)[number];
export type Facts = Partial<Record<FilterKey, boolean | null>>;

// words in eBooking facility names, Nuitée amenities and descriptions (English, French, Turkish, Arabic transliteration kept out)
const WORDS: Record<FilterKey, RegExp> = {
  pool: /\b(swimming )?pool\b|piscine|havuz/i,
  spa: /\bspa\b|hammam|massage|wellness/i,
  gym: /\bgym\b|fitness/i,
  parking: /parking|car park|garage/i,
  airportShuttle: /airport (shuttle|transfer)/i,
  reception24h: /24[- ]?(hour|h) (front desk|reception)/i,
  petsAllowed: /pets? (allowed|welcome|friendly)|dogs? (allowed|welcome)/i,
  adultsOnly: /adults[- ]only/i,
  accessible: /wheelchair|accessible|disabled (access|guests)/i,
  kidsClub: /kids'? club|children'?s club|mini club/i,
  familyRooms: /family rooms?|connecting rooms?/i,
  workDesk: /\bdesk\b|work(space| area)/i,
  beachfront: /beach ?front|private beach|on the beach/i,
  noAlcohol: /alcohol[- ]free|no alcohol|dry hotel/i,
  halalFood: /\bhalal\b/i,
};
const NO: Partial<Record<FilterKey, RegExp>> = { petsAllowed: /no pets|pets (are )?not allowed/i, parking: /no parking/i };

/** Facts from free text. Structured facility flags, when present, override what text says. */
export function factsFromText(text: string, structured: Facts = {}): Facts {
  const out: Facts = {};
  for (const k of FILTERS) {
    if (structured[k] != null) { out[k] = structured[k]; continue; }
    if (NO[k]?.test(text)) out[k] = false;
    else if (WORDS[k].test(text)) out[k] = true;
    else out[k] = null;
  }
  return out;
}

/** Filters worth showing in this city, with how many hotels each would keep. */
export function visibleFilters(hotels: Facts[]): Array<{ key: FilterKey; count: number }> {
  if (!hotels.length) return [];
  return FILTERS.map((key) => ({ key, known: hotels.filter((h) => h[key] != null).length, count: hotels.filter((h) => h[key] === true).length }))
    .filter((f) => f.known / hotels.length >= G.FILTER_MIN_COVERAGE && f.count > 0)
    .map(({ key, count }) => ({ key, count }));
}

export const applyFilters = <T extends { facts: Facts }>(hotels: T[], chosen: FilterKey[]) => hotels.filter((h) => chosen.every((k) => h.facts[k] === true));

/** Twin or double, read from the room name (the most common check in complaint). */
export function bedType(roomName: string): "twin" | "double" | null {
  const n = roomName.toLowerCase();
  if (/\btwin\b|2 single|two single/.test(n)) return "twin";
  if (/\bdouble\b|\bking\b|\bqueen\b/.test(n)) return "double";
  return null;
}

/** Pets: the hotel's rule against the guest's pet. "request" means the hotel must confirm before we call it booked. */
export interface PetPolicy { allowed: "yes" | "on_request" | "no" | null; maxKg?: number; maxPets?: number; dogsOnly?: boolean }
export interface Pet { kind: "dog" | "cat" | "other"; kg: number; count: number }
export function petMatch(p: PetPolicy, pet: Pet): "yes" | "request" | "no" | "unknown" {
  if (p.allowed === "no") return "no";
  if (p.allowed == null) return "unknown";
  if (p.dogsOnly && pet.kind !== "dog") return "no";
  if (p.maxKg != null && pet.kg > p.maxKg) return "no";
  if (p.maxPets != null && pet.count > p.maxPets) return "no";
  return p.allowed === "yes" ? "yes" : "request";
}
export function petPolicyFromText(text: string): PetPolicy {
  const t = text.toLowerCase();
  if (/no pets|pets (are )?not allowed/.test(t)) return { allowed: "no" };
  const onRequest = /pets?[^.]{0,40}(on request|upon request|by arrangement)/.test(t);
  const yes = /pets? (are )?(allowed|welcome)|pet[- ]friendly|dogs? (are )?(allowed|welcome)/.test(t);
  if (!onRequest && !yes) return { allowed: null };
  const kg = t.match(/(?:up to|under|max(?:imum)?|less than)\s*(\d{1,2})\s*kg/);
  const n = t.match(/(?:max(?:imum)?|up to)\s*(\d)\s*(?:pets|dogs)/) ?? t.match(/\b(one|1)\s*(?:pet|dog) (?:per room|only)/);
  return { allowed: onRequest ? "on_request" : "yes", maxKg: kg ? Number(kg[1]) : undefined, maxPets: n ? (n[1] === "one" ? 1 : Number(n[1])) : undefined, dogsOnly: /dogs? only|only dogs/.test(t) || undefined };
}
