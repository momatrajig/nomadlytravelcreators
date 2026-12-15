/**
 * The Den: the free members club. Joining = signing in with a magic link (the same Supabase Auth creators use)
 * and a den_members row. Members see member prices (finalPrice(stay, true)), the Den deal, Den credit and Fox watch.
 * A creator who signs in is not a member until they join; the two roles never mix.
 */
export interface DenMember { userId: string; email: string; homeCountry: string | null; joinedStorefront: string | null; joinedCreatorId: string | null; marketingOk: boolean; joinedAt: Date }

export const isMember = (m: DenMember | null | undefined): m is DenMember => !!m;

/** What to store when a guest joins. The storefront they joined on keeps the creator's credit for later bookings. */
export function joinRow(user: { id: string; email: string }, ctx: { country?: string | null; storefront?: string | null; creatorId?: string | null; marketingOk?: boolean }, now = new Date()): DenMember {
  const email = (user.email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("A valid email is needed to join The Den");
  return { userId: user.id, email, homeCountry: ctx.country?.toUpperCase() ?? null, joinedStorefront: ctx.storefront ?? null, joinedCreatorId: ctx.creatorId ?? null, marketingOk: !!ctx.marketingOk, joinedAt: now };
}

/** The member price nudge a guest sees, only when the member price is really lower. */
export function memberNudge(guestPrice: number, memberPrice: number): number | null {
  const gap = Math.round((guestPrice - memberPrice) * 100) / 100;
  return gap >= 1 ? gap : null;
}
