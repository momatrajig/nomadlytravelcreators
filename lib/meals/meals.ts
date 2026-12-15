// Nomadly meal codes on top of any supplier. The supplier code is the ceiling: words can lower it or add detail, never raise it.
export type MealCode = 'RO' | 'SC' | 'BB' | 'HB' | 'FB' | 'AI' | 'UNK';
export type AiTier = 'soft' | 'standard' | 'ultra';
export type Incl = 'breakfast' | 'lunch' | 'dinner' | 'buffet' | 'snacks' | 'softDrinks' | 'localAlcohol' | 'importedAlcohol' | 'aLaCarte' | 'minibar' | 'allDay';
export interface Meals { code: MealCode; tier?: AiTier; alcoholFree?: boolean; hbMeal?: 'dinner' | 'lunch'; incl: Partial<Record<Incl, boolean>>; hotelText: string; conflict?: 'text_higher' | 'text_lower' | 'text_only' }

const RANK: Record<MealCode, number> = { UNK: 0, RO: 1, SC: 1, BB: 2, HB: 3, FB: 4, AI: 5 };
// eBooking (DCS Plus IRIX) boardBasis. RD = room description, board unknown.
export const FROM_EBC: Record<string, MealCode> = { RO: 'RO', SC: 'SC', BB: 'BB', HB: 'HB', FB: 'FB', AI: 'AI', RD: 'UNK' };
// OpenTravel MPT numbers, for any other supplier we add later
export const FROM_MPT: Record<number, MealCode> = { 1: 'AI', 2: 'FB', 3: 'BB', 4: 'BB', 5: 'BB', 6: 'BB', 7: 'BB', 8: 'RO', 10: 'FB', 11: 'BB', 12: 'HB', 13: 'UNK', 14: 'RO', 15: 'SC', 17: 'HB', 19: 'BB' };

// words in English, Turkish, German, French (Turkey, Egypt and Europe suppliers)
const WORDS: Array<[RegExp, MealCode]> = [
  [/all[\s-]?inclusive|\buai\b|her ?[şs]ey dahil|alles inklusive|tout compris|tout inclus/, 'AI'],
  [/full board|tam pansiyon|vollpension|pension compl[eè]te/, 'FB'],
  [/half board|yar[ıi]m pansiyon|halbpension|demi[\s-]pension|dinner,? bed and breakfast/, 'HB'],
  [/breakfast|kahvalt[ıi]|fr[üu]hst[üu]ck|petit[\s-]d[ée]jeuner|\bb ?& ?b\b/, 'BB'],
  [/room only|sadece oda|ohne verpflegung|logement seul|no meals/, 'RO'],
];
const NOT = '(?:not included|extra charge|at extra cost|paid separately|[üu]cretli|surcharge)';
const INCL: Array<[Incl, RegExp]> = [
  ['buffet', /buffet|a[cç][ıi]k b[üu]fe/], ['snacks', /snack/], ['softDrinks', /soft drinks?|juices?|alkols[üu]z/],
  ['localAlcohol', /local (alcoholic )?drinks|local alcohol|yerli/], ['importedAlcohol', /imported (alcoholic )?drinks|international drinks|yabanc[ıi] i[çc]ki/],
  ['aLaCarte', /[àa] la carte/], ['minibar', /minibar/], ['allDay', /24[\s-]?(h|hour|saat)/],
];

function said(t: string): MealCode | null { for (const [re, c] of WORDS) if (re.test(t)) return c; return null; }

export function resolveMeals(supplierCode: MealCode, hotelText = ''): Meals {
  const t = hotelText.toLowerCase();
  const s = said(t);
  const m: Meals = { code: supplierCode, incl: {}, hotelText };
  if (supplierCode === 'UNK') { if (s) m.conflict = 'text_only'; }          // never sell meals on words alone
  else if (s && RANK[s] < RANK[supplierCode]) { m.code = s; m.conflict = 'text_lower'; } // words promise less: show less
  else if (s && RANK[s] > RANK[supplierCode]) m.conflict = 'text_higher';    // words promise more: keep the code
  if (m.code === 'HB') m.hbMeal = /lunch|[öo]ğle|mittag|d[ée]jeuner(?! *\(?petit)/.test(t) && !/dinner|ak[şs]am|abend|d[îi]ner/.test(t) ? 'lunch' : /dinner|ak[şs]am|abend|d[îi]ner/.test(t) ? 'dinner' : undefined;
  if (m.code === 'AI') {
    m.tier = /ultra|\buai\b|imported|international drinks/.test(t) ? 'ultra' : /soft all|soft ai|light all/.test(t) ? 'soft' : 'standard';
    if (/alcohol[\s-]?free|no alcohol|non[\s-]?alcoholic|alkols[üu]z otel/.test(t)) m.alcoholFree = true;
    for (const [k, re] of INCL) {
      const hit = t.match(new RegExp(`(${re.source})[^.;]{0,40}`));
      if (hit) m.incl[k] = !new RegExp(NOT).test(hit[0]);
    }
    if (m.alcoholFree) { m.incl.localAlcohol = false; m.incl.importedAlcohol = false; }
  }
  return m;
}

export const hasBreakfast = (c: MealCode) => c === 'BB' || c === 'HB' || c === 'FB' || c === 'AI';

export function mealLine(m: Meals): string {
  switch (m.code) {
    case 'RO': return 'Room only';
    case 'SC': return 'Self catering, no meals';
    case 'BB': return 'Breakfast included';
    case 'HB': return m.hbMeal === 'lunch' ? 'Half board: breakfast and lunch' : m.hbMeal === 'dinner' ? 'Half board: breakfast and dinner' : 'Half board: breakfast and 1 main meal, usually dinner';
    case 'FB': return 'Full board: breakfast, lunch and dinner';
    case 'AI': return (m.tier === 'ultra' ? 'Ultra all inclusive' : m.tier === 'soft' ? 'Soft all inclusive' : 'All inclusive') + (m.alcoholFree ? ', alcohol free' : '');
    default: return m.hotelText ? `Meals: the hotel says "${m.hotelText}"` : 'Meals not confirmed, see room details';
  }
}
