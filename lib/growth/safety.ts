/**
 * The one rule behind every feature: we never pay eBooking a cancellation fee.
 * The supplier deadline is the earliest moment any charge or lock starts. The guest's free cancellation ends
 * 48 hours earlier, and our own automatic cancels run at least 36 hours earlier.
 */
import { G, hoursBefore } from "./constants";

export interface Policy { type: string; date?: string; startDate?: string; charge?: { value: number; currency?: string } }

/** eBooking dates can come without a time zone: read them as UTC, then move them to the earliest zone on earth. */
export function supplierDate(s: string): Date {
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(s);
  const d = new Date(hasZone ? s : `${s.length <= 10 ? `${s}T00:00:00` : s}Z`);
  return hasZone ? d : hoursBefore(d, G.UNKNOWN_TZ_SHIFT_H);
}

/**
 * Earliest moment a cancellation costs money or stops being possible through the API.
 * standard or penalty with a charge above 0 -> charge starts; lock -> cannot cancel by API; limit -> cannot cancel at all.
 * When nothing costs money before check in, the check in day is the deadline.
 */
export function supplierDeadline(policies: Policy[] | undefined, checkIn: string): Date {
  let out = supplierDate(checkIn);
  for (const p of policies ?? []) {
    const when = p.date ?? p.startDate;
    if (!when) continue;
    const costs = (p.type === "standard" || p.type === "penalty") && (p.charge?.value ?? 0) > 0;
    const blocks = p.type === "lock" || p.type === "limit";
    if (costs || blocks) { const d = supplierDate(when); if (d < out) out = d; }
  }
  return out;
}

export const guestDeadline = (supplier: Date) => hoursBefore(supplier, G.GUEST_FREE_CANCEL_BUFFER_H);
export const autoCancelBy = (supplier: Date) => hoursBefore(supplier, G.AUTO_CANCEL_BUFFER_H);

/** True only when we can still cancel at eBooking for free, with the safety buffer. Check this right before every DELETE. */
export const canCancelFree = (supplier: Date, now: Date) => now < autoCancelBy(supplier);

/** A rate the guest can cancel for free today (what the card shows as "Free cancellation until ..."). */
export const guestCanCancelFree = (supplier: Date, now: Date) => now < guestDeadline(supplier);
