import { describe, expect, it } from "vitest";
import { FROM_EBC, hasBreakfast, mealLine, resolveMeals as r } from "./meals";
import { feesAtHotel as F, hotelFeesTotal as T } from "./fees";

describe("meal codes", () => {
  it("ML1 ultra all inclusive with its inclusions", () => {
    const m = r("AI", "Ultra All Inclusive: open buffet, imported drinks, 24h snack bar, à la carte restaurants at extra charge");
    expect(mealLine(m)).toBe("Ultra all inclusive");
    expect(m.incl).toEqual({ buffet: true, snacks: true, importedAlcohol: true, aLaCarte: false, allDay: true });
  });
  it("ML2 alcohol free all inclusive", () => {
    const m = r("AI", "All inclusive, alcohol free hotel, soft drinks and juices");
    expect(mealLine(m)).toBe("All inclusive, alcohol free");
    expect(m.incl.localAlcohol).toBe(false);
  });
  it("ML3 words never raise the code", () => { const m = r("BB", "Half board"); expect([mealLine(m), m.conflict]).toEqual(["Breakfast included", "text_higher"]); });
  it("ML4 words can lower the code", () => { const m = r("AI", "Breakfast only"); expect([m.code, m.conflict]).toEqual(["BB", "text_lower"]); });
  it("ML5 unknown board is never sold as breakfast", () => {
    const m = r(FROM_EBC.RD!, "Breakfast included");
    expect(mealLine(m)).toBe('Meals: the hotel says "Breakfast included"');
    expect(hasBreakfast(m.code)).toBe(false);
  });
  it("ML6 missing board", () => expect(mealLine(r("UNK"))).toBe("Meals not confirmed, see room details"));
  it("ML7 half board with lunch", () => expect(mealLine(r("HB", "Half board (breakfast and lunch)"))).toBe("Half board: breakfast and lunch"));
  it("ML9 self catering and unknown have no breakfast", () => expect([hasBreakfast("SC"), hasBreakfast("UNK"), hasBreakfast("HB")]).toEqual([false, false, true]));
});

describe("fees at the hotel", () => {
  it("FE1 resort fee from taxes", () => { const f = F([{ type: "resort", name: "Resort fee", amount: 35, currency: "USD", isIncluded: false, description: "per night" }]); expect(T(f, 3, 2)).toBe(105); });
  it("FE2 included tax is no fee", () => expect(F([{ type: "general", name: "VAT", amount: 40, currency: "EUR", isIncluded: true }])).toEqual([]));
  it("FE3 city tax from remarks", () => { const f = F([], [], [{ group: "CATEGORY_TAXES_FEES", list: ["City tax EUR 3.50 per person per night, paid at the hotel."] }]); expect([f[0]!.currency, T(f, 3, 2)]).toEqual(["EUR", 21]); });
  it("FE4 fee with no amount", () => { const f = F([], [], [], "A resort fee applies and is paid at check in."); expect([f.length, T(f, 3, 2)]).toEqual([1, null]); });
  it("FE6 deposit adds nothing", () => { const f = F([], [], [], "A refundable deposit of USD 100 is required at check in."); expect([f[0]!.kind, T(f, 3, 2)]).toEqual(["deposit", 0]); });
  it("FE7 mandatory gala dinner", () => { const f = F([], [{ name: "Gala dinner 31 Dec", mandatory: true, payableAtReception: true, price: { value: 120, currency: "EUR" }, info: "per person" }]); expect(T(f, 3, 2)).toBe(240); });
  it("FE9 pet fee", () => { const f = F([], [], [], "Pet fee EUR 25 per night, paid at the hotel."); expect([f[0]!.name, T(f, 3, 2)]).toEqual(["Pet fee", 75]); });
  it("FE8 included accommodation tax", () => expect(F([], [], [], "Konaklama vergisi 2% is included in the room rate.")).toEqual([]));
});
