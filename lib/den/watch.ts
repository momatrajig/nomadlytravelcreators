/** Fox watch job: for each active watch, read today's member price and decide who gets an alert. */
import { canAddWatch, watchAlert, type Watch } from "../growth/watch";

export interface WatchRow extends Watch { id: number; userId: string; ebcId: number; consentAt: Date | null; active: boolean }
export interface Alert { watchId: number; userId: string; ebcId: number; price: number }

export function runWatches(rows: WatchRow[], priceOf: (w: WatchRow) => number | null, now = new Date()): { alerts: Alert[]; close: number[] } {
  const alerts: Alert[] = []; const close: number[] = [];
  for (const w of rows) {
    if (!w.active) continue;
    if (!w.consentAt) { close.push(w.id); continue; }              // never message without consent
    if (w.alreadyBooked || now >= w.checkIn) { close.push(w.id); continue; }
    const p = priceOf(w);
    if (p != null && watchAlert(w, p, now)) alerts.push({ watchId: w.id, userId: w.userId, ebcId: w.ebcId, price: p });
  }
  return { alerts, close };
}
export { canAddWatch };
