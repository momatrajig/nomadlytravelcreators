import { describe, expect, it } from "vitest";
import { perPerson, groupChoices, needsSplitSearch } from "./perPerson";

describe("PP per person and groups", () => {
  it("PP1 6 sharing", () => expect(perPerson(1068, 6)).toEqual({ value: 178, line: "$178.00 per person, 6 sharing" }));
  it("PP2 rounds down, never more than the total", () => { const p = perPerson(1000, 3)!; expect(p.value).toBe(333.33); expect(p.value * 3).toBeLessThanOrEqual(1000); });
  it("PP3 solo: no line", () => expect(perPerson(500, 1)).toBeNull());
  it("PP4 children: per adult", () => expect(perPerson(900, 2, 1)!.line).toBe("$450.00 per adult, 2 adults and 1 child sharing"));
  it("PP5 group of 6: 2 rooms beat one suite per person; a room too small is dropped", () => {
    const c = groupChoices(6, [
      { label: "1 suite for 6", rooms: [{ price: 1320, sleeps: 6 }] },
      { label: "2 family rooms", rooms: [{ price: 590, sleeps: 3 }, { price: 590, sleeps: 3 }] },
      { label: "1 room for 4", rooms: [{ price: 700, sleeps: 4 }] },
    ]);
    expect(c).toEqual([{ label: "2 family rooms", total: 1180, perPerson: 196.66, rooms: 2 }, { label: "1 suite for 6", total: 1320, perPerson: 220, rooms: 1 }]);
  });
  it("PP6 split search from 5", () => expect([needsSplitSearch(4), needsSplitSearch(5)]).toEqual([false, true]));
});
