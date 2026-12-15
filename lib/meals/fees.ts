// Fees the guest pays at the hotel, read in this order: taxes, extra services, remarks, description.
export interface HotelFee { name: string; amount?: number; currency?: string; per?: 'night' | 'person_night' | 'stay' | 'person'; kind: 'fee' | 'deposit'; source: 'taxes' | 'extraServices' | 'text'; hotelText?: string }
type Tax = { type: string; name: string; amount: number; currency: string; isIncluded: boolean; description?: string };
type Svc = { name: string; mandatory?: boolean; payableAtReception?: boolean; price?: { value: number; currency: string }; info?: string };
type Remark = { group: string; list: string[] };

const CUR: Record<string, string> = { '$': 'USD', '€': 'EUR', '£': 'GBP', usd: 'USD', eur: 'EUR', gbp: 'GBP', try: 'TRY', tl: 'TRY', egp: 'EGP', aed: 'AED' };
const MONEY = /(usd|eur|gbp|try|tl|egp|aed|\$|€|£)\s?(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s?(usd|eur|gbp|try|tl|egp|aed|\$|€|£)/i;
const FEE_WORDS = /city tax|tourist tax|resort fee|destination fee|accommodation tax|konaklama vergisi|kurtaxe|taxe de s[ée]jour|tourism fee|municipality fee|facility fee|amenity fee|gala dinner|pet fee|pet charge|cleaning fee for pets|mandatory|compulsory/i;

function perOf(s: string): HotelFee['per'] {
  if (/per person,? per night|per person per day|pppn|per guest per night/i.test(s)) return 'person_night';
  if (/per (room,? )?night|per day|nightly|\/ ?night/i.test(s)) return 'night';
  if (/per person|per guest|pp\b/i.test(s)) return 'person';
  return 'stay';
}

export function feesAtHotel(taxes: Tax[] = [], services: Svc[] = [], remarks: Remark[] = [], description = ''): HotelFee[] {
  const out: HotelFee[] = [];
  for (const t of taxes) if (!t.isIncluded) out.push({ name: t.name, amount: t.amount, currency: t.currency, per: perOf(t.description ?? ''), kind: 'fee', source: 'taxes' });
  for (const s of services) if (s.mandatory && s.payableAtReception) out.push({ name: s.name, amount: s.price?.value, currency: s.price?.currency, per: perOf(`${s.name} ${s.info ?? ''}`), kind: 'fee', source: 'extraServices' });
  const lines = [...remarks.filter((r) => r.group === 'CATEGORY_TAXES_FEES' || r.group === 'CATEGORY_ESSENTIAL_INFORMATION').flatMap((r) => r.list), ...description.split(/(?<=[.!?])\s+|\n/)];
  for (const raw of lines) {
    const s = raw.trim(); if (!s) continue;
    const deposit = /deposit/i.test(s) && /refundable|returned|refunded/i.test(s);
    if (!deposit && !FEE_WORDS.test(s)) continue;
    if (/included in the (room )?(rate|price)|already included/i.test(s)) continue;
    const m = s.match(MONEY);
    const amount = m ? Number((m[2] ?? m[3])!.replace(',', '.')) : undefined;
    const currency = m ? CUR[(m[1] ?? m[4])!.toLowerCase()] : undefined;
    const name = deposit ? 'Refundable deposit' : (s.match(FEE_WORDS)?.[0] ?? 'Fee').replace(/^\w/, (c) => c.toUpperCase());
    if (out.some((f) => f.name.toLowerCase() === name.toLowerCase() && f.amount === amount)) continue; // same fee from two places
    out.push({ name, amount, currency, per: perOf(s), kind: deposit ? 'deposit' : 'fee', source: 'text', hotelText: s });
  }
  return out;
}

/** Total the guest will pay at the hotel, or null when any fee has no amount (then we show the hotel's words). */
export function hotelFeesTotal(fees: HotelFee[], nights: number, guests: number): number | null {
  let sum = 0;
  for (const f of fees.filter((x) => x.kind === 'fee')) {
    if (f.amount == null) return null;
    sum += f.amount * (f.per === 'night' ? nights : f.per === 'person_night' ? nights * guests : f.per === 'person' ? guests : 1);
  }
  return Math.round(sum * 100) / 100;
}
