/**
 * 1. Book now, pay later. eBooking lets us pay by the cancellation deadline, so the guest pays nothing today.
 * We save the guest's card (Stripe SetupIntent, off session), book at eBooking on credit, charge the card 96, 72
 * and 48 hours before eBooking's deadline, and cancel for free at 36 hours if every charge failed.
 */
import { G, hoursBefore } from "./constants";

export interface PayLaterCheck {
  refundable: boolean; onRequest: boolean; supplierDeadline: Date; now: Date;
  price: number; unpaidExposure: number; creditAvailable: number; policyHasLock: boolean;
}
export type PayLaterReason = "ok" | "non_refundable" | "on_request" | "deadline_too_close" | "api_lock" | "credit_exposure";

export function payLaterEligible(c: PayLaterCheck): PayLaterReason {
  if (!c.refundable) return "non_refundable";
  if (c.onRequest) return "on_request";
  if (c.policyHasLock) return "api_lock";
  if (c.supplierDeadline.getTime() - c.now.getTime() < G.PAY_LATER_MIN_DAYS * 86_400_000) return "deadline_too_close";
  if (c.unpaidExposure + c.price > c.creditAvailable * G.PAY_LATER_MAX_EXPOSURE) return "credit_exposure";
  return "ok";
}

export interface PayLaterPlan { chargeAt: Date[]; cancelAt: Date }
export function payLaterPlan(supplierDeadline: Date): PayLaterPlan {
  return { chargeAt: G.PAY_LATER_CHARGE_BEFORE_H.map((h) => hoursBefore(supplierDeadline, h)), cancelAt: hoursBefore(supplierDeadline, G.AUTO_CANCEL_BUFFER_H) };
}

export type PayLaterState = { status: "unpaid" | "paid" | "canceled"; attempts: number; supplierDeadline: Date };
export type PayLaterAction = "charge" | "cancel" | "wait" | "none";

/** What the hourly job does for one booking. */
export function payLaterNext(s: PayLaterState, now: Date): PayLaterAction {
  if (s.status !== "unpaid") return "none";
  const plan = payLaterPlan(s.supplierDeadline);
  if (now >= plan.cancelAt) return "cancel";
  const due = plan.chargeAt.filter((d) => d <= now).length;
  return s.attempts < due ? "charge" : "wait";
}
