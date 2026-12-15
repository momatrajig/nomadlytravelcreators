/** Gates, DealScore and Fox Match. A hotel must pass the gates before it is scored. */
import { DEAL_MIN_SAVE, GATE_RATING, GATE_RATING_BUDGET, GATE_REVIEWS, GATE_REVIEWS_BUDGET, OTA_MAX_AGE_HOURS, TRIP_SCORE_MIN_REVIEWS } from "./config";

const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);

export interface HotelDeal {
  nightlyPrice: number; price: number; profit: number; savePct: number;
  googleRating: number; googleReviews: number; cityAvgRating: number;
  otaAgeHours: number; otaFrom: "price_checks" | "ota_nightly"; cannotBeat: boolean; onParityList: boolean; roomsAvailable: boolean;
  trendScore: number; freeCancelDays: number | null;
  tripScore?: number | null; tripReviews?: number | null;          // score from guests of the reader's trip type
  anchorInsideRule?: boolean | null;                                // collection anchor inside the walk rule
  tier?: number | null; expertPick?: boolean; expertStyle?: boolean;
}
export interface Reader { tripType?: string | null; collection?: string | null; tier?: number | null; expert?: string | null; reasonFit?: number }

export function passesGates(h: HotelDeal): boolean {
  const budget = h.nightlyPrice < 100;
  const ratingOk = budget ? h.googleRating >= GATE_RATING_BUDGET && h.googleReviews >= GATE_REVIEWS_BUDGET : h.googleRating >= GATE_RATING && h.googleReviews >= GATE_REVIEWS;
  return ratingOk && h.savePct >= DEAL_MIN_SAVE && h.otaAgeHours < OTA_MAX_AGE_HOURS && h.otaFrom === "price_checks"
    && !h.cannotBeat && !h.onParityList && h.roomsAvailable;
}
/** 0 to 100: saving 30, quality 25 (Bayesian rating), demand 20, margin 15, terms 10. */
export function dealScore(h: HotelDeal): number {
  const saving = (30 * Math.min(h.savePct, 0.35)) / 0.35;
  const B = (h.googleReviews * h.googleRating + 200 * h.cityAvgRating) / (h.googleReviews + 200);
  const quality = 25 * clamp((B - 4.0) / 0.8, 0, 1);
  const demand = (20 * h.trendScore) / 100;
  const margin = h.price > 0 ? (15 * Math.min(h.profit / h.price, 0.2)) / 0.2 : 0;
  const terms = h.freeCancelDays == null ? 0 : h.freeCancelDays >= 7 ? 10 : 5;
  return saving + quality + demand + margin + terms;
}
// Each fit is 1.0 when the reader gave no input. A hotel that fails a must pass rule is left out of the row, not scored low.
export function tripFit(h: HotelDeal, r: Reader): number {
  if (!r.tripType || h.tripScore == null || (h.tripReviews ?? 0) < TRIP_SCORE_MIN_REVIEWS) return 1;
  return h.tripScore >= 9 ? 1.3 : h.tripScore >= 8.6 ? 1.15 : 1;
}
export const collectionFit = (h: HotelDeal, r: Reader) => (r.collection && h.anchorInsideRule ? 1.3 : 1);
export function tasteFit(h: HotelDeal, r: Reader): number {
  if (r.tier == null || h.tier == null) return 1;
  const d = h.tier - r.tier;
  if (d === 0) return 1.3;
  if (d === 1) return h.savePct >= 0.2 ? 1.2 : 0.9;
  if (d === -1) return 0.8;
  return 0.7;
}
export const expertFit = (h: HotelDeal, r: Reader) => (!r.expert ? 1 : h.expertPick ? 1.3 : h.expertStyle ? 1.15 : 1);
/** reasonFit comes from lib/growth/reasons.ts (0.6 to 1.2), 1 when no reason is known. */
export const foxMatch = (h: HotelDeal, r: Reader) => dealScore(h) * tripFit(h, r) * collectionFit(h, r) * tasteFit(h, r) * expertFit(h, r) * (r.reasonFit ?? 1);

export interface CitySignals { events7d: number; priorWeeklyAvg: number; trends7dAvg: number; trends28dAvg: number; shareOtaUp10pct14d: number }
/** 0 to 100. Trending when 60 or more and the city has 3 or more gated deals. */
export function cityTrendScore(c: CitySignals): number {
  const m1 = (c.events7d + 10) / (c.priorWeeklyAvg + 10);
  const m2 = c.trends28dAvg > 0 ? c.trends7dAvg / c.trends28dAvg : 1;
  const m3 = 1 + c.shareOtaUp10pct14d;
  const w1 = 0.6 * Math.min(1, c.events7d / 500);
  const w2 = (1 - w1) * 0.7, w3 = (1 - w1) * 0.3;
  return 100 * clamp((w1 * m1 + w2 * m2 + w3 * m3 - 0.8) / 0.8, 0, 1);
}
/** Keep the top 30 per city. */
export const landmarkScore = (rating: number, reviews: number) => rating * Math.log10(Math.max(reviews, 1));
