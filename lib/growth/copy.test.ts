import { describe, expect, it } from "vitest";
import { COPY } from "./copy";

describe("UX copy follows the content standard", () => {
  it("money: whole dollars stay whole, cents show 2 digits, thousands get commas", () => {
    expect([COPY.youSave(500), COPY.groupOption(2, 196.66), COPY.youSave(1240)]).toEqual(["You save $500", "2 rooms, $196.66 per person", "You save $1,240"]);
  });
  it("short labels: sentence case, no period", () => {
    const labels = [COPY.memberPrice, COPY.payLaterOption, COPY.noHotelFees, COPY.mealsUnknown, COPY.watchPrice, COPY.alternativesTitle, COPY.petPending, ...Object.values(COPY.access), ...Object.values(COPY.reasons)];
    for (const l of labels) { expect(l.endsWith(".")).toBe(false); expect(l[0]).toBe(l[0]!.toUpperCase()); expect(l.slice(1)).not.toMatch(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/); }
  });
  it("no filler words from the avoid list", () => {
    const all = JSON.stringify(COPY) + [COPY.payLaterHelp("Mar 16", "Mar 18"), COPY.priceMatched(50), COPY.watchAlert("Hotel X", 420)].join(" ");
    expect(all).not.toMatch(/\b(kindly|utilize|proceed|successfully|in order to|functionalities|fetch|invalid input)\b/i);
  });
  it("sentences with a payout or refund never promise receipt", () => expect(COPY.priceMatched(30)).toBe("We matched a lower price. $30 is on its way back to your card."));
});

import { NAMES } from "./copy";
describe("NO other site is named to guests", () => {
  it("NO1 no OTA brand in any guest line", () => {
    const all = JSON.stringify(NAMES) + Object.values(COPY).map((v) => (typeof v === "function" ? (v as (...a: unknown[]) => string)(100, 2, 1) : JSON.stringify(v))).join(" ");
    expect(all).not.toMatch(/booking\.com|expedia|agoda|trip\.com|hotels\.com|priceline|kayak|trivago/i);
  });
});
