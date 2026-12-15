/**
 * 8. Alternatives in the same flow. While a guest looks at a hotel, show up to 4 other hotels, each chosen for one
 * clear reason it may suit them better: cheaper, better rated, breakfast included, or closer to what they came for.
 * Every card says its reason in numbers ("$42 cheaper, 4 min away"). One hotel never fills two slots.
 * Shown on the hotel page and when a rate fails; never on the checkout page, where it would only distract.
 */
export interface Stay {
  ebcId: number; name: string; stars: number | null; score: number | null; reviews: number | null;
  price: number; refundable: boolean; breakfast: boolean; walkMinToViewed: number; walkMinToPin: number | null;
}
export type AltKind = "cheaper" | "better_rated" | "breakfast" | "closer";
export interface Alt { kind: AltKind; stay: Stay; line: string }

const MAX_WALK = 30;              // within a 30 minute walk of the hotel being viewed
const MIN_SAVE = 0.08;            // cheaper means at least 8% cheaper
const MIN_SCORE_GAIN = 0.3;       // better rated means at least 0.3 points higher (out of 10), with 50+ reviews
const MAX_PRICE_UP = 0.1;         // better rated, breakfast and closer cost at most 10% more
const MIN_CLOSER_MIN = 5;         // closer means at least 5 minutes closer to the pinned place

const okClass = (v: Stay, c: Stay) => v.stars == null || c.stars == null || Math.abs(v.stars - c.stars) <= 1;
const $ = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function alternatives(viewed: Stay, pool: Stay[], pinName?: string): Alt[] {
  const near = pool.filter((c) => c.ebcId !== viewed.ebcId && c.walkMinToViewed <= MAX_WALK && okClass(viewed, c) && (!viewed.refundable || c.refundable));
  const used = new Set<number>();
  const out: Alt[] = [];
  const take = (kind: AltKind, list: Stay[], line: (s: Stay) => string) => {
    const s = list.find((x) => !used.has(x.ebcId));
    if (s) { used.add(s.ebcId); out.push({ kind, stay: s, line: line(s) }); }
  };
  const priceOk = (c: Stay) => c.price <= viewed.price * (1 + MAX_PRICE_UP);

  take("cheaper", near.filter((c) => c.price <= viewed.price * (1 - MIN_SAVE) && (c.score ?? 0) >= (viewed.score ?? 0) - 0.5).sort((a, b) => a.price - b.price),
    (s) => `${$(viewed.price - s.price)} cheaper, ${s.walkMinToViewed} min away`);
  take("better_rated", near.filter((c) => priceOk(c) && (c.reviews ?? 0) >= 50 && (c.score ?? 0) >= (viewed.score ?? 0) + MIN_SCORE_GAIN).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)),
    (s) => `Rated ${s.score!.toFixed(1)}${viewed.score != null ? ` vs ${viewed.score.toFixed(1)}` : ""}, ${s.price <= viewed.price ? `${$(viewed.price - s.price)} less` : `${$(s.price - viewed.price)} more`}`);
  if (!viewed.breakfast) take("breakfast", near.filter((c) => c.breakfast && priceOk(c)).sort((a, b) => a.price - b.price),
    (s) => `Breakfast included, ${s.price <= viewed.price ? `${$(viewed.price - s.price)} less` : `${$(s.price - viewed.price)} more`}`);
  if (pinName && viewed.walkMinToPin != null) take("closer", near.filter((c) => c.walkMinToPin != null && c.walkMinToPin <= viewed.walkMinToPin! - MIN_CLOSER_MIN && priceOk(c)).sort((a, b) => a.walkMinToPin! - b.walkMinToPin!),
    (s) => `${s.walkMinToPin} min walk to ${pinName} (this hotel: ${viewed.walkMinToPin})`);
  return out;
}
