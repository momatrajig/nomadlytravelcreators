import { describe, expect, it } from "vitest";
import { creditBalance } from "./credit";
import { holdValid, nextFriday, pickDenDeal, pickFoxDrops, type DropCandidate } from "./drops";
import { isMember, joinRow, memberNudge } from "./members";
import { runWatches, type WatchRow } from "./watch";
import { finalPrice, ourProfit } from "../deals/price";

const now = new Date("2026-12-15T12:00:00Z"); // a Tuesday
const c = (o: Partial<DropCandidate>): DropCandidate => ({ ebcId: 1, city: "Vienna", checkIn: "2027-01-15", nights: 3, cost: 1000, ota: 1700, refundable: true, googleRating: 4.6, googleReviews: 900, bigChain: false, onParityList: false, foxMatch: 80, lastDropAt: null, ...o });

describe("DN The Den", () => {
  it("DN1 join stores a clean email and the storefront", () => {
    const m = joinRow({ id: "u1", email: " Anna@Mail.com " }, { country: "cz", storefront: "lukas" }, now);
    expect(m.email).toBe("anna@mail.com"); expect(m.homeCountry).toBe("CZ"); expect(isMember(m)).toBe(true); expect(isMember(null)).toBe(false);
    expect(() => joinRow({ id: "u2", email: "nope" }, {})).toThrow();
  });
  it("DN2 member nudge only when the member price is lower", () => {
    const g = finalPrice({ cost: 1000, ota: 1700 }, false).price, m = finalPrice({ cost: 1000, ota: 1700 }, true).price;
    expect(memberNudge(g, m)).toBe(10); expect(memberNudge(1500, 1500)).toBeNull();
  });
});

describe("FD Fox drop and Den deal", () => {
  it("FD1 best match first, one per city, max 8 live, refundable only, cooldown 30 days", () => {
    const list = [c({ ebcId: 1, foxMatch: 90 }), c({ ebcId: 2, foxMatch: 95 }), c({ ebcId: 3, city: "Prague", refundable: false }), c({ ebcId: 4, city: "Rome", lastDropAt: new Date("2026-12-01") }), c({ ebcId: 5, city: "Lisbon" })];
    const d = pickFoxDrops(list, 0, 0, now);
    expect(d.map((x) => x.ebcId)).toEqual([2, 5]);
    expect(d[0]!.endsAt.getTime() - d[0]!.startsAt.getTime()).toBe(72 * 3_600_000);
    expect(pickFoxDrops(list, 8, 0, now)).toEqual([]);
  });
  it("FD2 weekly budget of $500 is never passed, and every drop stays profitable on the costliest channel", () => {
    const list = Array.from({ length: 8 }, (_, i) => c({ ebcId: i, city: `C${i}`, cost: 2000, ota: 3200 }));
    const d = pickFoxDrops(list, 0, 0, now);
    expect(d.reduce((s, x) => s + x.givenUp, 0)).toBeLessThanOrEqual(500);
    for (const x of d) expect(ourProfit(x.price, 2000, 0.105)).toBeGreaterThan(0);
  });
  it("FD3 Den deal: 4.5+, no big chain, 25%+ saving, starts Friday 09:00 UTC, lasts 7 days", () => {
    const d = pickDenDeal([c({ ebcId: 1, bigChain: true, foxMatch: 99 }), c({ ebcId: 2, googleRating: 4.4 }), c({ ebcId: 3 })], now)!;
    expect(d.ebcId).toBe(3); expect(d.startsAt.toISOString()).toBe("2026-12-18T09:00:00.000Z");
    expect(d.endsAt.getTime() - d.startsAt.getTime()).toBe(7 * 86_400_000);
    expect(pickDenDeal([c({ ota: 1150 })], now)).toBeNull();
    expect(nextFriday(new Date("2026-12-18T10:00:00Z")).toISOString()).toBe("2026-12-25T09:00:00.000Z");
  });
  it("FD4 shown price held 30 minutes", () => {
    expect(holdValid(new Date("2026-12-15T12:00:00Z"), new Date("2026-12-15T12:29:00Z"))).toBe(true);
    expect(holdValid(new Date("2026-12-15T12:00:00Z"), new Date("2026-12-15T12:31:00Z"))).toBe(false);
  });
});

describe("CR Den credit", () => {
  it("CR1 spends oldest first, expired credit leaves the balance, warns 30 days ahead", () => {
    const r = creditBalance([
      { kind: "earn", amount: 20, createdAt: new Date("2025-12-01"), expiresAt: new Date("2026-12-01") },
      { kind: "earn", amount: 30, createdAt: new Date("2026-01-01"), expiresAt: new Date("2027-01-01") },
      { kind: "earn", amount: 25, createdAt: new Date("2026-06-01"), expiresAt: new Date("2027-06-01") },
      { kind: "spend", amount: -10, createdAt: new Date("2026-03-01"), expiresAt: null },
    ], now);
    expect(r.toExpire).toBe(10); expect(r.balance).toBe(55); expect(r.expiringSoon).toEqual({ amount: 30, on: new Date("2027-01-01") });
  });
});

describe("FW Fox watch job", () => {
  const w = (o: Partial<WatchRow>): WatchRow => ({ id: 1, userId: "u", ebcId: 9, target: null, lastNotifiedPrice: 1400, lastNotifiedAt: null, checkIn: new Date("2027-02-01"), alreadyBooked: false, consentAt: now, active: true, ...o });
  it("FW1 alerts on a 5% drop or at the target, closes booked, past and no consent watches", () => {
    const r = runWatches([w({ id: 1 }), w({ id: 2, alreadyBooked: true }), w({ id: 3, consentAt: null }), w({ id: 4, checkIn: new Date("2026-12-01") }), w({ id: 5, target: 1200 })], () => 1320, now);
    expect(r.alerts.map((a) => a.watchId)).toEqual([1, 5]);
    expect(runWatches([w({ target: 1200, lastNotifiedPrice: 1330 })], () => 1320, now).alerts).toEqual([]); expect(r.close).toEqual([2, 3, 4]);
  });
});
