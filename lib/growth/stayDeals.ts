/**
 * 7. Stay length deals: 7 nights or more, or booked 90 days or more ahead. The larger one applies, never both,
 * and the price never goes under the floor. Last minute stays use the deal dial (build sheet section 6c).
 */
import { G, ceil2 } from "./constants";

export function stayDeal(normal: number, floor: number, nights: number, daysToCheckIn: number): { price: number; kind: "long_stay" | "early" | null } {
  const long = nights >= G.LONG_STAY_NIGHTS ? G.LONG_STAY_SAVE : 0;
  const early = daysToCheckIn >= G.EARLY_BOOK_DAYS ? G.EARLY_BOOK_SAVE : 0;
  const save = Math.max(long, early);
  if (!save) return { price: normal, kind: null };
  const price = Math.max(floor, ceil2(normal * (1 - save)));
  if (price >= normal) return { price: normal, kind: null };
  return { price, kind: long >= early ? "long_stay" : "early" };
}
