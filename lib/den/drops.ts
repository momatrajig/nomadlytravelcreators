/**
 * Fox drop (72 h flash deal) and the Den deal (one hotel a week, members only, new every Friday).
 * Both use refundable rates only, honour the shown price for 30 minutes, and spend from one weekly budget
 * of given up profit. A hotel cannot drop again for 30 days.
 */
import { DEAL_MIN_SAVE, DEAL_OF_WEEK_MIN_RATING, FLASH_COOLDOWN_DAYS, FLASH_HOURS, FLASH_MAX_LIVE, FLASH_WEEKLY_BUDGET } from "../deals/config";
import { beatPrice, dealOfWeekPrice, flashPrice, ourProfit } from "../deals/price";

export interface DropCandidate {
  ebcId: number; city: string; checkIn: string; nights: number;
  cost: number; ota: number; refundable: boolean; googleRating: number; googleReviews: number;
  bigChain: boolean; onParityList: boolean; foxMatch: number; lastDropAt: Date | null;
}
export interface Drop { ebcId: number; checkIn: string; nights: number; kind: "fox_drop" | "den_deal"; price: number; givenUp: number; startsAt: Date; endsAt: Date }

/** Highest channel cost a booking can carry: creator at 7% plus Awin. Drops are priced so every channel stays profitable. */
const WORST_CH = 0.07 + 0.035;
const DAY = 86_400_000;

function common(c: DropCandidate, now: Date) {
  return c.refundable && !c.onParityList && (!c.lastDropAt || now.getTime() - c.lastDropAt.getTime() >= FLASH_COOLDOWN_DAYS * DAY);
}

/** Fox drops to start now: best Fox Match first, at most FLASH_MAX_LIVE live, inside the weekly budget. */
export function pickFoxDrops(cands: DropCandidate[], live: number, spentThisWeek: number, now = new Date()): Drop[] {
  const out: Drop[] = []; let budget = FLASH_WEEKLY_BUDGET - spentThisWeek; const cities = new Set<string>();
  for (const c of [...cands].sort((a, b) => b.foxMatch - a.foxMatch)) {
    if (live + out.length >= FLASH_MAX_LIVE) break;
    if (!common(c, now) || cities.has(c.city)) continue;        // one drop per city at a time
    const f = flashPrice(c.cost, c.ota, WORST_CH);
    if (!f.eligible) continue;
    const givenUp = Math.round((beatPrice(c.cost, c.ota, WORST_CH).price - f.price) * 100) / 100;
    if (givenUp > budget) continue;
    budget -= givenUp; cities.add(c.city);
    out.push({ ebcId: c.ebcId, checkIn: c.checkIn, nights: c.nights, kind: "fox_drop", price: f.price, givenUp, startsAt: now, endsAt: new Date(now.getTime() + FLASH_HOURS * 3_600_000) });
  }
  return out;
}

/** Next Friday 09:00 UTC on or after now. */
export function nextFriday(now: Date): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 9));
  const add = (5 - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + add);
  if (d <= now) d.setUTCDate(d.getUTCDate() + 7);
  return d;
}

/** The Den deal: rated 4.5+, 400+ reviews, no big chain, 25% or more under other sites on the costliest channel. */
export function pickDenDeal(cands: DropCandidate[], now = new Date()): Drop | null {
  const ok = cands.filter((c) => common(c, now) && !c.bigChain && c.googleRating >= DEAL_OF_WEEK_MIN_RATING && c.googleReviews >= 400)
    .map((c) => ({ c, price: dealOfWeekPrice(c.cost, WORST_CH) }))
    .filter(({ c, price }) => (c.ota - price) / c.ota >= Math.max(0.25, DEAL_MIN_SAVE) && ourProfit(price, c.cost, WORST_CH) > 0)
    .sort((a, b) => b.c.foxMatch - a.c.foxMatch);
  if (!ok.length) return null;
  const { c, price } = ok[0]!;
  const startsAt = nextFriday(now);   // chosen during the week, goes live on Friday 09:00 UTC
  return { ebcId: c.ebcId, checkIn: c.checkIn, nights: c.nights, kind: "den_deal", price, givenUp: Math.round((beatPrice(c.cost, c.ota, WORST_CH).price - price) * 100) / 100, startsAt, endsAt: new Date(startsAt.getTime() + 7 * DAY) };
}

/** A price shown to a guest is honoured for 30 minutes, even if the drop ends meanwhile. */
export const holdValid = (shownAt: Date, now: Date, minutes = 30) => now.getTime() - shownAt.getTime() <= minutes * 60_000;
