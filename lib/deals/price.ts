/**
 * The price ladder. Every page asks finalPrice() for a price; nothing else may set one.
 * 1 cost, 2 normal (beatPrice), 3 one sale (own offer, Deal of the week, flash or dial, never stacked),
 * 4 the rate's minimum selling price, 5 guests never more than 20% under the OTA, 6 perk match.
 * The floor sits under everything: Nomadly keeps minProfit after card fee, creator and Awin on every channel.
 */
import { CARD_FEE_FIXED, CARD_FEE_RATE as CARD_FEE_PCT, DEFAULT_MARKUP, r2, readerPrice, type Money } from "../pricing/engine";
import { BEAT_CEILING, BEAT_MAX, BEAT_MIN, BEAT_PCT, DEAL_MIN_SAVE, FLASH_MIN_NET, FLASH_TARGET_SAVE, MIN_PROFIT, MIN_PROFIT_BUDGET_PCT, MIN_PROFIT_LOW, MIN_PROFIT_PCT, PUBLIC_MAX_SAVE } from "./config";

const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);
const up = (x: number) => Math.ceil(x * 100 - 1e-9) / 100;

export function minProfit(cost: Money): Money {
  return Math.max(MIN_PROFIT_LOW, Math.min(MIN_PROFIT, cost * MIN_PROFIT_BUDGET_PCT), cost * MIN_PROFIT_PCT);
}
/** Lowest price that keeps minProfit after card fee and channel costs. Rounded up to the cent. */
export function floorPriceFor(cost: Money, ch = 0): Money {
  return up((cost + minProfit(cost) + CARD_FEE_FIXED) / (1 - CARD_FEE_PCT - ch));
}
/** Lowest flash price: the floor, or 5% of cost kept after every fee, whichever is higher. */
export function flashFloorFor(cost: Money, ch = 0): Money {
  return Math.max(floorPriceFor(cost, ch), up((cost * (1 + FLASH_MIN_NET) + CARD_FEE_FIXED) / (1 - CARD_FEE_PCT - ch)));
}
/** What Nomadly keeps after card fee and channel costs. */
export function ourProfit(price: Money, cost: Money, ch = 0): Money {
  return r2(price - cost - (price * CARD_FEE_PCT + CARD_FEE_FIXED) - price * ch);
}

export type PriceReason = "no_ota" | "beat" | "floor" | "ceiling";
/** Normal price: cheapest OTA minus a small cut, between our floor and cost + 35%. */
export function beatPrice(cost: Money, ota: Money | null, ch = 0) {
  const floor = floorPriceFor(cost, ch);
  const ceiling = Math.max(readerPrice(cost, BEAT_CEILING), floor);
  if (ota == null) {
    const price = Math.max(readerPrice(cost, DEFAULT_MARKUP), floor);
    return { price, floor, badge: false, savePct: 0, cannotBeat: false, reason: "no_ota" as PriceReason };
  }
  const target = ota - clamp(ota * BEAT_PCT, BEAT_MIN, BEAT_MAX);
  const price = r2(clamp(target, floor, ceiling));
  const reason: PriceReason = target < floor ? "floor" : target > ceiling ? "ceiling" : "beat";
  const badge = ota - price >= BEAT_MIN;
  return { price, floor, badge, savePct: badge ? Math.round(((ota - price) / ota) * 100) : 0, cannotBeat: floor >= ota, reason };
}

function sale(cost: Money, ota: Money, raw: Money, ch: number) {
  const normal = beatPrice(cost, ota, ch).price;
  const ff = flashFloorFor(cost, ch);
  const price = Math.max(raw, ff);
  const eligible = price < normal && (ota - price) / ota >= DEAL_MIN_SAVE;
  return { price: eligible ? price : normal, eligible, clampedToFloor: raw < ff };
}
export const flashPrice = (cost: Money, ota: Money, ch = 0) => sale(cost, ota, r2(ota * (1 - FLASH_TARGET_SAVE)), ch);
/** Deal of the week: one hotel, members only, refundable rate, sells at the flash floor. */
export const dealOfWeekPrice = (cost: Money, ch = 0) => flashFloorFor(cost, ch);

