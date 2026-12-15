/**
 * 2. Margin rebooking (silent). When the same room, meals and terms get cheaper at eBooking before the free
 * cancellation deadline, we book the new rate, then cancel the old one for free. The guest keeps the same room,
 * dates, price and conditions; Nomadly keeps the difference. The creator's commission does not change (it is a
 * share of what the guest paid).
 */
import { G, r2 } from "./constants";
import { canCancelFree } from "./safety";

export interface Held { roomKey: string; meal: string; occupancyKey: string; net: number; supplierDeadline: Date; checkIn: Date; rebooks: number }
export interface Offer { roomKey: string; meal: string; occupancyKey: string; net: number; refundable: boolean; onRequest: boolean; supplierDeadline: Date }
export type RebookReason = "ok" | "different_room" | "not_refundable" | "on_request" | "less_flexible" | "too_late" | "too_close_to_checkin" | "too_many" | "gain_too_small";

export const roomKey = (name: string) => name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();

export function rebookCheck(h: Held, o: Offer, now: Date): { reason: RebookReason; gain: number } {
  const gain = r2(h.net - o.net);
  const no = (reason: RebookReason) => ({ reason, gain });
  if (o.roomKey !== h.roomKey || o.meal !== h.meal || o.occupancyKey !== h.occupancyKey) return no("different_room");
  if (!o.refundable) return no("not_refundable");
  if (o.onRequest) return no("on_request");
  if (o.supplierDeadline < h.supplierDeadline) return no("less_flexible");          // never trade flexibility for margin
  if (!canCancelFree(h.supplierDeadline, now)) return no("too_late");
  if (h.checkIn.getTime() - now.getTime() < G.REBOOK_STOP_BEFORE_CHECKIN_H * 3_600_000) return no("too_close_to_checkin");
  if (h.rebooks >= G.REBOOK_MAX_PER_BOOKING) return no("too_many");
  if (gain < Math.max(G.REBOOK_MIN_GAIN_ABS, h.net * G.REBOOK_MIN_GAIN_PCT)) return no("gain_too_small");
  return { reason: "ok", gain };
}

/**
 * Defensive match (optional, DEFENSIVE_MATCH): only when the guest could find it cheaper themselves.
 * If a big site's public price falls more than $20 under what the guest paid while they can still cancel for free,
 * the guest would cancel and rebook elsewhere and we would lose the whole booking. Then we refund the difference,
 * paid out of the rebooking gain only, and tell them. Otherwise Nomadly keeps the whole gain.
 */
export const DEFENSIVE_MATCH = true;
export function defensiveRefund(paid: number, otaPublicNow: number | null, gain: number, guestCanStillCancel: boolean): number {
  if (!DEFENSIVE_MATCH || !guestCanStillCancel || otaPublicNow == null || gain <= 0) return 0;
  if (otaPublicNow >= paid - 20) return 0;
  return r2(Math.min(gain, paid - otaPublicNow));
}
