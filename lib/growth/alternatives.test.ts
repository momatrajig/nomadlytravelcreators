import { describe, expect, it } from "vitest";
import { alternatives, type Stay } from "./alternatives";

const s = (o: Partial<Stay> & { ebcId: number }): Stay => ({ name: `H${o.ebcId}`, stars: 4, score: 8.2, reviews: 400, price: 500, refundable: true, breakfast: false, walkMinToViewed: 5, walkMinToPin: 15, ...o });
const viewed = s({ ebcId: 1, price: 500, score: 8.2, walkMinToPin: 20 });

describe("A alternatives", () => {
  it("A1 four slots, one reason each, no hotel twice", () => {
    const pool = [
      s({ ebcId: 2, price: 440, score: 8.0, walkMinToViewed: 4 }),          // cheaper
      s({ ebcId: 3, price: 520, score: 9.1, reviews: 900 }),                  // better rated
      s({ ebcId: 4, price: 510, breakfast: true }),                           // breakfast
      s({ ebcId: 5, price: 530, walkMinToPin: 6 }),                           // closer
    ];
    const a = alternatives(viewed, pool, "Louvre");
    expect(a.map((x) => [x.kind, x.stay.ebcId, x.line])).toEqual([
      ["cheaper", 2, "$60 cheaper, 4 min away"],
      ["better_rated", 3, "Rated 9.1 vs 8.2, $20 more"],
      ["breakfast", 4, "Breakfast included, $10 more"],
      ["closer", 5, "6 min walk to Louvre (this hotel: 20)"],
    ]);
  });
  it("A2 not cheaper enough, too far, other class, worse terms: none", () => {
    const pool = [s({ ebcId: 2, price: 480 }), s({ ebcId: 3, price: 300, walkMinToViewed: 45 }), s({ ebcId: 4, price: 300, stars: 2 }), s({ ebcId: 5, price: 300, refundable: false })];
    expect(alternatives(viewed, pool)).toEqual([]);
  });
  it("A3 better rated needs 50 reviews and at most 10% more", () => {
    expect(alternatives(viewed, [s({ ebcId: 2, score: 9.5, reviews: 20 }), s({ ebcId: 3, score: 9.5, price: 600 })])).toEqual([]);
  });
  it("A4 cheaper must not be much worse rated", () => {
    expect(alternatives(viewed, [s({ ebcId: 2, price: 300, score: 6.9 })])).toEqual([]);
  });
});
