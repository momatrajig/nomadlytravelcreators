import { describe, expect, it } from "vitest";
import { supplierDeadline, guestDeadline, canCancelFree, supplierDate } from "./safety";
import { payLaterEligible, payLaterNext, payLaterPlan } from "./payLater";
import { rebookCheck, roomKey, defensiveRefund } from "./rebook";
import { factsFromText, visibleFilters, applyFilters, bedType, petMatch, petPolicyFromText } from "./filters";
import { packageQuote, packagesAllowed } from "./packages";
import { creditEarned, creditApplied } from "./credit";
import { watchAlert } from "./watch";
import { stayDeal } from "./stayDeals";

const D = (s: string) => new Date(s);

describe("S safety: never pay a cancellation fee", () => {
  it("S1 earliest charge wins; a date without zone moves 14 hours earlier", () => {
    const d = supplierDeadline([{ type: "standard", date: "2027-03-10T12:00:00", charge: { value: 0 } }, { type: "standard", date: "2027-03-08T12:00:00", charge: { value: 120 } }], "2027-03-15");
    expect(d.toISOString()).toBe("2027-03-07T22:00:00.000Z");
  });
  it("S2 a lock (no cancel by API) counts as the deadline", () => {
    expect(supplierDeadline([{ type: "lock", date: "2027-03-05T00:00:00Z" }], "2027-03-15").toISOString()).toBe("2027-03-05T00:00:00.000Z");
  });
  it("S3 no charge at all: check in day is the deadline", () => {
    expect(supplierDeadline([], "2027-03-15").toISOString()).toBe(supplierDate("2027-03-15").toISOString());
  });
  it("S4 guest free cancel ends 48h earlier; our auto cancel stops 36h earlier", () => {
    const s = D("2027-03-10T00:00:00Z");
    expect(guestDeadline(s).toISOString()).toBe("2027-03-08T00:00:00.000Z");
    expect(canCancelFree(s, D("2027-03-08T11:59:00Z"))).toBe(true);
    expect(canCancelFree(s, D("2027-03-08T12:00:00Z"))).toBe(false);
  });
});

describe("P pay later", () => {
  const base = { refundable: true, onRequest: false, supplierDeadline: D("2027-03-20T00:00:00Z"), now: D("2027-03-01T00:00:00Z"), price: 800, unpaidExposure: 1000, creditAvailable: 10000, policyHasLock: false };
  it("P1 eligible", () => expect(payLaterEligible(base)).toBe("ok"));
  it("P2 deadline under 7 days", () => expect(payLaterEligible({ ...base, supplierDeadline: D("2027-03-07T00:00:00Z") })).toBe("deadline_too_close"));
  it("P3 exposure cap 30% of credit", () => expect(payLaterEligible({ ...base, unpaidExposure: 2300 })).toBe("credit_exposure"));
  it("P4 non refundable and on request never", () => { expect(payLaterEligible({ ...base, refundable: false })).toBe("non_refundable"); expect(payLaterEligible({ ...base, onRequest: true })).toBe("on_request"); });
  it("P5 charge at 96, 72, 48 hours; cancel at 36", () => {
    const p = payLaterPlan(D("2027-03-20T00:00:00Z"));
    expect(p.chargeAt.map((d) => d.toISOString())).toEqual(["2027-03-16T00:00:00.000Z", "2027-03-17T00:00:00.000Z", "2027-03-18T00:00:00.000Z"]);
    expect(p.cancelAt.toISOString()).toBe("2027-03-18T12:00:00.000Z");
  });
  it("P6 hourly job decisions", () => {
    const s = { status: "unpaid" as const, attempts: 0, supplierDeadline: D("2027-03-20T00:00:00Z") };
    expect(payLaterNext(s, D("2027-03-15T00:00:00Z"))).toBe("wait");
    expect(payLaterNext(s, D("2027-03-16T01:00:00Z"))).toBe("charge");
    expect(payLaterNext({ ...s, attempts: 1 }, D("2027-03-16T05:00:00Z"))).toBe("wait");
    expect(payLaterNext({ ...s, attempts: 3 }, D("2027-03-18T12:00:00Z"))).toBe("cancel");
    expect(payLaterNext({ ...s, status: "paid" }, D("2027-03-18T12:00:00Z"))).toBe("none");
  });
});

describe("R margin rebooking", () => {
  const held = { roomKey: roomKey("Deluxe Double Room, Sea View"), meal: "BB", occupancyKey: "2", net: 1000, supplierDeadline: D("2027-04-10T00:00:00Z"), checkIn: D("2027-04-20T00:00:00Z"), rebooks: 0 };
  const offer = { roomKey: roomKey("DELUXE DOUBLE ROOM - SEA VIEW"), meal: "BB", occupancyKey: "2", net: 950, refundable: true, onRequest: false, supplierDeadline: D("2027-04-11T00:00:00Z") };
  const now = D("2027-04-01T00:00:00Z");
  it("R1 same room 50 cheaper: rebook", () => expect(rebookCheck(held, offer, now)).toEqual({ reason: "ok", gain: 50 }));
  it("R2 gain under max(15, 3%)", () => expect(rebookCheck(held, { ...offer, net: 975 }, now).reason).toBe("gain_too_small"));
  it("R3 less flexible new rate", () => expect(rebookCheck(held, { ...offer, supplierDeadline: D("2027-04-09T00:00:00Z") }, now).reason).toBe("less_flexible"));
  it("R4 different meals", () => expect(rebookCheck(held, { ...offer, meal: "RO" }, now).reason).toBe("different_room"));
  it("R5 inside the 36h cancel buffer", () => expect(rebookCheck(held, offer, D("2027-04-08T13:00:00Z")).reason).toBe("too_late"));
  it("R7 defensive match: only when a big site is $20+ under what the guest paid", () => {
    expect(defensiveRefund(1350, 1340, 50, true)).toBe(0);
    expect(defensiveRefund(1350, 1300, 50, true)).toBe(50);
    expect(defensiveRefund(1350, 1320, 50, true)).toBe(30);
    expect(defensiveRefund(1350, 1300, 50, false)).toBe(0);
  });
  it("R6 within 72h of check in", () => expect(rebookCheck({ ...held, supplierDeadline: D("2027-04-19T23:00:00Z") }, { ...offer, supplierDeadline: D("2027-04-19T23:00:00Z") }, D("2027-04-17T12:00:00Z")).reason).toBe("too_close_to_checkin"));
});

