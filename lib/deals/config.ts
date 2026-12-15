/** Every number the deals engine uses. Change here only. Card fee constants come from lib/pricing/engine.ts. */
export const BEAT_PCT = 0.03;          // the cut under the cheapest OTA is 3% of its price
export const BEAT_MIN = 5;             // the cut is at least $5; the saving badge shows only from $5
export const BEAT_MAX = 100;           // the cut is at most $100
export const BEAT_CEILING = 0.35;      // never above cost + 35%
export const MIN_PROFIT_LOW = 6;       // minimum profit is never under $6
export const MIN_PROFIT_BUDGET_PCT = 0.12;
export const MIN_PROFIT = 20;          // never more than $20 on normal stays
export const MIN_PROFIT_PCT = 0.03;    // big stays: 3% of cost when that is more than $20

export const DEAL_MIN_SAVE = 0.15;     // a hotel enters a Deals row only at 15% saving or more
export const FLASH_TARGET_SAVE = 0.25; // flash aims at 25% under the cheapest OTA
export const FLASH_MIN_NET = 0.05;     // flash keeps at least 5% of cost after every fee
export const PUBLIC_MAX_SAVE = 0.2;    // guests never see a saving over 20%; deeper is members only
export const FLASH_WEEKLY_BUDGET = 500;
export const FLASH_HOURS = 72;
export const FLASH_COOLDOWN_DAYS = 30;
export const FLASH_HOLD_MINUTES = 30;
export const FLASH_MAX_LIVE = 8;
export const DEAL_OF_WEEK_MIN_RATING = 4.5;
export const OTA_MAX_AGE_HOURS = 6;
export const GATE_RATING = 4.3, GATE_REVIEWS = 150;               // stays from $100 a night
export const GATE_RATING_BUDGET = 4.1, GATE_REVIEWS_BUDGET = 400; // stays under $100 a night
export const TRIP_SCORE_MIN_REVIEWS = 30;
export const RECENT_KEEP = 20, RECENT_SHOW = 6;
export const NOMI_DAILY_CAP = 2000;
export const MAX_EXPERTS = 3;
export const EXPERT_CREDIT_DAYS = 30;

/** Channel costs as a share of the price the guest pays. */
export const CREATOR_PCT_MIN = 0.05, CREATOR_PCT_MAX = 0.07, CREATOR_PCT_DEFAULT = 0.05;
export const AWIN_PCT = 0.035;
export type Channel = { kind: "direct" } | { kind: "creator"; creatorPct: number; awin?: boolean };

/** channelPct for a booking. Throws if a creator rate is outside 5% to 7%. */
export function channelPct(ch: Channel): number {
  if (ch.kind === "direct") return 0;
  if (!(ch.creatorPct >= CREATOR_PCT_MIN - 1e-9 && ch.creatorPct <= CREATOR_PCT_MAX + 1e-9)) throw new RangeError(`creator rate ${ch.creatorPct} outside 0.05 to 0.07`);
  return ch.creatorPct + (ch.awin ? AWIN_PCT : 0);
}