export type FlashTarget = number | "floor" | null;
/** Deal dial: no flash on peak dates; last minute in a quiet city goes to the floor; gap nights 20%. */
export function flashTarget(s: { daysToCheckIn: number; trendScore: number; occasionPeak: boolean; isGapNight: boolean }): FlashTarget {
  if (s.occasionPeak || s.trendScore >= 80) return null;
  if (s.daysToCheckIn <= 7 && s.trendScore < 60) return "floor";
  if (s.isGapNight) return 0.2;
  return FLASH_TARGET_SAVE;
}
export function dialPrice(cost: Money, ota: Money, target: FlashTarget, ch = 0) {
  if (target == null) return { price: beatPrice(cost, ota, ch).price, eligible: false, clampedToFloor: false };
  return sale(cost, ota, target === "floor" ? 0 : r2(ota * (1 - target)), ch);
}
export type Offer = { mode: "margin" | "under_ota" | "fixed"; value: number };
/** Our own offer from the admin (6d). Never under the flash floor. */
export function offerPrice(cost: Money, ota: Money, o: Offer, ch = 0) {
  const raw = o.mode === "margin" ? r2(cost * (1 + o.value)) : o.mode === "under_ota" ? r2(ota * (1 - o.value)) : o.value;
  return sale(cost, ota, raw, ch);
}
/** Perk match: when we cannot beat the room price, include the ride and eSIM and beat the trip total. */
export function perkPrice(cost: Money, ota: Money, perksRetail: Money, perksCost: Money, ch = 0) {
  const gross = up(perksCost / (1 - CARD_FEE_PCT - ch));
  const floor = floorPriceFor(cost, ch);
  const ceiling = Math.max(readerPrice(cost, BEAT_CEILING), floor);
  const tripOta = ota + perksRetail;
  const price = r2(clamp(tripOta - clamp(tripOta * BEAT_PCT, BEAT_MIN, BEAT_MAX), floor + gross, ceiling + gross));
  return { price, saving: r2(tripOta - price), eligible: tripOta - price >= BEAT_MIN };
}

export interface Stay {
  cost: Money; ota: Money | null; channelPct?: number;
  offer?: Offer; dealOfWeek?: boolean; flashTarget?: FlashTarget;
  minSell?: Money | null; closedUserGroupOk?: boolean;
  perks?: { retail: Money; cost: Money } | null; perkMatchOn?: boolean;
}
/** The only function a page may call for a price. */
export function finalPrice(s: Stay, isMember: boolean) {
  const ch = s.channelPct ?? 0;
  const normal = beatPrice(s.cost, s.ota, ch).price;
  let price = normal;
  if (s.ota != null) {
    price = Math.min(
      normal,
      s.offer ? offerPrice(s.cost, s.ota, s.offer, ch).price : Infinity,
      s.dealOfWeek && isMember ? dealOfWeekPrice(s.cost, ch) : Infinity,
      s.flashTarget !== undefined ? dialPrice(s.cost, s.ota, s.flashTarget, ch).price : Infinity,
    );
  }
  if (!(isMember && s.closedUserGroupOk)) price = Math.max(price, s.minSell ?? 0);
  if (!isMember && s.ota != null) price = Math.max(price, r2(s.ota * (1 - PUBLIC_MAX_SAVE)));
  price = Math.max(price, floorPriceFor(s.cost, ch));
  const perks = s.perkMatchOn ? perkMatch(s, price, ch) : null;
  const shown = perks ? perks.price : price;
  return { price: shown, perks, saving: s.ota != null && !perks ? r2(Math.max(0, s.ota - shown)) : perks?.saving ?? 0, profit: ourProfit(shown, s.cost + (perks ? s.perks!.cost : 0), ch) };
}
function perkMatch(s: Stay, price: Money, ch: number) {
  if (s.ota == null || s.ota - price >= BEAT_MIN || !s.perks) return null;
  if (s.minSell && price === s.minSell) {
    return ourProfit(price, s.cost + s.perks.cost, ch) >= minProfit(s.cost) ? { price, saving: r2(s.ota + s.perks.retail - price) } : null;
  }
  const p = perkPrice(s.cost, s.ota, s.perks.retail, s.perks.cost, ch);
  return p.eligible ? { price: p.price, saving: p.saving } : null;
}
