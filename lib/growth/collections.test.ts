import { describe, expect, it } from "vitest";
import { COLLECTIONS, YEAR_EVENTS, collectionsForMonth } from "./collections";

describe("CL collections calendar", () => {
  it("CL1 December: markets and northern ski on, vineyards off", () => {
    const ids = collectionsForMonth(12).map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(["christmas_markets", "ski", "tropical", "food_trips", "wellness"]));
    expect(ids).not.toContain("vineyards");
  });
  it("CL2 March: southern harvest opens vineyards; July: southern ski", () => {
    expect(collectionsForMonth(3).find((c) => c.id === "vineyards")!.cities).toEqual(["Barossa Valley", "Franschhoek", "Mendoza"]);
    expect(collectionsForMonth(7).find((c) => c.id === "ski")!.cities).toEqual(["Bariloche", "Queenstown", "Valle Nevado"]);
  });
  it("CL3 every month has 3 or more collections and 1 or more events", () => {
    for (let m = 1; m <= 12; m++) { expect(collectionsForMonth(m).length).toBeGreaterThanOrEqual(3); expect(YEAR_EVENTS.some((e) => e.month === m)).toBe(true); }
  });
  it("CL4 every destination has months and an anchor", () => {
    for (const col of COLLECTIONS) for (const x of col.cities) { expect(x.months.length).toBeGreaterThan(0); expect(x.anchor.length).toBeGreaterThan(2); }
  });
});
