/**
 * 9. Reasons (why the guest travels): one more fit in Fox Match. It changes ranking and wording, never price.
 * foxMatch = dealScore × tripFit × collectionFit × tasteFit × expertFit × reasonFit
 */
export const REASONS = ["food", "culture", "live_events", "fans_conventions", "nature_wildlife", "islands_water", "snow_ice", "wine"] as const;
export type Reason = (typeof REASONS)[number];
export type Access = "public" | "badge_sellout" | "trade_only" | "invite_only";

export interface ReasonNeeds { mealCodes?: string[]; tags?: string[] }
export const NEEDS: Partial<Record<Reason, ReasonNeeds>> = {
  nature_wildlife: { mealCodes: ["FB", "AI"] },                 // safari camps and jungle lodges
  islands_water: { mealCodes: ["HB", "FB", "AI"] },
  fans_conventions: { tags: ["reception24h", "lateCheckout", "shuttle"] },
  live_events: { tags: ["reception24h"] },
};

/** 0.6 to 1.2. avgWalkMin: average walk to the reason's pinned places (null: needs a ride). */
export function reasonFit(reason: Reason, avgWalkMin: number | null, mealCode: string, tags: string[]): number {
  let fit = avgWalkMin == null ? 0.6 : avgWalkMin <= 15 ? 1.0 : avgWalkMin <= 30 ? 0.8 : 0.6;
  const need = NEEDS[reason];
  if (need?.mealCodes && !need.mealCodes.includes(mealCode)) fit *= 0.7;
  const extra = (need?.tags ?? []).filter((t) => tags.includes(t)).length * 0.05;
  return Math.round(Math.min(1.2, Math.max(0.6 * 0.7, fit + Math.min(0.2, extra))) * 1000) / 1000;
}

/** A trade only event is never shown to a guest browsing as a fan; the hotels stay. */
export const showEvent = (access: Access, guestIsPro: boolean) => access !== "trade_only" || guestIsPro;

/** A reason goes live in a city only with 30+ bookable hotels and 2+ pinned places that have a source link. */
export const reasonLive = (bookableHotels: number, pinnedWithSource: number) => bookableHotels >= 30 && pinnedWithSource >= 2;

/**
 * PARKED (Mo, 15 Dec): Nomadly sells hotels and flights separately, never together. Kept, off by default.
 * EU guests: no flight offer within 24 hours of a hotel booking (and the other way round), so separate bookings
 * never become a "linked travel arrangement" under the EU Package Travel Directive.
 */
export const CROSS_SELL_EU = false;
const EU_EEA = new Set(["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO"]);
export function crossSellAllowed(guestCountryIso: string | null, hoursSinceOtherBooking: number | null): boolean {
  const eu = !guestCountryIso || EU_EEA.has(guestCountryIso.toUpperCase());   // unknown counts as EU
  if (!eu || CROSS_SELL_EU) return true;
  return hoursSinceOtherBooking == null || hoursSinceOtherBooking >= 24;
}

/**
 * Purposes: why this person needs a room (beside the 8 reasons). Each has its own pin or rule.
 * stopover -> the airport is the pin; pilgrimage -> the holy site is the pin (walk minutes); wedding -> the venue;
 * medical and study -> the hospital or campus, and longer stays; family_visit -> the family's area; pets -> petMatch.
 */
export const PURPOSES = ["milestone", "family_visit", "wedding", "stopover", "pilgrimage", "medical", "study", "sports_fan", "staycation", "with_pet"] as const;
export type Purpose = (typeof PURPOSES)[number];
export const MILESTONES = ["honeymoon", "anniversary", "birthday", "proposal", "babymoon", "bachelor", "bachelorette"] as const;
/** Purposes whose hotels rank by walk to one pinned place, and the longest walk that still counts as close. */
export const PIN_PURPOSE: Partial<Record<Purpose, { pin: string; closeMin: number }>> = {
  stopover: { pin: "airport", closeMin: 20 }, pilgrimage: { pin: "holy site", closeMin: 10 }, wedding: { pin: "venue", closeMin: 15 },
  medical: { pin: "hospital", closeMin: 15 }, study: { pin: "campus", closeMin: 20 }, sports_fan: { pin: "stadium", closeMin: 20 }, family_visit: { pin: "family area", closeMin: 20 },
};

/** Weather filter: "sunny and 25°C or more" from destinations.climate_by_month (avg high °C and rainy days). */
export const warmAndDry = (c: { highC: number; rainyDays: number } | undefined, minC = 25) => !!c && c.highC >= minC && c.rainyDays <= 8;

/** Quiet: from review text. Needs 20+ reviews; "noisy" mentions must be under 5%. */
export function quietFromReviews(texts: string[]): boolean | null {
  if (texts.length < 20) return null;
  const noisy = texts.filter((t) => /\b(noisy|noise|loud|thin walls|street noise|club next door)\b/i.test(t)).length;
  return noisy / texts.length < 0.05;
}

/** Direct flight from the guest's airport within maxHours. Routes come from our flight data (Duffel searches cached). */
export const directFlightOk = (routes: Array<{ from: string; to: string; minutes: number }>, from: string, to: string, maxHours = 4) =>
  routes.some((r) => r.from === from && r.to === to && r.minutes <= maxHours * 60);

/** Visa easy for the guest's passport. Data: a visa requirements table (passport x destination), refreshed monthly. */
export type VisaRule = "visa_free" | "visa_on_arrival" | "eta" | "evisa" | "visa_required";
export const visaEasy = (rule: VisaRule | undefined) => rule === "visa_free" || rule === "visa_on_arrival" || rule === "eta";
