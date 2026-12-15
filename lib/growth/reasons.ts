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
