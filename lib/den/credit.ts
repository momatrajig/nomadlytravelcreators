/** Den credit balance from credit_ledger rows (earn, spend, expire). Earned credit expires after 365 days, oldest first. */
export interface CreditRow { amount: number; kind: "earn" | "spend" | "expire"; createdAt: Date; expiresAt: Date | null }

export function creditBalance(rows: CreditRow[], now = new Date()): { balance: number; expiringSoon: { amount: number; on: Date } | null; toExpire: number } {
  const earns = rows.filter((r) => r.kind === "earn").sort((a, b) => +a.createdAt - +b.createdAt).map((r) => ({ ...r, left: r.amount }));
  let used = rows.filter((r) => r.kind !== "earn").reduce((s, r) => s + Math.abs(r.amount), 0);
  for (const e of earns) { const take = Math.min(e.left, used); e.left -= take; used -= take; }   // spends use the oldest credit first
  let toExpire = 0, balance = 0; let soon: { amount: number; on: Date } | null = null;
  for (const e of earns) {
    if (e.left <= 0) continue;
    if (e.expiresAt && e.expiresAt <= now) { toExpire += e.left; continue; }
    balance += e.left;
    if (e.expiresAt && e.expiresAt.getTime() - now.getTime() <= 30 * 86_400_000 && !soon) soon = { amount: Math.round(e.left * 100) / 100, on: e.expiresAt };
  }
  return { balance: Math.round(balance * 100) / 100, expiringSoon: soon, toExpire: Math.round(toExpire * 100) / 100 };
}
