/**
 * 5. Return credit. After a completed stay the guest earns 2% of what they paid, capped at 25% of Nomadly's own
 * profit on that booking. It is spent on the next booking, never below that booking's floor, and expires after
 * 12 months. Nomadly funds it; the creator's commission is a share of what the guest pays after credit.
 */
import { G, floor2, r2 } from "./constants";

export function creditEarned(paid: number, nomadlyProfit: number): number {
  if (paid <= 0 || nomadlyProfit <= 0) return 0;
  return floor2(Math.min(paid * G.CREDIT_RATE, nomadlyProfit * G.CREDIT_MAX_SHARE_OF_PROFIT));
}

/** How much credit this booking can take without going under its floor. */
export function creditApplied(price: number, floor: number, balance: number): { applied: number; price: number } {
  const applied = floor2(Math.max(0, Math.min(balance, price - floor)));
  return { applied, price: r2(price - applied) };
}

export const creditExpires = (earnedAt: Date) => new Date(earnedAt.getTime() + G.CREDIT_EXPIRY_DAYS * 86_400_000);