describe("F filters", () => {
  it("F1 facts from text; structured wins", () => {
    const f = factsFromText("Outdoor swimming pool, free parking, 24-hour front desk. No pets.", { gym: false });
    expect([f.pool, f.parking, f.reception24h, f.petsAllowed, f.gym, f.spa]).toEqual([true, true, true, false, false, null]);
  });
  it("F2 a filter shows only at 80% coverage", () => {
    const city = [{ pool: true }, { pool: false }, { pool: true }, { pool: false }, { pool: null }];
    expect(visibleFilters(city)).toEqual([{ key: "pool", count: 2 }]);
    expect(visibleFilters([...city, { pool: null }])).toEqual([]);
  });
  it("F3 apply keeps only true", () => expect(applyFilters([{ id: 1, facts: { pool: true } }, { id: 2, facts: { pool: null } }], ["pool"]).map((h) => h.id)).toEqual([1]));
  it("F4 bed type", () => expect([bedType("Superior Twin Room"), bedType("Deluxe King"), bedType("Standard Room")]).toEqual(["twin", "double", null]));
  it("F5 pets", () => {
    const p = petPolicyFromText("Pets are allowed on request, up to 10 kg, maximum 1 dog per room. Dogs only.");
    expect(p).toMatchObject({ allowed: "on_request", maxKg: 10, dogsOnly: true });
    expect(petMatch(p, { kind: "dog", kg: 8, count: 1 })).toBe("request");
    expect(petMatch(p, { kind: "dog", kg: 25, count: 1 })).toBe("no");
    expect(petMatch(p, { kind: "cat", kg: 4, count: 1 })).toBe("no");
    expect(petMatch(petPolicyFromText("Pet friendly hotel."), { kind: "cat", kg: 4, count: 1 })).toBe("yes");
    expect(petMatch(petPolicyFromText("Lovely rooms."), { kind: "dog", kg: 4, count: 1 })).toBe("unknown");
  });
});

describe("K packages", () => {
  it("K1 half the hotel margin above floor becomes the saving", () => expect(packageQuote({ hotelNormal: 1350, hotelFloor: 1081.67, flightSell: 420, hotelRefundable: true, flightRefundable: false })).toEqual({ total: 1635.84, hotelPart: 1215.84, saving: 134.16, refundable: false }));
  it("K2 EU and unknown country: no package", () => expect([packagesAllowed("FR"), packagesAllowed(null), packagesAllowed("LB"), packagesAllowed("US")]).toEqual([false, false, true, true]));
});

describe("C return credit", () => {
  it("C1 2% capped at 25% of profit", () => { expect(creditEarned(1620, 372.72)).toBe(32.4); expect(creditEarned(600.81, 20)).toBe(5); });
  it("C2 never below the floor", () => { expect(creditApplied(1350, 1061.08, 50)).toEqual({ applied: 50, price: 1300 }); expect(creditApplied(1080, 1061.08, 50)).toEqual({ applied: 18.92, price: 1061.08 }); });
});

describe("W price alerts", () => {
  const w = { target: null, lastNotifiedPrice: 500, lastNotifiedAt: null, checkIn: D("2027-05-01T00:00:00Z"), alreadyBooked: false };
  const now = D("2027-04-01T00:00:00Z");
  it("W1 5% drop alerts", () => { expect(watchAlert(w, 475, now)).toBe(true); expect(watchAlert(w, 480, now)).toBe(false); });
  it("W2 target reached", () => expect(watchAlert({ ...w, target: 490 }, 489, now)).toBe(true));
  it("W3 cooldown and already booked", () => { expect(watchAlert({ ...w, lastNotifiedAt: D("2027-03-31T12:00:00Z") }, 400, now)).toBe(false); expect(watchAlert({ ...w, alreadyBooked: true }, 400, now)).toBe(false); });
});

describe("L stay length deals", () => {
  it("L1 7 nights: 5% off", () => expect(stayDeal(1350, 1061.08, 7, 20)).toEqual({ price: 1282.5, kind: "long_stay" }));
  it("L2 90 days ahead: 5% off", () => expect(stayDeal(1350, 1061.08, 3, 120)).toEqual({ price: 1282.5, kind: "early" }));
  it("L3 both: one 5%, not 10%", () => expect(stayDeal(1350, 1061.08, 8, 120).price).toBe(1282.5));
  it("L4 floor holds", () => expect(stayDeal(1070, 1061.08, 7, 0)).toEqual({ price: 1061.08, kind: "long_stay" }));
  it("L5 nothing applies", () => expect(stayDeal(1350, 1061.08, 3, 20)).toEqual({ price: 1350, kind: null }));
});
