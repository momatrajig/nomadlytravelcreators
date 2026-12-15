import { describe, expect, it } from "vitest";
import { reasonFit, showEvent, reasonLive, crossSellAllowed, warmAndDry, quietFromReviews, directFlightOk, visaEasy, PIN_PURPOSE } from "./reasons";

describe("Y reasons", () => {
  it("Y1 walk", () => expect([reasonFit("food", 10, "BB", []), reasonFit("food", 25, "BB", []), reasonFit("food", 40, "BB", []), reasonFit("food", null, "BB", [])]).toEqual([1, 0.8, 0.6, 0.6]));
  it("Y2 safari camp without full board", () => expect(reasonFit("nature_wildlife", 10, "BB", [])).toBe(0.7));
  it("Y3 fan tags add up to 0.2, capped at 1.2", () => expect(reasonFit("fans_conventions", 10, "RO", ["reception24h", "lateCheckout", "shuttle"])).toBe(1.15));
  it("Y4 trade only events hidden from fans", () => expect([showEvent("trade_only", false), showEvent("trade_only", true), showEvent("badge_sellout", false)]).toEqual([false, true, true]));
  it("Y5 launch bar", () => expect([reasonLive(30, 2), reasonLive(29, 5), reasonLive(80, 1)]).toEqual([true, false, false]));
  it("Y6 EU cross sell waits 24 hours; Lebanon and US always", () => expect([crossSellAllowed("DE", 3), crossSellAllowed("DE", 30), crossSellAllowed(null, 3), crossSellAllowed("LB", 1), crossSellAllowed("US", 1)]).toEqual([false, true, false, true, true]));
  it("Y7 weather", () => expect([warmAndDry({ highC: 28, rainyDays: 3 }), warmAndDry({ highC: 22, rainyDays: 3 }), warmAndDry(undefined)]).toEqual([true, false, false]));
  it("Y8 quiet needs 20 reviews, under 5% noisy", () => {
    expect(quietFromReviews(Array(10).fill("great"))).toBeNull();
    expect(quietFromReviews([...Array(20).fill("great stay"), "a bit noisy at night"])).toBe(true);
    expect(quietFromReviews([...Array(18).fill("great stay"), "noisy", "street noise"])).toBe(false);
  });
  it("Y9 direct flight under 4 hours", () => expect([directFlightOk([{ from: "BEY", to: "IST", minutes: 125 }], "BEY", "IST"), directFlightOk([{ from: "BEY", to: "LHR", minutes: 330 }], "BEY", "LHR")]).toEqual([true, false]));
  it("Y10 visa easy", () => expect([visaEasy("visa_free"), visaEasy("eta"), visaEasy("evisa"), visaEasy(undefined)]).toEqual([true, true, false, false]));
  it("Y11 stopover ranks by walk to the airport", () => expect(PIN_PURPOSE.stopover).toEqual({ pin: "airport", closeMin: 20 }));
});
