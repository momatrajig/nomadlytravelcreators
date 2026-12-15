import { describe, expect, it } from "vitest";
import { channelPct } from "./config";
import { beatPrice, dialPrice, finalPrice, flashFloorFor, flashPrice, flashTarget, minProfit, ourProfit } from "./price";
import { dealScore, foxMatch, passesGates, type HotelDeal } from "./score";

const perks = { retail: 70, cost: 44 };
describe("M price ladder (cost 1000, OTA 1700)", () => {
  it("M1 no MSP: guest 1360, member 1350", () => {
    expect(finalPrice({ cost: 1000, ota: 1700 }, false).price).toBe(1360);
    expect(finalPrice({ cost: 1000, ota: 1700 }, true).price).toBe(1350);
    expect(ourProfit(1360, 1000)).toBe(320.26);
    expect(ourProfit(1350, 1000)).toBe(310.55);
  });
  it("M2 MSP 1500 holds for everyone", () => {
    expect(finalPrice({ cost: 1000, ota: 1700, minSell: 1500 }, false).price).toBe(1500);
    expect(finalPrice({ cost: 1000, ota: 1700, minSell: 1500 }, true).price).toBe(1500);
    expect(ourProfit(1500, 1000)).toBe(456.2);
  });
  it("M3 MSP 1700 with perk match: trip saving 70", () => {
    const r = finalPrice({ cost: 1000, ota: 1700, minSell: 1700, perks, perkMatchOn: true }, false);
    expect(r.price).toBe(1700); expect(r.perks?.saving).toBe(70); expect(r.profit).toBe(606.4);
  });
  it("M4 closed user group + own offer: guest 1500, member 1200", () => {
    const s = { cost: 1000, ota: 1700, minSell: 1500, closedUserGroupOk: true, offer: { mode: "margin" as const, value: 0.2 } };
    expect(finalPrice(s, false).price).toBe(1500);
    expect(finalPrice(s, true).price).toBe(1200);
    expect(ourProfit(1200, 1000)).toBe(164.9);
  });
});

describe("CH channels (creator at 7%)", () => {
  const cr = channelPct({ kind: "creator", creatorPct: 0.07 });
  const aw = channelPct({ kind: "creator", creatorPct: 0.07, awin: true });
  it("CH1 direct", () => { expect(beatPrice(1200, 2000).price).toBe(1620); expect(ourProfit(1620, 1200)).toBe(372.72); expect(flashPrice(1200, 2000).price).toBe(1500); expect(ourProfit(1500, 1200)).toBe(256.2); });
  it("CH2 creator", () => { expect(beatPrice(1200, 2000, cr).price).toBe(1620); expect(ourProfit(1620, 1200, cr)).toBe(259.32); expect(ourProfit(1500, 1200, cr)).toBe(151.2); });
  it("CH3 creator + Awin", () => { expect(ourProfit(1620, 1200, aw)).toBe(202.62); expect(ourProfit(1500, 1200, aw)).toBe(98.7); });
  it("CH4 OTA cheaper than our floor", () => { const b = beatPrice(500, 530, aw); expect(b.price).toBe(600.81); expect(b.cannotBeat).toBe(true); expect(flashPrice(500, 530, aw).eligible).toBe(false); });
  it("CH5 big stay flash floor", () => { expect(beatPrice(2000, 3200, aw).price).toBe(2700); expect(flashPrice(2000, 3200, aw).price).toBe(2425.29); expect(flashPrice(2000, 3200).price).toBe(2400); expect(ourProfit(2425.29, 2000, aw)).toBe(100); });
  it("CH6 creator rate above 7% is refused", () => { expect(() => channelPct({ kind: "creator", creatorPct: 0.08 })).toThrow(); });
  it("CH7 loop: profit never under minProfit, any cost, channel, sale or member", () => {
    for (const ch of [0, 0.05, 0.07, 0.085, 0.105]) for (let cost = 1; cost <= 20000; cost += cost < 200 ? 1 : 37) for (const k of [0.6, 1.05, 1.3, 2]) {
      const ota = Math.round(cost * k * 100) / 100;
      for (const m of [false, true]) for (const ft of [undefined, null, "floor", 0.2, 0.25] as const) {
        const r = finalPrice({ cost, ota, channelPct: ch, flashTarget: ft, dealOfWeek: true, offer: { mode: "fixed", value: 1 } }, m);
        expect(r.profit).toBeGreaterThanOrEqual(Math.min(minProfit(cost), cost * 0.05) - 0.01);
      }
      expect(ourProfit(flashFloorFor(cost, ch), cost, ch)).toBeGreaterThanOrEqual(Math.max(minProfit(cost), cost * 0.05) - 0.01);
    }
  });
});

describe("D dial and scoring", () => {
  it("D1 dial: peak none, last minute floor, gap 20%, else 25%", () => {
    expect(flashTarget({ daysToCheckIn: 30, trendScore: 85, occasionPeak: false, isGapNight: false })).toBeNull();
    expect(flashTarget({ daysToCheckIn: 5, trendScore: 40, occasionPeak: false, isGapNight: false })).toBe("floor");
    expect(flashTarget({ daysToCheckIn: 30, trendScore: 40, occasionPeak: false, isGapNight: true })).toBe(0.2);
    expect(flashTarget({ daysToCheckIn: 30, trendScore: 40, occasionPeak: false, isGapNight: false })).toBe(0.25);
    expect(dialPrice(1000, 1700, "floor").price).toBe(flashFloorFor(1000));
  });
  const h: HotelDeal = { nightlyPrice: 180, price: 1360, profit: 320, savePct: 0.2, googleRating: 4.6, googleReviews: 900, cityAvgRating: 4.3, otaAgeHours: 2, otaFrom: "price_checks", cannotBeat: false, onParityList: false, roomsAvailable: true, trendScore: 50, freeCancelDays: 10, tripScore: 9.2, tripReviews: 40, tier: 2 };
  it("D2 gates", () => { expect(passesGates(h)).toBe(true); expect(passesGates({ ...h, otaAgeHours: 7 })).toBe(false); expect(passesGates({ ...h, nightlyPrice: 80, googleReviews: 300 })).toBe(false); });
  it("D3 Fox Match lifts a fitting hotel, no input means 1.0", () => {
    expect(foxMatch(h, {})).toBeCloseTo(dealScore(h));
    expect(foxMatch(h, { tripType: "couple", tier: 2 })).toBeCloseTo(dealScore(h) * 1.3 * 1.3);
  });
});
