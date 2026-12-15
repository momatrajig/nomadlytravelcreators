/**
 * 6. Price alerts (Fox Watch). A guest watches a hotel and dates, optionally with a target price. The daily job
 * reads our price from the search cache and alerts once the price falls to the target or 5% under the last price
 * we told them, at most once a day. Never for a stay the guest already booked with us.
 */
import { G } from "./constants";

export interface Watch { target: number | null; lastNotifiedPrice: number; lastNotifiedAt: Date | null; checkIn: Date; alreadyBooked: boolean }

export function watchAlert(w: Watch, price: number, now: Date): boolean {
  if (w.alreadyBooked || now >= w.checkIn) return false;
  if (w.lastNotifiedAt && now.getTime() - w.lastNotifiedAt.getTime() < G.WATCH_COOLDOWN_H * 3_600_000) return false;
  if (w.target != null && price <= w.target) return true;
  return price <= w.lastNotifiedPrice * (1 - G.WATCH_MIN_DROP_PCT);
}
export const canAddWatch = (activeWatches: number) => activeWatches < G.WATCH_MAX_PER_USER;
